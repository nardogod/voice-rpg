import * as THREE from "three";
import { BRICK, PLANK, ROCK, TILE, join } from "./materials";

/** Pieces of the old town that the grim look asks for: iron lamps, a basin in tiers, clutter around the walls. */
const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);
const rod = (a: number, b: number, h: number, n = 8) => new THREE.CylinderGeometry(a, b, h, n);
const cone = (r: number, h: number, n = 8) => new THREE.ConeGeometry(r, h, n);
const ball = (r: number, n = 1) => new THREE.IcosahedronGeometry(r, n);
type Pieces = Parameters<typeof join>[0][number][];
const made = new Map<string, THREE.BufferGeometry>();
const once = (key: string, build: () => Pieces) => { let shape = made.get(key); if (!shape) made.set(key, (shape = join(build()))); return shape; };

const IRON = "#5c5a66";
export const LAMP_HIGH = 1.72;
export const ironLamp = () => once("ironLamp", () => [
  [rod(0.13, 0.17, 0.14), IRON, 0, 0, 0.07, 0], [rod(0.07, 0.11, 0.2), IRON, 0, 0, 0.23, 0], [rod(0.035, 0.05, 1.2, 6), IRON, 0, 0, 0.85, 0], [rod(0.07, 0.07, 0.05), IRON, 0, 0, 0.62, 0], [rod(0.065, 0.04, 0.09), IRON, 0, 0, 1.44, 0], [box(0.36, 0.035, 0.035), IRON, 0, 0, 1.33, 0], [ball(0.035, 0), IRON, 0, -0.18, 1.33, 0], [ball(0.035, 0), IRON, 0, 0.18, 1.33, 0],
  [box(0.25, 0.04, 0.25), IRON, 0, 0, 1.51, 0], ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([i, j]) => [box(0.028, 0.36, 0.028), IRON, 0, i * 0.12, 1.7, j * 0.12] as Pieces[number]),
  [box(0.32, 0.045, 0.32), IRON, 0, 0, 1.9, 0], [cone(0.22, 0.17, 4), IRON, 0, 0, 2, 0, 0, 0.785], [ball(0.04, 0), IRON, 0, 0, 2.12, 0],
]);
export const LAMP_FIRE = join([[box(0.21, 0.32, 0.21), "#ff9c38", 0, 0, 1.69, 0], [box(0.1, 0.2, 0.215), "#ffe9a8", 0, 0, 1.68, 0]]);

export const basin = () => once("basin", () => [
  [rod(1.5, 1.55, 0.05, 28), "#8b8378", ROCK, 0, 0.03, 0], ...Array.from({ length: 20 }, (_, i) => { const a = (i / 20) * Math.PI * 2; return [box(0.44, 0.07, 0.34), ["#a59c8d", "#8f8779", "#b0a796"][i % 3], ROCK, Math.sin(a) * 1.36, 0.06, Math.cos(a) * 1.36, 0, a] as Pieces[number]; }),
  ...Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * Math.PI * 2; return [box(0.41, 0.4, 0.22), ["#a59c8d", "#958c7d", "#b0a796"][i % 3], ROCK, Math.sin(a) * 0.99, 0.2, Math.cos(a) * 0.99, 0, a] as Pieces[number]; }),
  ...Array.from({ length: 16 }, (_, i) => { const a = ((i + 0.5) / 16) * Math.PI * 2; return [box(0.44, 0.09, 0.32), ["#c0b6a4", "#b0a796"][i % 2], ROCK, Math.sin(a) * 1.0, 0.43, Math.cos(a) * 1.0, 0, a] as Pieces[number]; }),
  [rod(0.2, 0.34, 0.36), "#a59c8d", ROCK, 0, 0.45, 0], [rod(0.13, 0.18, 0.4), "#b0a796", ROCK, 0, 0.8, 0], [rod(0.56, 0.2, 0.17, 14), "#b0a796", ROCK, 0, 1.03, 0], [rod(0.6, 0.57, 0.07, 14), "#c8bfae", ROCK, 0, 1.13, 0], [rod(0.09, 0.13, 0.3), "#b0a796", ROCK, 0, 1.28, 0], [rod(0.24, 0.1, 0.09, 10), "#c8bfae", ROCK, 0, 1.46, 0], [ball(0.09), "#c8bfae", 0, 0, 1.55, 0],
]);
const barrel = (x: number, z: number, y = 0): Pieces => [[rod(0.19, 0.16, 0.24, 10), "#8a5a34", PLANK, x, y + 0.38, z, 3.14], [rod(0.19, 0.16, 0.26, 10), "#8a5a34", PLANK, x, y + 0.13, z, 3.14, 0, 0, 1, 1, 1], [rod(0.2, 0.2, 0.035, 10), IRON, 0, x, y + 0.36, z], [rod(0.19, 0.19, 0.035, 10), IRON, 0, x, y + 0.14, z], [rod(0.15, 0.15, 0.02, 10), "#6b4226", PLANK, x, y + 0.505, z]];
const crate = (x: number, z: number, s: number, turn: number, y = 0): Pieces => { const [c, n] = [Math.cos(turn), Math.sin(turn)]; return [[box(s, s, s), "#9a6c40", PLANK, x, y + s / 2, z, 0, turn], ...[-1, 1].flatMap((i) => [[box(s * 1.05, s * 0.13, s * 0.1), "#6b4226", 0, x + n * s * 0.5, y + s / 2 + (i * s) / 2.3, z + c * s * 0.5, 0, turn], [box(s * 0.13, s, s * 0.1), "#6b4226", 0, x + n * s * 0.5 + (c * i * s) / 2.3, y + s / 2, z + c * s * 0.5 - (n * i * s) / 2.3, 0, turn]] as Pieces), [box(s * 1.04, s * 0.1, s * 0.13), "#6b4226", 0, x, y + s, z + s * 0.4, 0, turn]]; };
export const heap = (kind: number) => once(`heap${kind % 2}`, () => (kind % 2 ? [...crate(-0.22, 0.08, 0.46, 0.15), ...crate(0.27, 0.16, 0.38, -0.35), ...crate(-0.12, 0.04, 0.36, 0.5, 0.46)] : [...crate(-0.18, 0.05, 0.44, -0.2), ...barrel(0.27, 0.12), ...barrel(0.08, -0.3)]));
/** What gathers around an inn: along the walls and by the door, where nobody walks anyway. */
export const innYard = () => once("innYard", () => [...barrel(-2.42, 0.05), ...barrel(-2.42, -0.4), ...crate(-1.95, 0.6, 0.36, 0.2), ...crate(-1.5, 0.72, 0.3, -0.3), ...barrel(2.4, -0.35), ...barrel(2.45, -0.85), ...barrel(2.4, -0.1, 0), ...barrel(1.95, 0.55),
  // Thick beams, a base of large stones and a ridge over the roof
  ...Array.from({ length: 11 }, (_, i) => [box(0.38, 0.24 + (i % 3) * 0.05, 0.14), ["#8b8378", "#a59c8d", "#7c7468"][i % 3], ROCK, -2.05 + i * 0.41, 0.4, 0.24] as Pieces[number]),
  ...[-2.12, 2.12].map((x) => [box(0.17, 2.3, 0.17), "#5a3a24", PLANK, x, 1.45, 0.3] as Pieces[number]), [box(4.56, 0.14, 0.16), "#5a3a24", PLANK, 0, 1.5, 0.36], [box(4.56, 0.12, 0.14), "#5a3a24", PLANK, 0, 2.6, 0.34],
  ...Array.from({ length: 13 }, (_, i) => [box(0.36, 0.1, 0.2), i % 2 ? "#a8482f" : "#8c3c28", TILE, -2.28 + i * 0.38, 3.95, -0.9] as Pieces[number]), ...[-1.55, -0.5, 0.5, 1.55].flatMap((x) => [[box(0.5, 0.05, 0.1), "#5a3a24", 0, x, 1.83, 0.37], [box(0.03, 0.42, 0.03), "#5a3a24", 0, x, 2.1, 0.4], [box(0.34, 0.03, 0.03), "#5a3a24", 0, x, 2.1, 0.4]] as Pieces),
  [box(0.5, 0.24, 0.5), "#8b8378", BRICK, 1.5, 4.42, -1.3], [box(0.36, 0.05, 0.36), "#26222c", 0, 1.5, 4.55, -1.3],
]);
export const houseTrim = () => once("houseTrim", () => [
  ...Array.from({ length: 6 }, (_, i) => [box(0.36, 0.1, 0.17), "#6d665e", TILE, 0, 2.5, -0.9 + i * 0.36, 0, 1.571] as Pieces[number]), ...[-1, 1].flatMap((s) => [[box(0.03, 0.34, 0.03), "#5a3a24", 0, s * 0.55, 0.95, 0.8], [box(0.3, 0.03, 0.03), "#5a3a24", 0, s * 0.55, 0.95, 0.8]] as Pieces),
]);
/** The one without a face, now with a hood, folds and a sword held point down. */
export const mourner = () => once("mourner", () => [
  [box(1.4, 0.2, 1.4), "#7c7468", BRICK, 0, 0.1, 0], [box(1.15, 0.16, 1.15), "#a59c8d", ROCK, 0, 0.27, 0], [box(0.92, 0.62, 0.92), "#958c7d", BRICK, 0, 0.66, 0], [box(1.08, 0.11, 1.08), "#c8bfae", ROCK, 0, 1.02, 0], [box(0.56, 0.3, 0.04), "#4c463e", 0, 0, 0.66, 0.47],
  [rod(0.25, 0.44, 1.3, 11), "#aca392", 0, 0, 1.72, 0], ...Array.from({ length: 9 }, (_, i) => { const a = -1.75 + i * 0.44; return [rod(0.035, 0.075, 1.24, 5), i % 2 ? "#d2c9b8" : "#7c7468", 0, Math.sin(a) * 0.35, 1.7, Math.cos(a) * 0.35, -Math.cos(a) * 0.15, 0, Math.sin(a) * 0.15] as Pieces[number]; }),
  [rod(0.31, 0.27, 0.44, 11), "#b8ae9c", 0, 0, 2.42, 0], [ball(0.31), "#c8bfae", 0, 0, 2.58, -0.02, 0, 0, 0, 1.12, 0.55, 0.8], [ball(0.25), "#c8bfae", 0, 0, 2.86, -0.03, 0, 0, 0, 1, 1.12, 1], [cone(0.2, 0.26, 7), "#d2c9b8", 0, 0, 3.12, -0.07, -0.3], [ball(0.13), "#4c463e", 0, 0, 2.82, 0.13, 0, 0, 0, 1, 1.25, 0.8],
  ...[-1, 1].flatMap((i) => [[rod(0.085, 0.1, 0.52, 7), "#c8bfae", 0, i * 0.33, 2.36, 0.08, -0.5, 0, i * 0.12], [rod(0.07, 0.085, 0.4, 7), "#d2c9b8", 0, i * 0.19, 2.13, 0.32, -0.9, 0, i * 0.85]] as Pieces),
  [box(0.09, 1.02, 0.04), "#d8d0c0", 0, 0, 1.6, 0.46], [box(0.36, 0.07, 0.07), "#d8d0c0", 0, 0, 2.06, 0.46], [rod(0.035, 0.035, 0.24, 6), "#b8ae9c", 0, 0, 2.2, 0.46], [ball(0.055, 0), "#d8d0c0", 0, 0, 2.34, 0.46],
]);
