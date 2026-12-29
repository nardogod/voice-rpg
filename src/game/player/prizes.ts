import { shieldTrail } from "../combat/shieldArm";
import { seasoned } from "./calling";
import { ITEMS } from "../content/data";
import { potionFor } from "../content/realmGear";
import { equipBlock } from "../combat/weapons";
import type { ItemDef, PlayerState } from "../types";

/** What work pays in things: potions that suit the level, and pieces cut for the calling. Always known beforehand. */
const KINDS = ["armor", "helmet", "legs", "weapon", "boots"] as const;
/** The pieces of one creature, one dungeon or one quest stay theirs: a prize is plain good gear. */
const cache = new Map<string, string | null>();
export function pieceFor(player: PlayerState, level: number, turn: number): string | null {
  const trail = player.progress.arts?.[0] ?? 0;
  const key = `${player.branch}:${trail}:${level}:${turn}`;
  if (cache.has(key)) return cache.get(key)!;
  const grown = seasoned(player, level);
  const suits = (item: ItemDef, kind: string) => item.kind === (kind === "weapon" && shieldTrail(player) ? "shield" : kind) && (item.minLevel ?? 1) <= level && !item.thorns && !equipBlock(grown, item, "en")
    && (kind !== "weapon" || (Boolean(item.short) === (player.branch === "hunter" && trail === 2) && Boolean(item.beast) === (player.branch === "naturalist" && trail === 1)));
  let out: string | null = null;
  for (let i = 0; i < KINDS.length && !out; i += 1) {
    const list = Object.values(ITEMS).filter((item) => suits(item, KINDS[(turn + i) % KINDS.length])).sort((a, b) => (b.minLevel ?? 1) - (a.minLevel ?? 1) || a.id.localeCompare(b.id));
    const near = list.filter((item) => (item.minLevel ?? 1) >= (list[0].minLevel ?? 1) - 2 && (item.minLevel ?? 1) >= level - 8);
    out = near[turn % Math.max(1, near.length)]?.id ?? null;
  }
  cache.set(key, out);
  return out;
}

const CASTERS = new Set(["elemental", "curse", "classic", "naturalist"]);
/** The potion of a level, of the kind the calling drinks most. */
export function potionOf(player: Pick<PlayerState, "branch">, level: number): string {
  const what = CASTERS.has(player.branch) ? "mana" : "health";
  return level < 8 ? `${what}_potion` : level < 18 ? `strong_${what}_potion` : potionFor(level, what);
}
