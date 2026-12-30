import { turned } from "./figures/floor";
import { GROUND_GRID, TILE_GRID, VIEW_H, VIEW_W, isTurned } from "../content/data";
import { ART_TILE, Pix, darker, hash, lighter, mix, smoothNoise } from "./pixelArt";
import type { TileType } from "../types";

type Ground = "grass" | "dirt" | "cobble" | "wall" | "cave" | "rock" | "ash" | "water" | "sand" | "mud" | "bog" | "crypt" | "lava" | "palisade" | "snow" | "basalt";

function groundOf(tile: TileType): Ground {
  switch (tile) {
    case "grass":
    case "tree":
      return "grass";
    case "dirt":
    case "crops": case "mill": case "barn":
      return "dirt";
    case "cobble":
    case "fountain":
    case "merchant":
    case "board":
    case "house":
    case "waystone":
    case "bookshelf":
    case "temple": case "keep": case "inn": case "smithy": case "plot": case "statue": case "lamp": case "crates":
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
    case "epitaph":
      return "ash";
    case "water":
    case "ship":
    case "mirror":
      return "water";
    case "sand":
    case "bell":
    case "dummy":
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
    case "stairs_up":
    case "stairs_down":
    case "lever":
    case "brazier":
    case "slab":
    case "rift":
    case "altar":
    case "stone_door":
    case "hoard":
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
    case "planks":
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
  const beyond = isTurned(top);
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
      pix.set(ax - ox, ay - oy, !beyond ? color : ground === "water" ? "#1c1a48" : /^#[0-9a-f]{6}$/i.test(color) ? `#${turned(parseInt(color.slice(1), 16)).toString(16).padStart(6, "0")}` : color);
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

const grounds = new Map<string, HTMLCanvasElement>();
/** The small, plain ground of a screen, for the maps. The scene itself has `floorOf`. */
export function groundCanvas(col: number, row: number): HTMLCanvasElement {
  const key = `${col},${row}`;
  let canvas = grounds.get(key);
  if (!canvas) grounds.set(key, (canvas = buildGround(col, row).toCanvas(true)));
  return canvas;
}
