import type { PlayerState } from "../types";

/** What the hunt of this moment brings: kept while the page is open, never saved. */
interface Entry { at: number; xp: number; gold: number }
let entries: Entry[] = [];
let since = 0;
/** A pause this long ends the hunt, and the count begins again. */
export const HUNT_PAUSE = 5 * 60_000;
/** The rate looks this far back, so that it follows a change of place. */
const WINDOW = 10 * 60_000;
export function noteKill(xp: number, gold: number, now = Date.now()): void {
  const last = entries[entries.length - 1];
  if (!last || now - last.at > HUNT_PAUSE) { entries = []; since = now; }
  entries.push({ at: now, xp, gold });
  if (entries.length > 3000) entries.splice(0, 1000);
}
export const forgetHunt = (): void => { entries = []; since = 0; };
export interface HuntRate { minutes: number; kills: number; xp: number; gold: number; /** Minutes to the next level at this pace. */ toLevel: number | null }
/** Nothing until there is enough to tell a pace from: three kills and a minute. */
export function huntRate(player: Pick<PlayerState, "xp" | "nextXp">, now = Date.now(), atMost = false): HuntRate | null {
  const last = entries[entries.length - 1];
  if (!last || now - last.at > HUNT_PAUSE || entries.length < 3 || now - since < 60_000) return null;
  const from = Math.max(since, now - WINDOW);
  const near = entries.filter(({ at }) => at >= from);
  const hours = Math.max(60_000, now - from) / 3_600_000;
  const xp = Math.round(near.reduce((sum, entry) => sum + entry.xp, 0) / hours);
  return { minutes: Math.floor((now - since) / 60_000), kills: entries.length, xp, gold: Math.round(near.reduce((sum, entry) => sum + entry.gold, 0) / hours), toLevel: atMost || xp <= 0 ? null : Math.ceil(((player.nextXp - player.xp) / xp) * 60) };
}
export const short = (n: number): string => (n >= 10_000 ? `${Math.round(n / 1000)}k` : n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(n));
