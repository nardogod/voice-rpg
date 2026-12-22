import { addGoldValue, goldFromStacks } from "./coins";
import { addInventoryItem } from "./helpers";
import type { InventoryEntry, ItemDef, Lang, PlayerState, VocationId } from "./types";

export const CAP_BASE = 400;
export const CAP_PER_LEVEL: Record<VocationId, number> = {
  knight: 25,
  archer: 20,
  mage: 10,
  healer: 10,
};

export function itemWeight(item: ItemDef): number {
  return item.weight;
}

export function stackWeight(item: ItemDef, qty: number): number {
  return roundWeight(itemWeight(item) * Math.max(0, qty));
}

export function roundWeight(value: number): number {
  return Math.round(value * 10) / 10;
}

export function maxCap(player: PlayerState): number {
  return CAP_BASE + player.level * CAP_PER_LEVEL[player.vocation];
}

export function carriedWeight(player: PlayerState): number {
  const seen = new Set<string>();
  let total = 0;
  for (const entry of player.inventory) {
    total += stackWeight(entry.item, entry.qty);
    seen.add(entry.item.id);
  }
  const equipped = [
    player.equipment.head,
    player.equipment.armor,
    player.equipment.legs,
    player.equipment.boots,
    player.equipment.weapon,
    player.equipment.shield,
    player.equippedRing,
  ];
  for (const item of equipped) {
    if (item && !seen.has(item.id)) {
      total += itemWeight(item);
      seen.add(item.id);
    }
  }
  return roundWeight(total);
}

export function freeCap(player: PlayerState): number {
  return roundWeight(maxCap(player) - carriedWeight(player));
}

export function canCarry(player: PlayerState, item: ItemDef, qty = 1): boolean {
  return stackWeight(item, qty) <= freeCap(player) + 1e-9;
}

export function capTone(player: PlayerState): "ok" | "low" | "full" {
  const free = freeCap(player);
  if (free <= 0) return "full";
  if (free <= Math.max(20, maxCap(player) * 0.15)) return "low";
  return "ok";
}

export function formatCap(player: PlayerState): string {
  return `${freeCap(player)}`;
}

export function overweightMessage(item: ItemDef, qty: number, player: PlayerState, lang: Lang): string {
  const name = lang === "pt" ? item.namePt : item.name;
  const need = stackWeight(item, qty);
  const free = freeCap(player);
  return lang === "pt"
    ? `REGRA BLOQUEADA: Sem Cap! ${name}${qty > 1 ? ` x${qty}` : ""} pesa ${need} oz, você só tem ${free} oz livres.`
    : `RULE BLOCKED: Not enough Cap! ${name}${qty > 1 ? ` x${qty}` : ""} weighs ${need} oz, you only have ${free} oz free.`;
}

export function leftBehindMessage(item: ItemDef, qty: number, lang: Lang): string {
  const name = lang === "pt" ? item.namePt : item.name;
  return lang === "pt"
    ? `Sem Cap! Deixou para trás: ${name}${qty > 1 ? ` x${qty}` : ""}.`
    : `No Cap! Left behind: ${name}${qty > 1 ? ` x${qty}` : ""}.`;
}

export function tryAddItem(
  player: PlayerState,
  item: ItemDef,
  qty: number,
  lang: Lang,
): { player: PlayerState; taken: number; left: number; note: string | null } {
  const free = freeCap(player);
  const unit = itemWeight(item);
  const fit = unit <= 0 ? qty : Math.min(qty, Math.floor((free + 1e-9) / unit));
  if (fit <= 0) {
    return { player, taken: 0, left: qty, note: leftBehindMessage(item, qty, lang) };
  }
  const inventory = addInventoryItem(player.inventory, item, fit);
  const next = { ...player, inventory, gold: goldFromStacks(inventory) };
  const left = qty - fit;
  return {
    player: next,
    taken: fit,
    left,
    note: left > 0 ? leftBehindMessage(item, left, lang) : null,
  };
}

export function tryAddGold(
  player: PlayerState,
  goldGain: number,
  lang: Lang,
): { player: PlayerState; taken: number; left: number; note: string | null } {
  const gain = Math.max(0, Math.floor(goldGain));
  if (gain <= 0) return { player, taken: 0, left: 0, note: null };
  let lo = 0;
  let hi = gain;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    const candidate = addGoldValue(player, mid);
    if (carriedWeight(candidate) <= maxCap(player) + 1e-9) lo = mid;
    else hi = mid - 1;
  }
  const next = lo > 0 ? addGoldValue(player, lo) : player;
  const left = gain - lo;
  return {
    player: next,
    taken: lo,
    left,
    note:
      left > 0
        ? lang === "pt"
          ? `Sem Cap! Deixou para trás: ${left} ouro.`
          : `No Cap! Left behind: ${left} gold.`
        : null,
  };
}

export function inventoryWeight(inv: InventoryEntry[]): number {
  return roundWeight(inv.reduce((sum, entry) => sum + stackWeight(entry.item, entry.qty), 0));
}
