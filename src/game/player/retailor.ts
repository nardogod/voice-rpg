import { ITEMS } from "../content/data";
import type { EquipSlot, PlayerState } from "../types";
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

export function retailor(player: PlayerState): PlayerState {
  let { equipment, progress } = player;
  for (const slot of ["head", "armor", "legs", "boots"] as EquipSlot[]) {
    const item = equipment[slot];
    if (!item?.make || gearFits(player, item)) continue;
    const row = SETS.find((entry) => entry[item.make!] === item.id);
    const id = row?.[makesOf(player)[0]] ?? null;
    equipment = { ...equipment, [slot]: id ? ITEMS[id] : null };
    if (!id) continue;
    const carry = (rows: Record<string, number>) => (rows[item.id] ? { ...rows, [id]: Math.max(rows[id] ?? 0, rows[item.id]) } : rows);
    progress = { ...progress, forge: carry(progress.forge), quality: carry(progress.quality) };
  }
  return equipment === player.equipment ? player : { ...player, equipment, progress };
}
