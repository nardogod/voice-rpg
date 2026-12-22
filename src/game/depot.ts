import { convertCoinStacks, goldFromStacks } from "./coins";
import {
  addInventoryItem,
  equippedCount,
  findOwnedItemByQuery,
  inventoryQty,
  isCityZone,
  isUniqueGear,
  removeInventoryItem,
} from "./helpers";
import type { GameState, InventoryEntry, Lang } from "./types";

export interface DepotResult {
  ok: boolean;
  state: GameState;
  message: string;
}

function cityBlocked(lang: Lang): string {
  return lang === "pt"
    ? "REGRA BLOQUEADA: O Depot só pode ser usado dentro da cidade (Vila Segura)."
    : "RULE BLOCKED: The Depot can only be used inside the city (Safe Village).";
}

function findDepotItem(depot: InventoryEntry[], query: string): InventoryEntry | null {
  return findOwnedItemByQuery(depot, query);
}

export function canUseDepot(state: GameState): boolean {
  return isCityZone(state.player.x, state.player.y) && !state.player.dead;
}

export function depositToDepot(
  state: GameState,
  itemQuery: string,
  qty: number,
  lang: Lang,
): DepotResult {
  if (!canUseDepot(state)) {
    return { ok: false, state, message: cityBlocked(lang) };
  }

  const found = findOwnedItemByQuery(state.player.inventory, itemQuery);
  if (!found) {
    const message =
      lang === "pt"
        ? `REGRA BLOQUEADA: Você não possui "${itemQuery}" na bolsa.`
        : `RULE BLOCKED: You don't own "${itemQuery}" in your backpack.`;
    return { ok: false, state, message };
  }

  const requested = Math.max(1, Math.floor(qty));
  const owned = found.qty;
  const worn = equippedCount(state.player, found.item.id);
  const freeQty = owned - worn;
  const iName = lang === "pt" ? found.item.namePt : found.item.name;

  if (isUniqueGear(found.item) && worn > 0 && freeQty <= 0) {
    const message =
      lang === "pt"
        ? `REGRA BLOQUEADA: ${iName} está equipado. Desequipe antes de depositar.`
        : `RULE BLOCKED: ${iName} is equipped. Unequip it before depositing.`;
    return { ok: false, state, message };
  }

  const movable = isUniqueGear(found.item) ? Math.min(requested, Math.max(0, freeQty)) : Math.min(requested, owned);
  if (movable <= 0) {
    const message =
      lang === "pt"
        ? `REGRA BLOQUEADA: Quantidade inválida para depositar ${iName}.`
        : `RULE BLOCKED: Invalid quantity to deposit ${iName}.`;
    return { ok: false, state, message };
  }

  const nextInv = convertCoinStacks(removeInventoryItem(state.player.inventory, found.item.id, movable));
  const nextDepot = convertCoinStacks(addInventoryItem(state.depot, found.item, movable));
  const message =
    lang === "pt"
      ? `Depositou ${iName}${movable > 1 ? ` x${movable}` : ""} no Depot.`
      : `Deposited ${iName}${movable > 1 ? ` x${movable}` : ""} in the Depot.`;

  return {
    ok: true,
    state: {
      ...state,
      player: { ...state.player, inventory: nextInv, gold: goldFromStacks(nextInv) },
      depot: nextDepot,
    },
    message,
  };
}

export function withdrawFromDepot(
  state: GameState,
  itemQuery: string,
  qty: number,
  lang: Lang,
): DepotResult {
  if (!canUseDepot(state)) {
    return { ok: false, state, message: cityBlocked(lang) };
  }

  const found = findDepotItem(state.depot, itemQuery);
  if (!found) {
    const message =
      lang === "pt"
        ? `REGRA BLOQUEADA: O Depot não tem "${itemQuery}".`
        : `RULE BLOCKED: The Depot does not have "${itemQuery}".`;
    return { ok: false, state, message };
  }

  const requested = Math.max(1, Math.floor(qty));
  const movable = Math.min(requested, found.qty);
  if (movable <= 0) {
    const message =
      lang === "pt"
        ? `REGRA BLOQUEADA: Quantidade inválida para retirar ${found.item.namePt}.`
        : `RULE BLOCKED: Invalid quantity to withdraw ${found.item.name}.`;
    return { ok: false, state, message };
  }

  const nextDepot = convertCoinStacks(removeInventoryItem(state.depot, found.item.id, movable));
  const nextInv = convertCoinStacks(addInventoryItem(state.player.inventory, found.item, movable));
  const iName = lang === "pt" ? found.item.namePt : found.item.name;
  const message =
    lang === "pt"
      ? `Retirou ${iName}${movable > 1 ? ` x${movable}` : ""} do Depot.`
      : `Withdrew ${iName}${movable > 1 ? ` x${movable}` : ""} from the Depot.`;

  return {
    ok: true,
    state: {
      ...state,
      player: { ...state.player, inventory: nextInv, gold: goldFromStacks(nextInv) },
      depot: nextDepot,
    },
    message,
  };
}

export function depotItemCount(state: GameState, itemId: string): number {
  return inventoryQty(state.depot, itemId);
}
