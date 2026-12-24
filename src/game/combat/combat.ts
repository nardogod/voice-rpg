import { MAP_H, MAP_W, TILE_GRID } from "../content/data";
import { isWalkable, sameScreen } from "../helpers";
import type {
  CombatTurnState,
  Direction,
  ItemDef,
  MapMonster,
  PlayerState, SpellDef } from "../types";

export const ACTIONS_PER_TURN = 2;

/** The Hunter alone acts three times a turn, but the extra action only walks or shoots. */
export function actionsPerTurn(player?: PlayerState): number {
  return player?.branch === "hunter" ? ACTIONS_PER_TURN + 1 : ACTIONS_PER_TURN;
}

/** `hasted` adds a plain attack, the same way as the extra action of the Hunter. */
export function startCombatTurn(autoAttack = false, player?: PlayerState, slowed = false, hasted = false): CombatTurnState {
  const all = Math.min(ACTIONS_PER_TURN + 1, actionsPerTurn(player) + (hasted ? 1 : 0));
  const actionsLeft = all - (slowed ? 1 : 0);
  return {
    actionsLeft,
    ...(all > ACTIONS_PER_TURN ? { walksLeft: 2, basicLeft: !slowed } : {}),
    walked: false,
    spelled: false,
    autoAttack,
    waitingCounter: false,
  };
}

export function chebyshev(ax: number, ay: number, bx: number, by: number): number {
  return Math.max(Math.abs(ax - bx), Math.abs(ay - by));
}

export function weaponRange(weapon: ItemDef | null): number {
  return weapon?.range ?? 1;
}

export function canReach(player: PlayerState, monster: MapMonster): boolean {
  return chebyshev(player.x, player.y, monster.x, monster.y) <= weaponRange(player.equippedWeapon);
}

export function dirDelta(dir: Direction): { dx: number; dy: number } {
  if (dir === "east") return { dx: 1, dy: 0 };
  if (dir === "west") return { dx: -1, dy: 0 };
  if (dir === "south") return { dx: 0, dy: 1 };
  return { dx: 0, dy: -1 };
}

function tileOpenness(x: number, y: number, monsters: MapMonster[]): number {
  const dirs: Direction[] = ["north", "south", "east", "west"];
  let open = 0;
  for (const dir of dirs) {
    const { dx, dy } = dirDelta(dir);
    const nx = x + dx;
    const ny = y + dy;
    if (nx < 0 || nx >= MAP_W || ny < 0 || ny >= MAP_H) continue;
    if (!isWalkable(TILE_GRID[ny][nx])) continue;
    if (monsters.some((entry) => entry.x === nx && entry.y === ny)) continue;
    open += 1;
  }
  return open;
}

export function findKiteStep(
  player: PlayerState,
  monster: MapMonster,
  monsters: MapMonster[],
): { x: number; y: number; dir: Direction } | null {
  const dirs: Direction[] = ["north", "south", "east", "west"];
  const current = chebyshev(player.x, player.y, monster.x, monster.y);
  let best: { x: number; y: number; dir: Direction; score: number } | null = null;
  for (const dir of dirs) {
    const { dx, dy } = dirDelta(dir);
    const nx = player.x + dx;
    const ny = player.y + dy;
    if (nx < 0 || nx >= MAP_W || ny < 0 || ny >= MAP_H) continue;
    if (!isWalkable(TILE_GRID[ny][nx]) || !sameScreen(nx, ny, player.x, player.y)) continue;
    if (monsters.some((entry) => entry.x === nx && entry.y === ny)) continue;
    const dist = chebyshev(nx, ny, monster.x, monster.y);
    const openness = tileOpenness(nx, ny, monsters);
    const awayBonus = dist > current ? 40 : dist === current ? 16 : 0;
    const cornerPenalty = openness <= 1 ? 18 : 0;
    const score = dist * 50 + openness * 8 + awayBonus - cornerPenalty;
    if (!best || score > best.score) best = { x: nx, y: ny, dir, score };
  }
  return best ? { x: best.x, y: best.y, dir: best.dir } : null;
}

/** First step of the shortest way to a tile beside the target, around walls and other monsters. */
function stepAround(monster: MapMonster, target: { x: number; y: number }, monsters: MapMonster[]): { x: number; y: number } | null {
  const key = (x: number, y: number) => y * MAP_W + x;
  const taken = new Set(monsters.filter((entry) => entry.uid !== monster.uid).map((entry) => key(entry.x, entry.y)));
  taken.add(key(target.x, target.y));
  const seen = new Set([key(monster.x, monster.y)]);
  let edge: { x: number; y: number; first: { x: number; y: number } | null }[] = [{ x: monster.x, y: monster.y, first: null }];
  while (edge.length > 0) {
    // Among ways of the same length, the one that ends nearest in a straight line looks natural.
    const there = edge.filter((node) => node.first && chebyshev(node.x, node.y, target.x, target.y) <= 1);
    if (there.length > 0) return there.sort((a, b) => Math.hypot(a.first!.x - target.x, a.first!.y - target.y) - Math.hypot(b.first!.x - target.x, b.first!.y - target.y))[0].first;
    const next: typeof edge = [];
    for (const node of edge) {
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const [x, y] = [node.x + dx, node.y + dy];
        if (x < 0 || x >= MAP_W || y < 0 || y >= MAP_H || seen.has(key(x, y)) || taken.has(key(x, y))) continue;
        if (!isWalkable(TILE_GRID[y][x]) || !sameScreen(x, y, monster.x, monster.y)) continue;
        seen.add(key(x, y));
        next.push({ x, y, first: node.first ?? { x, y } });
      }
    }
    edge = next;
  }
  return null;
}

export function stepMonsterToward(monster: MapMonster, player: { x: number; y: number }, monsters: MapMonster[]): MapMonster {
  if (chebyshev(monster.x, monster.y, player.x, player.y) <= 1) return monster;
  const step = stepAround(monster, player, monsters);
  return step ? { ...monster, ...step } : monster;
}

export type CombatActionKind = "walk" | "attack" | "spell" | "other";

/** Shields, lights and war cries are instant: they take neither an action nor the spell of the turn. */
export function isInstant(spell: SpellDef): boolean {
  return spell.kind === "shield" || spell.kind === "buff" || spell.kind === "light";
}

export function canSpendAction(
  turn: CombatTurnState | null,
  kind: CombatActionKind,
): { ok: boolean; reason?: "waiting" | "spent" | "walked" | "spelled" | "basic" } {
  if (!turn) return { ok: true };
  if (turn.waitingCounter) return { ok: false, reason: "waiting" };
  if (turn.actionsLeft <= 0) return { ok: false, reason: "spent" };
  if (kind === "walk" && turn.walked) return { ok: false, reason: "walked" };
  if (kind === "spell" && turn.spelled) return { ok: false, reason: "spelled" };
  if (turn.basicLeft && turn.actionsLeft === 1 && (kind === "spell" || kind === "other")) return { ok: false, reason: "basic" };
  return { ok: true };
}

export function spendAction(turn: CombatTurnState, kind: CombatActionKind): CombatTurnState {
  const walksLeft = (turn.walksLeft ?? 1) - (kind === "walk" ? 1 : 0);
  return {
    ...turn,
    actionsLeft: Math.max(0, turn.actionsLeft - 1),
    ...(turn.walksLeft === undefined ? {} : { walksLeft }),
    ...(turn.basicLeft && (kind === "walk" || kind === "attack") ? { basicLeft: false } : {}),
    walked: turn.walked || (kind === "walk" && walksLeft <= 0),
    spelled: turn.spelled || kind === "spell",
    waitingCounter: turn.actionsLeft - 1 <= 0,
  };
}

/** A bow in the hands of a Hunter opens the fight from where he stands. */
export function shootsFromAfar(player: PlayerState): boolean {
  return player.branch === "hunter" && player.equippedWeapon?.weaponFamily === "bow";
}

/** Nothing solid between two tiles. Arrows fly over water. */
export function clearShot(ax: number, ay: number, bx: number, by: number): boolean {
  const steps = chebyshev(ax, ay, bx, by);
  for (let i = 1; i < steps; i += 1) {
    const tile = TILE_GRID[Math.round(ay + ((by - ay) * i) / steps)][Math.round(ax + ((bx - ax) * i) / steps)];
    if (!isWalkable(tile) && tile !== "water") return false;
  }
  return true;
}

/** Whether the monster has a way to the player: shooting what can never answer is no hunt. */
function canComeAt(monster: MapMonster, player: PlayerState): boolean {
  return chebyshev(monster.x, monster.y, player.x, player.y) <= 1 || stepAround(monster, player, []) !== null;
}

/** The nearest monster this character can shoot without walking up to it. */
export function targetFromAfar(player: PlayerState, monsters: MapMonster[]): MapMonster | null {
  if (!shootsFromAfar(player) || player.dead) return null;
  const distance = (monster: MapMonster) => chebyshev(player.x, player.y, monster.x, monster.y);
  return (
    monsters
      .filter((monster) => monster.hp > 0 && sameScreen(monster.x, monster.y, player.x, player.y) && canReach(player, monster) && clearShot(player.x, player.y, monster.x, monster.y) && canComeAt(monster, player))
      .sort((a, b) => distance(a) - distance(b))[0] ?? null
  );
}
