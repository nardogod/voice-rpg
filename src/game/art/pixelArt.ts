/** Small pixel-art toolkit: draws into plain arrays, so sprites can be built and tested without a DOM. */

import { onPalette } from "./palette";

/** One art pixel covers 2x2 canvas pixels: a 32px tile is 16 art pixels wide. */
export const ART_SCALE = 2;
export const ART_TILE = 16;

export class Pix {
  readonly w: number;
  readonly h: number;
  readonly data: (string | null)[];
  private trim?: Pix;

  constructor(w: number, h: number) {
    this.w = w;
    this.h = h;
    this.data = new Array<string | null>(w * h).fill(null);
  }

  get(x: number, y: number): string | null {
    return x < 0 || y < 0 || x >= this.w || y >= this.h ? null : this.data[y * this.w + x];
  }

  set(x: number, y: number, color: string | null): void {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    this.data[y * this.w + x] = color;
  }

  rect(x: number, y: number, w: number, h: number, color: string): void {
    for (let j = 0; j < h; j += 1) for (let i = 0; i < w; i += 1) this.set(x + i, y + j, color);
  }

  /** Stamps a character grid. "." and characters missing from `colors` stay untouched. */
  stamp(rows: string[], x: number, y: number, colors: Record<string, string>, mirror = false): void {
    rows.forEach((row, j) => {
      for (let i = 0; i < row.length; i += 1) {
        const color = colors[row[mirror ? row.length - 1 - i : i]];
        if (color) this.set(x + i, y + j, color);
      }
    });
  }

  /** Adds a one-pixel contour around everything drawn so far. */
  outline(color: string): this {
    const solid = this.data.map((entry) => entry !== null);
    const filled = (x: number, y: number) => x >= 0 && y >= 0 && x < this.w && y < this.h && solid[y * this.w + x];
    for (let y = 0; y < this.h; y += 1) {
      for (let x = 0; x < this.w; x += 1) {
        if (filled(x, y)) continue;
        if (filled(x - 1, y) || filled(x + 1, y) || filled(x, y - 1) || filled(x, y + 1)) this.set(x, y, color);
      }
    }
    return this;
  }

  /** Cuts the empty margin off, keeping the picture square and centred. For icons shown small. */
  trimmed(): Pix {
    if (this.trim) return this.trim;
    const used = this.data.flatMap((color, i) => (color ? [[i % this.w, Math.floor(i / this.w)]] : []));
    const xs = used.map(([x]) => x);
    const ys = used.map(([, y]) => y);
    const [left, top] = [Math.min(...xs), Math.min(...ys)];
    const [w, h] = [Math.max(...xs) - left + 1, Math.max(...ys) - top + 1];
    const size = Math.max(w, h);
    const out = new Pix(size, size);
    for (const [x, y] of used) out.set(x - left + ((size - w) >> 1), y - top + ((size - h) >> 1), this.get(x, y));
    return (this.trim = out);
  }

  mirrored(): Pix {
    const out = new Pix(this.w, this.h);
    for (let y = 0; y < this.h; y += 1) for (let x = 0; x < this.w; x += 1) out.set(this.w - 1 - x, y, this.get(x, y));
    return out;
  }

  /** `raw` keeps the colours as written instead of moving them to the shared palette. */
  toCanvas(raw = false): HTMLCanvasElement {
    const canvas = document.createElement("canvas");
    canvas.width = this.w;
    canvas.height = this.h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return canvas;
    for (let y = 0; y < this.h; y += 1) {
      for (let x = 0; x < this.w; x += 1) {
        const color = this.get(x, y);
        if (!color) continue;
        ctx.fillStyle = raw ? color : onPalette(color);
        ctx.fillRect(x, y, 1, 1);
      }
    }
    return canvas;
  }
}

function channels(hex: string): [number, number, number] {
  const full = hex.length === 4 ? `#${hex[1]}${hex[1]}${hex[2]}${hex[2]}${hex[3]}${hex[3]}` : hex;
  const value = parseInt(full.slice(1, 7), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

export function mix(a: string, b: string, amount: number): string {
  const from = channels(a);
  const to = channels(b);
  return `#${from
    .map((value, i) => Math.round(value + (to[i] - value) * amount).toString(16).padStart(2, "0"))
    .join("")}`;
}

/** Turns and brightens a colour in HSL, so shadows stay rich instead of going grey. */
export function shade(color: string, light: number): string {
  const [r, g, b] = channels(color).map((value) => value / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  let s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  let h = d === 0 ? 260 : max === r ? ((g - b) / d) * 60 : max === g ? ((b - r) / d) * 60 + 120 : ((r - g) / d) * 60 + 240;
  h = (h + 360) % 360;
  // Shadows turn towards violet, lights towards yellow, both by the short way round.
  const target = light < 0 ? 262 : 52;
  const turn = ((target - h + 540) % 360) - 180;
  h += Math.sign(turn) * Math.min(Math.abs(turn), 26 * Math.abs(light));
  if (light < 0) s = Math.min(0.9, Math.max(s, 0.16) + 0.1 * -light);
  const next = light < 0 ? l * (1 + light * 0.86) : l + (0.97 - l) * light;
  const c = (1 - Math.abs(2 * next - 1)) * s;
  const channel = (n: number) => {
    const k = (n + h / 30 + 12) % 12;
    return Math.round((next - (c / 2) * Math.max(-1, Math.min(k - 3, 9 - k, 1))) * 255).toString(16).padStart(2, "0");
  };
  return `#${channel(0)}${channel(8)}${channel(4)}`;
}

/** Shadows lean to cold purple and lights to warm yellow, which reads better than plain black and white. */
export const darker = (color: string, amount = 0.38) => mix(color, "#1a1030", amount);
export const lighter = (color: string, amount = 0.32) => mix(color, "#fff3cf", amount);

export function hash(x: number, y: number, seed = 0): number {
  let h = Math.imul(x + 101, 374761393) ^ Math.imul(y + 57, 668265263) ^ Math.imul(seed + 11, 2147483647);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export function smoothNoise(x: number, y: number, size: number, seed: number): number {
  const gx = Math.floor(x / size);
  const gy = Math.floor(y / size);
  const ease = (t: number) => t * t * (3 - 2 * t);
  const fx = ease(x / size - gx);
  const fy = ease(y / size - gy);
  const top = hash(gx, gy, seed) * (1 - fx) + hash(gx + 1, gy, seed) * fx;
  const bottom = hash(gx, gy + 1, seed) * (1 - fx) + hash(gx + 1, gy + 1, seed) * fx;
  return top * (1 - fy) + bottom * fy;
}
