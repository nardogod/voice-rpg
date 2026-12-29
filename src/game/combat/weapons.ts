import { freeCap } from "../player/capacity";
import { ITEMS } from "../content/data";
import { addInventoryItem, applyEquip, applyUnequip, removeInventoryItem } from "../helpers";
import type { BranchId, EquipSlot, InventoryEntry, ItemDef, Lang, PlayerState, WeaponFamily } from "../types";

/** Each calling has weapons of its own, and no other. */
const WIELDS: Record<BranchId, WeaponFamily[]> = {
  guardian: ["club", "sword"], berserker: ["sword", "axe"], elemental: ["wand"], curse: ["wand"],
  classic: ["rod"], naturalist: ["rod"], hunter: ["bow", "spear"], assassin: ["dagger"],
};
export const wieldsOf = (branch: BranchId): WeaponFamily[] => WIELDS[branch];
const ARMS: Record<WeaponFamily, Record<Lang, string>> = {
  sword: { pt: "espadas", en: "swords" }, axe: { pt: "machados", en: "axes" }, club: { pt: "clavas", en: "clubs" }, bow: { pt: "arcos", en: "bows" },
  spear: { pt: "lanças", en: "spears" }, dagger: { pt: "adagas", en: "daggers" }, wand: { pt: "varinhas", en: "wands" }, rod: { pt: "cajados", en: "rods" },
};
const CALLING: Record<BranchId, Record<Lang, string>> = {
  guardian: { pt: "Guardião", en: "Guardian" }, berserker: { pt: "Berserker", en: "Berserker" }, elemental: { pt: "Elementalista", en: "Elementalist" }, curse: { pt: "Mago da Maldição", en: "Curse mage" },
  classic: { pt: "Curandeiro", en: "Healer" }, naturalist: { pt: "Naturalista", en: "Naturalist" }, hunter: { pt: "Caçador", en: "Hunter" }, assassin: { pt: "Assassino", en: "Assassin" },
};

export function weaponAllowedFor(player: Pick<PlayerState, "branch" | "vocation">, item: ItemDef): boolean {
  if (item.kind !== "weapon") return true;
  if (!item.weaponFamily || !WIELDS[player.branch].includes(item.weaponFamily)) return false;
  if (item.beast) return player.branch === "naturalist";
  return !item.allowedVocations?.length || item.allowedVocations.includes(player.vocation);
}
export function weaponRestrictionMessage(branch: BranchId, lang: Lang): string {
  const arms = WIELDS[branch].map((family) => ARMS[family][lang]).join(lang === "pt" ? " e " : " and ");
  return lang === "pt" ? `${CALLING[branch].pt} só usa ${arms}.` : `The ${CALLING[branch].en} only wields ${arms}.`;
}

/** Clothes come in three makes, and each class wears its own. The Elementalist wears two. */
export type Make = NonNullable<ItemDef["make"]>;
const WEARS: Record<BranchId, Make[]> = {
  guardian: ["plate"], berserker: ["leather"], hunter: ["leather"], assassin: ["leather"],
  elemental: ["cloth", "leather"], curse: ["cloth"], classic: ["cloth"], naturalist: ["cloth"],
};
export const MAKE_NAMES: Record<Make, Record<Lang, string>> = {
  plate: { pt: "Placa", en: "Plate" }, leather: { pt: "Couro", en: "Leather" }, cloth: { pt: "Tecido", en: "Cloth" },
};
export const makesOf = (player: PlayerState): Make[] => WEARS[player.branch];

/** Whether the item is made for this class at all, whatever its level. */
export function gearFits(player: PlayerState, item: ItemDef): boolean {
  if (item.kind === "shield") return player.branch === "guardian";
  return weaponAllowedFor(player, item) && (!item.make || WEARS[player.branch].includes(item.make));
}

/** Why this character cannot wear the item, or null when they can. */
export function equipBlock(player: PlayerState, item: ItemDef, lang: Lang): string | null {
  if (item.kind === "weapon" && !weaponAllowedFor(player, item)) return weaponRestrictionMessage(player.branch, lang);
  if (item.make && !WEARS[player.branch].includes(item.make)) {
    const makes = WEARS[player.branch].map((make) => MAKE_NAMES[make][lang].toLowerCase()).join(lang === "pt" ? " e " : " and ");
    return lang === "pt" ? `${item.namePt} é de ${MAKE_NAMES[item.make].pt.toLowerCase()}. A sua classe usa ${makes}.` : `${item.name} is ${MAKE_NAMES[item.make].en.toLowerCase()}. Your class wears ${makes}.`;
  }
  if (item.minLevel && player.level < item.minLevel) {
    return lang === "pt" ? `${item.namePt} exige nível ${item.minLevel}.` : `${item.name} needs level ${item.minLevel}.`;
  }
  return null;
}

export function ensureGuardianClub(player: PlayerState): PlayerState {
  if (player.branch !== "guardian") return player;
  if (player.equipment.weapon && weaponAllowedFor(player, player.equipment.weapon)) return player;
  const ownedClub = player.inventory.find((entry) => entry.item.weaponFamily === "club")?.item;
  const club = ownedClub ?? ITEMS.club;
  let next = player;
  if (!ownedClub) {
    next = { ...next, inventory: addInventoryItem(next.inventory, club, 1) };
  }
  return applyEquip(next, club);
}

/** Takes a piece off into the bag, or into the Depot when the character is over their capacity. */
export function stashWorn(
  player: PlayerState,
  slot: EquipSlot,
  depot: InventoryEntry[],
): { player: PlayerState; depot: InventoryEntry[]; movedToDepot: boolean } {
  const item = player.equipment[slot];
  if (!item) return { player, depot, movedToDepot: false };
  const next = applyUnequip(player, slot);
  if (freeCap(next) >= 0) return { player: next, depot, movedToDepot: false };
  return {
    player: { ...next, inventory: removeInventoryItem(next.inventory, item.id) },
    depot: addInventoryItem(depot, item),
    movedToDepot: true,
  };
}

export function unequipIllegalWeapon(
  player: PlayerState,
  depot: InventoryEntry[],
): { player: PlayerState; depot: InventoryEntry[]; movedToDepot: boolean } {
  const weapon = player.equipment.weapon;
  if (!weapon || weaponAllowedFor(player, weapon)) {
    return { player: ensureGuardianClub(player), depot, movedToDepot: false };
  }
  const stashed = stashWorn(player, "weapon", depot);
  return { ...stashed, player: ensureGuardianClub(stashed.player) };
}
