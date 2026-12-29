import { freeCap } from "../player/capacity";
import { ITEMS } from "../content/data";
import { addInventoryItem, applyEquip, applyUnequip, removeInventoryItem } from "../helpers";
import type { BranchId, EquipSlot, InventoryEntry, ItemDef, Lang, PlayerState, VocationId } from "../types";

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
    pt: "Arqueiro só pode equipar armas de longo alcance (arcos e lanças). Adagas são do Assassino.",
    en: "Archer can only equip ranged weapons (bows and spears). Daggers belong to the Assassin.",
  },
};

const GUARDIAN_WEAPON_MESSAGE = {
  pt: "Guardião só pode equipar clavas e espadas.",
  en: "Guardian can only equip clubs and swords.",
};

const BERSERKER_WEAPON_MESSAGE = {
  pt: "Berserker só pode equipar espadas, machados e clavas.",
  en: "Berserker can only equip swords, axes, and clubs.",
};

export function weaponAllowedFor(player: PlayerState, item: ItemDef): boolean {
  if (item.kind !== "weapon") return true;
  if (player.vocation === "knight" && player.branch === "guardian") {
    return item.weaponFamily === "club" || item.weaponFamily === "sword";
  }
  if (item.beast) return player.branch === "naturalist";
  if (item.weaponFamily === "dagger") return player.branch === "assassin";
  if (item.allowedVocations && item.allowedVocations.length > 0) {
    return item.allowedVocations.includes(player.vocation);
  }
  if (item.weaponFamily === "wand") return player.vocation === "mage";
  if (item.weaponFamily === "rod") return player.vocation === "healer";
  if (item.weaponFamily === "bow" || item.weaponFamily === "spear") return player.vocation === "archer";
  if (item.weaponFamily === "club") {
    return player.vocation === "knight";
  }
  if (item.weaponFamily === "sword" || item.weaponFamily === "axe") {
    return player.vocation === "knight" && (item.weaponFamily === "sword" || player.branch !== "guardian");
  }
  return false;
}

export function weaponRestrictionMessage(
  vocationOrPlayer: VocationId | PlayerState,
  lang: Lang,
  branch?: BranchId,
): string {
  const vocation = typeof vocationOrPlayer === "string" ? vocationOrPlayer : vocationOrPlayer.vocation;
  const resolvedBranch = typeof vocationOrPlayer === "string" ? branch : vocationOrPlayer.branch;
  if (vocation === "knight" && resolvedBranch === "guardian") {
    return lang === "pt" ? GUARDIAN_WEAPON_MESSAGE.pt : GUARDIAN_WEAPON_MESSAGE.en;
  }
  if (vocation === "knight" && resolvedBranch === "berserker") {
    return lang === "pt" ? BERSERKER_WEAPON_MESSAGE.pt : BERSERKER_WEAPON_MESSAGE.en;
  }
  return lang === "pt" ? VOCATION_WEAPON_MESSAGE[vocation].pt : VOCATION_WEAPON_MESSAGE[vocation].en;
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
  if (item.kind === "weapon" && !weaponAllowedFor(player, item)) return weaponRestrictionMessage(player, lang);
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
