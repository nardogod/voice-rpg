/** Paints the sample of the new look: `npx tsx scripts/sample-scene.ts out.raw [frame]`. 432x288 frames of 0xRRGGBB. */
import { openSync, writeSync } from "node:fs";
import { blend, EMPTY, Figure, rand } from "../src/game/art/next/brush.ts";
import { HERO, orc, PEOPLE, person, snake, wolf, type Way } from "../src/game/art/next/cast.ts";
import * as S from "../src/game/art/next/scenery.ts";

const MAP = [
  "hhhhhhhhhggpgfffff",
  "hhhhhhhhhggpgfffff",
  "gggggggggggppgffff",
  "ggccccccccgppgffff",
  "gcccccccccgpppgfff",
  "gcccccccccpppppppp",
  "gcccccccccpppppppp",
  "gcccccccccgppggfff",
  "gcccccccccgpgggggf",
  "ggggggggggppgwwwgg",
  "ggggggggggppgwwwwg",
  "gggggggggggppgwwgg",
];
const [W, H] = [18 * S.T, 12 * S.T];
export const FRAMES = 132;
const floors = [0, 1, 2, 3].map((p) => S.ground(MAP, p * 4));
const cache = new Map<string, Figure>();
const keep = (key: string, make: () => Figure) => { let f = cache.get(key); if (!f) cache.set(key, (f = make())); return f; };

interface Thing { f: Figure; x: number; y: number; foot: number; ring?: number; flash?: boolean; wide?: number; still?: boolean }
const DIGITS: Record<string, string[]> = {
  "0": ["###", "#.#", "#.#", "#.#", "###"], "1": [".#.", "##.", ".#.", ".#.", "###"], "2": ["###", "..#", "###", "#..", "###"], "3": ["###", "..#", ".##", "..#", "###"], "4": ["#.#", "#.#", "###", "..#", "..#"],
  "5": ["###", "#..", "###", "..#", "###"], "6": ["###", "#..", "###", "#.#", "###"], "7": ["###", "..#", ".#.", ".#.", ".#."], "8": ["###", "#.#", "###", "#.#", "###"], "9": ["###", "#.#", "###", "..#", "###"],
};
function number(text: string, top: number, low: number): Figure {
  const f = new Figure(text.length * 8 + 2, 14);
  [...text].forEach((d, i) => DIGITS[d].forEach((row, y) => [...row].forEach((k, x) => { if (k === "#") f.rect(1 + i * 8 + x * 2, 2 + y * 2, 2, 2, y < 2 ? top : low); })));
  return f.outline(0x201020);
}

/** A crescent of three flat tones. */
function slash(out: Figure, cx: number, cy: number, p: number): void {
  const [a0, a1] = [-1.9 + Math.max(0, p - 0.35) * 3.4, -1.9 + Math.min(1, p * 1.8) * 3.4];
  for (let y = -26; y <= 26; y += 1) for (let x = -26; x <= 26; x += 1) {
    const angle = Math.atan2(y, x);
    if (angle < a0 || angle > a1) continue;
    const u = (angle - a0) / Math.max(0.01, a1 - a0);
    const thick = Math.sin(u * Math.PI) * 8;
    const far = 22 - Math.hypot(x, y * 1.15);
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

export function frame(n: number): Uint32Array {
  const phase = Math.floor(n / 4) % 4;
  const dusk = Math.max(0, Math.min(1, (n - 74) / 34));
  const out = new Figure(W, H);
  out.c.set(floors[phase].c);
  const things: Thing[] = [];
  const add = (f: Figure, x: number, y: number, more: Partial<Thing> = {}) => things.push({ f, x: Math.round(x - f.w / 2), y: Math.round(y - f.h + 2), foot: y, ...more });
  const sway = (seed: number) => [0, 1, 0, -1][(phase + seed) % 4] * 0.8;
  const T = S.T;

  // Plateau and forest
  [[0.1, 1.3, 0], [2, 0.9, 1], [3.6, 1.55, 0], [5.3, 1, 1], [7, 1.6, 0], [8.6, 0.9, 1], [12.9, 1.5, 1], [14.3, 1.1, 1], [15.7, 1.9, 1], [17.2, 1.2, 1], [14.7, 3.1, 0], [17.3, 3.6, 1], [17.6, 9.2, 1]].forEach(([x, y, kind], i) => {
    const f = kind ? keep(`p${i % 3}${sway(i)}`, () => S.pine(i % 3, sway(i))) : keep(`t${i % 3}${sway(i)}`, () => S.tree(i % 3, sway(i)));
    add(f, x * T, y * T, { still: true });
  });
  add(keep("t9" + sway(1), () => S.tree(7, sway(1))), 0.6 * T, 11.9 * T);
  add(keep("t8" + sway(2), () => S.tree(8, sway(2))), 8.4 * T, 12.2 * T);
  add(keep("red", () => S.house("red")), 2.8 * T, 4.95 * T);
  add(keep("blue", () => S.house("blue")), 7.4 * T, 4.95 * T);
  add(keep(`f${phase}`, () => S.fountain(phase)), 5 * T, 8.05 * T);
  add(keep("sign", S.sign), 9 * T, 6.5 * T);
  for (const [x, y] of LAMPS) add(keep("lamp", S.lamp), x * T, y * T);
  add(keep("barrel", S.barrel), 0.75 * T, 5.1 * T); add(keep("barrel", S.barrel), 1.35 * T, 5.45 * T);
  for (let i = 0; i < 10; i += 1) if (i !== 4 && i !== 5) add(keep("fence", S.fence), (i + 0.5) * T, 9.85 * T);
  add(keep("r1", () => S.rock(1, 1)), 13.3 * T, 4.45 * T); add(keep("r2", () => S.rock(0.6, 2)), 9.9 * T, 2.9 * T); add(keep("r3", () => S.rock(0.7, 3)), 17.3 * T, 11.3 * T);
  add(keep("b1", () => S.bush(true)), 12.7 * T, 8.1 * T); add(keep("b2", () => S.bush()), 5 * T, 10.9 * T); add(keep("b3", () => S.bush(true)), 10 * T, 1.7 * T);
  const FLOWERS: [number, number, number][] = [[2.2, 10.7, 0xff7a98], [2.7, 11.2, 0xffffff], [3.3, 10.6, 0xff7a98], [6.3, 11.3, 0xffb050], [6.9, 10.8, 0xffffff], [15.3, 8.4, 0xff7a98], [14.7, 8.1, 0xffffff], [12.5, 11.2, 0xffb050], [0.4, 8.3, 0xff7a98], [9.7, 3.9, 0xffffff]];
  FLOWERS.forEach(([x, y, c], i) => add(keep(`fl${c}${sway(i) > 0}`, () => S.flower(c, sway(i) > 0 ? 1 : 0)), x * T, y * T, { still: true }));

  // People of the village
  const breath = (seed: number) => Math.floor((n + seed * 5) / 6) % 2;
  const folk = (id: string, x: number, y: number, way: Way, seed: number) => add(keep(`${id}${way}${breath(seed)}`, () => person(PEOPLE[id], way, 0, breath(seed))), x * T, y * T, { ring: 0 });
  folk("maren", 2.6, 7.3, "south", 1); folk("ines", 7.5, 8.2, "west", 2); folk("tilda", 6, 5.9, "south", 3); folk("rurik", 10.1, 7.95, "south", 4);

  // The hero walks up the path, turns to the orc and fights
  const T1 = 22;
  const T2 = 32;
  let [hx, hy, way, step, swing] = [11, 10.9, "north" as Way, 0, -1];
  if (n < T1) { hy = 10.9 - (n / T1) * 4.8; step = Math.floor(n / 2) % 4; }
  else if (n < T2) { hy = 6.1; hx = 11 + ((n - T1) / (T2 - T1)) * 1.75; way = "east"; step = Math.floor(n / 2) % 4; }
  else { hx = 12.75; hy = 6.1; way = n > 80 ? "south" : "east"; }
  const HIT = [36, 44];
  for (const h of HIT) if (n >= h - 2 && n < h + 5) { swing = Math.min(1, (n - h + 2) / 4); hx += Math.sin(((n - h + 2) / 7) * Math.PI) * 0.25; }
  const CAST = 52;
  const casting = n >= CAST && n < CAST + 20;
  if (casting) swing = 0.18;
  const hb = step ? 0 : breath(0);
  const hero = person(HERO, way, step, hb, swing);
  add(hero, hx * T, hy * T, { ring: 0xffd850 });

  // Monsters
  const struck = [...HIT, CAST + 9].find((h) => n >= h && n < h + 4);
  const dead = n >= CAST + 14;
  if (!dead || (n < CAST + 22 && n % 2 === 0)) add(keep(`orc${breath(1)}`, () => orc("axe", 0, breath(1))), 14.5 * T + (struck !== undefined ? 3 : 0), 6.15 * T, { ring: 0xe84848, flash: struck !== undefined && n - struck < 2, wide: 15 });
  add(keep(`spear${breath(5)}`, () => orc("spear", 0, breath(5))), 16.3 * T, 5 * T, { ring: 0, wide: 15 });
  const wt = (n % 66) / 66;
  const wx = wt < 0.5 ? 16.3 - wt * 4 : 14.3 + (wt - 0.5) * 4;
  const wf = keep(`w${Math.floor(n / 2) % 4}`, () => wolf(Math.floor(n / 2) % 4));
  add(wt < 0.5 ? wf : wf.mirror(), wx * T, 7.7 * T, { ring: 0, wide: 15 });
  const sw = [0, 1, 0, -1][Math.floor(n / 5) % 4];
  add(keep(`s${sw}${n % 20 < 4}`, () => snake(sw, n % 20 < 4)), 12.4 * T, 10.5 * T, { ring: 0, wide: 12 });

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
  for (let i = 0; i < mask.length; i += 1) if (mask[i]) out.c[i] = blend(out.c[i], 0x20204c, 0.3 + dusk * 0.12);

  // Feet: a patch, and a ring for whoever matters in the fight
  for (const t of things) if (t.ring !== undefined) {
    const cx = t.x + t.f.w / 2;
    const [rx, ry] = [t.wide ?? 11, (t.wide ?? 11) * 0.42];
    for (let y = -8; y <= 8; y += 1) for (let x = -18; x <= 18; x += 1) {
      const far = ((x + 0.5) / rx) ** 2 + ((y + 0.5) / ry) ** 2;
      const [px, py] = [Math.round(cx + x), Math.round(t.foot - 1 + y)];
      if (far > 1 || px < 0 || px >= W || py < 0 || py >= H) continue;
      out.dot(px, py, t.ring && far > 0.7 ? t.ring : blend(out.at(px, py), 0x18142c, 0.5));
    }
  }
  if (casting) runes(out, Math.round(hx * T), Math.round(hy * T) - 1, 20 * Math.min(1, (n - CAST + 1) / 4), n * 0.12);

  things.sort((a, b) => a.foot - b.foot);
  for (const t of things) {
    if (!t.flash) { out.put(t.f, t.x, t.y); continue; }
    const white = new Figure(t.f.w, t.f.h);
    t.f.c.forEach((c, i) => { if (c !== EMPTY) white.c[i] = 0xffffff; });
    out.put(white, t.x, t.y);
  }

  // Bars, blows, numbers
  const [ox, oy] = [Math.round(14.5 * T), Math.round(6.15 * T) - 52];
  if (n >= 28 && !dead) {
    const life = n < HIT[0] ? 1 : n < HIT[1] ? 0.72 : n < CAST + 9 ? 0.45 : 0;
    out.rect(ox - 15, oy, 30, 5, 0x1a1420); out.rect(ox - 14, oy + 1, 28, 3, 0x5c2434);
    out.rect(ox - 14, oy + 1, 28 * life, 3, life > 0.5 ? 0x58d858 : 0xf0b838); out.row(ox - 14, oy + 1, 28 * life, life > 0.5 ? 0xb8f898 : 0xffe890);
  }
  for (const h of HIT) {
    if (n >= h - 1 && n < h + 4) slash(out, Math.round(13.7 * T), Math.round(5.35 * T), (n - h + 1) / 5);
    if (n >= h && n < h + 5) burst(out, ox - 4, oy + 30, (n - h) / 5, 0xfff8c0, 0xffb040);
  }
  if (n >= CAST + 8 && n < CAST + 14 && n % 3 !== 1) bolt(out, ox, oy + 48, Math.floor(n / 2));
  if (n >= CAST + 9 && n < CAST + 15) burst(out, ox, oy + 40, (n - CAST - 9) / 6, 0xe8f0ff, 0x7890ff);
  [[HIT[0], "24"], [HIT[1], "31"], [CAST + 9, "58"]].forEach(([at, text], i) => {
    const t = (n - (at as number)) / 13;
    if (t < 0 || t >= 1) return;
    const f = i === 2 ? number(text as string, 0xffffff, 0xffd840) : number(text as string, 0xffffff, 0xf4f0e0);
    out.put(f, Math.round(ox - f.w / 2 + (i % 2 ? -1 : 1) * t * 16), Math.round(oy - 15 - 4 * 18 * t * (1 - t * 0.9)));
  });
  return new Uint32Array(out.c);
}
export const LAMPS = [[4.95, 4.95], [0.7, 8.6], [9.6, 9.1], [12.15, 4.5]];

const [, , target, only] = process.argv;
const file = openSync(target, "w");
for (let n = only ? Number(only) : 0; n < (only ? Number(only) + 1 : FRAMES); n += 1) writeSync(file, Buffer.from(frame(n).buffer));
