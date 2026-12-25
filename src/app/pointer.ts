import { useSyncExternalStore } from "react";
import { lens } from "../game/art/lens";
import { view } from "../game/art/render";

/** Where the mouse is over the picture, as shares of it: the camera may move while the hand rests. */
let spot: { col: number; row: number } | null = null;
export const pointAt = (next: { col: number; row: number } | null): void => { spot = next; };
/** The tile under the mouse right now, or nothing when it is away or the player aims by target. */
export function mouseSpot(): { x: number; y: number } | undefined {
  if (!spot || aimMode() === "target") return undefined;
  // The middle of a tile is where its whole number stands.
  return { x: view.x + spot.col * lens.w - 0.5, y: view.y + (spot.row * lens.h) / lens.k - 0.5 };
}

/** Spells by the keys go where the mouse is, or always to the target. */
export type AimMode = "mouse" | "target";
const KEY = "voice-rpg-aim";
let mode: AimMode | null = null;
const ears = new Set<() => void>();
export function aimMode(): AimMode {
  if (!mode) { mode = "mouse"; try { if (localStorage.getItem(KEY) === "target") mode = "target"; } catch { /* private window */ } }
  return mode;
}
export function setAimMode(next: AimMode): void { mode = next; try { localStorage.setItem(KEY, next); } catch { /* private window */ } for (const ear of ears) ear(); }
export const useAimMode = (): AimMode => useSyncExternalStore((ear) => { ears.add(ear); return () => ears.delete(ear); }, aimMode, () => "mouse");
