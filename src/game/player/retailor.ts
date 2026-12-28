import { ITEMS } from "../content/data";
import type { EquipSlot, ItemDef, PlayerState } from "../types";
import { type Make, gearFits, makesOf } from "../combat/weapons";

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
