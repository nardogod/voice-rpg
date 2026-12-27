import { MATERIALS } from "../player/progress";
import { DROPS } from "../content/drops";
import { ITEMS, MONSTERS } from "../content/data";
import type { ItemDef, MaterialId } from "../types";

/**
 * What a monster leaves belongs to the whole party, once. Coins and whatever comes in numbers are split evenly; of a
 * single thing each gets one in turn. The turns are counted apart for gear, for food and potions and for materials, so
 * that nobody pays for a sword with a piece of cheese.
 */
/** As far as one sees around a fight on a computer: whoever of the party is this near has a part. */
export const SPOILS_RADIUS = 10;
export interface Pool { gold: number; items: { itemId: string; qty: number; chance: number }[]; materials: [MaterialId, number][] }
export type Kind = "gold" | "gear" | "goods" | "materials";
/** How many each has had of each kind. */
export type Turns = Record<string, Partial<Record<Kind, number>>>;
export type Shares = Record<string, Pool>;

const kindOf = (item: ItemDef | undefined): Kind => (item && item.kind !== "consumable" && item.kind !== "coin" && item.kind !== "product" ? "gear" : "goods");
export function divide(pool: Pool, members: readonly string[], turns: Turns): { shares: Shares; turns: Turns } {
  const ids = [...new Set(members)].sort();
  const shares: Shares = Object.fromEntries(ids.map((id) => [id, { gold: 0, items: [], materials: [] }]));
  const had: Turns = Object.fromEntries([...new Set([...Object.keys(turns), ...ids])].map((id) => [id, { ...turns[id] }]));
  /** Whoever has had the fewest of this kind. */
  const next = (kind: Kind) => [...ids].sort((a, b) => (had[a][kind] ?? 0) - (had[b][kind] ?? 0) || (a < b ? -1 : 1))[0];
  /** Even parts for all, and what is left over one by one to whose turn it is. */
  const split = (qty: number, kind: Kind, give: (id: string, much: number) => void) => {
    const each = Math.floor(qty / ids.length);
    const much = new Map(ids.map((id) => [id, each]));
    for (let i = 0; i < qty % ids.length; i += 1) { const id = next(kind); had[id][kind] = (had[id][kind] ?? 0) + 1; much.set(id, much.get(id)! + 1); }
    for (const [id, part] of much) if (part > 0) give(id, part);
  };
  split(Math.max(0, Math.round(pool.gold)), "gold", (id, much) => { shares[id].gold += much; });
  // The rarest first, so that a turn is never spent on the lesser thing.
  for (const { itemId, qty, chance } of [...pool.items].sort((a, b) => a.chance - b.chance)) split(qty, kindOf(ITEMS[itemId]), (id, much) => { shares[id].items.push({ itemId, qty: much, chance }); });
  for (const [material, qty] of pool.materials) split(qty, "materials", (id, much) => { shares[id].materials.push([material, much]); });
  return { shares, turns: had };
}
/** Two players who counted apart agree on the higher number. */
export function agree(mine: Turns, theirs: Turns): Turns {
  const out: Turns = { ...mine };
  for (const [id, row] of Object.entries(theirs)) out[id] = Object.fromEntries((["gold", "gear", "goods", "materials"] as const).map((kind) => [kind, Math.max(mine[id]?.[kind] ?? 0, row[kind] ?? 0)]));
  return out;
}

const whole = (v: unknown, most: number): number => (typeof v === "number" && Number.isFinite(v) && v > 0 ? Math.min(most, Math.floor(v)) : 0);
/** Reads what arrives from the room: only known things, and in numbers a monster can leave. */
export function readShares(raw: unknown): Shares | null {
  if (!raw || typeof raw !== "object") return null;
  return Object.fromEntries(Object.entries(raw as Record<string, Partial<Record<keyof Pool, unknown>>>).slice(0, 4).map(([id, pool]) => [id.slice(0, 64), {
    gold: whole(pool?.gold, 100_000),
    items: (Array.isArray(pool?.items) ? pool.items : []).slice(0, 12).flatMap((entry: Partial<Pool["items"][number]>) => (typeof entry?.itemId === "string" && Object.hasOwn(ITEMS, entry.itemId) && whole(entry.qty, 50) > 0 ? [{ itemId: entry.itemId, qty: whole(entry.qty, 50), chance: typeof entry.chance === "number" ? Math.max(0, Math.min(1, entry.chance)) : 1 }] : [])),
    materials: (Array.isArray(pool?.materials) ? pool.materials : []).slice(0, 12).flatMap((entry: unknown): [MaterialId, number][] => (Array.isArray(entry) && typeof entry[0] === "string" && Object.hasOwn(MATERIALS, entry[0]) && whole(entry[1], 50) > 0 ? [[entry[0] as MaterialId, whole(entry[1], 50)]] : [])),
  }]));
}
export function readTurns(raw: unknown): Turns {
  if (!raw || typeof raw !== "object") return {};
  return Object.fromEntries(Object.entries(raw as Record<string, Partial<Record<Kind, unknown>>>).slice(0, 8).map(([id, row]) => [id.slice(0, 64), Object.fromEntries((["gold", "gear", "goods", "materials"] as const).map((kind) => [kind, whole(row?.[kind], 1e6)]))]));
}
/** A share this monster could have left: nobody hands out what it does not carry. */
export const honest = (pool: Pool, templateId: string, pay = 1): Pool => ({ ...pool, gold: Math.min(pool.gold, MONSTERS[templateId].maxGold * pay), items: pool.items.filter(({ itemId }) => DROPS[templateId].some((drop) => drop.itemId === itemId)) });
