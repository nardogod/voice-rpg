import { ARTS } from "../../game/battle/arts";
import { aimAt, cast, nextTarget, type Happening } from "../../game/battle/engine";
import { battleOf, CALM, fighting, kit } from "../../game/battle/state";
import { opensAt } from "../../game/battle/arts";
import { findKiteStep } from "../../game/combat/combat";
import { MONSTERS, STARTER_SPELL } from "../../game/content/data";
import { canStepOn } from "../../game/adventure/story";
import { spellFxKind, spellPower } from "../../game/art/fx";
import { lightMessage, lightUp } from "../../game/player/light";
import { trainMagic } from "../../game/player/skills";
import { hasLearnedSpell, unlearnedSpellMessage } from "../../game/player/spells";
import { playBlockedSfx, playSpellSfx, playStepSfx, playUiSfx } from "../../game/audio/sfx";
import type { GameState } from "../../game/types";
import type { ActionContext, ActionOf } from "./context";

function finish(ctx: ActionContext, state: GameState, out: Happening[], lines: string[]): GameState {
  const next = ctx.app.settleBattle(state, out, lines);
  ctx.queueSfx(() => ctx.app.showBattle(out, next.player));
  if (lines.length > 0) ctx.spoken = [ctx.spoken, ...lines].join(" ").trim();
  return next;
}
const no = (ctx: ActionContext, pt: string, en: string): GameState => {
  const text = ctx.curLang === "pt" ? pt : en;
  ctx.spoken = text;
  ctx.queueSfx(playBlockedSfx);
  return { ...ctx.prev, logs: ctx.addLog(ctx.prev.logs, "blocked", text), nextLogId: ctx.logId };
};

/** Picks a target: the one clicked, the next one, or the nearest. The plain attack goes on by itself from there. */
export function aim(ctx: ActionContext, uid?: string, next = false): GameState {
  const { prev } = ctx;
  const chosen = uid ?? (!next && prev.activeMonsterUid ? prev.activeMonsterUid : nextTarget(prev));
  if (!chosen || !prev.monsters.some((monster) => monster.uid === chosen)) return no(ctx, "Nenhum monstro por perto.", "No monster nearby.");
  const lines: string[] = [];
  const { state, out } = aimAt(prev, chosen, Date.now(), ctx.app.battleEnv(lines));
  if (chosen !== prev.activeMonsterUid) { const tpl = MONSTERS[prev.monsters.find((monster) => monster.uid === chosen)!.templateId]; ctx.spoken = ctx.curLang === "pt" ? tpl.namePt : tpl.name; }
  return finish(ctx, state, out, lines);
}

/** Casts a spell of the bar. */
export function castArt(ctx: ActionContext, id: string): GameState {
  const { prev } = ctx;
  const art = ARTS[id];
  if (!art) return prev;
  if (art.branch && art.branch !== prev.player.branch) return no(ctx, `${art.name} é de outra classe.`, `${art.name} belongs to another calling.`);
  if (prev.player.level < opensAt(art)) return no(ctx, `${art.name} abre no nível ${opensAt(art)}.`, `${art.name} opens at level ${opensAt(art)}.`);
  const lines: string[] = [];
  const { state, out, why } = cast(prev, id, Date.now(), ctx.app.battleEnv(lines));
  if (why) return no(ctx, why, why);
  return finish(ctx, state, out, lines);
}

/** Changes which spells are on the bar: any time but in the middle of a fight. */
export function setArts(ctx: ActionContext, action: ActionOf<"set_arts">): GameState {
  const { prev } = ctx;
  if (fighting(prev)) return no(ctx, "Termine a luta antes de trocar as magias.", "Finish the fight before changing spells.");
  const arts = [0, 1, 2, 3].map((slot) => {
    const old = prev.player.progress.arts?.[slot] ?? 0;
    const want = action.picks[slot] ?? old;
    const art = ARTS[`${prev.player.branch}_${slot}${want}`];
    return art && prev.player.level >= opensAt(art) ? want : old;
  });
  const player = { ...prev.player, progress: { ...prev.player.progress, arts } };
  const names = kit(player).slice(0, 4).filter((art) => art !== null).map((art) => art.name).join(", ");
  ctx.spoken = ctx.curLang === "pt" ? `Suas magias: ${names}.` : `Your spells: ${names}.`;
  ctx.queueSfx(playUiSfx);
  return { ...prev, player, logs: ctx.addLog(prev.logs, "system", ctx.spoken), nextLogId: ctx.logId };
}

/** One step away from the target, still facing it. */
export function kite(ctx: ActionContext): GameState {
  const { prev } = ctx;
  const foe = prev.monsters.find((monster) => monster.uid === prev.activeMonsterUid);
  const step = foe ? findKiteStep(prev.player, foe, prev.monsters) : null;
  if (!step || !canStepOn(prev.player, step.x, step.y)) return no(ctx, "Não há para onde recuar.", "There is nowhere to step back.");
  ctx.queueSfx(playStepSfx);
  return { ...prev, player: { ...prev.player, x: step.x, y: step.y, facing: step.dir }, battle: { ...battleOf(prev), chase: undefined, wanted: undefined } };
}

/** Stops striking and chasing. Whoever runs far enough is left alone. */
export function letGo(ctx: ActionContext): GameState {
  const { prev } = ctx;
  const back = kit(prev.player).find((art) => art && (art.shape === "back" || art.fx.hide));
  if (back && fighting(prev) && (battleOf(prev).ready[back.id] ?? 0) <= Date.now()) return castArt(ctx, back.id);
  ctx.spoken = fighting(prev) ? (ctx.curLang === "pt" ? "Corra! Longe o bastante, eles desistem." : "Run! Far enough, they give up.") : ctx.curLang === "pt" ? "Ninguém está atrás de você." : "Nobody is after you.";
  return { ...prev, activeMonsterUid: null, battle: { ...battleOf(prev), chase: undefined, wanted: undefined } };
}

/** Spells outside the bar: the lights, and the first heal under its old name. */
export function castOther(ctx: ActionContext, action: ActionOf<"spell">): GameState {
  const { prev, curLang } = ctx;
  const { spell } = action;
  if (spell.id === STARTER_SPELL.id) return castArt(ctx, "vita");
  if (!spell.light) return no(ctx, "Essa magia não existe mais. Abra Magias para ver as novas.", "That spell is gone. Open Spells to see the new ones.");
  if (!hasLearnedSpell(prev.player, spell.id)) { const text = unlearnedSpellMessage(spell, prev.player, curLang); return no(ctx, text, text); }
  const name = curLang === "pt" ? spell.namePt : spell.name;
  if (prev.player.mana < spell.manaCost) return no(ctx, `Falta mana para ${name}.`, `Not enough mana for ${name}.`);
  const lit = lightUp(prev.player, spell.light, "spell", Date.now());
  if (!lit) { const text = lightMessage(name, spell, 0, false, curLang); return no(ctx, text, text); }
  const { player } = trainMagic({ ...lit, mana: prev.player.mana - spell.manaCost }, spell.manaCost, curLang);
  ctx.app.pushCombatFx(spellFxKind(spell), player.x, player.y, player.x, player.y, spellPower(spell));
  ctx.queueSfx(() => playSpellSfx("heal"));
  ctx.spoken = lightMessage(name, spell, spell.light.minutes, true, curLang);
  return { ...prev, player, logs: ctx.addLog(prev.logs, "system", ctx.spoken), nextLogId: ctx.logId };
}
/** Nothing of a fight goes along to the next life or the next place. */
export const atPeace = (state: GameState): GameState => ({ ...state, activeMonsterUid: null, battle: { ...CALM, ready: battleOf(state).ready } });
