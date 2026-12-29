import { ITEMS } from "../content/data";
import type { EquipSlot, ItemDef, PlayerState } from "../types";
import { type Make, gearFits, makesOf, trailBlock, weaponAllowedFor } from "../combat/weapons";

/** The same piece in each make. Whoever wears the wrong one gets theirs, with its forge and stars. */
const SETS: Record<Make, string>[] = [
  { plate: "steel_helmet", leather: "tanned_hood", cloth: "arcane_hat" },
  { plate: "steel_armor", leather: "tanned_coat", cloth: "arcane_robe" },
  { plate: "steel_legs", leather: "tanned_legs", cloth: "arcane_legs" },
  { plate: "steel_boots", leather: "tanned_boots", cloth: "arcane_boots" },
  { plate: "chain_armor", leather: "tanned_coat", cloth: "arcane_robe" },
  { plate: "orc_helmet", leather: "stalker_hood", cloth: "silk_hat" },
  { plate: "orc_armor", leather: "stalker_coat", cloth: "silk_robe" },
  { plate: "orc_legs", leather: "stalker_legs", cloth: "silk_legs" },
  { plate: "orc_boots", leather: "stalker_boots", cloth: "silk_boots" },
  { plate: "warlord_helmet", leather: "stalker_hood", cloth: "silk_hat" },
  { plate: "ancient_helmet", leather: "ancient_hood", cloth: "ancient_hat" },
  { plate: "ancient_armor", leather: "ancient_coat", cloth: "ancient_robe" },
];

/** For what has no twin: the finest piece of the right make that asks for no more level. */
function nearest(item: ItemDef, make: Make): string | null {
  const least = (entry: ItemDef) => entry.minLevel ?? 1;
  return Object.values(ITEMS).filter((entry) => entry.make === make && entry.kind === item.kind && least(entry) <= Math.max(1, least(item))).sort((a, b) => least(b) - least(a) || (b.defBonus ?? 0) - (a.defBonus ?? 0))[0]?.id ?? null;
}

export function retailor(player: PlayerState): PlayerState {
  player = learnedLeather(player);
  let { equipment, progress } = player;
  for (const slot of ["head", "armor", "legs", "boots"] as EquipSlot[]) {
    const item = equipment[slot];
    if (!item?.make || gearFits(player, item)) continue;
    const row = SETS.find((entry) => entry[item.make!] === item.id);
    const id = row?.[makesOf(player)[0]] ?? nearest(item, makesOf(player)[0]);
    equipment = { ...equipment, [slot]: id ? ITEMS[id] : null };
    if (!id) continue;
    const carry = (rows: Record<string, number>) => (rows[item.id] ? { ...rows, [id]: Math.max(rows[id] ?? 0, rows[item.id]) } : rows);
    progress = { ...progress, forge: carry(progress.forge), quality: carry(progress.quality) };
  }
  return equipment === player.equipment ? player : { ...player, equipment, progress };
}

/** The Berserker wore plate until December 2026: what it learned in it goes along to the leather. */
function learnedLeather(player: PlayerState): PlayerState {
  const { mastery } = player.progress;
  if (player.branch !== "berserker" || !mastery?.plate || (mastery.leather ?? 0) >= mastery.plate) return player;
  const { plate, ...rest } = mastery;
  return { ...player, progress: { ...player.progress, mastery: { ...rest, leather: plate } } };
}

/**
 * The day the short bow and the beast staves came, two trails began to ask for them. Whoever was already on one of
 * these trails gets the twin of the weapon in hand, forge and all. It happens once: after that the choice is theirs.
 */
export function twinned(player: PlayerState): PlayerState {
  if (player.progress.twinned) return player;
  const done = { ...player, progress: { ...player.progress, twinned: true } };
  const item = player.equipment.weapon, trail = player.progress.arts?.[0] ?? 0;
  const archer = player.branch === "hunter" && trail === 2 && item?.weaponFamily === "bow" && !item.short;
  const wild = player.branch === "naturalist" && trail === 1 && item && !item.beast;
  if (!item || !(archer || wild)) return done;
  const twin = Object.values(ITEMS)
    .filter((entry) => (archer ? entry.short : entry.beast === "werewolf") && (entry.minLevel ?? 1) <= Math.max(1, Math.min(player.level, item.minLevel ?? 1)))
    .sort((a, b) => (b.minLevel ?? 1) - (a.minLevel ?? 1) || (b.attack ?? 0) - (a.attack ?? 0))[0];
  if (!twin) return done;
  const carry = (rows: Record<string, number>) => (rows[item.id] ? { ...rows, [twin.id]: Math.max(rows[twin.id] ?? 0, rows[item.id]) } : rows);
  return { ...done, equippedWeapon: twin, equipment: { ...player.equipment, weapon: twin }, progress: { ...done.progress, forge: carry(done.progress.forge), quality: carry(done.progress.quality) } };
}

/** Since each calling has weapons of its own, whoever held another kind gets one of theirs, as good and with the same forge. */
export function rearmed(player: PlayerState): PlayerState {
  const item = player.equipment.weapon;
  if (!item || (weaponAllowedFor(player, item) && !trailBlock(player, item, "en")) || !item.allowedVocations?.includes(player.vocation)) return player;
  const twin = Object.values(ITEMS)
    .filter((entry) => entry.kind === "weapon" && weaponAllowedFor(player, entry) && !trailBlock(player, entry, "en") && (entry.minLevel ?? 1) <= Math.max(1, Math.min(player.level, item.minLevel ?? 1)))
    .sort((a, b) => (b.minLevel ?? 1) - (a.minLevel ?? 1) || (b.attack ?? 0) - (a.attack ?? 0))[0];
  if (!twin) return player;
  const carry = (rows: Record<string, number>) => (rows[item.id] ? { ...rows, [twin.id]: Math.max(rows[twin.id] ?? 0, rows[item.id]) } : rows);
  return { ...player, equippedWeapon: twin, equipment: { ...player.equipment, weapon: twin }, progress: { ...player.progress, forge: carry(player.progress.forge), quality: carry(player.progress.quality) } };
}

/** Spells ask for the weapon of their trail: a Guardian of the shield who has none finds one on, once. */
export function shielded(player: PlayerState): PlayerState {
  if (player.branch !== "guardian" || player.progress.shielded) return player;
  const done = { ...player, progress: { ...player.progress, shielded: true } };
  const worn = player.equipment.shield;
  if (worn && trailBlock(player, worn, "en")) return { ...done, equipment: { ...player.equipment, shield: null }, inventory: [...player.inventory, { item: worn, qty: 1 }] };
  if (worn || (player.progress.arts?.[0] ?? 0) !== 0) return done;
  const own = player.inventory.find(({ item }) => item.kind === "shield" && (item.minLevel ?? 1) <= player.level)?.item;
  return { ...done, inventory: own ? player.inventory.flatMap((row) => (row.item.id === own.id ? (row.qty > 1 ? [{ ...row, qty: row.qty - 1 }] : []) : [row])) : player.inventory, equipment: { ...player.equipment, shield: own ?? ITEMS.wooden_shield } };
}
