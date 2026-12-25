import { fighting } from "../../game/battle/state";
import { sail, via } from "../../game/adventure/home";
import { tellTale } from "../../game/adventure/lore";
import { rememberSecret, speakName, touch } from "../../game/adventure/mysteries";
import { effectsAfterFight } from "../../game/combat/vocations";
import { turnSpot } from "../../game/content/data";
import { RIFTS } from "../../game/content/mysteries";
import { playBlockedSfx, playHealSfx, playUiSfx, playVictorySfx } from "../../game/audio/sfx";
import type { GameState } from "../../game/types";
import type { ActionContext, ActionOf } from "./context";

/** Levers, altars, bells, books, stones and chests of the mysteries. */
export function useThing(ctx: ActionContext, action: ActionOf<"touch">): GameState {
  const { prev, curLang } = ctx;
  const result = touch(prev.player, curLang, { material: action.material, at: action.at });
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
