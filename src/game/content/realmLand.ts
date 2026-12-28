import { cave, roll } from "./grown";
import { REALMS, type RealmId, type RealmPart } from "./realms";

/** The seven lands past the Brink and the hall under each, drawn by numbers that are the same for everybody. Letters as in maps.ts. */
export const LAND_W = 100, LAND_H = 76;
/** Where the port stands, the end of the road, and the way down, from the corner of a land. */
export const PORT_AT = { x: 2, y: 33 }, LORD_AT = { x: 85, y: 38 };
const smooth = (seed: number, x: number, y: number, size: number, n: number): number => {
  const [gx, gy] = [Math.floor(x / size), Math.floor(y / size)];
  const ease = (t: number) => t * t * (3 - 2 * t);
  const [u, v] = [ease(x / size - gx), ease(y / size - gy)];
  return (roll(seed, gx, gy, n) * (1 - u) + roll(seed, gx + 1, gy, n) * u) * (1 - v) + (roll(seed, gx, gy + 1, n) * (1 - u) + roll(seed, gx + 1, gy + 1, n) * u) * v;
};
const seedOf = (id: RealmId) => 211 + REALMS.findIndex((realm) => realm.id === id) * 37;
const border = (seed: number, y: number, n: 0 | 1) => [40, 66][n] + (smooth(seed, y, n * 40, 9, 21) - 0.5) * 9;
/** Which of the three lands a tile belongs to; the port keeps to its walls. */
export function landPart(id: RealmId, x: number, y: number): RealmPart {
  if (x >= PORT_AT.x && x < PORT_AT.x + 18 && y >= PORT_AT.y && y < PORT_AT.y + 11) return "port";
  const seed = seedOf(id);
  return x < border(seed, y, 0) ? "one" : x < border(seed, y, 1) ? "two" : "three";
}
const roadAt = (seed: number, x: number) => 38 + Math.round(Math.sin(x / 8 + (seed % 7)) * 6 * Math.min(1, Math.max(0, (x - 22) / 12)) * Math.min(1, Math.max(0, (86 - x) / 12)));
export const downAt = (id: RealmId): { x: number; y: number } => ({ x: 53 + Math.round((roll(seedOf(id), 1, 1, 30) - 0.5) * 6), y: 16 + Math.round(roll(seedOf(id), 2, 1, 30) * 4) });
const PORT = [
  "WWWWWPPPPPPPPPPPPPgg",
  "WWWWWPT.........TPgg",
  "WWWWWP..E..E..E..Pgg",
  "WWWWWW............gg",
  "WWYpppp....F......gg",
  "WWWWWW............gg",
  "WWWWWP..M......S.Pgg",
  "WWWWWP...Z..B....Pgg",
  "WWWWWP..E..E..E..Pgg",
  "WWWWWPT.........TPgg",
  "WWWWWPPPPPPPPPPPPPgg",
];
const SHUT = new Set([..."WCXtLTKHEPc"]);

function land(id: RealmId): string[] {
  const { soil } = REALMS.find((realm) => realm.id === id)!;
  const seed = seedOf(id);
  const grid = Array.from({ length: LAND_H }, (_, y) => Array.from({ length: LAND_W }, (_, x) => {
    const shore = 1 - (Math.abs(x - 54) / 43) ** 2.8 - (Math.abs(y - 38) / 33) ** 2.6 + (smooth(seed, x, y, 9, 1) - 0.5) * 0.55 + (smooth(seed, x, y, 4, 2) - 0.5) * 0.2;
    if (shore <= 0 || Math.min(x, y, LAND_W - 1 - x, LAND_H - 1 - y) < 3) return "W";
    if (shore < 0.07) return soil.patch;
    // Two ridges part the three lands, with a pass on the road and one to each side.
    for (const n of [0, 1] as const) if (Math.abs(x - border(seed, y, n)) < 1.3 && Math.abs(y - roadAt(seed, x)) > 3 && Math.abs(y - (n ? 20 : 24)) > 2 && Math.abs(y - (n ? 58 : 54)) > 2) return "C";
    if (smooth(seed, x, y, 6, 3) > 0.83) return soil.pool;
    if (roll(seed, x, y, 4) < 0.013) return "K";
    if (roll(seed, x, y, 5) < (smooth(seed, x, y, 5, 6) < soil.thick ? 0.48 : 0.04)) return soil.block;
    return smooth(seed, x, y, 6, 7) > 0.64 ? soil.patch : soil.ground;
  }));
  const clear = (cx: number, cy: number, r: number) => { for (let y = cy - r; y <= cy + r; y += 1) for (let x = cx - r; x <= cx + r; x += 1) if (SHUT.has(grid[y]?.[x])) grid[y][x] = soil.ground; };
  for (let x = 20; x <= LORD_AT.x; x += 1) {
    const [y, next] = [roadAt(seed, x), roadAt(seed, x + 1)];
    clear(x, y, 1);
    for (let j = Math.min(y, next); j <= Math.max(y, next) + 1; j += 1) grid[j][x] = "d";
    if (x % 11 === 5) grid[y - 2][x] = "T";
  }
  clear(LORD_AT.x, LORD_AT.y, 5);
  const down = downAt(id);
  for (let y = down.y; y < roadAt(seed, down.x); y += 1) clear(down.x + Math.round(Math.sin(y / 3) * 2), y, 1);
  clear(down.x, down.y + 1, 2);
  grid[down.y][down.x] = ">";
  grid[down.y][down.x - 2] = grid[down.y][down.x + 2] = "T";
  PORT.forEach((line, j) => [...line].forEach((ch, i) => { grid[PORT_AT.y + j][PORT_AT.x + i] = ch === "E" ? soil.tent : ch === "g" ? soil.ground : ch; }));
  // Ground nobody can walk to is grown over.
  const seen = new Set([38 * LAND_W + 22]);
  const queue = [38 * LAND_W + 22];
  while (queue.length > 0) {
    const at = queue.pop()!;
    for (const next of [at - 1, at + 1, at - LAND_W, at + LAND_W]) if (!seen.has(next) && !SHUT.has(grid[Math.floor(next / LAND_W)]?.[next % LAND_W] ?? "W")) { seen.add(next); queue.push(next); }
  }
  for (let y = 0; y < LAND_H; y += 1) for (let x = 0; x < LAND_W; x += 1) if (!seen.has(y * LAND_W + x) && !SHUT.has(grid[y][x]) && landPart(id, x, y) !== "port") grid[y][x] = soil.block;
  return grid.map((row) => row.join(""));
}

export type RealmPlace = `${RealmId}_land` | `${RealmId}_hall`;
export const REALM_MAPS = Object.fromEntries(REALMS.flatMap(({ id, soil }) => [
  [`${id}_land`, land(id)],
  [`${id}_hall`, cave({ seed: seedOf(id) + 5, w: 52, h: 24, floor: soil.floor, patch: soil.patch, pool: soil.pool, decor: "K", stairs: [5, 11], rooms: 8 })],
])) as Record<RealmPlace, string[]>;
