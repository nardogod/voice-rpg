import * as THREE from "three";
import { FAR_THINGS, type Device } from "../content/mysteries";
import type { TileType } from "../types";
import { BRICK, EARTH, PLANK, ROCK, join } from "./materials";
import { props } from "./models";

/** What can be opened, lit, pulled or read. Each state is a shape of its own. */
const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);
const rod = (a: number, b: number, h: number, n = 8) => new THREE.CylinderGeometry(a, b, h, n);
const cone = (r: number, h: number, n = 6) => new THREE.ConeGeometry(r, h, n);
const ball = (r: number, n = 1) => new THREE.IcosahedronGeometry(r, n);
type Lumps = Parameters<typeof join>[0][number][];
export interface Thing { shape: THREE.BufferGeometry; /** Its paint is its own: a model, not something built here. */ model?: boolean; glow?: THREE.BufferGeometry; size?: number; turn?: number; flame?: { y: number; size: number; color?: string } }
const made = new Map<string, Thing>();
const once = (key: string, build: () => Thing): Thing => { let thing = made.get(key); if (!thing) made.set(key, (thing = build())); return thing; };
const model = (name: string, wide: number): Pick<Thing, "shape" | "model" | "size"> => { const shape = props.get(name)!; const b = shape.boundingBox!; return { shape, model: true, size: wide / (b.max.x - b.min.x) }; };
const STONE = "#8a847a", DARK = "#4c4850", WOOD = "#7a5432", IRON = "#4c4a54";

const arch = (inside: "stairs" | "open" | "bars"): Thing => once(`arch${inside}`, () => {
  const out: Lumps = [
    ...[-1, 1].flatMap((s) => [[box(0.26, 1.5, 0.42), STONE, BRICK, s * 0.46, 0.75, 0], [box(0.34, 0.2, 0.5), "#a09a8c", ROCK, s * 0.46, 0.1, 0], [box(0.32, 0.12, 0.48), "#a09a8c", ROCK, s * 0.46, 1.5, 0]] as Lumps),
    ...Array.from({ length: 7 }, (_, i) => { const a = (i / 6) * Math.PI; return [box(0.24, 0.26, 0.42), i === 3 ? "#b8b09c" : STONE, ROCK, Math.cos(a) * 0.46, 1.56 + Math.sin(a) * 0.42, 0, 0, 0, a - 1.571] as Lumps[number]; }),
    [box(0.7, 1.9, 0.06), "#0a0810", 0, 0, 0.95, -0.16],
  ];
  if (inside === "stairs") for (let i = 0; i < 4; i += 1) out.push([box(0.66, 0.08, 0.16), ["#8a847a", "#6c6660", "#4c4848", "#302c30"][i], ROCK, 0, 0.26 - i * 0.07, 0.2 - i * 0.1]);
  if (inside === "bars") { for (let i = 0; i < 5; i += 1) out.push([rod(0.028, 0.028, 1.75, 6), IRON, 0, -0.28 + i * 0.14, 0.88, 0.06]); for (const y of [0.45, 1.05, 1.5]) out.push([box(0.7, 0.06, 0.05), IRON, 0, 0, y, 0.06]); }
  return { shape: join(out) };
});
const gate = (open: boolean): Thing => once(`gate${open}`, () => ({ shape: join([
  ...[-1, 1].flatMap((s) => [[rod(0.14, 0.17, 2, 7), WOOD, PLANK, s * 0.52, 1, 0], [cone(0.16, 0.3), "#94683e", PLANK, s * 0.52, 2.1, 0]] as Lumps), [box(1.3, 0.16, 0.2), "#5a3a24", PLANK, 0, 1.85, 0],
  ...(open ? [-1, 1].map((s) => [box(0.08, 1.45, 0.5), "#8a5e36", PLANK, s * 0.44, 0.75, -0.3] as Lumps[number]) : [[box(0.92, 1.45, 0.1), "#8a5e36", PLANK, 0, 0.75, 0], [box(0.96, 0.1, 0.14), IRON, 0, 0, 0.45, 0.02], [box(0.96, 0.1, 0.14), IRON, 0, 0, 1.15, 0.02]] as Lumps),
]) }));
const steps = (down: boolean): Thing => once(`steps${down}`, () => ({ shape: join(down ? [
  ...[-1, 1].map((s) => [box(0.14, 0.2, 1.05), STONE, ROCK, s * 0.5, 0.1, 0] as Lumps[number]), [box(1.14, 0.2, 0.14), STONE, ROCK, 0, 0.1, -0.5], [box(0.88, 0.03, 0.96), "#08060c", 0, 0, 0.02, 0],
  ...[0, 1, 2, 3].map((i) => [box(0.86, 0.05, 0.2), ["#a09a8c", "#7c766c", "#565058", "#343038"][i], ROCK, 0, 0.11 - i * 0.022, 0.4 - i * 0.22] as Lumps[number]),
] : [...[0, 1, 2, 3, 4].map((i) => [box(0.94, 0.2 + i * 0.2, 0.22), i % 2 ? "#958f82" : "#a8a294", BRICK, 0, 0.1 + i * 0.1, 0.4 - i * 0.2] as Lumps[number]), ...[-1, 1].map((s) => [box(0.12, 0.7, 1.05), STONE, BRICK, s * 0.52, 0.35, 0] as Lumps[number])]) }));

/** The thing on this tile the way it stands now, or nothing if it has no shape here. */
/** What opens the doors of the Necropolis from far away. */
const GOLD = "#e8b84a";
const FAR: Record<Device["what"], (open: boolean) => Thing> = {
  mirror: (open) => once(`mirror${open}`, () => ({ shape: join([[box(0.9, 0.2, 0.7), STONE, BRICK, 0, 0.1, 0], [rod(0.07, 0.1, 0.9, 7), "#8a5a24", 0, 0, 0.6, 0], [rod(0.56, 0.56, 0.08, 18), GOLD, 0, 0, 1.35, 0, open ? 1.2 : 0.3, 0, 0], [new THREE.TorusGeometry(0.56, 0.06, 5, 18), "#a8742c", 0, 0, 1.35, 0, open ? -0.37 : -1.27]]), ...(open ? { glow: join([[rod(0.46, 0.46, 0.1, 18), "#fff2b0", 0, 0, 1.35, 0.02, 1.2], [rod(0.05, 0.16, 3.2, 6), "#ffe27a", 0, 0, 1.95, 1.5, 1.2]]) } : {}) })),
  sluice: (open) => once(`sluice${open}`, () => ({ shape: join([...[-1, 1].map((s) => [box(0.22, 1.9, 0.4), STONE, BRICK, s * 0.62, 0.95, 0] as Lumps[number]), [box(1.5, 0.24, 0.46), "#8a8478", BRICK, 0, 1.95, 0], [box(1.02, 1, 0.14), "#6a4a2c", PLANK, 0, open ? 1.5 : 0.52, 0], [new THREE.TorusGeometry(0.3, 0.05, 5, 12), IRON, 0, 0, 1.95, 0.32], [box(0.56, 0.05, 0.05), IRON, 0, 0, 1.95, 0.32, 0, 0, open ? 0.8 : 0]]), ...(open ? { glow: join([[box(1, 0.8, 0.05), "#5ad8ff", 0, 0, 0.42, 0]]) } : {}) })),
  feather: (open) => once(`nest${open}`, () => ({ shape: join([[new THREE.TorusGeometry(0.4, 0.14, 6, 12), "#7a5a34", PLANK, 0, 0.16, 0, 1.571], [rod(0.36, 0.3, 0.1, 10), "#5a4226", 0, 0, 0.08, 0], ...[0, 1].map((i) => [ball(0.13, 1), "#e8f0f4", 0, i * 0.24 - 0.12, 0.22, 0.02] as Lumps[number]), ...(open ? [] : [[box(0.14, 0.62, 0.03), "#ffffff", 0, 0.12, 0.56, -0.1, 0.2, 0.3, -0.35], [box(0.03, 0.74, 0.04), "#c8d0d8", 0, 0.12, 0.54, -0.09, 0.2, 0.3, -0.35]] as Lumps)]) })),
  scale: (open) => once(`scale${open}`, () => ({ shape: join([[rod(0.46, 0.6, 0.24, 10), STONE, ROCK, 0, 0.12, 0], [rod(0.08, 0.12, 1.8, 8), GOLD, 0, 0, 1.05, 0], [box(1.9, 0.11, 0.14), GOLD, 0, 0, 1.92, 0], ...[-1, 1].flatMap((s) => [[rod(0.36, 0.18, 0.12, 12), "#c8963a", 0, s * 0.88, 1.12, 0], ...[-1, 1].map((k) => [rod(0.014, 0.014, 0.8, 4), "#8a8a94", 0, s * 0.88 + k * 0.17, 1.5, 0, 0, 0, k * 0.4] as Lumps[number])] as Lumps), ...(open ? [[ball(0.17, 1), "#a81c34", 0, -0.88, 1.26, 0], [box(0.12, 0.5, 0.03), "#ffffff", 0, 0.88, 1.36, 0, 0, 0, 0.5]] as Lumps : [])]) })),
};
export function thingOf(tile: TileType, x: number, y: number, open: boolean): Thing | null {
  switch (tile) {
    case "torch": return once("torch", () => ({ shape: join([[rod(0.07, 0.1, 1.05, 7), "#5a3a24", PLANK, 0, 0.52, 0], [rod(0.15, 0.08, 0.2, 8), IRON, 0, 0, 1.1, 0], [rod(0.2, 0.24, 0.12, 7), STONE, ROCK, 0, 0.06, 0]]), flame: { y: 1.28, size: 0.42 } }));
    case "brazier": return once(`brazier${open}`, () => ({ shape: join([[rod(0.4, 0.2, 0.3, 9), IRON, 0, 0, 0.72, 0], [rod(0.44, 0.44, 0.06, 9), "#6c6a74", 0, 0, 0.88, 0], [rod(0.09, 0.14, 0.56, 7), IRON, 0, 0, 0.3, 0], [rod(0.3, 0.34, 0.08, 9), STONE, ROCK, 0, 0.04, 0], [rod(0.34, 0.34, 0.04, 9), open ? "#ff7a2c" : "#1c181c", 0, 0, 0.88, 0]]), ...(open ? { flame: { y: 1.1, size: 0.7 } } : {}) }));
    case "chest": case "hoard": { const full = tile === "chest" ? open : !open; return once(`chest${tile}${open}`, () => ({ ...model(full ? "chestgold" : "chest", 1.05) })); }
    case "gate": return gate(open);
    case "crawl_door": return arch("stairs");
    case "crawl_gate": case "stone_door": return arch(open ? "open" : "bars");
    case "stairs_up": return steps(false);
    case "stairs_down": return steps(true);
    case "lever": { const far = FAR_THINGS.find((entry) => entry.x === x && entry.y === y); if (far) return FAR[far.what](open); return once(`lever${open}`, () => ({ shape: join([[box(0.6, 0.36, 0.5), STONE, BRICK, 0, 0.18, 0], [box(0.3, 0.1, 0.3), IRON, 0, 0, 0.4, 0], [rod(0.04, 0.05, 0.7, 6), "#6c6a74", 0, open ? 0.24 : -0.24, 0.66, 0, 0, 0, open ? -0.7 : 0.7], [ball(0.1), open ? "#6ae08a" : "#e0a83a", 0, open ? 0.46 : -0.46, 0.92, 0]]) })); }
    case "altar": return once(`altar${open}`, () => ({ shape: join([[box(1, 0.16, 0.8), STONE, ROCK, 0, 0.08, 0], [box(0.74, 0.6, 0.54), "#958f82", BRICK, 0, 0.44, 0], [box(1.02, 0.14, 0.78), "#b0a898", ROCK, 0, 0.8, 0], [box(0.4, 0.02, 0.8), "#7a2430", 0, 0, 0.885, 0], [box(0.4, 0.4, 0.02), "#7a2430", 0, 0, 0.68, 0.4], ...[-0.38, 0.38].flatMap((k) => [[rod(0.05, 0.06, 0.24, 7), "#e8e0c8", 0, k, 0.99, -0.1]] as Lumps)]), ...(open ? { glow: join([-0.38, 0.38].map((k) => [ball(0.07, 0), "#ffd060", 0, k, 1.17, -0.1, 0, 0, 0, 1, 1.7, 1] as Lumps[number])), flame: { y: 1.1, size: 0.55, color: "#8ac8ff" } } : {}) }));
    case "bell": return once("bell", () => ({ shape: join([...[-1, 1].map((s) => [box(0.12, 1.7, 0.14), WOOD, PLANK, s * 0.5, 0.85, 0, 0, 0, s * 0.06] as Lumps[number]), [box(1.2, 0.14, 0.18), "#5a3a24", PLANK, 0, 1.7, 0], [rod(0.13, 0.32, 0.46, 12), "#a8843c", 0, 0, 1.3, 0], [rod(0.33, 0.36, 0.08, 12), "#c8a04a", 0, 0, 1.06, 0], [ball(0.08), "#5a4a2c", 0, 0, 1, 0]]) }));
    case "slab": return once(`slab${open}`, () => ({ shape: join([[box(0.86, 0.14, 0.62), "#a09a8c", ROCK, 0, 0.09, 0, 0.16], ...[0, 1, 2].map((i) => [box(0.56 - i * 0.08, 0.02, 0.05), open ? "#d8b04a" : "#4c4848", 0, -0.02, 0.17 + (1 - i) * 0.022, -0.14 + i * 0.14, 0.16] as Lumps[number])]) }));
    case "waystone": return once(`way${open}`, () => ({ shape: join([[rod(0.56, 0.62, 0.16, 8), STONE, ROCK, 0, 0.08, 0], [rod(0.22, 0.34, 1.7, 5), "#7c7a86", ROCK, 0, 0.95, 0], [cone(0.24, 0.42, 5), "#8c8a98", ROCK, 0, 1.98, 0], ...[0, 1, 2].map((i) => [ball(0.14, 0), STONE, ROCK, Math.sin(i * 2.1 + 0.4) * 0.5, 0.16, Math.cos(i * 2.1 + 0.4) * 0.42] as Lumps[number])]), glow: join([0, 1, 2].map((i) => [box(i === 1 ? 0.2 : 0.12, 0.06, 0.02), open ? "#7ae0ff" : "#3c4a5a", 0, 0, 0.7 + i * 0.32, 0.3 - i * 0.035, -0.09] as Lumps[number])) }));
    case "rift": return once(`rift${open}`, () => ({ shape: join([...[-1, 1].flatMap((s) => [[box(0.34, 2, 0.4), "#4c4460", ROCK, s * 0.66, 1, 0, 0, 0, s * 0.08], [cone(0.24, 0.6, 4), "#5c5474", ROCK, s * 0.6, 2.24, 0]] as Lumps), [box(1.7, 0.18, 0.8), "#3c3650", ROCK, 0, 0.09, 0]]), glow: open ? join([[ball(0.62, 2), "#a06aff", 0, 0, 1.2, 0, 0, 0, 0, 0.82, 1.4, 0.12], [ball(0.42, 2), "#e8d0ff", 0, 0, 1.2, 0.05, 0, 0, 0, 0.8, 1.4, 0.12]]) : undefined }));
    case "cave_wall": { const violet = (x + y) % 2 === 0; const c = violet ? "#8a6ae0" : "#5ab8d8"; return once(`crystal${violet}`, () => ({ shape: join([[ball(0.26, 0), DARK, ROCK, 0, 0.12, 0], [ball(0.18, 0), DARK, ROCK, 0.26, 0.08, 0.06]]), glow: join([[0, 0.5, 0, 0, 0.16, 0.9], [0.2, 0.32, 0.05, -0.45, 0.1, 0.56], [-0.2, 0.36, 0.03, 0.4, 0.11, 0.62], [0.05, 0.24, 0.18, 0.1, 0.08, 0.4]].flatMap(([a, b, d, lean, r, h], i) => [[cone(r, h * 0.45, 5), i % 2 ? c : "#e0f0ff", 0, a - Math.sin(lean) * h * 0.42, b + h * 0.42, d, 0, 0, lean], [rod(r, r * 0.8, h * 0.55, 5), c, 0, a, b, d, 0, 0, lean]] as Lumps)) })); }
    default: return null;
  }
}
/** Graves of the fallen, of the forgotten and of whoever is playing. */
export const grave = (kind: number): Thing => once(`grave${kind}`, () => ({ shape: join([[box(0.8, 0.14, 0.44), "#6c6660", ROCK, 0, 0.07, 0], [box(0.58, 0.72, 0.17), kind % 2 ? "#8a847a" : "#7c7a80", ROCK, 0, 0.46, 0, 0, 0, kind % 3 === 1 ? 0.07 : 0], [rod(0.29, 0.29, 0.17, 12), kind % 2 ? "#8a847a" : "#7c7a80", ROCK, 0, 0.82, 0, 1.571], [box(0.06, 0.36, 0.03), "#3c3840", 0, 0, 0.66, 0.095], [box(0.24, 0.06, 0.03), "#3c3840", 0, 0, 0.74, 0.095], [ball(0.2, 0), "#5a6a34", EARTH, -0.32, 0.03, 0.14, 0, 0, 0, 1.3, 0.4, 0.8], [ball(0.16, 0), "#5a6a34", EARTH, 0.3, 0.03, 0.12, 0, 0, 0, 1.3, 0.4, 0.8]]) }));
/** A straw man on a post: what the training yard is made of. */
export const dummy = (): Thing => once("dummy", () => ({ shape: join([[rod(0.42, 0.5, 0.1, 9), "#5a3a24", PLANK, 0, 0.05, 0], [rod(0.07, 0.08, 1.3, 7), WOOD, PLANK, 0, 0.65, 0], [rod(0.055, 0.055, 1.24, 6), WOOD, PLANK, 0, 1.16, 0, 0, 0, Math.PI / 2],
  [rod(0.27, 0.21, 0.72, 9), "#d8b45a", 0, 0, 1, 0], [ball(0.21, 1), "#e4c878", 0, 0, 1.56, 0], [rod(0.215, 0.24, 0.07, 9), "#8a2f2a", 0, 0, 1.38, 0], [rod(0.235, 0.235, 0.07, 9), "#8a2f2a", 0, 0, 0.72, 0],
  ...[-1, 1].map((s) => [rod(0.1, 0.13, 0.26, 7), "#e4c878", 0, s * 0.56, 1.16, 0, 0, 0, Math.PI / 2] as Lumps[number]),
  [rod(0.17, 0.17, 0.05, 12), "#f0e6d0", 0, 0, 1.06, 0.25, Math.PI / 2], [rod(0.11, 0.11, 0.06, 12), "#b8483c", 0, 0, 1.06, 0.26, Math.PI / 2], [rod(0.045, 0.045, 0.07, 10), "#f0e6d0", 0, 0, 1.06, 0.265, Math.PI / 2]]) }));
export const tomb = (): Thing => once("tomb", () => ({ shape: join([[box(0.92, 0.42, 1.0), "#7c7680", BRICK, 0, 0.21, 0], [box(1.02, 0.16, 1.1), "#9a94a0", ROCK, 0, 0.5, 0], [box(0.1, 0.05, 0.7), "#5c5664", 0, 0, 0.6, 0], [box(0.42, 0.05, 0.1), "#5c5664", 0, 0, 0.6, -0.14]]) }));
export const shelf = (): Thing => once("shelf", () => ({ shape: join([[box(0.98, 1.6, 0.36), "#5a3a24", PLANK, 0, 0.8, -0.05], ...[0, 1, 2].flatMap((r) => [[box(0.86, 0.4, 0.06), "#1c1210", 0, 0, 0.34 + r * 0.5, 0.12], ...Array.from({ length: 6 }, (_, i) => [box(0.1, 0.26 + ((i * 7 + r) % 4) * 0.03, 0.1), ["#8a2f2a", "#3c5a7a", "#b08a3c", "#4a6a3c", "#6a4a7a"][(i * 3 + r * 2) % 5], 0, -0.34 + i * 0.135, 0.3 + r * 0.5, 0.15] as Lumps[number])] as Lumps)]) }));
export const bench = (): Thing => once("bench", () => ({ ...model("bench", 1) }));
