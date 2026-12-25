import { ITEM_ICON_SIZE, Painter, both, line, minus, oval, poly, ring, type Shape } from "./itemIcons";
import { Pix, shade } from "./pixelArt";

/** Spell pictures: one or two solid figures over a glowing tile in the colour of the spell. */
type Glyph = (p: Painter, main: string, accent: string) => void;

const S = ITEM_ICON_SIZE;
const TAU = Math.PI * 2;

const blob = (points: [number, number][]): Shape => poly(...points);
const flameShape = (cx: number, base: number, k: number): Shape =>
  blob(([[0, -20], [3, -14], [5, -16], [8, -8], [7, -3], [3, 0], [-3, 0], [-7, -3], [-8, -9], [-4, -13]] as const).map(([x, y]) => [cx + x * k, base + y * k]));

const flame = (p: Painter, cx: number, base: number, k: number, main: string, core: string) =>
  p.solid(flameShape(cx, base, k), main, 4 * k).solid(flameShape(cx, base - 0.6, k * 0.62), shade(main, 0.4), 3 * k).solid(flameShape(cx, base - 0.8, k * 0.32), core, 2 * k);

const arrow = (p: Painter, x0: number, y0: number, x1: number, y1: number, shaft: string, head: string, size = 1) => {
  const length = Math.hypot(x1 - x0, y1 - y0);
  const [ux, uy] = [(x1 - x0) / length, (y1 - y0) / length];
  const at = (along: number, side: number): [number, number] => [x1 + ux * along - uy * side, y1 + uy * along + ux * side];
  p.solid(line(x0, y0, x1, y1, 1.7 * size), shaft, 1)
    .solid(poly(at(3 * size, 0), at(-3.6 * size, 3.2 * size), at(-2.2 * size, 0), at(-3.6 * size, -3.2 * size)), head, 1.4, "metal");
  for (const side of [1, -1]) p.solid(line(x0, y0, x0 - ux * 2.4 * size - uy * side * 2.4 * size, y0 - uy * 2.4 * size + ux * side * 2.4 * size, 1.6 * size), "#e8edf2", 0.9);
};

const blade = (p: Painter, x0: number, y0: number, x1: number, y1: number, color: string, width = 3) => {
  const length = Math.hypot(x1 - x0, y1 - y0);
  const [ux, uy] = [(x1 - x0) / length, (y1 - y0) / length];
  const at = (along: number, side: number): [number, number] => [x0 + ux * along - uy * side, y0 + uy * along + ux * side];
  p.solid(poly(at(5, -width / 2), at(length - 3, -width / 2), at(length, 0), at(length - 3, width / 2), at(5, width / 2)), color, 1.5, "metal")
    .solid(line(...at(0, 0), ...at(5, 0), 2.2), "#6b3f28", 1.1)
    .solid(line(...at(5, -3.4), ...at(5, 3.4), 2), "#e0b04a", 1, "metal");
};

const knife = (p: Painter, x0: number, y0: number, x1: number, y1: number, color: string, grip: string, width = 3.4) => {
  const length = Math.hypot(x1 - x0, y1 - y0);
  const [ux, uy] = [(x1 - x0) / length, (y1 - y0) / length];
  const at = (t: number, side: number): [number, number] => [x0 + ux * length * t - uy * side, y0 + uy * length * t + ux * side];
  p.solid(poly(at(0.36, -width / 2), at(0.78, -width / 2), at(1, 0), at(0.78, width / 2), at(0.36, width / 2)), color, 1.6, "metal")
    .solid(line(...at(0, 0), ...at(0.34, 0), 2.4), "#3a2a4a", 1.2)
    .solid(line(...at(0.35, -width * 0.9), ...at(0.35, width * 0.9), 1.9), grip, 1);
};

const arc = (cx: number, cy: number, r: number, width: number, from: number, to: number): Shape => (x, y) => {
  const angle = (Math.atan2(y - cy, x - cx) + TAU) % TAU;
  const span = (to - from + TAU) % TAU;
  const t = ((angle - from + TAU) % TAU) / span;
  if (t > 1) return -1;
  return (width / 2) * Math.sin(Math.PI * Math.min(1, Math.max(0, t))) - Math.abs(Math.hypot(x - cx, y - cy) - r);
};

const cross = (p: Painter, cx: number, cy: number, r: number, color: string) => {
  const w = r * 0.36;
  p.solid(poly([cx - w, cy - r], [cx + w, cy - r], [cx + w, cy - w], [cx + r, cy - w], [cx + r, cy + w], [cx + w, cy + w], [cx + w, cy + r], [cx - w, cy + r], [cx - w, cy + w], [cx - r, cy + w], [cx - r, cy - w], [cx - w, cy - w]), color, 2, "gloss");
};

const heart = (cx: number, cy: number, k: number): Shape => {
  const left = oval(cx - 3.6 * k, cy - 2.6 * k, 4.6 * k);
  const right = oval(cx + 3.6 * k, cy - 2.6 * k, 4.6 * k);
  const tip = poly([cx - 7.6 * k, cy - 0.6 * k], [cx + 7.6 * k, cy - 0.6 * k], [cx, cy + 8 * k]);
  const middle = oval(cx, cy - k, 5 * k);
  return (x, y) => Math.max(left(x, y), right(x, y), tip(x, y), middle(x, y));
};

const shieldShape = (cx: number, cy: number, k: number): Shape =>
  blob(([[-9, -9], [0, -11], [9, -9], [9, 1], [5, 8], [0, 12], [-5, 8], [-9, 1]] as const).map(([x, y]) => [cx + x * k, cy + y * k]));
const shield = (p: Painter, cx: number, cy: number, k: number, main: string, rim: string) => {
  const body = shieldShape(cx, cy, k);
  p.solid(body, rim, 1.8, "metal").solid((x, y) => body(x, y) - 2.1 * k, main, 5 * k, "metal");
};

const leaf = (p: Painter, x0: number, y0: number, x1: number, y1: number, width: number, color: string) => {
  const [mx, my] = [(x0 + x1) / 2, (y0 + y1) / 2];
  const length = Math.hypot(x1 - x0, y1 - y0);
  const [nx, ny] = [(-(y1 - y0) / length) * width, ((x1 - x0) / length) * width];
  p.solid(poly([x0, y0], [mx + nx * 0.8, my + ny * 0.8], [x1, y1], [mx - nx * 0.8, my - ny * 0.8]), color, 2.4).texture(line(x0, y0, x1, y1, 1), (_x, _y, tone) => shade(tone, -0.35));
};

const star = (p: Painter, cx: number, cy: number, outer: number, inner: number, points: number, color: string, turn = 0) => {
  const corners: [number, number][] = [];
  for (let i = 0; i < points * 2; i += 1) {
    const r = i % 2 ? inner : outer;
    const a = (i / (points * 2)) * TAU - Math.PI / 2 + turn;
    corners.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }
  p.solid(poly(...corners), color, 2.2, "gloss");
};

const bolt = (p: Painter, x: number, y: number, k: number, color: string) =>
  p.solid(blob(([[3, -12], [-6, 1.5], [-0.6, 1.5], [-3.6, 12], [6.6, -2.8], [0.8, -2.8], [7, -12]] as const).map(([dx, dy]) => [x + dx * k, y + dy * k])), color, 1.8, "gloss");

const drop = (cx: number, cy: number, k: number): Shape => {
  const ball = oval(cx, cy + 2 * k, 6 * k);
  const tip = poly([cx, cy - 10 * k], [cx + 5.2 * k, cy], [cx - 5.2 * k, cy]);
  return (x, y) => Math.max(ball(x, y), tip(x, y));
};

const skull = (p: Painter, color: string, eyes: string) => {
  p.solid(poly([11, 18], [21, 18], [20, 26], [12, 26]), color, 2.4)
    .solid(oval(16, 14, 9, 8), color, 7)
    .solid(oval(12.4, 15, 2.5, 2.7), eyes, 2.4)
    .solid(oval(19.6, 15, 2.5, 2.7), eyes, 2.4)
    .solid(poly([16, 17.4], [17.4, 20.4], [14.6, 20.4]), eyes, 1);
  for (const x of [14, 16, 18]) p.texture(line(x, 23, x, 26, 0.9), (_x, _y, tone) => shade(tone, -0.6));
};

const eye = (p: Painter, iris: string, pupil: string) =>
  p.solid(poly([3.5, 16], [10, 10], [16, 8.6], [22, 10], [28.5, 16], [22, 22], [16, 23.4], [10, 22]), "#efe9f7", 5).solid(oval(16, 16, 5.4), iris, 4, "gloss").solid(oval(16, 16, 2.3), pupil, 2.3).dots("#ffffff", [14, 13], [15, 13]);

const target = (p: Painter, color: string) => {
  p.solid(ring(16, 16, 9.5, 9.5, 2), color, 1.1);
  for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]] as const) p.solid(line(16 + dx * 6.5, 16 + dy * 6.5, 16 + dx * 13, 16 + dy * 13, 2), color, 1.1);
};

const axeHead = (p: Painter, main: string, accent: string) =>
  p.solid(line(8, 26, 21, 9, 2.4), "#8a5a36", 1.3).solid(poly([20, 7], [12, 4.5], [7.5, 9.5], [8.4, 15.5], [16.6, 14]), main, 3, "metal").solid(poly([20, 7], [26, 11], [27, 17.6], [22, 19], [16.6, 14]), accent, 3, "metal");

const crack = (p: Painter, color: string) => p.solid(line(16, 19, 11, 23, 2.2), color, 1).solid(line(11, 23, 6, 25, 2, 1), color, 1).solid(line(16, 19, 20, 24, 2.2), color, 1).solid(line(20, 24, 26, 26, 2, 1), color, 1);

const roots = (p: Painter, color: string) => {
  p.solid(line(5, 28, 9, 13, 5, 1.6), color, 2).solid(line(16, 29, 15, 6, 5.6, 1.6), color, 2.2).solid(line(27, 28, 22, 12, 5, 1.6), color, 2).solid(line(9, 20, 13.6, 16, 2.4, 1.2), color, 1).solid(line(23, 20, 18, 15, 2.4, 1.2), color, 1);
};

const shard = (p: Painter, x0: number, y0: number, x1: number, y1: number, width: number, color: string) => {
  const length = Math.hypot(x1 - x0, y1 - y0);
  const [ux, uy] = [(x1 - x0) / length, (y1 - y0) / length];
  const at = (t: number, side: number): [number, number] => [x0 + ux * length * t - uy * side, y0 + uy * length * t + ux * side];
  p.solid(poly(at(0, 0), at(0.25, width), at(1, 0), at(0.25, -width)), color, 2, "gloss");
};

const SPELLS: Record<string, [tile: string, main: string, accent: string, draw: Glyph]> = {
  exura: ["#2f8a5a", "#8af0b0", "#ffffff", (p, c) => cross(p, 16, 16, 9, c)],
  utevo_lux: ["#6b5a2a", "#ffe28a", "#ffffff", (p, c, a) => { star(p, 16, 16, 12, 5, 8, c); p.solid(oval(16, 16, 5), a, 4.6, "gloss"); }],
  utevo_gran_lux: ["#8a6418", "#ffd45a", "#ffffff", (p, c, a) => { star(p, 16, 16, 15, 7.4, 8, shade(c, -0.25), 0.39); star(p, 16, 16, 14, 7, 8, c); p.solid(oval(16, 16, 6.6), a, 6, "gloss"); }],
  utevo_vis_lux: ["#3a4c9a", "#bfe0ff", "#ffffff", (p, c, a) => { p.solid(ring(16, 16, 13, 13, 1.8), c, 0.9); star(p, 16, 16, 14.6, 4, 4, "#ffe28a"); star(p, 16, 16, 9.6, 3.6, 4, c, 0.785); p.solid(oval(16, 16, 5.4), a, 5, "gloss"); }],
  exura_heal: ["#2b8f7a", "#9ff5d6", "#ffffff", (p, c, a) => { cross(p, 14, 18, 9, c); star(p, 24, 8, 5, 1.6, 4, a); }],
  greater_heal: ["#a8701c", "#ffdf7a", "#ffffff", (p, c, a) => { p.solid(ring(16, 16, 12, 12, 2), c, 1); cross(p, 16, 16, 8, a); }],
  exura_sio: ["#25707a", "#ff8fa8", "#ffffff", (p, c, a) => { p.solid(heart(16, 16.4, 1.35), c, 6, "gloss"); cross(p, 16, 15.4, 4.4, a); }],
  exura_gran_sio: ["#1f6a86", "#ff9ab4", "#fff0a8", (p, c, a) => { p.solid(ring(16, 16, 13, 13, 1.8), a, 0.9); p.solid(heart(16, 16.6, 1.2), c, 6, "gloss"); cross(p, 16, 15.6, 4, "#ffffff"); }],
  exura_vis_sio: ["#7a4aa0", "#ffb3c8", "#ffe27a", (p, c, a) => { star(p, 16, 16, 14.4, 9, 10, a); p.solid(heart(16, 16.6, 1.15), c, 6, "gloss"); cross(p, 16, 15.6, 4, "#ffffff"); }],
  purity: ["#2a7f9a", "#bff2ff", "#ffffff", (p, c, a) => { p.solid(poly([16, 3], [24, 17], [22, 25], [16, 28], [10, 25], [8, 17]), c, 6, "gloss"); star(p, 16, 18, 5.4, 1.8, 4, a); }],
  bastion: ["#a8822a", "#ffe9a8", "#ffffff", (p, c, a) => { shield(p, 16, 16, 1.16, "#5b9cf0", c); cross(p, 16, 15, 5, a); }],
  glory: ["#b0581c", "#ffd45a", "#fff6d0", (p, c, a) => { star(p, 16, 16, 15, 6.4, 8, c); p.solid(line(16, 25, 16, 8, 3.4, 1.6), a, 2, "metal").solid(line(11.6, 21, 20.4, 21, 2.4), a, 1.4, "metal"); }],
  miracle: ["#6a5aa8", "#fff4c0", "#ffd45a", (p, c, a) => { for (const s of [1, -1]) for (let i = 0; i < 4; i += 1) p.solid(line(16 + s * 4, 20 - i, 16 + s * (14 - i * 1.6), 20 - i * 5, 4, 1.6), c, 2); p.solid(ring(16, 6, 5, 2.4, 1.8), a, 1); p.solid(heart(16, 19, 0.8), "#ff8fa8", 4, "gloss"); }],
  harmony: ["#2f8a5a", "#8af0b0", "#ffffff", (p, c, a) => { cross(p, 16, 11, 6, a); cross(p, 8.6, 22, 5, c); cross(p, 23.4, 22, 5, c); }],
  springtime: ["#3f7a34", "#b7f07a", "#ffa3cc", (p, c, a) => { p.solid(line(16, 28, 16, 12, 2.2), "#6fae4a", 1.1); leaf(p, 16, 20, 5, 12, 4.4, c); leaf(p, 16, 18, 27, 10, 4.4, c); for (let i = 0; i < 5; i += 1) p.solid(oval(16 + Math.cos(i * 1.257) * 4, 8 + Math.sin(i * 1.257) * 4, 3), a, 2.4); p.solid(oval(16, 8, 2.4), "#ffe27a", 2); }],
  recall: ["#2a4f9a", "#9fd0ff", "#ffe27a", (p, c, a) => { p.solid(ring(16, 16, 13, 13, 2.6), c, 2, "gloss"); p.solid(poly([16, 7], [25, 16], [7, 16]), a, 2).solid(poly([10, 16], [22, 16], [22, 24], [10, 24]), c, 2); }],
  exeta_res: ["#9a4418", "#ffb84a", "#fff0c0", (p, c, a) => { star(p, 16, 16, 13, 7.5, 8, c); p.solid(line(16, 9, 16, 17.6, 3.6, 2.6), a, 1.6).solid(oval(16, 22, 2), a, 2); }],
  regrowth: ["#3f7a34", "#9be86a", "#d8ff9a", (p, c, a) => { p.solid(line(16, 28, 16, 14, 2.2), "#6fae4a", 1.1); leaf(p, 16, 17, 5, 8, 4.4, c); leaf(p, 16, 15, 27, 5, 4.8, a); }],
  renew: ["#1f7a70", "#8ff5d0", "#ffffff", (p, c, a) => { p.solid(arc(16, 16, 10.5, 3.6, 0.3, 2.9), c, 1.8, "gloss").solid(arc(16, 16, 10.5, 3.6, 3.45, 6.05), c, 1.8, "gloss"); cross(p, 16, 16, 5.6, a); }],
  salvation: ["#b07a18", "#ffe27a", "#ffffff", (p, c, a) => { for (const s of [1, -1]) for (let i = 0; i < 4; i += 1) p.solid(line(16 + s * 5, 19 - i, 16 + s * (14 - i * 1.6), 21 - i * 5, 4, 1.6), a, 2); p.solid(ring(16, 6, 5, 2.4, 1.8), c, 1); cross(p, 16, 18, 7.5, c); }],
  bloom: ["#7a3a62", "#ffa3cc", "#ffe27a", (p, c, a) => { for (let i = 0; i < 6; i += 1) p.solid(oval(16 + Math.cos((i / 6) * TAU) * 6.6, 16 + Math.sin((i / 6) * TAU) * 6.6, 4.8), c, 4); p.solid(oval(16, 16, 4), a, 3.4, "gloss"); }],
  shield_slam: ["#8a3a34", "#5b9cf0", "#ffe08a", (p, c, a) => { star(p, 22, 10, 9, 3.6, 7, a); shield(p, 13, 18, 0.92, c, "#d5dee8"); }],
  guard: ["#28559c", "#6fb0ff", "#e8eef5", (p, c, a) => shield(p, 16, 16, 1.18, c, a)],
  iron_wall: ["#47566a", "#c3cfdb", "#8d9bad", (p, c, a) => { for (let r = 0; r < 3; r += 1) for (let i = 0; i < 3; i += 1) { const x = 4 + i * 8 + (r % 2) * 4 - 1; p.solid(poly([x, 6 + r * 7], [x + 7, 6 + r * 7], [x + 7, 12 + r * 7], [x, 12 + r * 7]), i % 2 ? a : c, 2, "metal"); } }],
  magic_shield: ["#33308c", "#9aa6ff", "#e6e9ff", (p, c, a) => { p.solid(ring(16, 16, 12, 12, 2.4), c, 1.2, "gloss").solid(ring(16, 16, 7.6, 7.6, 1.6), c, 0.9); star(p, 16, 16, 6, 2.2, 4, a); }],
  ward: ["#9a7420", "#fff0b0", "#ffd45a", (p, c, a) => { shield(p, 16, 16.4, 1.1, a, "#ffffff"); cross(p, 16, 15.6, 5, c); }],
  heavy_strike: ["#7d3f1c", "#dfe7ef", "#a9b7c6", (p, c, a) => axeHead(p, c, a)],
  reckless_swing: ["#96461a", "#ffb46a", "#fff3dc", (p, c, a) => { p.solid(arc(8, 24, 21, 5, 4.7, 0.1), c, 2.4).solid(arc(8, 24, 14.6, 4.4, 4.7, 0.1), a, 2.2).solid(arc(8, 24, 8.6, 3.6, 4.7, 0.1), c, 1.8); }],
  crushing_blow: ["#6e5518", "#cfd8e2", "#ffd45a", (p, c, a) => { star(p, 11, 23, 8, 3.4, 7, a); p.solid(line(26, 5, 15, 17, 2.4), "#8a5a36", 1.2).solid(oval(14, 18, 5.6), c, 4.6, "metal"); }],
  whirlwind: ["#4c6178", "#e6f0f8", "#9fb7cc", (p, c, a) => { for (const [r, w, t] of [[11.5, 4.4, 0], [7.4, 3.8, 2], [3.6, 3, 4]] as const) p.solid(arc(16, 16, r, w, t, t + 4.7), r > 8 ? a : c, 1.8); }],
  battle_cry: ["#a04a12", "#ffc04a", "#fff3cf", (p, c, a) => { p.solid(poly([4, 13], [9, 13], [18, 6], [18, 26], [9, 19], [4, 19]), c, 3, "metal").solid(arc(17, 16, 6.6, 2.6, 5.4, 0.9), a, 1.2).solid(arc(17, 16, 11, 2.8, 5.4, 0.9), a, 1.2); }],
  holy_strike: ["#a07a1c", "#fff6d8", "#ffe27a", (p, c, a) => { star(p, 16, 16, 14, 4, 8, a); blade(p, 16, 29, 16, 3, c, 4); }],
  earthshaker: ["#5e4028", "#c9a27a", "#ffb04a", (p, c, a) => { p.solid(poly([10, 4], [22, 4], [22, 13], [10, 13]), c, 3, "metal").solid(line(16, 13, 16, 18, 3), "#8a5a36", 1.4); crack(p, a); }],
  bleed: ["#6b1830", "#ff4a5e", "#ffb3bb", (p, c) => { p.solid(drop(16, 16.4, 1.3), c, 6, "gloss"); }],
  blood_thirst: ["#5a1024", "#f0405a", "#ffffff", (p, c, a) => { p.solid(drop(16, 22, 0.8), c, 4, "gloss"); for (const x of [8, 24]) p.solid(poly([x - 3.6, 5], [x + 3.6, 5], [x + (x < 16 ? 1.4 : -1.4), 18]), a, 2.2, "gloss"); p.solid(line(5, 5, 27, 5, 3), c, 1.4); }],
  execute: ["#4a0f22", "#e3ebf2", "#ff4a5e", (p, c, a) => { p.solid(line(16, 28, 16, 5, 2.4), "#6b3f28", 1.2).solid(poly([16, 5], [27, 4], [29, 13], [24, 18], [16, 14]), c, 3, "metal").solid(poly([16, 5], [5, 4], [3, 13], [8, 18], [16, 14]), c, 3, "metal").solid(drop(25, 24, 0.5), a, 2.4, "gloss"); }],
  rampage: ["#8c2410", "#ffd0a0", "#ff7a3c", (p, c, a) => { flame(p, 16, 30, 1.3, a, "#ffe27a"); blade(p, 6, 26, 25, 6, c, 3); blade(p, 26, 26, 7, 6, c, 3); }],
  fireball: ["#7c2418", "#ff7a30", "#fff0b0", (p, c, a) => { p.solid(poly([27, 3], [24, 14], [16, 25], [7, 16], [17, 8]), shade(c, -0.2), 5).solid(oval(12.5, 19.5, 8.4), c, 6, "gloss").solid(oval(11.8, 20, 4.6), a, 4); }],
  flame_wave: ["#8c2f14", "#ff8a3c", "#fff0b0", (p, c, a) => { flame(p, 7.5, 27, 0.8, c, a); flame(p, 24.5, 27, 0.8, c, a); flame(p, 16, 28, 1.15, c, a); }],
  meteor: ["#4a1a34", "#a8755a", "#ffb04a", (p, c, a) => { p.solid(poly([30, 2], [27, 14], [18, 26], [6, 14], [18, 5]), "#ff6a2c", 5).solid(poly([28, 4], [24, 13], [16, 22], [10, 16], [19, 8]), a, 4).solid(oval(11.6, 20.4, 8), c, 6).solid(oval(9, 19, 1.8), shade(c, -0.5), 1.8).solid(oval(14, 23, 2), shade(c, -0.5), 2).solid(oval(13.6, 17.6, 1.2), shade(c, -0.5), 1.2); }],
  furnace: ["#5a1c14", "#ff6a2c", "#ffe08a", (p, c, a) => { p.solid(poly([5, 28], [5, 12], [16, 3], [27, 12], [27, 28]), "#6a5a68", 4).solid(poly([9, 28], [9, 16], [16, 10], [23, 16], [23, 28]), "#1a0e12", 2); flame(p, 16, 28, 0.95, c, a); }],
  sunfall: ["#8c3a14", "#ffd84a", "#fff6cf", (p, c, a) => { star(p, 16, 16, 15, 9, 12, "#ff8a3c"); p.solid(oval(16, 16, 8.4), c, 6, "gloss").solid(oval(14.6, 14.4, 3), a, 3); }],
  static_spark: ["#3a3a74", "#ffe85c", "#ffffff", (p, c, a) => { bolt(p, 16, 16, 0.9, c); star(p, 8, 9, 4, 1.4, 4, a); star(p, 25, 23, 4, 1.4, 4, a); }],
  storm_eye: ["#2a2a5a", "#c39bff", "#ffffff", (p, c, a) => { p.solid(oval(16, 11, 12, 6), "#6f6a96", 5); bolt(p, 11, 21, 0.7, c); bolt(p, 21, 21, 0.7, c); p.solid(oval(16, 11, 3.4), a, 2); }],
  frostbite: ["#24608c", "#bfeaff", "#ffffff", (p, c, a) => { shard(p, 5, 29, 8, 16, 2.6, c); shard(p, 13, 29, 13, 13, 2.6, a); shard(p, 21, 29, 20, 15, 2.6, c); shard(p, 28, 29, 26, 18, 2.4, a); }],
  glacial_grip: ["#1c4a78", "#8fe3ff", "#ffffff", (p, c, a) => { star(p, 16, 16, 14, 3.4, 6, c); star(p, 16, 16, 8, 2.4, 6, a, 0.52); }],
  winter_crown: ["#2a4a8c", "#eaffff", "#8fe3ff", (p, c, a) => { p.solid(poly([5, 24], [5, 10], [10.5, 17], [16, 6], [21.5, 17], [27, 10], [27, 24]), c, 4, "gloss").solid(line(5, 26, 27, 26, 3.4), a, 1.6); }],
  energy_beam: ["#34309c", "#a9b4ff", "#ffffff", (p, c) => bolt(p, 16, 16, 1.2, c)],
  ice_spike: ["#24608c", "#a5ecff", "#ffffff", (p, c, a) => { shard(p, 7, 27, 9, 9, 3, c); shard(p, 25, 27, 22, 11, 3, c); shard(p, 16, 30, 16, 3, 4.6, a); }],
  chain_lightning: ["#4c4a14", "#ffe85c", "#ffffff", (p, c, a) => { bolt(p, 9, 16, 0.8, c); bolt(p, 23, 17, 0.8, c); bolt(p, 16, 15, 1.12, a); }],
  arcane_burst: ["#50308c", "#c79cff", "#ffffff", (p, c, a) => { star(p, 16, 16, 14, 5, 8, c); star(p, 16, 16, 7, 2.6, 8, a, 0.39); }],
  poison: ["#446e1e", "#d4f27a", "#2c4614", (p, c, a) => skull(p, c, a)],
  blind: ["#4a2c80", "#b78cf5", "#241040", (p, c, a) => { eye(p, c, a); p.solid(line(5, 27, 27, 5, 3.4), "#ff5a78", 1.6); }],
  life_drain: ["#6e1f58", "#ff5a8c", "#ffc2dc", (p, c, a) => { p.solid(heart(13.6, 18, 1.15), c, 5, "gloss").solid(arc(20, 11, 7.4, 3, 2.6, 0.6), a, 1.4); p.solid(oval(27, 14, 1.8), a, 1.8, "gloss"); }],
  shackles: ["#2f2450", "#a79bd6", "#e9e2ff", (p, c, a) => { for (const [x, y] of [[8, 9], [16, 13], [24, 17]]) p.solid(ring(x, y, 5.4, 4, 2), c, 1.4, "metal"); star(p, 16, 25, 5, 2, 6, a); }],
  fire_breath: ["#7c2418", "#ff8a3c", "#fff0b0", (p, c, a) => { p.solid(poly([3, 20], [14, 12], [29, 4], [26, 16], [30, 24], [14, 25]), c, 4).solid(poly([6, 20], [15, 15], [25, 10], [23, 17], [25, 21], [15, 22]), a, 3); }],
  ember_lance: ["#5a1c14", "#ff7a30", "#ffe08a", (p, c, a) => { p.solid(line(5, 27, 20, 12, 2.6), "#6b3f28", 1.2); flame(p, 21, 17, 0.62, c, a); p.solid(poly([29, 3], [24, 14], [18, 8]), c, 2.4, "gloss"); }],
  eruption: ["#5a1c14", "#ff6a2c", "#ffe27a", (p, c, a) => { p.solid(poly([3, 29], [12, 15], [20, 15], [29, 29]), "#6a5a68", 4); flame(p, 16, 18, 0.85, c, a); p.solid(line(16, 15, 14, 24, 3.4, 1.6), c, 1.4).solid(oval(7, 8, 2), c, 1.8).solid(oval(25, 7, 2.4), c, 2); }],
  volt_orb: ["#3a3a74", "#ffe85c", "#ffffff", (p, c, a) => { p.solid(ring(16, 16, 12, 12, 1.8), c, 1).solid(oval(16, 16, 8.4), "#8a7ae0", 6, "gloss"); bolt(p, 16, 16, 0.66, a); }],
  volt_lance: ["#34309c", "#ffe85c", "#ffffff", (p, c, a) => { p.solid(poly([29, 3], [16, 12], [19, 15], [3, 29], [13, 19], [10, 16]), c, 2.4, "gloss"); star(p, 26, 6, 5, 1.6, 4, a); }],
  tempest: ["#2a2a5a", "#ffe85c", "#c39bff", (p, c, a) => { p.solid(oval(10, 10, 7, 5), "#8f8ab8", 4).solid(oval(21, 9, 8.4, 6), "#a9a4cf", 5); bolt(p, 9, 22, 0.6, a); bolt(p, 17, 22, 0.78, c); bolt(p, 25, 21, 0.6, a); }],
  ice_orb: ["#24608c", "#a5ecff", "#ffffff", (p, c, a) => { p.solid(oval(16, 16, 11), c, 8, "gloss"); star(p, 16, 16, 9, 2, 6, a); }],
  ice_ray: ["#1c4a78", "#8fe3ff", "#ffffff", (p, c, a) => { p.solid(poly([2, 25], [27, 3], [30, 11], [6, 29]), c, 3, "gloss").solid(line(5, 26, 28, 7, 1.8), a, 1); star(p, 9, 9, 5, 1.6, 6, a); star(p, 25, 24, 5, 1.6, 6, a); }],
  avalanche: ["#2a4a78", "#eaffff", "#8fe3ff", (p, c, a) => { p.solid(poly([2, 29], [2, 7], [29, 29]), "#6f8cb8", 4); for (const [x, y, r] of [[9, 9, 4.6], [16, 15, 5.4], [24, 22, 6.2]] as const) p.solid(oval(x, y, r), c, r * 0.8); star(p, 25, 8, 5, 1.6, 6, a); }],
  flame_shield: ["#7c2418", "#ff7a30", "#fff0b0", (p, c, a) => { shield(p, 16, 16, 1.25, "#8c2f14", "#ffb04a"); flame(p, 16, 24, 0.82, c, a); }],
  storm_shield: ["#34309c", "#ffe85c", "#ffffff", (p, c) => { shield(p, 16, 16, 1.25, "#4a44a0", "#c39bff"); bolt(p, 16, 16, 0.78, c); }],
  ice_shield: ["#1c4a78", "#a5ecff", "#ffffff", (p, c, a) => { shield(p, 16, 16, 1.25, "#3a7fb0", c); star(p, 16, 16, 9, 2.2, 6, a); }],
  prism: ["#3a3466", "#dcd0ff", "#ffe27a", (p, c, a) => { p.solid(poly([16, 4], [27, 24], [5, 24]), c, 5, "gloss"); p.solid(line(3, 17, 12, 15, 1.4), "#ffffff", 1); p.solid(line(20, 14, 30, 10, 1.6), a, 1).solid(line(21, 17, 30, 17, 1.6), "#8fe3ff", 1).solid(line(22, 20, 30, 24, 1.6), "#ff8fa8", 1); }],
  prism_veil: ["#2f5a66", "#dcf6ff", "#ffe27a", (p, c, a) => { p.solid(ring(16, 16, 13, 13, 2), a, 1); p.solid(poly([16, 6], [24, 21], [8, 21]), c, 5, "gloss"); }],
  hex: ["#3e1f6b", "#c58aff", "#f0d8ff", (p, c, a) => { p.solid(ring(16, 16, 12.4, 12.4, 2), c, 1); star(p, 16, 16, 11, 4.4, 5, c); p.solid(oval(16, 16, 2.6), a, 2.4, "gloss"); }],
  death_strike: ["#2c1c44", "#cfd3ea", "#a45cf0", (p, c, a) => { p.solid(line(8, 28, 20, 6, 2.4), "#6e5a86", 1.2).solid(minus(oval(16, 15, 13.4, 12), oval(13, 19.4, 13.4, 12)), c, 2.6, "metal").solid(oval(20.4, 5.6, 2), a, 2, "gloss"); }],
  plague: ["#35521a", "#b4e04a", "#eaff9a", (p, c, a) => { for (const [x, y, r] of [[10, 18, 6.4], [21, 19, 7], [16, 12, 7]] as const) p.solid(oval(x, y, r), c, r * 0.8); for (const [x, y] of [[13, 13], [20, 17], [10, 20]] as const) p.solid(oval(x, y, 1.7), a, 1.7, "gloss"); p.solid(oval(16, 28, 1.5), c, 1.5).solid(oval(24, 28, 1.1), c, 1.1); }],
  divine_light: ["#a88422", "#ffeaa0", "#ffffff", (p, c, a) => { star(p, 16, 16, 14.4, 7.6, 12, c); p.solid(oval(16, 16, 6), a, 5, "gloss"); }],
  holy_bolt: ["#8c7a3a", "#fff4c0", "#ffffff", (p, c, a) => { p.solid(line(5, 27, 22, 10, 1.4, 6), c, 2.6, "gloss"); star(p, 22.6, 9.4, 8, 2.8, 4, a); }],
  judgement: ["#8c5a14", "#ffd45a", "#f4f7fa", (p, c, a) => { p.solid(line(16, 5, 16, 27, 2.4), c, 1.2, "metal").solid(line(5, 9, 27, 9, 2.2), c, 1.1, "metal").solid(line(10, 27, 22, 27, 2.8), c, 1.4, "metal"); for (const x of [7, 25]) p.solid(both(oval(x, 17, 5.2, 5.6), poly([0, 17], [32, 17], [32, 30], [0, 30])), a, 2.4, "metal").solid(line(x, 9, x - 3.6, 17, 1.2), c, 0.7).solid(line(x, 9, x + 3.6, 17, 1.2), c, 0.7); }],
  thorn_lash: ["#4a5a24", "#7fd05a", "#e4ffb0", (p, c, a) => { p.solid(arc(16, 27, 17, 4, 3.6, 5.9), c, 1.8).solid(arc(12, 8, 13, 3.6, 0.4, 2.2), c, 1.7); for (const [x, y, dx, dy] of [[9, 13, -3, -4], [16, 10, 0, -5], [23, 13, 3, -4], [18, 20, 1, 5], [11, 21, -2, 5]] as const) p.solid(line(x, y, x + dx, y + dy, 2.6, 0.8), a, 1.1); }],
  vine_grip: ["#2f5a34", "#6cc25a", "#c0f08a", (p, c, a) => { for (const y of [9, 16, 23]) p.solid(line(6, y + 2, 26, y - 2, 4), c, 2); p.solid(line(12, 4, 12, 28, 3), shade(c, -0.3), 1.5); leaf(p, 22, 14, 29, 8, 2.6, a); leaf(p, 9, 20, 3, 27, 2.6, a); }],
  wild_storm: ["#2f6a5a", "#dff7ea", "#9be86a", (p, c, a) => { p.solid(arc(15, 14, 9.6, 4, 2.6, 1.2), c, 1.7).solid(arc(17, 17, 4.8, 3, 5.6, 4.2), c, 1.4); leaf(p, 21, 27, 28, 21, 2.6, a); leaf(p, 4, 9, 10, 4, 2.4, a); leaf(p, 6, 27, 11, 23, 2, a); }],
  ancient_roots: ["#4f3a22", "#b98652", "#b7f07a", (p, c, a) => { roots(p, c); leaf(p, 15, 7, 21, 3, 2, a); }],
  shadow_strike: ["#3a2468", "#d9e0ee", "#a45cf0", (p, c, a) => { p.solid(arc(15, 17, 12, 5, 3.4, 0.4), a, 2.2); knife(p, 7, 26, 25, 6, c, a); }],
  envenom: ["#3a5a1c", "#c9d6c0", "#a8f04a", (p, c, a) => { knife(p, 6, 24, 24, 5, c, "#5f8a2c"); p.solid(drop(23, 20, 0.6), a, 3, "gloss").solid(oval(16, 25, 1.8), a, 1.8, "gloss"); }],
  expose_weakness: ["#7a2f1c", "#ff7a54", "#e8eef5", (p, c, a) => { target(p, c); knife(p, 27, 27, 15, 15, a, "#ffd45a"); }],
  shadow_veil: ["#241a44", "#6a4fb0", "#ffd45a", (p, c, a) => { p.solid(poly([16, 3], [24, 9], [27, 28], [5, 28], [8, 9]), c, 6).solid(oval(16, 14, 5.4, 6.4), "#140d26", 8).solid(oval(13.8, 14, 1.4, 1), a, 1.2, "gloss").solid(oval(18.2, 14, 1.4, 1), a, 1.2, "gloss"); }],
  smoke_bomb: ["#3c4354", "#aab3c4", "#ffb04a", (p, c, a) => { for (const [x, y, r] of [[9, 12, 5.6], [22, 11, 6.4], [15, 8, 5.6]] as const) p.solid(oval(x, y, r), c, r * 0.8); p.solid(oval(16, 21, 7), "#2b2f3c", 6, "gloss").solid(line(20, 16, 23, 12.6, 1.8), "#8a5a36", 0.9); star(p, 24, 11.6, 4.4, 1.6, 6, a); }],
  fan_of_knives: ["#44506a", "#e8eef5", "#ff9a5a", (p, c, a) => { for (const [x, y] of [[4, 13], [9, 6], [16, 3.4], [23, 6], [28, 13]] as const) knife(p, 16 + (x - 16) * 0.12, 27, x, y, c, a, 2.4); }],
  assassinate: ["#4a0f22", "#f3ead6", "#e3ebf2", (p, c, a) => { skull(p, c, "#3a1420"); knife(p, 28, 3, 13, 20, a, "#ff4a5e"); }],
  death_dance: ["#4c1f6e", "#e8dcff", "#ff5ac8", (p, c, a) => { p.solid(ring(16, 16, 12.6, 12.6, 1.8), a, 0.9); knife(p, 7, 26, 25, 6, c, a); knife(p, 25, 26, 7, 6, c, a); }],
  eagle_eye: ["#80641a", "#ffb82e", "#2a1a0c", (p, c, a) => { eye(p, c, a); p.solid(poly([2, 11], [16, 5], [30, 11], [30, 7], [16, 1.6], [2, 7]), "#8a5a36", 2); }],
  arrow_rain: ["#5e4426", "#e3ebf2", "#ffd45a", (p, c) => { for (const [x, y] of [[8, 4], [17, 7], [26, 3]] as const) arrow(p, x, y, x - 3, y + 15, "#c08a52", c, 0.95); }],
  double_shot: ["#2a626c", "#ffd98a", "#ffffff", (p, c) => { arrow(p, 5, 21, 19, 7, "#a8713f", c, 1); arrow(p, 13, 27, 27, 13, "#a8713f", c, 1); }],
  volley: ["#8a5a1c", "#ffe9a8", "#ffffff", (p, c) => { arrow(p, 4, 16, 17, 5, "#a8713f", c, 0.9); arrow(p, 6, 26, 25, 7, "#a8713f", c, 1.05); arrow(p, 16, 28, 27, 17, "#a8713f", c, 0.9); }],
  poison_arrow: ["#3f6420", "#b4f04a", "#eaff9a", (p, c, a) => { arrow(p, 6, 26, 21, 10, "#a8713f", c, 1.3); p.solid(drop(24, 22, 0.55), c, 2.6, "gloss").solid(oval(17, 26, 1.7), a, 1.7, "gloss"); }],
  explosive_arrow: ["#8a3416", "#ff8a3c", "#fff0b0", (p, c, a) => { star(p, 20, 12, 11.6, 6, 9, c); star(p, 20, 12, 6.6, 3.4, 9, a); arrow(p, 5, 27, 17.6, 14.6, "#6b3f28", "#e3ebf2", 1.1); }],
  prey_mark: ["#7a2f1c", "#ff7a54", "#ffd9c0", (p, c, a) => { target(p, c); p.solid(oval(16, 18.4, 3.4, 2.8), a, 2.6); for (const [x, y] of [[12, 14.4], [16, 12.8], [20, 14.4]] as const) p.solid(oval(x, y, 1.6, 1.9), a, 1.6); }],
  snare: ["#6b5222", "#cfd8e2", "#ffcf6a", (p, c, a) => { p.solid(ring(16, 21, 12, 6, 3), c, 1.4, "metal"); for (let i = 0; i < 6; i += 1) p.solid(poly([4 + i * 4.4, 18], [8 + i * 4.4, 18], [6 + i * 4.4, 9 + Math.abs(i - 2.5)]), c, 1.4, "metal"); p.solid(oval(16, 22, 3), a, 2.6, "gloss"); }],
};

// Levels 16 and 22 take up a figure the class already knows, in colours of their own.
for (const [id, from, tile, main, accent] of [
  ["living_rampart", "iron_wall", "#3a4a6a", "#dfe8f4", "#8fb4e8"],
  ["oath_hammer", "holy_strike", "#7a5a1c", "#ffe9a8", "#ffffff"],
  ["red_gale", "whirlwind", "#6a1424", "#ff8a8a", "#ffd0c0"],
  ["last_breath", "rampage", "#3a0f18", "#ff5a4a", "#ffe27a"],
  ["white_silence", "ice_spike", "#3f6a94", "#ffffff", "#cfeaff"],
  ["falling_star", "meteor", "#3a2468", "#d8c0ff", "#ffe27a"],
  ["black_bloom", "bloom", "#1f3a1c", "#8ac926", "#1a1030"],
  ["harvest", "life_drain", "#3a1030", "#ff7ac8", "#ffe0f4"],
  ["dawn_chorus", "renew", "#a8622c", "#ffd98a", "#ffffff"],
  ["noon_verdict", "divine_light", "#8a4a10", "#fff6c8", "#ffb03a"],
  ["hungry_grove", "ancient_roots", "#1f4a2c", "#6cc25a", "#ff8fa8"],
  ["mountain_wakes", "wild_storm", "#4a3422", "#d8a86a", "#ffe9c8"],
  ["widows_kiss", "envenom", "#241a44", "#c9b8f0", "#8ac926"],
  ["thousand_cuts", "fan_of_knives", "#5a1030", "#ffffff", "#ff7a9a"],
  ["comet_arrow", "explosive_arrow", "#1f2f5a", "#ffb03a", "#ffffff"],
  ["end_of_the_hunt", "prey_mark", "#3a1414", "#ffcf5a", "#ff4d3d"],
  ["mirror_wall", "magic_shield", "#3f4a5a", "#eaf4ff", "#8fd0ff"],
  ["bark_skin", "ward", "#3a2a1a", "#a87446", "#8ac926"],
  ["final_oath", "guard", "#6a4a10", "#ffe08a", "#ffffff"],
  ["guardian_light", "miracle", "#8a6a1c", "#fff6c8", "#ffb03a"],
  ["blood_price", "blood_thirst", "#4a0a14", "#ff3b4a", "#ffd0c0"],
  ["frenzy", "battle_cry", "#7a1a10", "#ff8a3c", "#ffe27a"],
  ["quick_hands", "fan_of_knives", "#2a3a4a", "#eaf4ff", "#7fe3ff"],
  ["inner_well", "harmony", "#143a5a", "#6ac4ff", "#eaffff"],
  ["unravel", "arcane_burst", "#5a1450", "#ff7ad8", "#ffe0f4"],
  ["dark_pact", "life_drain", "#24103a", "#a45cf0", "#ff5a6a"],
  ["bound_shade", "blind", "#1a1230", "#8a6fd0", "#b8ff5a"],
  ["absolution", "purity", "#2a5a5a", "#eaffff", "#7ff0c0"],
  ["grove_beast", "ancient_roots", "#2a4a1a", "#a8713f", "#ffd84a"],
  ["vanish", "smoke_bomb", "#1c1a3a", "#b7a7ff", "#ffffff"],
  ["hunting_hawk", "eagle_eye", "#5a3a14", "#ffcf5a", "#ffffff"],
  ["steady_aim", "prey_mark", "#2a4a2a", "#ffe27a", "#ff5a4a"],
] as const) SPELLS[id] = [tile, main, accent, SPELLS[from][3]];

export const SPELL_ART_IDS = Object.keys(SPELLS);

const cache = new Map<string, Pix>();

const MARK = [".###.", "#...#", "....#", "...#.", "..#..", "..#..", ".....", "..#.."];
const UNKNOWN = "???";

/** Stands for any spell the character has not learned: the picture is part of the reward. */
export const buildUnknownSpellIcon = () => buildSpellIcon(UNKNOWN);

export function buildSpellIcon(spellId: string): Pix {
  const known = cache.get(spellId);
  if (known) return known;
  const [tile, main, accent, draw] = (spellId === UNKNOWN ? null : SPELLS[spellId]) ?? ["#5c5470", "#cfc6df", "#ffffff", (p: Painter, c: string) => p.solid(oval(16, 16, 6), c, 5, "gloss")];
  const pix = new Pix(S, S);
  const inside = (x: number, y: number, inset: number) => {
    const [dx, dy] = [Math.min(x, S - 1 - x) - inset, Math.min(y, S - 1 - y) - inset];
    return dx >= 0 && dy >= 0 && dx + dy >= 2;
  };
  for (let y = 0; y < S; y += 1) {
    for (let x = 0; x < S; x += 1) {
      if (!inside(x, y, 0)) continue;
      if (!inside(x, y, 1)) pix.set(x, y, "#120c1b");
      else if (!inside(x, y, 2)) pix.set(x, y, shade(tile, x + y < S ? 0.34 : -0.5));
      else {
        // Three flat rings of light behind the figure.
        const glow = Math.hypot(x - 15.5, y - 14);
        pix.set(x, y, shade(tile, glow < 7 ? 0.1 : glow < 11 ? -0.12 : glow < 15 ? -0.32 : -0.5));
      }
    }
  }
  if (spellId === UNKNOWN) {
    for (let i = 0; i < 3; i += 1) {
      MARK.forEach((row, y) =>
        [...row].forEach((bit, x) => {
          if (bit !== "#") return;
          pix.set(5 + i * 8 + x, 12 + y, "#120c1b");
          pix.set(4 + i * 8 + x, 11 + y, y < 4 ? "#ffe9a8" : "#e0b04a");
        }),
      );
    }
    cache.set(spellId, pix);
    return pix;
  }
  const painter = new Painter(0.86);
  draw(painter, main, accent);
  painter.finish().data.forEach((color, i) => {
    const [x, y] = [i % S, Math.floor(i / S)];
    if (color && inside(x, y, 1)) pix.set(x, y, color);
  });
  cache.set(spellId, pix);
  return pix;
}
