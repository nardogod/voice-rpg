import { fighting } from "../../game/battle/state";
import { tryAddItem } from "../../game/player/capacity";
import { ITEMS } from "../../game/content/data";
import { isCityZone, removeInventoryItem } from "../../game/helpers";
import { BUNDLE, bundleId, startGathering } from "../../game/player/gathering";
import { ownedMaterial, spendMaterials, storeMaterials } from "../../game/player/materials";
import { MATERIALS } from "../../game/player/progress";
import { playBlockedSfx, playUiSfx } from "../../game/audio/sfx";
import type { GameState } from "../../game/types";
import type { ActionContext, ActionOf } from "./context";

/** Starts working the spot beside the player; useGathering does the rest. */
export function gather(ctx: ActionContext): GameState {
  const { prev, curLang } = ctx;
  const result = startGathering(prev.player, fighting(prev), curLang);
  ctx.spoken = result.message;
  ctx.queueSfx(result.ok ? playUiSfx : playBlockedSfx);
  return { ...prev, player: result.player, logs: ctx.addLog(prev.logs, result.ok ? "narrator" : "blocked", result.message), nextLogId: ctx.logId };
}

/** Ties ten of a material into an item, or opens it again. */
export function bundle(ctx: ActionContext, action: ActionOf<"bundle">): GameState {
  const { prev, curLang } = ctx;
  const { player } = prev;
  const pt = curLang === "pt";
  const item = ITEMS[bundleId(action.material)];
  const name = pt ? MATERIALS[action.material].namePt : MATERIALS[action.material].name;
  // The Depot is only at hand in the village.
  const inTown = isCityZone(player.x, player.y);
  const have = inTown ? ownedMaterial(player, action.material) : (player.progress.materials[action.material] ?? 0);
  const say = (ok: boolean, next: typeof player, message: string): GameState => {
    ctx.spoken = message;
    ctx.queueSfx(ok ? playUiSfx : playBlockedSfx);
    return { ...prev, player: next, logs: ctx.addLog(prev.logs, ok ? "loot" : "blocked", message), nextLogId: ctx.logId };
  };
  if (action.open) {
    if (!player.inventory.some((entry) => entry.item.id === item.id)) return say(false, player, pt ? `Você não tem fardo de ${name}.` : `You have no bundle of ${name}.`);
    return say(true, { ...player, inventory: removeInventoryItem(player.inventory, item.id, 1), progress: { ...player.progress, materials: { ...player.progress.materials, [action.material]: (player.progress.materials[action.material] ?? 0) + BUNDLE } } }, pt ? `Fardo aberto: +${BUNDLE} ${name}.` : `Bundle opened: +${BUNDLE} ${name}.`);
  }
  if (have < BUNDLE) return say(false, player, pt ? `Um fardo leva ${BUNDLE} de ${name}. Você tem ${have}.` : `A bundle takes ${BUNDLE} ${name}. You have ${have}.`);
  const added = tryAddItem(player, item, 1, curLang);
  if (added.taken === 0) return say(false, player, added.note ?? (pt ? "Mochila cheia." : "The bag is full."));
  return say(true, spendMaterials(added.player, { [action.material]: BUNDLE })!, pt ? `Fardo de ${name} pronto. Dá para trocar com um amigo ou vender.` : `Bundle of ${name} ready, to trade with a friend or to sell.`);
}

/** Puts materials away in the Depot, where death does not reach them. */
export function storeAway(ctx: ActionContext, action: ActionOf<"depot_store">): GameState {
  const { prev, curLang } = ctx;
  const result = storeMaterials(prev.player, curLang, action.material);
  ctx.spoken = result.message;
  ctx.queueSfx(result.ok ? playUiSfx : playBlockedSfx);
  return { ...prev, player: result.player, logs: ctx.addLog(prev.logs, result.ok ? "loot" : "blocked", result.message), nextLogId: ctx.logId };
}
