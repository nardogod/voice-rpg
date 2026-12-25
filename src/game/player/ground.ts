import { ITEMS } from "../content/data";
import { findOwnedItemByQuery, removeInventoryItem, sameScreen } from "../helpers";
import { tryAddItem } from "./capacity";
import { forgedName } from "./progress";
import type { GroundItem, ItemDef, Lang, PlayerState } from "../types";

/**
 * What lies on the ground: loot nobody picked up yet and what the player threw away. It is each
 * player's own, waits ten minutes where it fell and can be taken from anywhere on that screen.
 */
export const GROUND_MS = 10 * 60_000;
export const GROUND_MAX = 40;

type Result = { ok: boolean; player: PlayerState; message: string };
const withGround = (player: PlayerState, ground: GroundItem[]): PlayerState => {
  const { ground: _before, ...progress } = player.progress;
  return { ...player, progress: ground.length > 0 ? { ...progress, ground: ground.slice(-GROUND_MAX) } : progress };
};
const lying = (player: PlayerState, now: number): GroundItem[] => (player.progress.ground ?? []).filter((entry) => entry.until > now);

/** What can be taken from here, one row for each kind of item. */
export function groundHere(player: PlayerState, now = Date.now()): { item: ItemDef; qty: number; until: number }[] {
  const rows = new Map<string, { item: ItemDef; qty: number; until: number }>();
  for (const entry of lying(player, now)) {
    if (!sameScreen(entry.x, entry.y, player.x, player.y) || !ITEMS[entry.itemId]) continue;
    const row = rows.get(entry.itemId);
    rows.set(entry.itemId, { item: ITEMS[entry.itemId], qty: entry.qty + (row?.qty ?? 0), until: Math.min(entry.until, row?.until ?? Infinity) });
  }
  return [...rows.values()];
}

export function putOnGround(player: PlayerState, itemId: string, qty: number, spot: { x: number; y: number } = player, now = Date.now(), tossed = false): PlayerState {
  const ground = lying(player, now);
  const same = ground.find((entry) => entry.itemId === itemId && entry.x === spot.x && entry.y === spot.y && Boolean(entry.tossed) === tossed);
  const rest = ground.filter((entry) => entry !== same);
  return withGround(player, [...rest, { itemId, qty: qty + (same?.qty ?? 0), x: spot.x, y: spot.y, until: now + GROUND_MS, ...(tossed ? { tossed } : {}) }]);
}

/** Takes one kind of item, or everything there is room for. */
export function takeGround(player: PlayerState, itemId: string | null, lang: Lang, now = Date.now()): Result {
  const pt = lang === "pt";
  const taken: string[] = [];
  const left: string[] = [];
  let next = player;
  for (const { item, qty } of groundHere(player, now)) {
    if (itemId && item.id !== itemId) continue;
    const name = pt ? item.namePt : item.name;
    const got = tryAddItem(next, item, qty, lang);
    next = got.player;
    if (got.taken > 0) taken.push(got.taken > 1 ? `${name} x${got.taken}` : name);
    if (got.left > 0) left.push(name);
    let owed = got.taken;
    next = withGround(next, lying(next, now).flatMap((entry) => {
      if (owed <= 0 || entry.itemId !== item.id || !sameScreen(entry.x, entry.y, player.x, player.y)) return [entry];
      const away = Math.min(owed, entry.qty);
      owed -= away;
      return entry.qty > away ? [{ ...entry, qty: entry.qty - away }] : [];
    }));
  }
  if (taken.length + left.length === 0) return { ok: false, player, message: pt ? "Não há nada para pegar aqui." : "There is nothing to take here." };
  const heavy = left.length > 0 ? (pt ? ` Sem Cap para: ${left.join(", ")}.` : ` No Cap for: ${left.join(", ")}.`) : "";
  return { ok: taken.length > 0, player: next, message: (taken.length > 0 ? (pt ? `Você pegou: ${taken.join(", ")}.` : `You took: ${taken.join(", ")}.`) : "") + heavy };
}

/** Lets go of one kind of item, or of everything on this screen, for good. */
export function leaveGround(player: PlayerState, itemId: string | null, lang: Lang, now = Date.now()): Result {
  const rows = groundHere(player, now).filter(({ item }) => !itemId || item.id === itemId);
  if (rows.length === 0) return { ok: false, player, message: lang === "pt" ? "Não há nada no chão aqui." : "There is nothing on the ground here." };
  const ground = lying(player, now).filter((entry) => !sameScreen(entry.x, entry.y, player.x, player.y) || (itemId !== null && entry.itemId !== itemId));
  return { ok: true, player: withGround(player, ground), message: lang === "pt" ? `Você deixou para trás: ${rows.map(({ item }) => item.namePt).join(", ")}.` : `You left behind: ${rows.map(({ item }) => item.name).join(", ")}.` };
}

/** Out of the bag and onto the ground, where it can still be taken back for a while. */
export function dropFromBag(player: PlayerState, query: string, qty: number | null, lang: Lang, now = Date.now()): Result {
  const pt = lang === "pt";
  const entry = findOwnedItemByQuery(player.inventory, query);
  if (!entry) return { ok: false, player, message: pt ? `Você não tem "${query}" na mochila. O que está em uso precisa ser desequipado antes.` : `There is no "${query}" in your bag. What you wear has to come off first.` };
  if (entry.item.kind === "coin") return { ok: false, player, message: pt ? "Ouro não se joga fora." : "Gold is not thrown away." };
  const count = Math.max(1, Math.min(entry.qty, qty ?? entry.qty));
  const name = forgedName(player, entry.item, lang);
  const next = putOnGround({ ...player, inventory: removeInventoryItem(player.inventory, entry.item.id, count) }, entry.item.id, count, player, now, true);
  return { ok: true, player: next, message: pt ? `Você jogou fora: ${name}${count > 1 ? ` x${count}` : ""}. Some em 10 minutos.` : `You threw away: ${name}${count > 1 ? ` x${count}` : ""}. It is gone in 10 minutes.` };
}

/** What walking over a tile, or tapping it, picks up there. */
export function takeAt(player: PlayerState, spot: { x: number; y: number }, lang: Lang, onFoot: boolean, now = Date.now()): Result | null {
  const ground = lying(player, now);
  const here = ground.filter((entry) => entry.x === spot.x && entry.y === spot.y && !(onFoot && entry.tossed));
  if (here.length === 0) return null;
  const away = ground.filter((entry) => !here.includes(entry));
  const got = takeGround(withGround(player, here), null, lang, now);
  return { ...got, player: withGround(got.player, [...away, ...(got.player.progress.ground ?? [])]) };
}

export function sanitizeGround(raw: unknown, now = Date.now()): GroundItem[] {
  if (!Array.isArray(raw)) return [];
  return (raw as Partial<GroundItem>[]).flatMap((entry) => {
    if (!entry || typeof entry.itemId !== "string" || !ITEMS[entry.itemId]) return [];
    const [qty, x, y, until] = [entry.qty, entry.x, entry.y, entry.until].map((value) => Math.floor(Number(value)));
    if (![qty, x, y, until].every(Number.isFinite) || qty < 1 || x < 0 || y < 0 || until <= now) return [];
    return [{ itemId: entry.itemId, qty: Math.min(999, qty), x, y, until: Math.min(until, now + GROUND_MS), ...(entry.tossed === true ? { tossed: true } : {}) }];
  }).slice(-GROUND_MAX);
}
