import * as THREE from "three";
import type { Piece } from "./body";
import { addon, ball, both, box, carve, cone, dim, plume, ring, rod, round, type Lump, type Lumps } from "./carving";
import { HERS, wing } from "./costumesHer";

/**
 * The costumes of Jacinto. As in the old games, each one is an outfit and two addons: the clothes come first, then the
 * thing on the head, then the one on the back or the shoulders, and whoever has both is complete. Hers are not his with
 * long hair: they are in costumesHer.ts, but for the two that were already apart.
 */
/** The tail of the deep, in pieces that follow one another: the skirt of fins, six rings of scales and the fluke. */
function tailOf(girl: boolean): Piece[] {
  const [scales, fin, edge] = girl ? [["#ff9ec8", "#f49ae0", "#d49af4", "#b0a4ff", "#8cc0ff", "#7ae0ee"], "#a8ecf4", "#ffc4e4"] : [["#5a3aa8", "#4a48b8", "#3a62c4", "#2f82c8", "#2aa0c4", "#36bcc0"], "#8a5ae0", "#5ad8d8"];
  const bends = [[0, -0.16, 0, 0.4, 0.4], [0.02, -0.38, 0.02, 0.37, 0.42], [0.07, -0.58, 0.05, 0.31, 0.38], [0.16, -0.76, 0.1, 0.24, 0.32], [0.3, -0.88, 0.16, 0.17, 0.25], [0.47, -0.93, 0.22, 0.12, 0.18]];
  const part = (sway: number, name: string, list: () => Lumps, glow = false): Piece => ({ ...carve("chest", `${name}${girl}`, list, glow), sway });
  return [
    part(0, "tailSkirt", () => [
      ...round(girl ? 9 : 5, (a, i): Lump => [ball(0.19, 1), i % 2 ? fin : edge, 0, Math.sin(a) * 0.43, -0.24, Math.cos(a) * 0.4, Math.cos(a) * -0.45, 0, Math.sin(a) * 0.45, 0.8, 1.35, 0.35]),
      ...Array.from({ length: 14 }, (_, i): Lump => [ball(0.05, 1), i % 2 ? "#ffffff" : "#ffe4f4", 0, Math.sin(i * 0.449) * 0.43, -0.02, Math.cos(i * 0.449) * 0.41]),
    ]),
    ...bends.map(([x, y, z, r, top], i) => part(i, `tail${i}`, () => [
      [rod(top, r, 0.27, 14), scales[i], 0, x, y, z, 0.05 * i, 0, 0.17 * i], [ball(top * 0.93, 1), scales[i], 0, x, y - 0.02, z, 0, 0, 0, 1, 0.8, 1.35],
      // Scales catch the light in rows.
      ...(i > 4 ? [] : Array.from({ length: 5 }, (_, k): Lump => { const a = (k - 2) * 0.55 + (i % 2) * 0.27; return [ball(0.062, 1), dim(scales[i], 1.35), 0, x + Math.sin(a) * top * 0.97, y + 0.02, z + Math.cos(a) * top * 0.97, 0, a, 0, 1, 0.9, 0.35]; })),
    ])),
    ...[[-0.2, -0.36, 0.4, 1], [0.16, -0.5, 0.37, 1.6], [-0.06, -0.62, 0.38, 2], [0.28, -0.72, 0.33, 3], [0.4, -0.84, 0.34, 4]].map(([x, y, z, sway], i) => part(sway, `tailLight${i}`, () => [[ball(0.034 + (i % 2) * 0.012, 0), i % 2 ? "#aafff4" : "#ffffff", 0, x, y, z]], true)),
    // Two round lobes, like a heart that fell on its side.
    part(5.5, "tailFluke", () => [[ball(0.14, 1), scales[5], 0, 0.58, -0.86, 0.25, 0, 0, 0, 1.5, 0.9, 1.3], ...both((side): Lumps => [[ball(0.27, 2), fin, 0, 0.78, -0.72 + side * 0.19, 0.3 + side * 0.06, 0, -0.5, 0.35 + side * 0.75, 1.5, 0.72, 0.28], [ball(0.17, 2), edge, 0, 0.8, -0.72 + side * 0.2, 0.34 + side * 0.06, 0, -0.5, 0.35 + side * 0.75, 1.5, 0.66, 0.34]])]),
  ];
}

export interface Costume { /** Hers, whole. */ hers?: { pieces: () => Piece[]; cloak?: string }; pieces: (girl: boolean) => Piece[]; cloak?: string; /** Her cloak, where it is of another colour. */ herCloak?: string; /** Bones that are folded away: whoever has a tail has no use for legs. */ folds?: string[]; /** How tall, beside anybody else: crowns and tails take room of their own. */ size?: number; /** Eyes of this colour, for the women whose face shows. */ eyes?: string }
/** Large eyes with a light in them, lashes and a little colour in the cheeks, over the stern face of the model. */
export const sweetFace = (color: string): Piece[] => [
  carve("head", `sweet${color}`, () => [...both((s): Lumps => [
    [ball(0.115, 2), "#fffdfa", 0, s * 0.2, 0.45, 0.465, 0, s * 0.32, 0, 1, 1.3, 0.42], [ball(0.095, 2), color, 0, s * 0.195, 0.44, 0.495, 0, s * 0.32, 0, 0.95, 1.3, 0.4], [ball(0.06, 2), "#1c1430", 0, s * 0.192, 0.45, 0.52, 0, s * 0.32, 0, 0.95, 1.35, 0.4],
    [ball(0.03, 1), "#ffffff", 0, s * 0.192 + 0.03, 0.5, 0.545], [ball(0.016, 1), "#ffffff", 0, s * 0.192 - 0.028, 0.4, 0.545],
    [box(0.2, 0.035, 0.04), "#2a1a30", 0, s * 0.205, 0.595, 0.5, 0, s * 0.32, s * -0.14], [cone(0.022, 0.09, 4), "#2a1a30", 0, s * 0.32, 0.6, 0.45, 0, 0, s * -0.95], [cone(0.02, 0.08, 4), "#2a1a30", 0, s * 0.335, 0.55, 0.44, 0, 0, s * -1.3],
    [ball(0.07, 1), "#ff9ab0", 0, s * 0.31, 0.29, 0.435, 0, s * 0.5, 0, 1.15, 0.6, 0.3],
  ]), [box(0.09, 0.028, 0.03), "#d84a6a", 0, 0, 0.235, 0.52]]),
];
export const COSTUMES: Record<string, Costume> = {
  // A burning crown over the helmet, and shoulders like the walls of a forge.
  skin_ember: { cloak: "#8a1410", eyes: "#e0702a", pieces: () => [
    ...addon(1, carve("head", "emberCrown", () => [[ring(0.6, 0.075), "#d8902c", 0, 0, 0.74, 0, 1.571], ...round(9, (a, i) => [cone(0.1, i % 2 ? 0.34 : 0.56, 4), "#2c1614", 0, Math.sin(a) * 0.6, 0.92 + (i % 2 ? 0 : 0.1), Math.cos(a) * 0.6, Math.cos(a) * 0.3, 0, -Math.sin(a) * 0.3])])),
    ...addon(1, carve("head", "emberFire", () => [...round(9, (a, i) => [cone(0.055, i % 2 ? 0.26 : 0.46, 4), i % 2 ? "#ffd24a" : "#ff7a1c", 0, Math.sin(a) * 0.68, 1.0 + (i % 2 ? 0 : 0.14), Math.cos(a) * 0.68, Math.cos(a) * 0.3, 0, -Math.sin(a) * 0.3]), [ball(0.09, 0), "#ff5a1c", 0, 0, 0.76, 0.66]], true)),
    ...addon(2, carve("chest", "emberShoulders", () => both((s) => [[ball(0.33, 1), "#3a1c1a", 0, s * 0.56, 0.46, 0, 0, 0, s * -0.3, 1.15, 0.78, 1.15], [ring(0.31, 0.05), "#d8902c", 0, s * 0.58, 0.36, 0, 1.571, s * 0.35], [cone(0.12, 0.5, 5), "#241010", 0, s * 0.74, 0.8, 0, 0, 0, s * -0.45], [cone(0.09, 0.34, 5), "#241010", 0, s * 0.5, 0.82, 0.12, 0.3, 0, s * -0.12]]))),
    ...addon(2, carve("chest", "emberHeart", () => [[ball(0.12, 0), "#ff8a2c", 0, 0, 0.28, 0.44], ...both((s) => [[box(0.05, 0.05, 0.34), "#ff9a3a", 0, s * 0.72, 0.5, 0.18, 0, s * 0.5]])], true)),
  ] },
  // The moon on the brow and the feathers of an owl.
  skin_moon: { cloak: "#24346e", eyes: "#6a8af0", pieces: () => [
    ...addon(1, carve("head", "moonHorns", () => [[ring(0.4, 0.08, 3.7, 16), "#f4f0d8", 0, 0, 1.42, 0.12, 0, 0, -3.37], ...both((s) => plume("#dce8ff", s * 0.5, 0.62, -0.12, 0.62, 0.35, s * 0.55))])),
    ...addon(1, carve("head", "moonStone", () => [[ball(0.11, 1), "#8ad0ff", 0, 0, 0.78, 0.6]], true)),
    ...addon(2, carve("chest", "moonPlates", () => [...both((s): Lumps => [0, 1, 2].map((i): Lump => [box(0.36 - i * 0.05, 0.08, 0.42 - i * 0.05), i % 2 ? "#c8d8f4" : "#eef4ff", 0, s * (0.52 + i * 0.09), 0.54 - i * 0.12, 0, 0, 0, s * (-0.35 - i * 0.22)])), [ring(0.17, 0.045, 4.2, 14), "#ffe9a8", 0, 0, 0.24, 0.47, 0, 0, 0.9]])),
  ] },
  // A white face that is not theirs, a ruff and a hat with too many feathers.
  skin_masque: { eyes: "#d04aa0", cloak: "#2a0e3a", pieces: () => [
    carve("head", "masqueFace", () => [[ball(0.5, 2), "#f6f0ea", 0, 0, 0.43, 0.12, 0, 0, 0, 0.86, 0.92, 0.92], ...both((s): Lumps => [[ball(0.13, 1), "#1a0a22", 0, s * 0.19, 0.48, 0.53, 0, 0, s * 0.35, 1.25, 0.7, 0.4], [box(0.05, 0.2, 0.03), "#e84a9a", 0, s * 0.24, 0.3, 0.55, -0.2]]), [cone(0.055, 0.2, 4), "#e8dcd4", 0, 0, 0.37, 0.6, 1.2], [box(0.2, 0.035, 0.03), "#b82a5a", 0, 0, 0.17, 0.52, -0.35]]),
    ...addon(1, carve("head", "masqueHat", () => [[rod(0.92, 0.96, 0.07, 20), "#3a1250", 0, 0, 0.84, -0.02, -0.12, 0, 0.1], [ring(0.93, 0.05), "#ffd86a", 0, 0, 0.84, -0.02, 1.45, 0.1], [rod(0.44, 0.52, 0.34, 14), "#4a1a62", 0, 0, 1.02, -0.04, -0.12, 0, 0.1], [rod(0.535, 0.535, 0.1, 14), "#e84a9a", 0, 0, 0.93, -0.03, -0.12, 0, 0.1], ...plume("#ff7ac0", 0.42, 0.98, 0.1, 0.95, 0.7, 0.5), ...plume("#ffd86a", 0.46, 0.96, -0.08, 0.75, 0.9, 0.8), ...plume("#8a4ae8", 0.36, 0.98, 0.22, 0.6, 0.5, 0.3)])),
    ...addon(2, carve("chest", "masqueRuff", () => [...round(16, (a, i) => [box(0.2, 0.1, 0.26), i % 2 ? "#ffffff" : "#e6dcf0", 0, Math.sin(a) * 0.4, 0.62 + (i % 2) * 0.05, Math.cos(a) * 0.36, 0, a, 0]), [ball(0.08, 1), "#ffd86a", 0, 0, 0.5, 0.46]])),
  ] },
  // The wood grew on them: branches for antlers, leaves for a mantle.
  skin_thorn: { cloak: "#24482a", eyes: "#4aa83a", pieces: () => [
    ...addon(1, carve("head", "thornAntlers", () => both((s) => [[rod(0.045, 0.08, 0.5, 6), "#6a4a2c", 0, s * 0.42, 0.98, -0.04, 0, 0, s * -0.6], [rod(0.03, 0.045, 0.46, 6), "#7a5836", 0, s * 0.62, 1.34, -0.04, 0, 0, s * -0.1], [rod(0.022, 0.035, 0.34, 5), "#7a5836", 0, s * 0.72, 1.12, 0.05, 0.5, 0, s * -1.2], [rod(0.02, 0.03, 0.28, 5), "#8a6640", 0, s * 0.5, 1.4, 0.06, 0.6, 0, s * 0.5], ...[[0.64, 1.56], [0.88, 1.2], [0.42, 1.5]].map(([x, y]): Lump => [ball(0.09, 0), "#8ad04a", 0, s * x, y, 0.04, 0.4, 0, 0, 1.3, 0.6, 1])]))),
    ...addon(2, carve("chest", "thornLeaves", () => [...both((s): Lumps => Array.from({ length: 7 }, (_, i): Lump => [cone(0.15, 0.42, 4), i % 3 === 0 ? "#a8d85a" : i % 2 ? "#4a9a40" : "#2f7a34", 0, s * (0.36 + (i % 4) * 0.11), 0.54 - (i % 4) * 0.08, -0.24 + Math.floor(i / 2) * 0.16, 0.2 - i * 0.05, 0, s * (-1.9 - (i % 3) * 0.2), 1, 1, 0.35])), [ball(0.1, 1), "#e84a5a", 0, 0.3, 0.34, 0.4], [ball(0.08, 1), "#ff7a8a", 0, 0.16, 0.28, 0.46]])),
    ...addon(2, carve("chest", "thornQuiver", () => [[rod(0.15, 0.12, 0.72, 8), "#5a3a22", 0, 0.16, 0.2, -0.5, 0, 0, -0.45], [ring(0.15, 0.03), "#c8a050", 0, 0.31, 0.5, -0.5, 1.571, 0.45], ...[0, 1, 2, 3].map((i): Lump => [box(0.03, 0.34, 0.1), i % 2 ? "#ffffff" : "#c8f07a", 0, 0.34 + (i % 2) * 0.09, 0.66 + Math.floor(i / 2) * 0.07, -0.54 + i * 0.035, 0, i, -0.45])])),
  ] },
  // Morning behind the head.
  skin_dawn: { cloak: "#f0c070", eyes: "#e08a2a", pieces: () => [
    ...addon(1, carve("head", "dawnSun", () => [[ring(0.78, 0.05), "#ffd86a", 0, 0, 0.62, -0.34], ...round(14, (a, i) => [cone(0.075, i % 2 ? 0.26 : 0.46, 4), i % 2 ? "#ffb04a" : "#ffe9a0", 0, Math.sin(a) * (i % 2 ? 0.93 : 1.02), 0.62 + Math.cos(a) * (i % 2 ? 0.93 : 1.02), -0.34, 0, 0, -a])], true)),
    carve("head", "dawnVeil", () => [[ring(0.57, 0.06), "#f0b84a", 0, 0, 0.72, 0, 1.45], [ball(0.1, 0), "#ff7a8a", 0, 0, 0.72, 0.6], [new THREE.SphereGeometry(0.6, 14, 8, 0, Math.PI * 2, 0, 1.6), "#fffaf0", 0, 0, 0.5, -0.05, -0.18, 0, 0, 1, 1.02, 1.05], [box(0.95, 0.85, 0.08), "#fff4e0", 0, 0, 0.1, -0.5, 0.18], ...both((s): Lumps => [[box(0.1, 0.75, 0.42), "#fff4e0", 0, s * 0.54, 0.18, -0.24, 0, s * 0.3, s * 0.06]])]),
    ...addon(2, carve("chest", "dawnStole", () => [...both((s): Lumps => [[box(0.17, 0.72, 0.05), "#e8704a", 0, s * 0.2, -0.04, 0.47, -0.06, 0, s * 0.05], [box(0.19, 0.08, 0.06), "#ffe08a", 0, s * 0.225, -0.36, 0.48], [ball(0.22, 1), "#fff4e0", 0, s * 0.5, 0.48, 0, 0, 0, 0, 1.15, 0.6, 1.2]]), [ring(0.12, 0.035), "#ffe08a", 0, 0, 0.14, 0.52]])),
  ] },
  // Three corners, one eye, and a bird that knows all the bad words.
  skin_corsair: { pieces: () => [
    ...addon(1, carve("head", "corsairHat", () => [[new THREE.SphereGeometry(0.56, 14, 7, 0, Math.PI * 2, 0, 1.57), "#16323e", 0, 0, 0.66, -0.02, 0, 0, 0, 1.05, 0.85, 1.05], [rod(1.02, 0.66, 0.34, 3), "#1d4252", 0, 0, 0.86, -0.04, 0, 3.14], [rod(1.06, 1.02, 0.07, 3), "#e0b04a", 0, 0, 1.05, -0.04, 0, 3.14], [ball(0.5, 1), "#16323e", 0, 0, 1.02, -0.04, 0, 0, 0, 1, 0.6, 1], ...plume("#f4f0e4", -0.5, 0.86, -0.1, 0.85, 0.8, -0.5)])),
    carve("head", "corsairPatch", () => [[ball(0.14, 1), "#14100e", 0, -0.19, 0.46, 0.49, 0, 0, 0, 1.1, 1, 0.4], [ring(0.545, 0.022), "#14100e", 0, 0, 0.5, 0, 1.45, 0.3], [ring(0.07, 0.02), "#ffd24a", 0, 0.56, 0.22, 0.04, 0, 1.2]]),
    ...addon(2, carve("chest", "corsairBird", () => [[ball(0.17, 1), "#d8342c", 0, 0.56, 0.74, 0, 0, 0, 0, 0.85, 1.25, 0.95], [ball(0.12, 1), "#e84a34", 0, 0.56, 0.98, 0.05], [cone(0.05, 0.14, 5), "#ffcf4a", 0, 0.56, 0.96, 0.18, 1.9], [box(0.05, 0.32, 0.18), "#2a7ad8", 0, 0.7, 0.72, -0.04, 0.4], [box(0.1, 0.36, 0.04), "#f0b83a", 0, 0.56, 0.52, -0.16, 0.5], ...both((s): Lumps => [[ball(0.025, 0), "#140c08", 0, 0.56 + s * 0.09, 1, 0.12]])])),
    carve("chest", "corsairBelt", () => [[box(0.13, 0.98, 0.07), "#c8923a", 0, 0.02, 0.14, 0.47, -0.05, 0, 0.75], [ball(0.09, 0), "#ffe08a", 0, 0.02, 0.14, 0.53], ...both((s): Lumps => [[box(0.34, 0.07, 0.36), "#e0b04a", 0, s * 0.5, 0.52, 0, 0, 0, s * -0.2], ...[0, 1, 2, 3].map((i): Lump => [box(0.05, 0.16, 0.04), "#f4d078", 0, s * (0.4 + i * 0.09), 0.44 - i * 0.02, 0.18])])]),
  ] },
  // They wear the wolf that came for them.
  skin_winter: { cloak: "#5a6672", eyes: "#4aa8e8", pieces: () => [
    ...addon(1, carve("head", "winterWolf", () => [[ball(0.56, 1), "#aab6c4", 0, 0, 0.72, -0.12, 0, 0, 0, 1.1, 0.72, 1.1], [box(0.44, 0.26, 0.62), "#c4ced8", 0, 0, 0.92, 0.42, 0.12], [box(0.36, 0.1, 0.5), "#e8eef4", 0, 0, 0.77, 0.42, 0.12], [ball(0.09, 0), "#1a1a22", 0, 0, 0.98, 0.74], ...both((s): Lumps => [[cone(0.16, 0.42, 4), "#8a98a8", 0, s * 0.34, 1.22, -0.06, -0.1, 0, s * -0.22], [cone(0.04, 0.2, 4), "#ffffff", 0, s * 0.16, 0.68, 0.62, 3.14], [ball(0.24, 0), "#9aa8b6", 0, s * 0.5, 0.42, -0.12, 0, 0, 0, 0.7, 1.4, 1]])])),
    ...addon(1, carve("head", "winterEyes", () => both((s): Lumps => [[ball(0.06, 0), "#8ae8ff", 0, s * 0.2, 1.02, 0.5]]), true)),
    ...addon(2, carve("chest", "winterFur", () => [...round(13, (a, i) => [ball(0.2 + (i % 3) * 0.03, 0), i % 2 ? "#dfe8f0" : "#b4c0cc", 0, Math.sin(a) * 0.52, 0.5 + (i % 2) * 0.05, Math.cos(a) * 0.34, i, i * 2]), [box(0.14, 0.7, 0.06), "#5a4230", 0, 0.04, 0.12, 0.45, 0, 0, -0.6], ...[0, 1, 2].map((i): Lump => [cone(0.04, 0.17, 4), "#f4ecd8", 0, -0.14 + i * 0.14, 0.3, 0.5, 3.14])])),
  ] },
  // A beak full of herbs, and little green things in bottles.
  skin_plague: { eyes: "#8ad83a", cloak: "#14160e", pieces: () => [
    carve("head", "plagueBeak", () => [[ball(0.52, 2), "#d8ccb0", 0, 0, 0.42, 0.08, 0, 0, 0, 0.92, 0.95, 0.95], [cone(0.24, 0.52, 7), "#e4d8bc", 0, 0, 0.32, 0.72, 1.62], [cone(0.13, 0.46, 7), "#c4b48e", 0, 0, 0.22, 1.02, 1.95], ...both((s): Lumps => [[ring(0.13, 0.035), "#7a6a3a", 0, s * 0.22, 0.52, 0.53, 0, s * 0.3]]), [ring(0.27, 0.025), "#7a6a3a", 0, 0, 0.35, 0.52, 0.1]]),
    carve("head", "plagueEyes", () => both((s): Lumps => [[ball(0.11, 1), "#a8ff3a", 0, s * 0.22, 0.52, 0.52, 0, 0, 0, 1, 1, 0.4]]), true),
    ...addon(1, carve("head", "plagueHat", () => [[rod(0.9, 0.9, 0.07, 20), "#1c1e14", 0, 0, 0.84, -0.02, 0.05], [rod(0.44, 0.5, 0.42, 14), "#24261a", 0, 0, 1.06, -0.04, 0.05], [rod(0.515, 0.515, 0.11, 14), "#6a8a2a", 0, 0, 0.93, -0.03, 0.05], [box(0.16, 0.16, 0.05), "#c8b04a", 0, 0, 0.94, 0.5]])),
    ...addon(2, carve("chest", "plagueBelt", () => [[box(0.12, 1, 0.06), "#4a3a22", 0, 0, 0.12, 0.47, 0, 0, 0.7], ...both((s): Lumps => [[ball(0.3, 1), "#20221a", 0, s * 0.5, 0.48, -0.02, 0, 0, 0, 1.1, 0.7, 1.2]]), ...[0, 1, 2].map((i): Lump => [rod(0.035, 0.035, 0.07, 6), "#c8a878", 0, -0.2 + i * 0.19, 0.12 + i * 0.16, 0.56])])),
    ...addon(2, carve("chest", "plagueVials", () => [0, 1, 2].map((i): Lump => [ball(0.085, 1), ["#a8ff3a", "#e85aff", "#5affc8"][i], 0, -0.2 + i * 0.19, 0.02 + i * 0.16, 0.56, 0, 0, 0, 1, 1.15, 0.9]), true)),
  ] },
  // The end of the scarf arrives after them.
  skin_dusk: { eyes: "#ff9a3a", cloak: "#2a1640", pieces: () => [
    ...addon(1, carve("chest", "duskScarf", () => [[ring(0.33, 0.13), "#ff7a3a", 0, 0, 0.64, 0.02, 1.571, 0, 0, 1.15, 1, 1], ...Array.from({ length: 7 }, (_, i): Lump => [box(0.24 - i * 0.012, 0.08, 0.26), i % 2 ? "#ff9a4a" : "#e85a2a", 0, 0.26 + i * 0.075, 0.6 + Math.sin(i * 0.9) * 0.09, -0.36 - i * 0.2, Math.cos(i * 0.9) * -0.35, -0.3]), ...Array.from({ length: 5 }, (_, i): Lump => [box(0.2, 0.07, 0.22), i % 2 ? "#ff9a4a" : "#d84a20", 0, 0.02 + i * 0.03, 0.44 - i * 0.09, -0.42 - i * 0.15, -0.5, 0.1])])),
    carve("head", "duskVeil", () => [[ball(0.5, 2), "#1c1026", 0, 0, 0.25, 0.1, 0, 0, 0, 0.98, 0.55, 0.98], [box(0.3, 0.05, 0.04), "#ff9a4a", 0, 0, 0.35, 0.58, -0.1]]),
    carve("head", "duskEyes", () => both((s): Lumps => [[box(0.14, 0.05, 0.04), "#ffb04a", 0, s * 0.18, 0.5, 0.52, 0, s * 0.3, s * 0.25]]), true),
    ...addon(2, carve("chest", "duskBlades", () => [...both((s): Lumps => [[box(0.09, 1.05, 0.045), "#b8bcd4", 0, s * 0.12, 0.42, -0.5, 0, 0, s * 0.75], [box(0.26, 0.06, 0.09), "#ffb04a", 0, s * 0.47, 0.8, -0.5, 0, 0, s * 0.75], [rod(0.04, 0.04, 0.26, 6), "#3a1e54", 0, s * 0.57, 0.9, -0.5, 0, 0, s * 0.75]]), ...both((s): Lumps => [[ball(0.24, 0), "#4a2468", 0, s * 0.52, 0.48, 0, 0, 0, s * -0.3, 1.1, 0.6, 1.15], [cone(0.06, 0.22, 4), "#ff9a4a", 0, s * 0.7, 0.52, 0, 0, 0, s * -1.1]])])),
  ] },
  // The candles burn for as long as there is something left to read. The face went out long ago.
  skin_wizard: { eyes: "#a85af0", cloak: "#1c1228", pieces: () => [
    carve("head", "lichSkull", () => [
      [ball(0.52, 2), "#e6dcc4", 0, 0, 0.56, 0.02, 0, 0, 0, 1.04, 0.92, 1.04], [box(0.62, 0.24, 0.42), "#dccfb2", 0, 0, 0.24, 0.3, 0.05], [box(0.5, 0.13, 0.36), "#cabb9a", 0, 0, 0.03, 0.32, 0.12],
      ...both((s): Lumps => [[ball(0.17, 1), "#0e0814", 0, s * 0.21, 0.5, 0.45, 0, 0, s * -0.2, 1.05, 0.95, 0.5], [box(0.27, 0.075, 0.1), "#f0e8d2", 0, s * 0.22, 0.68, 0.47, 0, 0, s * 0.28], [ball(0.1, 0), "#d2c4a4", 0, s * 0.37, 0.3, 0.38]]),
      [cone(0.07, 0.15, 3), "#0e0814", 0, 0, 0.33, 0.53, -0.1], ...Array.from({ length: 6 }, (_, i): Lump => [box(0.06, 0.1, 0.05), "#fbf6e6", 0, -0.2 + i * 0.08, 0.125, 0.5]),
      [box(0.03, 0.34, 0.03), "#3a2c30", 0, -0.2, 0.88, 0.38, -0.65, 0, 0.35], [box(0.03, 0.18, 0.03), "#3a2c30", 0, -0.08, 0.9, 0.39, -0.65, 0, -0.6],
    ]),
    carve("head", "lichHood", () => [[new THREE.SphereGeometry(0.66, 14, 9, 0, Math.PI, 0.35, 2.1), "#20142e", 0, 0, 0.5, -0.1, 0, Math.PI, 0, 1, 1.02, 0.95], [ring(0.63, 0.085, Math.PI, 14), "#4a2c6e", 0, 0, 0.5, -0.1, -0.12]]),
    // Black candles around the brow, of all heights, with the wax running down.
    ...addon(1, carve("head", "lichCandles", () => [[ring(0.5, 0.05), "#5a4a3a", 0, 0, 0.92, -0.02, 1.571], ...round(8, (a, i) => [rod(0.06, 0.075, [0.42, 0.24, 0.34, 0.2][i % 4], 7), i % 2 ? "#1c1622" : "#2c2434", 0, Math.sin(a) * 0.48, 0.94 + [0.42, 0.24, 0.34, 0.2][i % 4] / 2, Math.cos(a) * 0.48 - 0.02]), ...round(8, (a, i) => [box(0.045, 0.14, 0.045), "#4a3e58", 0, Math.sin(a + 0.1) * 0.545, 0.92 - (i % 3) * 0.03, Math.cos(a + 0.1) * 0.545 - 0.02])])),
    ...addon(1, carve("head", "lichFlames", () => [...round(8, (a, i) => [cone(0.065, 0.2, 5), i % 2 ? "#d8a0ff" : "#a04aff", 0, Math.sin(a) * 0.48, 1.05 + [0.42, 0.24, 0.34, 0.2][i % 4], Math.cos(a) * 0.48 - 0.02]), ...both((s): Lumps => [[ball(0.065, 1), "#c86aff", 0, s * 0.21, 0.5, 0.51]])], true)),
    // Ribs for shoulders, closed over the chest like hands.
    ...addon(2, carve("chest", "lichRibs", () => [...both((s): Lumps => [[ball(0.34, 1), "#20142e", 0, s * 0.5, 0.48, -0.04, 0, 0, s * -0.3, 1.2, 0.62, 1.2], ...[0, 1, 2].map((i): Lump => [ring(0.34 - i * 0.03, 0.045, 2.5, 10), "#dccfb2", 0, s * 0.5, 0.5 - i * 0.02, -0.24 + i * 0.2, 0, 0, 0.32]), ...[0, 1, 2].map((i): Lump => [box(0.3, 0.055, 0.06), "#cabb9a", 0, s * 0.22, 0.26 - i * 0.14, 0.47 - i * 0.01, 0, s * 0.35, s * 0.3])]), [box(0.07, 0.46, 0.07), "#dccfb2", 0, 0, 0.12, 0.5]])),
    carve("chest", "lichTatters", () => round(9, (a, i): Lump => [cone(0.15, 0.5 + (i % 3) * 0.14, 3), i % 2 ? "#20142e" : "#352048", 0, Math.sin(a) * 0.5, -0.5 - (i % 3) * 0.05, Math.cos(a) * 0.4 - 0.03, 3.14 + Math.cos(a) * -0.15, 0, Math.sin(a) * -0.15, 1, 1, 0.4])),
    // A book on a chain, and what it has already read.
    ...addon(2, carve("chest", "lichBook", () => [[box(0.4, 0.46, 0.15), "#3a1420", 0, 0.6, -0.34, 0.3, 0.1, 0.45, 0.12], [box(0.34, 0.42, 0.17), "#d8c8a0", 0, 0.63, -0.34, 0.31, 0.1, 0.45, 0.12], [ball(0.075, 0), "#dccfb2", 0, 0.63, -0.33, 0.42], ...[0, 1, 2, 3].map((i): Lump => [ring(0.045, 0.015), "#8a8494", 0, 0.46 + i * 0.03, 0.1 - i * 0.08, 0.42, 0, i % 2 ? 1.571 : 0])])),
    ...addon(2, carve("chest", "lichSouls", () => [[-0.86, 0.6, 0.1], [0.92, 0.75, -0.12]].flatMap(([x, y, z]): Lumps => [[ball(0.1, 1), "#c89aff", 0, x, y, z], [cone(0.08, 0.26, 6), "#8a4ae0", 0, x, y + 0.16, z - 0.03, -0.2]]), true)),
  ] },
  // What sings at the bottom, where the light is made by hand: a mermaid, or a merman.
  skin_abyss: { size: 0.8, cloak: "#1a3a5a", herCloak: "#e8c4f4", folds: ["upperlegl", "upperlegr"], eyes: "#2ac8d8", pieces: (girl) => [
    ...tailOf(girl),
    ...(girl ? [
      ...addon(2, carve("chest", "abyssPearls", () => [...both((side): Lumps => [[ball(0.17, 1), "#ffc4e4", 0, side * 0.16, 0.16, 0.42, 0, side * 0.3, 0, 1, 0.95, 0.5], ...[-1, 0, 1].map((k): Lump => [box(0.022, 0.24, 0.03), "#ff9ec8", 0, side * 0.16 + k * 0.075, 0.17, 0.5, -0.15, 0, k * -0.35]), [ball(0.16, 1), "#a8ecf4", 0, side * 0.47, 0.44, 0, 0, 0, side * -0.4, 1.25, 0.5, 1.2], [ball(0.12, 1), "#ffe4f4", 0, side * 0.49, 0.5, 0, 0, 0, side * -0.4, 1.2, 0.5, 1.1]]), ...Array.from({ length: 9 }, (_, i): Lump => { const a = (i - 4) * 0.3; return [ball(0.042 + (i === 4 ? 0.03 : 0), 1), "#ffffff", 0, Math.sin(a) * 0.36, 0.42 - Math.cos(a) * 0.1, Math.cos(a) * 0.36 + 0.06]; })])),
      ...addon(2, carve("chest", "abyssVeilHer", () => wing(["#a8ecf4", "#d8c8ff", "#ffc4e4"], 5, 0.95, 0.34))),
      ...addon(2, carve("head", "abyssFinsHer", () => both((side) => [0, 1, 2].map((i): Lump => [ball(0.17 - i * 0.03, 1), ["#a8ecf4", "#c8b8ff", "#ffc4e4"][i], 0, side * (0.7 - i * 0.03), 0.52 - i * 0.14, -0.06, 0, 0, side * (0.75 - i * 0.55), 1.5, 0.6, 0.3])))),
      // Hair in a slow current, from rose to lilac to the colour of shallow water.
      carve("head", "abyssHair", () => [
        [new THREE.SphereGeometry(0.6, 16, 9, 0, Math.PI * 2, 0, 1.7), "#ff9ed0", 0, 0, 0.52, -0.09, -0.42, 0, 0, 1.03, 1.04, 1.02],
        // A fringe that hides the frown.
        ...Array.from({ length: 7 }, (_, i): Lump => [ball(0.17, 1), i % 2 ? "#ffaad8" : "#ff9ed0", 0, (i - 3) * 0.145, 0.8 - Math.abs(i - 3) * 0.045, 0.45 - Math.abs(i - 3) * 0.05, 0.25, 0, (i - 3) * -0.22, 0.75, 1, 0.55]),
        ...Array.from({ length: 7 }, (_, i): Lumps => Array.from({ length: 7 }, (__, k): Lump => [ball(0.2 - k * 0.014, 1), ["#ff9ed0", "#f79edc", "#e29eec", "#c8a4fa", "#a8b4ff", "#8cccff", "#8ce8f0"][k], 0, (i - 3) * (0.17 + k * 0.012) + Math.sin(k * 1.2 + i * 0.7) * 0.07, 0.46 - k * 0.21, -0.46 - Math.sin(k * 0.75) * 0.13, 0, 0, 0, 0.95, 1.2, 0.72])).flat(),
        ...both((side): Lumps => Array.from({ length: 6 }, (_, k): Lump => [ball(0.135 - k * 0.012, 1), ["#ff9ed0", "#f79edc", "#e29eec", "#c8a4fa", "#a8b4ff", "#8ce8f0"][k], 0, side * (0.52 + Math.sin(k * 1.25) * 0.06), 0.46 - k * 0.185, 0.24 - k * 0.012, 0, 0, 0, 0.85, 1.2, 0.8])),
      ]),
      // Pearls, a star of the sea and one shell.
      ...addon(1, carve("head", "abyssTiara", () => [...Array.from({ length: 9 }, (_, i): Lump => { const a = (i - 4) * 0.27; return [ball(0.055 + (4 - Math.abs(i - 4)) * 0.011, 1), i % 2 ? "#ffe9a8" : "#ffffff", 0, Math.sin(a) * 0.6, 1.0 + (4 - Math.abs(i - 4)) * 0.03, Math.cos(a) * 0.5 - 0.08]; }), ...Array.from({ length: 5 }, (_, i): Lump => { const a = i * 1.257; return [cone(0.075, 0.22, 4), "#ffb45a", 0, 0.42 + Math.sin(a) * 0.1, 0.94 + Math.cos(a) * 0.1, 0.36, 0, 0.5, -a, 1, 1, 0.5]; }), [ball(0.07, 1), "#ffd08a", 0, 0.43, 0.94, 0.38], ...[-1, 0, 1].map((k): Lump => [cone(0.08, 0.26, 5), k ? "#ffe4f4" : "#ffc4e4", 0, -0.47 + k * 0.08, 0.92, 0.32, 0, -0.5, k * -0.5, 1, 1, 0.5])])),
      ...addon(1, carve("head", "abyssGem", () => [[ball(0.075, 1), "#8af8ff", 0, 0, 1.2, 0.42]], true)),
    ] : [
      ...addon(2, carve("chest", "abyssShells", () => both((side) => [...[0, 1, 2, 3].map((i): Lump => [cone(0.12, 0.46 - Math.abs(i - 1.5) * 0.08, 5), i % 2 ? "#d8c4f0" : "#f4e8ff", 0, side * (0.46 + i * 0.07), 0.5 - i * 0.05, -0.12 + i * 0.09, 0.3 - i * 0.2, 0, side * (-0.7 - i * 0.18), 1, 1, 0.55]), [ball(0.08, 1), "#ffffff", 0, side * 0.42, 0.42, 0.24]]))),
      ...addon(2, carve("head", "abyssFins", () => both((side) => [0, 1, 2].map((i): Lump => [cone(0.13, 0.5 - i * 0.09, 4), ["#36bcc0", "#5a7ae0", "#8a5ae0"][i], 0, side * (0.66 - i * 0.02), 0.6 - i * 0.17, -0.1 - i * 0.04, -0.3, 0, side * (-1.05 - i * 0.3), 1, 1, 0.24])))),
      // Coral that grew into a crown, and a beard of weed.
      ...addon(1, carve("head", "abyssCoral", () => [...Array.from({ length: 13 }, (_, i): Lump => { const a = i * 2.4, r = Math.sqrt(i / 13) * 0.5; return [ball(0.2, 1), i % 2 ? "#2a7484" : "#1f5f70", 0, Math.sin(a) * r, 1.02 - r * r * 0.75, Math.cos(a) * r - 0.06, 0.2, a, 0, 1.1, 0.75, 1.1]; }), [new THREE.SphereGeometry(0.6, 14, 8, 0, Math.PI * 2, 0, 1.45), "#1f5a6a", 0, 0, 0.5, -0.06, -0.3], [ring(0.56, 0.06), "#e8d8a8", 0, 0, 0.8, -0.02, 1.5], ...round(7, (a, i): Lump => [rod(0.03, 0.065, 0.42 + (i % 2) * 0.2, 6), i % 2 ? "#ff7a8a" : "#ff9a8a", 0, Math.sin(a) * 0.55, 1.03 + (i % 2) * 0.08, Math.cos(a) * 0.55 - 0.02, Math.cos(a) * 0.35, 0, Math.sin(a) * -0.35]), ...round(7, (a, i): Lump => [rod(0.022, 0.04, 0.26, 5), "#ffb8a8", 0, Math.sin(a + 0.12) * 0.66, 1.16 + (i % 2) * 0.12, Math.cos(a + 0.12) * 0.66 - 0.02, Math.cos(a) * 0.2, 0, Math.sin(a) * -1])])),
      carve("head", "abyssBeard", () => [...Array.from({ length: 5 }, (_, i): Lumps => [0, 1, 2].map((k): Lump => [ball(0.13 - k * 0.025, 1), ["#1f5a6a", "#2a7a80", "#36a898"][k], 0, (i - 2) * 0.13 + Math.sin(k + i) * 0.03, 0.12 - k * 0.19 - (i === 2 ? 0.08 : 0), 0.45 - Math.abs(i - 2) * 0.04, 0, 0, 0, 0.9, 1.35, 0.7])).flat(), ...both((side): Lumps => [[cone(0.075, 0.34, 5), "#2a7a80", 0, side * 0.17, 0.24, 0.55, 0, 0, side * 1.9]])]),
      ...addon(1, carve("head", "abyssPearl", () => [[ball(0.1, 1), "#8af4ff", 0, 0, 0.8, 0.57]], true)),
    ]),
  ] },
  // They came back from the other side of the glass with the hour wrong and the pack incomplete.
  skin_wonder: { cloak: "#1c2a4a", eyes: "#3a9a6a", pieces: (girl) => [
    ...addon(1, carve("head", "wonderEars", () => both((side) => [[ball(0.14, 1), "#f8f2ea", 0, side * 0.27, 1.32, -0.14, -0.15, 0, side * (side > 0 ? -0.5 : -0.12), 0.85, 2.7, 0.5], [ball(0.085, 1), "#f0a0b0", 0, side * 0.275, 1.32, -0.075, -0.15, 0, side * (side > 0 ? -0.5 : -0.12), 0.8, 2.9, 0.4]]))),
    ...addon(1, girl
      ? carve("head", "wonderSmall", () => [[rod(0.4, 0.4, 0.05, 16), "#8a1a2c", 0, -0.16, 0.98, 0.2, 0.28, 0, 0.3], [rod(0.27, 0.23, 0.34, 14), "#b8283a", 0, -0.21, 1.15, 0.23, 0.28, 0, 0.3], [rod(0.245, 0.245, 0.08, 14), "#1a1a24", 0, -0.18, 1.04, 0.21, 0.28, 0, 0.3], [box(0.2, 0.28, 0.02), "#fffaf0", 0, -0.02, 1.16, 0.38, 0.28, 0, -0.15], [ball(0.045, 0), "#c8203a", 0, -0.02, 1.16, 0.4], ...both((s): Lumps => [[cone(0.16, 0.34, 4), "#e0b04a", 0, 0.42 + s * 0.14, 0.92, 0.1, 0, 0, s * 1.571, 1, 1, 0.5]])])
      : carve("head", "wonderTall", () => [[rod(0.78, 0.78, 0.06, 20), "#8a1a2c", 0, 0, 0.84, 0, 0, 0, 0.08], [rod(0.56, 0.43, 0.56, 16), "#b8283a", 0, 0.03, 1.13, 0, 0, 0, 0.08], [rod(0.47, 0.45, 0.13, 16), "#1a1a24", 0, 0.0, 0.94, 0, 0, 0, 0.08], [box(0.24, 0.34, 0.02), "#fffaf0", 0, 0.28, 1.1, 0.42, 0, 0.4, -0.2], [ball(0.055, 0), "#c8203a", 0, 0.29, 1.1, 0.445], [cone(0.04, 0.4, 5), "#e0b04a", 0, -0.42, 1.14, 0.22, 0.3, 0, 0.35]])),
    carve("head", "wonderEye", () => [[ring(0.135, 0.03), "#e0b04a", 0, 0.2, 0.46, 0.53, 0, 0.3], ...[0, 1, 2, 3, 4].map((i): Lump => [ball(0.022, 0), "#e0b04a", 0, 0.33 + i * 0.035, 0.34 - i * 0.07, 0.44 - i * 0.02])]),
    // A hand of cards for a collar.
    ...addon(2, carve("chest", "wonderCards", () => Array.from({ length: 9 }, (_, i): Lumps => { const a = (i - 4) * 0.36; const [x, y, z] = [Math.sin(a) * 0.62, 0.66 + Math.cos(a) * 0.16, -0.2 - Math.cos(a) * 0.1]; return [[box(0.27, 0.46, 0.025), i % 2 ? "#fffaf0" : "#f0e6d4", 0, x, y, z, -0.18, 0, -a * 0.75], [ball(0.055, 0), i % 2 ? "#c8203a" : "#1a1a24", 0, x, y + 0.02, z + 0.03, 0, 0, -a * 0.75, 1, 1.3, 0.5]]; }).flat())),
    // The watch is larger than the time that is left.
    ...addon(2, carve("chest", "wonderWatch", () => [[rod(0.42, 0.42, 0.13, 20), "#c8923a", 0, -0.04, 0.06, -0.56, 1.571], [rod(0.35, 0.35, 0.15, 20), "#fffaf0", 0, -0.04, 0.06, -0.57, 1.571], [box(0.045, 0.27, 0.02), "#1a1a24", 0, -0.04, 0.16, -0.66], [box(0.18, 0.04, 0.02), "#c8203a", 0, 0.04, 0.06, -0.66], [ring(0.1, 0.03), "#e0b04a", 0, -0.04, 0.55, -0.56], [box(0.09, 0.96, 0.05), "#e0b04a", 0, 0, 0.12, 0.47, -0.05, 0, 0.72]])),
    // Black and ivory squares, a cup, and a key that fits nothing.
    carve("chest", `wonderHem${girl}`, () => [...round(14, (a, i): Lump => [box(0.23, 0.2, 0.04), i % 2 ? "#1a1a24" : "#f8f2ea", 0, Math.sin(a) * (girl ? 0.54 : 0.5), girl ? -0.4 : -0.36, Math.cos(a) * (girl ? 0.48 : 0.43), 0, a]), ...(girl ? [[rod(0.36, 0.62, 0.44, 16), "#8a1a2c", 0, 0, -0.4, 0, 0, 0, 0, 1, 1, 0.88] as Lump, ...round(14, (a, i): Lump => [box(0.28, 0.16, 0.05), i % 2 ? "#f8f2ea" : "#c8203a", 0, Math.sin(a) * 0.62, -0.58, Math.cos(a) * 0.55, 0, a])] : []), [rod(0.12, 0.08, 0.13, 10), "#fffaf0", 0, 0.5, -0.12, 0.3], [ring(0.05, 0.018), "#fffaf0", 0, 0.62, -0.12, 0.34], [ring(0.055, 0.02), "#e0b04a", 0, -0.46, -0.1, 0.36], [box(0.03, 0.2, 0.03), "#e0b04a", 0, -0.46, -0.24, 0.37]]),
    carve("chest", "wonderVial", () => [[ball(0.085, 1), "#8affc8", 0, 0.26, -0.13, 0.47, 0, 0, 0, 1, 1.25, 0.9]], true),
  ] },
  // All of the house on the back.
  skin_nameless: { eyes: "#8a6a3a", pieces: () => [
    ...addon(1, carve("head", "namelessHat", () => [[cone(1.02, 0.55, 18), "#c8a45a", 0, 0, 0.98, -0.02, 0.06], [rod(1.02, 0.94, 0.06, 18), "#a8843e", 0, 0, 0.7, 0, 0.06], ...[0.75, 0.5, 0.27].map((r, i): Lump => [ring(r, 0.022), "#8a6a2e", 0, 0, 0.86 + i * 0.13, -0.01 - i * 0.008, 1.51]), ...both((s): Lumps => [[box(0.045, 0.62, 0.03), "#7a2a22", 0, s * 0.55, 0.36, 0.12, 0, 0, s * -0.1]])])),
    ...addon(2, carve("chest", "namelessPack", () => [[box(0.74, 0.74, 0.4), "#6a4a2e", 0, 0, 0.16, -0.62], [box(0.78, 0.26, 0.44), "#8a6238", 0, 0, 0.46, -0.62], [box(0.12, 0.2, 0.05), "#d8b060", 0, 0, 0.32, -0.86], [rod(0.16, 0.16, 0.98, 10), "#7a8a5a", 0, 0, 0.74, -0.6, 0, 0, 1.571], ...both((s): Lumps => [[ring(0.165, 0.03), "#4a3420", 0, s * 0.28, 0.74, -0.6, 0, 1.571], [box(0.1, 0.56, 0.06), "#4a3420", 0, s * 0.27, 0.14, 0.47]]), [rod(0.17, 0.13, 0.22, 10), "#4a4e58", 0, 0.5, 0.06, -0.62], [ring(0.14, 0.025), "#6a6e78", 0, 0.5, 0.2, -0.62, 0, 1.571]])),
    ...addon(2, carve("chest", "namelessLamp", () => [[ball(0.1, 1), "#ffc85a", 0, -0.52, 0, -0.6]], true)),
    carve("chest", "namelessIron", () => [[rod(0.12, 0.12, 0.04, 8), "#4a4238", 0, -0.52, -0.13, -0.6], [cone(0.14, 0.12, 8), "#4a4238", 0, -0.52, 0.15, -0.6], [box(0.2, 0.2, 0.04), "#9a5a3a", 0, 0.12, -0.06, 0.46, 0, 0, 0.2], [box(0.16, 0.14, 0.04), "#5a7a6a", 0, -0.14, 0.06, 0.47, 0, 0, -0.15]]),
  ] },
  // Three masks: one speaks, one listens, and the third only waits.
  skin_shaman: { eyes: "#2ab0a0", cloak: "#5a3a24", pieces: () => [
    carve("head", "shamanPaint", () => [...both((s): Lumps => [[box(0.2, 0.045, 0.03), "#f4ead0", 0, s * 0.27, 0.32, 0.47, 0, s * 0.5, s * 0.25], [box(0.16, 0.045, 0.03), "#2ab0a0", 0, s * 0.27, 0.25, 0.47, 0, s * 0.5, s * 0.25], ...[0, 1, 2].map((i): Lump => [rod(0.05, 0.04, 0.56 - i * 0.08, 5), i % 2 ? "#4a3222" : "#3a2618", 0, s * (0.5 + i * 0.04), 0.22, 0.16 - i * 0.24, 0, 0, s * 0.1]), ...[0, 1, 2].map((i): Lump => [ball(0.06, 0), ["#e8842c", "#2ab0a0", "#f4ead0"][i], 0, s * (0.53 + i * 0.04), -0.06, 0.16 - i * 0.24])]), [box(0.07, 0.2, 0.03), "#e8842c", 0, 0, 0.68, 0.5, -0.25]]),
    carve("chest", "shamanBones", () => [...Array.from({ length: 9 }, (_, i): Lump => { const a = (i - 4) * 0.3; return [cone(0.045, 0.2, 5), i % 2 ? "#f4ead0" : "#d8c8a0", 0, Math.sin(a) * 0.42, 0.36 - Math.cos(a) * 0.12, Math.cos(a) * 0.4 + 0.06, 3.14]; }), [ball(0.09, 0), "#2ab0a0", 0, 0, 0.16, 0.5], ...round(12, (a, i): Lump => [cone(0.13, 0.42 + (i % 3) * 0.08, 4), i % 2 ? "#6a4428" : "#8a5c34", 0, Math.sin(a) * 0.46, -0.42, Math.cos(a) * 0.4, 3.14, 0, 0, 1, 1, 0.5]), [ring(0.46, 0.05), "#e8842c", 0, 0, -0.2, 0, 1.571, 0, 0, 1, 0.88, 1]]),
    ...addon(1, carve("head", "shamanMask", () => [
      [ball(0.56, 1), "#7a4a28", 0, 0, 0.5, 0.2, 0, 0, 0, 1.08, 1.3, 0.8], [box(0.74, 0.14, 0.16), "#5a3218", 0, 0, 0.76, 0.6, -0.1], [box(0.13, 0.42, 0.18), "#8a5a30", 0, 0, 0.52, 0.66], [box(0.5, 0.2, 0.1), "#1c100a", 0, 0, 0.16, 0.62], ...Array.from({ length: 5 }, (_, i): Lump => [cone(0.045, 0.14, 4), "#f4ead0", 0, -0.18 + i * 0.09, i % 2 ? 0.11 : 0.21, 0.69, i % 2 ? 0 : 3.14]),
      ...both((s): Lumps => [[ball(0.13, 1), "#1c100a", 0, s * 0.24, 0.58, 0.58, 0, 0, s * 0.3, 1.2, 0.75, 0.5], [box(0.05, 0.36, 0.05), "#2ab0a0", 0, s * 0.42, 0.4, 0.52, 0, s * 0.5, s * -0.15], [box(0.05, 0.28, 0.05), "#f4ead0", 0, s * 0.51, 0.42, 0.42, 0, s * 0.6, s * -0.15], [cone(0.1, 0.46, 5), "#d8c8a0", 0, s * 0.62, 0.98, 0.16, 0, 0, s * -0.7]]),
      ...plume("#e8842c", 0, 1.04, 0.05, 0.85, 0.35, 0), ...both((s): Lumps => [...plume("#2ab0a0", s * 0.2, 1.02, 0.02, 0.74, 0.35, s * 0.35), ...plume("#f0c050", s * 0.38, 0.94, -0.02, 0.6, 0.35, s * 0.65)]),
    ]), carve("head", "shamanMaskEyes", () => both((s): Lumps => [[ball(0.055, 0), "#7affe0", 0, s * 0.24, 0.58, 0.64]]), true)),
    ...addon(2, carve("chest", "shamanTotems", () => both((s): Lumps => [[rod(0.045, 0.045, 1.5, 6), "#5a3a20", 0, s * 0.42, 0.55, -0.46, 0, 0, s * -0.22], [ball(0.24, 1), s > 0 ? "#b8482c" : "#2a7a74", 0, s * 0.6, 1.3, -0.4, 0, 0, s * -0.22, 0.95, 1.2, 0.6], ...[-1, 1].map((e): Lump => [ball(0.05, 0), "#140c08", 0, s * 0.6 + e * 0.08, 1.35, -0.26]), [box(0.16, 0.05, 0.04), "#140c08", 0, s * 0.6, 1.18, -0.26], ...plume("#f4ead0", s * 0.62, 1.52, -0.44, 0.42, 0.2, s * 0.3), [ball(0.28, 1), "#6a4a30", 0, s * 0.52, 0.48, -0.02, 0, 0, 0, 1.15, 0.6, 1.2], ...[0, 1, 2].map((i): Lump => [cone(0.05, 0.26, 4), "#e8842c", 0, s * (0.46 + i * 0.09), 0.3, 0.26 - i * 0.1, 3.14])])),
      carve("chest", "shamanVoices", () => [[-0.95, 0.35, 0.2], [0.98, 0.5, 0.1], [0, 1.62, -0.6]].flatMap(([x, y, z]): Lumps => [[ball(0.085, 1), "#7affe0", 0, x, y, z], [cone(0.06, 0.2, 5), "#2ad8b8", 0, x, y + 0.13, z - 0.03, -0.2]]), true)),
  ] },
};
for (const [id, her] of Object.entries(HERS)) COSTUMES[id].hers = her;
{ const { hers, pieces } = COSTUMES.skin_wonder; const own = hers!.pieces; hers!.pieces = () => [...own(), ...pieces(true).filter((piece) => piece.addon)]; }
