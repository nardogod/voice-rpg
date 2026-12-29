import { Pix, hash, mix, shade } from "./pixelArt";
import { LINES, LINE_IDS, MADE_SHAPES, RAW_SHAPES } from "../content/tiers";
import type { ItemPalette, ItemShape, ItemVisual, MaterialId } from "../types";

/**
 * 32x32 item art in the spirit of classic 2D MMOs: every part is a rounded solid lit from the
 * upper left, painted in flat bands of a hue-shifted ramp, and closed with an outline in its own
 * darkened colour.
 */
export const ITEM_ICON_SIZE = 32;

/** Distance inside the shape; zero or less is outside. */
export type Shape = (x: number, y: number) => number;
type Finish = "matte" | "metal" | "gloss";

export const poly =
  (...points: [number, number][]): Shape =>
  (x, y) => {
    let inside = false;
    let nearest = Infinity;
    points.forEach(([x1, y1], i) => {
      const [x0, y0] = points[(i || points.length) - 1];
      if (y0 > y !== y1 > y && x < ((x1 - x0) * (y - y0)) / (y1 - y0) + x0) inside = !inside;
      const dx = x1 - x0;
      const dy = y1 - y0;
      const t = Math.max(0, Math.min(1, ((x - x0) * dx + (y - y0) * dy) / (dx * dx + dy * dy)));
      nearest = Math.min(nearest, Math.hypot(x - x0 - dx * t, y - y0 - dy * t));
    });
    return inside ? nearest : -nearest;
  };
export const line =
  (x0: number, y0: number, x1: number, y1: number, from: number, to = from): Shape =>
  (x, y) => {
    const dx = x1 - x0;
    const dy = y1 - y0;
    const t = Math.max(0, Math.min(1, ((x - x0) * dx + (y - y0) * dy) / (dx * dx + dy * dy)));
    return (from + (to - from) * t) / 2 - Math.hypot(x - x0 - dx * t, y - y0 - dy * t);
  };
export const oval =
  (cx: number, cy: number, rx: number, ry = rx): Shape =>
  (x, y) =>
    (1 - Math.hypot((x - cx) / rx, (y - cy) / ry)) * Math.min(rx, ry);
export const ring =
  (cx: number, cy: number, rx: number, ry: number, width: number): Shape =>
  (x, y) =>
    width / 2 - Math.abs(Math.hypot((x - cx) / rx, (y - cy) / ry) - 1) * Math.min(rx, ry);
export const both =
  (a: Shape, b: Shape): Shape =>
  (x, y) =>
    Math.min(a(x, y), b(x, y));
export const minus =
  (a: Shape, b: Shape): Shape =>
  (x, y) =>
    Math.min(a(x, y), -b(x, y));

const SHADOW = "#170d22";
const LIGHT = "#fff3cf";

const LEVELS = [-0.8, -0.6, -0.36, -0.15, 0.04, 0.24, 0.5, 0.84];
const ramps = new Map<string, string[]>();

function ramp(color: string): string[] {
  let tones = ramps.get(color);
  if (!tones) ramps.set(color, (tones = LEVELS.map((light) => shade(color, light))));
  return tones;
}

export class Painter {
  readonly pix = new Pix(ITEM_ICON_SIZE, ITEM_ICON_SIZE);
  private readonly scale: number;

  /** `scale` shrinks the drawing around the centre, to keep items in proportion to each other. */
  constructor(scale = 1) {
    this.scale = scale;
  }

  private at(pixel: number): number {
    return (pixel + 0.5 - 16) / this.scale + 16;
  }

  /** `round` is how far the edge curves in: small for plates, large for tubes and balls. */
  solid(shape: Shape, color: string, round = 3, finish: Finish = "matte"): this {
    const tones = ramp(color);
    for (let py = 0; py < ITEM_ICON_SIZE; py += 1) {
      for (let px = 0; px < ITEM_ICON_SIZE; px += 1) {
        const x = this.at(px);
        const y = this.at(py);
        const depth = shape(x, y);
        if (depth <= 0) continue;
        const gx = shape(x + 0.4, y) - shape(x - 0.4, y);
        const gy = shape(x, y + 0.4) - shape(x, y - 0.4);
        const slope = 1 - Math.min(1, depth / round);
        const length = Math.hypot(gx, gy) || 1;
        const light = Math.max(0, (gx * 0.52 + gy * 0.66) * (slope / length) + Math.sqrt(1 - slope * slope) * 0.54);
        let tone = 1.2 + light * 4.4;
        if (finish !== "matte") tone += Math.pow(light, finish === "gloss" ? 14 : 7) * 3.2 - (finish === "metal" ? 0.5 : 0);
        this.pix.set(px, py, tones[Math.max(0, Math.min(7, Math.round(tone)))]);
      }
    }
    return this;
  }

  dots(color: string, ...points: [number, number][]): this {
    for (const [x, y] of points) this.pix.set(Math.floor((x + 0.5 - 16) * this.scale + 16), Math.floor((y + 0.5 - 16) * this.scale + 16), color);
    return this;
  }

  /** Repaints only what is already there, for rings of mail, wood grain and stitches. */
  texture(shape: Shape, paint: (x: number, y: number, color: string) => string | null): this {
    for (let y = 0; y < ITEM_ICON_SIZE; y += 1) {
      for (let x = 0; x < ITEM_ICON_SIZE; x += 1) {
        const color = this.pix.get(x, y);
        if (!color || shape(this.at(x), this.at(y)) <= 0) continue;
        this.pix.set(x, y, paint(x, y, color) ?? color);
      }
    }
    return this;
  }

  finish(): Pix {
    const source = [...this.pix.data];
    const size = ITEM_ICON_SIZE;
    source.forEach((color, i) => {
      if (color) return;
      const x = i % size;
      const near = [i + size, i - size, x < size - 1 ? i + 1 : -1, x > 0 ? i - 1 : -1].map((k) => source[k]).find(Boolean);
      if (near) this.pix.data[i] = mix(shade(near, -0.75), "#0d0813", 0.45);
    });
    return this.pix;
  }
}

const grain = (x: number, y: number, color: string) => (hash(x + y, Math.floor((x - y) / 5), 41) > 0.72 ? mix(color, SHADOW, 0.25) : null);
const mail = (x: number, y: number, color: string) =>
  (x + (y >> 1)) % 2 === 0 ? mix(color, SHADOW, y % 2 ? 0.45 : 0.2) : mix(color, "#ffffff", 0.12);

const TORSO = poly([10, 5], [13, 7], [19, 7], [22, 5], [28, 9], [27, 16], [23, 15], [23, 27], [16, 29], [9, 27], [9, 15], [5, 16], [4, 9]);

type Draw = (p: Painter, c: ItemPalette, metal: Finish, visual: ItemVisual) => void;

const DRAW: Record<Exclude<ItemShape, "gold_coin" | "platinum_coin" | "crystal_coin"> | "backpack", Draw> = {
  // Weapons are slim and leave a margin around them, so the slot frames them like a miniature.
  sword(p, c, _metal, { build }) {
    const w = build === "heavy" ? 1.9 : 1.45;
    p.solid(poly([11 - w * 0.7, 21 - w * 0.7], [22.6 - w * 0.7, 9.4 - w * 0.7], [26, 6], [22.6 + w * 0.7, 9.4 + w * 0.7], [11 + w * 0.7, 21 + w * 0.7]), c.primary, 1.5, "metal")
      .texture(line(12, 20, 21.5, 10.5, 0.8), (_x, _y, color) => mix(color, SHADOW, 0.3))
      .solid(line(7.6, 24.4, 11, 21, 1.9), "#6b3f28", 1.2)
      .solid(line(8.6, 18.6, 13.4, 23.4, 1.9), c.secondary, 1.1, "metal")
      .solid(oval(7, 25, 1.5), c.accent, 1.5, "gloss");
    if (build === "heavy") p.solid(oval(8.4, 18.4, 1.3), c.accent, 1.3).solid(oval(13.6, 23.6, 1.3), c.accent, 1.3);
  },
  dagger(p, c, _metal, { build }) {
    const wide = build === "heavy" ? 1.25 : 1;
    p.solid(poly([14.4, 17.6], [12.8 - wide, 15.6], [19.4, 8], [25, 5.4], [23, 11.4], [16.2, 18.8 + wide]), c.primary, 1.9, "metal")
      .solid(line(14, 18, 21.6, 9.6, 1), mix(c.primary, SHADOW, 0.35), 0.6)
      .solid(line(10.4, 15.2, 16.8, 21.4, 2.2), c.accent, 1.1, "metal")
      .solid(line(13, 19, 8.8, 23.6, 2.4), c.secondary, 1.2)
      .solid(oval(8, 24.4, 1.8), c.accent, 1.8, "gloss");
  },
  axe(p, c, _metal, { build }) {
    const size = build === "light" ? 0.78 : 1;
    // Offsets from the head: `up` runs along the haft, `out` towards the cutting edge.
    const at = (up: number, out: number): [number, number] => [20 + (up * 0.64 - out * 0.77) * size, 11 + (-up * 0.77 - out * 0.64) * size];
    const blade = (side: 1 | -1) => poly(at(1.7, 0), at(4.6, 5.2 * side), at(2.4, 6.8 * side), at(-0.4, 7.2 * side), at(-3.4, 6.4 * side), at(-5, 4.4 * side), at(-1.7, 0));
    p.solid(line(8.5, 25, 22.2, 8.4, 2), c.secondary, 1.1).texture(line(8.5, 25, 22.2, 8.4, 2), grain);
    p.solid(line(8.5, 25, 10.2, 23, 2.4), mix(c.secondary, SHADOW, 0.35), 1.2);
    p.solid(blade(1), c.primary, 2.4, "metal");
    if (build === "heavy") p.solid(blade(-1), c.primary, 2.4, "metal");
    p.solid(line(...at(-1.8, 0), ...at(1.8, 0), 2.6), mix(c.primary, SHADOW, 0.3), 1.3, "metal");
  },
  club(p, c, _metal, { build }) {
    const wood = line(9, 24.5, 22, 10.5, 2, build === "light" ? 4.4 : 5.4);
    p.solid(wood, c.primary, 2.8).texture(wood, grain).solid(line(8.6, 25, 11.4, 22, 2.5), c.secondary, 1.2);
    if (build === "light") return;
    if (build === "heavy") {
      for (const [x, y] of [[20.5, 9], [23.5, 11.5], [19, 12.5], [22, 14], [17.5, 15]] as const) p.solid(oval(x, y, 1.1), c.accent, 1.1, "gloss");
    } else p.solid(line(15.8, 13.8, 18.8, 17, 1.6), c.secondary, 0.9);
  },
  mace(p, c) {
    p.solid(line(8, 25.5, 19, 13.5, 1.9), c.secondary, 1.1).solid(line(8, 25.5, 10.4, 22.9, 2.5), "#6b3f28", 1.2);
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2 + 0.2;
      p.solid(line(20.8, 11.4, 20.8 + Math.cos(a) * 5.6, 11.4 + Math.sin(a) * 5.6, 2.4, 0.9), c.accent, 1, "metal");
    }
    p.solid(oval(20.8, 11.4, 3.8), c.primary, 3.6, "metal");
  },
  wand(p, c) {
    p.solid(line(9, 24.5, 19.4, 13, 1.7, 2.1), c.secondary, 1.1)
      .solid(line(9, 24.5, 10.6, 22.7, 2.4), c.primary, 1.2)
      .solid(line(18.4, 14.2, 18, 9.4, 1.7, 0.8), c.primary, 0.9)
      .solid(line(18.4, 14.2, 23.2, 14, 1.7, 0.8), c.primary, 0.9)
      .solid(oval(21, 11, 2.9), mix(c.primary, c.accent, 0.4), 2.9, "gloss")
      .dots(c.accent, [25, 6], [24, 7], [25, 7], [26, 7], [25, 8], [17, 6], [26, 12]);
  },
  rod(p, c) {
    p.solid(line(8, 27, 18.4, 13.4, 1.9), c.secondary, 1.1)
      .texture(line(8, 27, 18.4, 13.4, 1.9), grain)
      .solid(line(13.2, 20.2, 14.4, 18.6, 2.7), c.primary, 1.3)
      .solid(minus(ring(20.4, 10.4, 4.4, 4.4, 2.1), poly([20.6, 10.6], [29, 9.6], [29, 19], [19.6, 19])), c.primary, 1.1, "gloss")
      .solid(oval(20.6, 10.6, 1.9), c.accent, 1.9, "gloss");
  },
  spear(p, c) {
    p.solid(line(6, 27.5, 21.4, 10.6, 1.8), c.secondary, 1)
      .texture(line(6, 27.5, 21.4, 10.6, 1.8), grain)
      .solid(poly([19.6, 11], [21.6, 7.6], [26.4, 5], [24.2, 10], [21, 12.4]), c.primary, 1.7, "metal")
      .solid(line(18.6, 11.8, 20.6, 13.6, 1.8), c.accent, 0.9);
  },
  bow(p, c, _metal, { build }) {
    if (build === "light") {
      // The short bow: a small arc, with an arrow already on the string.
      for (let i = 0; i <= 24; i += 1) p.pix.set(Math.round(10 + (i / 24) * 11), Math.round(11 + (i / 24) * 11), "#d9d2be");
      const arc = both(ring(10.5, 21.5, 10.8, 10.8, 2.7), poly([9, 7], [27, 7], [27, 23.5], [20, 23.5], [9, 12]));
      p.solid(arc, c.primary, 1.4)
        .texture(arc, grain)
        .solid(line(9, 23, 23, 9, 1.4), c.secondary, 0.8)
        .solid(poly([22, 7.6], [26.4, 5.6], [24.4, 10]), c.accent, 1.2, "metal")
        .solid(line(7.4, 21.6, 10.4, 24.6, 1.7), c.accent, 0.8);
      return;
    }
    for (let i = 0; i <= 30; i += 1) p.pix.set(Math.round(9 + (i / 30) * 14), Math.round(8 + (i / 30) * 14), "#d9d2be");
    const limb = both(ring(9.5, 21.5, 13.6, 13.6, build === "heavy" ? 2.7 : 2.2), poly([8, 5], [28, 5], [28, 23], [21, 23], [8, 10]));
    p.solid(limb, c.primary, 1.2)
      .texture(limb, grain)
      .solid(both(ring(9.5, 21.5, 13.6, 13.6, 3), poly([17, 7], [24, 14], [20, 17], [14, 11])), c.secondary, 1.5)
      .solid(line(8.6, 6.6, 10.2, 8.4, 1.9), c.accent, 1)
      .solid(line(22.6, 20.8, 24.4, 22.4, 1.9), c.accent, 1);
  },
  helmet(p, c, metal) {
    p.solid(poly([7, 16], [13, 16], [12, 27], [8, 25]), c.primary, 3, metal)
      .solid(poly([19, 16], [25, 16], [24, 25], [20, 27]), c.primary, 3, metal)
      .solid(both(oval(16, 15.5, 11, 12), poly([3, 2], [29, 2], [29, 18], [3, 18])), c.primary, 9, metal)
      .solid(poly([4, 15.5], [28, 15.5], [28, 19], [4, 19]), c.secondary, 1.8, metal)
      .solid(poly([14.5, 17], [17.5, 17], [17, 25], [15, 25]), c.secondary, 1.5, metal)
      .solid(line(16, 4, 16, 14, 2.6), c.accent, 1.3, metal)
      .dots(c.accent, [7, 17], [24, 17]);
  },
  hat(p, c) {
    p.solid(oval(16, 24, 14, 5), mix(c.primary, SHADOW, 0.12), 4)
      .solid(poly([8, 23], [12, 12], [17, 6], [24, 3], [27, 6], [22, 8], [21.5, 13], [24, 23], [16, 25.5]), c.primary, 5)
      .solid(both(ring(16, 13, 13, 9.5, 4), poly([6, 17], [26, 17], [26, 26], [6, 26])), c.secondary, 1.8)
      .solid(oval(16, 22.5, 2.2), c.accent, 2.2, "gloss")
      .dots(mix(c.primary, LIGHT, 0.6), [14, 13], [18, 10], [20, 17]);
  },
  armor(p, c, metal, visual) {
    p.solid(TORSO, c.primary, metal === "metal" ? 5 : 4, visual.finish === "chain" ? "matte" : metal);
    if (visual.finish === "chain") p.texture(TORSO, mail);
    p.solid(oval(16, 5.5, 4.6, 3.4), "#2a1a24", 9)
      .solid(both(ring(16, 5, 6, 4.6, 2), poly([8, 5], [24, 5], [24, 13], [8, 13])), c.secondary, 1.1, metal)
      .solid(poly([9, 23], [23, 23], [23, 26], [9, 26]), c.secondary, 1.6)
      .solid(poly([14, 22.5], [18, 22.5], [18, 26.5], [14, 26.5]), c.accent, 1.6, "gloss");
    if (visual.finish !== "chain") {
      p.texture(line(16, 11, 16, 22, 1), (_x, _y, color) => mix(color, SHADOW, 0.45));
      if (metal === "metal") p.solid(oval(7, 10, 4, 3.6), c.primary, 3.6, "metal").solid(oval(25, 10, 4, 3.6), c.primary, 3.6, "metal");
      else p.dots(c.accent, [12, 12], [19, 12], [12, 17], [19, 17]);
    }
  },
  robe(p, c) {
    p.solid(poly([10, 5], [22, 5], [29, 17], [25, 20], [21, 14], [11, 14], [7, 20], [3, 17]), mix(c.primary, SHADOW, 0.1), 3)
      .solid(poly([11, 5], [21, 5], [21, 15], [26, 30], [6, 30], [11, 15]), c.primary, 5)
      .texture(poly([8, 17], [24, 17], [27, 30], [5, 30]), (x, _y, color) => (x % 5 === 2 ? mix(color, SHADOW, 0.32) : null))
      .solid(poly([14.4, 6], [17.6, 6], [18, 30], [14, 30]), c.secondary, 1.5)
      .solid(line(11, 16.5, 21, 16.5, 3), c.secondary, 1.5)
      .solid(oval(16, 16.5, 2.3), c.accent, 2.3, "gloss")
      .solid(oval(16, 5.5, 3.6, 2.4), "#2a1a24", 9);
  },
  legs(p, c, metal) {
    p.solid(poly([7, 5], [16.4, 5], [15.6, 28], [8, 28]), c.primary, 4, metal)
      .solid(poly([15.6, 5], [25, 5], [24, 28], [16.6, 28]), c.primary, 4, metal)
      .solid(poly([7, 4], [25, 4], [25, 8], [7, 8]), c.secondary, 1.8)
      .solid(poly([14, 3.5], [18, 3.5], [18, 8.5], [14, 8.5]), c.accent, 1.6, "gloss");
    if (metal === "metal") p.solid(oval(12, 18, 3.6), c.primary, 3.6, "metal").solid(oval(20.4, 18, 3.6), c.primary, 3.6, "metal");
    p.solid(line(8.5, 26.5, 15, 26.5, 2.4), c.secondary, 1.2).solid(line(17.4, 26.5, 23.6, 26.5, 2.4), c.secondary, 1.2);
  },
  boots(p, c, metal) {
    for (const [dx, dy] of [[11, -3], [0, 3]] as const) {
      const at = (...points: [number, number][]) => poly(...points.map(([x, y]) => [x + dx, y + dy] as [number, number]));
      p.solid(at([5, 7], [13, 7], [12.6, 17], [18, 20], [19, 25], [4, 25]), c.primary, 4, metal)
        .solid(at([3.6, 23.4], [19.4, 23.4], [19, 26], [4, 26]), mix(c.secondary, SHADOW, 0.45), 1.3)
        .solid(at([4, 5.5], [14, 5.5], [14, 9], [4, 9]), c.secondary, 1.7)
        .solid(line(5.5 + dx, 16 + dy, 12.5 + dx, 16 + dy, 1.8), c.accent, 0.9);
    }
  },
  shield(p, c, metal) {
    const body = poly([5, 5], [16, 2.5], [27, 5], [27, 16], [23, 24], [16, 30], [9, 24], [5, 16]);
    p.solid(body, c.secondary, 2, "metal").solid((x, y) => body(x, y) - 2.6, c.primary, 7, metal);
    if (metal !== "metal") p.texture((x, y) => body(x, y) - 2.6, (x, _y, color) => (x % 5 === 0 ? mix(color, SHADOW, 0.35) : null));
    p.solid(line(16, 8, 16, 24, 3), c.accent, 1.6, "metal").solid(line(10, 13.5, 22, 13.5, 3), c.accent, 1.6, "metal").solid(oval(16, 13.5, 3), c.secondary, 3, "gloss");
  },
  thorn_shield(p, c) {
    for (const [x0, y0, x1, y1] of [[7, 8, 1, 3], [25, 8, 31, 3], [6, 16, 0, 16], [26, 16, 32, 16], [9, 23, 3, 29], [23, 23, 29, 29], [16, 27, 16, 32], [16, 5, 16, 0]] as const) {
      p.solid(line(x0, y0, x1, y1, 5, 0.8), c.accent, 1.8, "gloss");
    }
    const body = poly([7, 6], [16, 4], [25, 6], [25.5, 16], [22, 23.5], [16, 28], [10, 23.5], [6.5, 16]);
    p.solid(body, c.secondary, 2, "metal").solid((x, y) => body(x, y) - 2.4, c.primary, 6, "metal");
    for (const [x, y] of [[11.4, 11], [20.6, 11], [12.4, 19.6], [19.6, 19.6]] as const) p.solid(poly([x, y - 3.4], [x + 2.2, y + 1.4], [x - 2.2, y + 1.4]), c.accent, 1.4, "gloss");
    p.solid(oval(16, 15, 3.6), c.accent, 3.6, "gloss").solid(oval(16, 15, 1.6), c.secondary, 1.6);
  },
  torch(p, c) {
    p.solid(line(16, 15, 13, 30, 4, 3), c.secondary, 2)
      .solid(poly([11.4, 12.5], [21.4, 13.5], [20, 18], [12.4, 17.4]), "#6f7684", 2, "metal")
      .solid(poly([10.6, 13], [9.4, 7.6], [12.8, 9], [15.4, 1], [19.6, 6.6], [21.6, 5.4], [22.6, 13]), "#e8482f", 4)
      .solid(poly([12.4, 13], [12.6, 9.6], [16, 4.6], [19.8, 9], [20.6, 13]), c.primary, 3.4)
      .solid(poly([14, 13], [16.4, 8], [18.8, 13]), c.accent, 2, "gloss");
  },
  buckler(p, c) {
    p.solid(oval(16, 16, 13), c.secondary, 2.4, "metal")
      .solid(oval(16, 16, 10.6), c.primary, 8)
      .texture(oval(16, 16, 10.4), (x, _y, color) => (x % 5 === 0 ? mix(color, SHADOW, 0.35) : null))
      .solid(oval(16, 16, 4.2), c.accent, 4.2, "metal")
      .dots(mix(c.accent, "#ffffff", 0.4), [16, 4], [27, 16], [16, 27], [4, 16]);
  },
  potion(p, c) {
    p.solid(oval(16, 20.5, 9.2, 9), "#a9c3cf", 9, "gloss")
      .solid(both(oval(16, 20.5, 8, 7.8), poly([4, 17], [28, 17], [28, 31], [4, 31])), c.primary, 8, "gloss")
      .solid(both(oval(16, 17.5, 7.4, 1.8), oval(16, 20.5, 8, 7.8)), mix(c.primary, LIGHT, 0.35), 9)
      .solid(poly([13.2, 7], [18.8, 7], [18.8, 13.5], [13.2, 13.5]), "#a9c3cf", 2.6, "gloss")
      .solid(line(12.6, 8.4, 19.4, 8.4, 2.6), "#d6e6ec", 1.3)
      .solid(poly([13.6, 3], [18.4, 3], [18, 8], [14, 8]), "#a8713f", 2)
      .dots("#ffffff", [11, 18], [11, 19], [10, 20], [12, 17], [14, 10])
      .dots(mix(c.primary, LIGHT, 0.6), [18, 23], [20, 20], [15, 25]);
  },
  // A ring is the smallest thing in the bag, so it gets a third of the slot.
  log(p, c) {
    p.solid(line(8, 21, 23, 13, 9), c.primary, 3)
      .solid(line(9, 19, 21, 12.6, 1.2), c.secondary, 0.6)
      .solid(line(11, 23, 23, 16.6, 1.2), c.secondary, 0.6)
      .solid(oval(24, 13, 4.2), c.accent, 1.6)
      .solid(oval(24, 13, 1.8), c.secondary, 0.8);
  },
  key(p, c) {
    p.solid(line(16, 14, 16, 27, 2.8), c.primary, 1.4, "metal")
      .solid(poly([17, 21], [22, 21], [22, 23.4], [17, 23.4]), c.primary, 1, "metal")
      .solid(poly([17, 25], [21, 25], [21, 27.4], [17, 27.4]), c.secondary, 1, "metal")
      .solid(ring(16, 9, 6, 6, 3), c.primary, 1.6, "metal")
      .solid(oval(16, 9, 2), c.accent, 1.4, "gloss");
  },
  ring(p, c) {
    p.solid(ring(16, 18.4, 4.3, 4.1, 2.3), c.primary, 1.2, "metal")
      .solid(line(14.2, 14.2, 17.8, 14.2, 1.9), c.secondary, 1, "metal")
      .solid(poly([16, 9.6], [18.6, 12], [16, 15], [13.4, 12]), c.accent, 1.7, "gloss")
      .dots("#ffffff", [15, 11]);
  },
  hide(p, c) {
    const pelt = poly([7, 5], [12, 8], [20, 8], [25, 5], [27, 9], [23, 13], [24, 20], [28, 25], [25, 28], [19, 25], [16, 29], [13, 25], [7, 28], [4, 25], [8, 20], [9, 13], [5, 9]);
    p.solid(pelt, c.primary, 4).texture((x, y) => pelt(x, y) - 3.4, () => null).solid((x, y) => pelt(x, y) - 3, c.secondary, 5)
      .texture((x, y) => pelt(x, y) - 3, (x, y, color) => (hash(x, y, 42) > 0.84 ? mix(color, SHADOW, 0.3) : null));
  },
  cheese(p, c) {
    const wedge = poly([3, 18], [22, 7], [29, 16], [29, 27], [3, 27]);
    p.solid(wedge, c.primary, 3).solid(poly([3, 18], [22, 7], [29, 16]), c.accent, 1.4)
      .solid(oval(10, 23, 2.6, 2.2), c.secondary, 0.8).solid(oval(20, 21.5, 2, 1.8), c.secondary, 0.8).solid(oval(25, 25, 1.5, 1.4), c.secondary, 0.6);
  },
  gem(p, c) {
    const cut = poly([10, 5], [22, 5], [29, 13], [16, 29], [3, 13]);
    p.solid(cut, c.primary, 3, "gloss").solid(poly([10, 5], [16, 13], [3, 13]), c.accent, 1).solid(poly([22, 5], [29, 13], [16, 13]), c.secondary, 1)
      .solid(poly([11, 14.5], [21, 14.5], [16, 27]), c.accent, 1.4);
  },
  bar(p, c, metal) {
    // Two ingots with a third across the top.
    const ingot = (x: number, y: number) => {
      p.solid(poly([x, y + 5], [x + 3, y], [x + 11, y], [x + 14, y + 5], [x + 14, y + 11], [x, y + 11]), c.primary, 2, metal)
        .solid(poly([x + 3.4, y + 1], [x + 10.6, y + 1], [x + 12.6, y + 4.6], [x + 1.4, y + 4.6]), c.accent, 1, metal)
        .solid(poly([x + 4.5, y + 6.6], [x + 9.5, y + 6.6], [x + 9.5, y + 8.8], [x + 4.5, y + 8.8]), c.secondary, 0.8);
    };
    ingot(2, 16);
    ingot(16, 16);
    ingot(9, 6);
  },
  plank(p, c) {
    for (const [y, x] of [[21, 3], [14, 6], [7, 3]]) {
      const board = poly([x, y + 2], [x + 3, y], [x + 23, y], [x + 23, y + 5], [x + 20, y + 7], [x, y + 7]);
      p.solid(board, c.primary, 2).texture(board, grain).solid(poly([x, y + 2.4], [x + 3, y + 0.4], [x + 3, y + 5], [x, y + 6.8]), c.accent, 0.8).dots(c.secondary, [x + 7, y + 3], [x + 18, y + 3]);
    }
  },
  cloth(p, c) {
    // A folded bolt with a loose corner.
    p.solid(poly([4, 18], [27, 18], [29, 27], [4, 27]), c.primary, 3).solid(poly([5, 11], [28, 11], [27, 18.5], [4, 18.5]), c.primary, 3).solid(poly([4, 6], [26, 6], [28, 11.5], [5, 11.5]), c.primary, 3)
      .solid(poly([13, 5], [18, 5], [18, 27], [13, 27]), c.secondary, 1.4)
      .solid(poly([20, 18], [28, 18], [24, 30]), c.accent, 2);
  },
  leather(p, c) {
    // A rolled skin tied in the middle.
    const roll = poly([3, 11], [6, 8], [27, 8], [29, 12], [29, 21], [26, 25], [6, 25], [3, 21]);
    p.solid(roll, c.primary, 6).texture(roll, (_x, y, color) => (y % 6 === 0 ? mix(color, SHADOW, 0.3) : null))
      .solid(oval(6, 16.5, 4, 8.4), c.accent, 2).solid(oval(6, 16.5, 2.2, 5), c.secondary, 1.4).solid(oval(6, 16.5, 1, 2.4), c.accent, 0.6)
      .solid(poly([16, 7], [19, 7], [19, 26], [16, 26]), c.secondary, 1.2);
  },
  sickle(p, c, metal) {
    const moon: Shape = (x, y) => Math.min(oval(16, 13, 11, 10)(x, y), -oval(13, 15.5, 9.4, 8.8)(x, y));
    p.solid(line(9, 29, 13, 20, 2.6), c.secondary, 1.6).solid(moon, c.primary, 2, metal);
  },
  ore(p, c) {
    p.solid(poly([12, 6], [20, 4], [25, 10], [23, 17], [12, 17], [8, 12]), c.primary, 5)
      .solid(poly([4, 17], [11, 13], [17, 18], [16, 26], [7, 28], [3, 23]), c.primary, 5)
      .solid(poly([16, 17], [23, 14], [29, 19], [28, 26], [20, 29], [15, 24]), c.primary, 5)
      .solid(poly([13, 9], [16, 7], [18, 10], [15, 13]), c.secondary, 2, "gloss")
      .solid(poly([7, 19], [10, 17], [12, 21], [9, 23]), c.secondary, 2, "gloss")
      .solid(poly([21, 19], [25, 18], [26, 22], [22, 24]), c.secondary, 2, "gloss")
      .dots(c.accent, [15, 9], [9, 19], [23, 20]);
  },
  tusk(p, c) {
    const horn = minus(oval(20, 12, 16, 15), oval(25, 7, 15, 14.5));
    p.solid(both(horn, poly([2, 2], [30, 14], [30, 31], [2, 31])), c.primary, 4, "gloss")
      .solid(both(horn, poly([20, 20], [31, 18], [31, 31], [20, 31])), c.secondary, 3)
      .solid(line(20.2, 21, 21, 27, 2), c.accent, 1);
  },
  silk(p, c) {
    const spool = oval(16, 16, 8.5, 9);
    p.solid(oval(16, 6.5, 9, 3.4), c.secondary, 2.4).solid(oval(16, 26, 9, 3.4), c.secondary, 2.4).solid(spool, c.primary, 8)
      .texture(spool, (x, y, color) => ((x + y * 2) % 5 === 0 ? mix(color, SHADOW, 0.28) : (x + y * 2) % 5 === 1 ? mix(color, "#ffffff", 0.35) : null))
      .solid(oval(16, 6, 9, 3), c.secondary, 2.4)
      .dots(c.primary, [25, 19], [26, 20], [27, 21], [27, 22], [28, 23]);
  },
  crest(p, c) {
    p.solid(poly([5, 9], [10.5, 15], [16, 5], [21.5, 15], [27, 9], [25, 25], [7, 25]), c.primary, 3.4, "metal")
      .solid(poly([6.6, 21.5], [25.4, 21.5], [25, 26.5], [7, 26.5]), c.secondary, 2, "metal")
      .solid(oval(5, 8, 2), c.accent, 2, "gloss").solid(oval(16, 4.6, 2.3), c.accent, 2.3, "gloss").solid(oval(27, 8, 2), c.accent, 2, "gloss")
      .solid(oval(16, 18, 2.8), c.accent, 2.8, "gloss");
  },
  scroll(p, c) {
    p.solid(poly([7, 6], [24, 5], [25, 26], [8, 27]), c.primary, 3)
      .solid(line(6, 6, 25, 5, 4), c.secondary, 2).solid(line(8, 27, 26, 26, 4), c.secondary, 2);
    for (const y of [11, 15, 19]) p.solid(line(11, y, 21, y - 0.5, 1.4), c.accent, 0.7);
  },
  book(p, c) {
    p.solid(poly([6, 7], [24, 4], [27, 6], [27, 26], [9, 29], [6, 27]), c.primary, 3.4)
      .solid(poly([8.5, 26], [26, 23], [26, 25.6], [9, 28]), c.secondary, 1.2)
      .solid(line(9, 8, 9, 26, 1.6), c.accent, 0.8, "metal")
      .solid(oval(17.5, 14.5, 4.2), c.accent, 3, "gloss").solid(oval(17.5, 14.5, 1.8), c.primary, 1.4);
  },
  mushroom(p, c) {
    p.solid(poly([12.5, 15], [19.5, 15], [21, 28], [11, 28]), c.secondary, 3)
      .solid(both(oval(16, 15, 12.5, 11), poly([2, 2], [30, 2], [30, 17], [2, 17])), c.primary, 7, "gloss")
      .solid(oval(11, 11, 2.2), c.accent, 1.4).solid(oval(19, 8, 2.4), c.accent, 1.4).solid(oval(23, 13.5, 1.8), c.accent, 1.2);
  },
  flower(p, c) {
    p.solid(line(16, 16, 15, 30, 2.4), c.secondary, 1.4).solid(poly([15, 25], [23, 19], [25, 23], [16, 28]), c.secondary, 1.6);
    for (let i = 0; i < 6; i += 1) p.solid(oval(16 + Math.cos(i * 1.047) * 6.4, 11.5 + Math.sin(i * 1.047) * 6.4, 4.2), c.primary, 3);
    p.solid(oval(16, 11.5, 3.4), c.accent, 3, "gloss");
  },
  pickaxe(p, c) {
    p.solid(line(9, 28, 21, 9, 3.4), c.secondary, 1.8)
      .solid(minus(oval(17, 18, 15, 14), oval(14, 23, 15.5, 15)), c.primary, 3, "metal")
      .solid(line(18.6, 11.4, 22, 8, 5), c.accent, 1.8, "metal");
  },
  bone(p, c) {
    p.solid(line(9, 23, 23, 9, 4.4), c.primary, 2.6);
    for (const [x, y] of [[7, 21.4], [10.6, 25], [21.4, 7], [25, 10.6]] as const) p.solid(oval(x, y, 3.6), c.primary, 3, "gloss");
    p.solid(line(13, 20.6, 17, 16.6, 1.2), c.secondary, 0.7);
  },
  gear(p, c) {
    for (let i = 0; i < 8; i += 1) p.solid(line(16, 16, 16 + Math.cos(i * 0.7854) * 12.5, 16 + Math.sin(i * 0.7854) * 12.5, 5), c.primary, 2, "metal");
    p.solid(ring(16, 16, 9.6, 9.6, 6), c.primary, 3, "metal").solid(ring(16, 16, 5, 5, 1.8), c.accent, 1.2, "metal");
  },
  meat(p, c) {
    p.solid(line(20, 20, 28, 28, 3.6), c.accent, 2).solid(oval(27, 29, 2.6), c.accent, 2).solid(oval(29, 26.6, 2.6), c.accent, 2)
      .solid(oval(13.5, 13.5, 10.5, 9.6), c.primary, 7, "gloss").solid(oval(10.5, 10.5, 4.4, 3.6), c.secondary, 2.4);
  },
  eye(p, c) {
    p.solid(oval(16, 16, 12), c.primary, 9, "gloss").solid(oval(17, 16.5, 6), c.secondary, 3).solid(oval(17.4, 16.6, 2.8), c.accent, 1.8).dots("#ffffff", [14, 13], [15, 13], [14, 14]);
  },
  pouch(p, c) {
    p.solid(poly([10, 11], [22, 11], [28, 22], [24, 29], [8, 29], [4, 22]), c.primary, 7)
      .solid(poly([10, 4], [22, 4], [20, 11], [12, 11]), c.primary, 3).solid(line(10, 11, 22, 11, 2.8), c.secondary, 1.5)
      .solid(oval(16, 20.5, 4), c.accent, 2.4, "metal");
  },
  horn(p, c) {
    p.solid(minus(oval(18, 13, 15, 15), oval(20, 7.4, 13.4, 13.4)), c.primary, 4, "gloss")
      .solid(oval(4.8, 11, 3.2, 4), c.secondary, 2, "metal").solid(line(17, 24, 17.6, 28.4, 3), c.secondary, 1.6, "metal").solid(oval(30, 11, 2, 2.4), c.accent, 1.6, "metal");
  },
  tail(p, c) {
    p.solid(line(5, 26, 12, 24, 4.6, 4), c.primary, 2.2).solid(line(12, 24, 19, 17, 4, 3), c.primary, 2).solid(line(19, 17, 22, 9, 3, 2.2), c.primary, 1.6).solid(line(22, 9, 28, 5, 2.2, 1), c.primary, 1.2)
      .solid(oval(5.4, 26, 2.6), c.secondary, 1.6);
  },
  seal(p, c) {
    p.solid(poly([10, 18], [15, 20], [12, 31], [9, 28]), c.secondary, 1.6).solid(poly([22, 18], [17, 20], [20, 31], [23, 28]), c.secondary, 1.6)
      .solid(oval(16, 13, 11), c.primary, 5, "gloss").solid(ring(16, 13, 7, 7, 1.8), c.accent, 1).solid(poly([16, 7.6], [20, 16.4], [12, 16.4]), c.accent, 1.2);
  },
  heart(p, c) {
    p.solid(oval(11, 12, 7.4), c.primary, 6, "gloss").solid(oval(21, 12, 7.4), c.primary, 6, "gloss").solid(poly([4.6, 15], [27.4, 15], [16, 30]), c.primary, 6, "gloss")
      .solid(poly([14, 14], [18, 9], [19, 15], [16, 23]), c.accent, 2.6, "gloss").solid(line(16, 6, 17, 1, 3), c.secondary, 1.6);
  },
  amulet(p, c) {
    p.solid(ring(16, 11, 9, 8, 2.2), c.primary, 1.1).solid(oval(16, 22.5, 5.5), c.primary, 5);
  },
  backpack(p, c) {
    p.solid(ring(16, 6, 4, 4, 2.4), c.primary, 1.2)
      .solid(poly([8, 7], [24, 7], [27, 12], [27, 28], [5, 28], [5, 12]), c.primary, 5)
      .solid(poly([5, 10], [27, 10], [26, 17], [6, 17]), c.secondary, 3)
      .solid(poly([14, 15], [18, 15], [18, 20], [14, 20]), c.accent, 1.6);
  },
};

/** Where each coin of a pile lands, bottom of the heap first. */
const PILE: [number, number][] = [
  [16, 19], [11, 22], [21, 22], [16, 24], [7, 24], [25, 24], [12, 26], [20, 26], [13, 18], [19, 18],
  [16, 21], [10, 20], [22, 20], [16, 16], [13, 15], [19, 15], [16, 13],
];
const PILE_STEPS: [quantity: number, coins: number][] = [[1, 1], [2, 2], [3, 3], [4, 4], [5, 6], [10, 8], [25, 11], [50, 14], [100, 17]];

function coinsShown(quantity: number): number {
  return PILE_STEPS.filter(([from]) => quantity >= from).at(-1)?.[1] ?? 1;
}

function drawCoins(p: Painter, shape: ItemShape, c: ItemPalette, quantity: number): void {
  const spots = PILE.slice(0, coinsShown(quantity));
  for (const [x, y] of spots) {
    if (shape === "crystal_coin") {
      p.solid(poly([x, y - 4], [x + 3, y - 1], [x, y + 3.4], [x - 3, y - 1]), c.primary, 2.4, "gloss").dots("#ffffff", [x - 1, y - 2]);
    } else {
      p.solid(oval(x, y + 1.3, 3.7, 2.4), mix(c.primary, SHADOW, 0.5), 9)
        .solid(oval(x, y, 3.7, 2.4), c.primary, 1.8, "metal")
        .dots(mix(c.primary, SHADOW, 0.35), [x - 1, y], [x, y]);
    }
  }
}

/** Share of the slot each kind of item fills, so a potion never looks as big as a breastplate. */
const PROPORTION: Partial<Record<keyof typeof DRAW, number>> = {
  potion: 0.76,
  boots: 0.84,
  hat: 0.88,
  helmet: 0.82,
  legs: 0.86,
  armor: 0.94,
  robe: 0.94,
  shield: 0.86,
  buckler: 0.78,
  thorn_shield: 0.84,
  torch: 0.8,
  amulet: 0.7,
  hide: 0.84,
  ore: 0.76,
  tusk: 0.76,
  silk: 0.68,
  crest: 0.78,
};

const cache = new Map<string, Pix>();

/** `quantity` only changes how many coins lie in the pile. */
export function buildItemIcon(visual: ItemVisual, quantity = 1): Pix {
  const { shape, palette } = visual;
  const coin = shape === "gold_coin" || shape === "platinum_coin" || shape === "crystal_coin";
  const key = [shape, palette.primary, palette.secondary, palette.accent, visual.finish, visual.build, coin ? coinsShown(quantity) : 0].join("|");
  let icon = cache.get(key);
  if (!icon) {
    const painter = new Painter(coin ? 1 : PROPORTION[shape as keyof typeof DRAW]);
    if (coin) drawCoins(painter, shape, palette, quantity);
    else DRAW[shape](painter, palette, visual.finish === "metal" ? "metal" : "matte", visual);
    icon = painter.finish();
    cache.set(key, icon);
  }
  return icon;
}

const LADDER = Object.fromEntries(LINE_IDS.flatMap((line) => [
  ...LINES[line].raw.map(({ id, palette }) => [id, { shape: RAW_SHAPES[line], palette }]),
  ...LINES[line].made.map(({ id, palette }) => [id, { shape: MADE_SHAPES[line], palette, ...(line === "metal" ? { finish: "metal" } : {}) }]),
])) as Partial<Record<MaterialId, ItemVisual>>;
export const MATERIAL_VISUALS = {
  ...LADDER,
  tusk: { shape: "tusk", palette: { primary: "#efe3c4", secondary: "#a8875a", accent: "#7a4a2c" } },
  silk: { shape: "silk", palette: { primary: "#dcd8ee", secondary: "#8a5a38", accent: "#ffffff" } },
  crest: { shape: "crest", palette: { primary: "#e0a83a", secondary: "#a86a1c", accent: "#e0364a" } },
  fang: { shape: "tusk", palette: { primary: "#d8f0ff", secondary: "#6a8fd0", accent: "#3a4c9a" } },
  core: { shape: "heart", palette: { primary: "#ff7a3c", secondary: "#4a4e63", accent: "#ffe27a" } },
  ash: { shape: "pouch", palette: { primary: "#b7a7d8", secondary: "#4a3a63", accent: "#e8dcff" } },
  rune: { shape: "seal", palette: { primary: "#8a3a34", secondary: "#ffcf5a", accent: "#fff0a8" } },
  eye: { shape: "eye", palette: { primary: "#7ed957", secondary: "#3a2c5e", accent: "#e8364a" } },
  scale: { shape: "hide", palette: { primary: "#2f8f6a", secondary: "#8ff0b8", accent: "#ffe27a" } },
  claw: { shape: "tusk", palette: { primary: "#6a5a66", secondary: "#2f2630", accent: "#c9976a" } },
  venom: { shape: "potion", palette: { primary: "#8fd23c", secondary: "#2f5a2c", accent: "#e4ff9a" } },
  horn: { shape: "horn", palette: { primary: "#d8b98a", secondary: "#7a4a2c", accent: "#fff0cf" } },
  gem: { shape: "ore", palette: { primary: "#3a8fb0", secondary: "#a8f0ff", accent: "#ffffff" } },
  bone: { shape: "bone", palette: { primary: "#e8e0cf", secondary: "#8a7a9a", accent: "#b06ad8" } },
  dust: { shape: "pouch", palette: { primary: "#4a8fd8", secondary: "#ff8a3c", accent: "#fff0a8" } },
} as Record<MaterialId, ItemVisual>;

/** Faded shape for an empty equipment slot. */
export function buildSlotIcon(shape: keyof typeof DRAW): Pix {
  const key = `slot|${shape}`;
  let icon = cache.get(key);
  if (!icon) {
    const painter = new Painter(PROPORTION[shape]);
    DRAW[shape](painter, { primary: "#5a4f69", secondary: "#4d4459", accent: "#5a4f69" }, "matte", {
      shape: "ring",
      palette: { primary: "", secondary: "", accent: "" },
    });
    icon = new Pix(ITEM_ICON_SIZE, ITEM_ICON_SIZE);
    const source = painter.pix;
    source.data.forEach((color, i) => {
      if (color) icon!.set(i % ITEM_ICON_SIZE, Math.floor(i / ITEM_ICON_SIZE), mix(color, "#1c1626", 0.2));
    });
    cache.set(key, icon);
  }
  return icon;
}
