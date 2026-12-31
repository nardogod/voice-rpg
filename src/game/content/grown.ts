/**
 * Places that are grown instead of drawn: the four halls under the older isles and the lands of the fifth. The same
 * numbers give the same place to everybody, and the letters are those of maps.ts.
 */
type Grid = string[][];
export const roll = (seed: number, x: number, y: number, n = 0): number => { let v = Math.imul(x + 11, 374761393) ^ Math.imul(y + 7, 668265263) ^ Math.imul(seed * 31 + n, 1274126177); v = Math.imul(v ^ (v >>> 13), 1274126177); return ((v ^ (v >>> 16)) >>> 0) / 4294967296; };
const rows = (grid: Grid): string[] => grid.map((row) => row.join(""));

export interface Cave { seed: number; w: number; h: number; floor: string; /** Second ground, in patches. */ patch?: string; pool: string; decor: string; stairs: [number, number]; rooms: number }
/** Round halls joined by winding ways, always in one piece. */
export function cave({ seed, w, h, floor, patch, pool, decor, stairs, rooms }: Cave): string[] {
  const grid: Grid = Array.from({ length: h }, () => Array.from({ length: w }, () => "C"));
  const dig = (cx: number, cy: number, rx: number, ry: number) => { for (let y = 1; y < h - 1; y += 1) for (let x = 1; x < w - 1; x += 1) if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1 + (roll(seed, x, y, 3) - 0.5) * 0.35) grid[y][x] = floor; };
  const halls: { x: number; y: number }[] = [{ x: stairs[0], y: stairs[1] }];
  dig(stairs[0], stairs[1] + 1, 4, 3);
  const cols = Math.ceil(rooms / 2);
  for (let i = 0; i < rooms; i += 1) {
    const [col, row] = [Math.floor(i / 2), (i + Math.floor(i / 2)) % 2];
    const hall = { x: Math.round(((col + 0.5) / cols) * (w - 8) + 4 + (roll(seed, i, 1) - 0.5) * 3), y: Math.round(h * (row ? 0.72 : 0.28) + (roll(seed, i, 2) - 0.5) * 2) };
    dig(hall.x, hall.y, 4.6 + roll(seed, i, 4) * 2.4, 3.4 + roll(seed, i, 5) * 1.6);
    halls.push(hall);
  }
  const way = (a: { x: number; y: number }, b: { x: number; y: number }, n: number) => {
    let { x, y } = a;
    for (let k = 0; k < 400 && (x !== b.x || y !== b.y); k += 1) {
      const across = x !== b.x && (y === b.y || roll(seed, x * 3 + n, y * 5, k) < 0.55);
      if (across) x += Math.sign(b.x - x); else y += Math.sign(b.y - y);
      for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) if (x + i > 0 && x + i < w - 1 && y + j > 0 && y + j < h - 1 && grid[y + j][x + i] === "C") grid[y + j][x + i] = floor;
    }
  };
  // From the stairs to the nearest hall, then each to the next, and a second way back for whoever is chased.
  for (let i = 1; i < halls.length; i += 1) way(halls[i - 1], halls[i], i);
  for (let i = 1; i + 2 < halls.length; i += 2) way(halls[i], halls[i + 2], i + 50);
  const open = (x: number, y: number) => grid[y]?.[x] !== undefined && grid[y][x] !== "C";
  const roomy = (x: number, y: number) => [-1, 0, 1].every((j) => [-1, 0, 1].every((i) => open(x + i, y + j)));
  const near = (x: number, y: number) => Math.max(Math.abs(x - stairs[0]), Math.abs(y - stairs[1])) < 4;
  // Water, lava or honey in the middle of the halls, and what stands about: never two together, so nothing is shut in.
  for (const [i, hall] of halls.entries()) if (i > 0 && i % 2 === 0) for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [1, 1]]) if (roomy(hall.x + dx, hall.y + dy) && !near(hall.x + dx, hall.y + dy)) grid[hall.y + dy][hall.x + dx] = pool;
  for (let y = 2; y < h - 2; y += 1) for (let x = 2; x < w - 2; x += 1) {
    if (!roomy(x, y) || near(x, y) || grid[y][x] === pool || grid[y][x] === decor) continue;
    if ([-2, -1, 0, 1, 2].every((j) => [-2, -1, 0, 1, 2].every((i) => ![decor, "T"].includes(grid[y + j]?.[x + i]))) && roll(seed, x, y, 7) < 0.09) grid[y][x] = roll(seed, x, y, 8) < 0.35 ? "T" : decor;
    else if (patch && roll(seed, x >> 2, y >> 1, 9) < 0.3) grid[y][x] = patch;
  }
  grid[stairs[1]][stairs[0]] = "<";
  if (!open(stairs[0], stairs[1] + 1)) grid[stairs[1] + 1][stairs[0]] = floor;
  // Whatever the ways did not reach is stone again.
  const seen = new Set([`${stairs[0]},${stairs[1] + 1}`]);
  const queue: [number, number][] = [[stairs[0], stairs[1] + 1]];
  while (queue.length > 0) { const [x, y] = queue.pop()!; for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const key = `${x + i},${y + j}`; if (!seen.has(key) && !["C", pool, decor, "T", undefined].includes(grid[y + j]?.[x + i])) { seen.add(key); queue.push([x + i, y + j]); } } }
  for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) if (!["C", pool, decor, "T"].includes(grid[y][x]) && !seen.has(`${x},${y}`)) grid[y][x] = "C";
  return rows(grid);
}

/** An open land: ground with patches, and things scattered on it. */
function field(seed: number, w: number, h: number, floor: string, patch: string, scatter: [ch: string, share: number][], more?: (grid: Grid) => void): string[] {
  const grid: Grid = Array.from({ length: h }, (_, y) => Array.from({ length: w }, (_, x) => (roll(seed, x >> 2, y >> 2, 1) < 0.28 ? patch : floor)));
  for (let y = 2; y < h - 2; y += 1) for (let x = 2; x < w - 2; x += 1) {
    if ([-1, 0, 1].some((j) => [-1, 0, 1].some((i) => scatter.some(([ch]) => grid[y + j][x + i] === ch)))) continue;
    let r = roll(seed, x, y, 2);
    for (const [ch, share] of scatter) { if (r < share) { grid[y][x] = ch; break; } r -= share; }
  }
  more?.(grid);
  return rows(grid);
}

export const GROWN = {
  /** Under the forest: combs of wax and rivers of honey. */
  hive: cave({ seed: 11, w: 52, h: 24, floor: "s", patch: "d", pool: "L", decor: "K", stairs: [5, 11], rooms: 8 }),
  /** Under the tents: the water the isle believes it lost. */
  cistern: cave({ seed: 23, w: 52, h: 24, floor: "k", patch: "i", pool: "W", decor: "K", stairs: [5, 12], rooms: 8 }),
  /** Under the crater: where the sun fell to. */
  veins: cave({ seed: 37, w: 52, h: 22, floor: "a", patch: "f", pool: "L", decor: "X", stairs: [5, 10], rooms: 8 }),
  /** Under the ships: the last deep water. */
  trench: cave({ seed: 53, w: 52, h: 22, floor: "m", patch: "k", pool: "W", decor: "K", stairs: [5, 11], rooms: 8 }),

  /** The tableland where the storm waits for orders. */
  thunder: field(61, 30, 20, "h", "a", [["C", 0.035], ["X", 0.03], ["K", 0.015]], (g) => { for (const [x, y] of [[8, 5], [21, 5], [8, 14], [21, 14], [14, 3], [15, 16]]) { g[y][x] = "C"; g[y][x + 1] = "C"; } }),
  /** A wood that bled, and kept whoever was leaning on it. */
  amber: field(71, 28, 20, "g", "d", [["t", 0.12], ["K", 0.03]], (g) => { for (let y = 8; y < 12; y += 1) for (let x = 11; x < 17; x += 1) g[y][x] = (x + y) % 9 === 0 ? "g" : "W"; }),
  /** Four hundred and twelve people lived here. The tables are laid. */
  homestead: field(83, 30, 20, "g", "h", [["t", 0.02], ["q", 0.015]], (g) => {
    for (let x = 0; x < 30; x += 1) for (const y of [9, 10]) g[y][x] = "d";
    for (let y = 0; y < 20; y += 1) for (const x of [14, 15]) g[y][x] = "d";
    for (const y of [3, 6, 13, 16]) for (const x of [3, 7, 11, 18, 22, 26]) { for (let j = -1; j <= 1; j += 1) for (let i = -1; i <= 1; i += 1) g[y + j][x + i] = "g"; g[y][x] = "H"; }
    for (const [x, y] of [[13, 8], [16, 11]]) g[y][x] = "o";
    for (let x = 23; x < 28; x += 1) for (const y of [18, 19]) g[y][x] = "w";
  }),
  /** The bones of whoever carried the isle on their back. */
  ribs: field(97, 30, 20, "s", "m", [["K", 0.045], ["X", 0.01]], (g) => { for (let n = 0; n < 7; n += 1) { const x = 3 + n * 4; for (const [dx, y] of [[0, 3], [0, 4], [1, 2], [0, 15], [0, 16], [1, 17]]) g[y][x + dx] = "C"; } for (let x = 1; x < 29; x += 1) for (const y of [9, 10]) if (g[y][x] !== "s") g[y][x] = "m"; }),
  /** As far as anybody remembers. Beyond it there is no beyond. */
  brink: field(109, 30, 20, "i", "k", [["C", 0.02], ["K", 0.035]], (g) => { for (let y = 1; y < 19; y += 1) for (let x = 1; x < 29; x += 1) { const far = Math.hypot((x - 14.5) / 1.5, y - 9.5); if (far < 4.4) g[y][x] = "k"; } }),
} satisfies Record<string, string[]>;
export type GrownId = keyof typeof GROWN;
