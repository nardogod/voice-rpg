import * as THREE from "three";
import type { ZoneId } from "../types";
import { EARTH, PLANK, ROCK, join } from "./materials";

/** What stands about in the halls below and on the fifth isle, where other lands have tombs. */
const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);
const rod = (a: number, b: number, h: number, n = 8) => new THREE.CylinderGeometry(a, b, h, n);
const cone = (r: number, h: number, n = 6) => new THREE.ConeGeometry(r, h, n);
const ball = (r: number, n = 1) => new THREE.IcosahedronGeometry(r, n);
type Lumps = Parameters<typeof join>[0][number][];
export interface Relic { shape: THREE.BufferGeometry; glow?: THREE.BufferGeometry }

const comb = (kind: number): Relic => {
  const cells = [[0, 0.5], [0.5, 0.3], [-0.5, 0.36], [0.25, 0.95], [-0.25, 1.05], [0, 1.6], [0.5, 1.35]].slice(0, 5 + (kind % 3));
  return {
    shape: join([[ball(0.7, 1), "#a8661c", EARTH, 0, 0.12, 0, 0, 0, 0, 1.2, 0.4, 1], ...cells.map(([x, y], i) => [rod(0.32, 0.32, 0.55 + (i % 2) * 0.16, 6), i % 2 ? "#e8a83a" : "#c8862a", 0, x, y, -i * 0.02, 1.571, 0.524] as Lumps[number])]),
    glow: join(cells.filter((_, i) => i % 3 !== 2).map(([x, y], i) => [rod(0.2, 0.2, 0.06, 6), i % 2 ? "#ffb82a" : "#ffd86a", 0, x, y, 0.31 + (i % 2) * 0.05, 1.571, 0.524] as Lumps[number])),
  };
};
const mirror = (kind: number): Relic => ({
  shape: join([[box(0.9, 0.22, 0.5), "#5c7480", ROCK, 0, 0.11, 0], [new THREE.TorusGeometry(0.55, 0.1, 6, 16), "#c8a860", 0, 0, 0.95, 0, 0, 0, 0, 1, 1.2, 1], [cone(0.12, 0.3, 4), "#e0c880", 0, 0, 1.75, 0], ...(kind % 2 ? [[ball(0.24, 0), "#4a6470", ROCK, 0.5, 0.1, 0.2]] as Lumps : [])]),
  glow: join([[rod(0.5, 0.5, 0.05, 18), "#8ad0e0", 0, 0, 0.95, 0, 1.571, 0, 0, 1, 1, 1.2], [box(0.08, 0.7, 0.02), "#e8ffff", 0, -0.12, 1, 0.04, 0, 0, -0.5], [box(0.04, 0.5, 0.02), "#e8ffff", 0, 0.06, 0.92, 0.04, 0, 0, -0.5]]),
});
const reefs = ["#3a4a9a", "#6a3a8a", "#2a6a8a"];
const anemone = (kind: number): Relic => {
  const arms = Array.from({ length: 7 }, (_, i) => { const a = i * 0.9 + kind; return { x: Math.cos(a) * (0.16 + (i % 3) * 0.13), z: Math.sin(a) * (0.16 + (i % 3) * 0.1), h: 0.9 + ((i * 7 + kind) % 5) * 0.24, lean: Math.cos(a) * 0.32, tip: Math.sin(a) * 0.2 }; });
  return {
    shape: join([[ball(0.5, 1), "#1c2440", ROCK, 0, 0.1, 0, 0, 0, 0, 1.2, 0.5, 1], ...arms.map(({ x, z, h, lean, tip }) => [rod(0.05, 0.11, h, 6), reefs[kind % 3], 0, x + lean * h * 0.4, h / 2 + 0.1, z, tip, 0, -lean] as Lumps[number])]),
    glow: join(arms.map(({ x, z, h, lean }, i) => [ball(0.11, 1), i % 2 ? "#5affe0" : "#8ac0ff", 0, x + lean * h * 0.95, h + 0.12, z] as Lumps[number])),
  };
};
const conductor = (): Relic => ({
  shape: join([[rod(0.42, 0.55, 0.3, 7), "#5a5c70", ROCK, 0, 0.15, 0], [rod(0.05, 0.09, 2.5, 6), "#a86a3a", 0, 0, 1.5, 0, 0, 0, 0.07], ...[0.8, 1.2, 1.6].map((y, i) => [new THREE.TorusGeometry(0.22 - i * 0.04, 0.045, 5, 12), "#d89050", 0, -y * 0.07 + 0.1, y, 0, 1.571] as Lumps[number])]),
  glow: join([[ball(0.15, 0), "#fff08a", 0, -0.1, 2.8, 0], [box(0.05, 0.5, 0.05), "#e8f0ff", 0, 0.1, 2.5, 0.05, 0, 0, 0.6], [box(0.05, 0.4, 0.05), "#e8f0ff", 0, 0.08, 2.15, 0.05, 0, 0, -0.7]]),
});
const kept = (kind: number): Relic => ({
  shape: join([[ball(0.75, 1), "#7a4a1c", EARTH, 0, 0.06, 0, 0, 0, 0, 1.2, 0.3, 1], [rod(0.13, 0.2, 0.75, 7), "#3a2010", 0, 0, 0.75, 0.42, 0, 0, 0, 1, 1, 0.4], [ball(0.15, 1), "#3a2010", 0, kind % 2 ? 0.05 : -0.04, 1.28, 0.42, 0, 0, 0, 1, 1, 0.5], [box(0.07, 0.5, 0.05), "#3a2010", 0, 0.2, 1.05, 0.44, 0, 0, -0.7 - (kind % 3) * 0.3], [box(0.07, 0.5, 0.05), "#3a2010", 0, -0.2, 0.9, 0.44, 0, 0, 0.4]]),
  glow: join([[ball(0.62, 1), "#ff9a1c", 0, 0, 0.95, 0, 0.3, kind, 0, 0.95, 1.35, 0.72], [ball(0.3, 0), "#ffc04a", 0, 0.55, 0.35, 0.15], [ball(0.2, 0), "#ffd87a", 0, -0.55, 0.24, 0.2]]),
});
/** The table somebody had laid: four plates, one of them still full. */
const table = (kind: number): Relic => ({
  shape: join([[box(1.3, 0.09, 0.8), "#8a5e36", PLANK, 0, 0.62, 0], ...[-1, 1].flatMap((s) => [-1, 1].map((k) => [box(0.09, 0.6, 0.09), "#6a4426", PLANK, s * 0.56, 0.3, k * 0.32] as Lumps[number])), [box(0.7, 0.02, 0.82), "#e8e0d0", 0, 0, 0.68, 0], ...[[-0.42, -0.2], [0.42, -0.2], [-0.42, 0.2], [0.42, 0.2]].map(([x, z]) => [rod(0.14, 0.1, 0.04, 10), "#f4f0e4", 0, x, 0.7, z] as Lumps[number]), [ball(0.09, 1), "#a8502c", 0, 0.42, 0.75, 0.2], [rod(0.05, 0.07, 0.2, 7), "#6a8aa8", 0, 0.05, 0.78, -0.1],
    [box(0.4, 0.06, 0.4), "#7a5230", PLANK, kind % 2 ? -0.95 : 0.98, 0.36, 0.1, 0, 0.4], [box(0.4, 0.5, 0.06), "#7a5230", PLANK, kind % 2 ? -1.12 : 1.15, 0.62, 0.02, 0, 1.9]]),
});
/** A rib of whoever carried the isle: it bends to one side or to the other. */
const rib = (kind: number): Relic => {
  const s = kind % 2 ? 1 : -1;
  const steps = Array.from({ length: 9 }, (_, i) => { const a = -0.25 + (i / 8) * 1.75; return { x: s * (Math.cos(a) * 1.5 - 1.45), y: Math.sin(a) * 2.7 + 0.6, a }; });
  return { shape: join([[ball(0.5, 0), "#a89468", ROCK, 0, 0.12, 0, 0, 0, 0, 1.2, 0.6, 1], ...steps.map(({ x, y, a }, i) => [rod(0.2 - i * 0.017, 0.23 - i * 0.017, 0.72, 7), i % 2 ? "#e8dcbc" : "#d8caa4", 0, x, y, 0, 0, 0, s * (a * 0.86)] as Lumps[number])]) };
};
/** Something that was being remembered: only its lines are there. */
const outline = (kind: number): Relic => {
  const line = (x: number, y: number, w: number, h: number, turn = 0): Lumps[number] => [box(w, h, 0.05), "#f8f0ff", 0, x, y, 0, 0, 0, turn];
  const house = [line(-0.6, 0.55, 0.05, 1.1), line(0.6, 0.55, 0.05, 1.1), line(0, 1.1, 1.24, 0.05), line(-0.33, 1.42, 0.95, 0.05, 0.75), line(0.2, 1.55, 0.5, 0.05, -0.75), line(-0.14, 0.36, 0.05, 0.72), line(0.2, 0.36, 0.05, 0.72), line(0.03, 0.72, 0.38, 0.05)];
  const tree = [line(-0.08, 0.5, 0.05, 1), line(0.1, 0.45, 0.05, 0.9), ...Array.from({ length: 7 }, (_, i) => { const a = (i / 9) * 6.283; return line(Math.cos(a) * 0.55, 1.5 + Math.sin(a) * 0.55, 0.42, 0.05, a + 1.571); })];
  return { shape: join([[ball(0.3, 0), "#c8c0d4", ROCK, 0.3, 0.02, 0.2, 0, 0, 0, 1.3, 0.4, 1]]), glow: join([...(kind % 2 ? tree : house), [box(0.5, 0.04, 0.05), "#ff3a5a", 0, 0.35, 1.7, 0.03, 0, 0, 0.35]]) };
};
const MAKERS: Partial<Record<ZoneId, (kind: number) => Relic>> = { hive: comb, cistern: mirror, trench: anemone, thunder: conductor, amber: kept, homestead: table, ribs: rib, brink: outline };
const made = new Map<string, Relic>();
export function relicOf(zone: ZoneId, kind: number): Relic | null {
  const maker = MAKERS[zone];
  if (!maker) return null;
  const key = `${zone}${kind}`;
  let relic = made.get(key);
  if (!relic) made.set(key, (relic = maker(kind)));
  return relic;
}
/** How each of these grounds is dyed. */
export const GROUND_OF: Partial<Record<ZoneId, [number, number, number]>> = { hive: [1.3, 0.98, 0.56], cistern: [0.72, 1.04, 1.08], veins: [1.12, 0.84, 0.78], trench: [0.42, 0.68, 1.12], thunder: [0.84, 0.88, 1.06], amber: [1.16, 0.96, 0.66], ribs: [1.02, 0.95, 0.86], brink: [1.04, 0.98, 1.1] };
