import { freeCap } from "../player/capacity";
import { callingLevel, trailName } from "../player/calling";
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
/**
 * And each trail, one of them. A Guardian of the shield fights with it in both hands and holds no weapon, and only that trail may wear one with
 * thorns; the one of the sword holds a sword; and so on for whoever has more than one kind.
 */
type Hand = { fits: (item: ItemDef) => boolean; tells: Record<Lang, string> };
const family = (...kinds: WeaponFamily[]) => (item: ItemDef) => kinds.includes(item.weaponFamily!);
const CLUB: Hand = { fits: family("club"), tells: { pt: "clavas", en: "clubs" } };
/** Both hands are on the shield. */
const NOTHING: Hand = { fits: () => false, tells: { pt: "o escudo", en: "the shield" } };
const ROD: Hand = { fits: (item) => family("rod")(item) && !item.beast, tells: { pt: "cajados comuns", en: "common rods" } };
const HANDS: Partial<Record<BranchId, [Hand, Hand, Hand]>> = {
  guardian: [NOTHING, { fits: family("sword"), tells: { pt: "espadas", en: "swords" } }, CLUB],
  berserker: [{ fits: family("axe"), tells: { pt: "machados", en: "axes" } }, { fits: family("sword"), tells: { pt: "espadas, com as duas mãos", en: "swords, in both hands" } }, { fits: family("sword", "axe"), tells: { pt: "espadas e machados", en: "swords and axes" } }],
  hunter: [{ fits: (item) => family("bow")(item) && !item.short, tells: { pt: "arcos longos", en: "long bows" } }, { fits: family("bow", "spear"), tells: { pt: "arcos e lanças", en: "bows and spears" } }, { fits: (item) => family("bow")(item) && item.short === true, tells: { pt: "arcos curtos", en: "short bows" } }],
  naturalist: [ROD, { fits: (item) => Boolean(item.beast), tells: { pt: "cajados de fera", en: "beast staves" } }, ROD],
};
const trailIn = (player: Pick<PlayerState, "progress">): number => player.progress?.arts?.[0] ?? 0;
/** Why the trail in use does not take this weapon or shield, or null when it does. */
export function trailBlock(player: PlayerState, item: ItemDef, lang: Lang): string | null {
  const pt = lang === "pt";
  if (item.kind === "shield") return item.thorns && trailIn(player) !== 0 ? (pt ? "Escudo com espinhos é só da trilha Escudo." : "A shield with thorns is only for the Shield trail.") : null;
  if (item.kind !== "weapon") return null;
  const hand = HANDS[player.branch]?.[trailIn(player)];
  if (hand === NOTHING) return pt ? "Na trilha Escudo, o escudo é a sua arma, com as duas mãos. Para usar esta, troque de trilha em Magias (K)." : "On the Shield trail the shield is your weapon, in both hands. To use this one, change trails in Spells (K).";
  return !hand || hand.fits(item) ? null : pt ? `A sua trilha só usa ${hand.tells.pt}. Troque de trilha em Magias (K) para usar ${item.namePt}.` : `Your trail only wields ${hand.tells.en}. Change trails in Spells (K) to use ${item.name}.`;
}
export function weaponRestrictionMessage(branch: BranchId, lang: Lang): string {
  const arms = WIELDS[branch].map((family) => ARMS[family][lang]).join(lang === "pt" ? " e " : " and ");
  return lang === "pt" ? `${CALLING[branch].pt} só usa ${arms}.` : `The ${CALLING[branch].en} only wields ${arms}.`;
}

/** Clothes come in three makes, and each class wears its own. The Elementalist wears two. */
export type Make = NonNullable<ItemDef["make"]>;
export const WEARS: Record<BranchId, Make[]> = {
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
  const other = trailBlock(player, item, lang);
  if (other) return other;
  if (item.make && !WEARS[player.branch].includes(item.make)) {
    const makes = WEARS[player.branch].map((make) => MAKE_NAMES[make][lang].toLowerCase()).join(lang === "pt" ? " e " : " and ");
    return lang === "pt" ? `${item.namePt} é de ${MAKE_NAMES[item.make].pt.toLowerCase()}. A sua classe usa ${makes}.` : `${item.name} is ${MAKE_NAMES[item.make].en.toLowerCase()}. Your class wears ${makes}.`;
  }
  if (item.minLevel && player.level < item.minLevel) {
    return lang === "pt" ? `${item.namePt} exige nível ${item.minLevel}.` : `${item.name} needs level ${item.minLevel}.`;
  }
  return masteryBlock(player, item, lang);
}
/** Weapons and shields also ask for the hand that knows them: the level of the trail in use, not of the character. */
export function masteryBlock(player: PlayerState, item: ItemDef, lang: Lang): string | null {
  if ((item.kind !== "weapon" && item.kind !== "shield") || !item.minLevel) return null;
  const mine = callingLevel(player);
  if (mine >= item.minLevel) return null;
  return lang === "pt" ? `${item.namePt} exige maestria ${item.minLevel} em ${trailName(player, "pt")}. A sua é ${mine}. Lute nesta trilha para subir.` : `${item.name} needs mastery ${item.minLevel} in ${trailName(player, "en")}. Yours is ${mine}. Fight on this trail to raise it.`;
}

/** Whoever fights with the shield puts the weapon away, and never goes without a shield: a plain one of wood is always at hand. */
function shieldOnly(player: PlayerState): PlayerState {
  let next = player.equipment.weapon ? applyUnequip(player, "weapon") : player;
  if (next.equipment.shield) return next;
  const own = next.inventory.map(({ item }) => item).filter((item) => item.kind === "shield" && equipBlock(next, item, "en") === null).sort((a, b) => (b.minLevel ?? 1) - (a.minLevel ?? 1) || (b.defBonus ?? 0) - (a.defBonus ?? 0))[0];
  if (!own) next = { ...next, inventory: addInventoryItem(next.inventory, ITEMS.wooden_shield, 1) };
  return applyEquip(next, own ?? ITEMS.wooden_shield);
}
export function ensureGuardianClub(player: PlayerState): PlayerState {
  if (player.branch !== "guardian") return player;
  if (trailIn(player) === 0) return shieldOnly(player);
  if (player.equipment.weapon && weaponAllowedFor(player, player.equipment.weapon)) return player;
  const ownedClub = player.inventory.find((entry) => entry.item.kind === "weapon" && equipBlock(player, entry.item, "en") === null)?.item;
  const club = ownedClub ?? (trailIn(player) === 1 ? ITEMS.iron_sword : ITEMS.club);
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

/** After changing trails: what the new one does not take goes to the bag, and the best that it does comes to the hand. */
export function fitHands(player: PlayerState): { player: PlayerState; took: ItemDef[]; missing: string | null } {
  let next = player;
  const took: ItemDef[] = [];
  for (const slot of ["weapon", "shield"] as const) { const worn = next.equipment[slot]; if (worn && (trailBlock(next, worn, "en") || masteryBlock(next, worn, "en"))) next = applyUnequip(next, slot); }
  const best = (kind: "weapon" | "shield") => next.inventory.map(({ item }) => item).filter((item) => item.kind === kind && equipBlock(next, item, "en") === null).sort((a, b) => (b.minLevel ?? 1) - (a.minLevel ?? 1) || (b.attack ?? b.defBonus ?? 0) - (a.attack ?? a.defBonus ?? 0))[0];
  for (const slot of ["weapon", ...(player.branch === "guardian" ? ["shield"] : [])] as ("weapon" | "shield")[]) {
    if (next.equipment[slot]) continue;
    const item = best(slot);
    if (item) { next = applyEquip(next, item); took.push(item); }
  }
  const hand = HANDS[player.branch]?.[trailIn(player)];
  return { player: next, took, missing: hand === NOTHING ? (next.equipment.shield ? null : "shield") : next.equipment.weapon ? null : hand?.tells.pt ?? "weapon" };
}
/** The plainest weapon of a trail, handed over once to whoever walks into it with empty hands. */
const FIRST_ARM: Partial<Record<BranchId, [string, string, string]>> = { guardian: ["wooden_shield", "iron_sword", "wooden_club"], berserker: ["hand_axe", "iron_sword", "hand_axe"], hunter: ["training_bow", "training_bow", "short_bow"], naturalist: ["snakebite_rod", "wild_staff", "snakebite_rod"],
  elemental: ["apprentice_wand", "apprentice_wand", "apprentice_wand"], curse: ["apprentice_wand", "apprentice_wand", "apprentice_wand"], classic: ["snakebite_rod", "snakebite_rod", "snakebite_rod"], assassin: ["assassin_dagger", "assassin_dagger", "assassin_dagger"] };
export function lendArm(player: PlayerState): PlayerState {
  const trail = trailIn(player);
  const id = FIRST_ARM[player.branch]?.[trail];
  if (!id || (ITEMS[id].kind === "shield" ? player.equipment.shield : player.equipment.weapon) || player.progress.lent?.includes(trail) || equipBlock(player, ITEMS[id], "en")) return player;
  return { ...player, inventory: [...player.inventory, { item: ITEMS[id], qty: 1 }], progress: { ...player.progress, lent: [...(player.progress.lent ?? []), trail] } };
}
export const handTells = (player: PlayerState, lang: Lang): string => HANDS[player.branch]?.[trailIn(player)].tells[lang] ?? WIELDS[player.branch].map((kind) => ARMS[kind][lang]).join(", ");
