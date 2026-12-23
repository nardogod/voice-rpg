import { MAP_H, MAP_W, TILE_GRID } from "./data";
import { isWalkable, sameScreen } from "./helpers";
import type {
  CombatTurnState,
  Direction,
  ItemDef,
  MapMonster,
  PlayerState, SpellDef } from "./types";

export const ACTIONS_PER_TURN = 2;

export function startCombatTurn(autoAttack = false): CombatTurnState {
  return {
    actionsLeft: ACTIONS_PER_TURN,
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

export function stepMonsterToward(
  monster: MapMonster,
  player: PlayerState,
  monsters: MapMonster[],
): MapMonster {
  if (chebyshev(monster.x, monster.y, player.x, player.y) <= 1) return monster;
  const options = [
    { x: monster.x + 1, y: monster.y },
    { x: monster.x - 1, y: monster.y },
    { x: monster.x, y: monster.y + 1 },
    { x: monster.x, y: monster.y - 1 },
  ];
  let best = monster;
  let bestDist = chebyshev(monster.x, monster.y, player.x, player.y);
  for (const option of options) {
    if (option.x < 0 || option.x >= MAP_W || option.y < 0 || option.y >= MAP_H) continue;
    if (!isWalkable(TILE_GRID[option.y][option.x]) || !sameScreen(option.x, option.y, monster.x, monster.y)) continue;
    if (option.x === player.x && option.y === player.y) continue;
    if (monsters.some((entry) => entry.uid !== monster.uid && entry.x === option.x && entry.y === option.y)) {
      continue;
    }
    const dist = chebyshev(option.x, option.y, player.x, player.y);
    if (dist < bestDist) {
      bestDist = dist;
      best = { ...monster, x: option.x, y: option.y };
    }
  }
  return best;
}

export type CombatActionKind = "walk" | "attack" | "spell" | "other";

/** Shields, lights and war cries are instant: they take neither an action nor the spell of the turn. */
export function isInstant(spell: SpellDef): boolean {
  return spell.kind === "shield" || spell.kind === "buff" || spell.kind === "light";
}

export function canSpendAction(
  turn: CombatTurnState | null,
  kind: CombatActionKind,
): { ok: boolean; reason?: "waiting" | "spent" | "walked" | "spelled" } {
  if (!turn) return { ok: true };
  if (turn.waitingCounter) return { ok: false, reason: "waiting" };
  if (turn.actionsLeft <= 0) return { ok: false, reason: "spent" };
  if (kind === "walk" && turn.walked) return { ok: false, reason: "walked" };
  if (kind === "spell" && turn.spelled) return { ok: false, reason: "spelled" };
  return { ok: true };
}

export function spendAction(turn: CombatTurnState, kind: CombatActionKind): CombatTurnState {
  return {
    ...turn,
    actionsLeft: Math.max(0, turn.actionsLeft - 1),
    walked: turn.walked || kind === "walk",
    spelled: turn.spelled || kind === "spell",
    waitingCounter: turn.actionsLeft - 1 <= 0,
  };
}
