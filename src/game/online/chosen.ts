import { useSyncExternalStore } from "react";

/** The friend the player has chosen, whom the spells of a healer go to, and the one the character is walking after. */
export interface Chosen { friend: string | null; follow: string | null }
let now: Chosen = { friend: null, follow: null };
const ears = new Set<() => void>();
export const chosen = (): Chosen => now;
export function choose(next: Partial<Chosen>): void {
  if ((next.friend === undefined || next.friend === now.friend) && (next.follow === undefined || next.follow === now.follow)) return;
  now = { ...now, ...next };
  for (const ear of ears) ear();
}
export const useChosen = (): Chosen => useSyncExternalStore((ear) => { ears.add(ear); return () => ears.delete(ear); }, chosen);
/** The next friend after the one chosen, and nobody after the last. */
export function nextFriend(ids: readonly string[], current: string | null): string | null {
  return ids[current === null ? 0 : ids.indexOf(current) + 1] ?? null;
}
