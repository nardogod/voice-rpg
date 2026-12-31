import { startFlay, endFlay } from "../../game/player/carcass";
import { MATERIALS } from "../../game/player/progress";
import { playWorkSfx } from "../../game/audio/artSfx";
import { battleOf, fighting } from "../../game/battle/state";
import { sail, via } from "../../game/adventure/home";
import { tellTale } from "../../game/adventure/lore";
import { openPage } from "../../game/ui/reading";
import { SENSES } from "../../game/content/places";
import { knows, readingXp, rememberSecret, speakName, thingAt, thingBeside, touch } from "../../game/adventure/mysteries";
import { effectsAfterFight } from "../../game/combat/vocations";
import { turnSpot } from "../../game/content/data";
import { RIFTS, THINGS } from "../../game/content/mysteries";
import { playBlockedSfx, playHealSfx, playSkillUpSfx, playUiSfx, playVictorySfx } from "../../game/audio/sfx";
import type { GameState } from "../../game/types";
import type { ActionContext, ActionOf } from "./context";

/** Levers, altars, bells, books, stones and chests of the mysteries. */
export function useThing(ctx: ActionContext, action: ActionOf<"touch">): GameState {
  const { prev, curLang } = ctx;
  const result = touch(prev.player, curLang, { material: action.material, at: action.at });
  const thing = action.at ? thingAt(action.at.x, action.at.y) : thingBeside(prev.player);
  if (result.ok && thing && (thing.kind === "writing" || thing.kind === "slab")) {
    const pt = curLang === "pt";
    const all = THINGS.filter((entry) => entry.kind === "writing");
    const read = all.filter((entry) => knows(result.player, `read:${entry.id}`)).length;
    const first = thing.kind === "writing" && !knows(prev.player, `read:${thing.id}`);
    ctx.queueSfx(() => openPage({ id: thing.id, title: thing.name[curLang], text: thing.text[curLang], sense: (SENSES[thing.id] ?? (thing.kind === "slab" ? SENSES.slab : undefined))?.[curLang], foot: `${first ? `+${readingXp(prev.player)} XP · ` : ""}${thing.kind === "slab" ? (pt ? "Guardado em Jornada, Crônicas" : "Kept in Journey, Chronicles") : pt ? `Leituras ${read}/${all.length} · guardado em Jornada, Crônicas` : `Readings ${read}/${all.length} · kept in Journey, Chronicles`}` }));
  }
  // What a lever did is said where it cannot be missed.
  if (thing?.kind === "lever" || thing?.kind === "device") ctx.queueSfx(() => { ctx.app.notify(result.message); });
  ctx.spoken = result.message;
  ctx.queueSfx(result.solved ? () => playVictorySfx(false) : result.ok ? playUiSfx : playBlockedSfx);
  return { ...prev, player: result.player, logs: ctx.addLog(prev.logs, result.ok ? "narrator" : "blocked", result.message), nextLogId: ctx.logId };
}

/** From one isle to another, by ship or by voice. */
export function travel(ctx: ActionContext, action: ActionOf<"sail" | "via">): GameState {
  const { prev, curLang } = ctx;
  const busy = fighting(prev);
  const result = action.type === "sail" ? sail(prev.player, busy, action.to, curLang) : via(prev.player, busy, action.to, curLang, Date.now());
  ctx.spoken = result.message;
  ctx.queueSfx(!result.ok ? playBlockedSfx : action.type === "via" ? playHealSfx : playUiSfx);
  if (result.ok && action.type === "via") ctx.app.pushFlash(result.player.x, result.player.y, "#9cf8ff");
  return { ...prev, player: result.player, logs: ctx.addLog(prev.logs, result.ok ? "narrator" : "blocked", result.message), nextLogId: ctx.logId };
}

/** The king's name, said aloud. It ends the fight, and turns the world. */
export function callKing(ctx: ActionContext): GameState {
  const { prev, curLang } = ctx;
  const { handleVictory, presentLevelUp, clearCombatTimers, pushFlash } = ctx.app;
  const said = speakName(prev, curLang);
  ctx.spoken = said.message;
  if (!said.ok || !said.king) {
    ctx.queueSfx(playBlockedSfx);
    return { ...prev, logs: ctx.addLog(prev.logs, "narrator", said.message), nextLogId: ctx.logId };
  }
  const king = prev.monsters.find((monster) => monster.uid === said.king)!;
  clearCombatTimers();
  const victory = handleVictory(prev.player, { ...king, hp: 0 }, prev.monsters, prev.quests, curLang);
  if (victory.leveledUp) presentLevelUp(victory.player, victory.fromLevel, victory.toLevel, curLang);
  const [throne] = RIFTS;
  const player = { ...rememberSecret(victory.player, "name:spoken"), ...turnSpot(throne.x - 1, throne.y) };
  pushFlash(player.x, player.y, "#c890ff");
  ctx.queueSfx(() => playVictorySfx(true));
  const logs = [said.message, ...victory.lootLines].reduce((all, line) => ctx.addLog(all, "loot", line), prev.logs);
  return { ...prev, player, monsters: victory.monsters, quests: victory.quests, activeMonsterUid: null, combatTurn: null, roused: undefined, effects: effectsAfterFight(prev.effects), logs, nextLogId: ctx.logId };
}

export function closeTale(ctx: ActionContext, action: ActionOf<"tale_seen">): GameState {
  return { ...ctx.prev, player: tellTale(ctx.prev.player, action.id) };
}

/** The first visit to a place is remembered, so it is told only once. */
export const sawPlace = (ctx: ActionContext, action: ActionOf<"saw_place">): GameState => ({ ...ctx.prev, player: rememberSecret(ctx.prev.player, `place:${action.zone}`) });

/** The knife goes into a fallen beast, and comes out with its hide. */
export function flay(ctx: ActionContext, action: ActionOf<"flay" | "flay_end">): GameState {
  const { prev, curLang } = ctx;
  const busy = fighting(prev);
  if (action.type === "flay") {
    const result = startFlay(prev.player, action.uid, busy, curLang);
    if (!result.ok) {
      if (!result.message) return prev;
      ctx.spoken = result.message;
      ctx.queueSfx(playBlockedSfx);
      return { ...prev, logs: ctx.addLog(prev.logs, "blocked", result.message), nextLogId: ctx.logId };
    }
    const { uid } = result.player.flay!;
    ctx.queueSfx(() => { ctx.app.tellShow([{ kind: "flay", uid, x: prev.player.x, y: prev.player.y }]); playWorkSfx("skinning"); });
    return { ...prev, player: result.player, battle: { ...battleOf(prev), chase: undefined, wanted: undefined } };
  }
  const body = prev.player.carcasses?.find((entry) => entry.uid === prev.player.flay?.uid);
  const result = endFlay(prev.player, busy, curLang);
  if (!result.ok) return result.player === prev.player ? prev : { ...prev, player: result.player, logs: ctx.addLog(prev.logs, "system", result.message), nextLogId: ctx.logId };
  const [id, qty] = result.got!;
  const name = MATERIALS[id][curLang === "pt" ? "namePt" : "name"];
  const text = [curLang === "pt" ? `Você esfolou o animal: ${qty} ${name}.` : `You skinned the animal: ${qty} ${name}.`, result.message].filter(Boolean).join(" ");
  if (body) ctx.app.pushFx(body.x, body.y, `+${qty} ${name}`, "#e8b87a");
  ctx.queueSfx(result.message ? playSkillUpSfx : playUiSfx);
  return { ...prev, player: result.player, logs: ctx.addLog(prev.logs, "loot", text), nextLogId: ctx.logId };
}
