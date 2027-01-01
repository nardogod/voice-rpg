import { useSyncExternalStore } from "react";
import type { World3 } from "../game/art3d/world";
import { QUALITY_KEY, qualityNow, type Quality } from "../game/art/quality";
import { cast } from "../game/art/cast/studio";

/** Which picture of the world is on: the 2.5D one or the classic. Both start with the first; what cannot draw it, or draws it too slowly, gets the second. */
export type Picture = "deep" | "classic";
const KEY = "voice-rpg-picture";
const canDraw = (): boolean => { try { const canvas = document.createElement("canvas"); return Boolean(canvas.getContext("webgl2")); } catch { return false; } };
let able: boolean | null = null;
const read = (): Picture => {
  able ??= canDraw();
  if (!able) return "classic";
  try { const saved = localStorage.getItem(KEY); if (saved === "deep" || saved === "classic") return saved; } catch { /* private window */ }
  return "deep";
};
let now: Picture | null = null;
const ears = new Set<() => void>();
export const picture = (): Picture => { if (!now) { now = read(); cast.on = now === "deep"; } return now; };
export function setPicture(next: Picture, keep = true): void {
  now = next;
  cast.on = next === "deep";
  if (keep) try { localStorage.setItem(KEY, next); } catch { /* private window */ }
  for (const ear of ears) ear();
}
export const usePicture = (): Picture => useSyncExternalStore((ear) => { ears.add(ear); return () => ears.delete(ear); }, picture, () => "classic");
export const deepAble = (): boolean => { picture(); return able === true; };

/** The scene, once it is loaded. */
export const scene: { world: World3 | null } = { world: null };

/** How fine the picture is, chosen by the player; "auto" lets the game go down until it runs smoothly. */
const qualityEars = new Set<() => void>();
export const useQuality = (): Quality => useSyncExternalStore((ear) => { qualityEars.add(ear); return () => qualityEars.delete(ear); }, qualityNow, () => "auto");
export function setQuality(next: Quality): void {
  try { localStorage.setItem(QUALITY_KEY, next); } catch { /* private window */ }
  scene.world?.setQuality(next);
  for (const ear of qualityEars) ear();
}
