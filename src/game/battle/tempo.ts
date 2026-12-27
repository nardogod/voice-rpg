/**
 * The beat of a fight: a spell asked for just as the last one lets go keeps the chain alive, and each link makes the
 * next spell stronger. The tenth is the climax. A spell that is spoken is always on the beat, and counts for two.
 */
export interface Tempo { /** Links of the chain. */ n: number; until: number; /** What the last spell is worth. */ gives: number; /** Its last link, for the screen. */ peak?: boolean }
/** Around the moment the next spell is free: this much before and this much after. */
export const BEAT_EARLY = 350;
export const BEAT_LATE = 400;
export const CHAIN_MS = 6000;
export const CLIMAX = 10;
const EACH = 0.03;
const SPOKEN = 1.1;

export const chainOf = (tempo: Tempo | undefined, now: number): number => (tempo && tempo.until > now ? tempo.n : 0);
export function nextTempo(tempo: Tempo | undefined, now: number, onBeat: boolean, spoken = false): Tempo {
  const before = chainOf(tempo, now);
  const n = before === 0 ? (spoken ? 2 : 1) : onBeat || spoken ? Math.min(CLIMAX, before + (spoken ? 2 : 1)) : Math.max(1, Math.floor(before / 2));
  const peak = n >= CLIMAX;
  // After the climax the chain goes on from the middle.
  return { n: peak ? 4 : n, until: now + CHAIN_MS, gives: (peak ? 1.6 : 1 + (n - 1) * EACH) * (spoken ? SPOKEN : 1), ...(peak ? { peak } : {}) };
}
