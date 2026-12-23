import { canCarry } from "./capacity";
import { addInventoryItem, applyUnequip, inventoryQty } from "./helpers";
import type { InventoryEntry, ItemDef, Lang, PlayerState, VocationId } from "./types";

const VOCATION_WEAPON_MESSAGE: Record<VocationId, { pt: string; en: string }> = {
  mage: {
    pt: "Mago só pode equipar varinhas (wands).",
    en: "Mage can only equip wands.",
  },
  healer: {
    pt: "Curandeiro só pode equipar cajados (rods).",
    en: "Healer can only equip rods.",
  },
  knight: {
    pt: "Cavaleiro só pode equipar armas corpo a corpo (espadas, machados e clavas).",
    en: "Knight can only equip melee weapons (swords, axes, and clubs).",
  },
  archer: {
    pt: "Arqueiro só pode equipar armas de longo alcance (arcos, bestas e lanças).",
    en: "Archer can only equip ranged weapons (bows, crossbows, and spears).",
  },
};

export function weaponAllowedFor(player: PlayerState, item: ItemDef): boolean {
  if (item.kind !== "weapon") return true;
  if (item.allowedVocations && item.allowedVocations.length > 0) {
    return item.allowedVocations.includes(player.vocation);
  }
  if (item.weaponFamily === "wand") return player.vocation === "mage";
  if (item.weaponFamily === "rod") return player.vocation === "healer";
  if (item.weaponFamily === "bow" || item.weaponFamily === "spear") return player.vocation === "archer";
  if (item.weaponFamily === "sword" || item.weaponFamily === "axe" || item.weaponFamily === "club") {
    return player.vocation === "knight";
  }
  return false;
}

export function weaponRestrictionMessage(vocation: VocationId, lang: Lang): string {
  return lang === "pt" ? VOCATION_WEAPON_MESSAGE[vocation].pt : VOCATION_WEAPON_MESSAGE[vocation].en;
}

export function unequipIllegalWeapon(
  player: PlayerState,
  depot: InventoryEntry[],
): { player: PlayerState; depot: InventoryEntry[]; movedToDepot: boolean } {
  const weapon = player.equipment.weapon;
  if (!weapon || weaponAllowedFor(player, weapon)) {
    return { player, depot, movedToDepot: false };
  }
  let next = applyUnequip(player, "weapon");
  if (inventoryQty(next.inventory, weapon.id) > 0) {
    return { player: next, depot, movedToDepot: false };
  }
  if (canCarry(next, weapon, 1)) {
    next = { ...next, inventory: addInventoryItem(next.inventory, weapon, 1) };
    return { player: next, depot, movedToDepot: false };
  }
  const existing = depot.find((entry) => entry.item.id === weapon.id);
  const nextDepot = existing
    ? depot.map((entry) => (entry.item.id === weapon.id ? { ...entry, qty: entry.qty + 1 } : entry))
    : [...depot, { item: weapon, qty: 1 }];
  return { player: next, depot: nextDepot, movedToDepot: true };
}
