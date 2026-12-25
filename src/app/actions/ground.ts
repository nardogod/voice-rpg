import { fighting } from "../../game/battle/state";
import { playBlockedSfx, playHealSfx, playUiSfx } from "../../game/audio/sfx";
import { takePortal } from "../../game/adventure/portal";
import { findOwnedItemByQuery } from "../../game/helpers";
import { dropFromBag, groundHere, leaveGround, takeAt, takeGround } from "../../game/player/ground";
import type { GameState } from "../../game/types";
import type { ActionContext, ActionOf } from "./context";

/** Taking, leaving and throwing away. */
export function handleGround(ctx: ActionContext, action: ActionOf<"loot_take" | "loot_leave" | "loot_auto" | "drop_item">): GameState {
  const { prev, curLang } = ctx;
  const pt = curLang === "pt";
  const { player } = prev;
  const say = (ok: boolean, next: typeof player, message: string): GameState => {
    ctx.spoken = message;
    ctx.queueSfx(ok ? playUiSfx : playBlockedSfx);
    return { ...prev, player: next, logs: ctx.addLog(prev.logs, ok ? "loot" : "blocked", message), nextLogId: ctx.logId };
  };
  if (action.type === "loot_auto") {
    const { autoLoot: _old, ...progress } = player.progress;
    return say(true, { ...player, progress: action.on ? { ...progress, autoLoot: true } : progress }, action.on ? (pt ? "Loot automático ligado: tudo o que couber vai para a mochila." : "Auto loot on: whatever fits goes to the bag.") : pt ? "Agora você escolhe o loot." : "Now you choose the loot.");
  }
  if (fighting(ctx.prev)) return say(false, player, pt ? "REGRA BLOQUEADA: Termine a luta antes de mexer no loot." : "RULE BLOCKED: Finish the fight before handling loot.");
  if (action.type === "drop_item") {
    const result = dropFromBag(player, action.itemQuery, action.qty ?? null, curLang);
    return say(result.ok, result.player, result.message);
  }
  if (action.type === "loot_take" && action.at) {
    const got = takeAt(player, action.at, curLang, false);
    return got ? say(got.ok, got.player, got.message) : prev;
  }
  let itemId: string | null = null;
  if (action.itemQuery) {
    itemId = findOwnedItemByQuery(groundHere(player), action.itemQuery)?.item.id ?? null;
    if (!itemId) return say(false, player, pt ? `Não há "${action.itemQuery}" no chão aqui.` : `There is no "${action.itemQuery}" on the ground here.`);
  }
  const result = action.type === "loot_take" ? takeGround(player, itemId, curLang) : leaveGround(player, itemId, curLang);
  return say(result.ok, result.player, result.message);
}

export function throughPortal(ctx: ActionContext): GameState {
  const { prev, curLang } = ctx;
  const result = takePortal(prev, curLang);
  ctx.spoken = result.message;
  ctx.queueSfx(result.ok ? playHealSfx : playBlockedSfx);
  return { ...result.state, logs: ctx.addLog(prev.logs, result.ok ? "narrator" : "blocked", result.message), nextLogId: ctx.logId };
}
