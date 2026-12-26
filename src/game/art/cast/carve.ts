/**
 * The chisel of the grown-up characters. Shapes are given in units (48 to a tile, feet at 0, up is negative),
 * carved three times larger than that and made smaller at the end, so edges come out clean. Every shape knows
 * what it is made of: cloth folds, iron shines and rusts, fur has strands. Each one throws a small shadow on
 * what lies under it, which is what makes the layers of clothing read.
 */
export type Stuff = "cloth" | "iron" | "leather" | "skin" | "hair" | "wood" | "bone" | "light" | "ember" | "leaf" | "stone";
export interface Mat { c: readonly [number, number, number]; k: Stuff }
export interface Put { turn?: number; dim?: number; bevel?: number; round?: number; lean?: readonly [number, number]; shadow?: number; clip?: (x: number, y: number) => boolean; grain?: number }
type P = readonly [number, number];

const CAST = [[2, 3, 0.6], [4, 6, 0.8], [-1, 1, 0.62], [1, -1, 0.62]] as const;
const FINE = 3;
/** Where the shoulders are, in units. */
const NECK = 50;
/** Pixels to a unit in the finished picture: 72 to a tile. */
export const OUT = 1.5;
const L = (() => { const v = [-0.52, -0.66, 0.54]; const n = Math.hypot(...v); return v.map((a) => a / n); })();

export const mat = (hex: string | number, k: Stuff): Mat => { const n = typeof hex === "number" ? hex : parseInt(hex.slice(1), 16); return { c: [(n >> 16) & 255, (n >> 8) & 255, n & 255], k }; };
/** The same colour after years on the road. */
export function aged(hex: number, k: Stuff, keep = 0.66, dark = 0.8): Mat {
  const { c } = mat(hex, k);
  const grey = c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11;
  return { k, c: c.map((v, i) => (grey + (v - grey) * keep) * dark * [1.03, 1, 0.95][i]) as unknown as Mat["c"] };
}
export const shade = ({ c, k }: Mat, by: number): Mat => ({ k, c: c.map((v) => Math.min(255, v * by)) as unknown as Mat["c"] });

const hash = (x: number, y: number) => { let h = (x * 374761393 + y * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
function noise(x: number, y: number): number {
  const i = Math.floor(x), j = Math.floor(y);
  let u = x - i, v = y - j;
  u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
  return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v;
}

export class Carve {
  readonly w: number;
  readonly h: number;
  private readonly rgb: Float32Array;
  private readonly full: Uint8Array;
  private readonly cx: number;
  private readonly foot: number;
  private readonly flip: number;
  private readonly squat: number;
  /** Where the eyes ended up, in units. */
  readonly eyes: { x: number; y: number; r: number; c: Mat["c"] }[] = [];

  /** `wide` units to each side of the middle, `tall` units up; two rows under the feet. */
  /** `squat` presses everything below the shoulders towards the ground, and leaves the head as it is. */
  constructor(wide: number, tall: number, flip = false, squat = 1) {
    this.squat = squat;
    this.w = wide * 2 * FINE; this.h = (tall + 6) * FINE;
    this.cx = wide * FINE; this.foot = tall * FINE;
    this.flip = flip ? -1 : 1;
    this.rgb = new Float32Array(this.w * this.h * 3);
    this.full = new Uint8Array(this.w * this.h);
  }

  /** From the drawing to the picture, and back. */
  private low(y: number): number { return y > -NECK ? y * this.squat : y + NECK * (1 - this.squat); }
  private high(y: number): number { return y > -NECK * this.squat ? y / this.squat : y - NECK * (1 - this.squat); }

  /** `at` answers the way the surface faces, or null outside; `along` is the direction strands and grain run in. */
  private cut(box: [number, number, number, number], from: P, along: P, m: Mat, o: Put, at: (x: number, y: number) => readonly [number, number, number] | null): void {
    const F = this.flip;
    const [bx0, bx1] = F > 0 ? [box[0], box[2]] : [-box[2], -box[0]];
    const x0 = Math.max(0, Math.floor(bx0 * FINE + this.cx) - 1), x1 = Math.min(this.w - 1, Math.ceil(bx1 * FINE + this.cx) + 1);
    const y0 = Math.max(0, Math.floor(this.low(box[1]) * FINE + this.foot) - 1), y1 = Math.min(this.h - 1, Math.ceil(this.low(box[3]) * FINE + this.foot) + 1);
    if (x1 < x0 || y1 < y0) return;
    const w = x1 - x0 + 1;
    const mine = new Uint8Array(w * (y1 - y0 + 1));
    const paint = new Float32Array(mine.length * 3);
    for (let y = y0; y <= y1; y += 1) for (let x = x0; x <= x1; x += 1) {
      const ux = ((x + 0.5 - this.cx) / FINE) * F, uy = this.high((y + 0.5 - this.foot) / FINE);
      if (o.clip && !o.clip(ux, uy)) continue;
      const n = at(ux, uy);
      if (!n) continue;
      mine[(y - y0) * w + x - x0] = 1;
      const [px, py] = [ux - from[0], uy - from[1]];
      const long = px * along[0] + py * along[1], wide = -px * along[1] + py * along[0];
      this.lit(m, n[0] * F, n[1], n[2], long, wide, o, paint, ((y - y0) * w + x - x0) * 3);
    }
    // Shadow first, on whatever was there before.
    const deep = o.shadow ?? 1;
    const hit: number[] = [];
    if (deep > 0) for (let j = 0; j <= y1 - y0; j += 1) for (let i = 0; i < w; i += 1) {
      const here = j * w + i;
      // Only the rim of a shape can reach outside it.
      if (!mine[here] || (i > 5 && i < w - 6 && j > 0 && j < y1 - y0 - 6 && mine[here + 2 + 3 * w] && mine[here + 4 + 6 * w] && mine[here - 1 + w] && mine[here + 1 - w])) continue;
      for (const [dx, dy, much] of CAST) {
        const x = x0 + i + dx, y = y0 + j + dy;
        if (x < 0 || y < 0 || x >= this.w || y >= this.h) continue;
        const inside = x >= x0 && x <= x1 && y >= y0 && y <= y1 && mine[(y - y0) * w + x - x0];
        const to = y * this.w + x;
        if (inside || this.full[to] === 0 || this.full[to] === 2) continue;
        const by = 1 - (1 - much) * deep;
        this.rgb[to * 3] *= by; this.rgb[to * 3 + 1] *= by; this.rgb[to * 3 + 2] *= by;
        this.full[to] = 2;
        hit.push(to);
      }
    }
    for (const to of hit) this.full[to] = 1;
    for (let j = 0; j <= y1 - y0; j += 1) for (let i = 0; i < w; i += 1) {
      const from = j * w + i;
      if (!mine[from]) continue;
      const to = (y0 + j) * this.w + x0 + i;
      this.full[to] = 1;
      this.rgb[to * 3] = paint[from * 3]; this.rgb[to * 3 + 1] = paint[from * 3 + 1]; this.rgb[to * 3 + 2] = paint[from * 3 + 2];
    }
  }

  private lit(m: Mat, nx: number, ny: number, nz: number, long: number, wide: number, o: Put, out: Float32Array, to: number): void {
    if (m.k === "light") { out[to] = m.c[0]; out[to + 1] = m.c[1]; out[to + 2] = m.c[2]; return; }
    const g = o.grain ?? 1;
    let tone = 1, gain = 0.86, base = 0.36, spec = 0;
    if (m.k === "cloth") { const fold = Math.sin(wide * 1.25 + noise(long * 0.12, wide * 0.3) * 5); nx += fold * 0.24 * g; tone = 0.9 + 0.2 * noise(long * 1.7, wide * 1.7); tone *= 1 - 0.2 * Math.max(0, noise(long * 0.4 + 9, wide * 0.4) - 0.55) * 2; }
    else if (m.k === "iron") { tone = 0.84 + 0.3 * noise(long * 0.9, wide * 0.9); if (noise(long * 2.6 + 30, wide * 0.7) > 0.8) tone *= 1.18; spec = 0.34; gain = 0.92; base = 0.17; }
    else if (m.k === "leather") { tone = 0.8 + 0.38 * noise(long * 1.5 + 4, wide * 1.5); spec = 0.1; }
    else if (m.k === "hair") { const s = noise(wide * 2.7 + 50, long * 0.32); tone = 0.62 + 0.72 * s * g + 0.12 * noise(wide * 6, long * 0.7); gain = 0.9; }
    else if (m.k === "ember") { tone = 0.86 + 0.3 * noise(long * 0.8, wide * 0.8); base = 0.86; gain = 0.42; }
    else if (m.k === "leaf") { const s = noise(long * 1.5, wide * 1.5 + 8); tone = (s > 0.6 ? 1.3 : s < 0.34 ? 0.62 : 0.92) + 0.16 * (noise(long * 4, wide * 4) - 0.5); }
    else if (m.k === "stone") { const s = Math.abs(noise(long * 0.35 + 20, wide * 0.35) - 0.5); tone = (0.78 + 0.4 * noise(long * 1.2, wide * 1.2)) * (s < 0.025 ? 0.55 : 1); }
    else if (m.k === "wood") { tone = 0.7 + 0.55 * noise(wide * 2.4, long * 0.25 + 3); }
    else if (m.k === "bone") { tone = 0.86 + 0.24 * noise(long, wide); spec = 0.12; }
    else { tone = 0.95 + 0.12 * noise(long * 0.8, wide * 0.8); base = 0.46; gain = 0.82; }
    const len = Math.hypot(nx, ny, nz);
    const day = Math.max(0, (nx * L[0] + ny * L[1] + nz * L[2]) / len);
    // A colder light from behind, on the side of the dark.
    const back = Math.max(0, (nx * 0.75 + ny * 0.1 - 0.42) / len) * 0.36;
    const ink = m.k === "ember" ? 1 : nz < 0.42 ? 0.72 + nz * 0.67 : 1;
    const v = (base + day * gain) * tone * ink * (o.dim ?? 1);
    const shine = spec * Math.max(0, day * 1.12 - 0.42) ** 3 * 520 * tone;
    let r = m.c[0] * v * (0.94 + day * 0.12), g2 = m.c[1] * v, b = m.c[2] * v * (1.1 - day * 0.16);
    // Rust where the rain sits
    if (m.k === "iron") { const rust = Math.max(0, noise(long * 0.7 + 70, wide * 0.7) - 0.62) * 1.7 * (1 - day * 0.5); r += (96 * v - r * 0.35) * rust; g2 *= 1 - rust * 0.45; b *= 1 - rust * 0.7; }
    r += shine + back * 60; g2 += shine * 0.97 + back * 68; b += shine * 0.92 + back * 84;
    out[to] = Math.max(0, r); out[to + 1] = Math.max(0, g2); out[to + 2] = Math.max(0, b);
  }

  ball(x: number, y: number, rx: number, ry: number, m: Mat, o: Put = {}): this {
    const [c, s] = [Math.cos(o.turn ?? 0), Math.sin(o.turn ?? 0)];
    const reach = Math.max(rx, ry);
    this.cut([x - reach, y - reach, x + reach, y + reach], [x, y], [s, c], m, o, (px, py) => {
      const [dx, dy] = [px - x, py - y];
      const u = (dx * c + dy * s) / rx, v = (-dx * s + dy * c) / ry;
      const far = u * u + v * v;
      return far > 1 ? null : [u * c - v * s, u * s + v * c, Math.sqrt(1 - far)];
    });
    return this;
  }
  limb(x0: number, y0: number, x1: number, y1: number, r0: number, r1: number, m: Mat, o: Put = {}): this {
    const [dx, dy] = [x1 - x0, y1 - y0];
    const long = dx * dx + dy * dy || 1;
    const reach = Math.max(r0, r1);
    const len = Math.sqrt(long);
    this.cut([Math.min(x0, x1) - reach, Math.min(y0, y1) - reach, Math.max(x0, x1) + reach, Math.max(y0, y1) + reach], [x0, y0], [dx / len, dy / len], m, o, (px, py) => {
      const t = Math.max(0, Math.min(1, ((px - x0) * dx + (py - y0) * dy) / long));
      const r = r0 + (r1 - r0) * t;
      const u = (px - x0 - dx * t) / r, v = (py - y0 - dy * t) / r;
      const far = u * u + v * v;
      return far > 1 ? null : [u, v, Math.sqrt(1 - far)];
    });
    return this;
  }
  /** A plate or a cut of cloth. `bevel` rounds its rim, `round` bends it around the body. */
  /** Marks with corners of their own: slits, teeth, buttons. */
  tile(x: number, y: number, w: number, h: number, m: Mat): this { return this.poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], m, { bevel: 0.7, shadow: 0 }); }
  poly(points: readonly P[], m: Mat, o: Put = {}): this {
    const xs = points.map((p) => p[0]), ys = points.map((p) => p[1]);
    const [ax, ay, bx, by] = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
    const rim = o.bevel ?? 1.4;
    const [mx, half] = [(ax + bx) / 2, (bx - ax) / 2 || 1];
    this.cut([ax, ay, bx, by], [mx, ay], [0, 1], m, o, (x, y) => {
      let inside = false;
      let [near, ex, ey] = [1e9, 0, 0];
      for (let i = 0, j = points.length - 1; i < points.length; j = i, i += 1) {
        const [px, py] = points[i], [qx, qy] = points[j];
        if (py > y !== qy > y && x < ((qx - px) * (y - py)) / (qy - py) + px) inside = !inside;
        const [dx, dy] = [qx - px, qy - py];
        const t = Math.max(0, Math.min(1, ((x - px) * dx + (y - py) * dy) / (dx * dx + dy * dy || 1)));
        const [vx, vy] = [x - px - dx * t, y - py - dy * t];
        const d = Math.hypot(vx, vy);
        if (d < near) { near = d; ex = -vx / (d || 1); ey = -vy / (d || 1); }
      }
      if (!inside) return null;
      const bend = Math.max(0, 1 - near / rim);
      const nx = ex * bend * 0.85 + ((x - mx) / half) * (o.round ?? 0) + (o.lean?.[0] ?? 0), ny = ey * bend * 0.85 + (o.lean?.[1] ?? 0);
      return [nx, ny, Math.sqrt(Math.max(0.08, 1 - Math.min(0.92, nx * nx + ny * ny)))];
    });
    return this;
  }
  /** A stroke that darkens or lightens what is there: seams, scars, folds, stitches. */
  line(x0: number, y0: number, x1: number, y1: number, r: number, by: number): this {
    const [dx, dy] = [x1 - x0, y1 - y0];
    const long = dx * dx + dy * dy || 1;
    for (let y = Math.floor(this.low(Math.min(y0, y1) - r) * FINE + this.foot); y <= this.low(Math.max(y0, y1) + r) * FINE + this.foot; y += 1) for (let i = Math.floor((Math.min(x0, x1) - r) * FINE); i <= (Math.max(x0, x1) + r) * FINE + 1; i += 1) {
      const x = Math.round(this.cx + i * this.flip);
      if (x < 0 || y < 0 || x >= this.w || y >= this.h || !this.full[y * this.w + x]) continue;
      const [ux, uy] = [i / FINE, this.high((y + 0.5 - this.foot) / FINE)];
      const t = Math.max(0, Math.min(1, ((ux - x0) * dx + (uy - y0) * dy) / long));
      if (Math.hypot(ux - x0 - dx * t, uy - y0 - dy * t) > r) continue;
      const to = (y * this.w + x) * 3;
      for (let c = 0; c < 3; c += 1) this.rgb[to + c] = by > 1 ? this.rgb[to + c] * by + 10 * (by - 1) : this.rgb[to + c] * by;
    }
    return this;
  }
  eye(x: number, y: number, r: number, hex: string, shines = false): this {
    const m = mat(hex, "light");
    this.ball(x, y, r, r * 0.8, m, { shadow: 0 });
    if (shines) this.eyes.push({ x: x * this.flip, y: this.low(y), r, c: m.c });
    return this;
  }
  /** Something that shines in the dark, already painted. */
  note(x: number, y: number, r: number, color: number): void { this.eyes.push({ x: x * this.flip, y: this.low(y), r, c: mat(color, "light").c }); }
  /** A ragged fringe: many small locks along a line, falling the way `dx, dy` says. */
  fringe(x0: number, y0: number, x1: number, y1: number, n: number, dx: number, dy: number, r: number, m: Mat, o: Put = {}): this {
    for (let i = 0; i < n; i += 1) {
      const t = (i + 0.5) / n;
      const wild = hash(i * 7 + 3, Math.round(x0 * 3 + y1));
      const [x, y] = [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t];
      this.limb(x, y, x + dx * (0.7 + wild * 0.6) + (wild - 0.5) * 1.6, y + dy * (0.7 + wild * 0.6), r, r * 0.22, shade(m, 0.86 + wild * 0.3), { shadow: 0.4, ...o });
    }
    return this;
  }

  /** Mud up from the feet, then everything at its final size with a dark line around it. Cut to what is there. */
  finish(only = false, box?: { half: number; up: number; down: number }): { data: Uint8ClampedArray; w: number; h: number } {
    const step = FINE / OUT;
    const [W, H] = [Math.floor(this.w / step), Math.floor(this.h / step)];
    const small = new Float32Array(W * H * 4);
    for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) {
      let r = 0, g = 0, b = 0, n = 0;
      for (let j = 0; j < step; j += 1) for (let i = 0; i < step; i += 1) { const from = (y * step + j) * this.w + x * step + i; if (this.full[from]) { r += this.rgb[from * 3]; g += this.rgb[from * 3 + 1]; b += this.rgb[from * 3 + 2]; n += 1; } }
      if (n === 0) continue;
      const mud = 1 - 0.3 * Math.max(0, 1 + ((y * step - this.foot) / FINE) / 16);
      small.set([(r / n) * mud, (g / n) * mud, (b / n) * mud * 0.98, n / (step * step)], (y * W + x) * 4);
    }
    const alpha = (x: number, y: number) => (x < 0 || y < 0 || x >= W || y >= H ? 0 : small[(y * W + x) * 4 + 3]);
    const out = new Uint8ClampedArray(W * H * 4);
    for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) {
      const at = (y * W + x) * 4;
      const a = small[at + 3];
      let near = 0;
      if (a < 1) for (const [i, j, k] of [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 0.7], [-1, 1, 0.7], [1, -1, 0.7], [-1, -1, 0.7]] as const) near = Math.max(near, alpha(x + i, y + j) * k);
      const line = Math.max(0, near - a);
      const total = Math.min(1, a + line);
      if (total <= 0) continue;
      for (let c = 0; c < 3; c += 1) out[at + c] = (small[at + c] * a + [12, 9, 10][c] * line) / (a + line);
      out[at + 3] = total * 255;
    }
    if (only) { out.fill(0); for (const e of this.eyes) for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) { const d = Math.hypot((x + 0.5) * step - this.cx - e.x * FINE, (y + 0.5) * step - this.foot - e.y * FINE); if (d < e.r * FINE + 1) out.set([e.c[0], e.c[1], e.c[2], 255], (y * W + x) * 4); } }
    // Cut the empty rows above and columns at both sides, the same on each side.
    let [top, half] = [H, 2];
    const mid = W / 2;
    for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) if (small[(y * W + x) * 4 + 3] > 0) { top = Math.min(top, y); half = Math.max(half, Math.abs(x + 0.5 - mid) + 2.5); }
    top = Math.max(0, top - 2); half = Math.min(mid, Math.ceil(half));
    let bottom = Math.min(H, Math.round((this.foot + 2 * FINE) / step));
    // In the frame of the drawing it takes the place of.
    if (box) { const floor = this.foot / step; top = Math.round(floor - box.up * OUT); bottom = Math.round(floor + box.down * OUT); half = Math.round(box.half * OUT); }
    const [w, h] = [half * 2, bottom - top];
    const data = new Uint8ClampedArray(w * h * 4);
    for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) { const [px, py] = [mid - half + x, y + top]; if (px < 0 || py < 0 || px >= W || py >= H) continue; const from = (py * W + px) * 4; data.set(out.subarray(from, from + 4), (y * w + x) * 4); }
    return { data, w, h };
  }
}
