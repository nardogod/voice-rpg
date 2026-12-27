import type { Happening } from "./engine";

/** What the fight wants shown on the ground and in the air, kept until the painter takes it. */
export interface Shown { event: Extract<Happening, { kind: "ground" | "bolt" | "burst" | "say" | "cast" | "swing" | "work" | "boon" }>; at: number }
const waiting: Shown[] = [];
export function show3d(out: Happening[], now = performance.now()): void {
  for (const event of out) if (event.kind === "ground" || event.kind === "bolt" || event.kind === "burst" || event.kind === "say" || event.kind === "cast" || event.kind === "swing" || event.kind === "work" || event.kind === "boon") waiting.push({ event, at: now });
  if (waiting.length > 200) waiting.splice(0, waiting.length - 200);
}
const LIVES = { ground: (e: { ms: number }) => e.ms, bolt: (e: { ms: number }) => Math.max(200, e.ms), burst: () => 520, say: () => 2300, cast: () => 400, swing: () => 400, work: () => 420, boon: () => 700 };
/** Everything still to be seen, oldest first. */
export function stage(now = performance.now()): readonly Shown[] {
  for (let i = waiting.length - 1; i >= 0; i -= 1) {
    const { event, at } = waiting[i];
    if (now - at > LIVES[event.kind](event as never) + 80) waiting.splice(i, 1);
  }
  return waiting;
}
export const showWork = (event: Extract<Happening, { kind: "work" }>): void => show3d([event]);
