import { DRAW2 } from "./artIcons2";
import { ARTS } from "../battle/arts";

/**
 * Painted pictures of the spells of the bar: one for each, drawn on a canvas of 96 dots the first time
 * it is shown. Measures go from 0 to 100, with the middle at 50, 50.
 */
type Dots = readonly (readonly [number, number])[];
type C = CanvasRenderingContext2D;

const SIZE = 96;
const TAU = Math.PI * 2;
const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const mix = (hex: string, to: number): string => `rgb(${rgb(hex).map((v) => Math.round(to > 0 ? v + (255 - v) * to : v * (1 + to))).join(",")})`;
const clear = (hex: string, a: number) => `rgba(${rgb(hex).join(",")},${a})`;

export class Brush {
  readonly c: C;
  readonly main: string;
  constructor(c: C, main: string) { this.c = c; this.main = main; }
  private trace(dots: Dots, round: boolean) {
    const { c } = this;
    c.beginPath();
    if (!round) dots.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    else dots.forEach((dot, i) => { const next = dots[(i + 1) % dots.length]; const [mx, my] = [(dot[0] + next[0]) / 2, (dot[1] + next[1]) / 2]; if (!i) { const last = dots[dots.length - 1]; c.moveTo((last[0] + dot[0]) / 2, (last[1] + dot[1]) / 2); } c.quadraticCurveTo(dot[0], dot[1], mx, my); });
    c.closePath();
  }
  /** A lit body with a dark rim and a halo of its colour. */
  body(dots: Dots, color = this.main, { round = false, halo = 10, rim = 2.4, shine = 0.6 } = {}) {
    const { c } = this;
    const xs = dots.map((d) => d[0]); const ys = dots.map((d) => d[1]);
    const [x0, y0, x1, y1] = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
    c.save();
    this.trace(dots, round);
    c.shadowColor = color; c.shadowBlur = halo; c.fillStyle = "#0c0712"; c.lineWidth = rim * 2; c.strokeStyle = "#0c0712"; c.lineJoin = "round"; c.stroke(); c.fill();
    c.shadowBlur = 0;
    const paint = c.createLinearGradient(x0, y0, x0 + (x1 - x0) * 0.55, y1);
    paint.addColorStop(0, mix(color, shine)); paint.addColorStop(0.42, color); paint.addColorStop(1, mix(color, -0.62));
    c.fillStyle = paint; c.fill(); c.clip();
    c.translate(1.4, 1.8); this.trace(dots, round); c.strokeStyle = "rgba(255,255,255,.5)"; c.lineWidth = 1.6; c.stroke();
    c.restore();
    return this;
  }
  disc(x: number, y: number, r: number, color = this.main, flat = 1, halo = 10) { return this.body(Array.from({ length: 14 }, (_, i) => [x + Math.cos((i / 14) * TAU) * r * 1.03, y + Math.sin((i / 14) * TAU) * r * flat * 1.03] as const), color, { round: true, halo }); }
  /** Soft light. */
  glow(x: number, y: number, r: number, color = this.main, a = 0.8) {
    const { c } = this; c.save(); c.globalCompositeOperation = "lighter";
    const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(255,255,255,${a})`); g.addColorStop(0.25, clear(color, a * 0.8)); g.addColorStop(1, clear(color, 0));
    c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); c.restore(); return this;
  }
  /** A line of light: wide and coloured outside, white inside. */
  ray(dots: Dots, w = 5, color = this.main, a = 1) {
    const { c } = this; c.save(); c.globalCompositeOperation = "lighter"; c.lineJoin = c.lineCap = "round"; c.globalAlpha = a;
    const go = () => { c.beginPath(); dots.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); };
    c.shadowColor = color; c.shadowBlur = 9; c.strokeStyle = clear(color, 0.55); c.lineWidth = w * 1.9; go(); c.shadowBlur = 0; c.strokeStyle = color; c.lineWidth = w; go(); c.strokeStyle = "rgba(255,255,255,.92)"; c.lineWidth = w * 0.42; go(); c.restore(); return this;
  }
  /** The bright moon left behind by a blade. */
  cut(cx: number, cy: number, r: number, from: number, to: number, w = 14, color = this.main) {
    const { c } = this; const side = (k: number) => Array.from({ length: 19 }, (_, i) => { const t = i / 18; const a = from + (to - from) * t; const rr = r + k * Math.sin(Math.PI * t ** 0.8); return [cx + Math.cos(a) * rr, cy + Math.sin(a) * rr] as const; });
    const moon = (k: number, fill: string, blur: number) => { c.save(); c.globalCompositeOperation = "lighter"; c.shadowColor = color; c.shadowBlur = blur; c.fillStyle = fill; this.trace([...side(k * 0.45), ...side(-k * 0.55).reverse()], false); c.fill(); c.restore(); };
    moon(w * 1.25, clear(color, 0.4), 12); moon(w, color, 6); moon(w * 0.45, "rgba(255,255,255,.95)", 2); return this;
  }
  hoop(x: number, y: number, r: number, w = 4, flat = 1, color = this.main, a = 1) { return this.ray(Array.from({ length: 41 }, (_, i) => [x + Math.cos((i / 40) * TAU) * r, y + Math.sin((i / 40) * TAU) * r * flat] as const), w, color, a); }
  sparks(n: number, seed: number, color = this.main, [cx, cy, r] = [50, 50, 44], big = 2.4) {
    const { c } = this; let v = seed * 9301 + 7; const rnd = () => (v = (v * 16807) % 2147483647) / 2147483647;
    c.save(); c.globalCompositeOperation = "lighter";
    for (let i = 0; i < n; i += 1) { const a = rnd() * TAU; const d = r * Math.sqrt(0.12 + rnd() * 0.88); const s = big * (0.35 + rnd() * 0.65); const [x, y] = [cx + Math.cos(a) * d, cy + Math.sin(a) * d]; c.fillStyle = clear(color, 0.4); c.beginPath(); c.arc(x, y, s * 1.9, 0, TAU); c.fill(); c.fillStyle = mix(color, 0.7); c.beginPath(); c.arc(x, y, s * 0.8, 0, TAU); c.fill(); }
    c.restore(); return this;
  }
  /** Moves, turns and sizes what `draw` paints around 0, 0. */
  at(x: number, y: number, k: number, turn: number, draw: (b: Brush) => void) { const { c } = this; c.save(); c.translate(x, y); c.rotate(turn); c.scale(k, k); draw(this); c.restore(); return this; }

  // Things
  flame(x: number, y: number, k = 1, color = this.main, turn = 0) {
    const shape: Dots = [[0, -40], [7, -24], [18, -20], [20, -2], [17, 14], [0, 20], [-17, 14], [-21, -2], [-14, -12], [-12, -26], [-5, -22]];
    return this.at(x, y, k, turn, (b) => { b.glow(0, 0, 36, color, 0.5).body(shape, color, { round: true, halo: 16 }).body(shape.map(([i, j]) => [i * 0.6, j * 0.62 + 5] as const), mix2(color, "#ffd45a"), { round: true, rim: 0, halo: 4 }).body(shape.map(([i, j]) => [i * 0.32, j * 0.34 + 9] as const), "#fff6cf", { round: true, rim: 0, halo: 4 }); });
  }
  drop(x: number, y: number, k = 1, color = this.main, turn = 0) { return this.at(x, y, k, turn, (b) => b.body([[0, -24], [5, -10], [13, 2], [12, 14], [0, 20], [-12, 14], [-13, 2], [-5, -10]], color, { round: true }).glow(-4, 4, 7, "#ffffff", 0.7)); }
  crystal(x: number, y: number, k = 1, turn = 0, color = this.main) { return this.at(x, y, k, turn, (b) => { b.body([[0, -34], [10, -18], [8, 16], [0, 24], [-8, 16], [-10, -18]], color, { shine: 0.85 }); const { c } = b; c.fillStyle = "rgba(255,255,255,.55)"; c.beginPath(); c.moveTo(0, -34); c.lineTo(-10, -18); c.lineTo(-3, -14); c.lineTo(-2, 18); c.lineTo(0, 24); c.lineTo(1, -14); c.fill(); }); }
  leaf(x: number, y: number, k = 1, turn = 0, color = this.main) { return this.at(x, y, k, turn, (b) => b.body([[0, -26], [11, -10], [11, 6], [0, 20], [-11, 6], [-11, -10]], color, { round: true, halo: 6 }).ray([[0, -18], [0, 22]], 1.2, mix2(color, "#ffffff"), 0.8)); }
  sword(x: number, y: number, k = 1, turn = 0, steel = "#cfdaea", hilt = "#e0b04a") { return this.at(x, y, k, turn, (b) => { b.body([[0, -44], [6, -34], [5, 14], [-5, 14], [-6, -34]], steel, { shine: 0.85 }).body([[-3, 18], [3, 18], [3, 34], [-3, 34]], "#6b3f28", { halo: 0 }).body([[-15, 13], [15, 13], [13, 19], [-13, 19]], hilt, { halo: 3 }).disc(0, 36, 4.4, hilt, 1, 2); const { c } = b; c.fillStyle = "rgba(20,24,44,.35)"; c.fillRect(-0.8, -34, 1.6, 46); }); }
  dagger(x: number, y: number, k = 1, turn = 0, steel = "#d9e0ee", grip = "#5a3f7a") { return this.at(x, y, k, turn, (b) => b.body([[0, -30], [6, -16], [5, 6], [-5, 6], [-6, -16]], steel, { shine: 0.85 }).body([[-2.6, 9], [2.6, 9], [3, 24], [-3, 24]], "#2a1d38", { halo: 0 }).body([[-10, 4], [10, 4], [7, 10], [-7, 10]], grip, { halo: 3 })); }
  axe(x: number, y: number, k = 1, turn = 0, steel = "#cfd8e6") { return this.at(x, y, k, turn, (b) => b.body([[-3, -34], [3, -34], [3.4, 40], [-3.4, 40]], "#8a5630", { halo: 2 }).body([[2, -26], [14, -34], [27, -36], [31, -18], [26, 0], [14, -5], [2, -10]], steel, { shine: 0.85 }).body([[-2, -26], [-12, -31], [-20, -18], [-12, -6], [-2, -10]], steel, { shine: 0.5 })); }
  hammer(x: number, y: number, k = 1, turn = 0, head = "#cfd8e6") { return this.at(x, y, k, turn, (b) => b.body([[-3.4, -14], [3.4, -14], [3.8, 40], [-3.8, 40]], "#8a5630", { halo: 2 }).body([[-24, -34], [24, -34], [27, -28], [27, -14], [24, -8], [-24, -8], [-27, -14], [-27, -28]], head, { shine: 0.75 }).body([[-6, -36], [6, -36], [6, -6], [-6, -6]], "#e0b04a", { halo: 2 })); }
  arrow(x: number, y: number, k = 1, turn = 0, head = "#e3ebf2", tail = "#ffffff") { return this.at(x, y, k, turn, (b) => b.body([[-1.8, -26], [1.8, -26], [1.8, 36], [-1.8, 36]], "#a9713f", { halo: 0, rim: 1.6 }).body([[0, -44], [9, -23], [0, -28], [-9, -23]], head, { shine: 0.8 }).body([[2, 22], [9, 30], [9, 42], [2, 36]], tail, { halo: 0, rim: 1.6 }).body([[-2, 22], [-9, 30], [-9, 42], [-2, 36]], tail, { halo: 0, rim: 1.6 })); }
  shield(x: number, y: number, k = 1, color = this.main, trim = "#e0b04a") { return this.at(x, y, k, 0, (b) => b.body([[0, -36], [14, -31], [30, -31], [30, 0], [22, 20], [0, 38], [-22, 20], [-30, 0], [-30, -31], [-14, -31]], trim, { shine: 0.7 }).body([[0, -28], [12, -24], [23, -24], [23, -1], [17, 15], [0, 29], [-17, 15], [-23, -1], [-23, -24], [-12, -24]], color, { halo: 0, rim: 1.4 })); }
  skull(x: number, y: number, k = 1, bone = "#e9e2f2", eye = this.main) { return this.at(x, y, k, 0, (b) => { b.body([[0, -28], [18, -24], [25, -8], [20, 8], [12, 12], [12, 24], [0, 26], [-12, 24], [-12, 12], [-20, 8], [-25, -8], [-18, -24]], bone, { round: true }); const { c } = b; c.fillStyle = "#120818"; for (const s of [-1, 1]) { c.beginPath(); c.ellipse(s * 9.5, -4, 6, 7, s * 0.2, 0, TAU); c.fill(); } c.beginPath(); c.moveTo(0, 4); c.lineTo(3.4, 11); c.lineTo(-3.4, 11); c.fill(); for (const i of [-6, -2, 2, 6]) c.fillRect(i - 0.7, 15, 1.4, 8); b.glow(-9.5, -3, 8, eye, 1).glow(9.5, -3, 8, eye, 1); }); }
  eye(x: number, y: number, k = 1, iris = this.main) { return this.at(x, y, k, 0, (b) => { b.body([[-36, 0], [-18, -17], [0, -22], [18, -17], [36, 0], [18, 17], [0, 22], [-18, 17]], "#f3ecff", { round: true }).disc(0, 0, 13, iris, 1, 8); const { c } = b; c.fillStyle = "#0c0712"; c.beginPath(); c.ellipse(0, 0, 4, 11, 0, 0, TAU); c.fill(); b.glow(-5, -6, 6, "#ffffff", 0.9); }); }
  ghost(x: number, y: number, k = 1, color = this.main) { return this.at(x, y, k, 0, (b) => { b.glow(0, 0, 40, color, 0.4).body([[0, -34], [19, -26], [22, 0], [26, 24], [17, 20], [11, 34], [2, 22], [-7, 36], [-13, 20], [-25, 26], [-22, 0], [-19, -26]], color, { round: true, halo: 18, shine: 0.85 }); const { c } = b; c.fillStyle = "#160c28"; for (const s of [-1, 1]) { c.beginPath(); c.ellipse(s * 8, -10, 4.6, 7, 0, 0, TAU); c.fill(); } c.beginPath(); c.ellipse(0, 6, 4, 6.5, 0, 0, TAU); c.fill(); }); }
  /** Head of a beast seen from ahead: pointed ears for a wolf, round for a bear. */
  beast(x: number, y: number, k: number, fur: string, eye: string, bear = false) { return this.at(x, y, k, 0, (b) => { if (bear) b.disc(-21, -24, 9, fur, 1, 4).disc(21, -24, 9, fur, 1, 4); b.body(bear ? [[0, -30], [22, -24], [30, -2], [22, 20], [0, 32], [-22, 20], [-30, -2], [-22, -24]] : [[-25, -40], [-12, -24], [12, -24], [25, -40], [28, -8], [20, 8], [9, 30], [0, 35], [-9, 30], [-20, 8], [-28, -8]], fur, { round: bear }).body(bear ? [[0, 2], [13, 6], [12, 22], [0, 28], [-12, 22], [-13, 6]] : [[0, -6], [8, 8], [6, 27], [0, 32], [-6, 27], [-8, 8]], mix2(fur, "#ffffff"), { round: true, halo: 0, rim: 1 }); const { c } = b; c.fillStyle = "#120818"; c.beginPath(); c.ellipse(0, bear ? 9 : 25, 5, 3.6, 0, 0, TAU); c.fill(); for (const s of [-1, 1]) { c.fillStyle = "#120818"; c.beginPath(); c.moveTo(s * 7, -4); c.lineTo(s * 19, -11); c.lineTo(s * 16, 0); c.fill(); b.glow(s * 13, -4, 7, eye, 1); } }); }
  hawk(x: number, y: number, k = 1, color = this.main) { return this.at(x, y, k, 0, (b) => { for (const s of [-1, 1]) b.body(([[2, -8], [16, -26], [40, -32], [34, -20], [37, -12], [28, -8], [29, 0], [19, 1], [10, 12], [2, 12]] as const).map(([i, j]) => [i * s, j] as const), mix2(color, "#8a5630"), { shine: 0.5 }); b.body([[-6, 12], [6, 12], [10, 32], [0, 28], [-10, 32]], mix2(color, "#6b3f28"), { halo: 3 }).body([[0, -24], [9, -14], [9, 8], [0, 22], [-9, 8], [-9, -14]], color, { round: true }).body([[-3.4, -14], [3.4, -14], [0, -4]], "#ffb02e", { halo: 0, rim: 1.2 }); const { c } = b; c.fillStyle = "#120818"; for (const s of [-1, 1]) { c.beginPath(); c.arc(s * 4.4, -16, 1.8, 0, TAU); c.fill(); } }); }
  rock(x: number, y: number, k = 1, color = "#8d7a68", turn = 0) { return this.at(x, y, k, turn, (b) => b.body([[-4, -20], [13, -17], [22, -2], [15, 16], [-6, 20], [-21, 9], [-19, -10]], color)); }
  cracks(x: number, y: number, k = 1, color = this.main) { const rays = [0.2, 1.1, 2.2, 3.4, 4.5, 5.5]; return this.at(x, y, k, 0, (b) => rays.forEach((a, i) => b.ray([[0, 0], [Math.cos(a) * 15, Math.sin(a) * 9], [Math.cos(a + 0.22) * 28, Math.sin(a + 0.22) * 15], [Math.cos(a - 0.06) * (38 + (i % 2) * 6), Math.sin(a - 0.06) * 21]], 3, color))); }
  bolt(dots: Dots, w = 6, color = this.main) { return this.ray(dots, w, color).ray([dots[1], [dots[1][0] + 14, dots[1][1] + 9], [dots[1][0] + 17, dots[1][1] + 20]], w * 0.4, color, 0.8); }
  sun(x: number, y: number, r: number, color = this.main, n = 12) { for (let i = 0; i < n; i += 1) { const a = (i / n) * TAU; const far = r * (i % 2 ? 1.75 : 2.3); this.body([[x + Math.cos(a - 0.16) * r * 1.15, y + Math.sin(a - 0.16) * r * 1.15], [x + Math.cos(a) * far, y + Math.sin(a) * far], [x + Math.cos(a + 0.16) * r * 1.15, y + Math.sin(a + 0.16) * r * 1.15]], color, { halo: 6, rim: 1 }); } return this.disc(x, y, r, color, 1, 16).glow(x, y, r * 1.5, "#fff6d8", 0.9); }
  cross(x: number, y: number, k = 1, color = this.main) { return this.at(x, y, k, 0, (b) => b.body([[-8, -28], [8, -28], [8, -8], [28, -8], [28, 8], [8, 8], [8, 28], [-8, 28], [-8, 8], [-28, 8], [-28, -8], [-8, -8]], color, { halo: 14, shine: 0.8 })); }
  star(x: number, y: number, r: number, color = this.main) { return this.body(Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * TAU - Math.PI / 2; const d = i % 2 ? r * 0.28 : r; return [x + Math.cos(a) * d, y + Math.sin(a) * d] as const; }), color, { halo: 12, rim: 1.2, shine: 0.9 }); }
  vine(dots: Dots, w = 6, color = "#4f8a36") { const { c } = this; c.save(); c.lineCap = c.lineJoin = "round"; for (const [width, ink] of [[w + 4, "#0c0712"], [w, mix(color, -0.25)], [w * 0.45, mix(color, 0.35)]] as const) { c.lineWidth = width; c.strokeStyle = ink; c.beginPath(); c.moveTo(dots[0][0], dots[0][1]); for (let i = 1; i < dots.length - 1; i += 1) c.quadraticCurveTo(dots[i][0], dots[i][1], (dots[i][0] + dots[i + 1][0]) / 2, (dots[i][1] + dots[i + 1][1]) / 2); c.lineTo(dots[dots.length - 1][0], dots[dots.length - 1][1]); c.stroke(); } c.restore(); return this; }
  thorn(x: number, y: number, turn: number, k = 1, color = "#cfe89a") { return this.at(x, y, k, turn, (b) => b.body([[-4, 4], [0, -13], [4, 4]], color, { halo: 2, rim: 1.4 })); }
  smoke(x: number, y: number, k: number, color = this.main, a = 0.75) { const { c } = this; c.save(); c.globalAlpha = a; for (const [i, j, r] of [[-20, 6, 14], [18, 8, 15], [-8, -8, 17], [10, -10, 14], [0, 10, 18]] as const) { const g = c.createRadialGradient(x + (i - 4) * k, y + (j - 5) * k, 0, x + i * k, y + j * k, r * k); g.addColorStop(0, mix(color, 0.45)); g.addColorStop(0.6, clear(color, 0.85)); g.addColorStop(1, clear(color, 0)); c.fillStyle = g; c.beginPath(); c.arc(x + i * k, y + j * k, r * k, 0, TAU); c.fill(); } c.restore(); return this; }
  boot(x: number, y: number, k = 1, color = "#a8703f") { return this.at(x, y, k, 0, (b) => b.body([[-14, -28], [8, -28], [8, 4], [24, 12], [26, 24], [-14, 24]], color).body([[-17, -31], [11, -31], [11, -22], [-17, -22]], mix2(color, "#ffffff"), { halo: 0 }).body([[-15, 23], [27, 23], [27, 28], [-15, 28]], "#3a2418", { halo: 0 })); }
  hood(x: number, y: number, k = 1, cloth = this.main, eye = "#ffffff") { return this.at(x, y, k, 0, (b) => { b.body([[0, -40], [22, -26], [28, 2], [36, 34], [-36, 34], [-28, 2], [-22, -26]], cloth, { round: true }); const { c } = b; c.fillStyle = "#0a0612"; c.beginPath(); c.ellipse(0, -1, 14, 18, 0, 0, TAU); c.fill(); b.ray([[-9, -2], [-4, 0]], 2.4, eye).ray([[9, -2], [4, 0]], 2.4, eye); }); }
  jaws(x: number, y: number, k = 1, steel = this.main) { return this.at(x, y, k, 0, (b) => { b.hoop(0, 8, 30, 2, 0.5, steel, 0.4); for (const s of [-1, 1]) { b.body([[-36, 6], [-24, 6 + s * 17], [0, 6 + s * 23], [24, 6 + s * 17], [36, 6], [22, 6 + s * 9], [0, 6 + s * 14], [-22, 6 + s * 9]], steel, { halo: 4 }); for (const i of [-18, -6, 6, 18]) b.body([[i - 4, 6 + s * 12], [i, 6 - s * 1], [i + 4, 6 + s * 12]], "#f3f6fa", { halo: 0, rim: 1.2 }); } }); }
  scythe(x: number, y: number, k = 1, turn = 0, steel = "#dfe3f4") { return this.at(x, y, k, turn, (b) => b.body([[-3, -34], [3, -34], [4, 42], [-2, 42]], "#5a3b52", { halo: 2 }).body([[4, -38], [-10, -40], [-28, -32], [-40, -12], [-24, -24], [-8, -28], [4, -26]], steel, { shine: 0.85 })); }
  horn(x: number, y: number, k = 1, color = "#f0dcb0") { return this.at(x, y, k, 0, (b) => b.body([[-32, 18], [-12, 20], [8, 8], [22, -10], [28, -26], [6, -28], [-4, -10], [-16, 4], [-34, 10]], color).body([[3, -30], [30, -30], [30, -22], [3, -22]], "#e0b04a", { halo: 3 }).body([[-20, 8], [-14, 4], [-9, 19], [-15, 20]], "#e0b04a", { halo: 0 })); }
  heart(x: number, y: number, k = 1, color = this.main) { return this.at(x, y, k, 0, (b) => b.body([[0, -10], [8, -26], [26, -26], [30, -6], [16, 14], [0, 32], [-16, 14], [-30, -6], [-26, -26], [-8, -26]], color, { round: true, halo: 14, shine: 0.75 }).glow(-12, -13, 9, "#ffffff", 0.7)); }
}
function mix2(a: string, b: string): string { const [p, q] = [rgb(a), rgb(b)]; return `#${p.map((v, i) => Math.round((v + q[i]) / 2).toString(16).padStart(2, "0")).join("")}`; }
/** Several of the same thing in a ring. */
export const around = (n: number, r: number, draw: (x: number, y: number, a: number, i: number) => void, start = -Math.PI / 2, cx = 50, cy = 50) => { for (let i = 0; i < n; i += 1) { const a = start + (i / n) * TAU; draw(cx + Math.cos(a) * r, cy + Math.sin(a) * r, a, i); } };
const Q = Math.PI / 4;

const DRAW: Record<string, (b: Brush) => void> = {
  ...DRAW2,
  // Guardian
  guardian_00: (b) => b.cracks(50, 76, 0.9).hammer(47, 44, 0.98, 0.5, "#e6d6a8").glow(66, 24, 20, "#ffd45a", 0.6).sparks(9, 3),
  guardian_01: (b) => b.glow(50, 44, 46, "#fff0a8", 0.7).sword(50, 48, 1.02, 0, "#fff3c4").sparks(12, 5),
  guardian_02: (b) => b.sword(38, 58, 0.8, -Q).cut(38, 66, 42, -1.9, 0.35, 17),
  guardian_10: (b) => { b.cracks(50, 66, 1.05).rock(28, 42, 0.7, "#a5764a").rock(70, 36, 0.85, "#b98652", 0.6).rock(50, 24, 0.5, "#8d6a48", 1).hoop(50, 68, 38, 3, 0.36); },
  guardian_11: (b) => { b.glow(50, 82, 54, "#ffe08a", 0.6); for (let i = -3; i <= 3; i += 1) b.ray([[50 + i * 5, 80], [50 + i * 14, 18 + Math.abs(i) * 6]], 4.5, "#ffe08a", 0.75); b.sun(50, 80, 14); },
  guardian_12: (b) => { b.horn(48, 50, 1.1).cut(62, 30, 22, -1.6, 0.2, 7).cut(62, 30, 34, -1.5, 0.1, 7); },
  guardian_20: (b) => b.hoop(50, 50, 40, 3, 1, "#8fb4ff", 0.6).shield(50, 50, 0.92, "#5b86e8").star(50, 47, 17, "#ffffff"),
  guardian_21: (b) => { for (const y of [28, 44, 60, 74]) b.ray([[6, y], [38 + (y % 3) * 6, y]], 3, "#ffd45a", 0.6); b.shield(62, 50, 0.85, "#d8a83a", "#fff0c0").glow(86, 50, 22, "#ffd45a", 0.9); },
  guardian_22: (b) => { b.shield(44, 52, 0.85, "#8a5fd0", "#d8c4ff").ray([[92, 14], [64, 40], [94, 58]], 5, "#c39bff").glow(63, 41, 20, "#c39bff", 1); },
  guardian_30: (b) => { for (const [x, y] of [[20, 76], [44, 76], [68, 76], [32, 60], [56, 60], [80, 60], [20, 44], [44, 44], [68, 44]]) b.body([[x - 11, y - 7], [x + 11, y - 7], [x + 11, y + 7], [x - 11, y + 7]], "#7e96c4", { halo: 2, rim: 1.4 }); b.shield(50, 44, 0.78, "#bfe0ff").cross(50, 42, 0.5, "#ffffff"); },
  guardian_31: (b) => b.glow(50, 78, 40, "#ffe27a", 0.9).ray([[50, -6], [50, 78]], 24, "#ffe27a").hoop(50, 80, 30, 4, 0.34).sparks(10, 8),
  guardian_32: (b) => { b.cracks(50, 74, 1.1, "#ffb05a"); for (const [x, y, k, t] of [[50, 40, 1.15, 0], [22, 54, 0.7, 0.8], [79, 54, 0.75, 2]] as const) b.body([[x - 13 * k, y + 32 * k], [x - 5 * k, y - 26 * k], [x + 6 * k, y - 30 * k], [x + 14 * k, y + 32 * k]], "#b07a44").rock(x + 16 * k, y - 30 * k, 0.24 * k + 0.08, "#c9873f", t); },
  // Berserker
  berserker_00: (b) => { for (const x of [-15, 0, 15]) b.ray([[70 + x, 10], [52 + x, 44], [28 + x, 86]], 5, "#ff4a5e"); b.drop(76, 72, 0.7, "#e01f3a").drop(56, 84, 0.42, "#e01f3a"); },
  berserker_01: (b) => b.cut(50, 50, 38, 2.3, 4.6, 12, "#ffffff").cut(50, 50, 38, 5.4, 7.7, 12, "#8fa8c8").axe(48, 50, 0.86, 0.7),
  berserker_02: (b) => b.axe(34, 60, 0.75, -0.5).cut(34, 70, 48, -2, 0.25, 22, "#ff8a5a"),
  berserker_10: (b) => { b.ray([[6, 88], [94, 12]], 9, "#ff2f4a").body([[16, 74], [48, 42], [88, 14], [60, 56], [26, 82]], "#a80f2a", { round: true }).ray([[14, 82], [90, 14]], 3, "#ffb0b8").sparks(10, 4, "#ff4a5e"); },
  berserker_11: (b) => { b.beast(42, 54, 0.95, "#c47a36", "#ff3b2a", true); for (const r of [40, 52]) b.cut(46, 54, r, -0.7, 0.7, 7, "#ffb03a"); },
  berserker_12: (b) => { b.cut(50, 50, 30, 0, 2.9, 14, "#ffd0c0").cut(50, 50, 30, 3.14, 6.04, 14, "#ff8a7a").axe(50, 50, 0.52, 0.8); },
  berserker_20: (b) => b.heart(50, 50, 1.05, "#d81f38").dagger(56, 34, 0.95, 3.6, "#f0f3fa", "#e0b04a").drop(40, 86, 0.42, "#ff3b4a"),
  berserker_21: (b) => { b.cut(48, 70, 44, 3.3, 5.9, 12, "#ff7a3c").cracks(78, 78, 0.6, "#ff7a3c").at(72, 46, 0.8, 2.6, (k) => k.axe(0, 0, 0.9, 0)); },
  berserker_22: (b) => { for (const [x, y, t] of [[30, 34, -0.7], [44, 40, -0.4], [58, 46, -0.1], [72, 52, 0.2]] as const) b.at(x, y + 4, 0.72, t, (k) => k.axe(0, 0, 0.9, 0, x > 60 ? "#ffe9a0" : "#a88a3a")); b.ray([[8, 84], [64, 84]], 3, "#ffd84a", 0.7).ray([[18, 92], [84, 92]], 2, "#ffd84a", 0.6); },
  berserker_30: (b) => b.flame(50, 58, 1.35, "#ff4a1c").skull(50, 58, 0.88, "#ffe9d0", "#ff2a1a"),
  berserker_31: (b) => { b.glow(50, 84, 34, "#b3123a", 0.7).axe(46, 44, 1.02, 2.75, "#f0c4cc").skull(74, 76, 0.44, "#f3ecf4", "#ff2f4a").ray([[22, 90], [60, 90]], 3, "#ff2f4a"); },
  berserker_32: (b) => { [[50, 78, 14], [50, 62, 22], [50, 45, 30], [50, 27, 38]].forEach(([x, y, r], i) => b.hoop(x + (i % 2 ? 4 : -3), y, r, 5, 0.3, i % 2 ? "#ff5a5a" : "#ffb0a0")); b.sparks(12, 9, "#ff8a8a"); },
  // Elemental
  elemental_00: (b) => b.flame(56, 46, 1.15, "#ff6a1c", 0.75).disc(42, 60, 16, "#ff8a2c", 1, 20).glow(40, 58, 18, "#ffe08a", 1),
  elemental_01: (b) => { b.bolt([[8, 26], [30, 40], [26, 52], [50, 48]], 5).bolt([[50, 48], [64, 26], [70, 38], [88, 20]], 5).ray([[50, 48], [60, 66], [72, 62], [84, 82]], 5); for (const [x, y] of [[50, 48], [88, 20], [84, 82]]) b.disc(x, y, 7, "#fff3a0", 1, 14); },
  elemental_02: (b) => b.glow(50, 50, 40, "#8fe3ff", 0.5).crystal(50, 52, 1.3, Q, "#6fd0ff").sparks(12, 6),
  elemental_10: (b) => { for (const [x, y, k, t] of [[74, 26, 0.75, 0.6], [80, 52, 0.8, 1.35], [68, 76, 0.75, 2.1], [48, 34, 0.6, 0.7], [52, 60, 0.7, 1.6]] as const) b.flame(x, y, k, "#ff7a2c", t); b.glow(20, 60, 30, "#ffd45a", 0.9); },
  elemental_11: (b) => b.glow(50, 50, 40, "#ffe85c", 0.5).bolt([[64, 2], [36, 46], [58, 48], [30, 98]], 12, "#ffe03a"),
  elemental_12: (b) => { b.smoke(50, 26, 1, "#a9cfe8", 0.95); for (const [x, y, r] of [[26, 58, 9], [52, 66, 12], [76, 56, 9], [38, 84, 8], [68, 86, 9]]) for (let i = 0; i < 3; i += 1) { const a = (i / 3) * Math.PI; b.ray([[x - Math.cos(a) * r, y - Math.sin(a) * r], [x + Math.cos(a) * r, y + Math.sin(a) * r]], 2, "#d8f4ff"); } },
  elemental_20: (b) => { b.glow(50, 74, 46, "#ff5a1c", 0.7).disc(50, 78, 36, "#5a1e10", 0.36, 6); for (const [x, y, k] of [[26, 68, 0.55], [74, 68, 0.6], [40, 60, 0.75], [60, 62, 0.8], [50, 76, 0.6]]) b.flame(x, y, k, "#ff5a1c"); },
  elemental_21: (b) => { b.hoop(26, 62, 15, 3, 0.6, "#8a6ad8", 0.7).ray([[26, 62], [44, 34], [54, 50], [74, 34]], 4, "#c39bff").star(74, 34, 25, "#e8d8ff").sparks(12, 12, "#c39bff"); },
  elemental_22: (b) => { around(6, 28, (x, y, a) => b.crystal(x, 50 + (y - 50) * 0.75 + 6, 0.62, a + Math.PI / 2, "#8fdcff"), 0.3); b.glow(50, 56, 22, "#eaffff", 0.9); },
  elemental_30: (b) => b.flame(66, 32, 1.35, "#ff5722", 0.85).rock(36, 64, 1.15, "#8a4630").glow(28, 72, 18, "#ff9a3c", 0.9).ray([[24, 58], [36, 66], [32, 78]], 2, "#ffb05a"),
  elemental_31: (b) => { b.smoke(50, 24, 1.25, "#6a54a8", 1); for (const x of [24, 52, 78]) b.ray([[x, 34], [x - 8, 56], [x + 3, 58], [x - 6, 92]], 4.5, "#c9a5ff"); b.hoop(50, 92, 36, 2, 0.16); },
  elemental_32: (b) => { b.body([[4, 92], [16, 52], [34, 26], [60, 12], [84, 22], [88, 40], [74, 34], [64, 44], [74, 62], [94, 92]], "#9fdcf4", { round: true, shine: 0.9 }).crystal(28, 70, 0.6, 0.4, "#dff8ff").crystal(54, 76, 0.7, -0.2, "#c4efff").sparks(16, 7, "#ffffff"); },
  // Curse
  curse_00: (b) => { b.glow(50, 50, 40, "#8ade5a", 0.4).drop(50, 50, 1.5, "#6ac23a").at(50, 58, 0.5, 0, (k) => k.skull(0, 0, 0.8, "#e4ffd0", "#2a7a1a")); },
  curse_01: (b) => { b.heart(70, 34, 0.62, "#d1306a"); for (const k of [-9, 0, 9]) b.ray([[62, 42 + k], [46, 50 + k * 1.4], [38, 68 + k * 0.6], [20, 78]], 3, "#d14fa8"); b.disc(20, 78, 11, "#7a2a68", 1, 16).glow(20, 78, 18, "#ff9ade", 0.9); },
  curse_02: (b) => { b.hoop(50, 50, 38, 3, 1, "#c58aff").eye(50, 50, 0.85, "#a03aff"); around(3, 38, (x, y) => b.star(x, y, 9, "#e8d0ff")); },
  curse_10: (b) => { around(5, 32, (x, y, _a, i) => { b.ray([[50, 50], [x, y]], 2.5, "#b4e04a", 0.7).disc(x, y, 9 + (i % 2) * 2, "#8fc02a", 1, 8); }); b.skull(50, 50, 0.7, "#f0ffd0", "#5a9a1a"); },
  curse_11: (b) => { around(7, 40, (x, y, a) => b.ray([[x, y], [50 + Math.cos(a + 0.7) * 24, 50 + Math.sin(a + 0.7) * 24], [50, 50]], 3.2, "#ff5a8c")); b.disc(50, 50, 13, "#c02a5a", 1, 20).glow(50, 50, 18, "#ffd0e0", 1); },
  curse_12: (b) => { const { c } = b; for (const t of [Q, -Q]) b.at(50, 50, 1, t, () => { for (let i = -3; i <= 3; i += 1) { c.save(); c.translate(i * 14, 0); c.scale(1, i % 2 ? 0.45 : 1); b.hoop(0, 0, 8, 3, 0.75, "#a79bd6"); c.restore(); } }); b.disc(50, 50, 10, "#7a5ad0", 1, 18); },
  curse_20: (b) => b.glow(50, 50, 48, "#b89aff", 0.9).hoop(50, 50, 28, 6, 1, "#d8c4ff").disc(50, 50, 27, "#1c1030", 1, 0).glow(70, 32, 15, "#ffffff", 1),
  curse_21: (b) => { b.at(50, 50, 1, 0, () => { const p = Array.from({ length: 6 }, (_, i) => { const a = -Math.PI / 2 + ((i * 2) / 5) * TAU; return [50 + Math.cos(a) * 36, 50 + Math.sin(a) * 36] as const; }).map(([x, y]) => [x - 50, y - 50] as const); b.ray(p, 3, "#ff3b4a").hoop(0, 0, 38, 3, 1, "#ff5a6a"); }); b.drop(50, 50, 0.85, "#e01f3a"); },
  curse_22: (b) => b.ghost(50, 50, 1.12, "#7fa8f4"),
  curse_30: (b) => { b.glow(50, 50, 50, "#ff7ad8", 0.8); around(9, 36, (x, y, a, i) => b.at(x, y, i % 2 ? 0.55 : 0.38, a + Math.PI / 2, (k) => k.drop(0, 0, 1, i % 2 ? "#8ade5a" : "#ff7ad8"))); b.star(50, 50, 24, "#ffe0f6"); },
  curse_31: (b) => b.cut(54, 60, 42, 3, 5.6, 18, "#b8a5ff").scythe(56, 54, 1.02, 0.35),
  curse_32: (b) => b.ghost(24, 58, 0.62, "#7f98e0").ghost(76, 58, 0.62, "#7f98e0").ghost(50, 46, 0.85, "#c4d6ff"),
  // Classic healer
  classic_00: (b) => { b.sun(50, 50, 15, "#ffe9a0", 8).sparks(10, 2); },
  classic_01: (b) => { b.ray([[4, 90], [96, 10]], 12, "#ffeaa0").star(34, 64, 15, "#ffffff").star(68, 34, 20, "#fff6d8"); },
  classic_02: (b) => { b.body([[47, 16], [53, 16], [53, 82], [47, 82]], "#e0b04a").body([[14, 26], [86, 26], [86, 32], [14, 32]], "#ffd45a").body([[32, 80], [68, 80], [72, 88], [28, 88]], "#e0b04a"); for (const x of [20, 80]) b.ray([[x, 32], [x - 10, 56]], 1.4, "#ffe9b0").ray([[x, 32], [x + 10, 56]], 1.4, "#ffe9b0").body([[x - 15, 55], [x + 15, 55], [x + 9, 66], [x - 9, 66]], "#ffd45a"); b.glow(50, 26, 20, "#ffd45a", 0.9); },
  classic_10: (b) => b.hoop(50, 50, 40, 3, 1, "#ffeaa0", 0.6).hoop(50, 50, 29, 6, 1, "#ffd45a").cross(50, 50, 0.62, "#ffffff"),
  classic_11: (b) => { b.hoop(50, 64, 40, 5, 0.45, "#ffe08a").hoop(50, 64, 26, 3, 0.45, "#ffe08a"); for (const [x, y] of [[22, 62], [78, 62], [50, 78], [50, 50]]) b.ray([[x, y], [x, y - 32]], 3, "#fff0b0", 0.8); b.star(50, 62, 12, "#ffffff"); },
  classic_12: (b) => { for (const x of [22, 50, 78]) b.ray([[x + 12, 0], [x, 74]], x === 50 ? 10 : 6, "#fff6d8", 0.9).glow(x, 78, 20, "#ffe9a0", 0.9); },
  classic_20: (b) => { for (const s of [-1, 1]) b.body(([[2, 8], [12, -14], [36, -34], [34, -18], [42, -10], [32, -4], [34, 8], [20, 10], [8, 26]] as const).map(([i, j]) => [50 + i * s, 48 + j] as const), "#ff8a3c", { shine: 0.8, halo: 14 }); b.body([[50, 20], [58, 34], [56, 60], [64, 90], [50, 76], [36, 90], [44, 60], [42, 34]], "#ffcf5a", { round: true }).glow(50, 40, 20, "#fff0c0", 0.8); },
  classic_21: (b) => b.shield(50, 52, 0.98, "#fff0c4", "#ffb83a").sun(50, 48, 8, "#ffd45a", 8),
  classic_22: (b) => { b.drop(50, 50, 1.45, "#5fdcb0").hoop(50, 62, 40, 2.5, 0.35, "#b0ffe4", 0.8).star(74, 24, 13, "#ffffff").star(24, 34, 8, "#dffff2"); },
  classic_30: (b) => { b.glow(50, 50, 52, "#fff6d8", 0.9); for (const s of [-1, 1]) for (const [a, l] of [[-0.5, 40], [-0.15, 38], [0.25, 30]] as const) b.at(50 + s * 9, 50, 1, s * (Math.PI / 2 + a), (k) => k.body([[-5, 0], [-7, -l * 0.6], [0, -l], [7, -l * 0.6], [5, 0]], "#f4efe0", { round: true, halo: 6, shine: 0.9 })); b.cross(50, 50, 0.72, "#ffd45a"); },
  classic_31: (b) => { b.glow(50, 56, 44, "#ffd98a", 0.6); for (const x of [22, 78]) b.body([[x - 6, 36], [x + 6, 36], [x + 6, 84], [x - 6, 84]], "#f0e2bc").body([[x - 9, 30], [x + 9, 30], [x + 9, 36], [x - 9, 36]], "#ffd98a"); b.body([[8, 30], [50, 8], [92, 30]], "#ffd98a").body([[10, 84], [90, 84], [90, 92], [10, 92]], "#e8cf98").cross(50, 58, 0.6, "#ffffff"); },
  classic_32: (b) => b.sun(50, 50, 21, "#ffb03a", 16),
  // Naturalist
  naturalist_00: (b) => { b.vine([[12, 92], [10, 50], [50, 62], [84, 50], [66, 14], [40, 24]], 8); for (const [x, y, t] of [[14, 62, -1.4], [34, 50, 0], [58, 66, 3], [78, 44, 1.5], [66, 20, 0.6]] as const) b.thorn(x, y, t, 1.1); b.leaf(36, 26, 0.6, -1.2, "#8fe05a"); },
  naturalist_01: (b) => { b.body([[42, 92], [40, 40], [50, 14], [60, 40], [58, 92]], "#9a7a58", { round: true }); for (const y of [34, 52, 70]) b.vine([[28, y + 8], [50, y - 4], [74, y + 4], [62, y + 16]], 7, "#58a23e"); b.leaf(76, 32, 0.6, 0.9, "#7fd05a").leaf(24, 58, 0.6, -0.9, "#7fd05a"); },
  naturalist_02: (b) => { b.disc(50, 64, 19, "#d89038", 0.84, 14); for (const [x, y] of [[22, 44], [39, 27], [61, 27], [78, 44]]) b.disc(x, y, 9, "#ffb85a", 1.2, 10); },
  naturalist_10: (b) => { for (const [y, r] of [[30, 16], [54, 20]]) b.cut(66, y, r, -2.2, 1.9, 9, "#9be8c0").ray([[8, y - r + 1], [62, y - r + 1]], 5, "#9be8c0", 0.9); b.ray([[14, 78], [84, 78]], 5, "#c4f8de", 0.9).leaf(28, 64, 0.5, 1.2, "#7fd05a").leaf(82, 84, 0.45, 2, "#7fd05a"); },
  naturalist_11: (b) => { for (const [x, t, h] of [[24, -0.2, 0.8], [50, 0, 1.15], [76, 0.2, 0.85]] as const) b.at(x, 92, h, t, (k) => k.vine([[-8, 0], [-12, -30], [10, -44], [4, -66]], 9, "#a87446").vine([[8, 0], [14, -22], [-8, -36], [-10, -54]], 6, "#8a5a34")); b.disc(50, 90, 38, "#5a3b24", 0.24, 0); },
  naturalist_12: (b) => { b.disc(50, 84, 40, "#4a7a34", 0.24, 10); for (const [x, y, k] of [[28, 50, 0.8], [72, 50, 0.8], [50, 42, 1.1]]) { b.body([[x - 4 * k, y + 16 * k], [x + 4 * k, y + 16 * k], [x + 5 * k, y + 40 * k], [x - 5 * k, y + 40 * k]], "#7a5230", { halo: 0 }).disc(x, y, 21 * k, "#5fb04a", 1.05, 8).glow(x - 6 * k, y - 8 * k, 14 * k, "#c4f08a", 0.5); } b.sparks(8, 3, "#d8ff8a"); },
  naturalist_20: (b) => { b.shield(50, 52, 0.95, "#a87446", "#6b4526"); for (const [x, y, t] of [[50, 14, 0], [18, 26, -0.8], [82, 26, 0.8], [18, 58, -1.7], [82, 58, 1.7]] as const) b.thorn(x, y, t, 1.3, "#f0d8a0"); b.vine([[34, 38], [46, 50], [38, 66], [50, 76]], 3, "#6b4526").vine([[62, 34], [54, 48], [64, 60]], 3, "#6b4526"); },
  naturalist_21: (b) => { b.glow(50, 44, 44, "#a0f08a", 0.6).vine([[50, 86], [48, 66], [52, 52], [50, 44]], 6, "#6cc25a").leaf(33, 36, 0.95, -0.9, "#8fe86a").leaf(67, 34, 1.05, 0.85, "#7fd85a").disc(50, 86, 22, "#6b4526", 0.4, 0); },
  naturalist_22: (b) => b.beast(50, 52, 1.2, "#8a5a34", "#ffcf5a", true),
  naturalist_30: (b) => { around(6, 23, (x, y, a) => b.at(x, y, 1, a + Math.PI / 2, (k) => k.body([[0, -20], [13, -8], [10, 10], [0, 16], [-10, 10], [-13, -8]], "#ff8fa8", { round: true, shine: 0.8 }))); b.disc(50, 50, 12, "#ffd45a", 1, 12).leaf(16, 84, 0.6, -2.3, "#7fd05a").leaf(84, 84, 0.6, 2.3, "#7fd05a"); },
  naturalist_31: (b) => { for (const [x, y, k, t] of [[20, 40, 1.2, -0.7], [80, 40, 1.2, 0.7], [34, 24, 1.1, -0.3], [66, 24, 1.1, 0.3], [18, 72, 1, -1.4], [82, 72, 1, 1.4]] as const) b.leaf(x, y, k, t, "#2f8a3c"); b.disc(50, 58, 21, "#0c1a10", 1, 0).ray([[40, 54], [46, 57]], 3, "#ffe03a").ray([[60, 54], [54, 57]], 3, "#ffe03a"); },
  naturalist_32: (b) => b.beast(23, 44, 0.6, "#7c8698", "#8fe3ff").beast(77, 44, 0.6, "#7c8698", "#8fe3ff").beast(50, 58, 0.92, "#b4becd", "#ffd45a"),
  // Assassin
  assassin_00: (b) => b.dagger(46, 46, 1.25, 0.75, "#a8e86a", "#3f7a2a").drop(28, 78, 0.55, "#8ade3a").drop(50, 86, 0.4, "#8ade3a").sparks(8, 4),
  assassin_01: (b) => b.ray([[2, 50], [40, 50]], 5, "#d9e0ee", 0.7).dagger(54, 50, 1.35, Math.PI / 2).glow(92, 50, 20, "#ffffff", 0.9),
  assassin_02: (b) => { for (const t of [-1, -0.5, 0, 0.5, 1]) b.at(50, 92, 1, t, (k) => k.dagger(0, -48, 0.95, 0)); },
  assassin_10: (b) => { b.smoke(50, 58, 1.45, "#6fae22", 1).disc(50, 74, 13, "#3a4430", 1, 6).ray([[56, 63], [64, 54]], 2, "#ffd45a").glow(65, 53, 10, "#ffd45a", 1).sparks(8, 5); },
  assassin_11: (b) => { around(4, 24, (x, y, a) => b.dagger(x, y, 0.75, a + Math.PI * 0.72, "#e4dcf4")); b.cut(50, 50, 40, 0.2, 1.5, 9).cut(50, 50, 40, 2.3, 3.6, 9).cut(50, 50, 40, 4.4, 5.7, 9); },
  assassin_12: (b) => { b.ray([[8, 80], [34, 22], [58, 74], [86, 22]], 4, "#ffd45a"); for (const [x, y] of [[34, 22], [58, 74]]) b.star(x, y, 13, "#fff0b0"); b.dagger(82, 30, 0.75, 0.45); },
  assassin_20: (b) => { for (const y of [36, 54, 72]) b.ray([[56, y], [94, y]], 3.4, "#8fe3ff", 0.75); b.at(42, 50, 1.08, -0.18, (k) => k.at(0, 0, 1, 0, () => { b.c.scale(-1, 1); b.boot(0, 0, 1, "#4a6a9a"); })); },
  assassin_21: (b) => { b.glow(50, 52, 46, "#a45cf0", 0.5).hood(50, 50, 1.02, "#4a2a7a", "#e07aff").dagger(80, 70, 0.7, 0.5, "#e4c4ff"); },
  assassin_22: (b) => { b.c.save(); b.c.globalAlpha = 0.5; b.hood(50, 46, 1, "#5a48a0", "#ffffff"); b.c.restore(); b.smoke(50, 78, 1.35, "#7a68c4", 0.95).sparks(10, 6, "#c4b8ff"); },
  assassin_30: (b) => { around(6, 35, (x, y) => b.ray([[50, 50], [x, y]], 2, "#b4f04a", 0.6).skull(x, y, 0.34, "#e8ffc0", "#3a8a1a")); b.disc(50, 50, 13, "#7ab82a", 1, 18).glow(50, 50, 16, "#f0ffb0", 0.8); },
  assassin_31: (b) => { b.cut(50, 50, 32, 2.6, 4.1, 12, "#ff4a5e").cut(50, 50, 32, 5.7, 7.2, 12, "#ff4a5e").dagger(38, 50, 1.15, 0.6, "#ffd8dc", "#a01f34").dagger(62, 50, 1.15, -0.6, "#ffd8dc", "#a01f34").drop(50, 88, 0.45, "#ff2f4a"); },
  assassin_32: (b) => { around(5, 34, (x, y, a) => b.ray([[x, y], [50 - Math.cos(a) * 34 + Math.sin(a) * 12, 50 - Math.sin(a) * 34 - Math.cos(a) * 12]], 3.6, "#ff5ac8")); b.hood(50, 54, 0.5, "#7a1f5a", "#ffd0f0"); },
  // Hunter
  hunter_00: (b) => b.hoop(50, 50, 33, 3, 1, "#ff6a4a", 0.6).hoop(50, 50, 18, 3, 1, "#ff6a4a", 0.6).arrow(50, 50, 1.02, Q, "#ffe9b0", "#e04a3a"),
  hunter_01: (b) => { b.arrow(50, 50, 1.05, Q, "#ff9a5a", "#8a4a2a"); for (const [x, y, t] of [[64, 27, -1], [74, 38, 2.6], [56, 36, -1], [66, 47, 2.6]] as const) b.thorn(x, y, t, 0.8, "#ffc49a"); b.drop(84, 74, 0.5, "#ff4a3a").drop(66, 84, 0.38, "#ff4a3a"); },
  hunter_02: (b) => { for (const t of [-0.55, 0.55, 0]) b.at(50, 96, 1, t, (k) => k.arrow(0, -48, 0.95, 0, "#ffe9a8", "#d8a83a")); },
  hunter_10: (b) => { b.ray([[4, 50], [70, 50]], 6, "#dfe8f4", 0.8); for (const x of [26, 50, 74]) b.hoop(x, 50, 24 - x / 9, 3, 1.5, "#8fb4d8", 0.8); b.arrow(54, 50, 0.98, Math.PI / 2, "#ffffff", "#8fb4d8"); },
  hunter_11: (b) => { b.arrow(34, 34, 0.75, Math.PI - Q, "#ffb05a", "#c44a2a").flame(62, 66, 0.95, "#ff6a1c"); around(7, 30, (x, y, a) => b.ray([[62 + Math.cos(a) * 16, 62 + Math.sin(a) * 16], [x + 12, y + 12]], 3, "#ffb05a")); },
  hunter_12: (b) => { for (const [x, y, k] of [[22, 34, 0.6], [44, 24, 0.55], [66, 38, 0.62], [84, 26, 0.5], [36, 66, 0.62], [62, 72, 0.66]]) b.arrow(x, y, k, Math.PI + 0.3, "#e3ebf2", "#6a8ab0"); },
  hunter_20: (b) => { b.cut(46, 74, 36, 3.5, 6, 9, "#9fe8ff").body([[4, 66], [22, 52], [22, 80]], "#9fe8ff").at(66, 48, 0.95, 0.15, (k) => k.boot(0, 0, 1, "#8a5a34")); },
  hunter_21: (b) => b.jaws(50, 48, 1.18, "#a9b6c6"),
  hunter_22: (b) => b.hawk(50, 48, 1.12, "#e8b45a"),
  hunter_30: (b) => { b.eye(50, 50, 1.05, "#ff7a54"); b.hoop(50, 50, 30, 2.5, 1, "#ff7a54").ray([[50, 6], [50, 24]], 3, "#ffb09a").ray([[50, 76], [50, 94]], 3, "#ffb09a").ray([[4, 50], [16, 50]], 3, "#ffb09a").ray([[84, 50], [96, 50]], 3, "#ffb09a"); },
  hunter_31: (b) => { b.sun(50, 54, 17, "#ffc83a", 14).body([[-2, 62], [22, 50], [42, 64], [64, 48], [102, 66], [102, 104], [-2, 104]], "#4a5a7a", { halo: 0 }).body([[-2, 80], [30, 70], [62, 82], [102, 74], [102, 104], [-2, 104]], "#2c3850", { halo: 0 }); },
  hunter_32: (b) => { b.smoke(50, 22, 1.3, "#5a7298", 1); for (const [x, y] of [[20, 62], [40, 76], [60, 60], [80, 74]]) b.ray([[x + 4, y - 30], [x, y]], 2, "#bcd0e8", 0.7).arrow(x, y, 0.5, Math.PI + 0.12, "#ffffff", "#7fa0c8"); },
  vita: (b) => b.heart(50, 52, 1.2, "#3fc46a").cross(50, 50, 0.55, "#ffffff").sparks(8, 11, "#a0ffb8"),
};

export const PAINTED = Object.keys(DRAW);
const cache = new Map<string, string>();
/** Address of the picture of a spell. */
export function paintArt(id: string): string | null {
  if (typeof document === "undefined" || !DRAW[id]) return null;
  const old = cache.get(id);
  if (old) return old;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SIZE;
  const c = canvas.getContext("2d");
  if (!c) return null;
  c.scale(SIZE / 100, SIZE / 100);
  const color = ARTS[id].color;
  c.beginPath(); c.roundRect(0, 0, 100, 100, 14); c.clip();
  const back = c.createRadialGradient(50, 44, 4, 50, 50, 74);
  back.addColorStop(0, mix(color, -0.5)); back.addColorStop(0.55, mix(color, -0.76)); back.addColorStop(1, "#0b0711");
  c.fillStyle = back; c.fillRect(0, 0, 100, 100);
  c.save(); c.globalAlpha = 0.1; c.fillStyle = color; c.translate(50, 48);
  for (let i = 0; i < 9; i += 1) { c.rotate(TAU / 9); c.beginPath(); c.moveTo(0, 0); c.lineTo(90, -9); c.lineTo(90, 11); c.fill(); }
  c.restore();
  DRAW[id](new Brush(c, color));
  c.globalCompositeOperation = "source-over";
  const edge = c.createLinearGradient(0, 0, 0, 100);
  edge.addColorStop(0, mix(color, 0.45)); edge.addColorStop(0.5, mix(color, -0.35)); edge.addColorStop(1, mix(color, -0.7));
  c.strokeStyle = "#07040b"; c.lineWidth = 7; c.beginPath(); c.roundRect(0, 0, 100, 100, 14); c.stroke();
  c.strokeStyle = edge; c.lineWidth = 2.6; c.beginPath(); c.roundRect(4, 4, 92, 92, 11); c.stroke();
  const url = canvas.toDataURL("image/png");
  cache.set(id, url);
  return url;
}
