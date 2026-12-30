import { Figure, rand, ramp, type Ramp } from "./brush";
import { BRASS, INK, IRON, LEATHER, LINEN, RED, WOOD } from "./folk";

/** What stands on the map: worn stone, dry wood, dark leaves. Each comes with its middle and its floor. */
export const LEAF = ramp("0e2014 1c4020 327030 58983c 94c050");
export const NEEDLE = ramp("0a1c18 14382a 22603e 40845a 70ac70");
export const BARK = ramp("140e0c 30221a 4e3a2a 70563c 947654");
const DEAD = ramp("120e10 2c2422 483c34 685a4c 8c7e6a");
const ROCK = ramp("16161c 34363e 565a62 7e828a aaaeb0");
const ROOFS = { red: ramp("1e0c10 4c1c1c 7c3228 a4503a c47c58"), blue: ramp("10141e 24344c 3c5472 5c7a98 8ca8be") };

/** Soft noise from 0 to 1. */
export function cloud(x: number, y: number, size: number, seed: number): number {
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
  const f = new Figure(84, 98).squeeze(0.62, 0.58, 42, 96);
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


/* Objects below are drawn at their real size over x 30, standing on y 52. */
const CX = 30;
const FOOT = 52;
const canvas = () => new Figure(60, 56);
const GEM = ramp("0c3048 1c6c98 40b0d8 98e8f8 f0ffff");

export function crystal(seed: number, tones: Ramp = GEM): Figure {
  const f = canvas();
  const shard = (x: number, w: number, tall: number, lean: number) => {
    f.flat([[CX + x - w, FOOT], [CX + x - w + lean * 0.6, FOOT - tall * 0.7], [CX + x + lean, FOOT - tall], [CX + x + w + lean * 0.6, FOOT - tall * 0.66], [CX + x + w, FOOT]], tones, { bias: 0.05 });
    f.flat([[CX + x, FOOT], [CX + x + lean, FOOT - tall], [CX + x + w + lean * 0.6, FOOT - tall * 0.66], [CX + x + w, FOOT]], tones, { bias: -0.45, seam: false });
    f.limb(CX + x - w * 0.5, FOOT - 2, CX + x - w * 0.4 + lean * 0.7, FOOT - tall * 0.7, 0.5, 0.5, tones, { bias: 0.8, seam: false });
  };
  const k = seed % 2 ? 1 : -1;
  shard(k * 6, 2.6, 12, k * 3); shard(-k * 6, 2.4, 10, -k * 3); shard(k * 1, 3.4, 19, k * 1); shard(-k * 3, 2, 8, -k * 1.4);
  return f.outline(INK);
}

export function cactus(seed: number): Figure {
  const f = canvas();
  const c = ramp("0c2014 1e4a2c 3a7844 64a45c a4d088");
  const k = seed % 2 ? 1 : -1;
  f.limb(CX, FOOT - 3, CX, FOOT - 21, 5.4, 5, c);
  f.limb(CX + k * 5, FOOT - 10, CX + k * 10, FOOT - 11, 2.4, 2.6, c).limb(CX + k * 10, FOOT - 11, CX + k * 10, FOOT - 18, 2.7, 2.5, c); f.limb(CX - k * 5, FOOT - 14, CX - k * 9, FOOT - 15, 2.1, 2.3, c).limb(CX - k * 9, FOOT - 15, CX - k * 9, FOOT - 20, 2.3, 2.1, c);
  for (const x of [-3, 0, 3]) f.rect(CX + x, FOOT - 23, 1, 20, c[1]);
  for (let i = 0; i < 12; i += 1) f.dot(CX - 5 + rand(i, seed) * 10, FOOT - 3 - i * 1.7, LINEN[4]);
  if (seed % 3 === 0) { f.ball(CX, FOOT - 26, 2.6, 2, ramp("4c1028 983458 d8608c f498b0 ffd8dc")); f.ball(CX + k * 10, FOOT - 21, 1.7, 1.4, ramp("4c1028 983458 d8608c f498b0 ffd8dc")); }
  return f.outline(INK);
}

/** A straw man on a post, with a ring painted on its chest. */
export function dummy(): Figure {
  const f = canvas();
  const [wood, straw, cloth] = [ramp("20120a 4a2c18 7a4e2c a87446 c89a68"), ramp("4a3010 8a6426 c0963c e0be62 f8e6a0"), ramp("2a0c10 5a1c20 8a2f2a b8483c e08068")];
  f.limb(CX, FOOT - 2, CX, FOOT - 14, 2, 2, wood).limb(CX - 13, FOOT - 24, CX + 13, FOOT - 24, 1.8, 1.8, wood);
  f.ball(CX, FOOT - 19, 7, 9, straw); f.ball(CX, FOOT - 34, 5, 5.4, straw); f.rect(CX - 5, FOOT - 30, 10, 2, cloth[2]); f.rect(CX - 7, FOOT - 14, 14, 2, cloth[1]);
  f.ball(CX, FOOT - 20, 3.6, 3.6, cloth); f.ball(CX, FOOT - 20, 1.6, 1.6, straw);
  return f.outline(INK);
}

export function tomb(): Figure {
  const f = canvas();
  const s = ramp("14121c 34323f 585668 84828f b8b6bc");
  f.rect(CX - 11, FOOT - 11, 22, 11, s[2]); f.rect(CX + 5, FOOT - 11, 6, 11, s[1]); f.rect(CX - 11, FOOT - 2, 22, 2, s[1]);
  f.flat([[CX - 13, FOOT - 11], [CX - 11, FOOT - 19], [CX + 11, FOOT - 19], [CX + 13, FOOT - 11]], s, { bias: 0.3, gloss: false }); f.rect(CX - 13, FOOT - 12, 26, 2, s[1]); f.row(CX - 11, FOOT - 19, 22, s[4]);
  f.rect(CX - 1, FOOT - 9, 2, 7, s[4]); f.rect(CX - 3, FOOT - 7, 6, 2, s[4]); f.limb(CX + 4, FOOT - 18, CX + 8, FOOT - 13, 0.5, 0.5, s, { bias: -1, seam: false }).limb(CX + 7, FOOT - 15, CX + 10, FOOT - 15, 0.5, 0.4, s, { bias: -1, seam: false });
  f.ball(CX - 9, FOOT - 1, 2.4, 1.4, ramp("10180c 243418 3c5428 607c3c 90a860"));
  return f.outline(INK);
}

export function tent(): Figure {
  const f = new Figure(72, 56);
  const c = 36;
  const hide = ramp("1c100c 48281c 7c4c34 a87450 d4a880");
  f.flat([[c - 21, FOOT], [c, FOOT - 36], [c + 21, FOOT]], hide, { bias: 0.02 }); f.flat([[c + 5, FOOT], [c, FOOT - 36], [c + 21, FOOT]], hide, { bias: -0.36, seam: false });
  for (const [x, y, w, h] of [[-12, -13, 6, 6], [8, -10, 6, 5], [-3, -24, 5, 4]]) { f.rect(c + x, FOOT + y, w, h, 0x6c3428); f.row(c + x, FOOT + y, w, 0xa87058); for (let i = 0; i < w; i += 2) f.dot(c + x + i, FOOT + y + h, 0x2c1410); }
  f.flat([[c - 6, FOOT], [c, FOOT - 19], [c + 6, FOOT]], ramp("0c0608 140a0c 1c1010 281818 382020"), { gloss: false }); f.limb(c - 6, FOOT, c - 1, FOOT - 18, 0.8, 0.8, hide, { bias: 0.4, seam: false });
  for (const k of [-1, 1]) f.limb(c, FOOT - 33, c + k * 6, FOOT - 41, 1.1, 0.7, WOOD);
  f.ball(c, FOOT - 24, 3, 2.8, LINEN, { bias: 0.05 }); f.rect(c - 2, FOOT - 25, 1, 2, INK); f.rect(c + 1, FOOT - 25, 1, 2, INK); f.limb(c - 3, FOOT - 26, c - 6, FOOT - 30, 1, 0.3, LINEN).limb(c + 3, FOOT - 26, c + 6, FOOT - 30, 1, 0.3, LINEN);
  return f.outline(INK);
}

export function gate(open: boolean): Figure {
  const f = canvas();
  if (!open) {
    for (let x = 0; x < 6; x += 1) { f.rect(CX - 9 + x * 3, FOOT - 27, 3, 27, WOOD[x % 2 ? 1 : 2]); f.rect(CX - 9 + x * 3, FOOT - 27, 1, 27, WOOD[3]); }
    for (const y of [-23, -7]) { f.rect(CX - 9, FOOT + y, 18, 3, IRON[2]); f.row(CX - 9, FOOT + y, 18, IRON[4]); f.row(CX - 9, FOOT + y + 2, 18, IRON[0]); for (const x of [-7, 0, 6]) f.dot(CX + x, FOOT + y + 1, IRON[4]); }
    f.ball(CX, FOOT - 13, 3.6, 3.8, BRASS); f.rect(CX - 1, FOOT - 14, 2, 3, INK);
  }
  for (const k of [-1, 1]) { f.limb(CX + k * 10.6, FOOT - 1, CX + k * 10.6, FOOT - 31, 2.4, 2.2, WOOD, { bias: k > 0 ? -0.15 : 0.05 }); f.limb(CX + k * 10.6, FOOT - 31, CX + k * 10.6, FOOT - 36, 2.2, 0.4, WOOD); }
  f.rect(CX - 12, FOOT - 33, 24, 4, WOOD[2]); f.row(CX - 12, FOOT - 33, 24, WOOD[4]); f.row(CX - 12, FOOT - 30, 24, WOOD[0]); f.ball(CX, FOOT - 31, 3.4, 3, LINEN); f.dot(CX - 2, FOOT - 32, INK); f.dot(CX + 1, FOOT - 32, INK);
  return f.outline(INK);
}

export function arch(kind: "stairs" | "bars" | "open"): Figure {
  const f = canvas();
  const s = ramp("14121c 34323f 56546a 807e92 b4b2c0");
  f.rect(CX - 12, FOOT - 27, 24, 27, s[2]); f.ball(CX, FOOT - 26, 12, 9, s, { clip: (_x, y) => y < FOOT - 25 });
  for (let row = 0; row < 5; row += 1) for (const k of [-1, 1]) { const x = k < 0 ? CX - 12 : CX + 7; f.rect(x, FOOT - 26 + row * 5, 5, 5, s[(row + (k > 0 ? 1 : 0)) % 2 ? 2 : 3]); f.row(x, FOOT - 26 + row * 5, 5, s[k < 0 ? 4 : 3]); f.row(x, FOOT - 22 + row * 5, 5, s[0]); }
  f.ball(CX, FOOT - 22, 7.4, 8, ramp("040308 08060e 0c0a14 12101c 1a1626"), { bias: 0, seam: false }); f.rect(CX - 7, FOOT - 22, 14, 22, 0x0a0812);
  if (kind === "stairs") for (let i = 0; i < 5; i += 1) { f.rect(CX - 7 + i * 0.6, FOOT - 3 - i * 3.4, 14 - i * 1.2, 3, [0x6c6a80, 0x565468, 0x403e50, 0x2c2a3a, 0x1c1a26][i]); f.row(CX - 7 + i * 0.6, FOOT - 3 - i * 3.4, 14 - i * 1.2, [0xa09eb0, 0x7c7a90, 0x5c5a6c, 0x403e50, 0x2c2a3a][i]); }
  if (kind === "bars") { for (const x of [-6, -2, 2, 5]) { f.rect(CX + x, FOOT - 28, 2, 28, IRON[2]); f.rect(CX + x, FOOT - 28, 1, 28, IRON[4]); } for (const y of [-21, -9]) { f.rect(CX - 7, FOOT + y, 14, 2, IRON[2]); f.row(CX - 7, FOOT + y, 14, IRON[3]); } }
  f.flat([[CX - 3, FOOT - 35], [CX + 3, FOOT - 35], [CX + 2, FOOT - 28], [CX - 2, FOOT - 28]], kind === "stairs" ? BRASS : s, { bias: 0.12 });
  return f.outline(INK);
}

/** Between floors: a stairwell going down, or steps that climb into the light. */
export function steps(down: boolean): Figure {
  const f = canvas();
  const s = ramp("14121c 3c3a48 6a6878 9896a8 cccad8");
  if (down) {
    f.rect(CX - 14, FOOT - 22, 28, 22, s[2]); f.row(CX - 14, FOOT - 22, 28, s[4]); f.rect(CX - 14, FOOT - 2, 28, 2, s[1]);
    f.rect(CX - 11, FOOT - 19, 22, 17, 0x07060c);
    for (let i = 0; i < 5; i += 1) { f.rect(CX - 11 + i * 2, FOOT - 5 - i * 3, 22 - i * 4, 3, [0x7c7a8c, 0x5e5c6e, 0x424052, 0x2a2838, 0x181622][i]); f.row(CX - 11 + i * 2, FOOT - 5 - i * 3, 22 - i * 4, [0xb4b2c0, 0x8482a0, 0x5c5a70, 0x3c3a4c, 0x242232][i]); }
    for (const x of [-14, -7, 0, 7]) f.rect(CX + x, FOOT - 22, 1, 3, s[1]);
  } else {
    for (let i = 0; i < 6; i += 1) { f.rect(CX - 13 + i, FOOT - 4 - i * 4, 26 - i * 2, 4, s[i < 2 ? 1 : i < 4 ? 2 : 3]); f.row(CX - 13 + i, FOOT - 4 - i * 4, 26 - i * 2, s[i < 3 ? 3 : 4]); f.row(CX - 13 + i, FOOT - 1 - i * 4, 26 - i * 2, s[0]); }
    f.rect(CX - 8, FOOT - 28, 16, 4, 0xf4e8b8); f.row(CX - 8, FOOT - 28, 16, 0xffffe8);
  }
  return f.outline(INK);
}

/** A lever on its stone foot. The knob tells which one it is. */
export function lever(down: boolean, knob: Ramp): Figure {
  const f = canvas();
  const s = ramp("14121c 34323f 5c5a70 8886a0 bcbacc");
  f.flat([[CX - 10, FOOT], [CX - 7, FOOT - 9], [CX + 7, FOOT - 9], [CX + 10, FOOT]], s, { bias: 0.1 }); f.rect(CX - 7, FOOT - 10, 14, 2, s[4]); f.rect(CX - 4, FOOT - 9, 8, 2, INK);
  const [x, y] = down ? [CX + 11, FOOT - 13] : [CX - 6, FOOT - 25];
  f.limb(CX, FOOT - 9, x, y, 1.5, 1.3, IRON); f.ball(x, y, 3.6, 3.6, knob, { bias: 0.2 }); f.dot(x - 1, y - 2, 0xffffff);
  return f.outline(INK);
}
export const KNOBS: Record<string, Ramp> = { sun: ramp("5a3408 b87818 f0b830 ffe070 ffffd0"), river: ramp("0c2450 1c5ca0 3c9ce0 88d0ff e8ffff"), bull: ramp("300808 7c1c18 c03c30 f07858 ffd0b0"), moon: ramp("2c3048 646c90 a4b0d0 d8e4f8 ffffff") };

/** An offering table. Once served, a quiet flame stands on it. */
export function altar(lit: boolean): Figure {
  const f = canvas();
  const s = ramp("14121c 38364a 66647e 9694ae cccae0");
  f.rect(CX - 8, FOOT - 12, 16, 12, s[2]); f.rect(CX + 3, FOOT - 12, 5, 12, s[1]); f.rect(CX - 11, FOOT - 3, 22, 3, s[1]); f.rect(CX - 13, FOOT - 17, 26, 5, s[3]); f.row(CX - 13, FOOT - 17, 26, s[4]); f.row(CX - 13, FOOT - 13, 26, s[1]);
  f.rect(CX - 1, FOOT - 10, 2, 6, s[4]); f.rect(CX - 3, FOOT - 8, 6, 2, s[4]);
  if (lit) { const flame = ramp("10386c 2878c8 58c0f8 b8f0ff ffffff"); f.ball(CX, FOOT - 21, 3.6, 4.4, flame, { bias: 0.3 }); f.flat([[CX - 2.6, FOOT - 24], [CX + 0.6, FOOT - 32], [CX + 2.6, FOOT - 24]], flame, { bias: 0.4 }); }
  else f.ball(CX, FOOT - 18, 6, 1.8, s, { bias: -0.5 });
  return f.outline(INK);
}

const CLAY = ramp("4a2c1c 8c5c38 c08c58 e4bc84 fce4b8");
/** A house of the desert: thick clay walls, a flat roof one can sleep on and a cloth over the door. */
export function adobe(cloth: Ramp): Figure {
  const f = new Figure(84, 96);
  const [c, floor] = [42, 92];
  f.rect(c - 26, floor - 46, 52, 46, CLAY[2]); f.rect(c + 12, floor - 46, 14, 46, CLAY[1]); f.rect(c - 26, floor - 46, 2, 46, CLAY[4]);
  f.rect(c - 28, floor - 52, 56, 7, CLAY[3]); f.row(c - 28, floor - 52, 56, CLAY[4]); f.row(c - 28, floor - 46, 56, CLAY[0]);
  for (let x = -28; x < 28; x += 8) { f.rect(c + x, floor - 56, 5, 4, CLAY[3]); f.row(c + x, floor - 56, 5, CLAY[4]); }
  f.rect(c - 14, floor - 68, 24, 14, CLAY[2]); f.rect(c + 4, floor - 68, 6, 14, CLAY[1]); f.rect(c - 16, floor - 71, 28, 4, CLAY[3]); f.row(c - 16, floor - 71, 28, CLAY[4]); f.rect(c - 6, floor - 64, 6, 7, INK);
  for (const x of [-20, -8, 6, 18]) { f.rect(c + x, floor - 43, 3, 3, WOOD[1]); f.dot(c + x, floor - 43, WOOD[3]); }
  f.rect(c - 7, floor - 24, 14, 24, 0x1c1014); f.ball(c, floor - 24, 7, 5, ramp("100a0c 1c1014 1c1014 1c1014 241418"), { clip: (_x, y) => y < floor - 23 }); f.rect(c - 5, floor - 18, 10, 18, WOOD[1]); f.rect(c - 5, floor - 18, 1, 18, WOOD[3]); f.rect(c, floor - 18, 1, 18, WOOD[0]);
  for (const x of [-20, 15]) { f.rect(c + x, floor - 26, 7, 9, 0x1c1014); f.rect(c + x + 1, floor - 25, 5, 7, 0xf0b850); f.rect(c + x + 3, floor - 25, 1, 7, WOOD[1]); f.row(c + x - 1, floor - 17, 9, CLAY[4]); }
  f.flat([[c - 13, floor - 33], [c + 13, floor - 33], [c + 16, floor - 24], [c - 16, floor - 24]], cloth, { bias: 0.15 }); for (let i = -14; i < 15; i += 6) f.rect(c + i, floor - 32, 2, 8, LINEN[4]);
  for (const [x, y] of [[-23, -10], [-16, -36], [10, -8], [20, -38], [-12, -6]]) { f.rect(c + x, floor + y, 4, 1, CLAY[1]); f.rect(c + x + 1, floor + y + 1, 2, 1, CLAY[1]); }
  return f.outline(INK);
}
export const CLOTHS: Ramp[] = [ramp("381008 842c18 c4502c e08450 f8c090"), ramp("0c2440 1c4c7c 3480b4 6cb8dc c4ecf8")];

/** A date palm. */
export function palm(seed: number, sway = 0): Figure {
  const f = new Figure(66, 84);
  const [c, floor] = [33, 80];
  const lean = (seed % 2 ? 1 : -1) * (3 + (seed % 3));
  const top = [c + lean + sway * 0.6, floor - 50 - (seed % 3) * 4] as const;
  for (let i = 0; i < 10; i += 1) { const t = i / 9; f.ball(c + (top[0] - c) * t * t, floor - 2 + (top[1] - floor + 2) * t, 3.6 - t * 1.4, 3.6, WOOD, { bias: 0.1 }); }
  const leaf = ramp("10281a 1c5030 348044 68b054 b0dc78");
  for (const [dx, dy, bias] of [[-22, 4, -0.2], [22, 5, -0.25], [-18, -8, 0.1], [19, -7, 0.05], [-9, -15, 0.3], [10, -15, 0.25], [-13, 13, -0.35], [14, 14, -0.4]] as const) {
    const [mx, my] = [top[0] + dx * 0.55, top[1] + dy * 0.5 - 6];
    f.limb(top[0], top[1], mx, my, 2.6, 2.8, leaf, { bias }); f.limb(mx, my, top[0] + dx + sway, top[1] + dy, 2.8, 0.7, leaf, { bias });
    for (let i = 1; i < 6; i += 1) { const t = i / 6; f.limb(mx + (top[0] + dx - mx) * t, my + (top[1] + dy - my) * t, mx + (top[0] + dx - mx) * t + dx * 0.05, my + (top[1] + dy - my) * t + 4, 0.8, 0.4, leaf, { bias: bias - 0.2, seam: false }); }
  }
  for (const [x, y] of [[-3, 3], [2, 4], [0, 6]]) f.ball(top[0] + x, top[1] + y, 2, 2.2, ramp("3c1808 7c3810 b86420 e09c40 f8d888"), { bias: 0.1 });
  return f.outline(INK);
}

/** The boat that joins the isles, lying at the end of its pier. */
export const SHIP = [60, 104] as const;
export function ship(): Figure {
  const f = new Figure(120, 110);
  const [c, y] = [60, 92];
  const sail = ramp("6a5a4a b0a088 dccfb0 f4ecd4 ffffff");
  const hull = ramp("1c100c 48281a 7c4a2c a8703f d8a468");
  for (const [x, top, w] of [[c - 16, 20, 21], [c + 14, 8, 25]] as const) {
    f.limb(x, y - 10, x, top, 1.6, 1.1, WOOD);
    f.flat([[x - w * 0.5, top + 10], [x + w * 0.62, top + 8], [x + w * 0.72, top + 42], [x - w * 0.42, top + 44]], sail, { bias: 0.08 });
    f.limb(x - w * 0.6, top + 9, x + w * 0.7, top + 7, 1.1, 1.1, WOOD); f.limb(x - w * 0.52, top + 45, x + w * 0.8, top + 43, 1.1, 1.1, WOOD);
    for (let i = 1; i < 4; i += 1) f.limb(x - w * 0.46, top + 9 + i * 9, x + w * 0.66, top + 8 + i * 9, 0.4, 0.4, sail, { bias: -0.6, seam: false });
    f.flat([[x, top], [x + 11, top + 3], [x, top + 6]], ramp("4a0c10 8c2428 c84440 f08060 ffd0b0"));
  }
  f.flat([[c - 44, y - 16], [c + 48, y - 20], [c + 36, y + 6], [c - 32, y + 6]], hull, { bias: 0.02 });
  for (const dy of [-10, -4]) f.limb(c - 38 - dy * 0.6, y + dy, c + 42 + dy * 0.5, y + dy - 2, 0.5, 0.5, hull, { bias: -0.8, seam: false });
  f.limb(c - 45, y - 17, c + 49, y - 21, 1.8, 1.8, WOOD, { bias: 0.3 });
  f.flat([[c + 26, y - 20], [c + 48, y - 21], [c + 47, y - 33], [c + 30, y - 31]], hull, { bias: 0.15 }); f.rect(c + 33, y - 28, 4, 4, 0xf8c860); f.rect(c + 40, y - 28, 4, 4, 0xf8c860);
  for (let i = 0; i < 4; i += 1) f.ball(c - 24 + i * 14, y - 8, 1.7, 1.7, ramp("0c0608 140a0c 1c1010 281818 382020"), { seam: false });
  f.outline(INK);
  for (let x = c - 40; x < c + 44; x += 7) f.row(x + ((x * 3) % 5), y + 7, 5, 0x9cd0f0);
  return f;
}

/** Three bells of the reef, from the deepest to the shrillest. */
export function bell(tone: number): Figure {
  const f = canvas();
  for (const k of [-1, 1]) f.limb(CX + k * 11, FOOT, CX + k * 9, FOOT - 30, 1.6, 1.4, WOOD);
  f.limb(CX - 12, FOOT - 30, CX + 12, FOOT - 30, 1.8, 1.8, WOOD, { bias: 0.2 });
  const size = [1.3, 1, 0.72][tone];
  const metal = [ramp("10282a 28585a 4a8c84 84c4b0 d0f4e0"), BRASS, ramp("4c5060 808898 b4bcc8 dce4ec ffffff")][tone];
  const foot = FOOT - 28 + 17 * size;
  f.flat([[CX - 3 * size, FOOT - 28], [CX + 3 * size, FOOT - 28], [CX + 5.5 * size, foot - 5 * size], [CX + 8.4 * size, foot], [CX - 8.4 * size, foot], [CX - 5.5 * size, foot - 5 * size]], metal, { bias: 0.12 });
  f.rect(CX - Math.round(8 * size), foot - 1, Math.round(16 * size), 2, metal[1]); f.ball(CX, foot + 2, 2 * size, 2 * size, IRON); f.ball(CX - 7, FOOT - 1, 3, 1.6, ramp("4c3c24 947040 c8a060 ecd090 fff0c0"));
  return f.outline(INK);
}

export function brazier(lit: boolean, frame: number): Figure {
  const f = canvas();
  for (const k of [-1, 0, 1]) f.limb(CX + k * 3, FOOT - 14, CX + k * 8, FOOT, 1.3, 1, IRON);
  f.ball(CX, FOOT - 15, 9, 5, IRON, { bias: 0.1 }); f.row(CX - 9, FOOT - 18, 18, IRON[4]);
  if (lit) {
    const flame = ramp("9c2c0c e0641c fca838 ffe078 ffffe0");
    const lean = [0, 2, -2][frame];
    f.flat([[CX - 7, FOOT - 17], [CX - 5 + lean * 0.4, FOOT - 27], [CX + lean, FOOT - 36 - frame], [CX + 5 + lean * 0.4, FOOT - 26], [CX + 7, FOOT - 17]], flame, { bias: 0.1 }); f.flat([[CX - 3, FOOT - 17], [CX + lean * 0.5, FOOT - 27], [CX + 3, FOOT - 17]], ramp("fca838 ffd060 ffe890 fffbd0 ffffff"), { seam: false });
  } else for (const x of [-5, -1, 3]) f.ball(CX + x, FOOT - 18, 2.4, 1.6, ramp("0c0a10 1c1a22 302c36 48444e 6c6874"));
  return f.outline(INK);
}

/** A tablet somebody took a chisel to. Read, its last letters hold a little light. */
export function slab(read: boolean): Figure {
  const f = canvas();
  const s = ramp("14121c 3a3648 6a667c 9894a8 ccc8d8");
  f.rect(CX - 11, FOOT - 29, 22, 29, s[2]); f.rect(CX + 7, FOOT - 29, 4, 29, s[1]); f.row(CX - 11, FOOT - 29, 22, s[4]); f.rect(CX - 11, FOOT - 29, 1, 29, s[3]); f.rect(CX - 13, FOOT - 3, 26, 3, s[1]);
  for (let i = 0; i < 5; i += 1) f.limb(CX - 7 + i * 2, FOOT - 25 + (i % 2) * 2, CX - 3 + i * 2, FOOT - 15 - (i % 3), 0.6, 0.6, s, { bias: -1, seam: false });
  for (const [x, w] of [[-7, 3], [-2, 4], [4, 2]]) { f.rect(CX + x, FOOT - 10, w, 5, read ? 0xffe890 : s[0]); if (read) f.rect(CX + x, FOOT - 10, 1, 5, 0xffffff); }
  return f.outline(INK);
}

/** The stone that remembers whoever has touched it. */
export function waystone(known: boolean): Figure {
  const f = canvas();
  const s = ramp("101820 2c3c4c 54687c 8ca0b0 c8d8e0");
  f.flat([[CX - 9, FOOT], [CX - 7, FOOT - 24], [CX - 1, FOOT - 33], [CX + 6, FOOT - 25], [CX + 9, FOOT]], s, { bias: 0.08 }); f.flat([[CX + 2, FOOT], [CX + 1, FOOT - 31], [CX + 6, FOOT - 25], [CX + 9, FOOT]], s, { bias: -0.4, seam: false });
  const glyph = known ? 0x9cf8ff : 0x34485a;
  for (const [x, y, w, h] of [[-3, -22, 6, 1], [-1, -26, 2, 12], [-4, -16, 2, 3], [2, -16, 2, 3], [-2, -11, 4, 1]]) f.rect(CX + x, FOOT + y, w, h, glyph);
  for (const x of [-10, 9]) f.ball(CX + x, FOOT - 1, 3, 2, s, { bias: -0.2 });
  return f.outline(INK);
}

/** The king's throne, with its back to the hall. Once he has been called, one can see through it. */
export function throne(open: boolean): Figure {
  const f = canvas();
  const s = ramp("120c1c 342848 5c4c78 8c7aa8 c4b4d8");
  f.rect(CX - 12, FOOT - 38, 24, 38, s[2]); f.rect(CX + 7, FOOT - 38, 5, 38, s[1]); f.row(CX - 12, FOOT - 38, 24, s[4]);
  for (const x of [-12, 9]) { f.rect(CX + x, FOOT - 42, 3, 5, BRASS[3]); f.ball(CX + x + 1, FOOT - 43, 2, 2, BRASS); }
  f.flat([[CX - 6, FOOT - 38], [CX, FOOT - 46], [CX + 6, FOOT - 38]], BRASS, { bias: 0.2 });
  if (open) {
    f.rect(CX - 8, FOOT - 33, 15, 30, 0x2a1450); f.rect(CX - 6, FOOT - 31, 11, 26, 0x7a4ab8); f.rect(CX - 4, FOOT - 28, 7, 20, 0xc890ff); f.rect(CX - 2, FOOT - 25, 3, 14, 0xffffff);
  } else for (let i = 0; i < 6; i += 1) f.limb(CX - 7 + i * 2, FOOT - 30 + (i % 2) * 3, CX - 3 + i * 1.6, FOOT - 12 - (i % 3) * 2, 0.7, 0.6, s, { bias: -1, seam: false });
  return f.outline(INK);
}

export function shelf(): Figure {
  const f = canvas();
  f.rect(CX - 14, FOOT - 32, 28, 32, WOOD[1]); f.rect(CX - 14, FOOT - 34, 28, 3, WOOD[3]); f.row(CX - 14, FOOT - 34, 28, WOOD[4]);
  const covers = [0xb03830, 0x3868a8, 0xd8a838, 0x488848, 0x804898, 0xe0d0b0];
  for (let row = 0; row < 3; row += 1) {
    f.rect(CX - 12, FOOT - 30 + row * 10, 24, 8, 0x140c0c);
    for (let i = 0, x = 0; x < 22; i += 1) { const w = 2 + ((i * 7 + row * 3) % 3); const h = 5 + ((i * 5 + row) % 3); f.rect(CX - 12 + x, FOOT - 22 + row * 10 - h, Math.min(w, 23 - x), h, covers[(i * 5 + row * 2) % 6]); f.rect(CX - 12 + x, FOOT - 22 + row * 10 - h, 1, h, 0xf0e4cc); x += w + ((i + row) % 4 === 0 ? 1 : 0); }
    f.rect(CX - 13, FOOT - 22 + row * 10, 26, 2, WOOD[3]);
  }
  return f.outline(INK);
}

export function chest(open: boolean): Figure {
  const f = canvas();
  if (open) { f.flat([[CX - 11, FOOT - 11], [CX - 10, FOOT - 20], [CX + 10, FOOT - 20], [CX + 11, FOOT - 11]], WOOD, { bias: -0.3 }); f.ball(CX, FOOT - 11, 9.4, 3.8, ramp("7c4c10 c08820 f0c440 ffe888 ffffe0"), { bias: 0.2 }); for (const [x, y] of [[-5, -13], [1, -14], [5, -12]]) f.dot(CX + x, FOOT + y, 0xffffff); }
  else { f.ball(CX, FOOT - 11, 11.4, 8, WOOD, { clip: (_x, y) => y < FOOT - 10, bias: 0.05 }); }
  f.rect(CX - 11, FOOT - 10, 22, 10, WOOD[2]); f.row(CX - 11, FOOT - 10, 22, WOOD[1]); f.row(CX - 11, FOOT - 5, 22, WOOD[1]); f.row(CX - 11, FOOT - 1, 22, WOOD[1]);
  for (const x of [-11, -5, 3, 9]) { f.rect(CX + x, FOOT - (open ? 10 : 17), 2, open ? 10 : 17, BRASS[2]); f.rect(CX + x, FOOT - (open ? 10 : 17), 1, open ? 10 : 17, BRASS[3]); }
  f.rect(CX - 2, FOOT - 11, 4, 5, BRASS[3]); f.rect(CX - 1, FOOT - 9, 2, 2, INK);
  return f.outline(INK);
}

export function stall(): Figure {
  const f = canvas();
  for (const x of [-12, 11]) { f.rect(CX + x, FOOT - 27, 2, 27, WOOD[2]); f.rect(CX + x, FOOT - 27, 1, 27, WOOD[3]); }
  const skin = ramp("4a2a24 94603f c08a62 dcae84 f0d0a8");
  f.ball(CX, FOOT - 11, 6, 6, ramp("101830 20345c 34548a 5480b0 90b4d4")); f.ball(CX, FOOT - 18, 4.6, 4.8, skin, { bias: 0.15 }); f.ball(CX, FOOT - 15.6, 4.2, 3.4, ramp("38302e 74685c a89a84 cec2a8 ece4d0")); f.ball(CX, FOOT - 21, 5.4, 3, ramp("180e28 341f50 54347a 7c58a0 b090cc")); f.dot(CX - 2, FOOT - 18, INK); f.dot(CX + 1, FOOT - 18, INK);
  f.rect(CX - 14, FOOT - 10, 28, 10, WOOD[1]); for (let i = 0; i < 7; i += 1) { f.rect(CX - 14 + i * 4, FOOT - 10, 3, 10, WOOD[2]); f.rect(CX - 14 + i * 4, FOOT - 10, 1, 10, WOOD[3]); } f.rect(CX - 15, FOOT - 12, 30, 3, WOOD[3]); f.row(CX - 15, FOOT - 12, 30, WOOD[4]);
  for (const [x, c] of [[-9, "401010 902828 d04838 f08860 ffd0b0"], [9, "102050 2850a0 4888d8 88c0f0 d8f0ff"], [-4, "184010 388028 60b840 a0e070 e0ffc0"]] as const) { f.ball(CX + x, FOOT - 14, 2.3, 2.4, ramp(c), { bias: 0.1 }); f.rect(CX + x - 1, FOOT - 18, 2, 2, LINEN[3]); }
  for (let i = 0; i < 8; i += 1) { const t = i % 2 ? LINEN : ramp("381008 842c18 c4502c e08450 f8c090"); f.flat([[CX - 13 + i * 3.25, FOOT - 37], [CX - 9.75 + i * 3.25, FOOT - 37], [CX - 12 + i * 4, FOOT - 27], [CX - 16 + i * 4, FOOT - 27]], t, { bias: 0.06 - i * 0.03, seam: false }); f.ball(CX - 14 + i * 4, FOOT - 27, 2, 2, t, { bias: -0.2, seam: false }); }
  return f.outline(INK);
}

export function gravestone(): Figure {
  const f = canvas();
  const s = ramp("16181e 3c424c 6c747e a0a8ac d4d8d6");
  f.ball(CX, FOOT - 1, 10, 2.8, ramp("1c100c 40281c 6c4830 946a48 bc946c")); f.rect(CX - 6, FOOT - 15, 12, 13, s[2]); f.ball(CX, FOOT - 15, 6, 5.4, s, { clip: (_x, y) => y < FOOT - 14 }); f.rect(CX - 6, FOOT - 15, 1, 13, s[4]); f.rect(CX + 4, FOOT - 15, 2, 13, s[1]);
  f.rect(CX - 1, FOOT - 17, 2, 9, s[0]); f.rect(CX - 3, FOOT - 15, 6, 2, s[0]); f.ball(CX - 7, FOOT - 1.6, 2, 1.4, LEAF); f.ball(CX + 7, FOOT - 1.6, 2, 1.4, LEAF);
  return f.outline(INK);
}

/** Things that can be gathered. */
export function vein(rock: Ramp, ore: Ramp): Figure {
  const f = canvas();
  f.flat([[CX - 13, FOOT], [CX - 12, FOOT - 7], [CX - 6, FOOT - 13], [CX + 3, FOOT - 15], [CX + 10, FOOT - 10], [CX + 13, FOOT]], rock); f.flat([[CX + 2, FOOT], [CX + 3, FOOT - 15], [CX + 10, FOOT - 10], [CX + 13, FOOT]], rock, { bias: -0.42, seam: false });
  for (const [x, y, r] of [[-6, -6, 2.6], [1, -10, 2.8], [6, -4, 2.4], [-1, -3, 1.8]]) f.flat([[CX + x - r, FOOT + y], [CX + x, FOOT + y - r], [CX + x + r, FOOT + y], [CX + x, FOOT + y + r * 0.8]], ore, { bias: 0.25 });
  // Loose stones break the straight line at its feet.
  for (const [x, y, r] of [[-14, -1, 2.4], [-8, 1, 2], [-2, 0, 2.6], [5, 1, 2.2], [11, 0, 2.6], [15, 1, 1.6]]) f.ball(CX + x, FOOT + y, r, r * 0.8, rock, { bias: 0.1 });
  return f.outline(INK);
}
export function log(bark: Ramp, wood: Ramp): Figure {
  const f = canvas();
  f.limb(CX - 11, FOOT - 5, CX + 8, FOOT - 5, 4.6, 4.6, bark); for (let i = 0; i < 7; i += 1) f.rect(CX - 12 + i * 3, FOOT - 9 + (i % 3) * 2, 3, 1, bark[i % 2 ? 1 : 3]);
  f.ball(CX + 10, FOOT - 5, 3.6, 4.8, wood, { bias: 0.1 }); f.ball(CX + 10, FOOT - 5, 1.9, 2.7, wood, { bias: -0.4, seam: false }); f.dot(CX + 10, FOOT - 5, wood[4]); f.limb(CX - 3, FOOT - 8, CX - 5, FOOT - 13, 1.7, 0.9, bark); f.ball(CX - 8, FOOT - 9, 2, 1.2, LEAF);
  return f.outline(INK);
}
export function flax(stem: Ramp, petal: Ramp): Figure {
  const f = canvas();
  // Tall blades first, then the flowers, each at a height of its own so none hides the next.
  for (let i = 0; i < 9; i += 1) f.limb(CX - 4 + i, FOOT - 1, CX - 10 + i * 2.5, FOOT - 9 - ((i * 5) % 7), 0.9, 0.5, stem);
  for (const [dx, up] of [[-9, 13], [-3, 19], [4, 14], [9, 20], [1, 25]]) {
    f.limb(CX + dx * 0.3, FOOT - 1, CX + dx, FOOT - up, 0.8, 0.6, stem);
    for (const [px, py] of [[0, -2], [2, -0.5], [1.3, 1.7], [-1.3, 1.7], [-2, -0.5]]) f.ball(CX + dx + px, FOOT - up + py, 1.5, 1.4, petal, { bias: 0.12 });
    f.rect(CX + dx, FOOT - up, 1, 1, 0xffe070);
  }
  return f.outline(INK);
}
export const VEIN = ROCK;
export const [MIDDLE, FLOOR] = [CX, FOOT];
