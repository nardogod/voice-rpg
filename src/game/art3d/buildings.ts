import * as THREE from "three";
export * as things from "./things";
import { BRICK, EARTH, PLANK, PLASTER, ROCK, TILE, join } from "./materials";

const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);
const rod = (a: number, b: number, h: number, n = 7) => new THREE.CylinderGeometry(a, b, h, n);
const cone = (r: number, h: number, n = 7) => new THREE.ConeGeometry(r, h, n);
const ball = (r: number, n = 1) => new THREE.IcosahedronGeometry(r, n);
/** A roof with two sides: a prism lying along z. */
function gable(w: number, h: number, d: number): THREE.BufferGeometry {
  return new THREE.ExtrudeGeometry(new THREE.Shape([[-w / 2, 0], [w / 2, 0], [0, h]].map(([x, y]) => new THREE.Vector2(x, y))), { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2);
}
type Pieces = Parameters<typeof join>[0][number][];
const made = new Map<string, THREE.BufferGeometry>();
const once = (key: string, build: () => Pieces) => { let shape = made.get(key); if (!shape) made.set(key, (shape = join(build()))); return shape; };

const ROOFS = { red: "#a8482f", blue: "#3f6ea5", teal: "#3c7480", green: "#4f7a3c", gold: "#b8842c", violet: "#6a4a8a" };
export type Roof = keyof typeof ROOFS;

/** A house of wood and plaster. `big` adds a floor. */
export const house = (roof: Roof, big = false) => once(`house${roof}${big}`, () => {
  const up = big ? 0.95 : 0;
  const out: Pieces = [
    [box(1.95, 0.35, 1.65), "#8b8378", ROCK, 0, 0.17, 0], [box(1.78, 1.05 + up, 1.48), "#e6d3ac", PLASTER, 0, 0.85 + up / 2, 0], [gable(2.3, 1.15, 2), ROOFS[roof], TILE, 0, 1.34 + up, 0], [gable(1.78, 0.92, 1.52), "#e6d3ac", PLASTER, 0, 1.36 + up, 0],
    [box(0.3, 0.9, 0.3), "#8b8378", BRICK, 0.55, 2.2 + up, -0.35], [box(0.38, 0.1, 0.38), "#6d665e", 0, 0.55, 2.66 + up, -0.35], [box(0.5, 0.82, 0.08), "#6b4226", PLANK, 0, 0.62, 0.76], [box(0.62, 0.1, 0.1), "#4a2e1c", 0, 0, 1.06, 0.77], [box(1.85, 0.1, 0.1), "#5a3a24", 0, 0, 1.36 + up, 0.77],
    [box(0.66, 0.1, 0.34), "#9a9184", ROCK, 0, 0.05, 0.98],
  ];
  if (big) out.push([box(1.9, 0.12, 1.6), "#5a3a24", 0, 0, 1.32, 0]);
  for (const s of [-1, 1]) {
    out.push([box(0.12, 1.1 + up, 0.12), "#5a3a24", 0, s * 0.85, 0.88 + up / 2, 0.71], [box(0.12, 1.1 + up, 0.12), "#5a3a24", 0, s * 0.85, 0.88 + up / 2, -0.71], [box(1.44, 0.1, 0.12), "#4a2e1c", 0, s * 0.58, 1.89 + up, 1.02, 0, 0, s * -0.795], [box(0.08, 0.7, 0.06), "#5a3a24", 0, s * 0.35, 1.7 + up, 0.78, 0, 0, s * 0.6]);
    out.push([box(0.38, 0.4, 0.05), "#5a3a24", 0, s * 0.55, 0.95, 0.745], [box(0.36, 0.12, 0.14), "#7a5432", PLANK, s * 0.55, 0.7, 0.8], [ball(0.09, 0), "#d8506a", 0, s * 0.55 - 0.1, 0.8, 0.83], [ball(0.09, 0), "#f0b03c", 0, s * 0.55 + 0.08, 0.8, 0.83]);
    if (big) out.push([box(0.38, 0.4, 0.05), "#5a3a24", 0, s * 0.45, 1.85, 0.745]);
  }
  return out;
});
/** Where the windows of a house shine, for the light at night. */
export const PANES = join([-1, 1].map((s) => [box(0.28, 0.3, 0.07), "#ffc860", 0, s * 0.55, 0.95, 0.75] as const));
export const PANES_UP = join([-1, 1].map((s) => [box(0.28, 0.3, 0.07), "#ffc860", 0, s * 0.45, 1.85, 0.75] as const));

export const adobe = (kind: number) => once(`adobe${kind % 3}`, () => [
  [box(1.9, 1.35, 1.6), "#d8b27c", PLASTER, 0, 0.68, 0], [box(1.98, 0.16, 1.68), "#c49a62", PLASTER, 0, 1.42, 0], ...[-0.8, -0.27, 0.27, 0.8].map((x) => [box(0.22, 0.2, 0.18), "#d8b27c", PLASTER, x, 1.58, 0.74] as Pieces[number]),
  ...(kind % 3 === 0 ? [[new THREE.SphereGeometry(0.62, 12, 6, 0, 7, 0, 1.57), "#e8c890", PLASTER, 0, 1.45, -0.1], [cone(0.07, 0.4), "#e0b040", 0, 0, 2.2, -0.1]] as Pieces : [[box(1, 0.8, 0.9), "#cfa56c", PLASTER, 0.3, 1.85, -0.2], [box(1.08, 0.12, 0.98), "#b88c54", PLASTER, 0.3, 2.3, -0.2]] as Pieces),
  [box(0.46, 0.86, 0.06), "#6b4226", PLANK, 0, 0.45, 0.8], [box(1.2, 0.05, 0.7), ["#b83c3c", "#3c6cb8", "#3c9a70"][kind % 3], 0, 0, 1.12, 1.1, 0.35], [rod(0.03, 0.03, 1, 5), "#6b4226", 0, -0.55, 0.5, 1.4], [rod(0.03, 0.03, 1, 5), "#6b4226", 0, 0.55, 0.5, 1.4],
  ...[-0.4, 0, 0.4].map((x) => [rod(0.04, 0.04, 0.2, 5), "#6b4226", 0, x, 1.2, 0.86, 1.57] as Pieces[number]),
]);
/** A pyramid of stepped courses over a block of rock, `w` by `d` tiles, with its mouth to the south. */
export const pyramid = (w: number, d: number, high: number) => once(`pyramid${w},${d}`, () => {
  const steps = Math.round(high / 0.44);
  const out: Pieces = Array.from({ length: steps }, (_, i) => { const k = 1 - i / (steps + 0.6); return [box((w + 0.5) * k, 0.46, (d + 0.3) * k), ["#d8b47c", "#ceaa70", "#e0be88"][i % 3], BRICK, 0, 0.22 + i * 0.44, 0] as Pieces[number]; });
  out.push([new THREE.CylinderGeometry(0, 0.62, 0.8, 4), "#ffd24a", 0, 0, steps * 0.44 + 0.34, 0, 0, 0.785]);
  const front = d / 2 + 0.1;
  for (const s of [-1, 1]) out.push([box(0.62, 2.3, 1.1), "#c49a62", BRICK, s * 1.05, 1.1, front - 0.35], [box(0.3, 2, 0.08), "#2c4a9a", 0, s * 1.05, 1.1, front + 0.22]);
  out.push([box(3, 0.5, 1.2), "#dcb884", BRICK, 0, 2.45, front - 0.35], [box(1.5, 2.1, 0.5), "#16100c", 0, 0, 1.05, front - 0.7], [rod(0.24, 0.24, 0.08, 14), "#ffd24a", 0, 0, 2.48, front + 0.27, 1.571], [box(1.3, 0.1, 0.06), "#ffd24a", 0, 0, 2.46, front + 0.25]);
  return out;
});
export const tent = () => once("tent", () => [[cone(0.95, 1.7, 7), "#a5673c", PLASTER, 0, 0.82, 0], [cone(0.32, 0.95, 3), "#2a1a14", 0, 0, 0.42, 0.66, -0.42], [rod(0.02, 0.03, 0.6, 4), "#5a3a24", 0, 0.08, 1.8, 0, 0, 0, -0.3], [rod(0.02, 0.03, 0.6, 4), "#5a3a24", 0, -0.08, 1.8, 0, 0, 0, 0.3], [box(0.2, 0.26, 0.02), "#b8302c", 0, 0.26, 1.95, 0]]);
const WALLS = { town: ["#9a9184", "#8a8276", "#a59c8d", "#b0a796"], sand: ["#c49a62", "#b48a54", "#d0a870", "#dcb884"], dark: ["#5c5468", "#524a5e", "#686074", "#7a7088"], ice: ["#8aa8c0", "#7a98b4", "#9ab8cc", "#b8d4e4"] };
export type WallKind = keyof typeof WALLS;
export const wall = (kind: WallKind, high: number) => once(`wall${kind}${high}`, () => {
  const [a, b, c, top] = WALLS[kind];
  const rows = Math.round(high / 0.39);
  return [...Array.from({ length: rows }, (_, r) => [0, 1].map((i) => [box(0.5, 0.4, 0.66), [a, b, c][(r + i) % 3], BRICK, -0.25 + i * 0.5, 0.2 + r * 0.39, 0] as Pieces[number])).flat(), [box(1.02, 0.12, 0.78), top, BRICK, 0, rows * 0.39 + 0.05, 0], [box(0.34, 0.28, 0.2), a, BRICK, -0.25, rows * 0.39 + 0.24, 0.28], [box(0.34, 0.28, 0.2), c, BRICK, 0.25, rows * 0.39 + 0.24, 0.28]];
});
export const tower = (kind: WallKind, roof: Roof) => once(`tower${kind}${roof}`, () => {
  const [a, , c, top] = WALLS[kind];
  return [[rod(0.72, 0.85, 2.3, 8), a, BRICK, 0, 1.15, 0], [rod(0.9, 0.74, 0.3, 8), top, BRICK, 0, 2.4, 0], ...[0, 1, 2, 3, 4, 5].map((i) => [box(0.28, 0.32, 0.2), c, BRICK, Math.cos(i * 1.047) * 0.74, 2.68, Math.sin(i * 1.047) * 0.74, 0, -i * 1.047 + 1.57] as Pieces[number]), [cone(0.7, 1.1, 8), ROOFS[roof], TILE, 0, 3.1, 0], [rod(0.02, 0.02, 0.6, 4), "#5a3a24", 0, 0, 3.8, 0], [box(0.36, 0.2, 0.02), "#d8b03c", 0, 0.2, 3.98, 0]];
});
export const palisade = () => once("palisade", () => [-0.33, 0, 0.33].flatMap((x, i) => [[rod(0.15, 0.17, 1.2 + (i % 2) * 0.12, 6), "#7a5432", PLANK, x, 0.6, 0], [cone(0.16, 0.32, 6), "#94683e", PLANK, x, 1.36 + (i % 2) * 0.12, 0]] as Pieces).concat([[box(1, 0.08, 0.1), "#5a3a24", 0, 0, 0.85, 0.14]]));
export const planks = () => once("planks", () => ([-0.33, 0, 0.33].map((d, i) => [box(0.31, 0.09, 1.04), ["#9a6c40", "#8a5e36", "#a87848"][i], PLANK, d, 0, 0]) as Pieces).concat([[rod(0.08, 0.08, 1.1, 6), "#5a3a24", 0, 0.42, -0.45, 0.4], [rod(0.08, 0.08, 1.1, 6), "#5a3a24", 0, -0.42, -0.45, -0.4]]));
export const fountain = () => once("fountain", () => [[rod(1.05, 1.15, 0.34, 12), "#a59c8d", BRICK, 0, 0.17, 0], [rod(0.24, 0.32, 1, 8), "#b8ae9c", ROCK, 0, 0.6, 0], [rod(0.5, 0.2, 0.18, 10), "#b8ae9c", ROCK, 0, 1.12, 0], [ball(0.17), "#d8cdb6", 0, 0, 1.36, 0]]);
export const stall = (kind: number) => once(`stall${kind % 3}`, () => [[box(1.5, 0.6, 0.6), "#7a5432", PLANK, 0, 0.3, 0.2], ...[-0.7, 0.7].flatMap((x) => [[rod(0.04, 0.05, 1.7, 5), "#5a3a24", 0, x, 0.85, 0.5], [rod(0.04, 0.05, 1.9, 5), "#5a3a24", 0, x, 0.95, -0.4]] as Pieces), ...[0, 1, 2, 3, 4].map((i) => [box(0.34, 0.07, 1.25), i % 2 ? "#f2e6cc" : ["#c8452f", "#3c6cb8", "#3c8a54"][kind % 3], 0, -0.68 + i * 0.34, 1.78, 0.05, 0.2] as Pieces[number]), [ball(0.09, 0), "#e2503c", 0, -0.4, 0.68, 0.25], [ball(0.09, 0), "#e2503c", 0, -0.24, 0.68, 0.3], [ball(0.1, 0), "#f0b03c", 0, 0.05, 0.68, 0.25], [box(0.2, 0.16, 0.2), "#4c7f8f", 0, 0.4, 0.68, 0.25]]);
export const board = () => once("board", () => [[rod(0.05, 0.06, 1.3, 5), "#5a3a24", 0, -0.4, 0.65, 0], [rod(0.05, 0.06, 1.3, 5), "#5a3a24", 0, 0.4, 0.65, 0], [box(1, 0.6, 0.08), "#94683e", PLANK, 0, 0.9, 0], [gable(1.2, 0.25, 0.3), "#5a3a24", TILE, 0, 1.2, 0], [box(0.26, 0.32, 0.03), "#f2e6cc", 0, -0.22, 0.92, 0.06], [box(0.24, 0.26, 0.03), "#f2e6cc", 0, 0.18, 0.88, 0.06, 0, 0, 0.1]]);
export const ship = () => once("ship", () => {
  const hull = new THREE.Shape([[-1.7, 0.9], [-1.2, 0], [1.1, 0], [1.9, 1.1], [1.2, 0.8], [-1, 0.75]].map(([x, y]) => new THREE.Vector2(x, y)));
  return [[new THREE.ExtrudeGeometry(hull, { depth: 0.9, bevelEnabled: true, bevelSize: 0.14, bevelThickness: 0.24, bevelSegments: 1 }).translate(0, 0, -0.45), "#7a4c2a", PLANK], [box(0.7, 0.5, 1), "#94623a", PLANK, -1.05, 1, 0], [rod(0.06, 0.08, 3.4, 6), "#5a3a24", 0, 0.15, 2.2, 0], [box(0.06, 0.06, 1.9), "#5a3a24", 0, 0.15, 3.3, 0], [box(0.1, 1.5, 1.7), "#f4e8cc", PLASTER, 0.24, 2.5, 0], [box(0.12, 0.3, 1.7), "#c8452f", 0, 0.25, 2.5, 0], [box(0.5, 0.24, 0.03), "#c8452f", 0, -0.12, 3.95, 0]];
});
/** Where the orcs live: hides over crossed poles, tall enough for the largest of them to walk in. */
export const hut = (kind: number) => once(`hut${kind % 3}`, () => {
  const [hide, patch] = [["#8a6844", "#6b4a30"], ["#7a5a40", "#94744c"], ["#6e5640", "#8a3a28"]][kind % 3];
  const poles = Array.from({ length: 7 }, (_, i) => { const a = i * 0.898 + 0.45; return [rod(0.04, 0.06, 3.5, 5), "#5a3a24", 0, Math.sin(a) * 0.52, 1.62, Math.cos(a) * 0.52, Math.cos(a) * -0.33, 0, Math.sin(a) * 0.33] as Pieces[number]; });
  return [[rod(0.14, 1.24, 2.75, 7), hide, PLASTER, 0, 1.37, 0], [rod(1.26, 1.32, 0.16, 7), "#4a3424", PLANK, 0, 0.08, 0], [rod(0.62, 0.83, 0.5, 7), patch, PLASTER, 0, 1.55, 0, 0, 0.02], ...poles,
    [box(0.72, 1.5, 0.1), "#120c0a", 0, 0, 0.74, 0.98, -0.36], [box(0.1, 1.7, 0.14), "#c8b088", 0, -0.4, 0.82, 1.0, -0.36, 0, -0.16], [box(0.1, 1.7, 0.14), "#c8b088", 0, 0.4, 0.82, 1.0, -0.36, 0, 0.16], [ball(0.15), "#e8dcc0", 0, 0, 1.72, 0.72], [box(0.05, 0.05, 0.06), "#120c0a", 0, -0.06, 1.74, 0.86], [box(0.05, 0.05, 0.06), "#120c0a", 0, 0.06, 1.74, 0.86]];
});
/** What makes a town look lived in. They stand on tiles nobody can walk on, or are flat enough to walk over. */
export const crates = () => once("crates", () => [[box(0.44, 0.44, 0.44), "#9a6c40", PLANK, -0.2, 0.22, 0.05, 0, 0.2], [box(0.36, 0.36, 0.36), "#8a5e36", PLANK, 0.25, 0.18, 0.12, 0, -0.3], [box(0.34, 0.34, 0.34), "#a87848", PLANK, -0.1, 0.6, 0.02, 0, 0.6], [rod(0.2, 0.18, 0.5, 9), "#7a4c2a", PLANK, 0.28, 0.25, -0.3]]);
export const lampPost = () => once("lamp", () => [[rod(0.05, 0.08, 1.7, 6), "#3c3844", 0, 0, 0.85, 0], [rod(0.16, 0.16, 0.08, 6), "#3c3844", 0, 0, 0.04, 0], [box(0.24, 0.3, 0.24), "#ffd890", 0, 0, 1.82, 0], [cone(0.24, 0.2, 4), "#3c3844", 0, 0, 2.08, 0, 0, 0.785]]);

/** Rock with something in it. `left` is how much of it still stands, from 0 to 3. */
export const vein = (stone: string, ore: string, seed: number, left: number) => once(`vein${stone}${ore}${seed}${left}`, () => {
  const roll = (i: number) => { const v = Math.sin(seed * 37.1 + i * 91.3) * 43758.5; return v - Math.floor(v); };
  const out: Pieces = [];
  const lumps = [1, 3, 5, 7][left];
  for (let i = 0; i < lumps; i += 1) { const a = i * 2.4 + roll(i); const r = i === 0 ? 0 : 0.3 + roll(i + 9) * 0.16; const size = (i === 0 ? 0.46 : 0.24 + roll(i + 3) * 0.14) * (left === 0 ? 0.4 : 1); out.push([ball(size, 0), stone, ROCK, Math.sin(a) * r, size * 0.62, Math.cos(a) * r * 0.8, roll(i) * 3, roll(i + 1) * 3, 0, 1, 1.15, 1]); }
  if (left > 0) for (let i = 0; i < left * 4 + 2; i += 1) { const a = roll(i + 20) * 6.3; const r = 0.12 + roll(i + 30) * 0.34; out.push([cone(0.07 + roll(i + 40) * 0.05, 0.26 + roll(i + 50) * 0.3, 5), ore, 0, Math.sin(a) * r, 0.3 + (0.42 - r) * 0.75, Math.cos(a) * r * 0.8 + 0.06, Math.cos(a) * 0.9 * (r / 0.4), 0, -Math.sin(a) * 0.9 * (r / 0.4)]); }
  for (let i = 0; i < (left === 0 ? 7 : 3); i += 1) out.push([ball(0.08 + roll(i + 60) * 0.06, 0), stone, ROCK, (roll(i + 70) - 0.5) * 1.1, 0.05, (roll(i + 80) - 0.5) * 0.9]);
  return out;
});
export const stump = (bark: string, wood: string) => once(`stump${bark}${wood}`, () => [[rod(0.22, 0.3, 0.34, 9), bark, PLANK, 0, 0.17, 0], [rod(0.2, 0.2, 0.03, 9), wood, 0, 0, 0.35, 0], [rod(0.1, 0.1, 0.035, 9), bark, 0, 0, 0.352, 0], [rod(0.07, 0.07, 0.037, 9), wood, 0, 0, 0.353, 0], ...[0, 1, 2, 3].map((i) => [cone(0.1, 0.36, 4), bark, 0, Math.sin(i * 1.6) * 0.28, 0.06, Math.cos(i * 1.6) * 0.24, Math.cos(i * 1.6) * 1.3, 0, -Math.sin(i * 1.6) * 1.3] as Pieces[number]), [box(0.09, 0.05, 0.05), wood, 0, 0.4, 0.03, 0.2, 0, 0.6], [box(0.07, 0.05, 0.05), wood, 0, -0.36, 0.03, 0.25, 0, 1.2]]);
/** From up there one sees far. */
export const lookout = (climbed: boolean) => once(`lookout${climbed}`, () => [
  ...[[-0.4, -0.35], [0.4, -0.35], [-0.4, 0.35], [0.4, 0.35]].map(([x, z]) => [rod(0.05, 0.08, 2.5, 5), "#6b4a2c", PLANK, x, 1.25, z, z * -0.12, 0, x * 0.12] as Pieces[number]),
  [box(1.05, 0.1, 0.95), "#9a6c40", PLANK, 0, 2.4, 0], ...[-0.48, 0.48].map((x) => [box(0.06, 0.3, 0.9), "#7a5432", PLANK, x, 2.6, 0] as Pieces[number]), [box(1, 0.06, 0.06), "#7a5432", PLANK, 0, 2.72, 0.44], ...[0, 1, 2, 3, 4, 5].map((i) => [box(0.34, 0.05, 0.05), "#8a5e36", 0, 0, 0.35 + i * 0.36, 0.42] as Pieces[number]),
  ...[-0.42, 0.42].map((x) => [rod(0.03, 0.03, 0.95, 4), "#6b4a2c", 0, x, 2.9, 0] as Pieces[number]), [cone(0.86, 0.6, 4), "#a8482f", TILE, 0, 3.6, 0, 0, 0.785], [rod(0.02, 0.02, 0.7, 4), "#5a3a24", 0, 0, 4.1, 0], [box(0.44, 0.24, 0.02), climbed ? "#ffd45a" : "#b8b0a4", 0, 0.24, 4.3, 0],
]);
export const pit = () => once("pit", () => [[rod(0.42, 0.5, 0.1, 9), "#5a4028", EARTH, 0, 0.05, 0], [rod(0.3, 0.36, 0.11, 9), "#2a1c12", 0, 0, 0.056, 0]]);

// ---------------------------------------------------------------- the large ones

/** All of these stand with the middle of their front on their own tile, and reach back from there. */
const spire = (x: number, z: number, wide: number, high: number, roof: string): Pieces => [
  [rod(wide * 0.92, wide, high, 9), "#a79d8e", BRICK, x, high / 2, z], [rod(wide * 1.16, wide * 0.94, 0.28, 9), "#c4baa8", BRICK, x, high + 0.1, z], ...[0, 1, 2, 3, 4, 5, 6].map((i) => [box(0.24, 0.26, 0.18), "#b4aa98", BRICK, x + Math.cos(i * 0.898) * wide, high + 0.36, z + Math.sin(i * 0.898) * wide, 0, -i * 0.898 + 1.57] as Pieces[number]),
  [cone(wide * 1.05, wide * 1.75, 9), roof, TILE, x, high + 0.3 + wide * 0.9, z], [ball(0.09), "#ffd45a", 0, x, high + 0.4 + wide * 1.8, z], [box(0.2, 0.46, 0.06), "#2a2430", 0, x, high * 0.62, z + wide * 0.97],
];
const banner = (x: number, y: number, z: number, color: string): Pieces => [[box(0.52, 1.25, 0.05), color, PLASTER, x, y, z], [box(0.6, 0.07, 0.09), "#e0b84a", 0, x, y + 0.64, z], [box(0.2, 0.2, 0.06), "#ffe08a", 0, x, y + 0.2, z + 0.01, 0, 0, 0.785]];
/** The seat of the council: a keep with four towers and a gate. */
export const keep = () => once("keep", () => [
  [box(8.2, 0.4, 4.2), "#8b8378", ROCK, 0, 0.2, -1.9], [box(6.6, 2.7, 3.2), "#a59c8d", BRICK, 0, 1.55, -1.9], [box(6.9, 0.22, 3.5), "#c0b6a4", BRICK, 0, 2.98, -1.9], ...Array.from({ length: 9 }, (_, i) => [box(0.42, 0.36, 0.3), "#b4aa98", BRICK, -3.1 + i * 0.775, 3.26, -0.3] as Pieces[number]),
  [box(3.2, 1.9, 2.1), "#b0a796", BRICK, 0, 3.9, -2.2], [box(3.5, 0.2, 2.4), "#cabfad", BRICK, 0, 4.92, -2.2], [cone(2.35, 1.7, 4), ROOFS.blue, TILE, 0, 5.8, -2.2, 0, 0.785, 0, 1, 1, 0.76], [ball(0.13), "#ffd45a", 0, 0, 6.76, -2.2],
  ...spire(-3.7, -0.5, 0.78, 3.9, ROOFS.blue), ...spire(3.7, -0.5, 0.78, 3.9, ROOFS.blue), ...spire(-3.7, -3.4, 0.7, 3.5, ROOFS.blue), ...spire(3.7, -3.4, 0.7, 3.5, ROOFS.blue),
  [box(2.1, 2.2, 0.5), "#b8ae9c", BRICK, 0, 1.3, -0.1], [rod(0.78, 0.78, 0.52, 14), "#b8ae9c", BRICK, 0, 2.3, -0.1, 1.57], [box(1.12, 1.5, 0.12), "#5a3a24", PLANK, 0, 1, 0.16], [rod(0.56, 0.56, 0.12, 14), "#5a3a24", PLANK, 0, 1.75, 0.16, 1.57], ...[0.6, 1.1, 1.6].map((y) => [box(1.14, 0.07, 0.04), "#3a3440", 0, 0, y, 0.24] as Pieces[number]),
  ...banner(-1.75, 2, -0.26, "#2f5c9c"), ...banner(1.75, 2, -0.26, "#2f5c9c"), ...[-2.6, 2.6].map((x) => [box(0.3, 0.6, 0.08), "#2a2430", 0, x, 1.9, -0.28] as Pieces[number]), ...[-1, 0, 1].map((x) => [box(0.32, 0.62, 0.08), "#2a2430", 0, x, 4, -1.13] as Pieces[number]),
  [box(2.3, 0.14, 0.7), "#b0a796", ROCK, 0, 0.07, 0.6], [box(1.8, 0.28, 0.4), "#c0b6a4", ROCK, 0, 0.14, 0.4],
]);
/** The temple: a long nave, a tall bell tower and a round window over the door. */
export const temple = () => once("temple", () => [
  [box(4.4, 0.35, 3.8), "#a59c8d", ROCK, 0, 0.17, -1.5], [box(3.1, 2.5, 3.3), "#e4dcc8", PLASTER, 0.25, 1.55, -1.5], [gable(3.7, 1.75, 3.7), "#4a5f8a", TILE, 0.25, 2.72, -1.5], [gable(3.1, 1.45, 3.36), "#e4dcc8", PLASTER, 0.25, 2.76, -1.5],
  ...[-1, 1].flatMap((s) => [0, 1, 2].map((i) => [box(0.24, 2, 0.3), "#b8ae9c", BRICK, 0.25 + s * 1.62, 1.3, -0.3 - i * 1.15] as Pieces[number])), ...[-1, 1].map((s) => [box(2.45, 0.12, 0.16), "#cabfad", 0, 0.25 + s * 0.88, 3.6, 0.24, 0, 0, s * -0.76] as Pieces[number]),
  [rod(0.56, 0.56, 0.1, 16), "#b8ae9c", BRICK, 0.25, 3.15, 0.36, 1.57], [rod(0.42, 0.42, 0.14, 16), "#6aa8e8", 0, 0.25, 3.15, 0.38, 1.57], [box(0.08, 0.84, 0.18), "#d8cdb6", 0, 0.25, 3.15, 0.38], [box(0.84, 0.08, 0.18), "#d8cdb6", 0, 0.25, 3.15, 0.38],
  [box(1.3, 1.6, 0.3), "#b8ae9c", BRICK, 0.25, 1.1, 0.2], [box(0.86, 1.25, 0.12), "#6b4226", PLANK, 0.25, 0.95, 0.32], [cone(0.66, 0.55, 3), "#b8ae9c", BRICK, 0.25, 2.1, 0.2, 0, 3.14, 0, 1.15, 1, 0.3], [box(1.6, 0.16, 0.6), "#c0b6a4", ROCK, 0.25, 0.08, 0.62],
  [box(1.35, 4.6, 1.35), "#d4cab4", BRICK, -1.85, 2.3, -0.7], [box(1.6, 0.2, 1.6), "#b8ae9c", BRICK, -1.85, 4.66, -0.7], ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([i, j]) => [box(0.22, 1, 0.22), "#c4baa8", BRICK, -1.85 + i * 0.55, 5.25, -0.7 + j * 0.55] as Pieces[number]), [cone(0.34, 0.5, 10), "#d8a83a", 0, -1.85, 5.2, -0.7], [box(1.55, 0.16, 1.55), "#b8ae9c", BRICK, -1.85, 5.8, -0.7],
  [cone(1.15, 2.2, 4), "#4a5f8a", TILE, -1.85, 6.95, -0.7, 0, 0.785], [ball(0.12), "#ffd45a", 0, -1.85, 8.1, -0.7], [box(0.3, 0.8, 0.06), "#3c4c70", 0, -1.85, 3.2, 0],
]);
/** The inn: two floors, a balcony, a sign and barrels at the door. */
export const inn = () => once("inn", () => [
  [box(4.5, 0.35, 2.5), "#8b8378", ROCK, 0, 0.17, -0.9], [box(4.2, 1.2, 2.2), "#a59c8d", BRICK, 0, 0.9, -0.9], [box(4.4, 1.15, 2.4), "#e6d3ac", PLASTER, 0, 2.05, -0.9], [box(4.5, 0.12, 2.5), "#5a3a24", 0, 0, 1.5, -0.9],
  [gable(2.95, 1.35, 4.9), ROOFS.red, TILE, 0, 2.6, -0.9, 0, 1.571], [gable(1.5, 0.95, 1.4), ROOFS.red, TILE, -1.1, 2.72, 0.1], [gable(1.2, 0.76, 1.42), "#e6d3ac", PLASTER, -1.1, 2.72, 0.13], [box(0.42, 1.3, 0.42), "#8b8378", BRICK, 1.5, 3.7, -1.3], [box(0.54, 0.12, 0.54), "#6d665e", 0, 1.5, 4.36, -1.3],
  ...[-2.1, -1, 0, 1, 2.1].map((x) => [box(0.12, 1.15, 0.1), "#5a3a24", 0, x, 2.05, 0.32] as Pieces[number]), ...[-1.55, -0.5, 0.5, 1.55].map((x) => [box(0.42, 0.5, 0.07), "#5a3a24", 0, x, 2.1, 0.33] as Pieces[number]), ...[-1.5, 1.5].map((x) => [box(0.6, 0.5, 0.07), "#5a3a24", 0, x, 0.95, 0.22] as Pieces[number]),
  [box(0.85, 1.05, 0.1), "#6b4226", PLANK, 0, 0.85, 0.24], [box(1.4, 0.08, 0.6), "#7a5432", PLANK, 0, 1.48, 0.55], ...[-0.65, 0, 0.65].map((x) => [box(0.07, 0.34, 0.07), "#5a3a24", 0, x, 1.68, 0.82] as Pieces[number]), [box(1.4, 0.06, 0.08), "#5a3a24", 0, 0, 1.86, 0.82],
  [box(0.7, 0.07, 0.07), "#3a3440", 0, 1.35, 1.66, 0.6, 0, 1.571], [box(0.56, 0.46, 0.06), "#94683e", PLANK, 1.35, 1.36, 0.82], [rod(0.13, 0.11, 0.2, 8), "#ffd45a", 0, 1.35, 1.36, 0.87], ...[[-2, 0.55], [-1.7, 0.75]].map(([x, z]) => [rod(0.2, 0.18, 0.5, 9), "#7a4c2a", PLANK, x, 0.25, z] as Pieces[number]),
]);
/** The smithy: a roof on posts, the forge with its fire, and an anvil. */
export const smithy = () => once("smithy", () => [
  [box(2.9, 0.25, 1.9), "#6d665e", ROCK, 0, 0.12, -0.5], [box(2.7, 1.5, 0.5), "#7a7268", BRICK, 0, 0.95, -1.15], [box(0.4, 1.5, 1.3), "#7a7268", BRICK, -1.2, 0.95, -0.6], ...[-1.25, 0, 1.25].map((x) => [rod(0.08, 0.1, 1.5, 6), "#5a3a24", PLANK, x, 0.9, 0.3] as Pieces[number]),
  [box(3.2, 0.14, 1.3), "#5c5468", TILE, 0, 2, 0, 0.32], [box(3.2, 0.14, 1.1), "#524a5e", TILE, 0, 2.02, -1, -0.32], [rod(0.3, 0.42, 1.6, 8), "#6d665e", BRICK, -0.75, 2.5, -1.05], [box(0.9, 0.7, 0.7), "#5a5248", BRICK, -0.6, 0.55, -0.65], [box(0.62, 0.16, 0.42), "#ff7a2c", 0, -0.6, 0.93, -0.6], [box(0.4, 0.12, 0.26), "#ffd45a", 0, -0.6, 0.99, -0.58],
  [box(0.3, 0.34, 0.3), "#5a3a24", PLANK, 0.55, 0.4, 0.05], [box(0.62, 0.16, 0.24), "#4a4656", 0, 0.55, 0.66, 0.05], [cone(0.12, 0.3, 5), "#4a4656", 0, 0.95, 0.67, 0.05, 0, 0, -1.57], ...[0.15, 0.5, 0.85].map((x) => [box(0.07, 0.7, 0.04), "#c8d0dc", 0, x, 1.15, -0.87, 0, 0, 0.1] as Pieces[number]),
]);
export const barn = () => once("barn", () => [
  [box(2.9, 0.25, 2.8), "#8b8378", ROCK, 0, 0.12, -1.1], [box(2.6, 1.7, 2.5), "#a03c2c", PLANK, 0, 1.05, -1.1], [gable(3.1, 1.5, 3), "#5c4a40", TILE, 0, 1.86, -1.1], [gable(2.6, 1.24, 2.54), "#a03c2c", PLANK, 0, 1.88, -1.1],
  [box(1.3, 1.35, 0.1), "#7a2c20", PLANK, 0, 0.9, 0.18], ...[-0.67, 0.67, 0].map((x) => [box(0.1, 1.4, 0.06), "#f0e4d0", 0, x, 0.92, 0.25] as Pieces[number]), [box(1.44, 0.1, 0.06), "#f0e4d0", 0, 0, 1.6, 0.25], ...[-1, 1].map((s) => [box(1.6, 0.08, 0.05), "#f0e4d0", 0, 0, 0.92, 0.25, 0, 0, s * 1.1] as Pieces[number]),
  [box(0.6, 0.55, 0.08), "#3a241c", 0, 0, 2.35, 0.19], [box(0.7, 0.4, 0.5), "#d8b84a", PLANK, 1.7, 0.2, -0.2], [box(0.6, 0.36, 0.45), "#e4c860", PLANK, 1.65, 0.58, -0.25, 0, 0.3],
]);
export const mill = () => once("mill", () => [
  [rod(0.72, 1.12, 3.1, 9), "#e6dcc4", PLASTER, 0, 1.55, -0.5], [rod(1.2, 1.24, 0.4, 9), "#8b8378", ROCK, 0, 0.2, -0.5], [cone(0.98, 1.1, 9), ROOFS.red, TILE, 0, 3.6, -0.5], [box(0.5, 0.9, 0.1), "#6b4226", PLANK, 0, 0.65, 0.6, -0.12], [box(0.32, 0.36, 0.08), "#3a2c30", 0, 0, 1.9, 0.38, -0.12],
  [rod(0.09, 0.09, 0.7, 6), "#5a3a24", 0, 0, 2.75, 0.4, 1.57], ...[0, 1, 2, 3].flatMap((i) => { const a = 0.5 + i * 1.571; const [c, s] = [Math.cos(a), Math.sin(a)]; return [[box(0.08, 2, 0.06), "#5a3a24", 0, -s * 1, 2.75 + c * 1, 0.74, 0, 0, a], [box(0.44, 1.5, 0.03), "#f4ecd8", PLASTER, -s * 1.15 + c * 0.26, 2.75 + c * 1.15 + s * 0.26, 0.72, 0, 0, a]] as Pieces; }),
]);
/** Whoever this was, the face and the name are gone. */
export const statue = () => once("statue", () => [
  [box(1.3, 0.24, 1.3), "#8b8378", BRICK, 0, 0.12, 0], [box(0.95, 0.75, 0.95), "#a59c8d", BRICK, 0, 0.6, 0], [box(1.1, 0.12, 1.1), "#c0b6a4", ROCK, 0, 1.02, 0], [box(0.5, 0.26, 0.05), "#6d665e", 0, 0, 0.62, 0.49],
  [rod(0.22, 0.42, 1.25, 8), "#cfc8ba", ROCK, 0, 1.7, 0], [rod(0.3, 0.26, 0.5, 8), "#cfc8ba", ROCK, 0, 2.4, 0], [ball(0.21), "#bdb6a8", ROCK, 0, 2.86, 0], [cone(0.24, 0.2, 6), "#d8d0c0", ROCK, 0, 3.04, 0], [rod(0.07, 0.08, 0.7, 6), "#cfc8ba", ROCK, -0.34, 2.3, 0.1, 0.3, 0, -0.35],
  [rod(0.035, 0.035, 1.9, 6), "#b4ac9c", ROCK, 0.42, 1.95, 0.16], [ball(0.1), "#b4ac9c", ROCK, 0.42, 2.92, 0.16], [rod(0.07, 0.08, 0.6, 6), "#cfc8ba", ROCK, 0.36, 2.35, 0.1, 0.5, 0, 0.25],
]);
/** Where the large ones shine at night. */
export const LIGHTS = {
  keep: join([...[-2.6, 2.6].map((x) => [box(0.2, 0.48, 0.05), "#ffc860", 0, x, 1.9, -0.23] as Pieces[number]), ...[-1, 0, 1].map((x) => [box(0.22, 0.5, 0.05), "#ffc860", 0, x, 4, -1.08] as Pieces[number])]),
  temple: join([[rod(0.38, 0.38, 0.05, 16), "#8ac8ff", 0, 0.25, 3.15, 0.47, 1.57], [box(0.2, 0.66, 0.05), "#ffc860", 0, -1.85, 3.2, 0.03]]),
  inn: join([...[-1.55, -0.5, 0.5, 1.55].map((x) => [box(0.3, 0.38, 0.05), "#ffc860", 0, x, 2.1, 0.36] as Pieces[number]), ...[-1.5, 1.5].map((x) => [box(0.48, 0.38, 0.05), "#ffc860", 0, x, 0.95, 0.25] as Pieces[number])]),
  smithy: join([[box(0.6, 0.05, 0.4), "#ff8a3c", 0, -0.6, 1.04, -0.6]]),
  lamp: join([[box(0.27, 0.32, 0.27), "#ffe0a0", 0, 0, 1.82, 0]]),
};
