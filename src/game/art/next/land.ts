import { blend, Figure, rand, ramp } from "./brush";
import { BRASS, INK, IRON, LEATHER, LINEN, RED, WOOD } from "./folk";

/** The world in the grown-up palette: worn stone, dry earth, dark leaves. */
export const T = 24;
const LEAF = ramp("0e2014 1c4020 327030 58983c 94c050");
const NEEDLE = ramp("0a1c18 14382a 22603e 40845a 70ac70");
const BARK = ramp("140e0c 30221a 4e3a2a 70563c 947654");
const DEAD = ramp("120e10 2c2422 483c34 685a4c 8c7e6a");
const ROCK = ramp("16161c 34363e 565a62 7e828a aaaeb0");
const ROOFS = { red: ramp("1e0c10 4c1c1c 7c3228 a4503a c47c58"), blue: ramp("10141e 24344c 3c5472 5c7a98 8ca8be") };

/** Soft noise from 0 to 1. */
function cloud(x: number, y: number, size: number, seed: number): number {
  const [u, v] = [x / size, y / size];
  const [i, j] = [Math.floor(u), Math.floor(v)];
  const ease = (t: number) => t * t * (3 - 2 * t);
  const [a, b] = [ease(u - i), ease(v - j)];
  return (rand(i, j, seed) * (1 - a) + rand(i + 1, j, seed) * a) * (1 - b) + (rand(i, j + 1, seed) * (1 - a) + rand(i + 1, j + 1, seed) * a) * b;
}

/** An old broadleaf: a leaning trunk that forks, and heavy boughs with gaps between them. */
export function oak(seed = 0, sway = 0): Figure {
  const f = new Figure(66, 78).squeeze(0.72, 0.68, 33, 75);
  f.limb(33, 72, 32, 52, 5, 3.8, BARK).limb(32, 53, 20, 38, 3, 2, BARK).limb(33, 53, 45, 36, 3, 2, BARK);
  for (const [x, tx] of [[30, 23], [36, 43], [33, 34]]) f.limb(x, 71, tx, 75, 2.4, 0.7, BARK);
  for (let i = 0; i < 9; i += 1) f.rect(29 + rand(i, seed) * 8, 54 + i * 2, 1, 3, BARK[i % 2]);
  const boughs = [[33, 17, 15, 11], [17, 27, 13, 10], [49, 26, 13, 10], [33, 31, 14, 10], [23, 41, 11, 7.4], [44, 41, 11.4, 7.6]];
  for (const [bx, by, rx, ry] of boughs) {
    const dx = sway * (1 - by / 70) * 1.3;
    for (let i = 0; i < 17; i += 1) {
      const a = rand(i, bx, seed) * Math.PI * 2;
      const r = Math.sqrt(rand(i, by, seed + 1)) * 0.86;
      // From the far side to the near one, so the lit clumps end up on top
      const [ox, oy] = [Math.cos(a) * r, Math.sin(a) * r * 0.6 + (0.7 - i / 12)];
      const bias = -ox * 0.26 - oy * 0.34 - (by - 27) * 0.008 - (bx - 33) * 0.006 - 0.06;
      f.ball(bx + dx + ox * rx, by + oy * ry, 4.4, 3.4, LEAF, { bias, gloss: bias > 0.2, turn: a });
    }
    for (let i = 0; i < 26; i += 1) {
      const [x, y] = [Math.round(bx + dx + (rand(i, bx, seed + 7) - 0.5) * rx * 1.9), Math.round(by + (rand(i, by, seed + 8) - 0.5) * ry * 1.7)];
      const tone = LEAF.indexOf(f.see(x, y));
      if (tone > 0) { f.dot(x, y, LEAF[Math.min(4, tone + 1)]); f.dot(x + 1, y + 1, LEAF[Math.max(0, tone - 1)]); }
    }
  }
  return f.outline(INK);
}

export function spruce(seed = 0, sway = 0): Figure {
  const f = new Figure(52, 88).squeeze(0.72, 0.62, 26, 84);
  f.limb(26, 70, 26, 83, 2.8, 3.6, BARK); f.rect(27, 74, 1, 9, BARK[0]);
  for (let tier = 8; tier >= 0; tier -= 1) {
    const top = 5 + tier * 7.8;
    const half = 4.6 + tier * 2.2;
    const dx = sway * (1 - tier / 9) * 1.5;
    const n = 5 + tier;
    for (let i = 0; i < n; i += 1) {
      const k = (i * 2) % n;
      const u = (k / (n - 1) - 0.5) * 2 + (rand(k, tier, seed) - 0.5) * 0.16;
      f.limb(26 + dx + u * 2, top + 2, 26 + dx + u * half, top + 12 - Math.abs(u) * 2.4 + (rand(tier, k, seed) - 0.5) * 4, 2.6, 0.5, NEEDLE, { bias: -u * 0.34 - tier * 0.02 - 0.05 + (rand(k, tier, seed + 4) - 0.5) * 0.24 });
    }
  }
  f.limb(26 + sway * 1.5, 2, 26 + sway * 1.5, 9, 0.6, 2, NEEDLE);
  return f.outline(INK);
}

export function deadTree(seed = 0): Figure {
  const f = new Figure(58, 72).squeeze(0.72, 0.68, 29, 69);
  const grow = (x: number, y: number, a: number, long: number, r: number, depth: number) => {
    const [tx, ty] = [x + Math.cos(a) * long, y + Math.sin(a) * long];
    if (depth > 0) for (const [k, turn] of [[1, 0.42], [2, -0.5]] as const) grow(tx, ty, a + turn + (rand(k, depth, seed + (x | 0)) - 0.5) * 0.5, long * (0.66 + rand(depth, k, seed) * 0.16), r * 0.62, depth - 1);
    f.limb(x, y, tx, ty, r, r * 0.66, DEAD, { bias: Math.cos(a) > 0.2 ? -0.1 : 0.04 });
  };
  grow(29, 66, -1.62 + (seed % 3 - 1) * 0.12, 19, 4.6, 4);
  for (const [x, tx, ty] of [[27, 19, 69], [31, 40, 69], [29, 30, 70]]) f.limb(x, 65, tx, ty, 2.4, 0.6, DEAD);
  f.ball(28, 55, 1.6, 2.4, ramp("08080a 100c0e 181214 241c1c 30282a"), { seam: false });
  for (let i = 0; i < 6; i += 1) f.rect(26 + rand(i, seed) * 6, 48 + i * 3, 1, 3, DEAD[i % 2]);
  return f.outline(INK);
}

export function boulder(s: number, seed = 0): Figure {
  const f = new Figure(40, 32).squeeze(0.85, 0.85, 20, 29);
  const p = (x: number, y: number) => [20 + x * s, 29 + y * s] as const;
  f.flat([p(-15, 0), p(-14, -8), p(-8, -17), p(2, -21), p(11, -15), p(15, -5), p(14, 0)], ROCK, { bias: -0.02 });
  f.flat([p(-14, -8), p(-8, -17), p(2, -21), p(4, -14), p(-5, -9)], ROCK, { bias: 0.36, gloss: false, seam: false });
  f.flat([p(2, -21), p(11, -15), p(15, -5), p(14, 0), p(7, 0), p(4, -14)], ROCK, { bias: -0.46, seam: false });
  for (const [x, y, x2, y2] of [[-5, -9, -2, 0], [4, -14, 1, -7], [-11, -9, -12, -3]]) for (let t = 0; t <= 1; t += 0.06) f.dot(...p(x + (x2 - x) * t + Math.sin(t * 9) * 0.8, y + (y2 - y) * t), ROCK[0]);
  for (let i = 0; i < 14; i += 1) { const [x, y] = p(-12 + rand(i, seed) * 22, -2 - rand(seed, i) * 14); if (f.see(Math.round(x), Math.round(y)) !== -1) f.dot(x, y, i % 3 ? ROCK[3] : 0x4c5a34); }
  return f.outline(INK);
}

/** Timber and plaster over a stone foot, with a worn roof. */
export function cottage(color: keyof typeof ROOFS): Figure {
  const f = new Figure(84, 98).squeeze(0.68, 0.64, 42, 96);
  const roof = ROOFS[color];
  const [l, r, floor] = [10, 74, 94];
  for (let y = 46; y < floor; y += 1) for (let x = l; x < r; x += 1) { const n = cloud(x, y, 5, 3) + (y - 46) * -0.004; f.dot(x, y, n > 0.62 ? LINEN[3] : n > 0.3 ? LINEN[2] : LINEN[1]); }
  f.rect(l, 46, r - l, 7, 0x50443c); f.row(l, 53, r - l, 0x74685c);
  for (let row = 0; row < 3; row += 1) for (let x = l - (row % 2) * 4; x < r; x += 9) for (let i = 0; i < 9; i += 1) for (let j = 0; j < 5; j += 1) if (x + i >= l && x + i < r) f.dot(x + i, 79 + row * 5 + j, i === 8 || j === 4 ? ROCK[0] : i === 0 || j === 0 ? ROCK[3] : ROCK[rand(x, row) > 0.6 ? 1 : 2]);
  const beam = (x0: number, y0: number, x1: number, y1: number) => f.limb(x0, y0, x1, y1, 1.8, 1.8, WOOD, { bias: -0.05 });
  beam(l + 1, 48, l + 1, 92); beam(r - 2, 48, r - 2, 92); beam(31, 50, 31, 92); beam(53, 50, 53, 92); beam(l, 77, 30, 77); beam(54, 77, r, 77);
  // Door
  f.rect(33, 58, 19, 36, 0x181010); f.ball(42.5, 64, 8.6, 8, WOOD, { seam: false, bias: -0.2 }); f.rect(34, 64, 17, 30, WOOD[2]);
  for (const x of [34, 38, 42, 46]) { f.rect(x, 58, 1, 36, WOOD[1]); f.rect(x + 1, 62, 1, 30, WOOD[3]); }
  for (const y of [66, 84]) { f.rect(34, y, 14, 2, IRON[1]); f.row(34, y, 14, IRON[3]); } f.rect(47, 75, 2, 3, BRASS[3]);
  f.rect(32, 93, 21, 3, ROCK[3]); f.row(32, 95, 21, ROCK[1]);
  for (const x of [15, 58]) {
    f.rect(x, 58, 12, 14, WOOD[0]); f.rect(x + 1, 59, 10, 12, 0xd89838); f.rect(x + 1, 59, 10, 4, 0xa8642c); f.rect(x + 3, 63, 5, 5, 0xf4cc70);
    f.rect(x + 5, 59, 1, 12, WOOD[1]); f.rect(x + 1, 65, 10, 1, WOOD[1]); f.rect(x - 1, 72, 14, 2, WOOD[3]); f.row(x - 1, 73, 14, WOOD[0]);
  }
  f.rect(57, 4, 12, 20, ROCK[2]); for (let j = 0; j < 5; j += 1) for (let i = 0; i < 3; i += 1) { f.rect(57 + i * 4 + (j % 2) * 2, 5 + j * 4, 3, 3, ROCK[(i + j) % 3 === 0 ? 1 : 3]); } f.rect(66, 4, 3, 20, ROCK[1]); f.rect(55, 2, 16, 3, ROCK[3]); f.row(55, 4, 16, ROCK[0]);
  for (let row = 0; row < 10; row += 1) {
    const y = 12 + row * 4.2;
    const half = 29 + row * 1.15;
    for (let i = -9; i <= 9; i += 1) {
      const x = 42 + (i + (row % 2) * 0.5) * 4.6 + (rand(i, row, 5) - 0.5);
      if (Math.abs(x - 42) > half) continue;
      const worn = rand(i, row, 8);
      f.ball(x, y, 2.7, 4.6 + worn, roof, { bias: -((x - 42) / 42) * 0.24 + 0.02 - row * 0.02 + (worn - 0.5) * 0.4, clip: (_x, yy) => yy >= y - 2, gloss: false });
      if (worn > 0.95) f.rect(x - 1, y + 1, 3, 2, 0x485c30);
    }
  }
  f.limb(14, 11, 70, 11, 2.1, 2.1, roof, { bias: 0.06 }); for (let x = 17; x < 70; x += 5) f.rect(x, 9, 1, 4, roof[1]);
  return f.outline(INK);
}

export function torch(phase = 0): Figure {
  const f = new Figure(20, 46).squeeze(0.85, 0.72, 10, 43);
  f.limb(10, 20, 10, 42, 1.4, 1.6, WOOD); f.ball(10, 42, 3.6, 1.6, ROCK);
  f.flat([[6, 16], [14, 16], [12.4, 22], [7.6, 22]], IRON); f.row(6, 16, 8, IRON[4]);
  const k = [0, 1, 0, -1][phase % 4];
  f.limb(10, 14, 10 + k, 4 + (phase % 2), 4.2, 0.6, ramp("5c1808 a83414 dc6420 f4a038 ffd470"), { seam: false });
  f.limb(10, 14.6, 10 - k * 0.6, 9, 2.3, 0.5, ramp("dc6420 f4a038 ffd060 ffeca0 fffbe0"), { seam: false });
  f.dot(10 + k * 3, 2 + (phase % 3), 0xf4a038); f.dot(8 - k * 2, 5 - (phase % 3), 0xdc6420);
  return f.outline(0x1c0c0a);
}

export function well(phase = 0): Figure {
  const f = new Figure(56, 56).squeeze(0.74, 0.74, 28, 53);
  const WATER = ramp("101c2c 20405c 34688a 6098b0 b0d4d8");
  f.ball(28, 41, 24, 11.6, ROCK, { bias: -0.2 }); f.ball(28, 35.6, 24, 10.6, ROCK, { bias: 0.26, gloss: false });
  for (let i = 0; i < 13; i += 1) { const a = (i / 13) * Math.PI; f.limb(28 + Math.cos(a) * 23.4, 37 + Math.sin(a) * 10, 28 + Math.cos(a) * 23.4, 42 + Math.sin(a) * 10, 0.6, 0.6, ROCK, { bias: -1, seam: false }); }
  f.ball(28, 36, 19.6, 8, WATER, { seam: false, gloss: false, bias: -0.1 });
  for (let i = 0; i < 8; i += 1) f.row(13 + ((i * 9 + phase * 2) % 28), 31 + (i % 5) * 2, 4, i % 3 ? WATER[3] : WATER[4]);
  f.limb(28, 22, 28, 37, 2.8, 3.8, ROCK, { bias: -0.05 }); f.ball(28, 21, 9, 3.4, ROCK); f.ball(28, 19.8, 7, 2, WATER, { seam: false });
  f.limb(28, 9, 28, 19, 2.6, 2, ROCK); f.ball(28, 8, 3, 3, ROCK, { bias: 0.1 });
  for (const s of [-1, 1]) for (let k = 0; k < 3; k += 1) { const t = ((k + phase / 4) % 3) / 3; f.rect(28 + s * (4 + t * 9), 13 + t * t * 20, 1, 3, k % 2 ? WATER[4] : WATER[3]); }
  return f.outline(INK);
}

export function board(): Figure {
  const f = new Figure(40, 42).squeeze(0.8, 0.76, 20, 40);
  for (const x of [7, 30]) { f.rect(x, 8, 4, 32, WOOD[2]); f.rect(x, 8, 1, 32, WOOD[3]); f.rect(x + 3, 8, 1, 32, WOOD[0]); }
  f.flat([[2, 9], [20, 2], [38, 9], [38, 12], [2, 12]], WOOD, { bias: 0.1 });
  for (let j = 0; j < 4; j += 1) { f.rect(4, 12 + j * 5, 32, 5, WOOD[j % 2 ? 2 : 1]); f.row(4, 12 + j * 5, 32, WOOD[3]); f.row(4, 16 + j * 5, 32, WOOD[0]); }
  f.rect(8, 14, 9, 12, LINEN[3]); f.rect(20, 15, 11, 9, LINEN[2]); f.rect(21, 25, 7, 6, LINEN[3]);
  for (const [x, y, w] of [[10, 17, 5], [10, 19, 6], [10, 21, 4], [22, 18, 7], [22, 20, 6]]) f.row(x, y, w, LINEN[0]);
  f.rect(12, 23, 2, 2, RED[2]); f.dot(12, 14, RED[3]); f.dot(25, 15, RED[3]);
  return f.outline(INK);
}

export function crate(): Figure {
  const f = new Figure(26, 28).squeeze(0.8, 0.8, 13, 25);
  f.rect(3, 4, 20, 7, WOOD[3]); f.rect(3, 11, 20, 14, WOOD[2]); for (const x of [3, 21]) f.rect(x, 4, 2, 21, WOOD[3]); f.row(3, 11, 20, WOOD[1]); f.row(3, 23, 20, WOOD[3]);
  for (let i = 0; i < 12; i += 1) { f.rect(6 + i, 12 + i * 0.85, 2, 1, WOOD[1]); } f.row(5, 7, 16, WOOD[2]); f.rect(12, 4, 1, 7, WOOD[2]);
  return f.outline(INK);
}

export function bones(): Figure {
  const f = new Figure(30, 20);
  f.limb(8, 15, 20, 13, 1, 1, LINEN).limb(11, 11, 19, 17, 0.9, 0.9, LINEN); f.ball(22, 9, 4.4, 4, LINEN, { bias: -0.05 }); f.rect(20, 9, 2, 2, INK); f.rect(23, 9, 2, 2, INK); f.row(21, 13, 3, INK);
  return f.outline(INK);
}

export function reeds(sway = 0): Figure {
  const f = new Figure(30, 34).squeeze(0.78, 0.72, 15, 31);
  for (let i = 0; i < 9; i += 1) f.limb(8 + i * 1.8, 31, 4 + i * 2.7 + sway, 13 - (i % 3) * 4, 1.1, 0.4, LEAF, { bias: -(i - 4) * 0.05 });
  for (const [x, y] of [[9, 9], [17, 5], [23, 11]]) f.limb(x + sway, y, x + sway, y + 5, 1.3, 1.3, LEATHER);
  return f.outline(INK);
}

export type Soil = "g" | "d" | "p" | "c" | "w" | "k" | "K" | "W";
const G = [0x20401c, 0x2f5a26, 0x3f7430, 0x588f3a, 0x7cae4c];
const D = [0x221b1a, 0x342b26, 0x463b32, 0x594c3f, 0x705f4d];
const P = [0x50301c, 0x7c5230, 0xa87440, 0xc08c50, 0xd8a868];
const C = [0x24262c, 0x3e424a, 0x5a5e66, 0x767a80, 0x969a9c];
const K = [0x18141c, 0x28222e, 0x3a323e, 0x4e4452, 0x665a68];

/** The whole floor of a map of soil keys. Few tones, but every tile is worn in its own way. */
export function terrain(map: string[], phase = 0): Figure {
  const [w, h] = [map[0].length * T, map.length * T];
  const out = new Figure(w, h);
  const soil = (tx: number, ty: number) => map[Math.max(0, Math.min(map.length - 1, ty))][Math.max(0, Math.min(map[0].length - 1, tx))] as Soil;
  const amount = (key: Soil, x: number, y: number) => {
    const [u, v] = [x / T - 0.5, y / T - 0.5];
    const [tx, ty] = [Math.floor(u), Math.floor(v)];
    const [a, b] = [u - tx, v - ty];
    const has = (i: number, j: number) => (soil(tx + i, ty + j) === key ? 1 : 0);
    return (has(0, 0) * (1 - a) + has(1, 0) * a) * (1 - b) + (has(0, 1) * (1 - a) + has(1, 1) * a) * b;
  };
  const kinds: Soil[] = new Array(w * h);
  for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) {
    const rough = (cloud(x, y, 7, 41) - 0.5) * 0.42 + (cloud(x, y, 3, 42) - 0.5) * 0.2;
    const own = soil(Math.floor(x / T), Math.floor(y / T));
    let kind: Soil = own;
    if (!"kKWc".includes(own)) {
      const best = (["g", "d", "p"] as Soil[]).map((k, i) => [k, amount(k, x, y) + rough * (i ? 1 : -0.4)] as const).sort((a, b) => b[1] - a[1])[0][0];
      kind = amount("w", x, y) + rough * 0.6 > 0.5 ? "w" : best;
    }
    kinds[y * w + x] = kind;
  }
  const at = (x: number, y: number) => kinds[Math.max(0, Math.min(h - 1, y)) * w + Math.max(0, Math.min(w - 1, x))];
  /** Cells of cracked ground: distance to the border between the two nearest seeds, and whose cell it is. */
  const cell = (x: number, y: number, size: number, seed: number): [number, number, number, number] => {
    const [gx, gy] = [Math.floor(x / size), Math.floor(y / size)];
    let [a, b, id, dx, dy] = [1e9, 1e9, 0, 0, 0];
    for (let j = -1; j <= 1; j += 1) for (let i = -1; i <= 1; i += 1) {
      const [px, py] = [(gx + i + 0.15 + rand(gx + i, gy + j, seed) * 0.7) * size, (gy + j + 0.15 + rand(gx + i, gy + j, seed + 1) * 0.7) * size];
      const far = Math.hypot(x - px, (y - py) * 1.25);
      if (far < a) { b = a; a = far; id = rand(gx + i, gy + j, seed + 2); dx = x - px; dy = y - py; } else if (far < b) b = far;
    }
    return [b - a, id, dx, dy];
  };

  for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) {
    const kind = at(x, y);
    const big = cloud(x, y, 34, 1) * 0.6 + cloud(x, y, 13, 2) * 0.4;
    const fine = rand(x, y, 3);
    let color = 0;
    if (kind === "g") color = G[big + (cloud(x, y, 4, 4) - 0.5) * 0.35 > 0.6 ? 3 : big + (cloud(x, y, 4, 5) - 0.5) * 0.3 < 0.36 ? 1 : 2];
    if (kind === "p") color = P[big + (cloud(x, y * 1.6, 6, 6) - 0.5) * 0.5 > 0.62 ? 3 : big + (cloud(x, y * 1.6, 5, 7) - 0.5) * 0.4 < 0.36 ? 1 : 2];
    if (kind === "d") {
      const [edge, id] = cell(x, y, 22, 60);
      color = D[edge < 0.9 && cloud(x, y, 18, 61) > 0.46 ? 0 : big + (id - 0.5) * 0.3 + (cloud(x, y, 4, 8) - 0.5) * 0.3 > 0.6 ? 3 : big + (fine - 0.5) * 0.1 < 0.3 ? 1 : 2];
    }
    if (kind === "k") {
      const [edge, id, dx, dy] = cell(x, y, 17, 70);
      color = K[edge < 1 ? 1 : dx + dy < -5 && edge < 3 ? 4 : id + (cloud(x, y, 5, 9) - 0.5) * 0.4 > 0.5 ? 3 : 2];
    }
    if (kind === "c") {
      const [edge, id, dx, dy] = cell(x, y, 11.5, 80);
      color = C[edge < 1.1 ? 0 : edge < 2.4 ? (dx + dy < 0 ? 4 : 1) : id > 0.6 ? 3 : 2];
      if (edge < 1.1 && id > 0.84) color = 0x34442a;
    }
    if (kind === "w") {
      const wave = Math.sin((x + phase * 1.5) * 0.17 + Math.sin(y * 0.31) * 2.1) + Math.sin(y * 0.5 - phase * 0.2) + (cloud(x + phase, y, 6, 12) - 0.5) * 1.2;
      color = wave > 1.25 ? 0x68a8d0 : wave > 0.9 ? 0x4488b8 : wave < -1.1 ? 0x1c4478 : 0x2c6498;
    }
    out.c[y * w + x] = color;
  }

  // Blades, stones, cracks and dry tufts
  const free = (x: number, y: number, mw: number, mh: number, kind: Soil) => at(x, y) === kind && at(x + mw, y) === kind && at(x, y + mh) === kind && at(x + mw, y + mh) === kind;
  for (let gy = 0; gy < h / 7; gy += 1) for (let gx = 0; gx < w / 7; gx += 1) {
    const [x, y] = [Math.floor(gx * 7 + rand(gx, gy, 20) * 6), Math.floor(gy * 7 + rand(gx, gy, 21) * 6)];
    const [luck, pick] = [rand(gx, gy, 22), rand(gx, gy, 23)];
    if (luck < 0.62 && free(x, y, 6, 5, "g")) {
      if (pick < 0.55) out.stamp(x, y, ["h..h..", "hl.hl.", ".kl.kl"], { h: G[4], l: G[3], k: G[0] });
      else if (pick < 0.92) out.stamp(x, y, [".h..", "h.lh", "kl.k"], { h: G[4], l: G[3], k: G[1] });
      else out.stamp(x, y, [".f.", "fyf", ".f.", ".g."], { f: [0xb8b0a0, 0xa85050, 0x8c78a8][(gx + gy) % 3], y: 0xc8a040, g: G[4] });
    }
    if (luck < 0.24 && free(x, y, 7, 5, "p")) {
      if (pick < 0.4) out.stamp(x, y, [".sm.", "smdk", ".kk."], { s: ROCK[4], m: ROCK[3], d: ROCK[2], k: P[0] });
      else if (pick < 0.7) out.stamp(x, y, ["llll...", "..kkkkk", "......k"], { l: P[4], k: P[1] });
      else out.stamp(x, y, ["ll", "kk"], { l: P[4], k: P[1] });
    }
    if (luck < 0.36 && free(x, y, 7, 6, "d")) {
      if (pick < 0.45) out.stamp(x, y, ["h...h..", "l.h.l.h", ".ll.ll.", "..kkk.."], { h: 0x8c7c54, l: 0x6c6044, k: D[0] });
      else if (pick < 0.8) out.stamp(x, y, [".sm..", "smmd.", ".kkkk"], { s: ROCK[3], m: ROCK[2], d: ROCK[1], k: D[0] });
      else if (pick > 0.96) out.stamp(x, y, ["ww..w", ".wwww", "w...w"], { w: 0xa89c80 });
    }
    if (luck < 0.2 && free(x, y, 6, 4, "k")) out.stamp(x, y, [".s..", "smd.", ".kkk"], { s: K[4], m: K[3], d: K[2], k: K[0] });
  }

  // Where two soils meet: grass throws a dark edge, water has a bank
  const base = out.c.slice();
  for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) {
    const kind = at(x, y);
    const set = (color: number) => { out.c[y * w + x] = color; };
    const near = (i: number, j: number) => at(x + i, y + j);
    if (kind === "g") {
      const open = (i: number, j: number) => !"gKW".includes(near(i, j));
      if (open(0, 1) || open(1, 0) || open(-1, 0) || open(0, -1)) set(G[0]); else if ((open(0, 2) || open(2, 0) || open(-2, 0) || open(0, -2)) && rand(x, y, 50) > 0.35) set(G[4]);
    }
    if (kind === "p" && (near(0, -1) === "g" || near(-1, 0) === "g")) set(P[0]);
    if (kind === "p" && near(0, -2) === "g" && near(0, -1) !== "g") set(P[1]);
    if ((kind === "p" || kind === "d") && ((near(1, 0) === "d" || near(0, 1) === "d" || near(-1, 0) === "d" || near(0, -1) === "d") && kind === "p")) set(P[1]);
    if (kind === "w") {
      let up = 0;
      while (up < 14 && at(x, y - up) === "w") up += 1;
      if (y - up >= 0 && up <= 8) set(up <= 1 ? 0x1c1410 : up <= 7 ? P[rand(x >> 2, up >> 1, 51) > 0.6 ? 0 : 1] : 0x9cb8bc);
      else if (y - up >= 0 && up <= 11) set(0x142c40);
      else if (near(1, 0) !== "w" || near(-1, 0) !== "w" || near(0, 1) !== "w") set(0x9cb8bc);
      else if (near(2, 0) !== "w" || near(-2, 0) !== "w" || near(0, 2) !== "w") set(blend(base[y * w + x], 0x9cb8bc, 0.35));
    }
  }

  // Standing rock and masonry: a top seen from above and a face seen from the front
  for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) {
    const kind = at(x, y);
    if (kind !== "K" && kind !== "W") continue;
    let below = 0;
    while (below < 26 && y + below < h && at(x, y + below) === kind) below += 1;
    const open = y + below < h && below < 26;
    const side = at(x - 1, y) !== kind || at(x + 1, y) !== kind;
    const topEdge = at(x, y - 1) !== kind;
    if (kind === "K") {
      if (open && below <= 22) {
        const [edge, id, dx, dy] = cell(x, y * 0.7, 10, 90);
        out.c[y * w + x] = below < 3 ? 0x0c0a10 : edge < 1 ? 0x16121a : dx + dy < -2 && edge < 3 ? 0x5c5260 : id > 0.5 ? 0x443c48 : 0x342e3a;
        if (below > 20) out.c[y * w + x] = 0x786c7c;
      } else { const [edge, id] = cell(x, y, 13, 91); out.c[y * w + x] = edge < 1 ? 0x0e0c12 : id > 0.55 ? 0x221e28 : 0x1a161f; if (side || topEdge) out.c[y * w + x] = 0x4c4452; }
    } else if (open && below <= 17) {
      const row = Math.floor((17 - below) / 5);
      const u = (x + (row % 2) * 6) % 12;
      const v = (17 - below) % 5;
      out.c[y * w + x] = below < 2 ? 0x141014 : u === 0 || v === 0 ? 0x2a1e1e : v === 1 ? 0x8c6654 : rand(Math.floor((x + (row % 2) * 6) / 12), row, 92) > 0.6 ? 0x5c3e36 : 0x745044;
    } else {
      const [u, v] = [(x + (Math.floor(y / 12) % 2) * 9) % 18, y % 12];
      out.c[y * w + x] = side || topEdge ? 0x3c3834 : u === 0 || v === 0 ? 0x5c564e : u === 1 || v === 1 ? 0xaca492 : cloud(x, y, 5, 93) > 0.6 ? 0x98907e : 0x867e6e;
      if (open && below === 18) out.c[y * w + x] = 0xc0b8a4;
    }
    // What it throws on the ground in front of it
  }
  for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) {
    if ("KW".includes(at(x, y))) continue;
    for (let k = 1; k <= 7; k += 1) if ("KW".includes(at(x, y - k)) && y - k >= 0) { out.c[y * w + x] = blend(out.c[y * w + x], 0x0c0a16, 0.55 - k * 0.06); break; }
  }
  return out;
}
