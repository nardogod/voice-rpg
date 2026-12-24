/** Paints the sample of the new look: `npx tsx scripts/sample-scene.ts out.raw [frame]`. 1296x864 RGB frames. */
import { openSync, writeSync } from "node:fs";
import { EMPTY, Figure, rand } from "../src/game/art/next/brush.ts";
import { dwarf, orc, rat, rotworm, viper, wolf } from "../src/game/art/next/beasts.ts";
import { HEROES, person, TOWNSFOLK, type Way } from "../src/game/art/next/folk.ts";
import { DETAIL as K, reliefPixels, type Relief } from "../src/game/art/next/relief.ts";
import * as S from "../src/game/art/next/land.ts";

const MAP = [
  "KKKKKKKKKggpgddddd",
  "KkkkkkkkKggpgddddd",
  "KkkkkkkkKggpdddddd",
  "KkkkkkkkKggpdddddd",
  "KkkkkkkkKggppddddd",
  "KKKkkkKKKggppppppp",
  "WWWkkkWWWWgppppppp",
  "WccccccccWgpgwwgdd",
  "Wccccccccppppwwwgd",
  "WccccccccWppgwwwgd",
  "WccccccccWppgwwggd",
  "WWWWWWWWWWppgggddd",
];
const [W, H] = [18 * S.T, 12 * S.T];
const TORCHES = [[1.6, 2.2], [3.9, 4.2], [4.6, 7.6 + 3.1], [10.4, 9.6]];
export const FRAMES = 132;
/** The finished picture: K pixels for every pixel of the drawings. */
const [BW, BH] = [W * K, H * K];
const shaped = new Map<Figure, ReturnType<typeof reliefPixels>>();
function shape(f: Figure, kind: Relief = "body") {
  let done = shaped.get(f);
  if (done) return done;
  const data = new Uint8ClampedArray(f.w * f.h * 4);
  f.c.forEach((c, i) => { if (c !== EMPTY) data.set([c >> 16, (c >> 8) & 255, c & 255, 255], i * 4); });
  done = reliefPixels({ data, w: f.w, h: f.h }, kind);
  shaped.set(f, done);
  return done;
}
function lay(big: Uint8ClampedArray, f: Figure, x: number, y: number, white = false): void {
  const p = shape(f);
  for (let j = 0; j < p.h; j += 1) for (let i = 0; i < p.w; i += 1) {
    const [bx, by] = [x * K + i, y * K + j];
    const at = (j * p.w + i) * 4;
    const a = p.data[at + 3] / 255;
    if (a === 0 || bx < 0 || by < 0 || bx >= BW || by >= BH) continue;
    const to = (by * BW + bx) * 3;
    for (let k = 0; k < 3; k += 1) big[to + k] = big[to + k] * (1 - a) + (white ? 255 : p.data[at + k]) * a;
  }
}
const floors = [0, 1, 2, 3].map((p) => { const { data } = shape(S.terrain(MAP, p * 4), "ground"); const rgb = new Uint8ClampedArray(BW * BH * 3); for (let i = 0; i < BW * BH; i += 1) rgb.set(data.subarray(i * 4, i * 4 + 3), i * 3); return rgb; });
const cache = new Map<string, Figure>();
const keep = (key: string, make: () => Figure) => { let f = cache.get(key); if (!f) cache.set(key, (f = make())); return f; };

interface Thing { f: Figure; x: number; y: number; foot: number; ring?: number; flash?: boolean; wide?: number; still?: boolean; lv?: number }
const DIGITS: Record<string, string[]> = {
  "0": ["###", "#.#", "#.#", "#.#", "###"], "1": [".#.", "##.", ".#.", ".#.", "###"], "2": ["###", "..#", "###", "#..", "###"], "3": ["###", "..#", ".##", "..#", "###"], "4": ["#.#", "#.#", "###", "..#", "..#"],
  "5": ["###", "#..", "###", "..#", "###"], "6": ["###", "#..", "###", "#.#", "###"], "7": ["###", "..#", ".#.", ".#.", ".#."], "8": ["###", "#.#", "###", "#.#", "###"], "9": ["###", "#.#", "###", "..#", "###"],
};
function number(text: string, top: number, low: number): Figure {
  const f = new Figure(text.length * 8 + 2, 14);
  [...text].forEach((d, i) => DIGITS[d].forEach((row, y) => [...row].forEach((k, x) => { if (k === "#") f.rect(1 + i * 8 + x * 2, 2 + y * 2, 2, 2, y < 2 ? top : low); })));
  return f.outline(0x201020);
}

const topOf = (f: Figure) => Math.floor(f.c.findIndex((c) => c !== EMPTY) / f.w);
function small(text: string, color: number): Figure {
  const f = new Figure(text.length * 4 + 3, 7);
  [...text].forEach((d, i) => DIGITS[d].forEach((row, y) => [...row].forEach((k, x) => { if (k === "#") f.dot(1 + i * 4 + x, 1 + y, color); })));
  return f.outline(0x0e0c12);
}

/** A crescent of three flat tones. */
function slash(out: Figure, cx: number, cy: number, p: number): void {
  const R = 17;
  const [a0, a1] = [-1.9 + Math.max(0, p - 0.35) * 3.4, -1.9 + Math.min(1, p * 1.8) * 3.4];
  for (let y = -26; y <= 26; y += 1) for (let x = -26; x <= 26; x += 1) {
    const angle = Math.atan2(y, x);
    if (angle < a0 || angle > a1) continue;
    const u = (angle - a0) / Math.max(0.01, a1 - a0);
    const thick = Math.sin(u * Math.PI) * 6;
    const far = R - Math.hypot(x, y * 1.15);
    if (far >= 0 && far <= thick) out.dot(cx + x, cy + y, far < 2 ? 0xffffff : far < thick * 0.6 ? 0xc8f0ff : 0x68b8f8);
  }
}
function burst(out: Figure, cx: number, cy: number, p: number, light: number, deep: number): void {
  const reach = 6 + p * 14;
  for (let i = 0; i < 8; i += 1) {
    const a = (i * Math.PI) / 4 + 0.3;
    for (let r = reach * (0.3 + p * 0.5); r < reach * (i % 2 ? 0.8 : 1.1); r += 0.8) out.dot(cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.9, r > reach * 0.75 ? deep : light);
  }
  if (p < 0.5) { const s = Math.round(5 - p * 6); for (let y = -s; y <= s; y += 1) out.row(cx - (s - Math.abs(y)), cy + y, (s - Math.abs(y)) * 2 + 1, 0xffffff); }
}
function runes(out: Figure, cx: number, cy: number, r: number, turn: number): void {
  const plot = (rr: number, from: number, to: number, color: number) => { for (let a = from; a < to; a += 0.02) out.dot(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 0.55, color); };
  plot(r, 0, 6.29, 0xfff0a0); plot(r - 1, 0, 6.29, 0xf0b840); plot(r * 0.72, 0, 6.29, 0xf0b840);
  for (const flip of [0, Math.PI]) for (let k = 0; k < 3; k += 1) {
    const [a, b] = [turn + flip + k * 2.094, turn + flip + (k + 1) * 2.094];
    for (let t = 0; t <= 1; t += 0.03) out.dot(cx + (Math.cos(a) * (1 - t) + Math.cos(b) * t) * r * 0.72, cy + (Math.sin(a) * (1 - t) + Math.sin(b) * t) * r * 0.4, 0xffe078);
  }
  for (let k = 0; k < 8; k += 1) { const a = -turn + (k * Math.PI) / 4; out.rect(cx + Math.cos(a) * r * 0.86 - 1, cy + Math.sin(a) * r * 0.47 - 1, 2, 2, 0xffffff); }
}
function bolt(out: Figure, x: number, y: number, seed: number): void {
  let px = x + 16;
  const path: [number, number][] = [];
  for (let yy = -4; yy <= y; yy += 1) {
    const k = Math.floor((yy + 4) / 13);
    const target = x + (1 - (yy + 4) / (y + 4)) * 16 + (rand(k, seed) - 0.5) * 26 * (1 - yy / y);
    px += Math.max(-2.4, Math.min(2.4, target - px));
    path.push([px, yy]);
  }
  for (const [w, color] of [[4, 0x5868e8], [2.4, 0xa8c8ff], [1, 0xffffff]] as const) for (const [bx, by] of path) out.row(bx - w, by, w * 2 + 1, color);
}

/** Light, bars and numbers go on top as hard pixels. */
function plain(big: Uint8ClampedArray, f: Figure): void {
  f.c.forEach((c, i) => {
    if (c === EMPTY) return;
    const [x, y] = [(i % W) * K, Math.floor(i / W) * K];
    for (let j = 0; j < K; j += 1) for (let k = 0; k < K; k += 1) big.set([c >> 16, (c >> 8) & 255, c & 255], ((y + j) * BW + x + k) * 3);
  });
}

export function frame(n: number): Uint8ClampedArray {
  const phase = Math.floor(n / 4) % 4;
  const dusk = Math.max(0, Math.min(1, (n - 74) / 34));
  const out = new Figure(W, H);
  const big = floors[phase].slice();
  const things: Thing[] = [];
  const add = (f: Figure, x: number, y: number, more: Partial<Thing> = {}) => things.push({ f, x: Math.round(x - f.w / 2), y: Math.round(y - f.h + 2), foot: y, ...more });
  const sway = (seed: number) => [0, 1, 0, -1][(phase + seed) % 4] * 0.8;
  const T = S.T;

  const T1 = 22;
  const T2 = 32;
  const oak = (i: number, x: number, y: number) => add(keep(`o${i}${sway(i)}`, () => S.oak(i, sway(i))), x * T, y * T, { still: true });
  const spruce = (i: number, x: number, y: number) => add(keep(`s${i}${sway(i)}`, () => S.spruce(i, sway(i))), x * T, y * T, { still: true });
  oak(1, 9.6, 1.1); oak(2, 9.7, 3.2); spruce(1, 9.6, 5.9); spruce(2, 17.4, 11.9); oak(3, 10.2, 12.4);
  [[16.5, 1.2, 1], [15, 2.9, 2], [17.5, 4.3, 4], [17.4, 8.4, 5], [16.4, 11, 7]].forEach(([x, y, k]) => add(keep(`d${k}`, () => S.deadTree(k)), x * T, y * T, { still: true }));
  add(keep("red", () => S.cottage("red")), 1.95 * T, 9 * T); add(keep("blue", () => S.cottage("blue")), 7.75 * T, 9 * T);
  add(keep(`w${phase}`, () => S.well(phase)), 5 * T, 9.7 * T);
  add(keep("board", S.board), 8.1 * T, 10.8 * T);
  add(keep("crate", S.crate), 4.4 * T, 7.4 * T);
  add(keep("r1", () => S.boulder(0.9, 1)), 5.6 * T, 5.5 * T); add(keep("r2", () => S.boulder(0.55, 2)), 12.5 * T, 6.95 * T); add(keep("r3", () => S.boulder(0.7, 3)), 13.2 * T, 1.1 * T);
  add(keep("bones", S.bones), 16.4 * T, 5 * T); add(keep("bones", S.bones), 6.9 * T, 4.7 * T);
  add(keep(`re${sway(1) > 0}`, () => S.reeds(sway(1))), 15.8 * T, 8 * T); add(keep(`re${sway(2) > 0}`, () => S.reeds(sway(2))), 12.9 * T, 10.9 * T);
  for (const [i, [x, y]] of TORCHES.entries()) add(keep(`to${(Math.floor(n / 2) + i) % 4}`, () => S.torch((Math.floor(n / 2) + i) % 4)), x * T, y * T, { still: true });

  const breath = (seed: number) => Math.floor((n + seed * 5) / 7) % 2;
  const folk = (id: string, x: number, y: number, way: Way, seed: number) => add(keep(`${id}${way}${breath(seed)}`, () => person(TOWNSFOLK[id], way, 0, breath(seed))), x * T, y * T, { ring: 0 });
  folk("maren", 3.4, 10.6, "south", 1); folk("ines", 6.4, 10.75, "west", 2); folk("tilda", 1.5, 10.4, "south", 3); folk("rurik", 9.75, 9, "south", 4);

  // The hero walks up the path, turns to the orc and fights
  let [hx, hy, way, step, swing] = [11.4, 10.9, "north" as Way, 0, -1];
  if (n < T1) { hy = 10.9 - (n / T1) * 4.9; step = Math.floor(n / 2) % 4; }
  else if (n < T2) { hy = 6; hx = 11.4 + ((n - T1) / (T2 - T1)) * 1.4; way = "east"; step = Math.floor(n / 2) % 4; }
  else { hx = 12.8; hy = 6; way = n > 80 ? "south" : "east"; }
  const HIT = [36, 44];
  for (const h of HIT) if (n >= h - 2 && n < h + 5) { swing = Math.min(1, (n - h + 2) / 4); hx += Math.sin(((n - h + 2) / 7) * Math.PI) * 0.25; }
  const CAST = 52;
  const casting = n >= CAST && n < CAST + 20;
  if (casting) swing = 0.18;
  add(person(HEROES.guardian.boy, way, step, step ? 0 : breath(0), swing), hx * T, hy * T, { ring: 0xd8b050 });

  const struck = [...HIT, CAST + 9].find((h) => n >= h && n < h + 4);
  const dead = n >= CAST + 14;
  if (!dead || (n < CAST + 22 && n % 2 === 0)) add(keep(`orc${breath(1)}`, () => orc("axe", 0, breath(1))), 14.2 * T + (struck !== undefined ? 3 : 0), 6.05 * T, { ring: 0xb03830, flash: struck !== undefined && n - struck < 2, wide: 13, lv: 7 });
  add(keep(`spear${breath(5)}`, () => orc("spear", 0, breath(5))), 16.2 * T, 3.85 * T, { ring: 0, wide: 13, lv: 6 });
  add(keep(`orc${breath(3)}`, () => orc("axe", 0, breath(3))), 13.5 * T, 3.1 * T, { ring: 0, wide: 13, lv: 7 });
  const wt = (n % 80) / 80;
  const wx = wt < 0.5 ? 12.4 - wt * 3.2 : 10.8 + (wt - 0.5) * 3.2;
  const wf = keep(`w-${Math.floor(n / 2) % 4}`, () => wolf(Math.floor(n / 2) % 4));
  add(wt < 0.5 ? wf : wf.mirror(), wx * T, 4.4 * T, { ring: 0, wide: 13, lv: 2 });
  add(keep(`wi${breath(2)}`, () => wolf(0, breath(2)).mirror()), 11.2 * T, 2.1 * T, { ring: 0, wide: 13, lv: 2 });
  const sw = [0, 1, 0, -1][Math.floor(n / 5) % 4];
  add(keep(`v${sw}${n % 20 < 4}`, () => viper(sw, n % 20 < 4)), 15.6 * T, 10.5 * T, { ring: 0, wide: 12, lv: 1 });
  add(keep(`rat${n % 30 < 8 ? Math.floor(n / 2) % 2 : 0}`, () => rat(n % 30 < 8 ? Math.floor(n / 2) % 2 : 0)), 11.3 * T, 7.6 * T - 0, { ring: 0, wide: 11, lv: 1 });
  add(keep(`dw${breath(4)}`, () => dwarf(0, breath(4))), 6.6 * T, 2.5 * T, { ring: 0, wide: 12, lv: 4 }); add(keep(`dw${breath(6)}`, () => dwarf(0, breath(6))), 7.2 * T, 4.1 * T, { ring: 0, wide: 12, lv: 4 });
  add(keep(`ro${sw}`, () => rotworm(sw)), 2.3 * T, 2.7 * T, { ring: 0, wide: 15, lv: 4 }); add(keep(`ro${-sw}`, () => rotworm(-sw)), 2.8 * T, 4.5 * T, { ring: 0, wide: 15, lv: 4 });

  // Shadows: everything on one mask, so two of them never add up
  const mask = new Uint8Array(W * H);
  const lean = 0.35 + dusk * 0.75;
  const drop = 0.16 + dusk * 0.06;
  for (const t of things) {
    if (t.ring !== undefined || t.f.w < 14) continue;
    for (let j = 0; j < t.f.h; j += 1) for (let i = 0; i < t.f.w; i += 1) {
      if (t.f.c[j * t.f.w + i] === EMPTY) continue;
      const tall = t.f.h - 2 - j;
      const [x, y] = [Math.round(t.x + i + tall * lean), Math.round(t.foot - 1 + tall * drop - tall * 0.02)];
      for (const k of [0, 1]) if (x + k < W && y >= 0 && y < H) mask[y * W + x + k] = 1;
    }
  }
  if (dusk > 0) for (const t of things) if (t.ring !== undefined) for (let j = 0; j < t.f.h; j += 1) for (let i = 0; i < t.f.w; i += 1) {
    if (t.f.c[j * t.f.w + i] === EMPTY) continue;
    const tall = t.f.h - 4 - j;
    const [x, y] = [Math.round(t.x + i + tall * dusk * 1.1), Math.round(t.foot - 1 + tall * drop * dusk)];
    if (x < W && y >= 0 && y < H) mask[y * W + x] = 1;
  }
  // Soft edges: the mask is read between its pixels
  const soft = new Float32Array(W * H);
  for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) { let sum = 0; for (let j = -1; j <= 1; j += 1) for (let i = -1; i <= 1; i += 1) sum += mask[Math.max(0, Math.min(H - 1, y + j)) * W + Math.max(0, Math.min(W - 1, x + i))]; soft[y * W + x] = sum / 9; }
  for (const t of things) if (t.ring !== undefined) {
    const [cx, rx] = [t.x + t.f.w / 2, t.wide ?? 9];
    for (let y = -9; y <= 9; y += 1) for (let x = -20; x <= 20; x += 1) {
      const [px, py] = [Math.round(cx + x), Math.round(t.foot - 1 + y)];
      const far = Math.hypot((x + 0.5) / rx, (y + 0.5) / (rx * 0.42));
      if (px >= 0 && px < W && py >= 0 && py < H) soft[py * W + px] = Math.max(soft[py * W + px], Math.min(1.25, (1.25 - far) * 2.4));
    }
  }
  const deep = 0.36 + dusk * 0.1;
  for (let y = 0; y < BH; y += 1) for (let x = 0; x < BW; x += 1) {
    const [u, v] = [Math.max(0, x / K - 0.34), Math.max(0, y / K - 0.34)];
    const [i, j] = [Math.min(W - 2, u | 0), Math.min(H - 2, v | 0)];
    const [p, q] = [Math.min(1, u - i), Math.min(1, v - j)];
    const s0 = soft[j * W + i] * (1 - p) + soft[j * W + i + 1] * p;
    const s1 = soft[(j + 1) * W + i] * (1 - p) + soft[(j + 1) * W + i + 1] * p;
    const a = (s0 * (1 - q) + s1 * q) * deep;
    if (a <= 0) continue;
    const to = (y * BW + x) * 3;
    big[to] = big[to] * (1 - a) + 14 * a; big[to + 1] = big[to + 1] * (1 - a) + 10 * a; big[to + 2] = big[to + 2] * (1 - a) + 26 * a;
  }
  // The marks of the fight lie on the floor
  const marks = new Figure(W, H);
  for (const t of things) if (t.ring) for (let a = 0; a < 6.29; a += 0.02) for (const k of [1, 0.9]) marks.dot(t.x + t.f.w / 2 + Math.cos(a) * (t.wide ?? 9) * 1.12 * k, t.foot - 1 + Math.sin(a) * (t.wide ?? 9) * 0.48 * k, t.ring);
  if (casting) runes(marks, Math.round(hx * T), Math.round(hy * T) - 1, 20 * Math.min(1, (n - CAST + 1) / 4), n * 0.12);
  plain(big, marks);

  things.sort((a, b) => a.foot - b.foot);
  for (const t of things) lay(big, t.f, t.x, t.y, t.flash);

  // Level and life of the others
  for (const t of things) if (t.lv && (n < 28 || t.ring === 0)) {
    const [lx, ly] = [Math.round(t.x + t.f.w / 2), t.y + topOf(t.f) - 5];
    out.rect(lx - 11, ly, 22, 4, 0x0e0c12); out.rect(lx - 10, ly + 1, 20, 2, 0x3c8c50); out.row(lx - 10, ly + 1, 20, 0x74bc74);
    out.put(small(String(t.lv), t.lv > 5 ? 0xe07858 : t.lv > 3 ? 0xe0b060 : 0xd8d4c4), lx - 3, ly - 8);
  }

  // Bars, blows, numbers
  const [ox, oy] = [Math.round(14.2 * T), Math.round(6.05 * T) - 36];
  if (n >= 28 && !dead) {
    const life = n < HIT[0] ? 1 : n < HIT[1] ? 0.72 : n < CAST + 9 ? 0.45 : 0;
    out.rect(ox - 15, oy, 30, 5, 0x1a1420); out.rect(ox - 14, oy + 1, 28, 3, 0x5c2434);
    out.rect(ox - 14, oy + 1, 28 * life, 3, life > 0.5 ? 0x58d858 : 0xf0b838); out.row(ox - 14, oy + 1, 28 * life, life > 0.5 ? 0xb8f898 : 0xffe890);
  }
  for (const h of HIT) {
    if (n >= h - 1 && n < h + 4) slash(out, Math.round(13.35 * T), Math.round(5.4 * T), (n - h + 1) / 5);
    if (n >= h && n < h + 5) burst(out, ox - 4, oy + 20, (n - h) / 5, 0xfff8c0, 0xffb040);
  }
  if (n >= CAST + 8 && n < CAST + 14 && n % 3 !== 1) bolt(out, ox, oy + 33, Math.floor(n / 2));
  if (n >= CAST + 9 && n < CAST + 15) burst(out, ox, oy + 28, (n - CAST - 9) / 6, 0xe8f0ff, 0x7890ff);
  [[HIT[0], "24"], [HIT[1], "31"], [CAST + 9, "58"]].forEach(([at, text], i) => {
    const t = (n - (at as number)) / 13;
    if (t < 0 || t >= 1) return;
    const f = i === 2 ? number(text as string, 0xffffff, 0xffd840) : number(text as string, 0xffffff, 0xf4f0e0);
    out.put(f, Math.round(ox - f.w / 2 + (i % 2 ? -1 : 1) * t * 16), Math.round(oy - 15 - 4 * 18 * t * (1 - t * 0.9)));
  });
  plain(big, out);
  return big;
}


const [, , target, only] = process.argv;
const file = openSync(target, "w");
for (let n = only ? Number(only) : 0; n < (only ? Number(only) + 1 : FRAMES); n += 1) writeSync(file, Buffer.from(frame(n).buffer));
