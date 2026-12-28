import { blend, Figure, rand } from "./brush";
import { cloud } from "./land";

/** The floor of the whole world, painted one screen at a time. Coordinates are the world's, so screens meet without a seam. */
export const T = 24;
export type Soil = "grass" | "ash" | "dirt" | "sand" | "snow" | "mud" | "basalt" | "cobble" | "crypt" | "cave" | "water" | "bog" | "lava" | "rock" | "wall" | "palisade" | "mirror" | "planks";
type Five = readonly [number, number, number, number, number];

const G: Five = [0x20401c, 0x2f5a26, 0x3f7430, 0x588f3a, 0x7cae4c];
const D: Five = [0x221b1a, 0x342b26, 0x463b32, 0x594c3f, 0x705f4d];
const P: Five = [0x50301c, 0x7c5230, 0xa87440, 0xc08c50, 0xd8a868];
const S: Five = [0x7c5830, 0xb08444, 0xd0a458, 0xe0bc74, 0xf0d898];
const N: Five = [0x6c88a8, 0x9cb8d0, 0xc8dce8, 0xe0ecf2, 0xfafdff];
const M: Five = [0x1c1810, 0x30281a, 0x463b26, 0x5a4c32, 0x746444];
const B: Five = [0x101116, 0x20222a, 0x32343e, 0x474a54, 0x646870];
const C: Five = [0x24262c, 0x3e424a, 0x5a5e66, 0x767a80, 0x969a9c];
const V: Five = [0x14121c, 0x2a2834, 0x403e4c, 0x565466, 0x747284];
const K: Five = [0x18141c, 0x28222e, 0x3a323e, 0x4e4452, 0x665a68];
/** Rock walls take the colour of the region they close. */
const ROCKS = {
  plain: [[0x0c0a10, 0x16121a, 0x342e3a, 0x443c48, 0x786c7c], [0x0e0c12, 0x1a161f, 0x221e28, 0x2c2633, 0x4c4452]],
  desert: [[0x20120a, 0x3a2214, 0x7a5030, 0x946840, 0xd0a468], [0x24160e, 0x4a301e, 0x5a3c26, 0x6c4a30, 0xa07c50]],
  ice: [[0x0c1828, 0x1c3450, 0x3c6488, 0x5480a4, 0xc0e4f4], [0x101c2c, 0x203850, 0x2a4660, 0x385870, 0x88b4cc]],
  ember: [[0x0e0808, 0x1c1010, 0x3a2624, 0x4c322e, 0x8c5c4c], [0x100a0a, 0x201514, 0x2a1b1a, 0x362422, 0x64443c]],
  eclipse: [[0x0a0812, 0x141024, 0x2c2448, 0x3a3058, 0xb08c40], [0x0c0a16, 0x18142a, 0x201b36, 0x2a2442, 0x584a78]],
  glass: [[0x0c1c28, 0x1a3c4c, 0x347080, 0x4c909c, 0xb8f0ec], [0x0e2028, 0x1c4048, 0x245058, 0x30626a, 0x7cc4c4]],
  reef: [[0x181410, 0x342820, 0x6c5444, 0x86705c, 0xe0b8a0], [0x1c1814, 0x40342c, 0x4e4036, 0x5e4e42, 0xa88c78]],
  paper: [[0x3a384a, 0x6a6880, 0xb8b4c8, 0xd0cce0, 0xffffff], [0x4a485a, 0x8a88a0, 0xc8c4d8, 0xdcd8ec, 0xffffff]],
  flesh: [[0x2a0c0c, 0x5a1c1c, 0xa84a44, 0xc06058, 0xffb0a0], [0x340f10, 0x6a2424, 0xc07a68, 0xd49080, 0xffc8b8]],
  brass: [[0x1c1208, 0x3c2810, 0x7a5822, 0x94702e, 0xffd88a], [0x241808, 0x4c3414, 0x8e6a2c, 0xa88038, 0xe8c070]],
  sky: [[0x1c3a5a, 0x3a6890, 0x78acd0, 0x94c4e4, 0xffffff], [0x2c4a6a, 0x5a88b0, 0xb0d8f0, 0xc8e8fa, 0xffffff]],
  spore: [[0x120c1e, 0x241a38, 0x46366a, 0x584684, 0x7affc0], [0x14201a, 0x243c30, 0x3e6a4c, 0x4e805c, 0x8affc0]],
  ash: [[0x120a08, 0x241412, 0x4a322e, 0x5e403a, 0xff9a50], [0x1c1412, 0x342826, 0x5e504c, 0x72645e, 0xb0a098]],
  void: [[0x06040c, 0x100a1e, 0x261e40, 0x342a56, 0xb0a0ff], [0x0a0714, 0x181028, 0x342860, 0x443678, 0x9a84e0]],
  honey: [[0x241404, 0x4a2c0c, 0x9a6420, 0xb87c2c, 0xffd070], [0x281806, 0x553410, 0x6a4418, 0x80541e, 0xc89440]],
  amber: [[0x1c1208, 0x382414, 0x6a4c28, 0x846034, 0xd8a850], [0x201608, 0x422c16, 0x503a20, 0x60482a, 0xa88448]],
  abyss: [[0x060a18, 0x0e1830, 0x20345c, 0x2c4674, 0x5ac0d8], [0x080e1c, 0x122038, 0x182a48, 0x203658, 0x3c6890]],
} satisfies Record<string, readonly [face: Five, top: Five]>;
export type Theme = keyof typeof ROCKS;
/** The colours of the world seen from the other side: green turns violet and sand turns to dusk. */
export function turned(color: number): number {
  const [r, g, b] = [color >> 16, (color >> 8) & 255, color & 255];
  const to = (value: number) => Math.max(0, Math.min(255, Math.round(value)));
  return (to(g * 0.62 + b * 0.22) << 16) | (to(r * 0.3 + b * 0.28) << 8) | to(g * 0.5 + r * 0.28 + b * 0.4 + 14);
}

const SOFT = new Set<Soil>(["grass", "ash", "dirt", "sand", "snow", "mud", "basalt", "water", "bog", "lava", "cave", "mirror"]);
const WET = new Set<Soil>(["water", "bog", "lava"]);
const TALL = new Set<Soil>(["rock", "wall", "palisade"]);

/** Cracked ground: distance to the border between the two nearest seeds, whose cell it is, and where in it. */
function cell(x: number, y: number, size: number, seed: number): [number, number, number, number] {
  const [gx, gy] = [Math.floor(x / size), Math.floor(y / size)];
  let [a, b, id, dx, dy] = [1e9, 1e9, 0, 0, 0];
  for (let j = -1; j <= 1; j += 1) for (let i = -1; i <= 1; i += 1) {
    const px = (gx + i + 0.15 + rand(gx + i, gy + j, seed) * 0.7) * size;
    const py = (gy + j + 0.15 + rand(gx + i, gy + j, seed + 1) * 0.7) * size;
    const far = Math.hypot(x - px, (y - py) * 1.25);
    if (far < a) { b = a; a = far; id = rand(gx + i, gy + j, seed + 2); dx = x - px; dy = y - py; } else if (far < b) b = far;
  }
  return [b - a, id, dx, dy];
}

export function paintFloor(soilAt: (tx: number, ty: number) => Soil | null, col: number, row: number, tw: number, th: number, themeAt: (tx: number, ty: number) => Theme = () => "plain", isTurned = false): Figure {
  const [w, h] = [tw * T, th * T];
  const [ox, oy] = [col * w, row * h];
  const out = new Figure(w, h);
  let [FACE, TOP]: readonly [Five, Five] = ROCKS.plain;
  let glassy = false;
  const themes = Array.from({ length: tw * th }, (_, i) => themeAt(col * tw + (i % tw), row * th + Math.floor(i / tw)));
  /** Colours follow the place a pixel lies in. */
  const dress = (x: number, y: number) => {
    const theme = themes[Math.floor(y / T) * tw + Math.floor(x / T)] ?? "plain";
    [FACE, TOP] = ROCKS[theme];
    glassy = theme === "glass";
  };
  /** Soils of the tiles in view, with two around it. */
  const pad = 2;
  const grid: Soil[] = [];
  for (let y = -pad; y < th + pad; y += 1) for (let x = -pad; x < tw + pad; x += 1) {
    const inside = soilAt(col * tw + x, row * th + y) ?? soilAt(col * tw + Math.max(0, Math.min(tw - 1, x)), row * th + Math.max(0, Math.min(th - 1, y)));
    grid.push(inside ?? "rock");
  }
  const soil = (tx: number, ty: number) => grid[(Math.max(-pad, Math.min(th + pad - 1, ty)) + pad) * (tw + pad * 2) + Math.max(-pad, Math.min(tw + pad - 1, tx)) + pad];
  const edge = 26;
  const span = w + edge * 2;
  const kinds: Soil[] = new Array(span * (h + edge * 2));
  for (let y = -edge; y < h + edge; y += 1) for (let x = -edge; x < w + edge; x += 1) {
    const own = soil(Math.floor(x / T), Math.floor(y / T));
    let kind = own;
    if (SOFT.has(own)) {
      const [wx, wy] = [x + ox, y + oy];
      const [u, v] = [x / T - 0.5, y / T - 0.5];
      const [tx, ty] = [Math.floor(u), Math.floor(v)];
      const [a, b] = [u - tx, v - ty];
      const near = [soil(tx, ty), soil(tx + 1, ty), soil(tx, ty + 1), soil(tx + 1, ty + 1)];
      if (near.some((k) => k !== own)) {
        const share = [(1 - a) * (1 - b), a * (1 - b), (1 - a) * b, a * b];
        const rough = (cloud(wx, wy, 7, 41) - 0.5) * 0.46 + (cloud(wx, wy, 3, 42) - 0.5) * 0.22;
        let best = -1;
        for (const k of new Set(near)) {
          if (!SOFT.has(k)) continue;
          let sum = 0;
          for (let i = 0; i < 4; i += 1) if (near[i] === k) sum += share[i];
          sum += WET.has(k) ? rough * 0.5 - 0.04 : k === "grass" ? -rough * 0.5 : rough;
          if (sum > best) { best = sum; kind = k; }
        }
      }
    }
    kinds[(y + edge) * span + x + edge] = kind;
  }
  const at = (x: number, y: number) => kinds[(Math.max(-edge, Math.min(h + edge - 1, y)) + edge) * span + Math.max(-edge, Math.min(w + edge - 1, x)) + edge];

  for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) {
    dress(x, y);
    const kind = at(x, y);
    const [wx, wy] = [x + ox, y + oy];
    const big = cloud(wx, wy, 34, 1) * 0.6 + cloud(wx, wy, 13, 2) * 0.4;
    const pick = (tones: Five, a: number, b: number, low: number, high: number) => tones[big + a > high ? 3 : big + b < low ? 1 : 2];
    let color = 0;
    if (kind === "grass") { color = pick(G, (cloud(wx, wy, 4, 4) - 0.5) * 0.35, (cloud(wx, wy, 4, 5) - 0.5) * 0.3, 0.36, 0.6); if (glassy) color = blend(color, 0x58a8a8, 0.45); }
    else if (kind === "dirt") color = pick(P, (cloud(wx, wy * 1.6, 6, 6) - 0.5) * 0.5, (cloud(wx, wy * 1.6, 5, 7) - 0.5) * 0.4, 0.36, 0.62);
    else if (kind === "sand") {
      const wave = Math.sin(wy * 0.44 + Math.sin(wx * 0.05 + cloud(wx, wy, 30, 14) * 5) * 2 + cloud(wx, wy, 24, 15) * 5) * (0.8 + cloud(wx, wy, 34, 18) * 0.32);
      color = wave > 0.93 ? blend(S[4], S[3], 0.45) : wave < -0.95 ? blend(S[1], S[2], 0.35) : big > 0.6 ? S[3] : S[2];
      if (glassy) color = blend(color, wave > 0.86 ? 0xe0ffff : 0x7cc4cc, 0.42);
    } else if (kind === "snow") {
      const wave = Math.sin(wy * 0.2 + cloud(wx, wy, 36, 16) * 7) * (0.76 + cloud(wx, wy, 30, 19) * 0.36);
      color = wave > 0.93 ? N[4] : wave < -0.95 ? blend(N[1], N[2], 0.72) : big > 0.5 ? N[3] : blend(N[2], N[3], 0.4);
      if (glassy) color = blend(color, wave > 0.93 ? 0xf0ffff : 0x6cc8d0, 0.5);
    } else if (kind === "mud") { color = pick(M, (cloud(wx, wy * 1.5, 5, 17) - 0.5) * 0.5, (cloud(wx, wy * 1.5, 5, 18) - 0.5) * 0.5, 0.4, 0.6); if (cloud(wx, wy * 1.7, 11, 19) > 0.78) color = cloud(wx, wy * 1.7, 11, 19) > 0.8 ? 0x2c3a38 : 0x1c1810; }
    else if (kind === "ash") {
      const [far, id] = cell(wx, wy, 22, 60);
      color = D[far < 0.9 && cloud(wx, wy, 18, 61) > 0.46 ? 0 : big + (id - 0.5) * 0.3 + (cloud(wx, wy, 4, 8) - 0.5) * 0.3 > 0.6 ? 3 : big < 0.3 ? 1 : 2];
      // The Glass Garden: panes set in lead, green and violet by turns
      if (glassy) { const [pane, tone, dx, dy] = cell(wx, wy, 19, 62); color = pane < 1.1 ? 0x1c2c38 : dx + dy < -5 && pane < 3.4 ? 0xc8f4f0 : blend(tone > 0.66 ? 0x6c9cb8 : tone > 0.33 ? 0x5c9c94 : 0x7c7cb0, 0x24404c, 0.34 + (dx - dy) * 0.012); }
    } else if (kind === "basalt") {
      const [far, id, dx, dy] = cell(wx, wy, 14, 65);
      color = B[far < 1.2 ? 0 : dx + dy < -4 && far < 3 ? 4 : id > 0.62 ? 3 : id < 0.2 ? 1 : 2];
      if (far < 1 && cloud(wx, wy, 20, 66) > 0.62) color = cloud(wx, wy, 20, 66) > 0.7 ? 0xf08828 : 0xa03c14;
    } else if (kind === "cave") {
      const [far, id, dx, dy] = cell(wx, wy, 17, 70);
      color = K[far < 1 ? 1 : dx + dy < -5 && far < 3 ? 4 : id + (cloud(wx, wy, 5, 9) - 0.5) * 0.4 > 0.5 ? 3 : 2];
    } else if (kind === "cobble") {
      // Worn paving: pale stones, soft joints, and a little moss where few people walk.
      const [far, id, dx, dy] = cell(wx, wy, 11.5, 80);
      const worn = cloud(wx, wy, 60, 81);
      const stone = [0x8b8479, 0x979084, 0xa19a8d, 0xaca496][Math.min(3, Math.floor((id * 0.75 + worn * 0.45) * 3.4))];
      color = far < 0.9 ? (worn < 0.36 && id > 0.5 ? 0x66734c : 0x6d675e) : far < 2 ? (dx + dy < 0 ? 0xbab2a3 : 0x7e776c) : stone;
    } else if (kind === "crypt") {
      const line = Math.floor(wy / 12);
      const [u, v] = [(wx + (line % 2) * 6) % 12, wy % 12];
      const slab = rand(Math.floor((wx + (line % 2) * 6) / 12), line, 71);
      color = V[u === 0 || v === 0 ? 0 : u === 1 || v === 1 ? 4 : u === 11 || v === 11 ? 1 : slab > 0.72 ? 3 : slab < 0.16 ? 1 : 2];
      if (slab > 0.9 && Math.abs(u - v * 0.7 - 2 + Math.sin(v) * 1.2) < 0.7) color = V[0];
    } else if (kind === "water") {
      const wave = Math.sin(wx * 0.17 + Math.sin(wy * 0.31) * 2.1) + Math.sin(wy * 0.5) + (cloud(wx, wy, 6, 12) - 0.5) * 1.2;
      color = wave > 1.25 ? 0x68a8d0 : wave > 0.9 ? 0x4488b8 : wave < -1.1 ? 0x1c4478 : 0x2c6498;
    } else if (kind === "planks") {
      const v = wy % 10;
      const seam = (wx + Math.floor(wy / 10) * 17) % 34;
      const grain = cloud(wx, wy * 5, 9, 98);
      color = v === 0 ? 0x2c1c14 : seam === 0 ? 0x3c281c : v === 1 ? 0xb48858 : grain > 0.62 ? 0x9c7044 : grain < 0.34 ? 0x744e30 : 0x88603c;
    } else if (kind === "mirror") {
      // A sea of dark glass with the stars below it.
      const star = rand(Math.floor(wx / 3), Math.floor(wy / 3), 95);
      const drift = cloud(wx, wy, 26, 96);
      const [far] = cell(wx, wy, 44, 97);
      color = star > 0.992 && wx % 3 === 1 && wy % 3 === 1 ? 0xffffff : star > 0.975 && wx % 3 === 1 && wy % 3 === 1 ? 0x9cb4f0 : far < 0.7 ? 0x4c5ca0 : drift > 0.66 ? 0x2a2460 : drift > 0.5 ? 0x1c1a48 : 0x121236;
    } else if (kind === "bog") {
      const wave = Math.sin(wx * 0.13 + Math.sin(wy * 0.27) * 2) + Math.sin(wy * 0.42) + (cloud(wx, wy, 7, 13) - 0.5) * 1.4;
      color = wave > 1.2 ? 0x74844c : wave > 0.8 ? 0x546c3c : wave < -1 ? 0x1c2c20 : 0x34482c;
    } else if (kind === "lava") {
      const [far, id] = cell(wx + Math.sin(wy * 0.2) * 2, wy, 15, 85);
      color = far < 1.4 ? 0xfff0a0 : far < 2.8 ? 0xffb838 : far < 4.4 ? 0xf07820 : id > 0.55 ? 0xb83814 : id > 0.2 ? 0x8c2410 : 0x5c1810;
    }
    out.c[y * w + x] = color;
  }

  // Small things that lie about, drawn as little reliefs
  const free = (x: number, y: number, mw: number, mh: number, kind: Soil) => x >= 0 && y >= 0 && x + mw < w && y + mh < h && at(x, y) === kind && at(x + mw, y) === kind && at(x, y + mh) === kind && at(x + mw, y + mh) === kind;
  const stone = (tones: Five, k: number) => ({ s: tones[4], m: tones[3], d: tones[2], k });
  for (let gy = Math.floor(oy / 7); gy < (oy + h) / 7; gy += 1) for (let gx = Math.floor(ox / 7); gx < (ox + w) / 7; gx += 1) {
    const [x, y] = [Math.floor(gx * 7 + rand(gx, gy, 20) * 6) - ox, Math.floor(gy * 7 + rand(gx, gy, 21) * 6) - oy];
    if (x < 0 || y < 0 || x >= w || y >= h) continue;
    dress(x, y);
    const [luck, pick] = [rand(gx, gy, 22), rand(gx, gy, 23)];
    if (luck < 0.62 && free(x, y, 6, 5, "grass")) {
      if (pick < 0.55) out.stamp(x, y, ["h..h..", "hl.hl.", ".kl.kl"], { h: G[4], l: G[3], k: G[0] });
      else if (pick < 0.92) out.stamp(x, y, [".h..", "h.lh", "kl.k"], { h: G[4], l: G[3], k: G[1] });
      else if (pick < 0.985) out.stamp(x, y, [".f.", "fyf", ".f.", ".g."], { f: glassy ? 0xf0b0e0 : [0xe0d8c8, 0xc86060, 0xa890c8][(gx + gy) % 3], y: 0xe0b850, g: G[4] });
      else out.stamp(x, y, [".rwr.", "rrrwr", ".ccc.", "..c.."], { r: 0xc04030, w: 0xf4e8d8, c: 0xd8c8a8 });
    } else if (luck < 0.24 && free(x, y, 7, 5, "dirt")) {
      if (pick < 0.4) out.stamp(x, y, [".sm.", "smdk", ".kk."], stone(C, P[0]));
      else if (pick < 0.7) out.stamp(x, y, ["llll...", "..kkkkk", "......k"], { l: P[4], k: P[1] });
      else out.stamp(x, y, ["ll", "kk"], { l: P[4], k: P[1] });
    } else if (luck < 0.36 && !glassy && free(x, y, 7, 6, "ash")) {
      if (pick < 0.45) out.stamp(x, y, ["h...h..", "l.h.l.h", ".ll.ll.", "..kkk.."], { h: 0x8c7c54, l: 0x6c6044, k: D[0] });
      else if (pick < 0.8) out.stamp(x, y, [".sm..", "smmd.", ".kkkk"], stone([0, 0, 0x34363e, 0x565a62, 0x7e828a], D[0]));
      else if (pick > 0.96) out.stamp(x, y, ["ww..w", ".wwww", "w...w"], { w: 0xa89c80 });
    } else if (luck < 0.14 && free(x, y, 8, 5, "sand")) {
      if (pick < 0.5) out.stamp(x, y, [".sm..", "smmd.", ".kkkk"], stone(glassy ? [0, 0, 0x5898b0, 0x98d8e8, 0xf0ffff] : [0, 0, 0x946840, 0xb88c58, 0xe0bc88], S[1]));
      else if (pick < 0.62) out.stamp(x, y, ["w.w.w", ".www.", "w.w.w", ".www."], { w: 0xf4e8cc });
      else if (glassy) out.stamp(x, y, ["..w..", ".wc..", "wccd.", ".kkk."], { w: 0xffffff, c: 0xa8e8f0, d: 0x58a8c0, k: S[1] });
    } else if (luck < 0.2 && free(x, y, 6, 4, "snow")) {
      if (pick < 0.6) out.stamp(x, y, [".ww.", "wwww", ".kkkk"], { w: N[4], k: N[1] }); else if (pick < 0.75) out.stamp(x, y, [".sm.", "smdk", ".kk."], stone(C, N[0])); else out.stamp(x, y, ["w", "k"], { w: 0xffffff, k: N[1] });
    } else if (luck < 0.24 && free(x, y, 6, 4, "mud")) {
      if (pick < 0.5) out.stamp(x, y, ["h.h.", "hlhl", ".kk."], { h: 0x7c8c4c, l: 0x566838, k: M[0] }); else out.stamp(x, y, [".sm.", "smdk", ".kk."], stone(M, M[0]));
    } else if (luck < 0.12 && free(x, y, 7, 4, "bog")) {
      if (pick < 0.6) out.stamp(x, y, [".hhhl.", "hhh.ll", ".lllk."], { h: 0x8cac54, l: 0x5c7c3c, k: 0x1c2c20 }); else out.stamp(x, y, [".w.", "wdw", ".w."], { w: 0xa8b87c, d: 0x546c3c });
    } else if (luck < 0.2 && free(x, y, 6, 4, "cave")) out.stamp(x, y, [".s..", "smd.", ".kkk"], stone(K, K[0]));
    else if (luck < 0.03 && free(x, y, 6, 5, "crypt")) out.stamp(x, y, ["ww..w", ".wwww", "w...w"], { w: 0x9c9484 });
  }

  // Where two soils meet
  const base = out.c.slice();
  for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) {
    dress(x, y);
    const kind = at(x, y);
    const set = (color: number) => { out.c[y * w + x] = color; };
    const near = (i: number, j: number) => at(x + i, y + j);
    if (kind === "grass") {
      const open = (i: number, j: number) => near(i, j) !== "grass" && !TALL.has(near(i, j));
      if (open(0, 1) || open(1, 0) || open(-1, 0) || open(0, -1)) set(G[0]); else if ((open(0, 2) || open(2, 0) || open(-2, 0) || open(0, -2)) && rand(x, y, 50) > 0.35) set(G[4]);
    } else if (WET.has(kind)) {
      let up = 0;
      while (up < 14 && at(x, y - up) === kind) up += 1;
      const hot = kind === "lava";
      const foam = kind === "water" ? 0xb4d8e4 : kind === "bog" ? 0x8c9c64 : 0xffd060;
      if (up <= 8) set(up <= 1 ? 0x1c1410 : up <= 7 ? (hot ? B[up > 5 ? 0 : 1] : P[rand(x >> 2, up >> 1, 51) > 0.6 ? 0 : 1]) : foam);
      else if (up <= 11 && !hot) set(blend(base[y * w + x], 0x0c1420, 0.5));
      else if (near(1, 0) !== kind || near(-1, 0) !== kind || near(0, 1) !== kind) set(foam);
      else if (near(2, 0) !== kind || near(-2, 0) !== kind || near(0, 2) !== kind) set(blend(base[y * w + x], foam, 0.35));
    } else if (SOFT.has(kind)) {
      if (near(0, -1) === "grass" || near(-1, 0) === "grass") set(blend(base[y * w + x], 0x140c10, 0.5));
      else if (near(0, -2) === "grass") set(blend(base[y * w + x], 0x140c10, 0.26));
      else if ([[1, 0], [0, 1]].some(([i, j]) => near(i, j) !== kind && SOFT.has(near(i, j)) && !WET.has(near(i, j)) && near(i, j) !== "grass")) set(blend(base[y * w + x], 0x140c10, 0.24));
    }
  }

  // Standing rock, masonry and logs: a top seen from above and a face seen from the front
  for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) {
    dress(x, y);
    const kind = at(x, y);
    if (!TALL.has(kind)) continue;
    const [wx, wy] = [x + ox, y + oy];
    let below = 0;
    while (below < 26 && at(x, y + below) === kind) below += 1;
    const open = below < 26;
    const side = at(x - 1, y) !== kind || at(x + 1, y) !== kind;
    const lip = at(x, y - 1) !== kind;
    let color: number;
    if (kind === "rock") {
      if (open && below <= 22) {
        const [far, id, dx, dy] = cell(wx, wy * 0.7, 10, 90);
        color = below < 3 ? FACE[0] : far < 1 ? FACE[1] : dx + dy < -2 && far < 3 ? blend(FACE[3], FACE[4], 0.4) : id > 0.5 ? FACE[3] : FACE[2];
        if (below > 20) color = FACE[4];
      } else { const [far, id] = cell(wx, wy, 13, 91); color = side || lip ? TOP[4] : far < 1 ? TOP[0] : id > 0.78 ? TOP[3] : id > 0.45 ? TOP[2] : TOP[1]; }
    } else if (kind === "palisade") {
      const u = wx % 6;
      const log = Math.floor(wx / 6);
      const tall = 21 + Math.round(rand(log, 5) * 3);
      const tip = Math.abs(u - 2.5);
      if (open && below <= tall) { color = below > tall - 5 && tip > (tall - below) * 0.7 ? 0x1c120e : u === 5 ? 0x24140e : u === 0 ? 0xa87c50 : u === 1 ? 0x8c6240 : u === 4 ? 0x4c3020 : 0x6e4a30; if (below === 9 || below === 15) color = u % 2 ? 0xa89468 : 0x74603c; if (below < 2) color = 0x140c0a; }
      else color = side ? 0x24140e : u === 5 ? 0x24140e : (wy + log * 3) % 7 === 0 ? 0x4c3020 : u < 2 ? 0x8c6240 : 0x5e3e28;
    } else if (open && below <= 17) {
      const line = Math.floor((17 - below) / 5);
      const [u, v] = [(wx + (line % 2) * 6) % 12, (17 - below) % 5];
      color = below < 2 ? 0x141014 : u === 0 || v === 0 ? 0x2a1e1e : v === 1 ? 0x9c6c54 : rand(Math.floor((wx + (line % 2) * 6) / 12), line, 92) > 0.6 ? 0x644036 : 0x7e5444;
    } else {
      const [u, v] = [(wx + (Math.floor(wy / 12) % 2) * 9) % 18, wy % 12];
      color = side || lip ? 0x3c3834 : u === 0 || v === 0 ? 0x5c564e : u === 1 || v === 1 ? 0xaca492 : cloud(wx, wy, 5, 93) > 0.6 ? 0x98907e : 0x867e6e;
      if (open && below === 18) color = 0xc0b8a4;
    }
    out.c[y * w + x] = color;
  }
  // What it throws on the ground in front of it
  for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) {
    dress(x, y);
    if (TALL.has(at(x, y))) continue;
    for (let k = 1; k <= 7; k += 1) if (TALL.has(at(x, y - k))) { out.c[y * w + x] = blend(out.c[y * w + x], 0x0c0a16, 0.55 - k * 0.06); break; }
  }
  if (isTurned) for (let i = 0; i < out.c.length; i += 1) if (kinds[(Math.floor(i / w) + edge) * span + (i % w) + edge] !== "mirror") out.c[i] = turned(out.c[i]);
  return out;
}
