import * as THREE from "three";
import { GROUND_GRID, TILE_GRID, VIEW_H, VIEW_W, at, hasSky, isDeep, isRoom, isTurned, sheetOf, zoneAt } from "../content/data";
import { rockTheme } from "../art/figures/scene";
import { hash } from "../art/pixelArt";
import { isCrystal } from "../art/props";
import { PEAKS } from "../content/tombs";
import type { TileType } from "../types";
import * as build from "./buildings";
import { EARTH, GLOW, MODEL, PAINT, ROCK, finish, liquid, plant } from "./materials";
import { climateAt, isOpenLand } from "../art/grim";
import { footings, halos, sunbaked, weather } from "./gloom";
import * as old from "./oldTown";
import { floorOf3 } from "./floor";
import { relicOf } from "./relics";
import { realmOfZone, type RealmId } from "../content/realms";
import { grave, shelf, dummy, tomb } from "./things";
import { sow, put, type Put, type Seed } from "./wild";
import { tone } from "./sparks";

const N = 4;
const ROCKS: Record<ReturnType<typeof rockTheme>, [face: string, top: string]> = {
  plain: ["#6c655e", "#565a44"], desert: ["#a87848", "#c49a62"], ice: ["#6f9cbc", "#dcecf6"], ember: ["#5a403c", "#3c302e"], eclipse: ["#4c4270", "#3a3458"], glass: ["#5c98a4", "#a4dcdc"], reef: ["#8c705c", "#a88c70"], honey: ["#c8862a", "#e8b04a"], paper: ["#c8c4d8", "#f4f0ff"], flesh: ["#b85a50", "#e0a088"], brass: ["#8a6428", "#c89a48"], sky: ["#7ab0d8", "#e8f8ff"], spore: ["#4a3a6a", "#5a8a5a"], ash: ["#4a302c", "#8a7a74"], void: ["#2c2448", "#4a3a78"], amber: ["#8a6a3a", "#a8843c"], abyss: ["#2c4478", "#3a5a8a"],
};
/** Rock of the open Vale, without the violet of its caves. */
const BARE = ["#716a5e", "#5a5f48"] as const;
const SHORE: Partial<Record<TileType, string>> = { sand: "#c9a868", snow: "#d4e4ee", basalt: "#4a4446", grass: "#6a6a3c", mud: "#4c5238" };
const LIVE = new Set<TileType>(["torch", "brazier", "lever", "altar", "chest", "gate", "crawl_door", "crawl_gate", "stairs_up", "stairs_down", "bell", "slab", "waystone", "rift", "hoard", "stone_door"]);
const WALL_OF = (x: number, y: number): build.WallKind => { const theme = rockTheme(x, y); return theme === "desert" ? "sand" : theme === "ice" ? "ice" : theme === "eclipse" || theme === "ember" ? "dark" : "town"; };

/** Tiles as one piece of land sees them: a dungeon room knows nothing of the next one. */
function seer(col: number, row: number): (x: number, y: number) => TileType {
  const top = row * VIEW_H;
  const room = isRoom(top);
  return (x, y) => {
    if (room && (x < col * VIEW_W || x >= (col + 1) * VIEW_W || y < top || y >= top + VIEW_H)) return "cave_wall";
    // The land, the floors below and the other side lie one under the other on the grid and never touch.
    if (!room && y >= 0 && sheetOf(y) !== sheetOf(top)) return TILE_GRID[top]?.[x] ?? "cave_wall";
    return TILE_GRID[y]?.[x] ?? (isTurned(top) ? "mirror" : "water");
  };
}
const ease = (t: number) => { const u = Math.min(1, Math.max(0, (t - 0.26) / 0.48)); return u * u * (3 - 2 * u); };

/** What the trees of each land wear. */
const LEAVES: Record<ReturnType<typeof rockTheme>, [kinds: [name: string, size: number][], tints: string[]]> = {
  plain: [[["oak1", 0.47], ["oak2", 0.4], ["oak3", 0.5], ["pine1", 0.5], ["pine2", 0.5], ["pine3", 0.42], ["birch1", 0.28], ["bush3", 0.5]], ["#ffffff", "#e8f0c0", "#d8e8b0", "#fff0b0", "#c8dcb0"]],
  desert: [[["oak3", 0.42], ["twist1", 0.19]], ["#f0d890", "#e8c878"]],
  ice: [[["pine1", 0.5], ["pine2", 0.5], ["pine3", 0.42]], ["#c0d8e0", "#e0f0f4", "#a8c8d0"]],
  ember: [[["dead1", 0.36], ["dead2", 0.26], ["twist2", 0.2]], ["#d0703c", "#a84a2c"]],
  eclipse: [[["twist1", 0.2], ["twist2", 0.2], ["pine3", 0.42]], ["#b090ff", "#8a70e0"]],
  glass: [[["oak2", 0.42], ["oak3", 0.5], ["pine2", 0.5]], ["#90f0ff", "#b8ffff", "#c8d8ff"]],
  reef: [[["oak2", 0.4], ["birch2", 0.3]], ["#d0f0b0", "#fff0c0"]],
  honey: [[["oak3", 0.42]], ["#ffd060"]],
  paper: [[["birch1", 0.28], ["dead1", 0.36]], ["#3a3850", "#5a5878", "#1c1a2c"]],
  flesh: [[["twist1", 0.2], ["twist2", 0.2]], ["#d85a50", "#a82a34", "#ff9a80"]],
  brass: [[["twist2", 0.2], ["dead2", 0.26]], ["#d8a040", "#a87828", "#f0c870"]],
  sky: [[["oak2", 0.4], ["birch2", 0.3], ["oak3", 0.46]], ["#a8f0ff", "#ffb0d8", "#e0e8ff", "#90d0ff"]],
  spore: [[["oak1", 0.5], ["pine3", 0.44], ["twist1", 0.2], ["oak2", 0.44]], ["#6a4ab0", "#3a8a6a", "#8a3a9a", "#4affb0"]],
  ash: [[["dead1", 0.38], ["dead2", 0.28]], ["#6a4a40", "#3a2824", "#c85a2c"]],
  void: [[["dead1", 0.38], ["twist1", 0.2]], ["#8a7ad0", "#5a4a9a", "#c8b0ff"]],
  amber: [[["oak1", 0.47], ["oak2", 0.4], ["birch1", 0.28], ["birch2", 0.3]], ["#ffc040", "#ff9a30", "#ffd870", "#e87a28"]],
  abyss: [[["twist1", 0.19]], ["#6ab0ff"]],
};
const DEAD: [name: string, size: number][] = [["dead1", 0.36], ["dead2", 0.26], ["dead3", 0.21]];
const dyes = new Map<string, THREE.Color>();
const dye = (hex: string, k = 1): THREE.Color => { const key = hex + k; let c = dyes.get(key); if (!c) dyes.set(key, (c = tone(hex).clone().multiplyScalar(k))); return c; };
const crowns = new Map<string, THREE.Color>();
/** The cut trees are a little different each. */
const crown = (tint: string, step: number): THREE.Color => { const key = tint + step; let c = crowns.get(key); if (!c) { c = new THREE.Color().setRGB([0.8, 1, 1.35, 0.62][step], [0.85, 1, 1.02, 0.74][step], [0.8, 1, 0.8, 1.2][step]); if (tint) c.multiply(tone(tint)); crowns.set(key, c); } return c; };
const BEYOND_LEAF = "#b880ff";
/** Rounds the strength of a colour, so that a few shades serve for many plants. */
const shadeStep = (v: number): number => Math.round(v * 8) / 8;

const QUAD = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0);
// All drawings take the light as if they looked half up: they stay bright whichever way the sun goes.
{ const n = QUAD.attributes.normal; for (let i = 0; i < n.count; i += 1) n.setXYZ(i, 0, 0.86, 0.5); }
export { QUAD };
/** The sun comes from the left; the shapes that throw the shadows are turned to face it. */
export const SUNWARD = -1.16;

export interface Live { tile: TileType; x: number; y: number }
export interface Parcel { group: THREE.Group; /** The painted ground, to be handed to the graphics card ahead of time. */ sheets: readonly THREE.Texture[]; /** Grass, which an old machine does without. */ lawn: THREE.Object3D[]; live: Live[]; fires: Live[]; wells: { x: number; y: number }[]; panes: THREE.Mesh[]; smokes: { x: number; y: number; z: number }[]; grim: boolean; drop: () => void }

const lava = liquid("lava");
const honey = liquid("honey");
/** One piece of the land, all at once. */
export function parcel(col: number, row: number): Parcel { const work = parcelInSteps(col, row); for (;;) { const step = work.next(); if (step.done) return step.value; } }
/**
 * One piece of the land, as wide as the classic screen: ground, cliffs, buildings and what grows on it. It stops for
 * breath at every `yield`, so that the piece ahead can be made while one walks, without a frame that takes too long.
 */
export function* parcelInSteps(col: number, row: number): Generator<void, Parcel> {
  const group = new THREE.Group();
  const [left, top] = [col * VIEW_W, row * VIEW_H];
  const tile = seer(col, row);
  const beyond = isTurned(top);
  const grim = isOpenLand(left, top);
  const climate = climateAt(left + 9, top + 6)!;
  const wet = grim && rockTheme(left + 9, top + 6) !== "desert";
  const under = isRoom(top) || isDeep(top);
  const theme = rockTheme(left + 9, top + 6);
  const wild = new Map<string, number>();
  const high = (x: number, y: number): number => {
    const key = `${x},${y}`;
    const known = wild.get(key);
    if (known !== undefined) return known;
    const t = tile(x, y);
    const up = tile(x, y - 1);
    const value = t === "cave_wall" ? (up !== "cave_wall" ? 0.7 : tile(x, y - 2) !== "cave_wall" ? 1.15 : 1.5) + hash(x, y, 31) * 0.55 : t === "water" || t === "mirror" || t === "ship" || t === "planks" ? -1 : t === "lava" ? -0.3 : t === "bog" ? -0.08 : 0;
    wild.set(key, value);
    return value;
  };
  /** Shores and the feet of rocks wander: nothing in the land follows the squares of the map. */
  const drift = (x: number, z: number, seed: number) => { const [fx, fz] = [Math.floor(x), Math.floor(z)]; const [u, v] = [x - fx, z - fz]; const [a, b] = [u * u * (3 - 2 * u), v * v * (3 - 2 * v)]; return (hash(fx, fz, seed) * (1 - a) + hash(fx + 1, fz, seed) * a) * (1 - b) + (hash(fx, fz + 1, seed) * (1 - a) + hash(fx + 1, fz + 1, seed) * a) * b - 0.5; };
  const groundAt = (x0: number, z0: number) => {
    const [x, z] = [x0 + drift(x0 * 1.3, z0 * 1.3, 201) * 0.62, z0 + drift(x0 * 1.3, z0 * 1.3, 202) * 0.62];
    const [fx, fz] = [Math.floor(x), Math.floor(z)];
    const [tx, tz] = [ease(x - fx), ease(z - fz)];
    return (high(fx, fz) * (1 - tx) + high(fx + 1, fz) * tx) * (1 - tz) + (high(fx, fz + 1) * (1 - tx) + high(fx + 1, fz + 1) * tx) * tz;
  };

  // The ground
  const [pos, col3, kin, level]: number[][] = [[], [], [], []];
  type P = [number, number, number];
  const heights = (i: number, j: number) => groundAt(left - 0.5 + i / N, top - 0.5 + j / N);
  const spot = (i: number, j: number): P => { const [x, z] = [left - 0.5 + i / N, top - 0.5 + j / N]; const h = heights(i, j); const rough = h > 0.4; return [x + (rough ? (hash(i + left * N, j + top * N, 1) - 0.5) * 0.2 : 0), rough ? h + (hash(i + left * N, j + top * N, 3) - 0.5) * 0.4 : h > 0.06 ? -0.3 : h, z + (rough ? (hash(i + left * N, j + top * N, 2) - 0.5) * 0.2 : 0)]; };
  const color = new THREE.Color();
  const face = (a: P, b: P, c: P) => {
    const [low, peak] = [Math.min(a[1], b[1], c[1]), Math.max(a[1], b[1], c[1])];
    if (peak < 0.2 && low > -0.14) return;
    const [mx, my, mz] = [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3];
    const [tx, ty] = [Math.round(mx), Math.round(mz)];
    // Caves on the open land have a roof as well.
    const roof = under || (!beyond && !hasSky(tx, ty));
    if (peak >= 0.2) { const theme = rockTheme(tx, ty); const [side, cap] = grim && theme === "plain" ? BARE : ROCKS[theme]; color.copy(tone(side)); 
      // What one cannot walk on must be read at a glance, by night too: the top of the rock is dark, its face and its brink are light.
      const flat = peak - low < 0.42 && my > 0.6;
      if (flat && !roof) color.lerp(tone(cap), 0.75).multiplyScalar(0.9);
      else color.multiplyScalar((roof ? 1.2 : 0.85) + my * 0.22);
      if (grim) { const grey = color.r * 0.3 + color.g * 0.59 + color.b * 0.11; color.setRGB(grey + (color.r - grey) * 0.7, grey + (color.g - grey) * 0.7, grey + (color.b - grey) * 0.7).multiplyScalar(0.92); }
    }
    else {
      let near = "#b89a68";
      for (const [i, j] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) { const c1 = SHORE[tile(tx + i, ty + j)]; if (c1) { near = c1; break; } }
      color.copy(tone(tile(tx, ty) === "lava" ? "#3a2420" : near));
      if (grim) color.multiplyScalar(0.72);
      if (my < -0.25) color.multiplyScalar(0.62);
    }
    if (beyond) color.setRGB(color.g * 0.62 + color.b * 0.3, color.r * 0.3 + color.b * 0.22, color.g * 0.5 + color.r * 0.28 + color.b * 0.45 + 0.02);
    const wide = 0.9 + 0.12 * Math.sin(mx * 0.9) * Math.cos(mz * 0.7) + hash(Math.floor(mx * 31), Math.floor(mz * 17), 4) * 0.12;
    pos.push(...a, ...b, ...c);
    for (const p of [a, b, c]) {
      // Under the ground the rock fades to black with its height: only its face is lit.
      const up = roof && peak >= 0.2 ? 1.15 - 0.95 * Math.min(1, Math.max(0, (p[1] - 0.45) / 0.55)) : 1;
      col3.push(color.r * wide * up, color.g * wide * up, color.b * wide * up); kin.push(peak >= 0.2 ? ROCK : EARTH); }
  };
  const grid: P[][] = [];
  for (let j = 0; j <= VIEW_H * N; j += 1) { grid.push(Array.from({ length: VIEW_W * N + 1 }, (_, i) => spot(i, j))); if (j % 4 === 3) yield; }
  for (let j = 0; j < VIEW_H * N; j += 1) for (let i = 0; i < VIEW_W * N; i += 1) {
    if (i === 0 && j % 3 === 2) yield;
    const [a, b, c, d] = [grid[j][i], grid[j][i + 1], grid[j + 1][i], grid[j + 1][i + 1]];
    // The floor runs on under the rocks, so that they stand on it instead of being cut out of it.
    const dry = [a, b, c, d].map((_, k) => heights(i + (k % 2), j + (k > 1 ? 1 : 0)));
    const [x0, x1, z0, z1] = [left - 0.5 + i / N, left - 0.5 + (i + 1) / N, top - 0.5 + j / N, top - 0.5 + (j + 1) / N];
    // Towards the water it slopes down, and the water itself draws the shore.
    const [y0, y1, y2, y3] = dry.map((h) => (h > 0.06 ? 0 : Math.min(0, h)));
    if (Math.max(...dry) > -0.9) level.push(x0, y0, z0, x0, y2, z1, x1, y1, z0, x1, y1, z0, x0, y2, z1, x1, y3, z1);
    if (Math.max(...dry) <= 0.06) continue;
    if ((i + j) % 2) { face(a, c, b); face(b, c, d); } else { face(a, c, d); face(a, d, b); }
  }
  const owned: THREE.BufferGeometry[] = [];
  if (pos.length > 0) { const g = finish(pos, col3, kin); owned.push(g); const m = new THREE.Mesh(g, PAINT); m.receiveShadow = m.castShadow = true; group.add(m); }
  yield;
  const floor = floorOf3(left, top, climate);
  yield;
  if (level.length > 0) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(level, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(level.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
    owned.push(g);
    const m = new THREE.Mesh(g, floor);
    m.receiveShadow = true;
    group.add(m);
  }

  // Molten rock
  const hot: number[] = [];
  for (let y = top; y < top + VIEW_H; y += 1) for (let x = left; x < left + VIEW_W; x += 1) if (tile(x, y) === "lava") { const [a, b, c, d] = [x - 0.7, x + 0.7, y - 0.7, y + 0.7]; hot.push(a, -0.13, c, a, -0.13, d, b, -0.13, c, b, -0.13, c, a, -0.13, d, b, -0.13, d); }
  if (hot.length > 0) { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(hot, 3)); owned.push(g); group.add(new THREE.Mesh(g, theme === "honey" ? honey : lava)); }

  // What stands on it
  const [live, fires, wells]: [Live[], Live[], { x: number; y: number }[]] = [[], [], []];
  const built: Parameters<typeof plant>[0] = [];
  const glows: Parameters<typeof plant>[0] = [];
  const smokes: Parcel["smokes"] = [];
  const shine: Parameters<typeof halos>[0] = [];
  const feet: Parameters<typeof footings>[0] = [];
  const [trees, grass, puts]: [Seed[], Seed[], Put[]] = [[], [], []];
  const side = (grim && theme === "plain" ? BARE : ROCKS[theme])[0];
  const stone = dye(beyond ? "#8a6ab8" : side, under || !hasSky(left + 9, top + 6) ? 4.2 : 2.6);
  const wood = beyond ? dye("#a888d0") : undefined;
  for (let y = top; y < top + VIEW_H; y += 1) for (let x = left; x < left + VIEW_W; x += 1) {
    if (x === left && (y - top) % 3 === 0) yield;
    const t = tile(x, y);
    const [r, s] = [hash(x, y, 5), hash(x, y, 6)];
    const same = (i: number, j: number) => tile(x + i, y + j) === t;
    const zone = zoneAt(x, y);
    if (t === "tree" || t === "dead_tree") {
      const [kinds, tints] = LEAVES[rockTheme(x, y)];
      const [name, size] = t === "tree" ? kinds[Math.floor(hash(x, y, 62) * kinds.length)] : DEAD[Math.floor(hash(x, y, 63) * 3)];
      const at = { x: x + (r - 0.5) * 0.4, z: y + 0.05 + (s - 0.5) * 0.3 };
      // Broad crowns are cut from a few large faces, like the houses; pines, birches and dead wood keep their needles and twigs.
      if (/^oak|^bush/.test(name) && !beyond) {
        const round = hash(x, y, 68) < 0.45 ? "k_treeA" : "k_treeB";
        puts.push({ name: round, ...at, size: 2.35 + hash(x, y, 64) * 0.9, turn: r * 6.283, tint: crown(theme === "plain" ? "" : tints[Math.floor(hash(x, y, 65) * tints.length)], Math.floor(hash(x, y, 66) * 4)) });
      } else trees.push({ name, ...at, size: size * (0.86 + hash(x, y, 64) * 0.34), turn: r * 6.283, lean: (s - 0.5) * 0.08, tint: beyond ? dye(BEYOND_LEAF) : dye(tints[Math.floor(hash(x, y, 65) * tints.length)], shadeStep(0.78 + hash(x, y, 66) * 0.3)), bark: wood });
      if (t === "tree" && theme === "plain" && !beyond) for (let i = 0; i < 2; i += 1) if (hash(x, y, 67 + i) < 0.5) grass.push({ name: i ? "fern" : "plant1", x: at.x + (hash(x, y, 150 + i) - 0.5) * 0.9, z: at.z + 0.2 + hash(x, y, 152 + i) * 0.25, size: 0.26, turn: r * 5, tint: dye("#a8b878") });
    } else if (t === "cactus") {
      const palm = zoneAt(x, y) === "mirage" || zoneAt(x, y) === "lastport";
      const kind = Math.floor(r * (palm ? 2 : 3)) + 1;
      const name = palm ? `palm${kind}` : `cactus${kind}`;
      puts.push({ name, x: x + (r - 0.5) * 0.3, z: y, size: palm ? 0.72 + s * 0.2 : [1.25, 1, 0.8][kind - 1] * (0.85 + s * 0.35), turn: s * 6.283 });
    } else if ((t === "tomb" || (t === "crates" && zone === "homestead")) && relicOf(zone, 0)) { const { shape, glow } = relicOf(zone, Math.floor(r * 6))!; const at = { x: x + (s - 0.5) * 0.2, y: 0, z: y, turn: (s - 0.5) * 0.5 }; built.push({ shape, ...at }); if (glow) glows.push({ shape: glow, ...at }); }
    else if (t === "dummy") built.push({ shape: dummy().shape, x, y: 0, z: y, turn: (r - 0.5) * 0.3 });
    else if (t === "tomb") built.push({ shape: tomb().shape, x, y: 0, z: y, turn: (r - 0.5) * 0.14 });
    else if (t === "epitaph") built.push({ shape: grave(Math.floor(r * 6)).shape, x, y: 0, z: y, turn: (s - 0.5) * 0.4 });
    else if (t === "bookshelf") { built.push({ shape: shelf().shape, x, y: 0, z: y });
    } else if (LIVE.has(t) || (t === "cave_wall" && isCrystal(x, y))) { live.push({ tile: t, x, y }); if (t === "torch" || t === "brazier") fires.push({ tile: t, x, y }); }
    else if (t === "cave_wall") { const south = tile(x, y + 1); if (south !== "cave_wall" && south !== "water" && south !== "mirror" && r < 0.62) puts.push({ name: `rock${1 + Math.floor(s * 3)}`, x: x + (r - 0.3) * 0.9, z: y + 0.34 + s * 0.14, y: -0.06, size: 0.2 + s * 0.17, turn: r * 9, tint: stone }); else if (r > 0.9 && tile(x, y - 1) !== "cave_wall") puts.push({ name: `rockbig${1 + Math.floor(s * 2)}`, x, z: y, y: 0.35, size: 0.22, turn: s * 6, tint: stone }); }
    else if (t === "house") {
      if (zone === "mirage" || zone === "pyramid" || zone === "ruins") built.push({ shape: build.adobe((x + y) % 3), x, y: 0, z: y, turn: [0.5, 0, -0.5][Math.floor(r * 3)] });
      else {
        const big = s > 0.62;
        const turn = [0.6, 0.35, -0.35, -0.6][Math.floor(r * 4)];
        const kind = hash(x, y, 8) < 0.55 ? "k_homeA" : "k_homeB";
        puts.push({ name: kind, x, z: y - 0.1, size: kind === "k_homeA" ? [2.75, 3.2, 2.75] : [2.35, 2.75, 2.35], turn });
        smokes.push({ x: x + 0.3, y: 3.1, z: y - 0.4 });
        for (const k of [-0.5, 0.5]) shine.push({ x: x + k * Math.cos(turn) + 0.95 * Math.sin(turn), y: 0.8, z: y - k * Math.sin(turn) + 0.95 * Math.cos(turn), size: 1, power: big ? 0.42 : 0.5 });
        feet.push({ x, z: y - 0.1, w: 2.7, d: 2.7, turn });
      }
    } else if (t === "wall") {
      const [side, along] = [same(-1, 0) || same(1, 0), same(0, -1) || same(0, 1)];
      const kind = WALL_OF(x, y);
      const ends = [[-1, 0], [1, 0], [0, -1], [0, 1]].filter(([i, j]) => same(i, j)).length;
      if ((side && along) || (ends === 1 && zone === "village")) puts.push({ name: "k_tower", x, z: y, size: 1.75, tint: kind === "sand" ? dye("#ffd090", 1.2) : kind === "dark" ? dye("#a088c8") : kind === "ice" ? dye("#c0dcf0", 1.2) : undefined });
      else built.push({ shape: build.wall(kind, tile(x, y - 1) === "wall" || tile(x, y - 1) === "cave_wall" ? 2.34 : 1.95), x, y: -0.2, z: y, turn: along && !side ? Math.PI / 2 : 0 });
    } else if (t === "palisade") built.push({ shape: build.palisade(), x, y: -0.05, z: y, tall: 1.75, turn: (same(0, -1) || same(0, 1)) && !(same(-1, 0) || same(1, 0)) ? Math.PI / 2 : 0 });
    else if (t === "temple") puts.push({ name: "k_church", x: x + 0.2, z: y - 1.4, size: 3.6 });
    else if (t === "keep") { built.push({ shape: build[t](), x, y: 0, z: y }); glows.push({ shape: build.LIGHTS[t], x, y: 0, z: y }); }
    else if (t === "inn") { puts.push({ name: "k_tavern", x, z: y - 1.5, size: 3.7, turn: 0.35 }, { name: "k_barrel", x: x + 2.3, z: y - 0.5, size: 0.36 }, { name: "k_barrel", x: x + 2.85, z: y - 0.75, size: 0.36, turn: 1 }, { name: "k_barrow", x: x + 2.7, z: y + 0.25, size: 3.2, turn: 1.1 }); smokes.push({ x: x + 1.2, y: 4.4, z: y - 1.4 }); for (const i of [-1.4, -0.4, 0.6, 1.5]) shine.push({ x: x + i, y: 1.1, z: y + 0.9, size: 1.2, power: 0.45 }); }
    else if (t === "smithy") { puts.push({ name: "k_smith", x, z: y - 0.9, size: 2.9, turn: -0.25 }, { name: "k_rack", x: x + 1.9, z: y + 0.1, size: 4, turn: -0.4 }); shine.push({ x: x - 0.4, y: 0.9, z: y + 0.6, size: 1.7, power: 0.8 }); smokes.push({ x: x - 0.7, y: 3.1, z: y - 1.2 }); }
    else if (t === "barn") puts.push({ name: "k_lumbermill", x, z: y - 1.1, size: 2.5, turn: 0.3 }, { name: "hay", x: x + 2.1, z: y + 0.1, size: 3.6 }, { name: "k_barrow", x: x - 2.1, z: y + 0.1, size: 3.2, turn: 0.6 });
    else if (t === "mill") puts.push({ name: "k_windmill", x, z: y - 0.5, size: 2.9, turn: 0.3 }, { name: "k_sack", x: x + 1.5, z: y + 0.3, size: 3.4 }, { name: "k_sack", x: x + 1.8, z: y + 0.05, size: 3.4, turn: 1.2 });
    else if (t === "statue" && zone === "necropolis") { const { shape, glow } = relicOf(zone, 0)!; built.push({ shape, x, y: 0, z: y, size: 1.25 }); if (glow) glows.push({ shape: glow, x, y: 0, z: y, size: 1.25 }); }
    else if (t === "statue") built.push({ shape: grim ? old.mourner() : build.statue(), x, y: 0, z: y });
    else if (t === "lamp") { built.push({ shape: grim ? old.ironLamp() : build.lampPost(), x, y: 0, z: y }); glows.push({ shape: grim ? old.LAMP_FIRE : build.LIGHTS.lamp, x, y: 0, z: y }); if (grim) shine.push({ x, y: old.LAMP_HIGH, z: y + 0.2, size: 2.1, power: 0.8 }); }
    else if (t === "crates") {
      // Aboard a ship they stand on the deck.
      if (GROUND_GRID[y]?.[x] === "planks") built.push({ shape: build.planks(), x, y: 0.02, z: y, turn: Math.PI / 2 });
      const kind = Math.floor(s * 5);
      if (kind === 4) puts.push({ name: "k_lumber", x, z: y, size: 1.7, turn: (r - 0.5) * 1.2 });
      else if (kind === 3) puts.push({ name: "hay", x, z: y, size: 4, turn: r * 3 });
      else if (kind === 2) puts.push({ name: "k_barrel", x: x - 0.22, z: y, size: 0.34, turn: r * 3 }, { name: "k_barrel", x: x + 0.34, z: y + 0.1, size: 0.32, turn: s * 3 });
      else puts.push({ name: "k_cratebig", x: x - 0.2, z: y, size: 2.7, turn: r }, { name: kind ? "k_crateopen" : "k_sack", x: x + 0.36, z: y + 0.18, size: kind ? 1.9 : 3, turn: s * 3 }, { name: "k_cratebig", x: x - 0.16, z: y, y: 0.57, size: 1.8, turn: s * 2 });
    }
    else if (t === "crops") for (let i = 0; i < 5; i += 1) grass.push({ name: "grass3", x: x + ((i % 2) - 0.5) * 0.5 + (hash(x, y, 90 + i) - 0.5) * 0.2, z: y + (i > 1 ? 0.25 : -0.25) + (hash(x, y, 100 + i) - 0.5) * 0.14, size: 0.44 + hash(x, y, 110 + i) * 0.12, turn: hash(x, y, 80 + i) * 6, tint: dye("#ffd860", 2) });
    else if (t === "tent") { if (zone === "village" || zone === "oasis" || zone === "mirage") puts.push({ name: "k_tent", x, z: y - 0.1, size: [4.2, 5.2, 4.2], turn: (r - 0.5) * 0.9 }); else built.push({ shape: build.hut(Math.floor(s * 9)), x, y: 0, z: y - 0.25, turn: (r - 0.5) * 0.9 }); }
    else if (t === "planks") built.push({ shape: build.planks(), x, y: 0.02, z: y, turn: same(-1, 0) || same(1, 0) ? Math.PI / 2 : 0 });
    else if (t === "fountain") { built.push({ shape: grim ? old.basin() : build.fountain(), x, y: 0, z: y }); wells.push({ x, y }); }
    else if (t === "merchant") puts.push({ name: "k_market", x, z: y - 0.1, size: 1.16, turn: (r - 0.5) * 0.24 });
    else if (t === "board") built.push({ shape: build.board(), x, y: 0, z: y, turn: -0.25 });
    else if (t === "ship") built.push({ shape: build.ship(), x, y: -0.45, z: y, turn: 0.35, size: 1.1 });
    else if (t === "grass" || t === "dark_grass" || t === "sand" || t === "mud" || t === "snow") {
      const lush = t === "grass" || t === "mud";
      const thick = drift(x * 0.45, y * 0.45, 203) + 0.5;
      const many = t === "grass" ? Math.round(1 + thick * 9) : t === "mud" ? 3 : hash(x, y, 14) > (t === "dark_grass" ? 0.55 : 0.88) ? 1 : 0;
      const tint = beyond ? "#a070e0" : t === "sand" ? "#e8d080" : t === "snow" ? "#c8dce8" : t === "dark_grass" ? "#b0a068" : t === "mud" ? "#98a058" : "#8aa070";
      for (let i = 0; i < many; i += 1) {
        const luck = hash(x, y, 70 + i);
        if (luck > 0.7) continue;
        const flower = lush && !beyond && luck < 0.045;
        grass.push({ name: flower ? (luck < 0.02 ? "flower1" : "clover") : t === "grass" && luck < 0.052 ? "plant1" : "tuft", x: x + hash(x, y, 90 + i) - 0.5, z: y + hash(x, y, 100 + i) - 0.5, size: (flower ? 0.24 : 0.42) + hash(x, y, 110 + i) * (flower ? 0.13 : 0.32), turn: luck * 40, tint: dye(tint, shadeStep(0.7 + hash(x, y, 120 + i) * 0.45)) });
      }
    }
  }
  yield;
  // The pyramids are too large for a tile: each stands on its block of rock, and belongs to the parcel its middle is in.
  for (const { x, y, w, deep, tall } of PEAKS) { const spot = at("necropolis", x, y); const mid = { x: spot.x + (w - 1) / 2, y: spot.y + (deep - 1) / 2 }; if (mid.x >= left && mid.x < left + VIEW_W && mid.y >= top && mid.y < top + VIEW_H) built.push({ shape: build.pyramid(w, deep, tall), x: mid.x, y: 0, z: mid.y }); }
  const shape = plant(built, wet ? weather : grim ? sunbaked : undefined);
  if (shape) { owned.push(shape); const m = new THREE.Mesh(shape, PAINT); m.castShadow = m.receiveShadow = true; group.add(m); }
  const lit: THREE.Mesh[] = [];
  yield;
  const windows = plant(glows);
  if (windows) { owned.push(windows); const m = new THREE.Mesh(windows, GLOW); lit.push(m); group.add(m); }
  if (wells.length > 0) for (const { x, y } of wells) { const g = new THREE.CylinderGeometry(0.86, 0.86, 0.04, 14); owned.push(g); const m = new THREE.Mesh(g, POND); m.position.set(x, 0.35, y); group.add(m); }

  const air = climate?.lamps ? halos(shine) : null;
  if (air) group.add(air);
  if (grim) {
    const SPAN: Partial<Record<TileType, [w: number, d: number, back: number]>> = { inn: [6, 4.4, 0.7], keep: [10.6, 6.4, 1.8], temple: [6.4, 5.6, 1.4], smithy: [4.4, 3.4, 0.5], barn: [4.4, 4.4, 1], mill: [3.8, 3.8, 0.5], statue: [2.5, 2.4, 0], fountain: [4, 4, 0], lamp: [0.8, 0.7, 0], crates: [1.7, 1.5, 0], tree: [1.6, 1.2, -0.1], board: [1.5, 0.8, 0], merchant: [2.2, 1.6, 0] };
    for (let y = top; y < top + VIEW_H; y += 1) for (let x = left; x < left + VIEW_W; x += 1) { const t = tile(x, y); const span = SPAN[t]; if (span && (t !== "tree" || climate.lamps)) feet.push({ x, z: y - span[2], w: span[0], d: span[1] }); }
  }
  const dark = footings(feet);
  if (dark) group.add(dark);

  yield;
  const lawn = sow(grass, false, 0.05);
  yield;
  const wood3 = sow(trees, true);
  yield;
  const many = [...wood3, ...lawn, ...put(puts, MODEL)];
  for (const mesh of many) group.add(mesh);
  return {
    group, sheets: floor.sheets, lawn, live, fires, wells, panes: lit, smokes, grim,
    drop: () => { for (const g of owned) g.dispose(); for (const m of many) m.dispose(); for (const map of floor.sheets) map.dispose(); for (const m of [air, dark]) if (m) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); m.dispose(); } floor.dispose(); },
  };
}
export const SEA = liquid("sea");
const POND = liquid("pond");
export const BEYOND = liquid("beyond");
const REALM_SEAS: Record<RealmId, THREE.MeshBasicMaterial> = { draft: liquid("ink"), body: liquid("blood"), works: liquid("oil"), upper: liquid("clouds"), spore: liquid("spores"), court: liquid("cinders"), hush: liquid("nothing"), school: SEA };
/** The sea of the old world, or the one each realm floats in. */
export const seaOf = (x: number, y: number): THREE.MeshBasicMaterial => { const realm = realmOfZone(zoneAt(Math.round(x), Math.round(y))); return realm ? REALM_SEAS[realm.id] : SEA; };
