import { MASK_FINE, type Mask, type Stroke } from "../figures/brush";
import { Carve, mat, shade, type Mat, type Stuff } from "./carve";

/** The strokes of an old drawing with the stuff of each, ready to travel to the worker. */
export interface Cut { strokes: (Stroke & { stuff?: Stuff })[]; cx: number; foot: number; wide: number; flip: boolean; /** The frame to fill, in units around the middle and the floor. */ box?: { half: number; up: number; down: number }; /** Leaves: the specks of light the old drawing had are left out. */ plain?: boolean }

const U = 2;
function tame({ c, k }: Mat): Mat {
  if (k === "ember" || k === "light") return { c, k };
  const grey = c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11;
  const [keep, dark] = k === "leaf" ? [0.62, 0.74] : k === "iron" ? [0.6, 0.72] : [0.6, 0.84];
  // Whatever is nearly black would be lost on dark ground.
  const lift = grey < 66 && k !== "leaf" ? (30 + grey * 0.55) / Math.max(grey, 8) : 1;
  return { k, c: c.map((v, i) => Math.min(255, (grey + (v - grey) * keep) * dark * (k === "leaf" ? [1.18, 1, 0.78] : [1.03, 1, 0.95])[i] * Math.min(lift, 2.2))) as unknown as Mat["c"] };
}
/** Flames are the one bright orange there is. */
const fire = (c: number): boolean => (c >> 16) > 214 && ((c >> 8) & 255) > 84 && ((c >> 8) & 255) < 205 && (c & 255) < 84;
const clipOf = (mask: Mask | undefined, cx: number, foot: number) => mask && ((ux: number, uy: number): boolean => {
  const [i, j] = [Math.floor((ux / U + cx - mask.x) * MASK_FINE), Math.floor((uy / U + foot - mask.y) * MASK_FINE)];
  return i >= 0 && j >= 0 && i < mask.w && j < mask.h && mask.bits[j * mask.w + i] === 1;
});

/** Dots in a row were a line: a fold, a seam, a scar. */
function threads(strokes: Cut["strokes"]): Cut["strokes"] {
  const out: Cut["strokes"] = [];
  for (let i = 0; i < strokes.length; i += 1) {
    const s = strokes[i];
    if (s.t !== "rect" || s.w !== 1 || s.h !== 1) { out.push(s); continue; }
    let [end, j] = [s, i + 1];
    for (; j < strokes.length; j += 1) { const n = strokes[j]; if (n.t !== "rect" || n.w !== 1 || n.h !== 1 || n.color !== s.color || Math.abs(n.x - end.x) > 1 || Math.abs(n.y - end.y) > 1 || (n.x === end.x && n.y === end.y)) break; end = n; }
    if (j - i < 4) { out.push(s); continue; }
    const c = s.color;
    out.push({ t: "limb", x0: s.x + 0.5, y0: s.y + 0.5, x1: end.x + 0.5, y1: end.y + 0.5, r0: 0.42, r1: 0.36, tones: [c, c, c, c, c], bias: -0.1, stuff: "cloth" });
    i = j - 1;
  }
  return out;
}

export function replay({ strokes, cx, foot, wide, flip, plain }: Cut): Carve {
  const f = new Carve(wide * U, foot * U, flip);
  const X = (x: number) => (x - cx) * U, Y = (y: number) => (y - foot) * U;
  for (const s of threads(strokes)) {
    if (s.t === "rect" || s.t === "eye") {
      const c = s.color;
      if (plain && s.w * s.h <= 2) continue;
      const [x, y, w, h] = [X(s.x), Y(s.y), s.w * U, s.h * U];
      if (s.t === "eye") { f.ball(x + w / 2, y + h / 2, w / 2 + 0.35, h / 2 + 0.35, shade(mat(c, "light"), 0.8), { shadow: 0 }).ball(x + w / 2, y + h / 2, w * 0.28, h * 0.28, shade(mat(c, "light"), 1.35), { shadow: 0 }); f.note(x + w / 2, y + h / 2, Math.max(w, h) / 2, c); continue; }
      const m = tame(mat(c, "bone"));
      const dark = ((c >> 16) + ((c >> 8) & 255) + (c & 255)) / 3 < 40;
      if (s.w <= 2 && s.h <= 2) f.ball(x + w / 2, y + h / 2, w * 0.52, h * 0.52, dark ? { ...m, k: "light" } : m, { shadow: 0 });
      else f.tile(x, y, w, h, dark ? { ...m, k: "light" } : m);
      continue;
    }
    const m = tame(mat(s.tones[2], fire(s.tones[2]) ? "ember" : s.stuff ?? "skin"));
    const put = { dim: Math.max(0.4, Math.min(1.5, 1 + s.bias * 0.85)), clip: clipOf(s.clip, cx, foot), shadow: m.k === "ember" ? 0 : m.k === "leaf" ? 0.7 : 1 };
    if (s.t === "ball") f.ball(X(s.x), Y(s.y), s.rx * U, s.ry * U, m, { ...put, turn: s.turn });
    else if (s.t === "limb") f.limb(X(s.x0), Y(s.y0), X(s.x1), Y(s.y1), s.r0 * U, s.r1 * U, m, put);
    else f.poly(s.points.map(([x, y]) => [X(x), Y(y)] as const), m, { ...put, round: 0.45, bevel: 1.5 });
  }
  return f;
}
