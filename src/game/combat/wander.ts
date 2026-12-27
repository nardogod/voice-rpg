import { disband } from "./might";
import { INITIAL_SPAWNS, MAP_H, MAP_W, MONSTERS, TILE_GRID, stairsAt } from "../content/data";
import { chebyshev } from "./combat";
import { getZoneAt, isWalkable } from "../helpers";
import { hash } from "../art/pixelArt";
import type { MapMonster } from "../types";

/**
 * Idle monsters stroll around the place they were born. The route depends only on the monster id
 * and the clock, so every player sees the same walk without sending anything over the network.
 */
export const WANDER_TICK_MS = 700;
const STEP_MS = 2100;
const ROUTE_STEPS = 24;
const STEPS: [number, number][] = [[0, -1], [1, 0], [0, 1], [-1, 0]];

type Tile = { x: number; y: number };
const routes = new Map<string, Tile[]>();

/** Out and back again, with many pauses, so it always closes on itself. */
function route(uid: string): Tile[] | null {
  const known = routes.get(uid);
  if (known) return known;
  const spawn = INITIAL_SPAWNS.find((entry) => entry.uid === uid);
  if (!spawn) return null;
  const radius = MONSTERS[spawn.templateId].boss ? 1 : 2;
  const seed = [...uid].reduce((sum, letter) => sum * 31 + letter.charCodeAt(0), 7) % 9973;
  const path: Tile[] = [{ x: spawn.x, y: spawn.y }];
  while (path.length < ROUTE_STEPS) {
    const at = path[path.length - 1];
    const options = STEPS.map(([dx, dy]) => ({ x: at.x + dx, y: at.y + dy })).filter(
      ({ x, y }) =>
        chebyshev(x, y, spawn.x, spawn.y) <= radius &&
        x >= 0 && y >= 0 && x < MAP_W && y < MAP_H &&
        isWalkable(TILE_GRID[y][x]) &&
        !stairsAt(x, y) &&
        getZoneAt(x, y) === getZoneAt(spawn.x, spawn.y),
    );
    const roll = hash(path.length, seed, 91);
    path.push(roll < 0.45 || options.length === 0 ? at : options[Math.floor(hash(path.length, seed, 92) * options.length)]);
  }
  const loop = [...path, ...path.slice(1, -1).reverse()];
  routes.set(uid, loop);
  return loop;
}

export function wanderSpot(uid: string, now: number): Tile | null {
  const path = route(uid);
  if (!path) return null;
  const offset = Math.floor(hash(uid.length, uid.charCodeAt(uid.length - 1), 93) * STEP_MS);
  return path[Math.floor((now + offset) / STEP_MS) % path.length];
}

/**
 * Moves every free monster at most one tile. `held` are the ones in a fight. A monster stops when
 * the player is close, so nobody has to chase it, and never walks up to start a fight itself.
 */
export function wanderMonsters(
  monsters: MapMonster[],
  { now, player, others, held }: { now: number; player: Tile; others: Tile[]; held: ReadonlySet<string> },
): MapMonster[] {
  let next = monsters;
  monsters.forEach((monster, index) => {
    // It stops for anybody who comes close, so that everybody sees it stop.
    if (held.has(monster.uid) || [player, ...others].some((who) => chebyshev(monster.x, monster.y, who.x, who.y) <= 2)) return;
    // Far away nobody sees them: they are put where they belong just before one gets there.
    const away = chebyshev(monster.x, monster.y, player.x, player.y);
    if (away > 44) return;
    const goal = wanderSpot(monster.uid, now);
    if (!goal || (goal.x === monster.x && goal.y === monster.y)) return;
    if (away > 26) {
      if (next.some((other) => other.x === goal.x && other.y === goal.y)) return;
      if (next === monsters) next = [...monsters];
      next[index] = { ...monster, ...goal };
      return;
    }
    const distance = (tile: Tile) => Math.abs(tile.x - goal.x) + Math.abs(tile.y - goal.y);
    const step = STEPS.map(([dx, dy]) => ({ x: monster.x + dx, y: monster.y + dy }))
      .filter(
        (tile) =>
          distance(tile) < distance(monster) &&
          tile.x >= 0 && tile.y >= 0 && tile.x < MAP_W && tile.y < MAP_H &&
          isWalkable(TILE_GRID[tile.y][tile.x]) &&
          !stairsAt(tile.x, tile.y) &&
          chebyshev(tile.x, tile.y, player.x, player.y) > 1 &&
          !others.some((other) => other.x === tile.x && other.y === tile.y) &&
          !next.some((other) => other.x === tile.x && other.y === tile.y),
      )[0];
    if (!step) return;
    if (next === monsters) next = [...monsters];
    next[index] = { ...monster, ...step };
  });
  return next;
}

/** Share of its health a monster recovers each time free monsters rest. */
export const MONSTER_REST = 0.04;

/** Monsters nobody is fighting heal little by little, so hitting and running gets nowhere. */
export function restMonsters(monsters: MapMonster[], held: ReadonlySet<string>): MapMonster[] {
  // Those left alone by a group become common again.
  if (monsters.some((monster) => ((monster.pack ?? 1) > 1 || monster.grown) && !held.has(monster.uid))) monsters = monsters.map((monster) => (held.has(monster.uid) ? monster : disband(monster)));
  const hurt = (monster: MapMonster) => monster.hp > 0 && monster.hp < monster.maxHp && !held.has(monster.uid);
  if (!monsters.some(hurt)) return monsters;
  return monsters.map((monster) =>
    hurt(monster) ? { ...monster, hp: Math.min(monster.maxHp, monster.hp + Math.max(1, Math.round(monster.maxHp * MONSTER_REST))) } : monster,
  );
}
