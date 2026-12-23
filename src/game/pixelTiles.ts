import { TILE_GRID, VIEW_H, VIEW_W } from "./data";
import { ART_TILE, Pix, darker, hash, lighter, mix, smoothNoise } from "./pixelArt";
import type { TileType } from "./types";

const OUTLINE = "#1b1424";
type Ground = "grass" | "dirt" | "cobble" | "wall" | "cave" | "rock" | "ash" | "water";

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
  }
}

function groundAt(ax: number, ay: number): Ground | null {
  const tile = TILE_GRID[Math.floor(ay / ART_TILE)]?.[Math.floor(ax / ART_TILE)];
  return tile ? groundOf(tile) : null;
}

const solid = (ground: Ground | null) => ground === "wall" || ground === "rock";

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

const GRASS = ["#3f7f3a", "#4c9140", "#5aa348", "#74b957"];
const DIRT = ["#8a6540", "#a07a4d", "#b38c5b", "#c9a673"];
const STONE = ["#838994", "#8b919b", "#949aa2"];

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

const CAVE = ["#40363f", "#4e424a", "#594c52", "#6d5e62"];
const ASH = ["#3a352f", "#4a443a", "#575043", "#6f6650"];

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
  return pix;
}

// ---------------------------------------------------------------- objects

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

function buildGlow(): Pix {
  const pix = new Pix(60, 48);
  for (let y = 0; y < 48; y += 1) {
    for (let x = 0; x < 60; x += 1) {
      const d = Math.hypot((x - 29.5) / 30, (y - 23.5) / 24) + (hash(x, y, 33) - 0.5) * 0.05;
      if (d < 1) pix.set(x, y, `rgba(255, 158, 62, ${d < 0.4 ? 0.26 : d < 0.7 ? 0.16 : 0.08})`);
    }
  }
  return pix;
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

function buildTree(seed: number): Pix {
  const pix = new Pix(24, 23);
  pix.rect(10, 15, 4, 7, "#7b5233");
  pix.rect(13, 15, 1, 7, "#54351f");
  pix.set(9, 21, "#7b5233");
  pix.set(14, 21, "#54351f");
  const blobs = [
    [12, 7, 6],
    [7, 10, 5.4],
    [17, 10, 5.4],
    [12, 12, 6],
  ];
  for (let y = 0; y < 18; y += 1) {
    for (let x = 1; x < 23; x += 1) {
      let light = -9;
      for (const [cx, cy, r] of blobs) {
        const dx = (x + 0.5 - cx) / r;
        const dy = (y + 0.5 - cy) / r;
        if (dx * dx + dy * dy <= 1) light = Math.max(light, -dx * 0.5 - dy * 0.85);
      }
      if (light === -9) continue;
      const shade = light + (hash(x, y, seed) - 0.5) * 0.55;
      pix.set(x, y, shade > 0.5 ? "#79bf55" : shade > 0.08 ? "#4b9a45" : shade > -0.38 ? "#2f7a3f" : "#205a38");
    }
  }
  return pix.outline("#142f27");
}

function buildHouse(): Pix {
  const pix = new Pix(20, 24);
  // Plaster front with timber frame.
  pix.rect(3, 12, 14, 11, "#e6d3ab");
  pix.rect(3, 12, 14, 1, "#a98d6b");
  pix.rect(3, 12, 1, 11, "#7a4f33");
  pix.rect(16, 12, 1, 11, "#5c3a28");
  pix.rect(3, 22, 14, 1, "#8b8f98");
  pix.rect(8, 16, 4, 7, "#7a4f33");
  pix.rect(9, 17, 1, 6, "#94633f");
  pix.set(11, 19, "#f2c84b");
  for (const x of [4, 13]) {
    pix.rect(x, 15, 3, 4, "#7a4f33");
    pix.rect(x + (x === 4 ? 1 : 0), 16, 2, 2, "#ffe08a");
  }
  // Shingle roof.
  for (let y = 2; y < 13; y += 1) {
    const inset = Math.max(1, Math.round(5 - (y - 2) * 0.45));
    for (let x = inset; x < 20 - inset; x += 1) {
      const row = Math.floor((y - 2) / 2);
      const seam = (x + (row % 2) * 2) % 4 === 0;
      const low = (y - 2) % 2 === 1;
      pix.set(x, y, low || seam ? "#9e2f35" : x < 8 ? "#d9584c" : "#c4443f");
    }
  }
  pix.rect(5, 2, 10, 1, "#ee8a6c");
  pix.rect(13, 1, 3, 4, "#8b8f98");
  pix.rect(13, 1, 3, 1, "#b4b8bf");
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

export function groundCanvas(col: number, row: number): HTMLCanvasElement {
  return (objects[`ground${col},${row}`] ??= [buildGround(col, row).toCanvas()])[0];
}

export function gravestoneSprite(): HTMLCanvasElement {
  return (objects.grave ??= [buildGravestone().toCanvas()])[0];
}

export function torchGlow(): HTMLCanvasElement {
  return (objects.glow ??= [buildGlow().toCanvas()])[0];
}

/** The standing object on a tile, or null. Sprites are centred and rest on the tile's bottom edge. */
export function objectSprite(tile: TileType, x: number, y: number, now: number): HTMLCanvasElement | null {
  const frames = (key: string, build: () => Pix[]) => (objects[key] ??= build().map((pix) => pix.toCanvas()));
  switch (tile) {
    case "tree":
      return frames(`tree${(x + y) % 2}`, () => [buildTree(20 + ((x + y) % 2))])[0];
    case "dead_tree":
      return frames(`dead${(x + y) % 2}`, () => [buildDeadTree((x + y) % 2)])[0];
    case "torch":
      return frames("torch", () => [buildTorch(0), buildTorch(1), buildTorch(2)])[(Math.floor(now / 130) + x) % 3];
    case "house":
      return frames("house", () => [buildHouse()])[0];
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
