/**
 * The brush of the new look. A figure is put together from round parts; each part is lit from the
 * north-west and painted with the few tones of its ramp, one hard step after the other. No blending.
 */
export type Ramp = readonly [line: number, shade: number, mid: number, light: number, shine: number];
export const ramp = (text: string): Ramp => text.split(" ").map((c) => parseInt(c, 16)) as unknown as Ramp;

const LIGHT = [-0.5, -0.68, 0.54] as const;
export const EMPTY = -1;

export interface PartOptions { bias?: number; turn?: number; clip?: (x: number, y: number) => boolean; seam?: boolean; gloss?: boolean }

/**
 * What was painted, stroke by stroke, in the pixels of the figure. The grown-up look carves the same strokes
 * again, larger and in the stuff they are made of (art/cast/replay.ts).
 */
export interface Mask { x: number; y: number; w: number; h: number; bits: Uint8Array }
export type Stroke =
  | { t: "ball"; x: number; y: number; rx: number; ry: number; turn: number; tones: Ramp; bias: number; clip?: Mask }
  | { t: "limb"; x0: number; y0: number; x1: number; y1: number; r0: number; r1: number; tones: Ramp; bias: number; clip?: Mask }
  | { t: "flat"; points: (readonly [number, number])[]; tones: Ramp; bias: number; clip?: Mask }
  | { t: "rect"; x: number; y: number; w: number; h: number; color: number }
  | { t: "eye"; x: number; y: number; w: number; h: number; color: number };
let tape: Stroke[] | null = null;
export function record<T>(draw: () => T): { made: T; strokes: Stroke[] } {
  const strokes: Stroke[] = [];
  tape = strokes;
  try { return { made: draw(), strokes }; } finally { tape = null; }
}
/** Places inside a pixel at which a clip is asked. */
export const MASK_FINE = 3;

export class Figure {
  readonly c: Int32Array;
  readonly w: number;
  readonly h: number;
  constructor(w: number, h: number) { this.w = w; this.h = h; this.c = new Int32Array(w * h).fill(EMPTY); }

  /** The squeeze in force: everything drawn is pulled towards (cx, cy), then moved down by dy. */
  private pull = { kx: 1, ky: 1, cx: 0, cy: 0, dy: 0 };
  squeeze(kx: number, ky: number, cx: number, cy: number, dy = 0): this { this.pull = { kx, ky, cx, cy, dy }; return this; }
  /** Another scale around one point, which stays where the squeeze in force puts it: for a thing held in a hand. */
  hold(x: number, y: number, k: number): this { const [a, b] = [this.px(x), this.py(y)]; return this.squeeze(k, k, (a - x * k) / (1 - k), (b - y * k) / (1 - k)); }
  private px(x: number): number { return this.pull.cx + (x - this.pull.cx) * this.pull.kx; }
  private py(y: number): number { return this.pull.cy + (y - this.pull.cy) * this.pull.ky + this.pull.dy; }
  /** What is painted at a place given in the coordinates of the drawing. */
  see(x: number, y: number): number { return this.at(Math.round(this.px(x)), Math.round(this.py(y))); }

  at(x: number, y: number): number { return x < 0 || y < 0 || x >= this.w || y >= this.h ? EMPTY : this.c[y * this.w + x]; }
  private set(x: number, y: number, color: number): void { if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.c[y * this.w + x] = color; }
  dot(x: number, y: number, color: number): void {
    tape?.push({ t: "rect", x: Math.round(this.px(x)), y: Math.round(this.py(y)), w: 1, h: 1, color });
    this.set(Math.round(this.px(x)), Math.round(this.py(y)), color);
  }
  row(x: number, y: number, count: number, color: number): void { this.rect(x, y, count, 1, color); }
  private mask(clip: PartOptions["clip"], x0: number, y0: number, x1: number, y1: number): Mask | undefined {
    if (!clip) return undefined;
    const { kx, ky, cx, cy, dy } = this.pull;
    const [x, y] = [Math.floor(x0), Math.floor(y0)];
    const [w, h] = [(Math.ceil(x1) - x + 1) * MASK_FINE, (Math.ceil(y1) - y + 1) * MASK_FINE];
    const bits = new Uint8Array(w * h);
    for (let j = 0; j < h; j += 1) for (let i = 0; i < w; i += 1) bits[j * w + i] = clip(cx + (x + (i + 0.5) / MASK_FINE - cx) / kx - 0.5, cy + (y + (j + 0.5) / MASK_FINE - dy - cy) / ky - 0.5) ? 1 : 0;
    return { x, y, w, h, bits };
  }
  rect(x: number, y: number, w: number, h: number, color: number): void {
    const [x0, y0] = [Math.round(this.px(Math.round(x))), Math.round(this.py(Math.round(y)))];
    const [x1, y1] = [Math.max(x0 + 1, Math.round(this.px(Math.round(x) + Math.ceil(w)))), Math.max(y0 + 1, Math.round(this.py(Math.round(y) + Math.ceil(h))))];
    tape?.push({ t: "rect", x: x0, y: y0, w: x1 - x0, h: y1 - y0, color });
    for (let j = y0; j < y1; j += 1) for (let i = x0; i < x1; i += 1) this.set(i, j, color);
  }
  /** Rows of keys, each key a colour; a dot is left alone. */
  stamp(x: number, y: number, rows: string[], colors: Record<string, number>): void {
    rows.forEach((row, j) => [...row].forEach((key, i) => { if (key !== ".") this.dot(x + i, y + j, colors[key]); }));
  }

  /** Paints wherever `normal` answers, then draws the seam on the side away from the light. */
  private part(x0: number, y0: number, x1: number, y1: number, tones: Ramp, o: PartOptions, normal: (x: number, y: number) => readonly [number, number, number] | null): void {
    const { kx, ky, cx, cy, dy } = this.pull;
    const [ax, ay] = [Math.max(0, Math.floor(x0)), Math.max(0, Math.floor(y0))];
    const [bx, by] = [Math.min(this.w - 1, Math.ceil(x1)), Math.min(this.h - 1, Math.ceil(y1))];
    const w = bx - ax + 1;
    const h = by - ay + 1;
    if (w <= 0 || h <= 0) return;
    const mine = new Uint8Array(w * h);
    const under = this.c.slice();
    for (let y = ay; y <= by; y += 1) for (let x = ax; x <= bx; x += 1) {
      if (o.clip && !o.clip(cx + (x + 0.5 - cx) / kx - 0.5, cy + (y + 0.5 - dy - cy) / ky - 0.5)) continue;
      const n = normal(x + 0.5, y + 0.5);
      if (!n) continue;
      const lit = n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2] + (o.bias ?? 0);
      this.c[y * this.w + x] = tones[lit < 0.12 ? 1 : lit < 0.72 ? 2 : lit < 0.95 || o.gloss === false ? 3 : 4];
      mine[(y - ay) * w + x - ax] = 1;
    }
    if (o.seam === false) return;
    const own = (x: number, y: number) => x >= ax && y >= ay && x <= bx && y <= by && mine[(y - ay) * w + x - ax] === 1;
    for (let y = ay; y <= by; y += 1) for (let x = ax; x <= bx; x += 1) {
      if (!own(x, y)) continue;
      for (const [dx, dy] of [[1, 0], [0, 1]]) {
        const [nx, ny] = [x + dx, y + dy];
        if (!own(nx, ny) && nx < this.w && ny < this.h && under[ny * this.w + nx] !== EMPTY) this.c[y * this.w + x] = tones[0];
      }
    }
  }

  ball(cx: number, cy: number, rx: number, ry: number, tones: Ramp, o: PartOptions = {}): this {
    [cx, cy, rx, ry] = [this.px(cx), this.py(cy), rx * this.pull.kx, ry * this.pull.ky];
    const [cos, sin] = [Math.cos(o.turn ?? 0), Math.sin(o.turn ?? 0)];
    const reach = Math.max(rx, ry) + 1;
    tape?.push({ t: "ball", x: cx, y: cy, rx, ry, turn: o.turn ?? 0, tones, bias: o.bias ?? 0, clip: this.mask(o.clip, cx - reach, cy - reach, cx + reach, cy + reach) });
    this.part(cx - reach, cy - reach, cx + reach, cy + reach, tones, o, (x, y) => {
      const [dx, dy] = [x - cx, y - cy];
      const u = (dx * cos + dy * sin) / rx;
      const v = (-dx * sin + dy * cos) / ry;
      const far = u * u + v * v;
      return far > 1 ? null : [u * cos - v * sin, u * sin + v * cos, Math.sqrt(1 - far)];
    });
    return this;
  }

  /** A limb: thick at one end, thin at the other. */
  limb(x0: number, y0: number, x1: number, y1: number, r0: number, r1: number, tones: Ramp, o: PartOptions = {}): this {
    const thin = Math.sqrt(this.pull.kx * this.pull.ky);
    [x0, y0, x1, y1, r0, r1] = [this.px(x0), this.py(y0), this.px(x1), this.py(y1), Math.max(Math.min(r0, 0.7), r0 * thin), r1 * thin];
    const reach = Math.max(r0, r1) + 1;
    const [dx, dy] = [x1 - x0, y1 - y0];
    const long = dx * dx + dy * dy || 1;
    tape?.push({ t: "limb", x0, y0, x1, y1, r0, r1, tones, bias: o.bias ?? 0, clip: this.mask(o.clip, Math.min(x0, x1) - reach, Math.min(y0, y1) - reach, Math.max(x0, x1) + reach, Math.max(y0, y1) + reach) });
    this.part(Math.min(x0, x1) - reach, Math.min(y0, y1) - reach, Math.max(x0, x1) + reach, Math.max(y0, y1) + reach, tones, o, (x, y) => {
      const t = Math.max(0, Math.min(1, ((x - x0) * dx + (y - y0) * dy) / long));
      const r = r0 + (r1 - r0) * t;
      const u = (x - x0 - dx * t) / r;
      const v = (y - y0 - dy * t) / r;
      const far = u * u + v * v;
      return far > 1 ? null : [u, v, Math.sqrt(1 - far)];
    });
    return this;
  }

  /** A flat piece. `lean` is the way it faces. */
  flat(points: readonly (readonly [number, number])[], tones: Ramp, o: PartOptions & { lean?: readonly [number, number] } = {}): this {
    points = points.map((p) => [this.px(p[0]), this.py(p[1])] as const);
    const xs = points.map((p) => p[0]);
    const ys = points.map((p) => p[1]);
    const [nx, ny] = o.lean ?? [0, 0];
    const normal = [nx, ny, Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny))] as const;
    tape?.push({ t: "flat", points: [...points], tones, bias: o.bias ?? 0, clip: this.mask(o.clip, Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)) });
    this.part(Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys), tones, o, (x, y) => {
      let inside = false;
      for (let i = 0, j = points.length - 1; i < points.length; j = i, i += 1) {
        const [ax, ay] = points[i];
        const [bx, by] = points[j];
        if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside;
      }
      return inside ? normal : null;
    });
    return this;
  }

  /** The dark line around everything. It takes a little of the colour it holds. */
  outline(ink = 0x1a1420): this {
    const before = this.c.slice();
    const at = (x: number, y: number) => (x < 0 || y < 0 || x >= this.w || y >= this.h ? EMPTY : before[y * this.w + x]);
    for (let y = 0; y < this.h; y += 1) for (let x = 0; x < this.w; x += 1) {
      if (at(x, y) !== EMPTY) continue;
      const near = [at(x + 1, y), at(x, y + 1), at(x - 1, y), at(x, y - 1)].find((c) => c !== EMPTY);
      if (near !== undefined) this.set(x, y, blend(ink, near, 0.13));
    }
    return this;
  }

  /** Eyes that shine in the dark, on top of being painted. */
  readonly eyes: { x: number; y: number; color: number }[] = [];
  eye(x: number, y: number, color: number, w = 1, h = 1): this {
    const kept = tape;
    tape = null;
    this.rect(x, y, w, h, color);
    tape = kept;
    tape?.push({ t: "eye", x: Math.round(this.px(x)), y: Math.round(this.py(y)), w, h, color });
    for (let j = 0; j < h; j += 1) for (let i = 0; i < w; i += 1) this.eyes.push({ x: Math.round(this.px(x + i)), y: Math.round(this.py(y + j)), color });
    return this;
  }

  /** Cuts the empty space away. The middle stays over `cx` and the last row is the one under `foot`. */
  fit(cx: number, foot: number): Figure {
    let [top, half] = [this.h, 1];
    this.c.forEach((c, i) => { if (c === EMPTY) return; top = Math.min(top, Math.floor(i / this.w)); half = Math.max(half, Math.abs((i % this.w) + 0.5 - cx) + 0.5); });
    const wide = Math.ceil(half);
    const out = new Figure(wide * 2, Math.max(2, foot + 2 - top));
    for (let y = 0; y < out.h; y += 1) for (let x = 0; x < out.w; x += 1) out.c[y * out.w + x] = this.at(cx - wide + x, top + y);
    for (const eye of this.eyes) out.eyes.push({ ...eye, x: eye.x - cx + wide, y: eye.y - top });
    return out;
  }

  mirror(): Figure {
    const out = new Figure(this.w, this.h);
    for (const eye of this.eyes) out.eyes.push({ ...eye, x: this.w - 1 - eye.x });
    for (let y = 0; y < this.h; y += 1) for (let x = 0; x < this.w; x += 1) out.c[y * this.w + this.w - 1 - x] = this.c[y * this.w + x];
    return out;
  }

  put(other: Figure, x: number, y: number): void {
    [x, y] = [Math.round(x), Math.round(y)];
    for (let j = 0; j < other.h; j += 1) for (let i = 0; i < other.w; i += 1) {
      const color = other.c[j * other.w + i];
      if (color !== EMPTY) this.set(x + i, y + j, color);
    }
  }
}

export function blend(a: number, b: number, t: number): number {
  const mix = (shift: number) => Math.round(((a >> shift) & 255) * (1 - t) + ((b >> shift) & 255) * t) << shift;
  return mix(16) | mix(8) | mix(0);
}

export function rand(x: number, y: number, seed = 0): number {
  let h = (x * 374761393 + y * 668265263 + seed * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

const DARK = 0x140c1e;
const CREAM = 0xfff2d0;
/** The five tones of any colour: shadows lean to violet and lights to cream. */
export function tint(color: number | string, mute = 0): Ramp {
  let mid = typeof color === "string" ? parseInt(color.slice(1), 16) : color;
  if (mute) { const grey = Math.round(((mid >> 16) & 255) * 0.3 + ((mid >> 8) & 255) * 0.59 + (mid & 255) * 0.11); mid = blend(mid, (grey << 16) | (grey << 8) | grey, mute); }
  return [blend(mid, DARK, 0.76), blend(mid, DARK, 0.42), mid, blend(mid, CREAM, 0.26), blend(mid, CREAM, 0.56)];
}
