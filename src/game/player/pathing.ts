import { VIEW_H, VIEW_W } from "../content/data";
import { canStepOn } from "../adventure/story";
import type { Direction, MapMonster, PlayerState } from "../types";

/**
 * The way to a clicked tile, for playing with the mouse. It stays on the screen in view and walks
 * around monsters when it can, because passing beside one starts a fight.
 */
const STEPS: [Direction, number, number][] = [["north", 0, -1], ["east", 1, 0], ["south", 0, 1], ["west", -1, 0]];
const DANGER = 12;
/** Through a monster only when it closes the one way there is, as in the gate of the village: the walk ends in a fight. */
const BLOCKED = 200;

export function pathTo(player: PlayerState, monsters: MapMonster[], tx: number, ty: number): Direction[] | null {
  const left = Math.floor(player.x / VIEW_W) * VIEW_W;
  const top = Math.floor(player.y / VIEW_H) * VIEW_H;
  const inView = (x: number, y: number) => x >= left && x < left + VIEW_W && y >= top && y < top + VIEW_H;
  if (!inView(tx, ty) || (tx === player.x && ty === player.y)) return null;
  const isTarget = (x: number, y: number) => x === tx && y === ty;
  const beside = (x: number, y: number) => monsters.some((m) => !isTarget(m.x, m.y) && Math.abs(m.x - x) + Math.abs(m.y - y) <= 1);

  const key = (x: number, y: number) => y * 1000 + x;
  const cost = new Map([[key(player.x, player.y), 0]]);
  const from = new Map<number, { back: number; dir: Direction }>();
  const open = [{ x: player.x, y: player.y, sum: 0 }];
  while (open.length > 0) {
    open.sort((a, b) => a.sum - b.sum);
    const { x, y, sum } = open.shift()!;
    if (isTarget(x, y)) break;
    if (sum > cost.get(key(x, y))!) continue;
    for (const [dir, dx, dy] of STEPS) {
      const [nx, ny] = [x + dx, y + dy];
      // The last step may bump: that is how one talks to somebody, opens a chest or strikes.
      if (!inView(nx, ny) || (!canStepOn(player, nx, ny) && !isTarget(nx, ny))) continue;
      const next = sum + 1 + (!isTarget(nx, ny) && beside(nx, ny) ? (monsters.some((m) => m.x === nx && m.y === ny) ? BLOCKED : DANGER) : 0);
      if (next >= (cost.get(key(nx, ny)) ?? Infinity)) continue;
      cost.set(key(nx, ny), next);
      from.set(key(nx, ny), { back: key(x, y), dir });
      open.push({ x: nx, y: ny, sum: next });
    }
  }
  const path: Direction[] = [];
  for (let at = key(tx, ty); from.has(at); at = from.get(at)!.back) path.unshift(from.get(at)!.dir);
  if (path.length === 0) return null;
  // Ending on the border means leaving through it, when the other side is open.
  const out = STEPS.find(([, dx, dy]) => !inView(tx + dx, ty + dy) && canStepOn(player, tx + dx, ty + dy));
  if (out && canStepOn(player, tx, ty)) path.push(out[0]);
  return path;
}
