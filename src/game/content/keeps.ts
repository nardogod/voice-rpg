import { roll } from "./grown";
import type { DepthId } from "./depths";

/**
 * The inside of the dungeons people enter with a key. Each is one large floor of eight chambers: a way in, five
 * halls with guards, two of them held by a champion, and the chamber of the boss behind bars, with the chest at its
 * far end. The same numbers dig the same halls for everybody.
 */
export const KEEP_W = 68, KEEP_H = 40;
export type KeepId = "belfry" | "maze" | DepthId;
type Spot = { x: number; y: number };
/** Who stands in a chamber: a guard of the first, second or third kind, a champion, or the boss. */
export type Post = Spot & { kind: 0 | 1 | 2 | "champion" | "boss"; room: number };
interface Chamber extends Spot { rx: number; ry: number; guards: (0 | 1 | 2 | "champion")[] }
interface Plan { rooms: Chamber[]; ways: [number, number][] }
const c = (x: number, y: number, rx: number, ry: number, ...guards: Chamber["guards"]): Chamber => ({ x, y, rx, ry, guards });
const BOSS = 7;
const PLANS: Record<"ring" | "snake" | "star", Plan> = {
  /** Two wings that meet again before the bars. */
  ring: {
    rooms: [c(6, 20, 4, 3), c(18, 20, 5, 4, 0, 1, 0), c(19, 7, 6, 4, 0, 1, 2), c(19, 33, 6, 4, 1, 0, 2), c(36, 7, 6, 4, "champion", 0, 1), c(36, 33, 6, 4, "champion", 1, 0), c(37, 20, 6, 4, 0, 1, 2, 2), c(57, 20, 8, 7)],
    ways: [[0, 1], [1, 2], [1, 3], [2, 4], [3, 5], [4, 6], [5, 6]],
  },
  /** One long way that bends twice. */
  snake: {
    rooms: [c(6, 7, 4, 3), c(18, 7, 5, 4, 0, 1, 0), c(35, 7, 6, 4, 0, 1, 2), c(56, 8, 7, 5, "champion", 0, 1), c(36, 20, 6, 4, 1, 0, 2), c(14, 20, 6, 4, "champion", 1, 0), c(24, 33, 8, 4, 0, 1, 2, 2), c(57, 30, 8, 7)],
    ways: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6]],
  },
  /** A great hall in the middle, with everything around it. */
  star: {
    rooms: [c(6, 20, 4, 3), c(26, 20, 8, 5, 0, 1, 2, 2), c(12, 7, 6, 4, 0, 1, 0), c(12, 33, 6, 4, 1, 0, 2), c(30, 7, 6, 3, "champion", 0, 1), c(30, 34, 6, 3, "champion", 1, 0), c(43, 9, 4, 5, 0, 1, 2), c(57, 20, 8, 7)],
    ways: [[0, 1], [1, 2], [1, 3], [2, 4], [3, 5], [4, 6], [6, 1]],
  },
};
interface Look { plan: keyof typeof PLANS; seed: number; floor: string; wall: string; decor: string; thick: number; /** Dug by hand, or grown. */ round: boolean; /** Upside down. */ turned?: boolean }
export const KEEP_LOOKS: Record<KeepId, Look> = {
  den: { plan: "snake", seed: 101, floor: "h", wall: "C", decor: "X", thick: 0.1, round: true },
  belfry: { plan: "ring", seed: 103, floor: "k", wall: "C", decor: "K", thick: 0.11, round: false },
  maze: { plan: "snake", seed: 107, floor: "s", wall: "C", decor: "C", thick: 0.14, round: false, turned: true },
  foundry: { plan: "ring", seed: 109, floor: "a", wall: "C", decor: "L", thick: 0.1, round: true },
  chapel: { plan: "star", seed: 113, floor: "i", wall: "C", decor: "K", thick: 0.1, round: false },
  hold: { plan: "snake", seed: 127, floor: "p", wall: "C", decor: "q", thick: 0.11, round: false },
  hothouse: { plan: "star", seed: 131, floor: "g", wall: "t", decor: "t", thick: 0.12, round: true, turned: true },
  clocks: { plan: "ring", seed: 137, floor: "k", wall: "C", decor: "I", thick: 0.11, round: false },
  observatory: { plan: "snake", seed: 139, floor: "k", wall: "C", decor: "S", thick: 0.1, round: false },
  belly: { plan: "star", seed: 149, floor: "f", wall: "C", decor: "K", thick: 0.12, round: true },
  caravan: { plan: "star", seed: 151, floor: "s", wall: "C", decor: "q", thick: 0.1, round: true, turned: true },
  supper: { plan: "ring", seed: 157, floor: "p", wall: "C", decor: "q", thick: 0.1, round: false },
};
/** Where three or four stand in a hall, counted from its middle. */
const STANDS: Record<3 | 4, [number, number][]> = { 3: [[0, -3], [-4, 2], [4, 2]], 4: [[-5, -3], [5, -3], [-4, 3], [4, 3]] };

export interface Keep { rows: string[]; rooms: (Spot & { rx: number; ry: number })[]; posts: Post[]; inside: Spot; /** The column of the bars. */ gate: number; chest: Spot }
function dig(id: KeepId): Keep {
  const { plan, seed, floor, wall, decor, thick, round, turned } = KEEP_LOOKS[id];
  const grid = Array.from({ length: KEEP_H }, () => Array.from({ length: KEEP_W }, () => wall));
  const rooms = PLANS[plan].rooms.map((room) => ({ ...room, y: turned ? KEEP_H - 1 - room.y : room.y }));
  const within = (x: number, y: number) => x > 0 && y > 0 && x < KEEP_W - 1 && y < KEEP_H - 1;
  const open = (x: number, y: number) => { if (within(x, y)) grid[y][x] = floor; };
  for (const { x: cx, y: cy, rx, ry } of rooms) for (let y = cy - ry; y <= cy + ry; y += 1) for (let x = cx - rx; x <= cx + rx; x += 1) {
    const edge = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;
    if (round ? edge <= 1.12 + (roll(seed, x, y, 3) - 0.5) * 0.4 : Math.abs(x - cx) + Math.abs(y - cy) < rx + ry - 1) open(x, y);
  }
  const kept = new Set<string>();
  const keep = (x: number, y: number) => { open(x, y); kept.add(`${x},${y}`); };
  // Ways three tiles wide: along first, then up or down.
  for (const [a, b] of PLANS[plan].ways) {
    const [from, to] = [rooms[a], rooms[b]];
    for (let x = Math.min(from.x, to.x) - 1; x <= Math.max(from.x, to.x) + 1; x += 1) for (const j of [-1, 0, 1]) keep(x, from.y + j);
    for (let y = Math.min(from.y, to.y); y <= Math.max(from.y, to.y); y += 1) for (const i of [-1, 0, 1]) keep(to.x + i, y);
  }
  // The last hall opens on the bars, two tiles wide, and the boss is behind them.
  const [last, boss] = [rooms[plan === "star" ? 1 : BOSS - 1], rooms[BOSS]];
  const gate = boss.x - boss.rx - 1;
  for (let x = last.x; x < boss.x; x += 1) for (const j of [0, 1]) keep(x, last.y + j);
  for (let y = Math.min(last.y, boss.y); y <= Math.max(last.y, boss.y) + 1; y += 1) for (const i of [0, 1]) keep(gate + 2 + i, y);
  for (let y = 1; y < KEEP_H - 1; y += 1) if (grid[y][gate] === floor && (y === last.y || y === last.y + 1)) grid[y][gate] = "D";
  const inside = { x: rooms[0].x - rooms[0].rx + 1, y: rooms[0].y };
  for (let x = inside.x; x <= rooms[0].x; x += 1) keep(x, inside.y);
  grid[inside.y][inside.x - 1] = "O";
  const chest = { x: boss.x + boss.rx - 1, y: boss.y };
  for (let x = boss.x; x < chest.x; x += 1) keep(x, chest.y);
  grid[chest.y][chest.x] = "$";
  const posts: Post[] = rooms.flatMap((room, n) => (n === BOSS ? [{ x: room.x + 1, y: room.y, kind: "boss" as const, room: n }] : room.guards.map((kind, i): Post => { const [dx, dy] = STANDS[room.guards.length as 3 | 4][i]; return { x: room.x + dx, y: room.y + dy, kind, room: n }; })));
  for (const { x, y } of posts) for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) keep(x + i, y + j);
  // What stands about: never two together, so that nothing is shut in.
  const free = (x: number, y: number) => grid[y]?.[x] === floor;
  for (let y = 2; y < KEEP_H - 2; y += 1) for (let x = 2; x < KEEP_W - 2; x += 1) {
    if (kept.has(`${x},${y}`) || ![-1, 0, 1].every((j) => [-1, 0, 1].every((i) => free(x + i, y + j)))) continue;
    if (roll(seed, x, y, 7) < thick * 2.4) grid[y][x] = decor;
  }
  // Torches in the corners, where the wall begins.
  for (const { x: cx, y: cy, rx, ry } of rooms) for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    for (let k = 0; k < 5; k += 1) { const [x, y] = [cx + sx * (rx - 1 - k), cy + sy * (ry - 1)]; if (free(x, y) && !kept.has(`${x},${y}`) && [-1, 0, 1].every((i) => grid[y - sy]?.[x + i] === floor)) { grid[y][x] = "T"; break; } }
  }
  return { rows: grid.map((row) => row.join("")), rooms: rooms.map(({ x, y, rx, ry }) => ({ x, y, rx, ry })), posts, inside, gate, chest };
}
export const KEEPS = Object.fromEntries((Object.keys(KEEP_LOOKS) as KeepId[]).map((id) => [id, dig(id)])) as Record<KeepId, Keep>;
export const KEEP_MAPS = Object.fromEntries(Object.entries(KEEPS).map(([id, { rows }]) => [`${id}_keep`, rows])) as Record<`${KeepId}_keep`, string[]>;
