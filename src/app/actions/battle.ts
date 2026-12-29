import { surgeErrand } from "../../game/adventure/story";
import { SURGES, surgeDegree } from "../../game/content/surges";
import { callingLevel, forceOf, trailName } from "../../game/player/calling";
import { fitHands, handTells, lendArm } from "../../game/combat/weapons";
import { choose, chosen } from "../../game/online/chosen";
import { partyViewsFromWorld } from "../../game/online/party";
import { ARTS, baseOf, variantOf, MAX_RANK, RANK_COST, RANK_OPENS, STYLES, specialOf, trailArts } from "../../game/battle/arts";
import { toggleVeil, unleash, aimAt, cast, nearestTarget, nextTarget, type Happening } from "../../game/battle/engine";
import { artPoints, battleOf, CALM, LASTING, canCast, fighting, kit, knowsArt, rankOf, trailOf } from "../../game/battle/state";
import { HEAL_SLOT, opensAt } from "../../game/battle/arts";
import { findKiteStep } from "../../game/combat/combat";
import { MONSTERS, STARTER_SPELL } from "../../game/content/data";
import { canStepOn } from "../../game/adventure/story";
import { spellFxKind, spellPower } from "../../game/art/fx";
import { lightMessage, lightUp } from "../../game/player/light";
import { trainMagic } from "../../game/player/skills";
import { hasLearnedSpell, unlearnedSpellMessage } from "../../game/player/spells";
import { playBlockedSfx, playSkillUpSfx, playSpellSfx, playStepSfx, playUiSfx } from "../../game/audio/sfx";
import { isCityZone } from "../../game/helpers";
import { goldFromStacks, spendGoldValue } from "../../game/player/coins";
import { buyArt, trailRecipe, writeSpell } from "../../game/player/scribe";
import { withSpecial } from "../../game/battle/state";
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
export function aim(ctx: ActionContext, uid?: string, next = false, near = false): GameState {
  const { prev } = ctx;
  const chosen = uid ?? (near ? nearestTarget(prev) : null) ?? (!next && prev.activeMonsterUid ? prev.activeMonsterUid : nextTarget(prev));
  if (!chosen || !prev.monsters.some((monster) => monster.uid === chosen)) return no(ctx, "Nenhum monstro por perto.", "No monster nearby.");
  // The last one picked counts: a monster lets go of the friend.
  if (uid || next || near) queueMicrotask(() => choose({ friend: null }));
  const lines: string[] = [];
  const { state, out } = aimAt(prev, chosen, Date.now(), ctx.app.battleEnv(lines));
  if (chosen !== prev.activeMonsterUid) { const tpl = MONSTERS[prev.monsters.find((monster) => monster.uid === chosen)!.templateId]; ctx.spoken = ctx.curLang === "pt" ? tpl.namePt : tpl.name; }
  return finish(ctx, state, out, lines);
}

/** Whom a helping spell is for: the friend of the party under the mouse, or else the one chosen. */
function friendFor({ app, prev }: ActionContext, point?: { x: number; y: number }) {
  const mates = partyViewsFromWorld(app.playerIdRef.current, prev.player, prev.profileName, app.partyRef.current, app.peersRef.current).filter((mate) => mate.id !== app.playerIdRef.current && mate.hp > 0);
  const under = point && mates.map((mate) => ({ mate, off: Math.max(Math.abs(mate.x - point.x), Math.abs(mate.y - 0.5 - point.y)) })).filter(({ off }) => off < 0.95).sort((a, b) => a.off - b.off)[0]?.mate;
  const mate = under ?? mates.find(({ id }) => id === chosen().friend);
  return mate && { id: mate.id, name: mate.name, x: mate.x, y: mate.y };
}

/** Casts a spell of the bar. */
export function castArt(ctx: ActionContext, id: string, point?: { x: number; y: number }, spoken = false): GameState {
  const { prev } = ctx;
  const art = ARTS[id];
  if (!art) return prev;
  if (art.branch && art.branch !== prev.player.branch) return no(ctx, `${art.name} é de outra classe.`, `${art.name} belongs to another calling.`);
  // The spells of a beast come all at once with its body, whatever the level.
  const beastly = prev.player.shape !== undefined && kit(prev.player).some((entry) => entry?.id === id);
  if (!beastly && art.slot < HEAL_SLOT && art.pick === trailOf(prev.player) && callingLevel(prev.player) < opensAt(art)) return no(ctx, `${art.name} abre com maestria ${opensAt(art)} em ${trailName(prev.player, "pt")}. A sua é ${callingLevel(prev.player)}.`, `${art.name} opens at mastery ${opensAt(art)} in ${trailName(prev.player, "en")}. Yours is ${callingLevel(prev.player)}.`);
  if (!beastly && prev.player.level < opensAt(art)) return no(ctx, `${art.name} abre no nível ${opensAt(art)}.`, `${art.name} opens at level ${opensAt(art)}.`);
  if (!beastly && art.slot < HEAL_SLOT && art.pick === trailOf(prev.player) && !knowsArt(prev.player, art)) return no(ctx, `Você ainda não tem ${art.name}. Crie ou compre em Magias (K), na cidade.`, `You do not have ${art.name} yet. Make it or buy it in Spells (K), in a city.`);
  if (art.slot > HEAL_SLOT && !canCast(prev.player, id)) return no(ctx, prev.player.progress.owned?.includes(baseOf(id)) ? `${art.name} não está em uso. Escolha em Magias (K).` : `Você ainda não tem ${art.name}.`, prev.player.progress.owned?.includes(baseOf(id)) ? `${art.name} is not in use. Choose it in Spells (K).` : `You do not have ${art.name} yet.`);
  const lines: string[] = [];
  const { state, out, why } = cast(prev, id, Date.now(), ctx.app.battleEnv(lines), point, friendFor(ctx, point), spoken);
  if (why) return no(ctx, why, why);
  return finish(ctx, state, out, lines);
}

/** The Mana Shield, the great state of the calling, and the bottles that open by themselves. */
export const manaShield = (ctx: ActionContext): GameState => special(ctx, toggleVeil);
export function greatState(ctx: ActionContext): GameState {
  // With nothing to unleash yet, the key shows the way to whoever opens it.
  const { player } = ctx.prev;
  const errand = surgeErrand(player);
  if (surgeDegree(player.branch, player.progress.story) > 0 || !errand) return special(ctx, unleash);
  const pt = ctx.curLang === "pt";
  const name = SURGES[player.branch].name[ctx.curLang];
  ctx.spoken = errand.status === "active" ? (pt ? `${name}: falta completar a missão. ${errand.quest.hint.pt} A seta no chão leva você.` : `${name}: the quest is not done yet. ${errand.quest.hint.en} The arrow on the ground takes you there.`)
    : pt ? `${name}: fale com Ildra, ao lado da fonte na praça da Vila. A seta no chão leva você até ela.` : `${name}: talk to Ildra, by the fountain in the square of the Village. The arrow on the ground takes you to her.`;
  ctx.queueSfx(playUiSfx);
  return { ...ctx.prev, player: { ...player, progress: { ...player.progress, follow: errand.quest.id } }, logs: ctx.addLog(ctx.prev.logs, "system", ctx.spoken), nextLogId: ctx.logId };
}
function special(ctx: ActionContext, does: typeof unleash): GameState {
  const lines: string[] = [];
  const { state, out, why } = does(ctx.prev, Date.now(), ctx.app.battleEnv(lines));
  return why ? no(ctx, why, why) : finish(ctx, state, out, lines);
}
export function autoMana(ctx: ActionContext): GameState {
  const { prev } = ctx;
  const { autoMana: _old, ...rest } = prev.player.progress;
  const on = prev.player.progress.autoMana === false;
  ctx.spoken = ctx.curLang === "pt" ? (on ? "Poção de mana automática ligada: na luta, com menos de 30% de mana, você bebe sozinho." : "Poção de mana automática desligada.") : on ? "Automatic mana potions on: in a fight, below 30% of mana, you drink by yourself." : "Automatic mana potions off.";
  ctx.queueSfx(playUiSfx);
  return { ...prev, player: { ...prev.player, progress: on ? rest : { ...rest, autoMana: false } }, logs: ctx.addLog(prev.logs, "system", ctx.spoken), nextLogId: ctx.logId };
}

/** Takes another trail: any time but in the middle of a fight. The points of the old one wait there. */
export function setArts(ctx: ActionContext, action: ActionOf<"set_arts">): GameState {
  const { prev } = ctx;
  const trail = action.picks.find((pick) => pick !== undefined);
  if (trail === undefined || !STYLES[prev.player.branch][ctx.curLang][trail]) return prev;
  if (fighting(prev)) return no(ctx, "Termine a luta antes de trocar de trilha.", "Finish the fight before changing trails.");
  const turned = fitHands({ ...prev.player, progress: { ...prev.player.progress, arts: [trail] } });
  // With nothing for the hand, the trail lends its first weapon: without one there would be no spells to try.
  const again = fitHands(lendArm(turned.player));
  const fitted = { ...again, took: [...turned.took, ...again.took] };
  const { player } = fitted;
  const pt = ctx.curLang === "pt";
  const hands = `${fitted.took.length > 0 ? ` ${pt ? "Na mão" : "In hand"}: ${fitted.took.map((item) => (pt ? item.namePt : item.name)).join(", ")}.` : ""}${fitted.missing === null ? "" : fitted.missing === "shield" ? (pt ? " Falta um escudo: compre no Mercador ou crie." : " A shield is missing: buy one from the Merchant or make it.") : pt ? ` Falta a arma: esta trilha usa ${handTells(player, "pt")}. Compre no Mercador ou crie.` : ` The weapon is missing: this trail wields ${handTells(player, "en")}. Buy one from the Merchant or make it.`}`;
  const { left } = artPoints(player);
  const name = STYLES[player.branch][ctx.curLang][trail];
  ctx.spoken = ctx.curLang === "pt" ? `Trilha: ${name}.${left > 0 ? ` Você tem ${left} ${left === 1 ? "ponto" : "pontos"} para usar.` : ""}` : `Trail: ${name}.${left > 0 ? ` You have ${left} ${left === 1 ? "point" : "points"} to use.` : ""}`;
  ctx.spoken += hands;
  const { damage, hurt } = forceOf(player);
  if (hurt > 0) ctx.spoken += pt ? ` Maestria ${callingLevel(player)}: você luta com ${damage}% da força e apanha ${hurt}% a mais até ela alcançar o seu nível.` : ` Mastery ${callingLevel(player)}: you fight with ${damage}% of your strength and take ${hurt}% more until it catches up with your level.`;
  ctx.queueSfx(playUiSfx);
  return { ...prev, player, logs: ctx.addLog(prev.logs, "system", ctx.spoken), nextLogId: ctx.logId };
}

/** Puts points into a spell of the trail. */
export function rankArt(ctx: ActionContext, id: string): GameState {
  const { prev } = ctx;
  const art = ARTS[id];
  if (!art || !kit(prev.player).some((entry) => entry?.id === id)) return no(ctx, "Essa magia ainda não é sua.", "That spell is not yours yet.");
  const rank = rankOf(prev.player, id);
  if (rank >= MAX_RANK) return no(ctx, `${art.name} já está no máximo.`, `${art.name} is already at its best.`);
  if (prev.player.level < RANK_OPENS[rank]) return no(ctx, `O grau ${rank + 1} abre no nível ${RANK_OPENS[rank]}.`, `Rank ${rank + 1} opens at level ${RANK_OPENS[rank]}.`);
  const cost = RANK_COST[rank];
  if (artPoints(prev.player).left < cost) return no(ctx, cost > 1 ? `Este passo custa ${cost} pontos. Suba de nível para ganhar mais.` : "Sem pontos. Você ganha um por nível.", cost > 1 ? `This step costs ${cost} points. Level up to earn more.` : "No points left. You earn one a level.");
  const player = { ...prev.player, progress: { ...prev.player.progress, ranks: { ...prev.player.progress.ranks, [id]: rank + 1 } } };
  ctx.spoken = ctx.curLang === "pt" ? `${art.name} subiu para ${rank + 1}.` : `${art.name} is now ${rank + 1}.`;
  ctx.queueSfx(playSkillUpSfx);
  return { ...prev, player, logs: ctx.addLog(prev.logs, "system", ctx.spoken), nextLogId: ctx.logId };
}

/** Takes back every point of the trail, to put them somewhere else. */
export function resetArts(ctx: ActionContext): GameState {
  const { prev } = ctx;
  if (fighting(prev)) return no(ctx, "Termine a luta antes.", "Finish the fight first.");
  const mine = new Set([...trailArts(prev.player.branch, trailOf(prev.player)).map((art) => art.id), "vita"]);
  const ranks = Object.fromEntries(Object.entries(prev.player.progress.ranks ?? {}).filter(([id]) => !mine.has(id)));
  const player = { ...prev.player, progress: { ...prev.player.progress, ranks } };
  ctx.spoken = ctx.curLang === "pt" ? "Pontos de volta. Distribua de novo." : "Points are back. Put them where you like.";
  ctx.queueSfx(playUiSfx);
  return { ...prev, player, logs: ctx.addLog(prev.logs, "system", ctx.spoken), nextLogId: ctx.logId };
}

/** Buys a spell from the Spell Master, in the city. It goes on its key at once. */
export function buySpecial(ctx: ActionContext, id: string): GameState {
  const { prev } = ctx;
  if (trailRecipe(id)) {
    const bought = buyArt(prev.player, id, isCityZone(prev.player.x, prev.player.y), ctx.curLang);
    if (!bought.ok) return no(ctx, bought.message, bought.message);
    ctx.spoken = bought.message;
    ctx.queueSfx(playSkillUpSfx);
    return { ...prev, player: bought.player, logs: ctx.addLog(prev.logs, "loot", bought.message), nextLogId: ctx.logId };
  }
  const deal = specialOf(id);
  if (!deal?.gold) return prev;
  const { player } = prev;
  const { gold, level } = deal;
  const art = ARTS[variantOf(id, player.branch)];
  if (player.progress.owned?.includes(id)) return no(ctx, `Você já tem ${art.name}.`, `You already have ${art.name}.`);
  if (!isCityZone(player.x, player.y)) return no(ctx, "Só o Mestre de Magias, na cidade, ensina isso.", "Only the Spell Master, in the city, teaches that.");
  if (player.level < level) return no(ctx, `${art.name} pede nível ${level}.`, `${art.name} needs level ${level}.`);
  const paid = spendGoldValue(player, gold);
  if (!paid) return no(ctx, `${art.name} custa ${gold} de ouro. Você tem ${goldFromStacks(player.inventory)}.`, `${art.name} costs ${gold} gold. You have ${goldFromStacks(player.inventory)}.`);
  ctx.spoken = ctx.curLang === "pt" ? `Você aprendeu ${art.name}. Tecla Z.` : `You learned ${art.name}. Key Z.`;
  ctx.queueSfx(playSkillUpSfx);
  return { ...prev, player: withSpecial(paid, id), logs: ctx.addLog(prev.logs, "loot", ctx.spoken), nextLogId: ctx.logId };
}
/** Writes a spell of one's own, in the city, with what was gathered for it. */
export function writeSpecial(ctx: ActionContext, id: string): GameState {
  const { prev } = ctx;
  if (fighting(prev)) return no(ctx, "Termine a luta antes.", "Finish the fight first.");
  const written = writeSpell(prev.player, id, isCityZone(prev.player.x, prev.player.y), ctx.curLang);
  if (!written.ok) return no(ctx, written.message, written.message);
  ctx.spoken = written.message;
  ctx.queueSfx(playSkillUpSfx);
  return { ...prev, player: written.player, logs: ctx.addLog(prev.logs, "loot", written.message), nextLogId: ctx.logId };
}
/** Changes which one is on the key. */
export function wearSpecial(ctx: ActionContext, id: string): GameState {
  const { prev } = ctx;
  if (!prev.player.progress.owned?.includes(id)) return no(ctx, "Você ainda não tem essa magia.", "You do not have that spell yet.");
  if (fighting(prev)) return no(ctx, "Termine a luta antes.", "Finish the fight first.");
  ctx.spoken = ctx.curLang === "pt" ? `${ARTS[variantOf(id, prev.player.branch)].name} em uso.` : `${ARTS[variantOf(id, prev.player.branch)].name} in use.`;
  ctx.queueSfx(playUiSfx);
  return { ...prev, player: withSpecial(prev.player, id), logs: ctx.addLog(prev.logs, "system", ctx.spoken), nextLogId: ctx.logId };
}

/** Whether the character walks after the target by itself, or stands and fights. */
export function chaseMode(ctx: ActionContext): GameState {
  const { prev } = ctx;
  const stand = !prev.player.progress.stand;
  const { stand: _old, ...rest } = prev.player.progress;
  ctx.spoken = ctx.curLang === "pt" ? (stand ? "Parado: você não segue o alvo." : "Seguindo: você anda atrás do alvo.") : stand ? "Standing: you do not follow the target." : "Following: you walk after the target.";
  ctx.queueSfx(playUiSfx);
  return { ...prev, player: { ...prev.player, progress: stand ? { ...rest, stand: true } : rest }, battle: { ...battleOf(prev), chase: stand ? undefined : (battleOf(prev).prey ?? undefined), byHand: 0 }, logs: ctx.addLog(prev.logs, "system", ctx.spoken), nextLogId: ctx.logId };
}

/** Raises the shield, or lowers it to strike with all the strength. */
export function guardMode(ctx: ActionContext, up = !ctx.prev.player.progress.guard): GameState {
  const { prev } = ctx;
  const { guard: _old, ...rest } = prev.player.progress;
  const guard = !up;
  if (!guard && !prev.player.equipment.shield) return prev.player.branch === "berserker" ? no(ctx, "Berserker luta sem escudo.", "A Berserker fights without a shield.") : no(ctx, "Equipe um escudo primeiro.", "Equip a shield first.");
  ctx.spoken = ctx.curLang === "pt" ? (guard ? "Guarda baixa: dano normal." : "Em guarda: bloqueia mais, bate menos e treina escudo 3 vezes mais rápido.") : guard ? "Guard down: normal damage." : "On guard: you block more, hit softer and learn the shield 3 times faster.";
  ctx.queueSfx(playUiSfx);
  return { ...prev, player: { ...prev.player, progress: guard ? rest : { ...rest, guard: true } }, logs: ctx.addLog(prev.logs, "system", ctx.spoken), nextLogId: ctx.logId };
}

/** One step away from the target, still facing it. */
export function kite(ctx: ActionContext): GameState {
  const { prev } = ctx;
  const foe = prev.monsters.find((monster) => monster.uid === prev.activeMonsterUid);
  const step = foe ? findKiteStep(prev.player, foe, prev.monsters) : null;
  if (!step || !canStepOn(prev.player, step.x, step.y)) return no(ctx, "Não há para onde recuar.", "There is nowhere to step back.");
  ctx.queueSfx(playStepSfx);
  return { ...prev, player: { ...prev.player, x: step.x, y: step.y, facing: step.dir }, battle: { ...battleOf(prev), chase: undefined, wanted: undefined, byHand: Date.now() + 1500 } };
}

/** Stops striking and chasing. Whoever runs far enough is left alone. */
export function letGo(ctx: ActionContext): GameState {
  const { prev } = ctx;
  const back = kit(prev.player).find((art) => art && (art.shape === "back" || art.fx.hide));
  if (back && fighting(prev) && (battleOf(prev).ready[back.id] ?? 0) <= Date.now()) return castArt(ctx, back.id);
  ctx.spoken = fighting(prev) ? (ctx.curLang === "pt" ? "Corra! Longe o bastante, eles desistem." : "Run! Far enough, they give up.") : ctx.curLang === "pt" ? "Ninguém está atrás de você." : "Nobody is after you.";
  return { ...prev, activeMonsterUid: null, battle: { ...battleOf(prev), chase: undefined, wanted: undefined, prey: undefined } };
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
/** Nothing of a fight goes along to the next life or the next place, but for the allies: they follow as long as they and the player live. */
export const atPeace = (state: GameState): GameState => ({ ...state, activeMonsterUid: null, battle: { ...CALM, sp: battleOf(state).sp, veil: battleOf(state).veil, veilRest: battleOf(state).veilRest, sipMana: battleOf(state).sipMana, pets: state.player.dead ? [] : battleOf(state).pets, ready: battleOf(state).ready, buffs: state.player.dead ? {} : Object.fromEntries(LASTING.flatMap((buff) => (battleOf(state).buffs[buff] ? [[buff, battleOf(state).buffs[buff]]] : []))) } });
