import { ITEMS } from "../content/data";
import type { InventoryEntry, ItemDef, PlayerState } from "../types";

export const COIN_STACK_LIMIT = 100;
export const GOLD_COIN_ID = "gold_coin";
export const PLATINUM_COIN_ID = "platinum_coin";
export const CRYSTAL_COIN_ID = "crystal_coin";

const COIN_VALUES: Record<string, number> = {
  [GOLD_COIN_ID]: 1,
  [PLATINUM_COIN_ID]: 100,
  [CRYSTAL_COIN_ID]: 10000,
};

export function isCoinItem(item: ItemDef): boolean {
  return item.kind === "coin" || item.id in COIN_VALUES;
}

export function coinUnitValue(item: ItemDef): number {
  return COIN_VALUES[item.id] ?? 0;
}

export function goldFromStacks(inv: InventoryEntry[]): number {
  return inv.reduce((sum, entry) => sum + coinUnitValue(entry.item) * entry.qty, 0);
}

export function coinStacksFromGold(totalGold: number): InventoryEntry[] {
  let remaining = Math.max(0, Math.floor(totalGold));
  const crystal = Math.floor(remaining / 10000);
  remaining %= 10000;
  const platinum = Math.floor(remaining / 100);
  const gold = remaining % 100;
  const stacks: InventoryEntry[] = [];
  if (crystal > 0) stacks.push({ item: ITEMS.crystal_coin, qty: crystal });
  if (platinum > 0) stacks.push({ item: ITEMS.platinum_coin, qty: platinum });
  if (gold > 0) stacks.push({ item: ITEMS.gold_coin, qty: gold });
  return stacks;
}

export function convertCoinStacks(inv: InventoryEntry[]): InventoryEntry[] {
  const coins = inv.filter((entry) => isCoinItem(entry.item));
  if (coins.length === 0) return inv;
  const rest = inv.filter((entry) => !isCoinItem(entry.item));
  return [...coinStacksFromGold(goldFromStacks(coins)), ...rest];
}

export function withBackpackGold(player: PlayerState, inventory: InventoryEntry[]): PlayerState {
  const nextInv = convertCoinStacks(inventory);
  return {
    ...player,
    inventory: nextInv,
    gold: goldFromStacks(nextInv),
  };
}

export function addGoldValue(player: PlayerState, amount: number): PlayerState {
  const nextTotal = goldFromStacks(player.inventory) + Math.max(0, Math.floor(amount));
  const rest = player.inventory.filter((entry) => !isCoinItem(entry.item));
  return withBackpackGold(player, [...coinStacksFromGold(nextTotal), ...rest]);
}

export function spendGoldValue(player: PlayerState, amount: number): PlayerState | null {
  const cost = Math.max(0, Math.floor(amount));
  const current = goldFromStacks(player.inventory);
  if (current < cost) return null;
  const rest = player.inventory.filter((entry) => !isCoinItem(entry.item));
  return withBackpackGold(player, [...coinStacksFromGold(current - cost), ...rest]);
}

export function ensureBackpackCoins(inventory: InventoryEntry[], fallbackGold: number): InventoryEntry[] {
  if (inventory.some((entry) => isCoinItem(entry.item))) {
    return convertCoinStacks(inventory);
  }
  return convertCoinStacks([...coinStacksFromGold(fallbackGold), ...inventory]);
}

export function splitCoinDisplayStacks(inv: InventoryEntry[]): InventoryEntry[] {
  const slots: InventoryEntry[] = [];
  for (const entry of inv) {
    if (!isCoinItem(entry.item) || entry.qty <= COIN_STACK_LIMIT) {
      slots.push(entry);
      continue;
    }
    let left = entry.qty;
    while (left > 0) {
      const qty = Math.min(COIN_STACK_LIMIT, left);
      slots.push({ item: entry.item, qty });
      left -= qty;
    }
  }
  return slots;
}
