import { TILE_GRID } from "../content/data";
import type { AreaDef } from "../content/areas";
import { isWalkable, sameScreen } from "../helpers";
import type { GameState, Lang, MapMonster, PlayerState } from "../types";
import { chebyshev } from "./combat";
import { joinStrike } from "./monsterTurn";

/** Things a spell flies over even though nobody walks on them. */
const LOW = new Set<string>(["water", "bog", "lava", "cactus", "torch", "tomb", "npc"]);
const clear = (x: number, y: number): boolean => isWalkable(TILE_GRID[y]?.[x]) || LOW.has(TILE_GRID[y]?.[x]);

/** Whether nothing solid stands between two tiles. */
export function sees(ax: number, ay: number, bx: number, by: number): boolean {
  const steps = chebyshev(ax, ay, bx, by);
  for (let i = 1; i < steps; i += 1) if (!clear(Math.round(ax + ((bx - ax) * i) / steps), Math.round(ay + ((by - ay) * i) / steps))) return false;
  return true;
}

/** Who else the blow reaches, nearest first. */
export function victims(def: AreaDef, player: { x: number; y: number }, target: MapMonster, monsters: MapMonster[]): MapMonster[] {
  const others = monsters.filter((m) => m.uid !== target.uid && m.hp > 0 && sameScreen(m.x, m.y, player.x, player.y));
  const near = (from: { x: number; y: number }, list: MapMonster[]) =>
    list.map((m) => ({ m, far: chebyshev(from.x, from.y, m.x, m.y) })).filter(({ m, far }) => far <= def.radius && sees(from.x, from.y, m.x, m.y)).sort((a, b) => a.far - b.far).map(({ m }) => m);
  if (def.shape === "chain") {
    const hit: MapMonster[] = [];
    let from: { x: number; y: number } = target;
    while (hit.length < def.most) {
      const next = near(from, others.filter((m) => !hit.includes(m)))[0];
      if (!next) break;
      hit.push(next);
      from = next;
    }
    return hit;
  }
  if (def.shape === "line") {
    const [dx, dy] = [target.x - player.x, target.y - player.y];
    const long = Math.max(1, Math.hypot(dx, dy));
    return near(target, others).filter((m) => {
      const [mx, my] = [m.x - player.x, m.y - player.y];
      const along = (mx * dx + my * dy) / long;
      return along > long && Math.abs(mx * dy - my * dx) / long <= 1;
    }).slice(0, def.most);
  }
  return near(def.shape === "around" ? player : target, others).slice(0, def.most);
}

/** For the map: the tiles the blow covers, and the ones where somebody would feel it. */
export function reachOf(def: AreaDef, player: { x: number; y: number }, target: MapMonster | undefined, monsters: MapMonster[]): { x: number; y: number; foe: boolean }[] {
  const hit = target ? [target, ...victims(def, player, target, monsters)] : [];
  const tiles = hit.map(({ x, y }) => ({ x, y, foe: true }));
  const center = def.shape === "around" ? player : target;
  if (!center || def.shape === "chain" || def.shape === "line") return tiles;
  for (let y = center.y - def.radius; y <= center.y + def.radius; y += 1) {
    for (let x = center.x - def.radius; x <= center.x + def.radius; x += 1) {
      if (clear(x, y) && sameScreen(x, y, player.x, player.y) && sees(center.x, center.y, x, y) && !tiles.some((tile) => tile.x === x && tile.y === y)) tiles.push({ x, y, foe: false });
    }
  }
  return tiles;
}

// ---------------------------------------------------------------- the others answer

/** How many of the wounded strike each turn besides the one being fought, and how hard. */
export const JOINERS = 2;
export const JOIN_SHARE = 0.5;

/** Whoever was hurt and still stands, near enough to matter. */
export const rousedOf = (state: GameState): MapMonster[] =>
  (state.roused ?? []).flatMap((uid) => state.monsters.filter((m) => m.uid === uid && m.uid !== state.activeMonsterUid && m.hp > 0 && sameScreen(m.x, m.y, state.player.x, state.player.y)));

/** The free tile beside the player that is nearest to this monster. */
function besidePlayer(state: GameState, monster: MapMonster): { x: number; y: number } | null {
  const { player, monsters } = state;
  const free = [[0, -1], [1, 0], [0, 1], [-1, 0], [1, -1], [1, 1], [-1, 1], [-1, -1]]
    .map(([dx, dy]) => ({ x: player.x + dx, y: player.y + dy }))
    .filter(({ x, y }) => isWalkable(TILE_GRID[y]?.[x]) && sameScreen(x, y, player.x, player.y) && !monsters.some((m) => m.uid !== monster.uid && m.x === x && m.y === y));
  return free.sort((a, b) => chebyshev(a.x, a.y, monster.x, monster.y) - chebyshev(b.x, b.y, monster.x, monster.y))[0] ?? null;
}
const move = (state: GameState, monster: MapMonster, to: { x: number; y: number }): GameState => ({ ...state, monsters: state.monsters.map((m) => (m.uid === monster.uid ? { ...m, ...to } : m)) });

/** After the monster being fought is done, up to two of the wounded come over, or strike when they are already there. */
export function othersAnswer(state: GameState, lang: Lang, roll: (min: number, max: number) => number): { state: GameState; lines: string[]; hits: number[] } {
  const lines: string[] = [];
  const hits: number[] = [];
  if (state.player.dead || !state.activeMonsterUid) return { state, lines, hits };
  for (const { uid } of rousedOf(state).slice(0, JOINERS)) {
    const monster = state.monsters.find((m) => m.uid === uid)!;
    if (chebyshev(monster.x, monster.y, state.player.x, state.player.y) > 1) {
      const to = besidePlayer(state, monster);
      if (to) state = move(state, monster, to);
      continue;
    }
    const struck = joinStrike(state.player, monster, state.effects, JOIN_SHARE, lang, roll);
    state = { ...state, player: struck.player };
    lines.push(struck.text);
    hits.push(struck.dmg);
    if (struck.player.dead) break;
  }
  return { state, lines, hits };
}

/** When the monster being fought falls, the nearest of the wounded takes its place. Whoever flees leaves them all behind. */
export function nextInLine(before: GameState, after: GameState): { state: GameState; foe: MapMonster | null } {
  if (!before.activeMonsterUid || after.activeMonsterUid || !after.roused) return { state: after, foe: null };
  const calm = { ...after, roused: undefined };
  const fell = !after.monsters.some((m) => m.uid === before.activeMonsterUid);
  if (after.player.dead || !fell) return { state: calm, foe: null };
  const { player } = after;
  const foe = rousedOf(after).sort((a, b) => chebyshev(a.x, a.y, player.x, player.y) - chebyshev(b.x, b.y, player.x, player.y))[0];
  if (!foe) return { state: calm, foe: null };
  const to = chebyshev(foe.x, foe.y, player.x, player.y) > 1 ? besidePlayer(after, foe) : null;
  const placed = to ? move(after, foe, to) : after;
  return { state: { ...placed, activeMonsterUid: foe.uid, roused: after.roused.filter((uid) => uid !== foe.uid) }, foe };
}

export const sumHauls = (a: PlayerState["haul"], b: PlayerState["haul"]): PlayerState["haul"] => {
  if (!a || !b) return b ?? a;
  const materials = new Map(a.materials);
  for (const [id, qty] of b.materials) materials.set(id, (materials.get(id) ?? 0) + qty);
  const items = [...a.items.map((entry) => ({ ...entry }))];
  for (const entry of b.items) {
    const same = items.find((other) => other.itemId === entry.itemId && other.inBag === entry.inBag);
    if (same) same.qty += entry.qty;
    else items.push({ ...entry });
  }
  return { ...b, gold: a.gold + b.gold, materials: [...materials], items, rare: a.rare || b.rare, more: (a.more ?? 0) + 1 + (b.more ?? 0) };
};
