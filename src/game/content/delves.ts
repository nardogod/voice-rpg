import { cave, type Cave } from "./grown";
import { REALMS, type RealmId } from "./realms";
import type { ZoneId } from "../types";

/**
 * The ways down. Under most caves past the first isle there is another floor, and under that one a third: the
 * further from the sun, the harder the hides, the heavier the blows, and the better what lies in the bodies
 * (combat/might.ts). A floor is grown like the rest, from the same numbers for everybody.
 */
export type NewCave = "quarry" | "furnace" | "greenhouse" | "roots";
export type OldCave = "icecave" | "hive" | "cistern" | "veins" | "trench" | `${RealmId}_hall`;
export type DelveId = NewCave | `${NewCave | OldCave}${2 | 3}`;
/** What a cave is made of. The older ones already have a first floor of their own. */
type Rock = Pick<Cave, "floor" | "patch" | "pool" | "decor">;
interface Delve { id: NewCave | OldCave; seed: number; rock: Rock; first?: boolean }
export const DELVES: Delve[] = [
  { id: "quarry", seed: 1201, first: true, rock: { floor: "s", patch: "d", pool: "W", decor: "K" } },
  { id: "furnace", seed: 1301, first: true, rock: { floor: "a", patch: "f", pool: "L", decor: "X" } },
  { id: "greenhouse", seed: 1401, first: true, rock: { floor: "h", patch: "g", pool: "W", decor: "K" } },
  { id: "roots", seed: 1501, first: true, rock: { floor: "h", patch: "d", pool: "W", decor: "X" } },
  { id: "hive", seed: 1601, rock: { floor: "s", patch: "d", pool: "L", decor: "K" } },
  { id: "cistern", seed: 1701, rock: { floor: "k", patch: "i", pool: "W", decor: "K" } },
  { id: "icecave", seed: 1801, rock: { floor: "i", patch: "k", pool: "W", decor: "K" } },
  { id: "veins", seed: 1901, rock: { floor: "a", patch: "f", pool: "L", decor: "X" } },
  { id: "trench", seed: 2001, rock: { floor: "m", patch: "k", pool: "W", decor: "K" } },
  ...REALMS.map(({ id, soil }, i): Delve => ({ id: `${id}_hall`, seed: 2101 + i * 100, rock: { floor: soil.floor, patch: soil.patch, pool: soil.pool, decor: "K" } })),
];
/** Wide enough to hunt in for an evening. */
const SIZES = [{ w: 66, h: 32, rooms: 12 }, { w: 74, h: 36, rooms: 14 }, { w: 80, h: 40, rooms: 16 }];

const SHUT = new Set([..."CWLTKX"]);
/** Opens a way further down: at the very end of a floor, or before the end where its lord sits. */
export function deepen(rows: string[], share = 1): string[] {
  const y0 = rows.findIndex((row) => row.includes("<"));
  const x0 = rows[y0].indexOf("<");
  const open = (x: number, y: number) => rows[y]?.[x] !== undefined && !SHUT.has(rows[y][x]);
  const steps = new Map([[`${x0},${y0 + 1}`, 0]]);
  const queue: [number, number][] = [[x0, y0 + 1]];
  for (let i = 0; i < queue.length; i += 1) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const [x, y] = [queue[i][0] + dx, queue[i][1] + dy];
    if (steps.has(`${x},${y}`) || !open(x, y) || rows[y][x] === "<") continue;
    steps.set(`${x},${y}`, steps.get(queue[i].join())! + 1);
    queue.push([x, y]);
  }
  const wide = queue.filter(([x, y]) => [-1, 0, 1, 2].every((j) => [-1, 0, 1].every((i) => open(x + i, y + j))));
  const goal = steps.get(wide[wide.length - 1].join())! * share;
  const [x, y] = wide.reduce((best, spot) => (Math.abs(steps.get(spot.join())! - goal) < Math.abs(steps.get(best.join())! - goal) ? spot : best));
  return rows.map((row, j) => (j === y ? `${row.slice(0, x)}>${row.slice(x + 1)}` : row));
}

/** Sets chests, or something else, where the road is so far along: in open ground, so that one can walk around them. */
function furnish(rows: string[], shares: number[], what = "R"): string[] {
  const y0 = rows.findIndex((row) => row.includes("<"));
  const x0 = rows[y0].indexOf("<");
  const clear = (x: number, y: number) => rows[y]?.[x] !== undefined && !SHUT.has(rows[y][x]) && !"<>Rl".includes(rows[y][x]);
  return shares.reduce((map, share) => {
    const open = (x: number, y: number) => clear(x, y) && !"Rl".includes(map[y][x]);
    const steps = new Map([[`${x0},${y0 + 1}`, 0]]);
    const queue: [number, number][] = [[x0, y0 + 1]];
    for (let i = 0; i < queue.length; i += 1) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const [x, y] = [queue[i][0] + dx, queue[i][1] + dy]; if (steps.has(`${x},${y}`) || !open(x, y)) continue; steps.set(`${x},${y}`, steps.get(queue[i].join())! + 1); queue.push([x, y]); }
    const roomy = queue.filter(([x, y]) => [-2, -1, 0, 1, 2].every((j) => [-2, -1, 0, 1, 2].every((i) => Math.abs(i) + Math.abs(j) > 3 || open(x + i, y + j))));
    const goal = steps.get(queue[queue.length - 1].join())! * share;
    const [x, y] = roomy.reduce((best, spot) => (Math.abs(steps.get(spot.join())! - goal) < Math.abs(steps.get(best.join())! - goal) ? spot : best));
    return map.map((row, j) => (j === y ? `${row.slice(0, x)}${what}${row.slice(x + 1)}` : row));
  }, rows);
}

export const DELVE_MAPS = Object.fromEntries(DELVES.flatMap(({ id, seed, rock, first }) => SIZES.flatMap(({ w, h, rooms }, i) => {
  if (i === 0 && !first) return [];
  const rows = cave({ seed: seed + i * 7, w, h, rooms, ...rock, stairs: [5, Math.floor(h / 2) - 1] });
  return [[i === 0 ? id : `${id}${i + 1}`, i === 0 ? deepen(rows) : i === 1 ? furnish(deepen(rows), [0.4, 0.8]) : id === "cistern" ? furnish(furnish(rows, [1]), [0.55], "l") : furnish(rows, [1])]];
}))) as Record<DelveId, string[]>;
/** Every floor of a cave, from the top. */
export const floorsOf = (id: Delve["id"]) => [id, `${id}2`, `${id}3`] as [NewCave | OldCave, DelveId, DelveId];
/** Where the new caves open. */
export const MOUTHS: { id: NewCave; place: "canyon" | "ashlands" | "garden" | "amber"; x: number; y: number }[] = [
  { id: "quarry", place: "canyon", x: 22, y: 9 },
  { id: "furnace", place: "ashlands", x: 8, y: 7 },
  { id: "greenhouse", place: "garden", x: 11, y: 5 },
  { id: "roots", place: "amber", x: 21, y: 13 },
];
/** All floors in the order they lie on the grid. */
export const DELVE_FLOORS: { id: DelveId; zone: ZoneId; depth: number }[] = DELVES.flatMap(({ id, first }) => floorsOf(id).flatMap((floor, i) => (i === 0 && !first ? [] : [{ id: floor as DelveId, zone: id as ZoneId, depth: i + 1 }])));
