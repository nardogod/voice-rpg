import { MAP_W, VIEW_H, VIEW_W, cameraAt, isRoom } from "../content/data";
import { sheetSpan } from "../content/atlas";

/**
 * How the world is looked at. The classic picture shows 18 by 12 tiles from straight above. The 2.5D one
 * looks down at an angle and from farther away: tiles are shorter than they are wide, by `k`.
 */
export const lens = { deep: false, w: VIEW_W, h: VIEW_H, k: 1, /** Width over height of the picture on the page. */ shape: VIEW_W / VIEW_H };
/** The widest picture shows this much more than the usual one: a very wide screen must not see farther than a friend's. */
const WIDEST = 4 / 3;
/** Sine of the angle the 2.5D camera looks down at. */
export const TILT = 0.755;
/** Standing things look short from above; they are made taller by this much. */
export const LEAN = 1 / Math.sqrt(1 - TILT * TILT);
/** Tiles across, from closest to farthest; the wheel of the mouse chooses. */
const NEAR = 12, FAR = 24, FAR_KEY = "voice-rpg-zoom";
/** A phone starts closer: on a small screen far away is too small to touch. */
function usualFar(): number { return typeof matchMedia === "function" && matchMedia("(pointer: coarse)").matches ? 15 : FAR; }
let far = (() => { try { const kept = Number(localStorage.getItem(FAR_KEY)); return kept >= NEAR && kept <= FAR ? kept : usualFar(); } catch { return usualFar(); } })();
export function zoom(by: number): void {
  far = Math.max(NEAR, Math.min(FAR, far + by));
  try { localStorage.setItem(FAR_KEY, String(far)); } catch { /* private window */ }
}

export function useLens(deep: boolean, y: number): void {
  const close = isRoom(Math.round(y));
  lens.deep = deep;
  const usual = deep && !close ? far : VIEW_W;
  if (!deep) { lens.w = VIEW_W; lens.h = VIEW_H; }
  else {
    // As high as always and as wide as the page lets it be. A room shows whole, with the dark around it.
    const high = (usual * VIEW_H) / VIEW_W;
    // Held upright the picture is narrow: it keeps enough tiles at the sides and shows more of them up and down.
    lens.w = close ? Math.max(lens.shape < 1 ? 12 : VIEW_W, high * lens.shape) : Math.max(usual * 0.7, Math.min(high * lens.shape, usual * WIDEST));
    lens.h = lens.w / lens.shape;
  }
  lens.k = deep ? TILT : 1;
}
/** Rows of tiles that fit in the picture. */
export const rowsSeen = (): number => lens.h / lens.k;

/** The corner of the picture around a spot, in tiles. */
export function cornerAt(x: number, y: number): { x: number; y: number } {
  if (!lens.deep) return cameraAt(x, y);
  const row = Math.round(y);
  const high = rowsSeen();
  if (isRoom(row)) { const room = cameraAt(x, y); return { x: lens.w < VIEW_W ? Math.max(room.x, Math.min(room.x + VIEW_W - lens.w, x + 0.5 - lens.w / 2)) : room.x - (lens.w - VIEW_W) / 2, y: room.y - (high - VIEW_H) / 2 }; }
  const [top, bottom] = sheetSpan(row);
  const clamp = (value: number, from: number, to: number) => Math.max(from, Math.min(to, value));
  return { x: clamp(x + 0.5 - lens.w / 2, 0, MAP_W - lens.w), y: clamp(y + 0.5 - high / 2, top, bottom - high) };
}
