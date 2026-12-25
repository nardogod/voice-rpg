import { CITIES, caravan } from "../../game/adventure/home";
import { touch } from "../../game/adventure/mysteries";
import { playBlockedSfx, playUiSfx, playVictorySfx } from "../../game/audio/sfx";
import type { GameState } from "../../game/types";
import type { ActionContext, ActionOf } from "./context";

/** Levers, altars, books and chests of the mysteries. */
export function useThing(ctx: ActionContext, action: ActionOf<"touch">): GameState {
  const { prev, curLang } = ctx;
  const result = touch(prev.player, curLang, { material: action.material, at: action.at });
  ctx.spoken = result.message;
  ctx.queueSfx(result.solved ? () => playVictorySfx(false) : result.ok ? playUiSfx : playBlockedSfx);
  return { ...prev, player: result.player, logs: ctx.addLog(prev.logs, result.ok ? "narrator" : "blocked", result.message), nextLogId: ctx.logId };
}

/** From one city to another. */
export function rideCaravan(ctx: ActionContext, action: ActionOf<"caravan">): GameState {
  const { prev, curLang } = ctx;
  const result = caravan(prev.player, prev.activeMonsterUid !== null, action.to, curLang);
  ctx.spoken = result.message;
  ctx.queueSfx(result.ok ? playUiSfx : playBlockedSfx);
  if (result.ok) ctx.app.pushFx(result.player.x, result.player.y, CITIES[action.to].names[curLang].toUpperCase(), "#ffd84a");
  return { ...prev, player: result.player, logs: ctx.addLog(prev.logs, result.ok ? "narrator" : "blocked", result.message), nextLogId: ctx.logId };
}
