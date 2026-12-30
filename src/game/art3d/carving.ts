import * as THREE from "three";
import { join } from "./materials";
import type { Piece } from "./body";

/** The tools the costumes are carved with. The head is a ball of half a tile around y 0.45, and everybody looks towards +z. */
export const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);
export const rod = (a: number, b: number, h: number, n = 8) => new THREE.CylinderGeometry(a, b, h, n);
export const cone = (r: number, h: number, n = 6) => new THREE.ConeGeometry(r, h, n);
export const ball = (r: number, n = 1) => new THREE.IcosahedronGeometry(r, n);
export const ring = (r: number, t: number, arc = Math.PI * 2, n = 18) => new THREE.TorusGeometry(r, t, 6, n, arc);
export type Lumps = Parameters<typeof join>[0][number][];
export type Lump = Lumps[number];
export const dim = (a: string, k: number) => `#${new THREE.Color(a).multiplyScalar(k).getHexString()}`;
const made = new Map<string, THREE.BufferGeometry>();
export const carve = (bone: Piece["bone"], key: string, list: () => Lumps, glow = false): Piece => {
  let shape = made.get(key);
  if (!shape) { shape = join(list()); shape.deleteAttribute("kind"); made.set(key, shape); }
  // The chest hangs from the neck in these bodies: what is carved around the shoulders is let down to them.
  return { bone, shape, ...(bone === "chest" ? { at: [0, -0.24, 0] as [number, number, number] } : {}), ...(glow ? { glow } : {}) };
};
export const both = (each: (s: number) => Lumps): Lumps => [-1, 1].flatMap(each);
export const round = (n: number, each: (a: number, i: number) => Lump): Lumps => Array.from({ length: n }, (_, i) => each((i / n) * Math.PI * 2, i));
/** A feather: a quill and a few vanes along it, bending backwards. */
export const plume = (color: string, x: number, y: number, z: number, long: number, lean: number, side: number): Lumps => Array.from({ length: 6 }, (_, i): Lump => {
  const t = i / 5;
  return [box(0.15 * (1 - t * 0.45), long / 4.6, 0.07), dim(color, 1.12 - t * 0.2), 0, x + side * t * t * long * 0.5, y + long * t * (1 - t * 0.28), z - lean * t * t * long, -lean * t * 1.5, 0, -side * t * 0.9];
});
/** What belongs to the first or to the second addon of a costume: without it, only the clothes are left. */
export const addon = (n: 1 | 2, ...pieces: Piece[]): Piece[] => pieces.map((piece) => ({ ...piece, addon: n }));
