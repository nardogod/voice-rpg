import { WORLD_LORDS } from "../content/depths";
import type { Rest } from "./sharedWorld";

/** When each great one of the open world comes back. It belongs to the world and not to a character, so every character of this device knows it. */
const KEY = "voice-rpg-lords";
export function loadLords(now = Date.now()): Map<string, Rest> {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "{}") as Record<string, unknown>;
    return new Map(WORLD_LORDS.flatMap(({ uid, hours }): [string, Rest][] => { const at = raw[uid]; return typeof at === "number" && at > now && at < now + hours * 3_600_000 + 60_000 ? [[uid, { at, rare: false }]] : []; }));
  } catch { return new Map(); }
}
let told = "";
export function keepLords(gone: ReadonlyMap<string, Rest>): void {
  const text = JSON.stringify(Object.fromEntries(WORLD_LORDS.flatMap(({ uid }) => { const rest = gone.get(uid); return rest ? [[uid, rest.at]] : []; })));
  if (text === told) return;
  told = text;
  try { localStorage.setItem(KEY, text); } catch { /* It is only kept while the page is open. */ }
}
/** "1h 20min", or "4min". */
export const waitText = (ms: number): string => { const minutes = Math.max(1, Math.ceil(ms / 60_000)); return minutes >= 60 ? `${Math.floor(minutes / 60)}h${minutes % 60 ? ` ${minutes % 60}min` : ""}` : `${minutes}min`; };
