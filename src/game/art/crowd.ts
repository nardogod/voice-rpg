import { ITEMS, NPCS, REGIONS, TILE_GRID, at, sizeOf, stairsAt } from "../content/data";
import type { PlaceId } from "../content/atlas";
import { PORT_AT } from "../content/realmLand";
import { REALMS } from "../content/realms";
import { hash } from "./pixelArt";
import type { Body } from "./figures/dress";
import type { BranchId, Direction, EquipmentState, ItemDef } from "../types";

/**
 * The people who live in the cities. They only walk about: nobody can talk to them, and nobody is
 * stopped by them. Where each one is depends on the clock alone, so everybody sees the same street.
 */
const CITIES = [["vale", 30], ["mirage", 7], ["greyport", 4], ["lastport", 4], ["homeport", 5], ...REALMS.map(({ id }): [PlaceId, number] => [`${id}_land`, 5])] as [PlaceId, number][];
const STREET = new Set(["cobble", "planks", "dirt"]);
const DYES = ["#a8482f", "#3f6ea5", "#4f7a3c", "#b8842c", "#6a4a8a", "#3c7480", "#8a5a3c", "#c8b48c", "#5a5a6a", "#9a3c5c"];
const BRANCHES: BranchId[] = ["guardian", "berserker", "elemental", "curse", "classic", "naturalist", "assassin", "hunter"];
const STEP_MS = 430;
const WAYS: [Direction, number, number][] = [["north", 0, -1], ["east", 1, 0], ["south", 0, 1], ["west", -1, 0]];
interface Walker { id: string; path: { x: number; y: number }[]; late: number; gear: EquipmentState; body: Body }

const dyed = (base: ItemDef, primary: string, secondary: string): ItemDef => ({ ...base, id: `${base.id}${primary}${secondary}`, visual: { ...base.visual, palette: { primary, secondary, accent: "#f0e0b8" } } });
function clothes(n: number): EquipmentState {
  const [a, b] = [DYES[Math.floor(hash(n, 1, 71) * DYES.length)], DYES[Math.floor(hash(n, 2, 71) * DYES.length)]];
  const robe = hash(n, 3, 71) < 0.45;
  return {
    head: hash(n, 4, 71) < 0.25 ? dyed(ITEMS.leather_helmet, b, a) : null, armor: dyed(robe ? ITEMS.mage_robe : ITEMS.leather_armor, a, b), legs: robe ? null : dyed(ITEMS.leather_legs, "#6d5a48", "#4a3c30"),
    boots: ITEMS.leather_boots, weapon: null, shield: null,
  };
}

let walkers: Walker[] | null = null;
function settle(): Walker[] {
  const out: Walker[] = [];
  for (const [id, many] of CITIES) {
    const region = REGIONS.find((entry) => entry.id === id);
    // The port of a realm is a corner of its land.
    const place = region ?? { x: at(id, PORT_AT.x, 0).x, y: at(id, 0, PORT_AT.y).y };
    const { w, h } = region ? sizeOf(id) : { w: 19, h: 11 };
    const people = new Set(NPCS.map((npc) => `${npc.x},${npc.y}`));
    const free = (x: number, y: number) => x > place.x && y > place.y && x < place.x + w - 1 && y < place.y + h - 1 && STREET.has(TILE_GRID[y]?.[x]) && !people.has(`${x},${y}`) && !stairsAt(x, y);
    for (let n = 0; n < many; n += 1) {
      const seed = place.x * 7 + n;
      let spot = { x: 0, y: 0 };
      for (let k = 0; k < 60 && !free(spot.x, spot.y); k += 1) spot = { x: place.x + 1 + Math.floor(hash(seed, k, 72) * (w - 2)), y: place.y + 1 + Math.floor(hash(seed, k, 73) * (h - 2)) };
      if (!free(spot.x, spot.y)) continue;
      // Straight along a street, a corner, a while standing: out, and the same way back.
      const path = [spot];
      let way = Math.floor(hash(seed, 1, 74) * 4);
      for (let leg = 0; leg < 14 && path.length < 90; leg += 1) {
        const long = 3 + Math.floor(hash(seed, leg, 75) * 10);
        for (let i = 0; i < long; i += 1) { const last = path[path.length - 1]; const next = { x: last.x + WAYS[way][1], y: last.y + WAYS[way][2] }; if (!free(next.x, next.y)) break; path.push(next); }
        const rest = hash(seed, leg, 76) < 0.4 ? 3 + Math.floor(hash(seed, leg, 77) * 9) : 0;
        for (let i = 0; i < rest; i += 1) path.push(path[path.length - 1]);
        way = (way + (hash(seed, leg, 78) < 0.5 ? 1 : 3)) % 4;
      }
      if (path.length < 8) continue;
      out.push({ id: `c${id}${n}`, path: [...path, ...path.slice(1, -1).reverse()], late: Math.floor(hash(seed, 5, 79) * 60_000), gear: clothes(seed), body: { branch: BRANCHES[Math.floor(hash(seed, 6, 79) * 8)], girl: hash(seed, 7, 79) < 0.5, beard: hash(seed, 8, 79) < 0.12 } });
    }
  }
  return out;
}

export interface Passer { id: string; x: number; y: number; gear: EquipmentState; body: Body; facing: Direction; walks: boolean }
/** Who is on the street within a part of the land. */
export function passersBy(near: (spot: { x: number; y: number }) => boolean, wall: number): Passer[] {
  walkers ??= settle();
  const out: Passer[] = [];
  for (const { id, path, late, gear, body } of walkers) {
    const t = (wall + late) / STEP_MS;
    const i = Math.floor(t) % path.length;
    const [from, to] = [path[i], path[(i + 1) % path.length]];
    const part = t - Math.floor(t);
    const spot = { x: from.x + (to.x - from.x) * part, y: from.y + (to.y - from.y) * part };
    if (!near(spot)) continue;
    const walks = from.x !== to.x || from.y !== to.y;
    const facing: Direction = walks ? WAYS.find(([, dx, dy]) => dx === to.x - from.x && dy === to.y - from.y)![0] : "south";
    out.push({ id, ...spot, gear, body, facing, walks });
  }
  return out;
}
