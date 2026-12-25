import { TILE_GRID, WORLD_H } from "../content/data";
import { getZoneAt, isWalkable } from "../helpers";
import { defOf, dropRun, isCrawlMonster, outsideOf } from "./crawl";
import type { GameState, Lang } from "../types";

/**
 * The spell home leaves a portal behind. For ten minutes, and once, it takes the player back to where
 * the spell was cast. A dungeon walked alone waits as it was: beaten monsters stay beaten, and the key and
 * the chest are kept. With friends inside it cannot wait, so the portal leads to its door.
 */
export const PORTAL_MS = 10 * 60_000;
export const PORTAL_AT = { x: 2, y: 8 };

export const portalOpen = (state: GameState, now = Date.now()): boolean => (state.player.progress.portal?.until ?? 0) > now;
export const portalMinutes = (state: GameState, now = Date.now()): number => Math.max(0, Math.ceil(((state.player.progress.portal?.until ?? 0) - now) / 60_000));
export const portalToDungeon = (state: GameState): boolean => state.player.paused !== undefined;

/** Called with the state before the trip and the one already paid for, both still at the old place. */
export function openPortal(state: GameState, friendsInside: boolean, now = Date.now()): GameState {
  const { player } = state;
  const { x, y, run } = player;
  const waits = run !== undefined && !friendsInside && !run.rolls;
  const spot = run ? outsideOf(player) : { x, y };
  const { paused: _old, ...clean } = player;
  const kept = waits ? { x, y, run: { ...run, sealed: true }, monsters: state.monsters.filter((monster) => run.alive.includes(monster.uid)).map((monster) => ({ ...monster, hp: monster.maxHp })) } : undefined;
  const out = dropRun({ ...state, player: clean });
  // From the village itself there is nowhere to go back to.
  if (getZoneAt(spot.x, spot.y) === "village") return out;
  return { ...out, player: { ...out.player, ...(kept ? { paused: kept } : {}), progress: { ...out.player.progress, portal: { ...spot, until: now + PORTAL_MS } } } };
}

export function takePortal(state: GameState, lang: Lang, now = Date.now()): { ok: boolean; state: GameState; message: string } {
  const pt = lang === "pt";
  const no = (ptText: string, enText: string) => ({ ok: false, state, message: pt ? `REGRA BLOQUEADA: ${ptText}` : `RULE BLOCKED: ${enText}` });
  const { player } = state;
  if (!portalOpen(state, now)) return no("Não há portal aberto. O Retorno abre um.", "There is no open portal. Recall opens one.");
  if (state.activeMonsterUid || player.run) return no("O portal fica na vila.", "The portal is in the village.");
  if (getZoneAt(player.x, player.y) !== "village") return no("O portal fica na vila.", "The portal is in the village.");
  const { portal, ...progress } = player.progress;
  const { paused, ...traveller } = player;
  const to = paused ?? portal!;
  const monsters = [...state.monsters.filter((monster) => !isCrawlMonster(monster.uid)), ...(paused?.monsters ?? [])];
  // Monsters may have moved onto the spot: the nearest free tile will do.
  const room = (x: number, y: number) => isWalkable(TILE_GRID[y]?.[x]) && !monsters.some((monster) => monster.x === x && monster.y === y);
  const near = [0, 1, 2].flatMap((far) => Array.from({ length: (far * 2 + 1) ** 2 }, (_, i) => ({ x: to.x - far + (i % (far * 2 + 1)), y: to.y - far + Math.floor(i / (far * 2 + 1)) })));
  const spot = near.find(({ x, y }) => room(x, y) && getZoneAt(x, y) === getZoneAt(to.x, to.y)) ?? { x: to.x, y: to.y };
  const next = { ...state, monsters, player: { ...traveller, ...spot, progress, ...(paused ? { run: paused.run } : {}) } };
  const place = paused ? defOf(next.player).names[lang] : null;
  return { ok: true, state: next, message: place ? (pt ? `De volta: ${place}. A chave e o baú esperaram por você.` : `Back to ${place}. The key and the chest waited for you.`) : pt ? "O portal levou você de volta e se fechou." : "The portal took you back and closed." };
}

export function sanitizePortal(raw: unknown, now = Date.now()): { x: number; y: number; until: number } | null {
  const row = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const [x, y, until] = [row.x, row.y, row.until].map((value) => Math.floor(Number(value)));
  if (![x, y, until].every(Number.isFinite) || until <= now || y >= WORLD_H || !isWalkable(TILE_GRID[y]?.[x])) return null;
  return { x, y, until: Math.min(until, now + PORTAL_MS) };
}
