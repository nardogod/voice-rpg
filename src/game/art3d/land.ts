import * as THREE from "three";
import { TILE_GRID, VIEW_H, VIEW_W, hasSky, isDeep, isRoom, isTurned, zoneAt } from "../content/data";
import { rockTheme } from "../art/figures/scene";
import { floorOf, solid } from "../art/solid";
import { groundCanvas } from "../art/pixelTiles";
import { hash } from "../art/pixelArt";
import { objectSprite, isCrystal } from "../art/props";
import { FINE, isWhole } from "../art/sprite";
import { LEAN } from "../art/lens";
import type { TileType } from "../types";
import * as build from "./buildings";
import { EARTH, GLOW, PAINT, ROCK, UNSEEN, finish, inked, liquid, plant, shadeOf } from "./materials";
import { climateAt, isOpenLand } from "../art/grim";
import { DRY, WORN, footings, gloomFloor, halos, sunbaked, weather } from "./gloom";
import * as old from "./oldTown";
import { CARVED, textureOf } from "./figure";
import { tone } from "./sparks";

const N = 3;
const ROCKS: Record<ReturnType<typeof rockTheme>, [face: string, top: string]> = {
  plain: ["#6a6070", "#4e5a48"], desert: ["#a87848", "#c49a62"], ice: ["#6f9cbc", "#dcecf6"], ember: ["#5a403c", "#3c302e"], eclipse: ["#4c4270", "#3a3458"], glass: ["#5c98a4", "#a4dcdc"], reef: ["#8c705c", "#a88c70"],
};
/** Rock of the open Vale, without the violet of its caves. */
const BARE = ["#716a5e", "#5a5f48"] as const;
const SHORE: Partial<Record<TileType, string>> = { sand: "#c9a868", snow: "#d4e4ee", basalt: "#4a4446", grass: "#6a6a3c", mud: "#4c5238" };
const LIVE = new Set<TileType>(["torch", "brazier", "lever", "altar", "chest", "gate", "crawl_door", "crawl_gate", "stairs_up", "stairs_down", "bell", "slab", "waystone", "rift", "hoard", "stone_door"]);
const STILL = new Set<TileType>(["tree", "dead_tree", "cactus", "tomb", "epitaph", "bookshelf"]);
const SWAYS = new Set<TileType>(["tree", "dead_tree", "cactus"]);
const WALL_OF = (x: number, y: number): build.WallKind => { const theme = rockTheme(x, y); return theme === "desert" ? "sand" : theme === "ice" ? "ice" : theme === "eclipse" || theme === "ember" ? "dark" : "town"; };

/** Tiles as one piece of land sees them: a dungeon room knows nothing of the next one. */
function seer(col: number, row: number): (x: number, y: number) => TileType {
  const top = row * VIEW_H;
  const room = isRoom(top);
  return (x, y) => {
    if (room && (x < col * VIEW_W || x >= (col + 1) * VIEW_W || y < top || y >= top + VIEW_H)) return "cave_wall";
    // The land, the floors below and the other side lie one under the other on the grid and never touch.
    if (!room && (isRoom(y) || isTurned(y) !== isTurned(top))) return TILE_GRID[top]?.[x] ?? "cave_wall";
    return TILE_GRID[y]?.[x] ?? (isTurned(top) ? "mirror" : "water");
  };
}
const ease = (t: number) => { const u = Math.min(1, Math.max(0, (t - 0.26) / 0.48)); return u * u * (3 - 2 * u); };

const tufts = new Map<string, HTMLCanvasElement>();
/** Small grass, flowers, pebbles and dry stalks that stand on open ground. */
function tuft(kind: string): HTMLCanvasElement {
  const known = tufts.get(kind);
  if (known) return known;
  const canvas = document.createElement("canvas");
  canvas.width = 26; canvas.height = 20;
  const c = canvas.getContext("2d")!;
  const [family, n] = [kind.slice(0, -1), Number(kind.slice(-1))];
  const colors = { green: ["#2f6f3c", "#4c9a44", "#8ccc58"], dry: ["#4a3c2a", "#7a6440", "#a8905c"], sand: ["#8a7038", "#b8984c", "#dcc078"], snow: ["#5a7a94", "#8aacc4", "#e8f4fa"], violet: ["#4a3068", "#7a4ca4", "#c08ae0"], wheat: ["#8a6420", "#c89a34", "#f4d468"] }[family] ?? ["#2f6f3c", "#4c9a44", "#8ccc58"];
  const blades = 5 + n * 2;
  for (let i = 0; i < blades; i += 1) {
    const x = 4 + Math.floor((i / blades) * 18 + hash(i, n, 5) * 2);
    const high = 6 + Math.floor(hash(i, n, 6) * 9);
    const lean = hash(i, n, 7) - 0.5;
    for (let j = 0; j < high; j += 1) { c.fillStyle = colors[j > high * 0.66 ? 2 : j > high * 0.3 ? 1 : 0]; c.fillRect(Math.round(x + lean * j * 0.7), 19 - j, 2, 1); }
  }
  if (n > 1 && family !== "dry" && family !== "sand" && family !== "wheat") for (let i = 0; i < 3; i += 1) { const [x, y] = [5 + Math.floor(hash(i, n, 8) * 16), 3 + Math.floor(hash(i, n, 9) * 8)]; const petal = [["#fff4e0", "#f6c945"], ["#e8809a", "#fff0c0"], ["#9ab8ff", "#fff0c0"], ["#f6c945", "#c8702c"]][Math.floor(hash(i + n, 1, 10) * 4)]; c.fillStyle = petal[0]; c.fillRect(x - 1, y, 3, 1); c.fillRect(x, y - 1, 1, 3); c.fillStyle = petal[1]; c.fillRect(x, y, 1, 1); }
  tufts.set(kind, canvas);
  return canvas;
}

const QUAD = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0);
// All drawings take the light as if they looked half up: they stay bright whichever way the sun goes.
{ const n = QUAD.attributes.normal; for (let i = 0; i < n.count; i += 1) n.setXYZ(i, 0, 0.86, 0.5); }
export { QUAD };
/** The sun comes from the left; the shapes that throw the shadows are turned to face it. */
export const SUNWARD = -1.16;

export interface Live { tile: TileType; x: number; y: number }
export interface Parcel { group: THREE.Group; live: Live[]; fires: Live[]; wells: { x: number; y: number }[]; panes: THREE.Mesh[]; smokes: { x: number; y: number; z: number }[]; grim: boolean; settle: () => void; drop: () => void }

const lava = liquid("lava");
/** One piece of the land, as wide as the classic screen: ground, cliffs, buildings and what grows on it. */
export function parcel(col: number, row: number): Parcel {
  const group = new THREE.Group();
  const [left, top] = [col * VIEW_W, row * VIEW_H];
  const tile = seer(col, row);
  const beyond = isTurned(top);
  const grim = isOpenLand(left, top);
  const climate = climateAt(left + 9, top + 6)!;
  const wet = grim && rockTheme(left + 9, top + 6) !== "desert";
  const under = isRoom(top) || isDeep(top);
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
  const groundAt = (x: number, z: number) => {
    const [fx, fz] = [Math.floor(x), Math.floor(z)];
    const [tx, tz] = [ease(x - fx), ease(z - fz)];
    return (high(fx, fz) * (1 - tx) + high(fx + 1, fz) * tx) * (1 - tz) + (high(fx, fz + 1) * (1 - tx) + high(fx + 1, fz + 1) * tx) * tz;
  };

  // The ground
  const [pos, col3, kin, level, sheet]: number[][] = [[], [], [], [], []];
  type P = [number, number, number];
  const spot = (i: number, j: number): P => { const [x, z] = [left - 0.5 + i / N, top - 0.5 + j / N]; const h = groundAt(x, z); const rough = h > 0.35; return [x + (rough ? (hash(i + left * N, j + top * N, 1) - 0.5) * 0.22 : 0), h + (rough ? (hash(i + left * N, j + top * N, 3) - 0.5) * 0.45 : 0), z + (rough ? (hash(i + left * N, j + top * N, 2) - 0.5) * 0.22 : 0)]; };
  const color = new THREE.Color();
  const face = (a: P, b: P, c: P) => {
    const [low, peak] = [Math.min(a[1], b[1], c[1]), Math.max(a[1], b[1], c[1])];
    if (low > -0.14 && peak < 0.2) { for (const p of [a, b, c]) { level.push(...p); sheet.push(Math.min(0.999, Math.max(0.001, (p[0] + 0.5 - left) / VIEW_W)), 1 - Math.min(0.999, Math.max(0.001, (p[2] + 0.5 - top) / VIEW_H))); } return; }
    const [mx, my, mz] = [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3];
    const [tx, ty] = [Math.round(mx), Math.round(mz)];
    // Caves on the open land have a roof as well.
    const roof = under || (!beyond && !hasSky(tx, ty));
    if (peak >= 0.2) { const theme = rockTheme(tx, ty); const [side, cap] = grim && theme === "plain" ? BARE : ROCKS[theme]; color.copy(tone(side)); 
      // What one cannot walk on must be read at a glance, by night too: the top of the rock is dark, its face and its brink are light.
      const flat = peak - low < 0.42 && my > 0.6;
      if (flat && !roof) color.lerp(tone(cap), 0.75).multiplyScalar(0.9);
      else color.multiplyScalar((roof ? 1.2 : 0.85) + my * 0.22);
      if (grim) { const grey = color.r * 0.3 + color.g * 0.59 + color.b * 0.11; color.setRGB(grey + (color.r - grey) * 0.7, grey + (color.g - grey) * 0.7, grey + (color.b - grey) * 0.7).multiplyScalar(0.78); }
    }
    else {
      let near = "#b89a68";
      for (const [i, j] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) { const c1 = SHORE[tile(tx + i, ty + j)]; if (c1) { near = c1; break; } }
      color.copy(tone(tile(tx, ty) === "lava" ? "#3a2420" : near));
      if (grim) color.multiplyScalar(0.62);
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
  const grid = Array.from({ length: VIEW_H * N + 1 }, (_, j) => Array.from({ length: VIEW_W * N + 1 }, (_, i) => spot(i, j)));
  for (let j = 0; j < VIEW_H * N; j += 1) for (let i = 0; i < VIEW_W * N; i += 1) {
    const [a, b, c, d] = [grid[j][i], grid[j][i + 1], grid[j + 1][i], grid[j + 1][i + 1]];
    if (Math.max(a[1], b[1], c[1], d[1]) < -0.75) continue;
    if ((i + j) % 2) { face(a, c, b); face(b, c, d); } else { face(a, c, d); face(a, d, b); }
  }
  const owned: THREE.BufferGeometry[] = [];
  if (pos.length > 0) { const g = finish(pos, col3, kin); owned.push(g); const m = new THREE.Mesh(g, PAINT); m.receiveShadow = m.castShadow = true; group.add(m); }
  let settle = () => {};
  const floor = grim ? gloomFloor(left, top, climate) : new THREE.MeshLambertMaterial();
  if (level.length > 0) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(level, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(sheet, 2));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(level.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
    owned.push(g);
    const m = new THREE.Mesh(g, floor);
    m.receiveShadow = true;
    group.add(m);
    const wear = (canvas: HTMLCanvasElement) => { floor.map?.dispose(); const t = new THREE.CanvasTexture(canvas); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; floor.map = t; floor.needsUpdate = true; };
    let done = false;
    settle = () => { if (done) return; const picture = floorOf(col, row, true); if (picture) { done = true; wear(picture); } else if (!floor.map) wear(groundCanvas(col, row)); };
  }

  // Molten rock
  const hot: number[] = [];
  for (let y = top; y < top + VIEW_H; y += 1) for (let x = left; x < left + VIEW_W; x += 1) if (tile(x, y) === "lava") { const [a, b, c, d] = [x - 0.7, x + 0.7, y - 0.7, y + 0.7]; hot.push(a, -0.13, c, a, -0.13, d, b, -0.13, c, b, -0.13, c, a, -0.13, d, b, -0.13, d); }
  if (hot.length > 0) { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(hot, 3)); owned.push(g); group.add(new THREE.Mesh(g, lava)); }

  // What stands on it
  const [live, fires, wells]: [Live[], Live[], { x: number; y: number }[]] = [[], [], []];
  const built: Parameters<typeof plant>[0] = [];
  const glows: Parameters<typeof plant>[0] = [];
  const panes: { x: number; z: number; turn: number; up: boolean }[] = [];
  const smokes: Parcel["smokes"] = [];
  const shine: Parameters<typeof halos>[0] = [];
  const drawn = new Map<HTMLCanvasElement, { x: number; z: number; size: number }[]>();
  const swaying = new Set<HTMLCanvasElement>();
  const add = (sprite: HTMLCanvasElement, x: number, z: number, size: number, sways: boolean) => { const list = drawn.get(sprite) ?? []; list.push({ x, z, size }); drawn.set(sprite, list); if (sways) swaying.add(sprite); };
  for (let y = top; y < top + VIEW_H; y += 1) for (let x = left; x < left + VIEW_W; x += 1) {
    const t = tile(x, y);
    const [r, s] = [hash(x, y, 5), hash(x, y, 6)];
    const same = (i: number, j: number) => tile(x + i, y + j) === t;
    const zone = zoneAt(x, y);
    if (STILL.has(t)) {
      // The wind belongs to the shader; every tree keeps its middle drawing.
      const calm = (8000 - (x * 0.7 + y * 1.3)) * 480 + 240;
      const sprite = objectSprite(t, x, y, calm);
      if (sprite) add(sprite, x + (SWAYS.has(t) ? (r - 0.5) * 0.4 : 0), y + 0.18 + (SWAYS.has(t) ? (s - 0.5) * 0.3 : 0), t === "tree" || t === "dead_tree" ? 1 + r * 0.22 : 1, SWAYS.has(t));
    } else if (LIVE.has(t) || (t === "cave_wall" && isCrystal(x, y))) { live.push({ tile: t, x, y }); if (t === "torch" || t === "brazier") fires.push({ tile: t, x, y }); }
    else if (t === "house") {
      if (zone === "mirage" || zone === "pyramid" || zone === "ruins") built.push({ shape: build.adobe((x + y) % 3), x, y: 0, z: y, turn: [0.5, 0, -0.5][Math.floor(r * 3)] });
      else {
        const big = s > 0.62;
        const turn = [0.6, 0.35, -0.35, -0.6][Math.floor(r * 4)];
        built.push({ shape: build.house((["red", "blue", "teal", "red", "green", "gold"] as const)[Math.floor(hash(x, y, 8) * 6)], big), x, y: 0, z: y, turn });
        panes.push({ x, z: y, turn, up: big });
        if (grim) {
          const [c, n] = [Math.cos(turn), Math.sin(turn)];
          if (!big) built.push({ shape: old.houseTrim(), x, y: 0, z: y, turn });
          smokes.push({ x: x + 0.55 * c - 0.35 * n, y: big ? 3.7 : 2.75, z: y - 0.55 * n - 0.35 * c });
          for (const side of [-0.55, 0.55]) shine.push({ x: x + side * c + 0.8 * n, y: 0.95, z: y - side * n + 0.8 * c, size: 1, power: 0.5 });
        }
      }
    } else if (t === "wall") {
      const [side, along] = [same(-1, 0) || same(1, 0), same(0, -1) || same(0, 1)];
      const kind = WALL_OF(x, y);
      const ends = [[-1, 0], [1, 0], [0, -1], [0, 1]].filter(([i, j]) => same(i, j)).length;
      if ((side && along) || (ends === 1 && zone === "village")) built.push({ shape: build.tower(kind, kind === "sand" ? "gold" : kind === "dark" ? "violet" : "blue"), x, y: -0.4, z: y, size: 0.86 });
      else built.push({ shape: build.wall(kind, tile(x, y - 1) === "wall" || tile(x, y - 1) === "cave_wall" ? 1.56 : 1.17), x, y: -0.4, z: y, turn: along && !side ? Math.PI / 2 : 0 });
    } else if (t === "palisade") built.push({ shape: build.palisade(), x, y: 0, z: y, turn: (same(0, -1) || same(0, 1)) && !(same(-1, 0) || same(1, 0)) ? Math.PI / 2 : 0 });
    else if (t === "keep" || t === "temple" || t === "inn" || t === "smithy") { built.push({ shape: build[t](), x, y: 0, z: y }); glows.push({ shape: build.LIGHTS[t], x, y: 0, z: y });
      if (grim && t === "inn") { built.push({ shape: old.innYard(), x, y: 0, z: y }); smokes.push({ x: x + 1.5, y: 4.6, z: y - 1.3 }); for (const [i, h] of [[-1.55, 2.1], [-0.5, 2.1], [0.5, 2.1], [1.55, 2.1], [-1.5, 0.95], [1.4, 1.3]]) shine.push({ x: x + i, y: h, z: y + 0.6, size: 1.1, power: 0.42 }); } }
    else if (t === "barn" || t === "mill" || t === "statue") built.push({ shape: grim && t === "statue" ? old.mourner() : build[t](), x, y: 0, z: y });
    else if (t === "lamp") { built.push({ shape: grim ? old.ironLamp() : build.lampPost(), x, y: 0, z: y }); glows.push({ shape: grim ? old.LAMP_FIRE : build.LIGHTS.lamp, x, y: 0, z: y }); if (grim) shine.push({ x, y: old.LAMP_HIGH, z: y + 0.2, size: 2.1, power: 0.8 }); }
    else if (t === "crates") built.push(grim ? { shape: old.heap(Math.floor(s * 9)), x, y: 0, z: y, turn: (r - 0.5) * 0.8, size: 1.15 } : { shape: build.crates(), x, y: 0, z: y, turn: (r - 0.5) * 1.6, size: 1.1 });
    else if (t === "crops") for (let i = 0; i < 6; i += 1) add(tuft(`wheat${Math.floor(hash(x, y, 80 + i) * 4)}`), x + ((i % 3) - 1) * 0.33 + (hash(x, y, 90 + i) - 0.5) * 0.16, y + (i > 2 ? 0.25 : -0.25) + (hash(x, y, 100 + i) - 0.5) * 0.14, 1.15 + hash(x, y, 110 + i) * 0.3, true);
    else if (t === "tent") built.push({ shape: build.tent(), x, y: 0, z: y, turn: (r - 0.5) * 0.8 });
    else if (t === "planks") built.push({ shape: build.planks(), x, y: 0.02, z: y, turn: same(-1, 0) || same(1, 0) ? Math.PI / 2 : 0 });
    else if (t === "fountain") { built.push({ shape: grim ? old.basin() : build.fountain(), x, y: 0, z: y }); wells.push({ x, y }); }
    else if (t === "merchant") built.push({ shape: build.stall(x + y), x, y: 0, z: y, size: 0.86 });
    else if (t === "board") built.push({ shape: build.board(), x, y: 0, z: y, turn: -0.25 });
    else if (t === "ship") built.push({ shape: build.ship(), x, y: -0.45, z: y, turn: 0.35, size: 1.1 });
    else if (t === "grass" || t === "dark_grass" || t === "sand" || t === "mud" || t === "snow") {
      const family = beyond ? "violet" : t === "grass" ? "green" : t === "sand" ? "sand" : t === "snow" ? "snow" : t === "mud" ? "green" : "dry";
      const much = t === "grass" ? (grim ? 4 : 3) : t === "mud" ? 2 : t === "dark_grass" ? 1 : hash(x, y, 14) > 0.86 ? 1 : 0;
      for (let i = 0; i < much; i += 1) if (hash(x, y, 70 + i) < 0.62) add(tuft(`${family}${Math.floor(hash(x, y, 80 + i) * 4)}`), x + hash(x, y, 90 + i) - 0.5, y + hash(x, y, 100 + i) - 0.5, 0.8 + hash(x, y, 110 + i) * 0.4, true);
    }
  }
  const shape = plant(built, wet ? weather : grim ? sunbaked : undefined);
  if (shape) { owned.push(shape); const m = new THREE.Mesh(shape, grim ? (wet ? WORN : DRY) : PAINT); m.castShadow = m.receiveShadow = true; group.add(m); }
  const lit: THREE.Mesh[] = [];
  const windows = plant([...glows, ...panes.flatMap(({ x, z, turn, up }) => [{ shape: build.PANES, x, y: 0, z, turn }, ...(up ? [{ shape: build.PANES_UP, x, y: 0, z, turn }] : [])])]);
  if (windows) { owned.push(windows); const m = new THREE.Mesh(windows, GLOW); lit.push(m); group.add(m); }
  if (wells.length > 0) for (const { x, y } of wells) { const g = new THREE.CylinderGeometry(0.86, 0.86, 0.04, 14); owned.push(g); const m = new THREE.Mesh(g, grim ? POND : SEA); m.position.set(x, 0.35, y); group.add(m); }

  const air = climate?.lamps ? halos(shine) : null;
  if (air) group.add(air);
  const feet: Parameters<typeof footings>[0] = [];
  if (grim) {
    const SPAN: Partial<Record<TileType, [w: number, d: number, back: number]>> = { inn: [6, 4.4, 0.7], keep: [10.6, 6.4, 1.8], temple: [6.4, 5.6, 1.4], smithy: [4.4, 3.4, 0.5], barn: [4.4, 4.4, 1], mill: [3.8, 3.8, 0.5], statue: [2.5, 2.4, 0], fountain: [4, 4, 0], lamp: [0.8, 0.7, 0], crates: [1.7, 1.5, 0], tree: [1.6, 1.2, -0.1], board: [1.5, 0.8, 0], merchant: [2.2, 1.6, 0] };
    for (let y = top; y < top + VIEW_H; y += 1) for (let x = left; x < left + VIEW_W; x += 1) { const t = tile(x, y); const span = SPAN[t]; if (span && (t !== "tree" || climate.lamps)) feet.push({ x, z: y - span[2], w: span[0], d: span[1] }); }
    for (const { x, z, turn } of panes) feet.push({ x, z, w: 3, d: 2.7, turn });
  }
  const dark = footings(feet);
  if (dark) group.add(dark);

  const m4 = new THREE.Matrix4();
  const meshes: THREE.InstancedMesh[] = [];
  const mats: THREE.Material[] = [];
  const shaping: (() => boolean)[] = [];
  for (const [sprite, list] of drawn) {
    const small = sprite.width === 26 && sprite.height === 20;
    const [w, h] = small ? [26 / 34, 20 / 34] : [(sprite.width * FINE) / 32, (sprite.height * FINE) / 32];
    let current = textureOf(sprite, small);
    const material = inked(current, swaying.has(sprite), !small);
    if (grim && small) material.color.set(wet ? "#8c8a6c" : "#b8a888");
    const bright = () => { if (!small && isWhole(solid(sprite))) material.color.setScalar(CARVED); };
    bright();
    mats.push(material);
    const seen = new THREE.InstancedMesh(QUAD, material, list.length);
    const shade = small ? null : new THREE.InstancedMesh(QUAD, UNSEEN, list.length);
    list.forEach(({ x, z, size }, i) => {
      seen.setMatrixAt(i, m4.makeScale(w * size, h * size * LEAN, 1).setPosition(x, -0.02, z));
      if (shade) shade.setMatrixAt(i, m4.makeRotationY(SUNWARD).scale(new THREE.Vector3(w * size, h * size * 1.15, 1)).setPosition(x, 0, z - 0.12));
    });
    seen.receiveShadow = small;
    seen.frustumCulled = false;
    group.add(seen); meshes.push(seen);
    if (shade) { shade.castShadow = true; shade.customDepthMaterial = shadeOf(current); shade.frustumCulled = false; group.add(shade); meshes.push(shade); shaping.push(() => { const next = textureOf(sprite); if (next === current) return false; current = next; material.map = next; bright(); shade.customDepthMaterial = shadeOf(next); return true; }); }
  }
  return {
    group, live, fires, wells, panes: lit, smokes, grim,
    settle: () => { settle(); for (const refresh of shaping) refresh(); },
    drop: () => { for (const g of owned) g.dispose(); for (const m of meshes) m.dispose(); for (const m of mats) m.dispose(); floor.map?.dispose(); if ("soil" in floor) (floor.soil as THREE.Texture).dispose(); for (const m of [air, dark]) if (m) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); m.dispose(); } floor.dispose(); },
  };
}
export const SEA = liquid("sea");
const POND = liquid("pond");
export const BEYOND = liquid("beyond");
