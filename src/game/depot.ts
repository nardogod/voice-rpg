import { canCarry, freeCap, inventoryWeight, overweightMessage } from "./capacity";
import { convertCoinStacks, goldFromStacks, isCoinItem } from "./coins";
import {
  addInventoryItem,
  equippedCount,
  findOwnedItemByQuery,
  inventoryQty,
  isCityZone,
  isUniqueGear,
  normalizeText,
  removeInventoryItem,
} from "./helpers";
import type { GameState, InventoryEntry, ItemDef, Lang } from "./types";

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

  if (!canCarry(state.player, found.item, movable)) {
    return { ok: false, state, message: overweightMessage(found.item, movable, state.player, lang) };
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

export function isAllCoinsQuery(query: string): boolean {
  const q = normalizeText(query);
  return /^(?:todas as |all )?(?:moedas?|coins?|ouro|gold|dinheiro|gp)$/.test(q);
}

export function isDepositAllQuery(query: string): boolean {
  const q = normalizeText(query);
  return /^(?:tudo|all|everything|tudo da bolsa|all items)$/.test(q);
}

function movableQty(state: GameState, item: ItemDef, owned: number): number {
  if (!isUniqueGear(item)) return owned;
  return Math.max(0, owned - equippedCount(state.player, item.id));
}

function moveBackpackStacks(
  state: GameState,
  stacks: InventoryEntry[],
): { inventory: InventoryEntry[]; depot: InventoryEntry[] } {
  let inventory = state.player.inventory;
  let depot = state.depot;
  for (const stack of stacks) {
    inventory = removeInventoryItem(inventory, stack.item.id, stack.qty);
    depot = addInventoryItem(depot, stack.item, stack.qty);
  }
  return {
    inventory: convertCoinStacks(inventory),
    depot: convertCoinStacks(depot),
  };
}

function coinSummary(stacks: InventoryEntry[], lang: Lang): string {
  return stacks
    .map((entry) => {
      const name = lang === "pt" ? entry.item.namePt : entry.item.name;
      return entry.qty > 1 ? `${name} x${entry.qty}` : name;
    })
    .join(", ");
}

export function depositCoinsToDepot(state: GameState, lang: Lang): DepotResult {
  if (!canUseDepot(state)) {
    return { ok: false, state, message: cityBlocked(lang) };
  }
  const coins = state.player.inventory.filter((entry) => isCoinItem(entry.item) && entry.qty > 0);
  if (coins.length === 0) {
    const message =
      lang === "pt"
        ? "REGRA BLOQUEADA: Você não tem moedas na bolsa."
        : "RULE BLOCKED: You have no coins in your backpack.";
    return { ok: false, state, message };
  }
  const moved = moveBackpackStacks(state, coins);
  const message =
    lang === "pt"
      ? `Depositou as moedas no Depot: ${coinSummary(coins, lang)}.`
      : `Deposited coins in the Depot: ${coinSummary(coins, lang)}.`;
  return {
    ok: true,
    state: {
      ...state,
      player: { ...state.player, inventory: moved.inventory, gold: goldFromStacks(moved.inventory) },
      depot: moved.depot,
    },
    message,
  };
}

export function withdrawCoinsFromDepot(state: GameState, lang: Lang): DepotResult {
  if (!canUseDepot(state)) {
    return { ok: false, state, message: cityBlocked(lang) };
  }
  const coins = state.depot.filter((entry) => isCoinItem(entry.item) && entry.qty > 0);
  if (coins.length === 0) {
    const message =
      lang === "pt"
        ? "REGRA BLOQUEADA: O Depot não tem moedas."
        : "RULE BLOCKED: The Depot has no coins.";
    return { ok: false, state, message };
  }
  const coinWeight = inventoryWeight(coins);
  if (coinWeight > freeCap(state.player) + 1e-9) {
    const message =
      lang === "pt"
        ? `REGRA BLOQUEADA: Sem Cap! As moedas do Depot pesam ${coinWeight} oz, você só tem ${freeCap(state.player)} oz livres.`
        : `RULE BLOCKED: Not enough Cap! Depot coins weigh ${coinWeight} oz, you only have ${freeCap(state.player)} oz free.`;
    return { ok: false, state, message };
  }
  let depot = state.depot;
  let inventory = state.player.inventory;
  for (const stack of coins) {
    depot = removeInventoryItem(depot, stack.item.id, stack.qty);
    inventory = addInventoryItem(inventory, stack.item, stack.qty);
  }
  const nextInv = convertCoinStacks(inventory);
  const nextDepot = convertCoinStacks(depot);
  const message =
    lang === "pt"
      ? `Retirou as moedas do Depot: ${coinSummary(coins, lang)}.`
      : `Withdrew coins from the Depot: ${coinSummary(coins, lang)}.`;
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

export function depositAllToDepot(state: GameState, lang: Lang): DepotResult {
  if (!canUseDepot(state)) {
    return { ok: false, state, message: cityBlocked(lang) };
  }
  const stacks: InventoryEntry[] = [];
  for (const entry of state.player.inventory) {
    const qty = movableQty(state, entry.item, entry.qty);
    if (qty > 0) stacks.push({ item: entry.item, qty });
  }
  if (stacks.length === 0) {
    const message =
      lang === "pt"
        ? "REGRA BLOQUEADA: Não há itens livres na bolsa para depositar."
        : "RULE BLOCKED: There are no free backpack items to deposit.";
    return { ok: false, state, message };
  }
  const moved = moveBackpackStacks(state, stacks);
  const message =
    lang === "pt"
      ? `Depositou tudo o que estava livre na bolsa: ${coinSummary(stacks, lang)}.`
      : `Deposited every free backpack item: ${coinSummary(stacks, lang)}.`;
  return {
    ok: true,
    state: {
      ...state,
      player: { ...state.player, inventory: moved.inventory, gold: goldFromStacks(moved.inventory) },
      depot: moved.depot,
    },
    message,
  };
}
