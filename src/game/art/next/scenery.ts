import { blend, EMPTY, Figure, rand, ramp, type Ramp } from "./brush";
import { BROWN, CREAM, GOLD, RED, STEEL } from "./cast";

/** Side of a tile in art pixels. */
export const T = 24;

const LEAF = ramp("123c34 1f6640 38944a 6cc052 b8e468");
const PINE = ramp("0e3034 175048 23785a 48a468 94d480");
const TRUNK = ramp("3a1e1c 6a3e2a 966038 bc8650 dcb078");
const ROCK = ramp("3c3a4c 6a6a80 9698a8 c4c8d0 f0f4f4");
const CLIFF = ramp("4a2a28 7c4a38 a86c48 cc9460 ecc088");
const STONE = ramp("4a4a60 787c94 a4aabc ccd4dc f4f8f8");
const ROOF = { red: ramp("641c28 a03434 d4543c f08454 ffc088"), blue: ramp("1c2c5c 305494 4a7cc4 78acec c0e0ff") };

/** A crown of leaf clumps. The clumps near the light are brighter; each one covers the one behind it. */
export function tree(seed = 0, sway = 0): Figure {
  const f = new Figure(56, 66);
  f.limb(28, 48, 28, 59, 4.6, 5.4, TRUNK);
  f.limb(24, 60, 20, 62.5, 2.6, 1, TRUNK).limb(32, 60, 36.5, 62.5, 2.6, 1, TRUNK, { bias: -0.3 });
  f.rect(26, 50, 1, 9, TRUNK[1]); f.rect(30, 53, 1, 7, TRUNK[0]);
  const clumps: [number, number, number][] = [];
  for (let ring = 0; ring < 6; ring += 1) {
    const y = 13 + ring * 7.2;
    const half = [10, 17, 21.5, 22.5, 20, 12][ring];
    const n = [3, 4, 5, 6, 5, 4][ring];
    for (let i = 0; i < n; i += 1) clumps.push([28 + (n === 1 ? 0 : (i / (n - 1) - 0.5) * 2 * (half - 5)) + (rand(i, ring, seed) - 0.5) * 3, y + (rand(i, ring, seed + 3) - 0.5) * 3 - Math.abs(i / (n - 1) - 0.5) * -3, 7.6]);
  }
  for (const [x, y, r] of clumps) {
    const bias = -((x - 28) / 22) * 0.3 - ((y - 28) / 24) * 0.42 - 0.08;
    const dx = sway * (1 - y / 60) * 1.4;
    f.ball(x + dx, y, r, r * 0.88, LEAF, { bias, gloss: bias > 0.12 });
    // Leaves: a few hard notches
    for (let k = 0; k < 4; k += 1) {
      const [px, py] = [Math.round(x + dx - 4 + rand(k, x | 0, seed + 5) * 8), Math.round(y - 3 + rand(k, y | 0, seed + 6) * 6)];
      const tone = LEAF.indexOf(f.at(px, py));
      if (tone > 1) { f.dot(px, py, LEAF[tone - 1]); f.dot(px + 1, py + 1, LEAF[tone - 1]); f.dot(px + 1, py, LEAF[Math.min(4, tone + (k % 2))]); }
    }
  }
  return f.outline(0x0c2024);
}

/** Skirts of needles, each tier hanging over the one below. */
export function pine(seed = 0, sway = 0): Figure {
  const f = new Figure(50, 76);
  f.limb(25, 60, 25, 70, 3.6, 4.2, TRUNK);
  f.rect(27, 62, 1, 8, TRUNK[0]);
  for (let tier = 5; tier >= 0; tier -= 1) {
    const top = 4 + tier * 9.6;
    const half = 7 + tier * 3.1;
    const dx = sway * (1 - tier / 6) * 1.6;
    const n = 5 + tier;
    for (const pass of [0, 1]) for (let i = 0; i < n; i += 1) {
      const u = (i / (n - 1) - 0.5) * 2;
      if ((i % 2 === 0) !== (pass === 0)) continue;
      const drop = 15 - Math.abs(u) * 3 + (rand(i, tier, seed) - 0.5) * 3 + pass * 1.6;
      f.limb(25 + dx + u * 2, top + 3, 25 + dx + u * half, top + drop, 3.4, 1, PINE, { bias: -u * 0.34 - tier * 0.05 + (pass ? 0.16 : -0.08) });
    }
  }
  f.limb(25 + sway * 1.6, 3, 25 + sway * 1.5, 10, 1, 3.4, PINE, { bias: 0.2 });
  return f.outline(0x0a1c24);
}

export function rock(size: number, seed = 0): Figure {
  const f = new Figure(34, 28);
  const s = size;
  f.flat([[17 - 13 * s, 25], [17 - 11 * s, 25 - 12 * s], [17 - 4 * s, 25 - 20 * s], [17 + 5 * s, 25 - 18 * s], [17 + 12 * s, 25 - 9 * s], [17 + 13 * s, 25]], ROCK, { bias: 0.02 });
  f.flat([[17 - 11 * s, 25 - 12 * s], [17 - 4 * s, 25 - 20 * s], [17 + 5 * s, 25 - 18 * s], [17 - 1 * s, 25 - 12 * s]], ROCK, { bias: 0.4, gloss: false, seam: false });
  f.flat([[17 + 5 * s, 25 - 18 * s], [17 + 12 * s, 25 - 9 * s], [17 + 13 * s, 25], [17 + 3 * s, 25], [17 - 1 * s, 25 - 12 * s]], ROCK, { bias: -0.48, seam: false });
  f.row(17 - 8 * s, 25 - 14 * s, 4 * s, ROCK[4]);
  for (let i = 0; i < 4; i += 1) f.dot(17 - 7 * s + rand(i, seed) * 9 * s, 25 - 3 - rand(seed, i) * 7 * s, ROCK[1]);
  for (let i = 0; i < 5; i += 1) f.ball(17 - 11 * s + i * 5 * s, 25, 2.2, 1.6, LEAF, { bias: 0.1 });
  return f.outline();
}

export function bush(berries = false): Figure {
  const f = new Figure(32, 26);
  for (const [x, y, r, b] of [[9, 17, 6.6, 0], [23, 17, 6.6, -0.2], [16, 12, 7.6, 0.12], [16, 18, 6.6, -0.05]]) f.ball(x, y, r, r * 0.88, LEAF, { bias: b });
  if (berries) for (const [x, y] of [[9, 15], [15, 9], [21, 15], [14, 18], [25, 19]]) { f.rect(x, y, 2, 2, RED[2]); f.dot(x, y, RED[4]); f.dot(x + 1, y + 1, RED[1]); }
  return f.outline(0x0c2024);
}

/** Seen from the front: roof of round tiles, plaster and beams, a door and lit windows. */
export function house(color: keyof typeof ROOF): Figure {
  const f = new Figure(88, 86);
  const tones = ROOF[color];
  const [l, r, floor] = [10, 78, 82];
  // Wall
  f.rect(l, 44, r - l, floor - 44, CREAM[2]);
  for (let y = 48; y < floor; y += 1) for (let x = l; x < r; x += 1) if (rand(x >> 1, y, 7) > 0.93) f.dot(x, y, CREAM[1]);
  f.rect(l, 44, r - l, 6, 0x8c7c84);
  f.rect(l, 50, r - l, 2, CREAM[1]);
  // Foundation
  for (let x = l; x < r - 6; x += 7) { f.rect(x, 74, 7, 8, STONE[2]); f.row(x, 74, 6, STONE[3]); f.rect(x + 6, 74, 1, 8, STONE[0]); f.row(x, 81, 7, STONE[1]); }
  const beam = (x: number, y: number, w: number, h: number) => { f.rect(x, y, w, h, BROWN[2]); f.rect(x, y, h > w ? 1 : w, h > w ? h : 1, BROWN[3]); if (h > w) f.rect(x + w - 1, y, 1, h, BROWN[0]); else f.row(x, y + h - 1, w, BROWN[0]); };
  beam(l, 46, 4, 36); beam(r - 4, 46, 4, 36); beam(30, 46, 3, 36); beam(55, 46, 3, 36);
  beam(l, 72, 20, 3); beam(58, 72, 20, 3);
  // Door
  f.rect(34, 53, 20, 29, BROWN[0]); f.ball(44, 60, 9, 8, BROWN, { seam: false, bias: -0.1 }); f.rect(35, 60, 18, 22, BROWN[2]);
  for (const x of [35, 41, 47]) { f.rect(x, 56, 1, 26, BROWN[3]); f.rect(x + 5, 56, 1, 26, BROWN[1]); }
  f.rect(35, 64, 18, 2, STEEL[1]); f.rect(35, 76, 18, 2, STEEL[1]); f.rect(49, 70, 2, 3, GOLD[3]);
  // Windows
  for (const x of [16, 61]) {
    f.rect(x - 1, 54, 13, 14, BROWN[0]); f.rect(x, 55, 11, 12, 0xffd868);
    f.rect(x, 55, 11, 3, 0xffb040); f.rect(x + 1, 59, 3, 3, 0xfff4b8); f.rect(x + 5, 55, 1, 12, BROWN[1]); f.rect(x, 60, 11, 1, BROWN[1]);
    f.rect(x - 2, 68, 15, 3, BROWN[2]); f.row(x - 2, 68, 15, BROWN[3]);
    for (let i = 0; i < 5; i += 1) { f.ball(x + i * 3, 67, 1.8, 1.6, LEAF); f.dot(x + i * 3, 66, i % 2 ? 0xff7a88 : 0xffe060); }
  }
  // Chimney
  f.rect(60, 3, 11, 18, STONE[2]); f.rect(68, 3, 3, 18, STONE[1]); f.rect(58, 2, 15, 4, STONE[3]); f.row(58, 5, 15, STONE[0]);
  // Roof
  for (let row = 0; row < 8; row += 1) {
    const y = 10 + row * 5;
    const half = 30 + row * 1.7;
    for (let i = -8; i <= 8; i += 1) {
      const x = 44 + (i + (row % 2) * 0.5) * 5.4;
      if (Math.abs(x - 44) > half) continue;
      f.ball(x, y, 3.1, 5.2, tones, { bias: -((x - 44) / 44) * 0.22 + 0.1 - row * 0.03, clip: (_x, yy) => yy >= y - 2, gloss: false });
    }
  }
  f.limb(13, 8, 75, 8, 2.6, 2.6, tones, { bias: 0.1 });
  for (let x = 16; x < 75; x += 6) f.rect(x, 6, 1, 5, tones[1]);
  return f.outline(0x201420);
}

export function lamp(): Figure {
  const f = new Figure(18, 50);
  f.limb(9, 18, 9, 45, 1.5, 1.7, STEEL, { bias: -0.45 });
  f.ball(9, 46, 4, 2.2, STEEL, { bias: -0.4 });
  f.rect(4, 7, 10, 11, 0xffb038); f.rect(5, 8, 8, 9, 0xffdc70); f.rect(7, 9, 4, 6, 0xfffbe0);
  f.rect(4, 7, 1, 11, STEEL[0]); f.rect(13, 7, 1, 11, STEEL[0]); f.rect(3, 17, 12, 2, STEEL[1]);
  f.flat([[2, 7], [9, 1], [16, 7]], STEEL, { bias: -0.2 });
  return f.outline();
}

/** `phase` 0-3 moves the water. */
export function fountain(phase = 0): Figure {
  const f = new Figure(60, 54);
  f.ball(30, 38, 26, 13, STONE, { bias: -0.12 });
  f.ball(30, 33.5, 26, 12, STONE, { bias: 0.35, gloss: false });
  f.ball(30, 34, 22, 9.4, ramp("1c3c84 2c64b8 3c88dc 74bcf8 dcf8ff"), { bias: 0.02, gloss: false, seam: false });
  for (let i = 0; i < 9; i += 1) f.row(12 + ((i * 7 + phase * 2) % 34), 28 + (i % 6) * 2, 4, i % 3 ? 0x74bcf8 : 0xe8fcff);
  for (let i = -4; i <= 4; i += 1) { f.rect(30 + i * 6, 43 - Math.abs(i) * 1.6, 1, 6, STONE[1]); }
  f.limb(30, 22, 30, 35, 3, 4, STONE);
  f.ball(30, 21, 10, 4, STONE);
  f.ball(30, 19.6, 8, 2.4, ramp("1c3c84 2c64b8 3c88dc 74bcf8 dcf8ff"), { seam: false });
  f.limb(30, 8, 30, 19, 1.4, 2.2, ramp("3c88dc 74bcf8 b8e8ff e8fcff ffffff"), { seam: false });
  for (let k = 0; k < 4; k += 1) {
    const t = ((k + phase / 4) % 4) / 4;
    for (const s of [-1, 1]) f.rect(30 + s * (3 + t * 14), 9 - Math.sin(Math.min(1, t * 1.4) * Math.PI) * 4 + t * 20, 2, 3, k % 2 ? 0xe8fcff : 0xb8e8ff);
  }
  return f.outline();
}

export function sign(): Figure {
  const f = new Figure(36, 34);
  f.rect(6, 12, 4, 20, BROWN[2]); f.rect(26, 12, 4, 20, BROWN[2]); f.rect(9, 12, 1, 20, BROWN[0]); f.rect(29, 12, 1, 20, BROWN[0]);
  f.rect(3, 4, 30, 18, BROWN[1]); f.rect(5, 6, 26, 14, BROWN[3]); f.row(3, 4, 30, BROWN[4]); f.row(3, 21, 30, BROWN[0]);
  f.rect(8, 8, 8, 9, CREAM[3]); f.rect(19, 7, 9, 7, 0xffe89c); f.rect(19, 15, 6, 4, CREAM[3]);
  for (const [x, y, w] of [[9, 10, 6], [9, 12, 5], [9, 14, 6], [20, 9, 7], [20, 11, 5]]) f.row(x, y, w, BROWN[1]);
  f.dot(11, 8, RED[2]); f.dot(23, 7, RED[2]);
  return f.outline();
}

export function barrel(): Figure {
  const f = new Figure(22, 26);
  f.ball(11, 14, 8.4, 10, BROWN, { clip: (_x, y) => y > 4 && y < 24 });
  for (const y of [8, 18]) f.limb(4, y, 18, y, 1, 1, STEEL, { bias: -0.2 });
  f.ball(11, 5.5, 7, 2.6, BROWN, { bias: 0.35 });
  return f.outline();
}

export function flower(color: number, sway = 0): Figure {
  const f = new Figure(12, 14);
  f.rect(5, 6, 1, 6, LEAF[1]); f.dot(4, 10, LEAF[2]); f.dot(6, 9, LEAF[3]); f.dot(7, 8, LEAF[3]);
  f.stamp(3 + sway, 2, [".pp.", "pyyp", "pyyp", ".pp."], { p: color, y: 0xfff080 });
  return f.outline(0x1c3c34);
}

export function fence(): Figure {
  const f = new Figure(T, 26);
  for (const y of [9, 16]) { f.rect(0, y, T, 3, CREAM[2]); f.row(0, y, T, CREAM[3]); f.row(0, y + 3, T, 0x4c4050); }
  for (const x of [2, 14]) { f.flat([[x, 24], [x, 5], [x + 3, 1], [x + 6, 5], [x + 6, 24]], CREAM, { bias: 0 }); f.rect(x + 5, 5, 1, 19, CREAM[0]); f.rect(x, 5, 1, 18, CREAM[4]); }
  return f.outline();
}

/* ---------------------------------------------------------------- ground */

const GRASS = { deep: 0x3f8a4c, low: 0x5aa850, mid: 0x74c05a, high: 0x90d468 };
const WOOD = { deep: 0x2c6448, low: 0x3c7e50, mid: 0x4c9458, high: 0x68ac60 };
const PATH = { deep: 0x9a6c44, low: 0xc89858, mid: 0xe0b870, high: 0xf0d08c, shine: 0xfae4ac };
const PAVE = { deep: 0x6c7088, low: 0x9094a8, mid: 0xacb2c0, high: 0xc8ced4, shine: 0xe4e8e8 };

export type Soil = "g" | "f" | "p" | "c" | "w" | "h";

/** Paints the whole floor of a map of rows of soil keys. `phase` moves the water. */
export function ground(map: string[], phase = 0): Figure {
  const w = map[0].length * T;
  const h = map.length * T;
  const out = new Figure(w, h);
  const soil = (tx: number, ty: number) => map[Math.max(0, Math.min(map.length - 1, ty))][Math.max(0, Math.min(map[0].length - 1, tx))] as Soil;
  /** How much of `key` there is around a point: the corners of an area come out round. */
  const amount = (key: Soil, x: number, y: number) => {
    const [u, v] = [x / T - 0.5, y / T - 0.5];
    const [tx, ty] = [Math.floor(u), Math.floor(v)];
    const smooth = (t: number) => t * t * (3 - 2 * t);
    const [a, b] = [smooth(u - tx), smooth(v - ty)];
    const has = (i: number, j: number) => (soil(tx + i, ty + j) === key ? 1 : 0);
    return (has(0, 0) * (1 - a) + has(1, 0) * a) * (1 - b) + (has(0, 1) * (1 - a) + has(1, 1) * a) * b + Math.sin(x * 0.55 + y * 0.2) * 0.035 + Math.sin(y * 0.6 - x * 0.15) * 0.035;
  };
  const kinds = new Uint8Array(w * h);
  const names: Soil[] = ["g", "f", "p", "c", "w", "h"];
  for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) {
    let kind = amount("f", x, y) > 0.5 ? 1 : 0;
    if (amount("p", x, y) > 0.46) kind = 2;
    if (soil(Math.floor(x / T), Math.floor(y / T)) === "c") kind = 3;
    if (amount("w", x, y) > 0.5) kind = 4;
    if (amount("h", x, y) > 0.5) kind = 5;
    kinds[y * w + x] = kind;
  }
  const kindAt = (x: number, y: number) => kinds[Math.max(0, Math.min(h - 1, y)) * w + Math.max(0, Math.min(w - 1, x))];

  for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) {
    const kind = names[kindAt(x, y)];
    let color = GRASS.mid;
    if (kind === "g") color = GRASS.mid;
    if (kind === "f" || kind === "h") color = WOOD.mid;
    if (kind === "p") color = PATH.mid;
    if (kind === "c") {
      // Paving: big slabs in a running bond, one lit edge and one dark edge each
      const row = Math.floor(y / 12);
      const u = (x + (row % 2) * 9) % 18;
      const v = y % 12;
      const slab = rand(Math.floor((x + (row % 2) * 9) / 18), row, 4);
      color = u === 0 || v === 0 ? PAVE.deep : u === 1 || v === 1 ? PAVE.shine : u === 17 || v === 11 ? PAVE.low : slab > 0.72 ? PAVE.high : slab < 0.2 ? blend(PAVE.low, PAVE.mid, 0.5) : PAVE.mid;
      if ((u === 1 && v === 1) || (u === 17 && v === 11)) color = PAVE.deep;
    }
    if (kind === "w") {
      const wave = Math.sin((x + phase * 1.6) * 0.16 + Math.sin(y * 0.33) * 2.2) + Math.sin(y * 0.52 - phase * 0.2);
      color = wave > 1.25 ? 0x58b0f0 : wave < -1.15 ? 0x2464b8 : 0x3484d8;
    }
    out.c[y * w + x] = color;
  }

  // Motifs: small relief drawings scattered on a grid, never touching an edge
  const inside = (x: number, y: number, mw: number, mh: number, kind: number) => [[0, 0], [mw, 0], [0, mh], [mw, mh], [mw >> 1, mh >> 1]].every(([i, j]) => kindAt(x + i, y + j) === kind);
  const stampAll = (kind: number, step: number, seed: number, chance: number, mw: number, mh: number, paint: (x: number, y: number, pick: number) => void) => {
    for (let gy = 0; gy < h / step; gy += 1) for (let gx = 0; gx < w / step; gx += 1) {
      if (rand(gx, gy, seed) > chance) continue;
      const x = Math.floor(gx * step + (gy % 2) * step * 0.5 + rand(gx, gy, seed + 1) * 3);
      const y = Math.floor(gy * step + rand(gx, gy, seed + 2) * 3);
      if (inside(x, y, mw, mh, kind)) paint(x, y, rand(gx, gy, seed + 3));
    }
  };
  for (const [kind, c] of [[0, GRASS], [1, WOOD], [5, WOOD]] as const) {
    stampAll(kind, 12, 11 + kind, kind ? 0.75 : 0.62, 7, 5, (x, y, pick) => {
      const colors = { d: c.low, h: c.high, k: c.deep };
      if (pick < 0.5) out.stamp(x, y, ["h...h..", "hd.hd.h", ".dhd.hd", "..d..d."], colors);
      else if (pick < 0.85) out.stamp(x, y, [".h.h.", "dhdhd", ".d.d."], colors);
      else out.stamp(x, y, ["h.....h", ".h.h.h.", "kh.hk.h", ".khkhk.", "..kkk.."], colors);
    });
  }
  // Sand: low rounded bumps in staggered rows, as if trodden
  stampAll(2, 13, 31, 0.6, 9, 5, (x, y, pick) => {
    const colors = { h: PATH.high, d: PATH.low, s: PATH.shine };
    if (pick < 0.6) out.stamp(x, y, [".hhhhh..", "hh....d.", "h.....d.", ".d...dd.", "..ddd..."], colors);
    else if (pick < 0.85) out.stamp(x, y, [".hhh.", "h..d.", ".ddd."], colors);
    else out.stamp(x, y, [".sh.", "shhd", "hddk", ".kk."], { s: 0xf4f4f0, h: 0xc4c8d0, d: 0x9698a8, k: 0x7c5838 });
  });

  // Borders: a lip of light on the higher side and its shadow on the lower one
  const base = out.c.slice();
  const rank = [3, 4, 1, 2, 0, 9];
  for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) {
    const kind = kindAt(x, y);
    const own = rank[kind];
    const set = (color: number) => { out.c[y * w + x] = color; };
    const g = kind === 0 ? GRASS : WOOD;
    if (kind === 4) {
      // The bank: earth seen from the front below the northern shore, foam all around
      let up = 0;
      while (up < 13 && kindAt(x, y - up) === 4) up += 1;
      if (up <= 8 && y - up >= 0) { set(up <= 1 ? CLIFF[0] : up <= 6 ? ((x + (up > 3 ? 4 : 0)) % 9 === 0 ? CLIFF[0] : up <= 3 ? CLIFF[2] : CLIFF[1]) : 0xe8fcff); if (up === 8) set(0x1c4c98); }
      else if (up <= 11 && y - up >= 0) set(0x2464b8);
      else if ([[1, 0], [-1, 0], [0, 1]].some(([i, j]) => kindAt(x + i, y + j) !== 4)) set(0xe8fcff);
      else if ([[2, 0], [-2, 0], [0, 2]].some(([i, j]) => kindAt(x + i, y + j) !== 4)) set(0x88d0f8);
      continue;
    }
    if (kind === 5) continue;
    const lower = (i: number, j: number) => rank[kindAt(x + i, y + j)] < own;
    const higher = (i: number, j: number) => { const k = kindAt(x + i, y + j); return k !== 5 && rank[k] > own; };
    if (kind <= 1) {
      const soft = kind === 1 && [0, 1].includes(kindAt(x, y + 1)) && [0, 1].includes(kindAt(x + 1, y)) && [0, 1].includes(kindAt(x - 1, y)) && [0, 1].includes(kindAt(x, y - 1));
      if (lower(0, 1) || lower(1, 0) || lower(-1, 0) || lower(0, -1)) set(soft ? WOOD.low : g.deep);
      else if (lower(0, 2) || lower(2, 0) || lower(-2, 0) || lower(0, -2)) set(soft ? base[y * w + x] : g.high);
    } else if (kind === 2) {
      if (higher(0, -1) || higher(-1, 0)) set(PATH.deep);
      else if (higher(0, -2) || higher(-2, 0) || higher(0, -3)) set(PATH.low);
      else if (higher(1, 0) || higher(0, 1)) set(PATH.high);
    } else if (kind === 3 && (kindAt(x, y - 1) !== 3 || kindAt(x - 1, y) !== 3 || kindAt(x + 1, y) !== 3 || kindAt(x, y + 1) !== 3)) set(PAVE.deep);
  }

  // The high ground: a face of brown rock under its southern edge
  const FACE = 25;
  for (let x = 0; x < w; x += 1) for (let y = 1; y < h; y += 1) {
    if (kindAt(x, y - 1) !== 5 || kindAt(x, y) === 5) continue;
    const column = Math.floor((x + Math.sin(x * 0.3) * 2) / 11);
    const u = (((x + Math.sin(x * 0.3) * 2) / 11) % 1) * 11;
    const tall = FACE + Math.round((rand(column, 3) - 0.5) * 3);
    for (let k = 0; k < tall && y + k < h; k += 1) {
      const step = Math.floor((k + rand(column, 1) * 9) / 11);
      const v = (k + rand(column, 1) * 9) % 11;
      let tone = u < 1 || v < 1 ? 0 : u < 3 || v < 2.2 ? 3 : u > 8.5 || v > 8.5 ? 1 : 2;
      if (rand(column, step, 9) > 0.75 && tone === 2) tone = 3;
      let color: number = CLIFF[tone];
      if (k < 2) color = CLIFF[0];
      if (k > tall - 3) color = CLIFF[0];
      out.c[(y + k) * w + x] = color;
    }
    for (let k = 0; k < 5 && y + tall + k < h; k += 1) out.c[(y + tall + k) * w + x] = blend(out.c[(y + tall + k) * w + x], 0x241c3c, 0.4 - k * 0.06);
    // Grass hangs over the edge
    const hang = 2 + Math.round(rand(x >> 1, 5) * 3);
    for (let k = -3; k < hang; k += 1) out.c[(y + k) * w + x] = k === hang - 1 ? WOOD.deep : k < -1 ? WOOD.high : WOOD.mid;
  }
  return out;
}

export const emptyAt = (f: Figure, x: number, y: number) => f.at(x, y) === EMPTY;
