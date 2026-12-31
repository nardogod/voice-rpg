import * as THREE from "three";
import { eachZone, type RealmId } from "../content/realms";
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
const tooth = (kind: number): Relic => ({ shape: join([[ball(0.55, 1), "#a83a3a", EARTH, 0, 0.08, 0, 0, 0, 0, 1.2, 0.45, 1], ...[[0, 1.5, 0.3], [0.4, 0.9, 0.2], [-0.36, 1.1, 0.22]].slice(0, 2 + (kind % 2)).map(([x, h, r], i) => [cone(r, h, 7), i ? "#e8d4b4" : "#f8ecd4", 0, x, h / 2 + 0.1, i * 0.12, 0, i, -x * 0.5] as Lumps[number])]), glow: join([[ball(0.12, 1), "#ff6a5a", 0, 0.2, 0.3, 0.42], [ball(0.08, 1), "#ff9a80", 0, -0.26, 0.24, 0.4]]) });
const gears = (kind: number): Relic => {
  const wheel = (r: number, x: number, y: number, z: number, color: string, turn: number): Lumps => [[rod(r, r, 0.16, 16), color, 0, x, y, z, 1.571], [rod(r * 0.3, r * 0.3, 0.2, 10), "#5a3a18", 0, x, y, z, 1.571], ...Array.from({ length: 10 }, (_, i) => { const a = turn + i * 0.628; return [box(0.13, 0.17, 0.15), color, 0, x + Math.cos(a) * r, y + Math.sin(a) * r, z, 0, 0, a] as Lumps[number]; })];
  return { shape: join([[box(1.1, 0.2, 0.6), "#4a3a2c", ROCK, 0, 0.1, 0], ...wheel(0.56, 0, 0.82, 0, "#c8963a", kind), ...wheel(0.32, 0.6, 1.35, 0.06, "#a87430", kind * 0.7), ...wheel(0.26, -0.55, 0.42, 0.12, "#8a9aa8", kind * 1.3)]), glow: join([[rod(0.12, 0.12, 0.05, 10), "#7ae0ff", 0, 0, 0.82, 0.12, 1.571]]) };
};
const buoy = (kind: number): Relic => ({ shape: join([[ball(0.5, 1), "#f0f8ff", 0, 0, 0.16, 0, 0, 0, 0, 1.3, 0.5, 1], [ball(0.36, 1), "#d8ecfa", 0, 0.44, 0.2, 0.1], [rod(0.05, 0.05, 1.2, 6), "#8a6a4a", PLANK, 0, 0.9, 0, 0, 0, 0.12], [new THREE.TorusGeometry(0.26, 0.05, 5, 12), "#5a7a94", 0, -0.08, 1.6, 0], [box(0.7, 0.07, 0.07), "#5a7a94", 0, -0.04, 1.2, 0, 0, 0, 0.12]]), glow: join([[ball(0.14, 1), kind % 2 ? "#8affe8" : "#ffe08a", 0, -0.08, 1.6, 0]]) });
const shroom = (kind: number): Relic => {
  const caps = [[0, 1.5, 0.62], [0.55, 0.8, 0.34], [-0.5, 0.95, 0.4]].slice(0, 2 + (kind % 2));
  const color = ["#7a3a9a", "#2a7a7a", "#a03a6a"][kind % 3];
  return { shape: join([...caps.flatMap(([x, h, r], i) => [[rod(r * 0.2, r * 0.3, h, 8), "#d8d0e0", 0, x, h / 2, i * 0.14], [new THREE.SphereGeometry(r, 12, 7, 0, 6.3, 0, 1.55), color, 0, x, h - 0.06, i * 0.14, 0, 0, 0, 1, 0.8, 1]] as Lumps)]), glow: join(caps.flatMap(([x, h, r], i) => [[rod(r * 0.86, r * 0.6, 0.05, 12), "#5affb0", 0, x, h - 0.08, i * 0.14], ...[0, 1, 2, 3].map((n) => [ball(r * 0.12, 1), "#c8ffe0", 0, x + Math.sin(n * 1.7 + i) * r * 0.6, h + r * 0.45, i * 0.14 + Math.cos(n * 1.7 + i) * r * 0.55] as Lumps[number])] as Lumps)) };
};
const files = (kind: number): Relic => ({ shape: join([[box(1.1, 0.12, 0.7), "#4a302c", PLANK, 0, 0.06, 0], ...Array.from({ length: 7 + (kind % 3) }, (_, i) => [box(0.72 - (i % 3) * 0.07, 0.11, 0.5), ["#e8dcc8", "#d0c0a8", "#c8b498"][i % 3], 0, Math.sin(i * 2.1 + kind) * 0.09, 0.18 + i * 0.12, 0, 0, Math.sin(i * 1.7 + kind) * 0.35] as Lumps[number]), [box(0.5, 0.02, 0.36), "#f4ecdc", 0, 0.62, 0.02, 0.32, 0, 0.5]]), glow: join([[cone(0.14, 0.4, 5), "#ffb03a", 0, 0.05, 1.28 + (kind % 3) * 0.12, 0], [cone(0.08, 0.26, 5), "#ff6a2a", 0, 0.24, 1.2 + (kind % 3) * 0.12, 0.06], [rod(0.07, 0.07, 0.03, 8), "#ff3a2a", 0, -0.2, 0.5, 0.26, 1.571]]) });
const star = (kind: number): Relic => ({ shape: join([[ball(0.6, 0), "#1c1630", ROCK, 0, 0.1, 0, 0.3, kind, 0, 1.4, 0.4, 1.2], ...[0, 1, 2].map((i) => [cone(0.13, 0.7 + (i % 2) * 0.4, 4), "#3a3060", 0, Math.sin(i * 2.1 + kind) * 0.6, 0.35, Math.cos(i * 2.1 + kind) * 0.45, Math.cos(i * 2.1) * 0.4, 0, -Math.sin(i * 2.1) * 0.4] as Lumps[number])]), glow: join([[ball(0.26, 0), kind % 2 ? "#ffe9a0" : "#c8b0ff", 0, 0, 0.75, 0, 0.4, 0.7], ...Array.from({ length: 4 }, (_, i) => [cone(0.07, 0.42, 4), kind % 2 ? "#fff4d0" : "#e0d0ff", 0, Math.sin(i * 1.571) * 0.36, 0.75 + Math.cos(i * 1.571) * 0.36, 0, 0, 0, -i * 1.571] as Lumps[number])]) });
/** What stands in a tomb: an obelisk, a coffin on its feet, a set of jars. */
const burial = (gold: string, stone: string, light: string) => (kind: number): Relic => {
  const what = kind % 3;
  if (what === 0) return { shape: join([[box(0.8, 0.22, 0.8), stone, ROCK, 0, 0.11, 0], [new THREE.CylinderGeometry(0.2, 0.34, 1.9, 4), stone, ROCK, 0, 1.15, 0, 0, 0.785], [new THREE.CylinderGeometry(0, 0.2, 0.3, 4), gold, 0, 0, 2.24, 0, 0, 0.785]]), glow: join([0, 1, 2, 3].map((i) => [box(0.14 - (i % 2) * 0.05, 0.07, 0.03), light, 0, 0, 0.62 + i * 0.32, 0.27 - i * 0.03] as Lumps[number])) };
  if (what === 1) return { shape: join([[box(1, 0.2, 0.6), stone, ROCK, 0, 0.1, 0], [box(0.72, 1.35, 0.36), gold, 0, 0, 0.87, -0.05, -0.08], [ball(0.27, 1), gold, 0, 0, 1.68, -0.02], [box(0.66, 0.42, 0.2), "#2c4a9a", 0, 0, 1.62, -0.12], ...[0, 1, 2, 3].map((i) => [box(0.74, 0.09, 0.38), "#2c4a9a", 0, 0, 0.4 + i * 0.28, -0.05, -0.08] as Lumps[number]), ...[-1, 1].map((s) => [box(0.4, 0.09, 0.08), "#e8d8a8", 0, s * 0.1, 1.2, 0.2, 0, 0, s * 0.7] as Lumps[number])]), glow: join([-1, 1].map((s) => [ball(0.045, 0), light, 0, s * 0.1, 1.7, 0.23] as Lumps[number])) };
  return { shape: join([-1, 0, 1].flatMap((i) => [[rod(0.17, 0.12, 0.5, 9), i ? "#c8864a" : "#d8b080", 0, i * 0.36, 0.28, Math.abs(i) * 0.12], [rod(0.13, 0.17, 0.12, 9), "#2c4a9a", 0, i * 0.36, 0.58, Math.abs(i) * 0.12], [ball(0.14, 0), gold, 0, i * 0.36, 0.72, Math.abs(i) * 0.12]] as Lumps)), glow: join([[box(0.1, 0.06, 0.03), light, 0, 0, 0.34, 0.16]]) };
};
const REALM_RELICS: Record<RealmId, (kind: number) => Relic> = { draft: outline, body: tooth, works: gears, upper: buoy, spore: shroom, court: files, hush: star, school: files };
const MAKERS: Partial<Record<ZoneId, (kind: number) => Relic>> = { ...eachZone(({ id }) => REALM_RELICS[id]), hive: comb, cistern: mirror, trench: anemone, greenhouse: mirror, roots: kept, thunder: conductor, amber: kept, homestead: table, ribs: rib, brink: outline, necropolis: burial("#e0b04a", "#d0b080", "#3ad8ff"), tomb: burial("#ffcf4a", "#c8a878", "#3ad8ff"), scarabs: burial("#e8b83a", "#b89868", "#3affc8"), undertomb: burial("#8a7ab8", "#4a4460", "#a86aff"), queens: burial("#e0b04a", "#5a5478", "#ff8ac4") };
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
const REALM_GROUND: Record<RealmId, [number, number, number]> = { draft: [1.12, 1.1, 1.16], body: [1.16, 0.62, 0.56], works: [1.24, 0.96, 0.56], upper: [0.74, 1.02, 1.3], spore: [0.62, 0.9, 1], court: [1.06, 0.72, 0.64], hush: [0.62, 0.54, 0.98], school: [0.84, 0.86, 1.14] };
export const GROUND_OF: Partial<Record<ZoneId, [number, number, number]>> = { ...eachZone(({ id }) => REALM_GROUND[id]), hive: [1.3, 0.98, 0.56], cistern: [0.72, 1.04, 1.08], veins: [1.12, 0.84, 0.78], quarry: [1.2, 1, 0.74], furnace: [1.14, 0.78, 0.68], greenhouse: [0.78, 1.04, 0.98], roots: [1.18, 0.94, 0.62], trench: [0.42, 0.68, 1.12], thunder: [0.84, 0.88, 1.06], amber: [1.16, 0.96, 0.66], ribs: [1.02, 0.95, 0.86], brink: [1.04, 0.98, 1.1], necropolis: [1.18, 1.1, 0.98], tomb: [1.16, 1, 0.74], scarabs: [1.2, 0.94, 0.62], undertomb: [0.74, 0.72, 1.02], queens: [0.9, 0.84, 1.1] };
