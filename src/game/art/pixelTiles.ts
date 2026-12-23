import { GROUND_GRID, TILE_GRID, VIEW_H, VIEW_W } from "../content/data";
import { ART_TILE, Pix, darker, hash, lighter, mix, smoothNoise } from "./pixelArt";
import type { MaterialId, TileType } from "../types";

const OUTLINE = "#1b1424";
type Ground = "grass" | "dirt" | "cobble" | "wall" | "cave" | "rock" | "ash" | "water" | "sand" | "mud" | "bog" | "crypt" | "lava" | "palisade" | "snow" | "basalt";

function groundOf(tile: TileType): Ground {
  switch (tile) {
    case "grass":
    case "tree":
      return "grass";
    case "dirt":
      return "dirt";
    case "cobble":
    case "fountain":
    case "merchant":
    case "board":
    case "house":
      return "cobble";
    case "wall":
      return "wall";
    case "cave_floor":
    case "torch":
      return "cave";
    case "cave_wall":
      return "rock";
    case "dark_grass":
    case "dead_tree":
      return "ash";
    case "water":
      return "water";
    case "sand":
    case "cactus":
      return "sand";
    case "snow":
      return "snow";
    case "basalt":
      return "basalt";
    case "mud":
      return "mud";
    case "bog":
      return "bog";
    case "crypt_floor":
    case "crawl_door":
    case "crawl_gate":
    case "chest":
    case "tomb":
      return "crypt";
    case "lava":
      return "lava";
    case "palisade":
      return "palisade";
    case "gate":
    case "tent":
    case "npc":
      return "dirt";
  }
}

function groundAt(ax: number, ay: number): Ground | null {
  const tile = GROUND_GRID[Math.floor(ay / ART_TILE)]?.[Math.floor(ax / ART_TILE)];
  return tile ? groundOf(tile) : null;
}

const solid = (ground: Ground | null) => ground === "wall" || ground === "rock" || ground === "palisade";

/** Bends straight tile borders into a natural edge. Walls and rock keep theirs. */
function bentGround(ax: number, ay: number): Ground | null {
  const own = groundAt(ax, ay);
  if (!own || solid(own)) return own;
  const bent = groundAt(
    ax + Math.round((smoothNoise(ax, ay, 4, 1) - 0.5) * 8),
    ay + Math.round((smoothNoise(ax, ay, 4, 2) - 0.5) * 8),
  );
  return bent && !solid(bent) ? bent : own;
}

const GRASS = ["#2f6f3c", "#43903f", "#5cab45", "#8ccc58"];
const DIRT = ["#7d5638", "#a07647", "#bb9159", "#d9b57c"];
const STONE = ["#858a9c", "#949aa8", "#a6aab2"];

function grassPixel(ax: number, ay: number): string {
  const n = smoothNoise(ax, ay, 11, 3) * 0.7 + smoothNoise(ax, ay, 4, 4) * 0.3;
  // Blades: short vertical strokes, two pixels tall.
  if (hash(ax, ay, 5) > 0.955 || hash(ax, ay + 1, 5) > 0.955) return n > 0.5 ? GRASS[3] : GRASS[2];
  if (hash(ax, ay - 1, 5) > 0.955) return GRASS[0];
  return n > 0.62 ? GRASS[2] : n > 0.36 ? GRASS[1] : mix(GRASS[0], GRASS[1], 0.5);
}

function dirtPixel(ax: number, ay: number): string {
  if (hash(ax, ay, 6) > 0.975) return DIRT[3];
  if (hash(ax, ay - 1, 6) > 0.975) return DIRT[0];
  return smoothNoise(ax, ay, 6, 7) > 0.55 ? DIRT[2] : DIRT[1];
}

const CAVE = ["#4a3d4c", "#5e4f5b", "#6e5d64", "#8a767a"];
const ASH = ["#3a302e", "#54483c", "#665745", "#8a7656"];

function cavePixel(ax: number, ay: number): string {
  if (hash(ax, ay, 21) > 0.978) return CAVE[3];
  if (hash(ax, ay - 1, 21) > 0.978) return CAVE[0];
  const n = smoothNoise(ax, ay, 7, 22) * 0.65 + smoothNoise(ax, ay, 3, 23) * 0.35;
  return n > 0.6 ? CAVE[2] : n > 0.3 ? CAVE[1] : mix(CAVE[0], CAVE[1], 0.4);
}

function ashPixel(ax: number, ay: number): string {
  // Dry cracks follow the ridges of the noise.
  const ridge = Math.abs(smoothNoise(ax, ay, 9, 24) - 0.5);
  if (ridge < 0.018) return ASH[0];
  if (hash(ax, ay, 25) > 0.972 || hash(ax, ay + 1, 25) > 0.972) return ASH[3];
  return smoothNoise(ax, ay, 8, 26) > 0.52 ? ASH[2] : ASH[1];
}

function waterPixel(ax: number, ay: number): string {
  return smoothNoise(ax, ay * 3, 6, 27) > 0.68 ? "#7cc4ee" : smoothNoise(ax, ay, 8, 28) > 0.5 ? "#3a86c8" : "#2f74b5";
}

const SAND = ["#b98a4e", "#d2a862", "#e0bb76", "#f0d598"];
const MUD = ["#33402f", "#475339", "#58633f", "#7d8450"];

function sandPixel(ax: number, ay: number): string {
  // Wind ripples: long bands that bend with the noise.
  const ripple = (ay + smoothNoise(ax, ay, 14, 101) * 14) % 7;
  if (hash(ax, ay, 102) > 0.985) return SAND[0];
  if (ripple < 1) return SAND[3];
  return ripple > 5.4 ? mix(SAND[0], SAND[1], 0.6) : smoothNoise(ax, ay, 9, 103) > 0.5 ? SAND[2] : SAND[1];
}

function snowPixel(ax: number, ay: number): string {
  if (hash(ax, ay, 121) > 0.985) return "#ffffff";
  const drift = Math.sin((ax + smoothNoise(ax, ay, 14, 122) * 18) / 5 + ay / 3);
  return drift > 0.86 ? "#b9d3e8" : smoothNoise(ax, ay, 9, 123) > 0.55 ? "#e8f3fa" : "#d8e8f4";
}

/** Cold lava, with the heat still showing in a few cracks. */
function basaltPixel(ax: number, ay: number): string {
  const n = smoothNoise(ax, ay, 7, 124) * 0.7 + smoothNoise(ax, ay, 3, 125) * 0.3;
  const crack = Math.abs(n - 0.5);
  if (crack < 0.018 && smoothNoise(ax, ay, 22, 126) > 0.62) return "#d8582c";
  if (crack < 0.028) return "#2a2028";
  return n > 0.56 ? "#5f505a" : n > 0.42 ? "#534650" : "#483c46";
}

function mudPixel(ax: number, ay: number): string {
  if (hash(ax, ay, 104) > 0.96 || hash(ax, ay + 1, 104) > 0.96) return MUD[3];
  const n = smoothNoise(ax, ay, 9, 105) * 0.7 + smoothNoise(ax, ay, 3, 106) * 0.3;
  return n > 0.64 ? MUD[2] : n > 0.34 ? MUD[1] : MUD[0];
}

function bogPixel(ax: number, ay: number): string {
  if (smoothNoise(ax, ay, 4, 107) > 0.76) return "#7fa04a";
  return smoothNoise(ax, ay * 3, 7, 108) > 0.68 ? "#5d8a6a" : smoothNoise(ax, ay, 8, 109) > 0.5 ? "#2f5a4c" : "#264a42";
}

function lavaPixel(ax: number, ay: number): string {
  const n = smoothNoise(ax, ay, 6, 110) * 0.7 + smoothNoise(ax, ay, 3, 111) * 0.3;
  const vein = Math.abs(n - 0.5);
  return vein < 0.05 ? "#fff0a0" : vein < 0.11 ? "#ffc04a" : vein < 0.2 ? "#ff7a2a" : n > 0.5 ? "#c63a20" : "#8e2420";
}

function cryptPixel(ax: number, ay: number): string {
  const x = ax % 8;
  const y = ay % 8;
  if (x === 7 || y === 7) return "#2b2836";
  const slab = hash(Math.floor(ax / 8), Math.floor(ay / 8), 112);
  if (slab > 0.93 && x === y) return "#2b2836";
  const base = slab > 0.66 ? "#666379" : slab > 0.3 ? "#5a576c" : "#504d62";
  if (x === 0 || y === 0) return lighter(base, 0.12);
  return hash(ax, ay, 113) > 0.96 ? darker(base, 0.2) : base;
}

function palisadePixel(ax: number, ay: number): string {
  const y = ay % ART_TILE;
  const log = Math.floor(ax / 4);
  const x = ax % 4;
  const front = groundAt(ax, ay + ART_TILE) !== "palisade";
  const back = groundAt(ax, ay - ART_TILE) !== "palisade";
  const tone = ["#7a5232", "#8a5f3a", "#6d482c"][Math.floor(hash(log, Math.floor(ay / ART_TILE), 114) * 3)];
  // Sharpened tips along the top edge.
  if (back && y < 3 && Math.abs(x - 1.5) > y * 0.75) return "#2c1d18";
  if (x === 3) return "#38241a";
  if (front && (y === 7 || y === 12)) return "#4a4450";
  const lit = x === 0 ? lighter(tone, 0.22) : tone;
  return front ? darker(lit, Math.max(0, y - 8) * 0.035) : hash(ax, ay, 115) > 0.92 ? darker(lit, 0.25) : lit;
}

function rockPixel(ax: number, ay: number): string {
  const y = ay % ART_TILE;
  const below = groundAt(ax, ay + ART_TILE);
  if (below !== null && !solid(below) && y >= 5) {
    // Cliff face: uneven vertical slabs, darker towards the floor.
    if (y === 5) return "#8d7c86";
    const slab = Math.floor((ax + smoothNoise(ax, ay, 5, 29) * 4) / 4);
    const base = ["#5f515d", "#6b5c67", "#544752"][Math.floor(hash(slab, 0, 30) * 3)];
    const edge = Math.floor((ax + 1 + smoothNoise(ax + 1, ay, 5, 29) * 4) / 4) !== slab;
    return darker(base, (edge ? 0.35 : 0) + Math.max(0, y - 9) * 0.05);
  }
  const lit = !solid(groundAt(ax, ay - 1)) || !solid(groundAt(ax - 1, ay));
  if (lit && groundAt(ax, ay - 1) !== null && groundAt(ax - 1, ay) !== null) return "#6b5c67";
  const n = smoothNoise(ax, ay, 6, 31);
  if (Math.abs(n - 0.5) < 0.035) return "#241d28";
  return n > 0.5 ? "#3d333f" : "#342b37";
}

function cobblePixel(ax: number, ay: number): string {
  const cell = 6;
  const gx = Math.floor(ax / cell);
  const gy = Math.floor(ay / cell);
  let near = 99;
  let second = 99;
  let id = 0;
  let dx = 0;
  let dy = 0;
  for (let j = -1; j <= 1; j += 1) {
    for (let i = -1; i <= 1; i += 1) {
      const cx = (gx + i + 0.2 + hash(gx + i, gy + j, 8) * 0.6) * cell;
      const cy = (gy + j + 0.2 + hash(gx + i, gy + j, 9) * 0.6) * cell;
      const dist = Math.hypot(ax - cx, (ay - cy) * 1.15);
      if (dist < near) {
        second = near;
        near = dist;
        id = hash(gx + i, gy + j, 10);
        dx = ax - cx;
        dy = ay - cy;
      } else if (dist < second) second = dist;
    }
  }
  if (second - near < 1) return "#6d7380";
  const base = STONE[id > 0.7 ? 2 : id > 0.25 ? 1 : 0];
  if (dx + dy < -2.2) return lighter(base, 0.13);
  if (dx + dy > 2.4) return darker(base, 0.08);
  return base;
}

function wallPixel(ax: number, ay: number): string {
  const ty = Math.floor(ay / ART_TILE);
  const y = ay % ART_TILE;
  const frontVisible = groundAt(ax, ay + ART_TILE) !== "wall";
  if (frontVisible && y >= 6) {
    const row = Math.floor((y - 6) / 3);
    const inRow = (y - 6) % 3;
    const shifted = ax + (row % 2) * 4;
    if (y === 6) return "#3f2f35";
    if (inRow === 2 || shifted % 8 === 7) return "#5b3d3a";
    const tone = hash(Math.floor(shifted / 8), row + ty * 5, 12);
    const brick = tone > 0.66 ? "#a8674f" : tone > 0.3 ? "#965945" : "#854d3f";
    return inRow === 0 ? lighter(brick, 0.14) : brick;
  }
  // Top of the wall: pale capstones, lit on the edges that face open ground.
  const openLeft = groundAt(ax - 1, ay) !== "wall";
  const openRight = groundAt(ax + 1, ay) !== "wall";
  if (groundAt(ax, ay - 1) !== "wall" || openLeft) return "#d8c7a8";
  if (openRight) return "#8f7f70";
  const course = Math.floor(ay / 8);
  const along = ax + (course % 2) * 8;
  if (ay % 8 === 7 || along % 16 === 15) return "#95846f";
  const slab = hash(Math.floor(along / 16), course, 13) > 0.5 ? "#b8a78e" : "#b0a087";
  return ay % 8 === 0 ? lighter(slab, 0.18) : hash(ax, ay, 13) > 0.95 ? "#a69680" : slab;
}

/** Paints one screen of the world. Neighbouring screens are read too, so the edges match up. */
export function buildGround(col = 0, row = 0): Pix {
  const pix = new Pix(VIEW_W * ART_TILE, VIEW_H * ART_TILE);
  const left = col * VIEW_W;
  const top = row * VIEW_H;
  const ox = left * ART_TILE;
  const oy = top * ART_TILE;
  for (let ay = oy; ay < oy + pix.h; ay += 1) {
    for (let ax = ox; ax < ox + pix.w; ax += 1) {
      const ground = bentGround(ax, ay);
      if (!ground) continue;
      let color: string;
      if (ground === "wall") color = wallPixel(ax, ay);
      else if (ground === "grass") {
        const below = bentGround(ax, ay + 1);
        color = below && below !== "grass" && !solid(below) ? GRASS[0] : grassPixel(ax, ay);
      } else if (ground === "dirt") {
        color = bentGround(ax, ay - 1) === "grass" ? DIRT[0] : dirtPixel(ax, ay);
      } else if (ground === "cave") color = cavePixel(ax, ay);
      else if (ground === "rock") color = rockPixel(ax, ay);
      else if (ground === "ash") color = bentGround(ax, ay - 1) === "grass" ? ASH[0] : ashPixel(ax, ay);
      else if (ground === "water") color = waterPixel(ax, ay);
      else if (ground === "palisade") color = palisadePixel(ax, ay);
      else if (ground === "sand") color = sandPixel(ax, ay);
      else if (ground === "snow") color = snowPixel(ax, ay);
      else if (ground === "basalt") color = basaltPixel(ax, ay);
      else if (ground === "mud") color = mudPixel(ax, ay);
      else if (ground === "bog") color = bentGround(ax, ay - 1) === "mud" ? "#1c332e" : bogPixel(ax, ay);
      else if (ground === "lava") color = bentGround(ax, ay - 1) !== "lava" ? "#4a1c1c" : lavaPixel(ax, ay);
      else if (ground === "crypt") color = cryptPixel(ax, ay);
      else color = cobblePixel(ax, ay);
      if (!solid(ground) && ay % ART_TILE < 3 && solid(groundAt(ax, ay - ART_TILE))) {
        color = darker(color, 0.34 - (ay % ART_TILE) * 0.09);
      }
      pix.set(ax - ox, ay - oy, color);
    }
  }
  // Flowers, only on open grass.
  for (let y = top; y < top + VIEW_H; y += 1) {
    for (let x = left; x < left + VIEW_W; x += 1) {
      if (TILE_GRID[y][x] !== "grass" || hash(x, y, 14) < 0.55) continue;
      const fx = x * ART_TILE + 3 + Math.floor(hash(x, y, 15) * 10);
      const fy = y * ART_TILE + 3 + Math.floor(hash(x, y, 16) * 10);
      if (bentGround(fx, fy) !== "grass") continue;
      const petal = ["#f7f3e3", "#f6c945", "#e8809a"][Math.floor(hash(x, y, 17) * 3)];
      pix.stamp([".p.", "pyp", ".p.", ".g."], fx - 1 - ox, fy - 1 - oy, { p: petal, y: "#e09b2d", g: GRASS[0] });
    }
  }
  // Old bones in Havoc.
  for (let y = top; y < top + VIEW_H; y += 1) {
    for (let x = left; x < left + VIEW_W; x += 1) {
      if (TILE_GRID[y][x] !== "dark_grass" || hash(x, y, 32) < 0.88) continue;
      pix.stamp(["w...w", "wwwww", "w...w"], x * ART_TILE + 5 - ox, y * ART_TILE + 9 - oy, { w: "#a89f8a" });
    }
  }
  decorate(pix, left, top);
  return pix;
}

/** Tufts, stones and mushrooms, then the soft shadow of everything that stands up. */
function decorate(pix: Pix, left: number, top: number): void {
  for (let y = top; y < top + VIEW_H; y += 1) {
    for (let x = left; x < left + VIEW_W; x += 1) {
      const tile = TILE_GRID[y][x];
      const at = (seed: number): [number, number] => [(x - left) * ART_TILE + 2 + Math.floor(hash(x, y, seed) * 10), (y - top) * ART_TILE + 3 + Math.floor(hash(x, y, seed + 1) * 9)];
      const chance = hash(x, y, 41);
      if (tile === "grass") {
        for (let i = 0; i < 2; i += 1) {
          if (hash(x, y, 42 + i) < 0.42) continue;
          const [tx, ty] = at(44 + i * 2);
          if (bentGround(tx + left * ART_TILE, ty + top * ART_TILE) !== "grass") continue;
          pix.stamp(["l..l.", ".l.ll", "ml.m.", ".mdm."], tx, ty, { l: GRASS[3], m: GRASS[2], d: GRASS[0] });
        }
        if (chance > 0.93) {
          const [tx, ty] = at(50);
          pix.stamp([".rr.", "rwrr", "RrrR", ".ss.", ".ss."], tx, ty, { r: "#d9483f", R: "#9e2f35", w: "#fff0e0", s: "#efe0c4" });
        } else if (chance < 0.07) {
          const [tx, ty] = at(52);
          pix.stamp([".ggg..", "ggllg.", "glllgg", "dggggd", ".dddd."], tx, ty, { g: "#3c8a42", l: "#66b850", d: "#1f5a36" });
        }
      } else if (tile === "dirt" || tile === "dark_grass" || tile === "cave_floor") {
        if (chance > 0.7) {
          const [tx, ty] = at(54);
          const tone = tile === "dirt" ? "#a99a8a" : tile === "cave_floor" ? "#8d7f90" : "#7f7266";
          pix.stamp(chance > 0.86 ? [".ll..", "lmmm.", "mmmmd", ".ddd."] : [".l.", "mmd"], tx, ty, { l: lighter(tone), m: tone, d: darker(tone) });
        }
      } else if (tile === "cobble" && chance > 0.6) {
        const [tx, ty] = at(56);
        pix.stamp(["m.m", ".mm", "m.."], tx, ty, { m: "#6f8f62" });
      }
    }
  }
  const SHADE: Partial<Record<TileType, [rx: number, ry: number]>> = { tree: [13, 6], dead_tree: [8, 3], house: [14, 5], merchant: [11, 4], board: [8, 3], fountain: [11, 4], torch: [4, 2], cactus: [6, 3], tomb: [10, 4], tent: [14, 5], npc: [6, 3] };
  for (let y = top; y < top + VIEW_H; y += 1) {
    for (let x = left; x < left + VIEW_W; x += 1) {
      const wide = SHADE[TILE_GRID[y][x]];
      if (!wide) continue;
      const size = [wide[0] * 0.75, wide[1] * 0.75];
      const cx = (x - left) * ART_TILE + 9;
      const cy = (y - top) * ART_TILE + 14;
      for (let j = -Math.floor(size[1]); j <= size[1]; j += 1) {
        for (let i = -Math.floor(size[0]); i <= size[0]; i += 1) {
          if ((i / size[0]) ** 2 + (j / size[1]) ** 2 > 1) continue;
          const color = pix.get(cx + i, cy + j);
          if (color) pix.set(cx + i, cy + j, darker(color, 0.2));
        }
      }
    }
  }
}

/** Glowing crystals grow on some cave walls that face the player. */
export function isCrystal(x: number, y: number): boolean {
  return TILE_GRID[y]?.[x] === "cave_wall" && TILE_GRID[y + 1]?.[x] === "cave_floor" && x < VIEW_W * 2 && hash(x, y, 61) > (x < VIEW_W ? 0.86 : 0.72);
}

// ---------------------------------------------------------------- objects

function buildCrystal(seed: number): Pix {
  const pix = new Pix(14, 14);
  const rows = ["......w.....", ".....wl.....", ".w...wlm....", "wl...wlm..w.", "wlm..wlm.wl.", "wlm.wllm.wlm", "wlmmwllmdwlm", ".lmdwlmmdlmd", ".dmdlmmddmd.", "..ddddddddd."];
  pix.stamp(rows, 1, 2, { w: "#eaffff", l: "#8af0ff", m: "#3fb0e0", d: "#2a5f9e" }, seed % 2 === 1);
  return pix.outline("#1a2348");
}

function buildDeadTree(seed: number): Pix {
  const pix = new Pix(22, 23);
  const limb = (x0: number, y0: number, x1: number, y1: number, thick: number) => {
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
    for (let i = 0; i <= steps; i += 1) {
      const x = Math.round(x0 + ((x1 - x0) * i) / steps);
      const y = Math.round(y0 + ((y1 - y0) * i) / steps);
      for (let t = 0; t < thick; t += 1) pix.set(x + t, y, t === 0 ? "#8a7466" : t === thick - 1 ? "#4d3d3a" : "#6b5850");
    }
  };
  limb(10, 21, 10, 11, 3);
  limb(10, 12, 5, 6, 2);
  limb(5, 7, 2, 6, 1);
  limb(6, 7, 6, 2, 1);
  limb(11, 12, 15, 5, 2);
  limb(15, 6, 19, 4, 1);
  limb(14, 7, 13, 2, 1);
  limb(12, 15, 17, 12, 1);
  pix.rect(8, 21, 7, 1, "#4d3d3a");
  pix.outline("#1d1720");
  return seed % 2 === 0 ? pix : pix.mirrored();
}

function buildTorch(frame: number): Pix {
  const pix = new Pix(12, 22);
  pix.rect(5, 12, 2, 8, "#8a5a36");
  pix.rect(6, 12, 1, 8, "#5c3a28");
  pix.rect(3, 20, 6, 1, "#5f515d");
  pix.rect(3, 10, 6, 2, "#7c828f");
  pix.rect(3, 11, 6, 1, "#555b68");
  const flames = [
    ["...r..", "..rr..", ".rror.", ".royo.", "royyor", "ryywyr", ".rywy."],
    ["..r...", "..rr.r", ".roor.", "rroyor", "royyor", "ryywyr", ".ywyr."],
    [".r..r.", "..rr..", "..ror.", ".rooyr", "royyor", "rywyyr", ".rywy."],
  ];
  pix.outline(OUTLINE);
  pix.stamp(flames[frame % 3], 3, 3, { r: "#e8482f", o: "#ff8a2e", y: "#ffd04a", w: "#fff6cf" });
  return pix;
}

function buildCactus(seed: number): Pix {
  const pix = new Pix(16, 22);
  const c = { m: "#4f9a52", l: "#86c766", d: "#2f6a45", f: "#f06a9a" };
  pix.stamp([
    seed % 2 ? "......ff......" : "..............",
    ".....lmmd.....", "....lmmmmd....", "....lmmmmd.ld.", "lm..lmmmmd.lm.", "lm..lmmmmd.lm.", "lm..lmmmmdmlm.",
    "lmm.lmmmmmmmm.", ".lmmmmmmmmmd..", "..dmlmmmmd....", "....lmmmmd....", "....lmmmmd....", "....lmmmmd....", "....lmmmmd....", "....lmmmmd....", "....dmmmdd....",
  ], 1, 4, c, seed % 3 === 0);
  return pix.outline("#17301f");
}

function buildTomb(): Pix {
  const pix = new Pix(18, 18);
  pix.rect(2, 7, 14, 9, "#6b6880");
  pix.rect(2, 14, 14, 2, "#45425a");
  pix.rect(1, 3, 16, 5, "#908da6");
  pix.rect(1, 3, 16, 1, "#bdbad0");
  pix.rect(1, 7, 16, 1, "#565370");
  pix.rect(8, 9, 2, 5, "#bdbad0");
  pix.rect(6, 10, 6, 2, "#bdbad0");
  pix.stamp(["x..", ".x.", ".xx", "..x"], 12, 3, { x: "#565370" });
  return pix.outline(OUTLINE);
}

function buildTent(): Pix {
  const pix = new Pix(30, 26);
  for (let y = 0; y < 21; y += 1) {
    const half = 1.5 + y * 0.62;
    for (let x = Math.ceil(14.5 - half); x <= 14.5 + half; x += 1) {
      const side = (x - 14.5) / half;
      const patch = hash(Math.floor(x / 5), Math.floor(y / 5), 116) > 0.72;
      const base = patch ? "#8a4a3a" : "#a8764a";
      pix.set(x, y + 4, side < -0.55 ? lighter(base, 0.2) : side > 0.4 ? darker(base, 0.3) : (x + y) % 9 === 0 ? darker(base, 0.18) : base);
    }
  }
  for (let y = 9; y < 21; y += 1) for (let x = 0; x < (y - 8) * 0.34; x += 1) { pix.set(14 - x, y + 4, "#2a1a20"); pix.set(15 + x, y + 4, "#2a1a20"); }
  pix.stamp(["h....h", ".h..h.", "..hh.."], 12, 1, { h: "#d8c7a8" });
  // A skull over the door.
  pix.stamp([".ww.", "wkkw", "wwww", ".ww."], 13, 7, { w: "#efe6cf", k: "#2a1a20" });
  return pix.outline(OUTLINE);
}

/** One leaf of the fortress gate. Open, only the posts are left standing. */
function buildGate(open: boolean): Pix {
  const pix = new Pix(18, 24);
  pix.rect(1, 2, 3, 21, "#6d482c");
  pix.rect(1, 2, 1, 21, "#a07045");
  pix.rect(14, 2, 3, 21, "#6d482c");
  pix.rect(14, 2, 1, 21, "#a07045");
  if (!open) {
    for (let x = 4; x < 14; x += 1) for (let y = 5; y < 22; y += 1) pix.set(x, y, x % 3 === 0 ? "#3f3038" : "#7c5a40");
    for (const y of [7, 17]) pix.rect(4, y, 10, 2, "#8d95a3");
    pix.rect(7, 11, 4, 4, "#e0a83a");
    pix.rect(8, 12, 2, 2, "#2a1a20");
  }
  pix.rect(0, 0, 18, 3, "#8a5f3a");
  pix.rect(0, 0, 18, 1, "#c08a55");
  return pix.outline(OUTLINE);
}

/** Stone arch: stairs going down on the way in, bars between the rooms. */
function buildArch(kind: "stairs" | "bars" | "open"): Pix {
  const pix = new Pix(18, 24);
  pix.rect(1, 3, 16, 20, "#6d6a80");
  pix.rect(3, 1, 12, 3, "#8d8aa0");
  pix.rect(1, 3, 1, 20, "#a5a2b8");
  for (const y of [8, 14, 20]) { pix.rect(1, y, 3, 1, "#4a475c"); pix.rect(14, y, 3, 1, "#4a475c"); }
  pix.rect(4, 5, 10, 18, "#120f1c");
  pix.rect(5, 4, 8, 1, "#120f1c");
  if (kind === "stairs") for (let i = 0; i < 4; i += 1) { pix.rect(4 + i, 21 - i * 3, 10 - i * 2, 2, ["#6f6a86", "#565270", "#403c56", "#2c293e"][i]); }
  if (kind === "bars") {
    for (const x of [5, 8, 11]) { pix.rect(x, 5, 2, 18, "#8d95a3"); pix.rect(x, 5, 1, 18, "#c5cbd2"); }
    for (const y of [9, 17]) pix.rect(4, y, 10, 1, "#5c6370");
  }
  if (kind === "stairs") pix.stamp([".yy.", "yyyy", "yyyy", ".dd."], 7, 0, { y: "#e0a83a", d: "#8a5a1c" });
  return pix.outline(OUTLINE);
}

function buildChest(open: boolean): Pix {
  const pix = new Pix(18, 16);
  pix.rect(2, 7, 14, 7, "#7c5a40");
  pix.rect(2, 13, 14, 1, "#4d311f");
  if (open) { pix.rect(2, 1, 14, 3, "#a07045"); pix.rect(3, 4, 12, 3, "#ffe27a"); pix.stamp(["w..w..w"], 5, 5, { w: "#ffffff" }); }
  else { pix.rect(2, 3, 14, 4, "#a07045"); pix.rect(3, 2, 12, 1, "#c08a55"); }
  for (const x of [3, 13]) pix.rect(x, open ? 7 : 3, 2, open ? 7 : 11, "#e0a83a");
  pix.rect(8, 7, 2, 3, open ? "#e0a83a" : "#c5cbd2");
  return pix.outline(OUTLINE);
}

/** What can be gathered: veins in the rock, logs on the ground and flax in flower. */
const NODE_ART: Partial<Record<MaterialId, { rows: string[]; colors: Record<string, string> }>> = (() => {
  const VEIN = ["....rrrr......", "..rrrrrrrr....", ".rrRoorrrrrr..", ".rRooRrrrorr..", "rrrRRrrroorrr.", "rrrrrrrrRRrrr.", "rRrroorrrrrRr.", "RRrooRrrrorRR.", ".RRRRRRRRRRR.."];
  const LOG = ["..........ww..", "..bbbbbbbwllw.", ".bbbbbbbbwlhlw", "bbBbbbBbbwllw.", "bbbbBbbbbbww..", ".BBBBBBBBBB..."];
  const FLAX = [".f...f....f...", "fyf.fyf..fyf..", ".f...f.f..f...", ".s..s.fyf.s...", ".s..s..f..s...", ".ss.s..s.ss...", "..s.ss.s.s....", "..ssgsssgs....", "...gggggg....."];
  return {
    ore: { rows: VEIN, colors: { r: "#7d7a88", R: "#55525f", o: "#d88a4a" } },
    blackore: { rows: VEIN, colors: { r: "#4a4456", R: "#2c2836", o: "#a86af0" } },
    wood: { rows: LOG, colors: { b: "#8a5f3a", B: "#5e4028", w: "#a87446", l: "#e8c98a", h: "#a87446" } },
    ironwood: { rows: LOG, colors: { b: "#5a4a58", B: "#372c36", w: "#7a6a78", l: "#b7a7d8", h: "#5a4a58" } },
    fiber: { rows: FLAX, colors: { f: "#8fb0f0", y: "#ffe27a", s: "#6fae4a", g: "#3f7a34" } },
    moonfiber: { rows: FLAX, colors: { f: "#eaffff", y: "#8fe3ff", s: "#7a9ad8", g: "#4a5a9a" } },
  };
})();

export function nodeSprite(material: MaterialId): HTMLCanvasElement {
  const { rows, colors } = NODE_ART[material]!;
  return frames(`node_${material}`, () => {
    const pix = new Pix(16, rows.length + 2);
    pix.stamp(rows, 1, 1, colors);
    return [pix.outline(OUTLINE)];
  })[0];
}

function buildGravestone(): Pix {
  const pix = new Pix(16, 16);
  pix.rect(2, 13, 12, 2, "#6b4d35");
  pix.rect(3, 12, 10, 1, "#8a6540");
  pix.rect(4, 3, 8, 10, "#9aa1ab");
  pix.rect(5, 2, 6, 1, "#9aa1ab");
  pix.rect(4, 3, 1, 10, "#c5cbd2");
  pix.rect(5, 2, 5, 1, "#c5cbd2");
  pix.rect(11, 3, 1, 10, "#6b7280");
  pix.rect(7, 4, 2, 6, "#5c6370");
  pix.rect(6, 5, 4, 2, "#5c6370");
  return pix.outline(OUTLINE);
}

const LEAVES = ["#17452f", "#226339", "#33843f", "#54a746", "#86cb55", "#c2e874"];

/** Shifts the crown sideways, more towards the top, for a slow sway in the wind. */
function leaning(source: Pix, lean: number): Pix {
  if (lean === 0) return source;
  const out = new Pix(source.w, source.h);
  for (let y = 0; y < source.h; y += 1) {
    const by = y < source.h * 0.34 ? lean : 0;
    for (let x = 0; x < source.w; x += 1) out.set(x + by, y, source.get(x, y));
  }
  return out;
}

function buildTree(seed: number): Pix {
  const pix = new Pix(30, 30);
  pix.rect(13, 20, 4, 8, "#7d5434");
  pix.rect(13, 20, 1, 8, "#a87446");
  pix.rect(16, 20, 1, 8, "#4d311f");
  pix.stamp(["m..s", "m...s"], 12, 27, { m: "#7d5434", s: "#4d311f" });
  const wide = seed % 2 === 0;
  const blobs = wide
    ? [[15, 8, 6.6], [8, 13, 6.2], [22, 13, 6.2], [15, 15, 7.4], [11, 18, 5], [19, 18, 5]]
    : [[14, 7, 6], [20, 11, 6.4], [9, 12, 6.6], [16, 16, 7], [8, 18, 4.6], [22, 18, 4.8]];
  for (let y = 0; y < 25; y += 1) {
    for (let x = 1; x < 29; x += 1) {
      let light = -9;
      for (const [cx, cy, r] of blobs) {
        const dx = (x + 0.5 - cx) / r;
        const dy = (y + 0.5 - cy) / r;
        // The nearest clump wins, so each one keeps its own light and rim.
        if (dx * dx + dy * dy <= 1) light = Math.max(light, -dx * 0.55 - dy * 0.95 - cy * 0.012);
      }
      if (light === -9) continue;
      const tone = light + (smoothNoise(x, y, 2, seed) - 0.5) * 0.85;
      pix.set(x, y, LEAVES[tone > 0.74 ? 5 : tone > 0.4 ? 4 : tone > 0.02 ? 3 : tone > -0.36 ? 2 : tone > -0.72 ? 1 : 0]);
    }
  }
  if (seed % 3 === 0) for (const [x, y] of [[9, 12], [19, 9], [22, 16], [13, 18]]) pix.stamp(["r", "R"], x, y, { r: "#ff6a5a", R: "#b02f3a" });
  return pix.outline("#0f2a24");
}

function buildPine(seed: number): Pix {
  const pix = new Pix(24, 31);
  pix.rect(10, 24, 4, 6, "#6d482e");
  pix.rect(13, 24, 1, 6, "#46301f");
  for (let layer = 0; layer < 4; layer += 1) {
    const top = 1 + layer * 6;
    for (let j = 0; j < 9; j += 1) {
      const half = 1.4 + j * (0.62 + layer * 0.15);
      for (let x = Math.ceil(11.5 - half); x <= 11.5 + half; x += 1) {
        const side = (x - 11.5) / half;
        const ragged = j === 8 && hash(x, layer, seed) > 0.5;
        if (ragged) continue;
        const tone = -side * 0.7 + (j < 2 ? -0.5 : 0.1) + (hash(x, top + j, seed) - 0.5) * 0.7 + (j === 8 ? -0.5 : 0);
        pix.set(x, top + j, tone > 0.6 ? "#7cbd6a" : tone > 0.2 ? "#4a9458" : tone > -0.2 ? "#2f7450" : tone > -0.6 ? "#215a47" : "#17443c");
      }
    }
  }
  return pix.outline("#0d2627");
}

function buildHouse(seed: number): Pix {
  const pix = new Pix(28, 32);
  const [roof, roofLit, roofDark] = seed % 2 === 0 ? ["#c4443f", "#e8705a", "#8e2a36"] : ["#4a6fb0", "#7ba4dc", "#304a80"];
  // Plaster front, darker under the eaves, with a timber frame.
  pix.rect(4, 20, 20, 10, "#ecdcb6");
  pix.rect(4, 20, 20, 2, "#b99c74");
  for (let y = 22; y < 28; y += 1) for (let x = 4; x < 24; x += 1) if (hash(x, y, 91) > 0.93) pix.set(x, y, "#d9c39a");
  for (const x of [4, 9, 18, 23]) pix.rect(x, 21, 1, 8, x < 10 ? "#8a5a38" : "#6a4229");
  pix.rect(4, 28, 20, 2, "#8b8f98");
  for (let x = 4; x < 24; x += 3) pix.set(x, 28, "#b4b8bf");
  // Door.
  pix.rect(11, 22, 6, 8, "#5c3a28");
  pix.rect(12, 23, 4, 7, "#94633f");
  pix.rect(14, 23, 1, 7, "#7a4f33");
  pix.set(15, 27, "#f2c84b");
  for (const x of [5, 19]) {
    pix.rect(x, 24, 4, 3, "#5c3a28");
    pix.rect(x + (x === 5 ? 1 : 0), 24, 3, 2, "#ffe08a");
    pix.set(x + (x === 5 ? 2 : 1), 24, "#fff6cf");
    pix.rect(x, 27, 4, 1, "#6fae4a");
    pix.set(x + 1, 27, "#f06a7a");
  }
  // Chimney behind the roof.
  pix.rect(19, 1, 4, 8, "#8b8f98");
  pix.rect(19, 1, 1, 8, "#b4b8bf");
  pix.rect(18, 1, 6, 2, "#6d7380");
  // A roof seen from above: the ridge across the middle, the far side short and lit, the near one long.
  for (let y = 3; y < 22; y += 1) {
    const far = y < 9;
    const inset = far ? 3 - Math.floor((y - 3) / 3) : 1;
    for (let x = inset; x < 28 - inset; x += 1) {
      const row = Math.floor((y - 3) / 3);
      const inRow = (y - 3) % 3;
      const seam = (x + (row % 2) * 2) % 4 === 0;
      const base = far ? mix(roof, roofLit, 0.55) : x < 13 ? mix(roof, roofLit, 0.2) : roof;
      pix.set(x, y, inRow === 2 || (seam && inRow > 0) ? (far ? roof : roofDark) : inRow === 0 && hash(x, row, seed) > 0.4 ? roofLit : base);
    }
  }
  pix.rect(1, 9, 26, 1, lighter(roofLit, 0.3));
  pix.rect(1, 21, 26, 1, darker(roofDark, 0.3));
  return pix.outline(OUTLINE);
}

function buildStall(): Pix {
  const pix = new Pix(20, 23);
  const wood = "#8a5a36";
  pix.rect(2, 7, 1, 15, wood);
  pix.rect(17, 7, 1, 15, "#64402a");
  // Merchant.
  pix.stamp(
    ["..pppp..", ".pppppp.", ".ssssss.", ".sessse.", ".ssssss.", "..wwww..", "bbwwwwbb", "bbbwwbbb"],
    6,
    7,
    { p: "#6c4a9e", s: "#f3bf94", e: "#2a1a2e", w: "#f2ece0", b: "#3e6fb0" },
  );
  // Counter with goods.
  pix.rect(1, 15, 18, 2, "#c08a55");
  pix.rect(1, 17, 18, 5, wood);
  for (let x = 4; x < 18; x += 4) pix.rect(x, 17, 1, 5, "#64402a");
  pix.stamp([".g.", "rrr", "rRr"], 3, 13, { g: "#e9e2d0", r: "#e8484c", R: "#ff8d7e" });
  pix.stamp([".g.", "rrr", "rRr"], 14, 13, { g: "#e9e2d0", r: "#3f8fe0", R: "#8fd0ff" });
  // Striped awning.
  for (let x = 1; x < 19; x += 1) {
    const stripe = Math.floor((x - 1) / 3) % 2 === 0 ? "#e2703a" : "#f7ead0";
    pix.rect(x, 2, 1, 5, stripe);
    pix.set(x, 2, lighter(stripe));
    pix.set(x, 6, darker(stripe, 0.2));
    if ((x - 1) % 3 === 1) pix.set(x, 7, darker(stripe, 0.2));
  }
  return pix.outline(OUTLINE);
}

function buildBoard(): Pix {
  const pix = new Pix(18, 18);
  pix.rect(4, 11, 2, 6, "#6f472b");
  pix.rect(12, 11, 2, 6, "#6f472b");
  pix.rect(2, 3, 14, 9, "#9a673e");
  pix.rect(2, 3, 14, 1, "#c08a55");
  pix.rect(2, 11, 14, 1, "#6f472b");
  pix.rect(1, 1, 16, 2, "#7d5030");
  pix.rect(1, 1, 16, 1, "#a87045");
  pix.rect(4, 5, 4, 5, "#f7ead0");
  pix.rect(10, 4, 4, 4, "#f3dfae");
  pix.rect(5, 6, 2, 1, "#8b7a68");
  pix.rect(5, 8, 2, 1, "#8b7a68");
  pix.rect(11, 6, 2, 1, "#8b7a68");
  pix.set(5, 5, "#e8484c");
  pix.set(12, 4, "#e8484c");
  return pix.outline(OUTLINE);
}

function buildFountain(frame: number): Pix {
  const pix = new Pix(20, 22);
  for (let y = 7; y < 21; y += 1) {
    for (let x = 1; x < 19; x += 1) {
      const dx = (x + 0.5 - 10) / 8.6;
      const rim = dx * dx + ((y + 0.5 - 12.5) / 5) ** 2;
      const base = dx * dx + ((y + 0.5 - 15.5) / 5) ** 2;
      const pool = ((x + 0.5 - 10) / 6.6) ** 2 + ((y + 0.5 - 12.5) / 3.4) ** 2;
      if (pool <= 1) {
        const ring = Math.floor(pool * 3 - frame + 3) % 3;
        pix.set(x, y, y < 11 ? "#2f74b5" : ring === 0 ? "#8fd4f5" : "#4aa3de");
      } else if (rim <= 1) pix.set(x, y, dx + (y - 12) / 9 < -0.1 ? "#dfe3e6" : "#b9c0c8");
      else if (base <= 1) pix.set(x, y, x % 5 === 0 ? "#6b7280" : dx < 0 ? "#98a0ab" : "#7f8794");
    }
  }
  pix.rect(9, 4, 2, 9, "#c7cdd4");
  pix.rect(10, 4, 1, 9, "#939ba7");
  pix.rect(8, 4, 4, 1, "#dfe3e6");
  pix.outline(OUTLINE);
  // Falling water, drawn over the contour so it stays light.
  pix.rect(9, 1 + (frame % 2), 2, 2, "#d5f1ff");
  for (const [x, start] of [
    [7, 3],
    [12, 3],
    [6, 5],
    [13, 5],
  ]) {
    for (let y = start; y < 12; y += 1) if ((y + frame) % 3 !== 0) pix.set(x, y, "#b5e5fb");
  }
  return pix;
}

const FOUNTAIN_FRAMES = 3;


const objects: Partial<Record<string, HTMLCanvasElement[]>> = {};
const frames = (key: string, build: () => Pix[]) => (objects[key] ??= build().map((pix) => pix.toCanvas()));

export function groundCanvas(col: number, row: number): HTMLCanvasElement {
  return (objects[`ground${col},${row}`] ??= [buildGround(col, row).toCanvas(true)])[0];
}

export function gravestoneSprite(): HTMLCanvasElement {
  return (objects.grave ??= [buildGravestone().toCanvas()])[0];
}

export const pineSprite = () => frames("pine", () => [buildPine(7)])[0];
export const treeSprite = () => frames("oak", () => [buildTree(20)])[0];

let openDoor: (x: number, y: number) => boolean = () => false;
/** Dungeon doors and the chest follow the run of whoever is playing. */
export function showOpenDoors(isOpen: (x: number, y: number) => boolean): void {
  openDoor = isOpen;
}

let gateOpen = false;
/** The gate opens for each character on their own, so the drawing follows whoever is playing. */
export function showGateOpen(open: boolean): void {
  gateOpen = open;
}

/** The standing object on a tile, or null. Sprites are centred and rest on the tile's bottom edge. */
export function objectSprite(tile: TileType, x: number, y: number, now: number): HTMLCanvasElement | null {
  switch (tile) {
    case "tree":
      {
        const kind = Math.floor(hash(x, y, 62) * 4);
        const sway = [0, 0, 1, 1, 0, 0, -1, -1][Math.floor(now / 480 + x * 0.7 + y * 1.3) % 8];
        return frames(`tree${kind}`, () => {
          const still = kind === 3 ? buildPine(7) : buildTree(20 + kind);
          return [leaning(still, -1), still, leaning(still, 1)];
        })[sway + 1];
      }
    case "cave_wall":
      return isCrystal(x, y) ? frames(`crystal${x % 2}`, () => [buildCrystal(x % 2)])[0] : null;
    case "cactus":
      return frames(`cactus${(x * 7 + y) % 6}`, () => [buildCactus((x * 7 + y) % 6)])[0];
    case "tomb":
      return frames("tomb", () => [buildTomb()])[0];
    case "tent":
      return frames("tent", () => [buildTent()])[0];
    case "gate":
      return frames("gate", () => [buildGate(false), buildGate(true)])[gateOpen ? 1 : 0];
    case "crawl_door":
      return frames("stairs", () => [buildArch("stairs")])[0];
    case "crawl_gate":
      return frames("bars", () => [buildArch("bars"), buildArch("open")])[openDoor(x, y) ? 1 : 0];
    case "chest":
      return frames("chest", () => [buildChest(false), buildChest(true)])[openDoor(x, y) ? 1 : 0];
    case "dead_tree":
      return frames(`dead${(x + y) % 2}`, () => [buildDeadTree((x + y) % 2)])[0];
    case "torch":
      return frames("torch", () => [buildTorch(0), buildTorch(1), buildTorch(2)])[(Math.floor(now / 130) + x) % 3];
    case "house":
      return frames(`house${y % 2}`, () => [buildHouse(y % 2)])[0];
    case "merchant":
      return frames("stall", () => [buildStall()])[0];
    case "board":
      return frames("board", () => [buildBoard()])[0];
    case "fountain":
      return frames("fountain", () => Array.from({ length: FOUNTAIN_FRAMES }, (_, i) => buildFountain(i)))[
        Math.floor(now / 180) % FOUNTAIN_FRAMES
      ];
    default:
      return null;
  }
}
