import { WING_COLORS } from "../player/wings";
import { SHINE } from "../art/wonders";
import { lookById, lordById } from "../content/depths";
import { MONSTERS } from "../content/data";
import * as THREE from "three";
import type { Body } from "../art/figures/dress";
import type { BranchId, EquipmentState, ItemDef, ItemPalette } from "../types";
import { join } from "./materials";
import { joined, props } from "./models";
import type { Piece, Plan } from "./body";
import { tone } from "./sparks";
import { COSTUMES, sweetFace } from "./costumes";

/** Who looks like what: heroes by what they wear, everybody else by who they are. */
const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);
const rod = (a: number, b: number, h: number, n = 8) => new THREE.CylinderGeometry(a, b, h, n);
const cone = (r: number, h: number, n = 6) => new THREE.ConeGeometry(r, h, n);
const ball = (r: number, n = 1) => new THREE.IcosahedronGeometry(r, n);
const ringed = (r: number, t: number) => new THREE.TorusGeometry(r, t, 6, 14);
type Lumps = Parameters<typeof join>[0][number][];
const made = new Map<string, THREE.BufferGeometry>();
const once = (key: string, build: () => THREE.BufferGeometry): THREE.BufferGeometry => { let shape = made.get(key); if (!shape) made.set(key, (shape = build())); return shape; };
const lump = (key: string, build: () => Lumps) => once(key, () => bare(join(build())));
/** Without the number of the pattern, which bodies do not have. */
const bare = (shape: THREE.BufferGeometry) => { shape.deleteAttribute("kind"); return shape; };
const mix = (a: string, b: string, k: number) => `#${new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString()}`;
const dim = (a: string, k: number) => `#${new THREE.Color(a).multiplyScalar(k).getHexString()}`;

/** A still thing in other colours: the first for its metal, the second for its wood. */
function painted(name: string, metal: string, wood: string): THREE.BufferGeometry {
  return once(`${name}${metal}${wood}`, () => {
    const shape = props.get(name)!.clone();
    const color = shape.attributes.color.clone() as THREE.BufferAttribute;
    const [a, b] = [tone(metal), tone(wood)];
    let [bright, dark] = [0, 0];
    const read = (i: number) => { const [r, g, u] = [color.getX(i), color.getY(i), color.getZ(i)]; return { l: r * 0.3 + g * 0.59 + u * 0.11, warm: r > u * 1.7 && r - u > 0.02 }; };
    for (let i = 0; i < color.count; i += 1) { const { l, warm } = read(i); if (warm) dark = Math.max(dark, l); else bright = Math.max(bright, l); }
    const fresh = new Float32Array(color.count * 3);
    for (let i = 0; i < color.count; i += 1) { const { l, warm } = read(i); const [to, k] = warm ? [b, 0.6 + (0.5 * l) / (dark || 1)] : [a, 0.5 + (0.65 * l) / (bright || 1)]; fresh.set([to.r * k, to.g * k, to.b * k], i * 3); }
    shape.setAttribute("color", new THREE.BufferAttribute(fresh, 3));
    return shape;
  });
}
const held = (name: string, metal: string, wood: string, size: number, bone: Piece["bone"] = "handslot.r", more: Partial<Piece> = {}): Piece => ({ bone, shape: painted(name, metal, wood), size, ...more });

// ---------------------------------------------------------------- weapons

/** How each make of weapon lies in the hand. `size` against the length of the model. */
const GRIP: Record<string, { size: number; at: [number, number, number]; turn: [number, number, number] }> = {
  w_sword: { size: 0.27, at: [0, 0.05, 0], turn: [0, 0, 0] }, w_big: { size: 0.36, at: [0, 0.05, 0], turn: [0, 0, 0] }, w_axe: { size: 0.24, at: [0, 0.35, 0], turn: [0, 0, 0] }, w_hammer: { size: 0.32, at: [0, 0.05, 0], turn: [0, 0, 0] },
  w_club: { size: 0.32, at: [0, 0.05, 0], turn: [0, 0, 0] }, w_dagger: { size: 0.26, at: [0, 0.05, 0], turn: [0, 0, 0] }, w_spear: { size: 0.3, at: [0, -0.1, 0], turn: [-1.25, 0, 0] }, w_bow: { size: 0.34, at: [0, 0, 0], turn: [0, 0, 0] }, w_scythe: { size: 0.4, at: [0, 0, 0], turn: [-1.25, 0, 0] },
};
const arm = (name: string, metal: string, wood: string, grow = 1, bone: Piece["bone"] = "handslot.r"): Piece => { const { size, at, turn } = GRIP[name]; return { bone, shape: painted(name, metal, wood), size: size * grow, at, turn }; };
const staff = (wood: string, stone: string, long: boolean): Piece[] => {
  const h = long ? 2.1 : 0.95;
  const up = long ? 0.35 : 0.32;
  const turn: [number, number, number] = long ? [-1.25, 0, 0] : [0, 0, 0];
  return [
    { bone: "handslot.r", turn, shape: lump(`staff${wood}${long}`, () => [[rod(0.045, 0.06, h, 7), wood, 0, 0, up, 0], [rod(0.085, 0.05, 0.14, 7), dim(wood, 1.5), 0, 0, up + h / 2, 0], ...[0, 1, 2].map((i) => [cone(0.045, 0.3, 4), dim(wood, 1.3), 0, Math.sin(i * 2.1) * 0.11, up + h / 2 + 0.17, Math.cos(i * 2.1) * 0.11, Math.cos(i * 2.1) * -0.2, 0, Math.sin(i * 2.1) * 0.2] as Lumps[number])]) },
    { bone: "handslot.r", turn, glow: true, shape: lump(`stone${stone}${long}`, () => [[ball(long ? 0.13 : 0.1, 1), stone, 0, 0, up + h / 2 + 0.2, 0]]) },
  ];
};
function weaponOf(item: ItemDef): Piece[] {
  const { primary, secondary, accent, glow } = item.visual.palette;
  const heavy = item.visual.build === "heavy";
  switch (item.weaponFamily) {
    case "sword": return [arm(heavy ? "w_big" : "w_sword", primary, secondary, 1.05)];
    case "axe": return [arm("w_axe", primary, secondary, heavy ? 1.15 : 1)];
    case "club": return [arm(item.visual.shape === "club" ? "w_club" : "w_hammer", primary, secondary, item.visual.shape === "club" ? 1.1 : 1)];
    case "dagger": return [arm("w_dagger", primary, secondary, 1.1), arm("w_dagger", primary, secondary, 1.1, "handslot.l")];
    case "spear": return [arm("w_spear", primary, secondary)];
    case "bow": return [{ ...arm("w_bow", primary, secondary, item.short ? 0.7 : 1.12, "handslot.l") }];
    case "wand": return staff(secondary, glow ?? primary, false);
    case "rod": return staff(secondary, glow ?? mix(primary, accent, 0.3), true);
    default: return [arm("w_club", primary, secondary)];
  }
}
/** What the forge writes on a weapon: a rune for each step, all along it, in the colour of how far it has come. */
function runesOf(item: ItemDef, level: number): Piece[] {
  if (level <= 0) return [];
  const color = SHINE[Math.min(8, level)];
  const long = item.weaponFamily === "rod" || item.weaponFamily === "spear";
  const [from, step] = item.weaponFamily === "bow" ? [-0.55, 0.16] : item.weaponFamily === "dagger" || item.weaponFamily === "wand" ? [0.25, 0.09] : [0.38, 0.13];
  const turn: [number, number, number] = long ? [-1.25, 0, 0] : [0, 0, 0];
  const big = 0.05 + level * 0.006;
  const shape = lump(`runes${item.weaponFamily}${level}`, () => Array.from({ length: Math.min(8, level) }, (_, i) => [ball(big, 0), color, 0, 0, from + i * step, 0, 0, 0.6 * i, 0, 1.5, 0.8, 1.5] as Lumps[number]));
  const bone = item.weaponFamily === "bow" ? "handslot.l" : "handslot.r";
  return [{ bone, shape, turn, glow: true }, ...(item.weaponFamily === "dagger" ? [{ bone: "handslot.l" as const, shape, turn, glow: true }] : [])];
}
const TWO: Partial<Record<string, true>> = { w_big: true };
const shieldOf = (item: ItemDef): Piece => { const { primary, secondary } = item.visual.palette; const round = item.visual.shape !== "shield"; return { bone: "handslot.l", shape: painted(round ? "s_round" : "s_heater", primary, secondary), size: round ? 0.26 : 0.3, at: [0, 0, 0.12], turn: [0, 0, 0] }; };
/** The move each weapon makes. */
const swingOf = (item: ItemDef | null | undefined): string => {
  switch (item?.weaponFamily) {
    case "bow": return "2H_Ranged_Shoot";
    case "spear": case "dagger": return "1H_Melee_Attack_Stab";
    case "wand": case "rod": return "Spellcast_Shoot";
    case "axe": case "club": return "1H_Melee_Attack_Chop";
    default: return "1H_Melee_Attack_Slice_Diagonal";
  }
};
void TWO;

// ---------------------------------------------------------------- people

const HAIR: Record<BranchId, [boy: string, girl: string]> = { guardian: ["#4a3526", "#b0793c"], berserker: ["#8a3a1c", "#a8a8b0"], elemental: ["#26242e", "#5a3a74"], curse: ["#a8a8b0", "#26242e"], classic: ["#c8a468", "#a04a24"], naturalist: ["#8a8044", "#5a3c26"], assassin: ["#1c1a22", "#8a2a40"], hunter: ["#5a3c26", "#9a4c24"] };
const CAPES = ["#6b5a4a", "#6b5a4a", "#4f7a4a", "#3f6fa8", "#7a4a9a", "#a8364a", "#2f2648"];
const long = (hair: string): Piece => ({ bone: "head", shape: lump(`long${hair}`, () => [[ball(0.3, 1), hair, 0, 0, 0.36, -0.42, 0.2, 0, 0, 1.35, 1.3, 0.62], [ball(0.24, 1), dim(hair, 0.9), 0, 0, -0.02, -0.5, 0.1, 0, 0, 1.25, 1.5, 0.55], [cone(0.2, 0.5, 7), dim(hair, 0.8), 0, 0, -0.42, -0.5, 3.1, 0, 0, 1.1, 1, 0.6]]) });
const beard = (hair: string): Piece => ({ bone: "head", shape: lump(`beard${hair}`, () => [[ball(0.26, 1), hair, 0, 0, 0.1, 0.36, 0, 0, 0, 1.25, 0.9, 0.6], [cone(0.22, 0.5, 7), dim(hair, 0.92), 0, 0, -0.14, 0.42, 3.05, 0, 0, 1.1, 1, 0.55]]) });
const dull: ItemPalette = { primary: "#7a6a58", secondary: "#4e4034", accent: "#a89878" };

const helm = (metal: string, dark: string): Plan["borrow"] => ({ model: "knight", part: "Knight_Helmet", dye: { "3,0": mix(metal, "#9a9ca4", 0.35), "7,0": dark } });
const pointed = (h: ItemPalette): Plan["borrow"] => ({ model: "mage", part: "Mage_Hat", dye: { "1,1": h.primary, "2,1": h.secondary, "3,0": h.accent, "0,1": h.primary, "5,0": h.accent } });
/** A cap of leather with a seam, a band and flaps over the ears. */
const cap = ({ primary, secondary, accent }: ItemPalette): Piece => ({ bone: "head", shape: lump(`cap${primary}${secondary}${accent}`, () => [
  [new THREE.SphereGeometry(0.55, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), primary, 0, 0, 0.58, -0.02, 0, 0, 0, 1.08, 1.12, 1.1],
  [new THREE.CylinderGeometry(0.62, 0.63, 0.13, 14), secondary, 0, 0, 0.58, -0.02],
  [new THREE.TorusGeometry(0.57, 0.035, 5, 14, Math.PI), accent, 0, 0, 0.58, -0.02, 0, Math.PI / 2, 0, 1.08, 1, 1.1],
  [new THREE.BoxGeometry(0.1, 0.36, 0.34), primary, 0, 0.6, 0.38, -0.04, 0, 0, 0.08],
  [new THREE.BoxGeometry(0.1, 0.36, 0.34), primary, 0, -0.6, 0.38, -0.04, 0, 0, -0.08],
]) });
/** What sort of thing is on the head: the picture has to be the item, whoever wears it. */
type Headwear = "hat" | "helmet" | "hood" | "cap";
export const headwearOf = (item: ItemDef | null | undefined): Headwear | null => !item ? null : item.visual.shape === "hat" || item.make === "cloth" ? "hat" : item.make === "plate" || (!item.make && item.visual.finish === "metal") ? "helmet" : /hood/.test(item.id) ? "hood" : "cap";
/** The wings somebody made for their own back: each pair has more feathers than the last, and the great ones shine. */
function backWings(branch: BranchId, pair: number): Piece[] {
  const [feather, light] = WING_COLORS[branch];
  const [many, long] = [4 + pair, 0.62 + pair * 0.2];
  const sides = (each: (s: number, i: number) => Lumps[number]) => [-1, 1].flatMap((s) => Array.from({ length: many }, (_, i) => each(s, i)));
  return [
    { bone: "chest", shape: lump(`back${branch}${pair}`, () => sides((s, i) => [box(0.19, long * (1.05 - i * 0.07), 0.05), dim(feather, 1.15 - i * 0.06), 0, s * (0.3 + i * 0.16), 0.5 + long * 0.22 - i * 0.05, -0.42 - i * 0.025, 0.12, s * -0.25, s * (-0.55 - i * 0.13)] as Lumps[number])) },
    ...(pair >= 2 ? [{ bone: "chest" as const, glow: true, shape: lump(`backlight${branch}${pair}`, () => sides((s, i) => [box(0.05, long * (0.8 - i * 0.05), 0.02), light, 0, s * (0.31 + i * 0.16), 0.5 + long * 0.22 - i * 0.05, -0.47 - i * 0.025, 0.12, s * -0.25, s * (-0.55 - i * 0.13)] as Lumps[number])) }] : []),
  ];
}
const heroes = new Map<string, Plan>();
/** Anybody in clothes. The armour says which body, the items lend their colours. */
export function dressPlan(gear: EquipmentState, body: Body, worn: number, ghost?: string, costume?: string): Plan {
  const [cape, pair] = [worn % 10, Math.floor(worn / 10)];
  const branch = body.branch ?? "guardian";
  const key = `h${[gear.head, gear.armor, gear.legs, gear.boots, gear.weapon, gear.shield].map((item) => (item ? item.id + item.visual.palette.primary + item.visual.palette.secondary : "")).join()}|${branch}${body.hold ?? ""}${body.girl ? "g" : ""}${body.beard ? "b" : ""}s${body.shine ?? 0}${worn}${ghost ?? ""}${costume ?? ""}|${body.skin?.[2] ?? ""}|${body.hair?.[1] ?? ""}`;
  const known = heroes.get(key);
  if (known) return known;
  const make = gear.armor?.make ?? (gear.armor?.visual.shape === "robe" ? "cloth" : gear.armor?.visual.shape === "armor" && gear.armor.visual.finish ? "plate" : gear.armor ? "leather" : branch === "guardian" ? "leather" : ["elemental", "curse", "classic", "naturalist"].includes(branch) ? "cloth" : "leather");
  const model = branch === "berserker" && make !== "cloth" ? "barbarian" : make === "cloth" ? "mage" : make === "plate" ? "knight" : headwearOf(gear.head) === "hood" ? "hooded" : "rogue";
  const headwear = headwearOf(gear.head);
  const a = gear.armor?.visual.palette ?? dull;
  const h = gear.head?.visual.palette ?? a;
  const l = gear.legs?.visual.palette ?? (make === "cloth" ? { ...a, primary: a.secondary } : dull);
  const b = gear.boots?.visual.palette ?? dull;
  const hair = body.hair ? `#${(body.hair[1] ?? 0x4a3526).toString(16).padStart(6, "0")}` : HAIR[branch][body.girl ? 1 : 0];
  // "skin_moon" is complete; "skin_moon/0" is the outfit alone, "/1" and "/2" with one addon.
  const [skinId, part] = (costume ?? "").split("/");
  const special = COSTUMES[skinId];
  const hers = body.girl ? special?.hers : undefined;
  const has = (addon?: number) => !addon || !part || part === String(addon);
  const cloth = hers ? hers.cloak : (body.girl ? special?.herCloak : undefined) ?? special?.cloak;
  const cloak = (has(2) ? cloth : undefined) ?? (cape > 0 ? CAPES[Math.min(CAPES.length - 1, cape)] : null);
  const dye: Record<string, string> = { "1,0": hair, "7,1": b.primary, "3,2": l.primary };
  if (model === "knight") Object.assign(dye, { "3,0": mix(a.primary, "#9a9ca4", 0.4), "7,0": mix(a.primary, a.secondary, 0.5), "6,0": a.secondary, "4,0": dim(a.secondary, 0.8), "0,1": cloak ?? mix(a.accent, a.secondary, 0.35), "1,1": a.accent, "2,1": mix(a.primary, a.accent, 0.4), "7,1": b.primary });
  if (model === "barbarian") Object.assign(dye, { "6,0": a.secondary, "0,1": a.primary, "1,1": a.primary, "2,1": mix(a.accent, "#c8c0b0", 0.4), "7,0": gear.head ? h.primary : dim(a.secondary, 1.2), "3,0": mix(a.primary, "#b0b4bc", 0.4), "7,2": dim(a.primary, 0.75) });
  if (model === "mage") Object.assign(dye, { "0,1": a.primary, "1,1": h.primary, "2,1": cloak ?? a.secondary, "5,0": a.accent, "3,0": mix(a.accent, a.secondary, 0.5), "4,0": a.secondary, "7,1": b.primary });
  if (model === "rogue" || model === "hooded") Object.assign(dye, { "0,1": a.primary, "1,1": gear.head ? h.primary : cloak ?? a.secondary, "5,2": dim(a.primary, 0.85), "5,0": a.accent, "6,0": a.secondary, "3,0": mix(a.accent, "#8a8a92", 0.6) });
  if (body.skin) dye["0,0"] = `#${(body.skin[2] ?? 0xe0a880).toString(16).padStart(6, "0")}`;
  const pieces: Piece[] = [];
  const { hold } = body;
  // Who fights with the shield alone holds a great one in both hands, and nothing else.
  if (hold === "shield" && gear.shield) { const wide = shieldOf(gear.shield); pieces.push({ ...wide, size: (typeof wide.size === "number" ? wide.size : 0.3) * 1.95, at: [0, 0.02, 0.18] }); }
  else if (gear.weapon) {
    const { primary, secondary } = gear.weapon.visual.palette;
    const main = hold === "great" ? [arm("w_big", primary, secondary, 1.3)] : weaponOf(gear.weapon);
    pieces.push(...main, ...(hold === "dual" ? main.map((piece) => ({ ...piece, bone: "handslot.l" as const })) : []), ...runesOf(gear.weapon, body.shine ?? 0));
  }
  if (hold !== "shield" && gear.shield && gear.weapon?.weaponFamily !== "bow" && gear.weapon?.weaponFamily !== "dagger") pieces.push(shieldOf(gear.shield));
  if (body.girl && model !== "hooded" && !hers) pieces.push(long(hair));
  if (body.beard || (model === "mage" && !body.girl && (branch === "elemental" || branch === "naturalist"))) pieces.push(beard(hair));
  if (headwear === "cap") pieces.push(cap(h));
  if (pair > 0) pieces.push(...backWings(branch, pair));
  if (special) pieces.push(...(hers?.pieces() ?? special.pieces(Boolean(body.girl))).filter((piece) => has(piece.addon)), ...(body.girl && special.eyes ? sweetFace(special.eyes) : []));
  // Its own hat or helmet when the body has one, or else the one of a body that does.
  const borrow = headwear === "hat" && model !== "mage" ? pointed(h) : headwear === "helmet" && model !== "knight" ? helm(h.primary, h.secondary) : headwear === "hood" && model !== "hooded" ? { model: "hooded", part: "Rogue_Head_Hooded", dye: { "1,1": h.primary, "1,0": hair, ...(dye["0,0"] ? { "0,0": dye["0,0"] } : {}) } } : undefined;
  const shows = [headwear === "hat" && model === "mage" ? "Hat" : headwear === "helmet" && model === "knight" ? "Helmet" : "", cloak ? "Cape" : ""].filter(Boolean).join("|");
  const plan: Plan = { key, model, tall: body.girl ? 1.48 : 1.55, shows: shows ? new RegExp(shows) : undefined, dye, pieces, bash: hold === "shield", attack: hold === "shield" ? "Block" : hold === "great" ? "2H_Melee_Attack_Chop" : swingOf(gear.weapon), ghost, borrow, headless: borrow?.part === "Rogue_Head_Hooded", broad: model === "knight" ? 1.04 : body.girl ? 0.94 : 1 };
  if (special) plan.tall *= special.size ?? 0.93;
  if (special?.folds) plan.gait = "swim";
  if (special?.folds) plan.bones = Object.fromEntries(special.folds.map((bone) => [bone, 0.01]));
  heroes.set(key, plan);
  return plan;
}

// ---------------------------------------------------------------- monsters

const horns = (color: string, wide = 1): Piece => ({ bone: "head", shape: lump(`horns${color}${wide}`, () => [-1, 1].flatMap((s) => [[rod(0.075, 0.12, 0.42, 7), color, 0, s * 0.62 * wide, 0.78, 0, 0, 0, s * -1.15], [cone(0.08, 0.5, 7), dim(color, 1.25), 0, s * 0.92 * wide, 1.06, 0.03, 0, 0, s * -0.32]] as Lumps)) });
const tusks: () => Piece = () => ({ bone: "head", shape: lump("tusks", () => [-1, 1].flatMap((s) => [[cone(0.05, 0.22, 5), "#e8dcc0", 0, s * 0.15, 0.26, 0.5, 0.2, 0, s * -0.15]] as Lumps)) });
const ears = (skin: string): Piece => ({ bone: "head", shape: lump(`ears${skin}`, () => [-1, 1].map((s) => [cone(0.12, 0.5, 4), skin, 0, s * 0.62, 0.56, -0.02, 0, 0, s * -1.25, 1, 1, 0.55] as Lumps[number])) });
const crown = (color = "#d8a83c", high = 1.02): Piece => ({ bone: "head", shape: lump(`crown${color}`, () => [[new THREE.TorusGeometry(0.4, 0.07, 5, 14), color, 0, 0, 0, 0, 1.57], ...Array.from({ length: 7 }, (_, i) => [cone(0.085, 0.3, 4), dim(color, 1.2), 0, Math.sin(i * 0.898) * 0.38, 0.2, Math.cos(i * 0.898) * 0.38] as Lumps[number]), [ball(0.07, 0), "#c8302c", 0, 0, 0.03, 0.43]]), at: [0, high, 0] });
const eyes = (color: string, y = 0.46, z = 0.5, wide = 0.19): Piece => ({ bone: "head", glow: true, shape: lump(`eyes${color}${y}${z}${wide}`, () => [-1, 1].map((s) => [ball(0.065, 0), color, 0, s * wide, y, z] as Lumps[number])) });
const oneEye: () => Piece = () => ({ bone: "head", shape: lump("oneEye", () => [[ball(0.2, 2), "#f0e8d0", 0, 0, 0.55, 0.42], [ball(0.12, 1), "#c87a1c", 0, 0, 0.55, 0.53], [ball(0.07, 1), "#140c08", 0, 0, 0.55, 0.61], [box(0.62, 0.13, 0.16), "#6b5a40", 0, 0, 0.76, 0.46, 0.2]]) });
const spikes = (color: string, bone: Piece["bone"] = "chest"): Piece => ({ bone, shape: lump(`spikes${color}${bone}`, () => [-1, 1].flatMap((s) => [0, 1, 2].map((i) => [cone(0.09, 0.34 + (i === 1 ? 0.12 : 0), 5), color, 0, s * (0.46 + i * 0.1), 0.52 - i * 0.05, (i - 1) * 0.14, (i - 1) * 0.3, 0, s * -(0.3 + i * 0.25)] as Lumps[number]))) });
const boulders = (stone: string, light: string | null): Piece[] => [
  { bone: "chest", shape: lump(`boulders${stone}`, () => [[ball(0.3, 0), stone, 0, -0.5, 0.42, -0.05, 0.4, 0.3], [ball(0.33, 0), dim(stone, 0.86), 0, 0.52, 0.42, -0.05, 1.2, 0.9], [ball(0.4, 0), dim(stone, 1.12), 0, 0, 0.3, -0.24, 0.2, 0.5], [ball(0.4, 0), dim(stone, 0.95), 0, 0, 0.16, 0.24, 0.8, 0.5]]) },
  { bone: "head", shape: lump(`skullstone${stone}`, () => [[ball(0.55, 0), stone, 0, 0, 0.5, 0, 0.5, 0.4, 0, 1.12, 0.95, 1.05], [box(0.72, 0.18, 0.3), dim(stone, 0.7), 0, 0, 0.62, 0.42, 0.25], [box(0.5, 0.2, 0.3), dim(stone, 1.1), 0, 0, 0.18, 0.42]]) },
  ...(light ? [eyes(light, 0.48, 0.56, 0.17), { bone: "chest" as const, glow: true, shape: lump(`cracks${light}`, () => [[box(0.05, 0.42, 0.05), light, 0, 0.05, 0.2, 0.56, 0, 0, 0.5], [box(0.05, 0.3, 0.05), light, 0, -0.12, 0.08, 0.56, 0, 0, -0.7]] ) }] : []),
];
const wings = (color: string): Piece => ({ bone: "chest", shape: lump(`wings${color}`, () => [-1, 1].flatMap((s) => Array.from({ length: 6 }, (_, i) => [box(0.2, 1.15 - i * 0.12, 0.05), dim(color, 1.2 - i * 0.09), 0, s * (0.5 + i * 0.2), 0.42 - i * 0.05, -0.32 - i * 0.03, 0.12, s * -0.25, s * (-0.75 - i * 0.12)] as Lumps[number]))) });
/** A body all of one matter, light on top. */
const whole = (color: string, second = dim(color, 0.75)): Record<string, string> => Object.fromEntries(Array.from({ length: 32 }, (_, i) => [`${i % 8},${Math.floor(i / 8)}`, (i % 3 === 0 ? color : i % 3 === 1 ? second : mix(color, second, 0.5))]));
const hide = (skin: string, rag: string, leather = "#4e3b2a", fur = "#6b5f50"): Record<string, string> => ({ "0,0": skin, "1,0": fur, "6,0": skin, "1,1": skin, "0,1": rag, "2,1": fur, "7,0": leather, "3,0": "#7c7c84", "7,2": dim(skin, 0.8), "3,2": rag, "7,1": leather });
const orc = (key: string, more: Partial<Plan> & { skin?: string; rag?: string } = {}): Plan => { const { skin = "#66783f", rag = "#5a3530", pieces = [], ...rest } = more; return { key, model: "barbarian", tall: 1.82, broad: 1.12, dye: hide(skin, rag), pieces: [ears(dim(skin, 0.95)), tusks(), ...pieces], attack: "1H_Melee_Attack_Chop", ...rest }; };
const bones = (key: string, model: string, bone: string, iron: string, cloth: string, more: Partial<Plan> = {}): Plan => ({ key, model, tall: 1.68, shows: /Helmet|Hat|Cape|Hood|Cloak/, dye: { "1,1": bone, "3,0": iron, "4,0": dim(iron, 0.7), "2,2": cloth, "6,0": "#5a4030", "1,2": cloth, "7,1": cloth, "7,0": dim(cloth, 0.7), "5,0": cloth, "5,2": dim(cloth, 1.2), "3,2": dim(cloth, 1.3), "2,0": "#14100c" }, attack: "1H_Melee_Attack_Slice_Diagonal", ...more });
const beast = (key: string, model: string, tall: number, dye: Record<string, string>, more: Partial<Plan> = {}): Plan => ({ key, model, tall, dye, ...more });
const thing = (key: string, tall: number, gait: Plan["gait"], still: THREE.BufferGeometry, glow?: THREE.BufferGeometry, more: Partial<Plan> = {}): Plan => ({ key, tall, gait, still, pieces: glow ? [{ bone: "root", shape: glow, glow: true }] : [], ...more });
const feet = (color: string): Lumps => [-1, 1].map((s) => [ball(0.16, 1), color, 0, s * 0.24, 0.08, 0.1, 0, 0, 0, 1, 0.6, 1.4] as Lumps[number]);
const scaled = (name: string, size: number, y = 0): THREE.BufferGeometry => once(`${name}@${size}${y}`, () => { const g = props.get(name)!.clone(); g.scale(size, size, size).translate(0, y, 0); return g; });
const plus = (key: string, base: () => THREE.BufferGeometry, more: Lumps) => once(key, () => { const [a, b] = [base().clone(), bare(join(more))]; for (const g of [a, b]) for (const name of Object.keys(g.attributes)) if (!["position", "color", "normal"].includes(name)) g.deleteAttribute(name); return joined([a.index ? a.toNonIndexed() : a, b]); });

const lantern = (key: string, iron: string, fire: string, tall: number): Plan => thing(key, tall, "float", lump(`${key}iron`, () => [
  [rod(0.34, 0.4, 0.12, 8), iron, 0, 0, 0.36, 0], [cone(0.46, 0.34, 8), iron, 0, 0, 1.3, 0], [ringed(0.13, 0.035), dim(iron, 1.3), 0, 0, 1.56, 0], ...[0, 1, 2, 3].map((i) => [rod(0.035, 0.035, 0.78, 5), dim(iron, 1.2), 0, Math.sin(i * 1.57 + 0.78) * 0.32, 0.76, Math.cos(i * 1.57 + 0.78) * 0.32] as Lumps[number]),
  ...[-1, 1].flatMap((s) => [[rod(0.03, 0.03, 0.5, 5), iron, 0, s * 0.52, 0.62, 0.05, 0, 0, s * 0.8], [ball(0.075, 0), dim(iron, 1.3), 0, s * 0.72, 0.44, 0.08]] as Lumps), [cone(0.13, 0.36, 6), iron, 0, 0, 0.14, 0, 3.14],
]), lump(`${key}fire`, () => [[ball(0.24, 1), fire, 0, 0, 0.72, 0, 0, 0, 0, 1, 1.35, 1], [ball(0.14, 1), "#fff4d0", 0, 0, 0.68, 0.14], [box(0.09, 0.05, 0.02), "#2a1408", 0, -0.09, 0.82, 0.25, 0, 0, -0.3], [box(0.09, 0.05, 0.02), "#2a1408", 0, 0.09, 0.82, 0.25, 0, 0, 0.3]]));

const claws = (color: string, bone: Piece["bone"]): Piece => ({ bone, shape: lump(`claws${color}`, () => [-1, 0, 1].map((i) => [cone(0.035, 0.3, 4), color, 0, i * 0.09, 0.14, 0.04, 0.25, 0, i * -0.15] as Lumps[number])) });
type Maker = () => Plan;
const PLANS: Record<string, Maker> = {
  // The bodies of a Naturalist.
  shape_werewolf: () => ({ key: "shape_werewolf", model: "barbarian", tall: 1.95, broad: 1.2, dye: hide("#4a4c5c", "#3a3c4a", "#2c2a34", "#6c7084"), attack: "1H_Melee_Attack_Slice_Diagonal", pieces: [snout("#6c7084"), eyes("#ffd84a", 0.56, 0.5, 0.17), { bone: "head", shape: lump("lycan", () => [...[-1, 1].map((s) => [cone(0.15, 0.42, 4), "#3c3e4c", 0, s * 0.34, 1.02, -0.02, 0, 0, s * -0.25, 1, 1, 0.6] as Lumps[number]), ...[-1, 0, 1].map((i) => [cone(0.16, 0.5, 5), "#5a5c6e", 0, i * 0.22, 0.62, -0.52, -2.1] as Lumps[number])]) }, claws("#e8e4d8", "handslot.r"), claws("#e8e4d8", "handslot.l")] }),
  shape_panther: () => beast("shape_panther", "wolf", 1.18, { Main: "#17141f", Main_Light: "#2c2638", Eyes_Black: "#8aff6a", Nose: "#0a080c" }, { broad: 0.92, long: 1.2, bones: { Ear1L: 0.62, Ear1R: 0.62, Head: 0.92 } }),
  shape_ent: () => ({ key: "shape_ent", model: "barbarian", tall: 2.3, broad: 1.24, dye: whole("#5a4028", "#46301c"), pieces: [eyes("#c8ff6a", 0.5, 0.52, 0.17), { bone: "head", shape: lump("entcrown", () => [...[-1, 0, 1].map((i) => [rod(0.04, 0.09, 0.7, 5), "#5a4028", 0, i * 0.34, 1.1, -0.05, 0, 0, i * -0.5] as Lumps[number]), ...[[-0.5, 1.35, 0], [0.5, 1.35, 0], [0, 1.6, -0.1], [-0.2, 1.3, -0.35], [0.25, 1.25, 0.25]].map(([x, y, z], i) => [ball(0.32, 1), i % 2 ? "#4e8a34" : "#6aa844", 0, x, y, z] as Lumps[number])]) }, { bone: "chest", shape: lump("entbark", () => [[ball(0.3, 1), "#4e8a34", 0, -0.55, 0.45, -0.05], [ball(0.3, 1), "#6aa844", 0, 0.55, 0.45, -0.05], [ball(0.22, 0), "#6b4c30", 0, 0, 0.3, 0.42]]) }], attack: "2H_Melee_Attack_Chop" }),
  rat: () => beast("rat", "rat", 0.72, { Grey: "#5c5048", Pink: "#b07a6c" }, { broad: 1.15 }),
  snake: () => beast("snake", "snake", 0.95, { DarkGreen: "#4a5a2c", LightGreen: "#8a8a48", Yellow: "#d8a83c", Purple: "#2a1c24" }),
  wolf: () => beast("wolf", "wolf", 1.02, { Main: "#55524e", Main_Light: "#8f887c", Eyes_Black: "#e0a83c" }),
  ...Object.fromEntries(([["#7a3a2a", "#b8684a", "#ffd84a"], ["#7ab0d0", "#e0f6ff", "#3a8aff"], ["#1c1626", "#4a3a6a", "#c86aff"], ["#5a1c10", "#ff7a2c", "#ffe27a"], ["#5ac8b0", "#d0fff0", "#ffffff"], ["#d8b04a", "#fff4d0", "#5ad8ff"]] as const).map(([Main, Main_Light, Eyes_Black], i) => [`pet_wolf_${i + 1}`, () => beast(`pet_wolf_${i + 1}`, "wolf", 1.02, { Main, Main_Light, Eyes_Black }, { broad: 1.05 + i * 0.03 })])),
  ...Object.fromEntries(([["#7a2c1c", "#a84a2c", "#2a0c08"], ["#c8dce8", "#ffffff", "#2a4a6a"], ["#5c5c66", "#90909c", "#2a2a30"], ["#3a1410", "#ff5a1c", "#ffd84a"], ["#2c5a3a", "#8ad06a", "#f0ffd0"], ["#3a2a6a", "#b098ff", "#ffffff"]] as const).map(([Main, Main_Light, Nose], i) => [`pet_bear_${i + 1}`, () => beast(`pet_bear_${i + 1}`, "wolf", 1.35, { Main, Main_Light, Nose }, { broad: 1.75, long: 1.05, bones: { Tail1: 0.05, Ear1L: 0.6, Ear1R: 0.6, Head: 1.15 } })])),
  bear: () => beast("bear", "wolf", 1.35, { Main: "#4c3222", Main_Light: "#6e4c32", Nose: "#140c08" }, { broad: 1.75, long: 1.05, bones: { Tail1: 0.05, Ear1L: 0.6, Ear1R: 0.6, Head: 1.15 } }),
  rotworm: () => beast("rotworm", "snake", 1.15, { DarkGreen: "#7a4c44", LightGreen: "#b08474", Yellow: "#d8c8a0", Purple: "#4a2420", Red: "#6a2a24" }, { broad: 1.35 }),
  goblin: () => beast("goblin", "goblin", 1.28, { Skin: "#6e8a3c", Shirt: "#6b4630", BeltBoots: "#3a2618", Pants: "#4a3c2c", Eyes: "#f0d040", Eyebrows: "#2a2414" }, { broad: 1.1 }),
  thistle_imp: () => beast("thistle_imp", "goblin", 1.1, { Skin: "#7a5a94", Shirt: "#4c6a34", BeltBoots: "#2c3c1c", Pants: "#3c5428", Eyes: "#f0e080", Eyebrows: "#d06ad0" }, { broad: 1.15 }),
  troll: () => orc("troll", { skin: "#7a7a5c", rag: "#5c4a34", tall: 1.98, broad: 1.14, pieces: [arm("w_club", "#7a5a3c", "#5a4030", 1.35)] }),
  skeleton: () => bones("skeleton", "bones", "#d8ccb0", "#6a6a70", "#4a3a30", { pieces: [arm("w_sword", "#8a8078", "#4a3424")] }),
  cinder_bones: () => bones("cinder_bones", "bones", "#4a4040", "#3a3438", "#a8401c", { pieces: [arm("w_sword", "#e0702c", "#2a2020"), eyes("#ffb04a", 0.5, 0.46)] }),
  orc: () => orc("orc", { pieces: [arm("w_axe", "#8a8a90", "#5a4030")] }),
  orc_spearman: () => orc("orc_spearman", { rag: "#6b5a30", tall: 1.76, broad: 1.1, attack: "1H_Melee_Attack_Stab", pieces: [arm("w_spear", "#8a8a90", "#5a4030", 1.1)] }),
  orc_shaman: () => orc("orc_shaman", { skin: "#6c7a50", rag: "#7a3a6a", tall: 1.74, broad: 1.05, attack: "Spellcast_Shoot", pieces: [...staff("#5a4030", "#8aff6a", true), { bone: "head", shape: lump("feathers", () => [-0.5, -0.25, 0, 0.25, 0.5].map((x, i) => [box(0.1, 0.62, 0.03), ["#c8452f", "#e8dcc0", "#3c7480"][i % 3], 0, x * 0.8, 1.15 - Math.abs(x) * 0.35, -0.1, -0.15, 0, -x] as Lumps[number])) }] }),
  orc_berserker: () => orc("orc_berserker", { skin: "#5c6a34", rag: "#8a2a20", tall: 1.88, broad: 1.18, attack: "2H_Melee_Attack_Chop", pieces: [arm("w_axe", "#a8a8b0", "#4a3020", 1.1), arm("w_axe", "#a8a8b0", "#4a3020", 1.1, "handslot.l"), spikes("#c8b898")] }),
  orc_warlord: () => orc("orc_warlord", { skin: "#54632f", rag: "#7a1f1a", tall: 2.15, broad: 1.2, attack: "2H_Melee_Attack_Chop", shows: /Cape/, pieces: [arm("w_axe", "#c0b088", "#4a3020", 1.2), crown(), spikes("#a89878")] }),
  war_drummer: () => orc("war_drummer", { rag: "#8a5a24", tall: 1.8, broad: 1.2, pieces: [arm("w_club", "#c8b088", "#6b4630", 0.9), { bone: "hips", shape: lump("drum", () => [[rod(0.46, 0.4, 0.5, 12), "#7a2f22", 0, 0, 0.3, 0.72, 0.5], [rod(0.47, 0.47, 0.06, 12), "#e0d0a8", 0, 0, 0.53, 0.84, 0.5], [rod(0.44, 0.44, 0.06, 12), "#c8a040", 0, 0, 0.12, 0.62, 0.5]]) }] }),
  bridge_ogre: () => orc("bridge_ogre", { skin: "#8a7466", rag: "#4a5a3a", tall: 2.2, broad: 1.26, attack: "2H_Melee_Attack_Chop", pieces: [arm("w_club", "#6b4a30", "#4a3020", 1.3)] }),
  cyclops: () => ({ key: "cyclops", model: "barbarian", tall: 2.3, broad: 1.18, dye: hide("#a87c5c", "#5c4630"), pieces: [oneEye(), arm("w_club", "#7a5a3c", "#5a4030", 1.3)], attack: "2H_Melee_Attack_Chop" }),
  minotaur: () => ({ key: "minotaur", model: "barbarian", tall: 2.0, broad: 1.16, dye: hide("#6b4630", "#7a2f22", "#3a2618", "#3c281c"), pieces: [horns("#c8b898"), snout("#5a3a28"), arm("w_axe", "#a8a8b0", "#5a4030", 1.3)], attack: "2H_Melee_Attack_Chop" }),
  bull_king: () => ({ key: "bull_king", model: "barbarian", tall: 2.35, broad: 1.22, shows: /Cape/, dye: { ...hide("#4a3028", "#8a2420", "#3a2618", "#2a1c18"), "3,0": "#c8a040" }, pieces: [horns("#e0c880", 1.15), snout("#3c2620"), crown("#d8a83c"), arm("w_axe", "#d8b860", "#4a3020", 1.25)], attack: "2H_Melee_Attack_Chop" }),
  ghoul: () => beast("ghoul", "zombie", 1.65, { Texture: "#7c8468" }, { broad: 1.1, pieces: [] }),
  bandaged_king: () => beast("bandaged_king", "zombie", 1.8, { Texture: "#c8b48c" }, { broad: 1.15 }),
  dwarf: () => ({ key: "dwarf", model: "barbarian", tall: 1.3, broad: 1.3, borrow: helm("#8a7a60", "#5a4a38"), dye: { "1,0": "#a85a24", "0,1": "#5a4a6a", "1,1": "#5a4a6a", "6,0": "#5a4030", "7,0": "#6b4a30" }, pieces: [beard("#a85a24"), arm("w_axe", "#a8a8b0", "#5a4030", 0.95)], attack: "1H_Melee_Attack_Chop" }),
  dwarf_soldier: () => ({ key: "dwarf_soldier", model: "knight", tall: 1.42, broad: 1.32, shows: /Helmet/, dye: { "3,0": "#8a7a60", "7,0": "#6a5c48", "0,1": "#2f5c7c", "1,0": "#c8a468" }, pieces: [beard("#c89a54"), arm("w_hammer", "#a8a8b0", "#5a4030", 0.95), { bone: "handslot.l", shape: painted("s_round", "#2f5c7c", "#c8a040"), size: 0.26, at: [0, 0, 0.12] }], attack: "1H_Melee_Attack_Chop" }),
  giant_spider: () => beast("giant_spider", "spider", 0.78, { Material: "#33282a", "Material.001": "#a82c20" }, { broad: 1.2 }),
  rime_weaver: () => beast("rime_weaver", "spider", 0.84, { Material: "#8ab4cc", "Material.001": "#e8f8ff" }, { broad: 1.2 }),
  pearl_widow: () => beast("pearl_widow", "spider", 1.0, { Material: "#c8bcc8", "Material.001": "#d05a94" }, { broad: 1.2 }),
  necromancer: () => bones("necromancer", "bonemage", "#c8c0b0", "#4a4458", "#3c2a54", { tall: 1.8, attack: "Spellcast_Shoot", pieces: staff("#3a2c28", "#a06aff", true) }),
  hollow_priest: () => bones("hollow_priest", "bonemage", "#8a849c", "#d8c890", "#2c2440", { tall: 1.86, attack: "Spellcast_Shoot", pieces: staff("#5a4a6a", "#ffd86a", true) }),
  last_confessor: () => bones("last_confessor", "bonemage", "#e8e0cc", "#c8a040", "#e0d8c8", { tall: 2.0, attack: "Spellcast_Raise", pieces: staff("#c8a040", "#ffffff", true) }),
  mute_wraith: () => bones("mute_wraith", "bonethief", "#c8e0f4", "#7aa0c0", "#a8ccec", { ghost: "#9ac8ff", gait: "float", tall: 1.78, attack: "Spellcast_Shoot" }),
  bell_ringer: () => ({ key: "bell_ringer", model: "hooded", tall: 1.78, broad: 1.15, shows: /Cape/, dye: { "0,1": "#4a4038", "1,1": "#3a322c", "5,2": "#5a4c40", "5,0": "#a88a48", "6,0": "#3a2c22", "0,0": "#a89080" }, pieces: [arm("w_hammer", "#a88a48", "#4a3424", 1.3)], attack: "2H_Melee_Attack_Chop" }),
  architect: () => ({ key: "architect", model: "mage", tall: 2.0, shows: /Hat|Cape/, dye: { "0,1": "#3a3c4c", "1,1": "#2c2e3c", "2,1": "#8a6a2c", "5,0": "#d8b05a", "3,0": "#c8a040", "4,0": "#4c4e60", "1,0": "#c8c8d0", "0,0": "#c0b0a4" }, pieces: [beard("#c8c8d0"), ...staff("#8a6a2c", "#7ae0ff", true)], attack: "Spellcast_Raise" }),
  dragon: () => beast("dragon", "dragon", 2.3, { Main: "#8a2a1c", Belly: "#d8a050", Claws: "#e8dcc0", Eyes: "#ffd040" }, { broad: 1.15 }),
  frost_hydra: () => beast("frost_hydra", "dragon", 2.2, { Main: "#4a88b0", Belly: "#d0ecf8", Claws: "#ffffff", Eyes: "#ffffff" }, { broad: 1.15 }),
  vault_bat: () => beast("vault_bat", "bat", 1.3, { Main: "#4a3458", Belly: "#7a5a80", Eyes: "#ff5a3c", Black: "#241a2c", Nose: "#241a2c" }, { lift: 0.55 }),
  mire_toad: () => beast("mire_toad", "frog", 0.62, { Green: "#6a6a34", Yellow: "#b0a060", Red: "#a84a3c" }, { broad: 1.2, walk: "Frog_Jump" }),
  walking_cap: () => thing("walking_cap", 1.25, "waddle", lump("cap", () => [[rod(0.26, 0.34, 0.62, 10), "#d8c8a4", 0, 0, 0.42, 0], [new THREE.SphereGeometry(0.66, 14, 8, 0, 6.3, 0, 1.55), "#a83a2c", 0, 0, 0.66, 0, 0, 0, 0, 1, 0.86, 1], [rod(0.64, 0.5, 0.08, 14), "#c8b088", 0, 0, 0.66, 0], ...[[0.3, 1.02, 0.3], [-0.36, 0.98, 0.2], [0, 1.2, 0.08], [0.1, 0.9, 0.52], [-0.2, 1.05, -0.35], [0.45, 0.85, -0.2]].map(([x, y, z]) => [ball(0.09, 1), "#f0e4c8", 0, x, y, z] as Lumps[number]), ...[-1, 1].map((s) => [ball(0.05, 1), "#180c08", 0, s * 0.11, 0.5, 0.27] as Lumps[number]), [box(0.2, 0.04, 0.04), "#4a2418", 0, 0, 0.34, 0.31], ...feet("#a89070")])),
  reed_stalker: () => beast("reed_stalker", "raptor", 1.3, { LightBrown: "#8a8a4c", Brown: "#4c5a30", Black: "#e0b030" }),
  ember_newt: () => beast("ember_newt", "raptor", 1.1, { LightBrown: "#f0903c", Brown: "#9a2c18", Black: "#ffe070" }, { broad: 1.3 }),
  living_lantern: () => lantern("living_lantern", "#4c4650", "#ff9c38", 1.5),
  elder_lantern: () => lantern("elder_lantern", "#8a6a2c", "#b07aff", 2.0),
  bronze_scarab: () => thing("bronze_scarab", 0.95, "roll", lump("scarab", () => scarab("#a8742c", "#5a3a18", "#5affc8"))),
  dune_harpy: () => ({ key: "dune_harpy", model: "rogue", tall: 1.62, broad: 0.95, lift: 0.4, dye: { "0,1": "#a8743c", "1,1": "#c89a54", "5,2": "#8a5a2c", "5,0": "#e0c080", "6,0": "#6b4424", "1,0": "#4a2c18", "3,2": "#c8a050", "7,1": "#d8b040" }, pieces: [wings("#a8743c"), long("#4a2c18"), eyes("#ffd040")], attack: "1H_Melee_Attack_Chop" }),
  quarry_golem: () => ({ key: "quarry_golem", model: "barbarian", tall: 2.1, broad: 1.18, dye: whole("#8a8478"), pieces: boulders("#8a8478", "#7fe3ff"), attack: "2H_Melee_Attack_Chop" }),
  slag_giant: () => ({ key: "slag_giant", model: "barbarian", tall: 2.35, broad: 1.22, dye: whole("#443a3c"), pieces: boulders("#443a3c", "#ff7a2c"), attack: "2H_Melee_Attack_Chop" }),
  broken_sentinel: () => ({ key: "broken_sentinel", model: "knight", tall: 2.2, broad: 1.14, shows: /Helmet/, dye: whole("#6a7a88", "#3c4a5a"), pieces: [eyes("#6ae0ff", 0.52, 0.56, 0.16), arm("w_big", "#8a9aa8", "#3c4a5a", 1.15), ...boulders("#5c6c7a", null).slice(0, 1)], attack: "1H_Melee_Attack_Slice_Diagonal" }),
  velvet_vampire: () => ({ key: "velvet_vampire", model: "mage", tall: 1.8, shows: /Cape/, dye: { "0,0": "#d8d0d0", "7,2": "#d8d0d0", "1,0": "#16121a", "0,1": "#2a1a24", "2,1": "#8a1424", "5,0": "#c8a040", "3,0": "#8a1424", "4,0": "#2a1a24", "1,1": "#2a1a24" }, pieces: [eyes("#ff3a3a", 0.46, 0.47)], attack: "Spellcast_Shoot" }),
  ash_hound: () => beast("ash_hound", "wolf", 1.12, { Main: "#33292a", Main_Light: "#7a3420", Eyes_Black: "#ff8a2c" }, { broad: 1.1 }),
  void_hound: () => beast("void_hound", "wolf", 1.3, { Main: "#1c1830", Main_Light: "#5a3a9a", Eyes_Black: "#e0a0ff" }, { broad: 1.12 }),
  eclipse_lord: () => bones("eclipse_lord", "boneguard", "#3c3450", "#2c2440", "#5a2a8a", { tall: 2.3, broad: 1.15, pieces: [crown("#ffb03a", 1.1), arm("w_big", "#ffb03a", "#2c2440", 1.1), eyes("#ffb03a", 0.5, 0.46)] }),
  ditch_crab: () => beast("ditch_crab", "crab", 0.95, { Main: "#8a4a30", Main_Dark: "#5c2c1c" }, { broad: 1.1 }),
  gravel_mole: () => beast("gravel_mole", "rat", 0.95, { Grey: "#3c3236", Pink: "#c88a7a" }, { broad: 1.55, long: 0.95 }),
  bog_candle: () => thing("bog_candle", 1.15, "hop", lump("candle", () => [[rod(0.3, 0.4, 0.85, 10), "#c8c8a0", 0, 0, 0.45, 0], [rod(0.33, 0.28, 0.1, 10), "#e0e0bc", 0, 0, 0.88, 0], ...[0, 1, 2, 3, 4].map((i) => [rod(0.06, 0.09, 0.3 + (i % 3) * 0.12, 6), "#d8d8b0", 0, Math.sin(i * 1.26) * 0.33, 0.68, Math.cos(i * 1.26) * 0.33] as Lumps[number]), [rod(0.02, 0.02, 0.14, 4), "#1c1410", 0, 0, 0.98, 0], [rod(0.5, 0.56, 0.1, 12), "#5a6a3c", 0, 0, 0.05, 0], ...[-1, 1].map((s) => [ball(0.06, 1), "#1c1c10", 0, s * 0.13, 0.56, 0.32] as Lumps[number])]), lump("candlefire", () => [[ball(0.14, 1), "#8aff7a", 0, 0, 1.16, 0, 0, 0, 0, 1, 1.7, 1], [ball(0.07, 1), "#f0ffd0", 0, 0, 1.12, 0.06]])),
  rust_moth: () => beast("rust_moth", "wasp", 1.1, { Black: "#4a2c1c", Orange: "#a8542c", Yellow: "#c88a4c", LightBlue: "#c89870" }, { lift: 0.4, broad: 1.25 }),
  sun_moth: () => beast("sun_moth", "wasp", 1.45, { Black: "#6a4a1c", Orange: "#ff9a2c", Yellow: "#ffe07a", LightBlue: "#fff0b0" }, { lift: 0.4, broad: 1.3 }),
  powder_keg: () => thing("powder_keg", 1.2, "waddle", plus("keggy", () => scaled("barrel", 1 / (props.get("barrel")!.boundingBox!.max.y || 1), 0.14), [...feet("#3a2618"), [rod(0.025, 0.025, 0.3, 5), "#c8b088", 0, 0.06, 1.24, 0, 0, 0, -0.3], ...[-1, 1].map((s) => [ball(0.075, 1), "#f0e8d0", 0, s * 0.15, 0.78, 0.38] as Lumps[number]), ...[-1, 1].map((s) => [ball(0.04, 1), "#140c08", 0, s * 0.15, 0.78, 0.45] as Lumps[number])]), lump("fuse", () => [[ball(0.08, 1), "#ffd060", 0, 0.12, 1.42, 0]])),
  sand_ray: () => beast("sand_ray", "ray", 0.62, { Top: "#b8904c", Bottom: "#e8d8a8" }, { lift: 0.45, pitch: -1.2 }),
  choir_of_teeth: () => thing("choir_of_teeth", 1.7, "float", once("choir", () => { const g = props.get("skull")!; const k = 0.75 / (g.boundingBox!.max.y || 1); return joined([[0, 0, 0.15, 0], [-0.5, 0.5, 0, 0.5], [0.52, 0.42, -0.05, -0.5], [0.02, 0.95, -0.1, 0.1]].map(([x, y, z, r]) => g.clone().scale(k, k, k).rotateY(r).translate(x, y, z))); })),
  coral_knight: () => ({ key: "coral_knight", model: "knight", tall: 1.95, broad: 1.15, shows: /Helmet|Cape/, dye: { "3,0": "#c86a6a", "7,0": "#8a3c4c", "0,1": "#2f8a8a", "6,0": "#5a3040", "1,1": "#ffd0c0" }, pieces: [arm("w_sword", "#ffc0b0", "#5a3040", 1.3), { bone: "handslot.l", shape: painted("s_round", "#e08a7a", "#2f8a8a"), size: 0.3, at: [0, 0, 0.12] }, spikes("#ff9a8a")] }),
  drowned_bell: () => thing("drowned_bell", 1.7, "waddle", lump("dbell", () => [[rod(0.3, 0.62, 0.95, 14), "#4c7a6a", 0, 0, 0.72, 0], [rod(0.66, 0.7, 0.14, 14), "#6a9a82", 0, 0, 0.24, 0], [new THREE.SphereGeometry(0.31, 12, 6, 0, 6.3, 0, 1.57), "#6a9a82", 0, 0, 1.18, 0], [ringed(0.15, 0.05), "#8ab89a", 0, 0, 1.58, 0], [ball(0.16, 1), "#c8b070", 0, 0, 0.12, 0], [rod(0.5, 0.53, 0.07, 14), "#8ab89a", 0, 0, 0.62, 0], ...[0, 1, 2, 3, 4, 5].map((i) => [ball(0.07 + (i % 3) * 0.02, 0), "#d8d0b8", 0, Math.sin(i * 1.7) * 0.5, 0.4 + (i % 4) * 0.2, Math.cos(i * 1.7) * 0.5] as Lumps[number])]), lump("dbelleyes", () => [-1, 1].map((s) => [ball(0.075, 1), "#a0fff0", 0, s * 0.18, 0.86, 0.46] as Lumps[number]))),
  tide_serpent: () => beast("tide_serpent", "snake", 1.85, { DarkGreen: "#1f5c7c", LightGreen: "#7ac8c8", Yellow: "#ffe080", Purple: "#123048", Red: "#e07a5a" }, { broad: 1.1 }),
  glass_stag: () => beast("glass_stag", "stag", 1.85, { Material: "#a8dce8", "Material.003": "#e0f8ff", "Material.010": "#7ac0d4", "Material.001": "#d0f4ff", "Material.011": "#ffffff" }, { ghost: "#a8f0ff" }),
  mirror_twin: () => ({ key: "mirror_twin", model: "hooded", tall: 1.76, shows: /Cape/, dye: whole("#b8c4d0", "#8a98a8"), ghost: "#d0e4f4", pieces: [arm("w_sword", "#ffffff", "#a8b4c0", 1.1), eyes("#ffffff")] }),
  thorn_gardener: () => ({ key: "thorn_gardener", model: "mage", tall: 1.86, shows: /Hat|Cape/, dye: { "0,1": "#3c5a2c", "1,1": "#2c4420", "2,1": "#7a2c4c", "5,0": "#d05a7a", "3,0": "#5a7a3c", "4,0": "#4a3424", "0,0": "#8a9a6c", "7,2": "#8a9a6c", "1,0": "#4a3424" }, pieces: [arm("w_scythe", "#a8b088", "#4a3424", 1.1), spikes("#5a7a3c")], attack: "2H_Melee_Attack_Spin" }),
  hourglass: () => thing("hourglass", 1.75, "waddle", lump("hour", () => [[rod(0.46, 0.5, 0.12, 10), "#8a6a2c", 0, 0, 0.2, 0], [rod(0.5, 0.46, 0.12, 10), "#8a6a2c", 0, 0, 1.5, 0], [rod(0.08, 0.38, 0.6, 12), "#b8d8e0", 0, 0, 0.56, 0], [rod(0.38, 0.08, 0.6, 12), "#b8d8e0", 0, 0, 1.14, 0], ...[0, 1, 2].map((i) => [rod(0.045, 0.045, 1.2, 6), "#c8a040", 0, Math.sin(i * 2.1) * 0.43, 0.85, Math.cos(i * 2.1) * 0.43] as Lumps[number]), ...feet("#8a6a2c")]), lump("hoursand", () => [[cone(0.3, 0.3, 10), "#ffd060", 0, 0, 0.44, 0, 0, 0, 0, 1.12, 1, 1.12], [rod(0.32, 0.12, 0.26, 10), "#ffd060", 0, 0, 1.18, 0, 0, 0, 0, 1.06, 1, 1.06]])),
  star_eater: () => thing("star_eater", 2.3, "float", lump("maw", () => [[ball(0.8, 2), "#1c1634", 0, 0, 0.9, 0], ...Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * 6.283; return [cone(0.08, 0.34, 5), "#e8e0ff", 0, Math.cos(a) * 0.5, 0.9 + Math.sin(a) * 0.5, 0.68, 1.35, 0, a] as Lumps[number]; }), ...Array.from({ length: 12 }, (_, i) => { const [a, b] = [i * 2.4, Math.acos(1 - (2 * (i + 0.5)) / 12)]; return [cone(0.13, 0.6, 5), "#4a3a8a", 0, Math.sin(b) * Math.cos(a) * 0.95, 0.9 + Math.cos(b) * 0.95, Math.sin(b) * Math.sin(a) * 0.95 - 0.15, Math.sin(b) * Math.sin(a) * 1.5, 0, -Math.sin(b) * Math.cos(a) * 1.5] as Lumps[number]; })]), lump("mawlight", () => [[ball(0.42, 1), "#7a4aff", 0, 0, 0.9, 0.44], [ball(0.24, 1), "#ffd0ff", 0, 0, 0.9, 0.68]])),
  nameless_king: () => bones("nameless_king", "boneguard", "#d8ccb0", "#8a6a2c", "#3a1c4c", { tall: 2.35, broad: 1.1, pieces: [crown("#ffd84a", 1.12), arm("w_big", "#e8d8a0", "#4a2c1c", 1.15), eyes("#a06aff", 0.5, 0.46), spikes("#c8a040")] }),
  // The halls below.
  honey_drone: () => beast("honey_drone", "wasp", 1.05, { Black: "#2a1a08", Orange: "#ff9a1c", Yellow: "#ffd24a", LightBlue: "#fff0c0" }, { lift: 0.45, broad: 1.35, pieces: [] }),
  wax_soldier: () => ({ key: "wax_soldier", model: "knight", tall: 1.7, broad: 1.12, shows: /Helmet/, dye: whole("#f0c860", "#c8902c"), pieces: [arm("w_spear", "#fff0b0", "#8a5210"), { bone: "handslot.l", shape: painted("s_round", "#ffdc80", "#8a5210"), size: 0.28, at: [0, 0, 0.12] }, { bone: "chest", shape: lump("drips", () => [[-0.42, 0.1], [0.36, 0.02], [0.05, -0.1], [-0.18, 0.16]].map(([x, y]) => [cone(0.08, 0.42, 6), "#ffe08a", 0, x, y, 0.42, 3.14] as Lumps[number])) }], attack: "1H_Melee_Attack_Stab" }),
  royal_larva: () => thing("royal_larva", 1.15, "hop", lump("larva", () => [...[0, 1, 2, 3].map((i) => [ball(0.46 - i * 0.06, 2), i % 2 ? "#ffe4b0" : "#fff4dc", 0, 0, 0.42 - i * 0.03, 0.25 - i * 0.42] as Lumps[number]), [ball(0.32, 2), "#e8a84a", 0, 0, 0.62, 0.62], ...[-1, 1].map((s) => [ball(0.06, 1), "#2a1408", 0, s * 0.14, 0.7, 0.9] as Lumps[number]), ...Array.from({ length: 5 }, (_, i) => [cone(0.06, 0.24, 4), "#ffc82a", 0, Math.sin(i * 1.257) * 0.2, 1.02, 0.55 + Math.cos(i * 1.257) * 0.2] as Lumps[number]), [new THREE.TorusGeometry(0.21, 0.045, 5, 12), "#ffc82a", 0, 0, 0.92, 0.55, 1.57]])),
  hive_queen: () => beast("hive_queen", "wasp", 2.5, { Black: "#4a1c10", Orange: "#ff7a1c", Yellow: "#ffd84a", LightBlue: "#ffe8b0" }, { lift: 0.5, broad: 1.4, pieces: [] }),
  jade_frog: () => beast("jade_frog", "frog", 0.95, { Green: "#3aa878", Yellow: "#a8f0c8", Red: "#ffe08a", Black: "#103a2a" }, { broad: 1.25, walk: "Frog_Jump" }),
  mirror_eel: () => beast("mirror_eel", "snake", 1.35, { DarkGreen: "#7a98ac", LightGreen: "#e8f8ff", Yellow: "#5ad0ff", Purple: "#4a6478", Red: "#5ad0ff" }, { broad: 0.85, ghost: "#a8e0ff" }),
  well_drowned: () => beast("well_drowned", "zombie", 1.72, { Texture: "#5a90a8" }, { broad: 1.05 }),
  cistern_keeper: () => beast("cistern_keeper", "crab", 2.1, { Main: "#1f8a8a", Main_Dark: "#0f4a50", Main_White: "#ffe08a" }, { broad: 1.2 }),
  magma_crab: () => beast("magma_crab", "crab", 1.25, { Main: "#3a2220", Main_Dark: "#ff6a1c", Main_White: "#ffd060" }, { broad: 1.15 }),
  lava_wisp: () => beast("lava_wisp", "slime", 1.15, { Body: "#ff6a1c", Eyes: "#fff4b0" }, { broad: 1.1 }),
  cinder_smith: () => ({ key: "cinder_smith", model: "barbarian", tall: 2.1, broad: 1.24, dye: hide("#3a2a2c", "#8a3414", "#2a1c18", "#ff8a2c"), pieces: [beard("#ff8a2c"), eyes("#ffd060"), arm("w_hammer", "#ff7a2c", "#2a1c18", 1.5), { bone: "chest", glow: true, shape: lump("forgeheart", () => [[ball(0.14, 1), "#ffb03a", 0, 0, 0.2, 0.52], [box(0.05, 0.4, 0.05), "#ff7a2c", 0, 0.22, 0.12, 0.5, 0, 0, 0.6], [box(0.05, 0.36, 0.05), "#ff7a2c", 0, -0.24, 0.14, 0.5, 0, 0, -0.7]]) }], attack: "2H_Melee_Attack_Chop" }),
  core_worm: () => beast("core_worm", "snake", 3.0, { DarkGreen: "#4a1a14", LightGreen: "#c8401c", Yellow: "#ffd24a", Purple: "#2a1010", Red: "#ff9a2c" }, { broad: 1.45 }),
  angler: () => ({ ...beast("angler", "frog", 1.5, { Green: "#22324e", Yellow: "#4a6a8a", Red: "#c84a5a", Black: "#0a1018" }, { broad: 1.3, walk: "Frog_Jump" }), pieces: [{ bone: "root", shape: lump("lurerod", () => [[rod(0.04, 0.06, 1.1, 5), "#22324e", 0, 0, 1.75, 0.1, 0.5], [rod(0.03, 0.04, 0.5, 5), "#22324e", 0, 0, 2.2, 0.6, 1.5]]) }, { bone: "root", glow: true, shape: lump("lure", () => [[ball(0.2, 1), "#8affd0", 0, 0, 2.08, 0.9]]) }] }),
  abyss_ray: () => beast("abyss_ray", "ray", 1.05, { Top: "#1c2850", Bottom: "#5aa0ff" }, { lift: 0.6, pitch: -1.2 }),
  pressure_diver: () => ({ key: "pressure_diver", model: "knight", tall: 1.95, broad: 1.24, dye: whole("#8a6a34", "#5a4424"), pieces: [arm("w_spear", "#d8e8f0", "#5a4424", 1.15), { bone: "head", shape: lump("bowl", () => [[ball(0.72, 2), "#b8863a", 0, 0, 0.46, 0], [ringed(0.34, 0.07), "#e8c070", 0, 0, 0.5, 0.62], [ringed(0.5, 0.09), "#e8c070", 0, 0, 0, 0, 1.57], ...[-1, 1].map((s) => [ringed(0.2, 0.05), "#e8c070", 0, s * 0.68, 0.5, 0.05, 0, 1.57] as Lumps[number])]) }, { bone: "head", glow: true, shape: lump("porthole", () => [[rod(0.3, 0.3, 0.06, 14), "#6ad0e8", 0, 0, 0.5, 0.63, 1.57]]) }], attack: "1H_Melee_Attack_Stab" }),
  the_bottom: () => thing("the_bottom", 3.1, "float", lump("bottom", () => [[ball(0.85, 2), "#0c1430", 0, 0, 1, 0], [ball(0.5, 2), "#d8e8f0", 0, 0, 1.05, 0.5], ...Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * 6.283; return [cone(0.13, 1.1, 6), i % 2 ? "#16224a" : "#1f3468", 0, Math.cos(a) * 0.62, 0.22, Math.sin(a) * 0.62, 3.14 + Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35] as Lumps[number]; }), ...Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * 6.283; return [cone(0.06, 0.3, 4), "#c8d8e8", 0, Math.cos(a) * 0.56, 1.05 + Math.sin(a) * 0.56, 0.72, 0.9, 0, a] as Lumps[number]; })]), lump("bottomeye", () => [[ball(0.26, 2), "#5affe0", 0, 0, 1.05, 0.84], [box(0.07, 0.4, 0.05), "#02101a", 0, 0, 1.05, 1.1]])),
  // The fifth isle.
  storm_ram: () => ({ ...beast("storm_ram", "stag", 1.75, { Material: "#5a6080", "Material.003": "#d8dcf0", "Material.010": "#fff05a", "Material.001": "#3a3e58", "Material.011": "#fff6a0" }, { broad: 1.35 }) }),
  bolt_raptor: () => beast("bolt_raptor", "raptor", 1.55, { LightBrown: "#ffe03a", Brown: "#2c3a8a", Black: "#ffffff" }, { broad: 0.95 }),
  amber_bear: () => beast("amber_bear", "wolf", 1.7, { Main: "#b8681c", Main_Light: "#ffc050", Nose: "#4a2408", Eyes_Black: "#fff6c8" }, { broad: 1.8, long: 1.05, bones: { Tail1: 0.05, Ear1L: 0.6, Ear1R: 0.6, Head: 1.15 }, ghost: "#ffb84a" }),
  sap_golem: () => ({ key: "sap_golem", model: "barbarian", tall: 2.35, broad: 1.26, dye: whole("#c8701c", "#8a4a10"), pieces: [...boulders("#d8882c", "#fff0a0"), spikes("#7a4a24")], attack: "2H_Melee_Attack_Chop" }),
  empty_villager: () => ({ key: "empty_villager", model: "rogue", tall: 1.55, dye: whole("#aab2c4", "#7a8298"), ghost: "#d0dcf0", pieces: [cap({ primary: "#8a90a8", secondary: "#5a6078", accent: "#c8d0e0" }), eyes("#ffffff", 0.46, 0.5)], attack: "Spellcast_Shoot" }),
  hungry_house: () => thing("hungry_house", 2.5, "waddle", lump("house", () => [
    [box(1.5, 1, 1.2), "#c8b890", 0, 0, 0.86, 0], [box(1.56, 0.12, 1.26), "#5a3a22", 0, 0, 0.4, 0], [box(1.56, 0.12, 1.26), "#5a3a22", 0, 0, 1.36, 0], ...[-1, 1].flatMap((s) => [-1, 1].map((k) => [box(0.12, 1, 0.12), "#5a3a22", 0, s * 0.73, 0.86, k * 0.58] as Lumps[number])),
    [new THREE.CylinderGeometry(0.02, 1.15, 0.95, 4), "#8a3a28", 0, 0, 1.86, 0, 0, 0.785, 0, 1.12, 1, 0.95], [box(0.24, 0.6, 0.24), "#6a6460", 0, 0.42, 2.05, -0.15],
    [box(0.72, 0.5, 0.08), "#1a0a08", 0, 0, 0.7, 0.6], ...[-0.27, -0.09, 0.09, 0.27].flatMap((x) => [[cone(0.08, 0.2, 4), "#f0e4c8", 0, x, 0.88, 0.65, 3.14], [cone(0.08, 0.18, 4), "#f0e4c8", 0, x, 0.54, 0.65]] as Lumps), [box(0.34, 0.06, 0.4), "#b83a3a", 0, 0, 0.46, 0.78, 0.25],
    ...[-1, 1].map((s) => [box(0.34, 0.6, 0.4), "#5a3a22", 0, s * 0.42, 0.18, 0.08] as Lumps[number]),
  ]), lump("houseeyes", () => [-1, 1].map((s) => [box(0.3, 0.24, 0.06), "#ffc04a", 0, s * 0.42, 1.14, 0.61, 0, 0, s * 0.18] as Lumps[number]))),
  marrow_hound: () => ({ ...beast("marrow_hound", "wolf", 1.35, { Main: "#e0d4b8", Main_Light: "#fff8e4", Eyes_Black: "#ff4a2a", Nose: "#3a2a20" }, { broad: 0.88 }) }),
  rib_colossus: () => bones("rib_colossus", "bones", "#e0d4b0", "#8a7a58", "#5a4a34", { tall: 3.0, broad: 1.3, pieces: [arm("w_club", "#f0e4c4", "#a8946a", 1.6), horns("#c8b88c", 1.1), eyes("#5affd0", 0.5, 0.46), spikes("#f0e4c4")], attack: "2H_Melee_Attack_Chop" }),
  eraser: () => ({ key: "eraser", model: "hooded", tall: 1.95, broad: 0.95, shows: /Cape/, dye: { "0,1": "#f0ecf8", "1,1": "#ffffff", "5,2": "#d0c8dc", "5,0": "#c82a4a", "6,0": "#c82a4a", "3,0": "#c82a4a", "0,0": "#141018", "1,0": "#141018", "3,2": "#e0d8ec", "7,1": "#c82a4a" }, pieces: [eyes("#ff2a4a"), { bone: "handslot.r", shape: lump("ruler", () => [[box(0.13, 1.9, 0.035), "#f4f0ff", 0, 0, 0.7, 0], ...Array.from({ length: 9 }, (_, i) => [box(i % 2 ? 0.05 : 0.09, 0.03, 0.05), "#c82a4a", 0, 0.03, -0.1 + i * 0.2, 0] as Lumps[number])]) }], attack: "1H_Melee_Attack_Slice_Diagonal" }),
  unfinished_dragon: () => beast("unfinished_dragon", "dragon", 2.3, { Main: "#f0ecf8", Belly: "#ffb03a", Claws: "#3a3448", Eyes: "#ff6a1c" }, { broad: 1.1, ghost: "#fff0d8" }),
  // Bodies of the Necropolis (content/tombs.ts).
  jackal: () => ({ key: "jackal", model: "barbarian", tall: 2.05, broad: 1.08, dye: hide("#2a2632", "#d8a83c", "#c89a3c", "#2a2632"), pieces: [
    { bone: "head", shape: lump("jackalhead", () => [[ball(0.5, 1), "#221e2a", 0, 0, 0.5, 0, 0, 0, 0, 1, 1.05, 1.05], [cone(0.24, 0.8, 7), "#2a2632", 0, 0, 0.42, 0.66, 1.75], [ball(0.08, 0), "#0c0a10", 0, 0, 0.36, 1.02], ...[-1, 1].flatMap((s) => [[cone(0.17, 0.78, 4), "#221e2a", 0, s * 0.27, 1.16, -0.05, 0, 0, s * -0.12, 1, 1, 0.6], [cone(0.09, 0.5, 4), "#c89a5a", 0, s * 0.27, 1.1, 0.03, 0, 0, s * -0.12, 1, 1, 0.4]] as Lumps), [rod(0.34, 0.44, 0.14, 12), "#e0b04a", 0, 0, 0.04, 0], [rod(0.44, 0.5, 0.08, 12), "#2c4a9a", 0, 0, -0.05, 0]]) },
    eyes("#ffd84a", 0.6, 0.45), arm("w_axe", "#e0b04a", "#5a3a24", 1.35),
  ], attack: "2H_Melee_Attack_Chop" }),
  sphinx: () => ({ ...beast("sphinx", "wolf", 1.6, { Main: "#d8b070", Main_Light: "#f0d8a0", Nose: "#8a5a2c", Eyes_Black: "#3ad8ff" }, { broad: 1.45 }), pieces: [
    { bone: "root", at: [0, 0.35, 0.95], size: 1.45, shape: lump("sphinxdress", () => [[ball(0.42, 1), "#ffcf4a", 0, 0, 1.36, 0.42, 0, 0, 0, 1.15, 1, 1], ...[-1, 1].flatMap((s) => [[box(0.2, 0.62, 0.34), "#2c4a9a", 0, s * 0.42, 1.12, 0.44, 0, 0, s * 0.14], [box(0.21, 0.09, 0.35), "#ffcf4a", 0, s * 0.42, 1.22, 0.44, 0, 0, s * 0.14], [box(0.21, 0.09, 0.35), "#ffcf4a", 0, s * 0.44, 1, 0.44, 0, 0, s * 0.14], ...[0, 1, 2, 3].map((i) => [box(0.07, 0.72 - i * 0.1, 0.22), i % 2 ? "#e0b04a" : "#3a9ac8", 0, s * (0.44 + i * 0.16), 1.28 + i * 0.08, -0.12 - i * 0.12, -0.7, 0, s * -0.9] as Lumps[number])] as Lumps)]) },
  ] }),
  jar: () => thing("jar", 1.35, "waddle", lump("jar", () => [[rod(0.42, 0.26, 0.9, 12), "#c87a4a", 0, 0, 0.55, 0], [rod(0.3, 0.42, 0.2, 12), "#a85f34", 0, 0, 1.08, 0], ...[0.35, 0.72].map((y) => [rod(0.45 - (0.72 - y) * 0.2, 0.44 - (0.72 - y) * 0.2, 0.08, 12), "#2c4a9a", 0, 0, y, 0] as Lumps[number]), [ball(0.3, 1), "#e0c890", 0, 0, 1.38, 0.05, -0.25], ...[-1, 1].map((s) => [cone(0.09, 0.3, 4), "#e0c890", 0, s * 0.17, 1.68, 0, -0.2, 0, s * -0.1] as Lumps[number]), ...feet("#8a4a24")]), lump("jarglow", () => [[rod(0.3, 0.3, 0.05, 12), "#6affd8", 0, 0, 1.2, 0], ...[-1, 1].map((s) => [ball(0.05, 0), "#6affd8", 0, s * 0.11, 1.42, 0.31] as Lumps[number]), [box(0.18, 0.2, 0.03), "#6affd8", 0, 0, 0.55, 0.38]])),
  eater: () => ({ ...beast("eater", "raptor", 1.75, { LightBrown: "#6a8a44", Brown: "#c89a52", Black: "#ff3a4a" }, { broad: 1.7 }), pieces: [
    { bone: "root", at: [0, 1.0, 1.6], size: 2, shape: lump("eatermane", () => [...Array.from({ length: 9 }, (_, i) => [cone(0.17, 0.62, 5), i % 2 ? "#a8642c" : "#c8843c", 0, Math.cos((i / 8) * Math.PI) * 0.42, 1.08 + Math.sin((i / 8) * Math.PI) * 0.4, 0.2, -0.5, 0, (i / 8) * Math.PI - 1.571] as Lumps[number]), [new THREE.TorusGeometry(0.36, 0.06, 5, 14), "#ffcf4a", 0, 0, 1.02, 0.28, 0.3]]) },
  ] }),
  pharaoh: () => ({ key: "pharaoh", model: "barbarian", tall: 2.0, broad: 1.08, dye: hide("#d8c49a", "#f4ecd8", "#ffcf4a", "#d8c49a"), pieces: [
    { bone: "head", shape: lump("nemes", () => [[ball(0.57, 1), "#ffcf4a", 0, 0, 0.6, -0.14, 0, 0, 0, 1.1, 1.02, 0.95], [new THREE.TorusGeometry(0.55, 0.07, 5, 16), "#2c4a9a", 0, 0, 0.74, -0.04, 1.35], ...[-1, 1].flatMap((s) => [0, 1, 2, 3, 4].map((i) => [box(0.2, 0.17, 0.52), i % 2 ? "#2c4a9a" : "#ffcf4a", 0, s * (0.55 + i * 0.012), 0.52 - i * 0.165, -0.08, 0, 0, s * 0.08] as Lumps[number])), [cone(0.06, 0.4, 6), "#2c4a9a", 0, 0, -0.06, 0.46, 2.9], [cone(0.08, 0.34, 5), "#ffe27a", 0, 0, 1.0, 0.46, 0.35], [ball(0.07, 0), "#3ad8ff", 0, 0, 1.18, 0.52]]) },
    { bone: "chest", shape: lump("collar", () => [[rod(0.26, 0.42, 0.14, 14), "#ffcf4a", 0, 0, 0.44, 0.02], [rod(0.4, 0.47, 0.08, 14), "#2c4a9a", 0, 0, 0.36, 0.02], [rod(0.46, 0.5, 0.05, 14), "#c83a4a", 0, 0, 0.3, 0.02]]) },
    eyes("#3ad8ff", 0.44, 0.5, 0.18), ...staff("#ffcf4a", "#3ad8ff", true),
  ], attack: "Spellcast_Shoot" }),
  queen: () => ({ key: "queen", model: "mage", tall: 1.85, broad: 0.95, dye: { "0,0": "#b8a088", "0,1": "#3aa8a0", "1,1": "#ffcf4a", "2,1": "#2a6a6a", "5,0": "#ffe08a", "3,0": "#ffcf4a", "4,0": "#2a4a5a", "7,1": "#ffcf4a", "1,0": "#141018" }, pieces: [
    { bone: "head", shape: lump("queenhair", () => [[ball(0.5, 1), "#141018", 0, 0, 0.56, -0.12, 0, 0, 0, 1.15, 1.05, 1], ...[-1, 1].map((s) => [box(0.22, 0.95, 0.4), "#1c1624", 0, s * 0.5, 0.16, -0.04, 0, 0, s * 0.06] as Lumps[number]), [new THREE.TorusGeometry(0.52, 0.06, 5, 16), "#ffcf4a", 0, 0, 0.74, -0.02, 1.45], [rod(0.3, 0.42, 0.42, 10), "#2c4a9a", 0, 0, 1.18, -0.1, -0.25], [rod(0.33, 0.33, 0.08, 10), "#ffcf4a", 0, 0, 1.36, -0.15, -0.25]]) },
    eyes("#ff8ac4", 0.44, 0.5, 0.17), ...staff("#ffcf4a", "#ff8ac4", false),
  ], attack: "Spellcast_Shoot" }),
  // Bodies of the seven realms, worn by whoever asks for them in content/realms.ts.
  slime: () => beast("slime", "slime", 1.1, { Body: "#8a8a9a", Eyes: "#ffffff" }, { broad: 1.15 }),
  scaffold: () => thing("scaffold", 2.1, "waddle", lump("scaffold", () => [
    ...[-1, 1].flatMap((x) => [-1, 1].map((z) => [box(0.12, 2.1, 0.12), "#b08a58", 0, x * 0.5, 1.05, z * 0.36, 0, 0, x * 0.05] as Lumps[number])), ...[0.5, 1.1, 1.7].flatMap((y, i) => [[box(1.2, 0.08, 0.9), "#8a6a40", 0, 0, y, 0], [box(1.2, 0.07, 0.06), "#c8a878", 0, 0, y + 0.3, 0.38, 0, 0, i % 2 ? 0.45 : -0.45]] as Lumps),
    [box(0.5, 0.4, 0.44), "#d8c8a8", 0, 0, 2.1, 0.1], [box(0.62, 0.1, 0.56), "#c83a3a", 0, 0, 2.34, 0.1], [box(0.14, 0.9, 0.14), "#b08a58", 0, 0.78, 1.3, 0.1, 0.5, 0, 0.4], [box(0.14, 0.9, 0.14), "#b08a58", 0, -0.78, 1.3, 0.1, 0.5, 0, -0.4], [box(0.36, 0.3, 0.3), "#6a6a74", 0, 1, 0.94, 0.34],
  ]), lump("scaffoldeyes", () => [-1, 1].map((s) => [box(0.1, 0.1, 0.04), "#ffd84a", 0, s * 0.12, 2.12, 0.34] as Lumps[number]))),
  heart: () => thing("heart", 2.2, "float", lump("heart", () => [[ball(0.62, 2), "#a81c34", 0, -0.3, 1.2, 0], [ball(0.6, 2), "#981830", 0, 0.32, 1.16, 0], [cone(0.82, 1.2, 9), "#a01a30", 0, 0, 0.6, 0, 3.14, 0, 0.08], ...[[-0.3, 1.9, 0.3], [0.1, 2.05, -0.1], [0.42, 1.85, -0.45]].map(([x, y, r]) => [rod(0.12, 0.16, 0.6, 8), "#d85a60", 0, x, y, 0, 0, 0, r] as Lumps[number]), ...Array.from({ length: 6 }, (_, i) => [rod(0.03, 0.05, 0.9, 5), "#4a0c1c", 0, Math.sin(i * 1.1) * 0.5, 0.95, 0.42 + Math.cos(i) * 0.12, 0.2, 0, Math.sin(i * 2) * 0.7] as Lumps[number])]), lump("heartglow", () => [[ball(0.16, 1), "#ffb09a", 0, -0.24, 1.24, 0.54], [ball(0.16, 1), "#ffb09a", 0, 0.26, 1.24, 0.54], [box(0.4, 0.06, 0.05), "#ffb09a", 0, 0, 0.92, 0.56]])),
  mech: () => ({ key: "mech", model: "barbarian", tall: 2.5, broad: 1.3, dye: whole("#5a6a7a", "#3a4450"), pieces: [
    { bone: "chest", shape: lump("mechbody", () => [[box(1.3, 0.8, 0.9), "#6a7a8a", 0, 0, 0.32, 0], [box(0.5, 0.44, 0.5), "#c8963a", 0, 0.86, 0.6, 0], [box(0.5, 0.44, 0.5), "#c8963a", 0, -0.86, 0.6, 0], [rod(0.12, 0.12, 0.9, 8), "#3a4450", 0, 0.86, 0.9, 0.2, 1.4], [rod(0.12, 0.12, 0.9, 8), "#3a4450", 0, -0.86, 0.9, 0.2, 1.4], [rod(0.1, 0.14, 0.7, 7), "#4a4a54", 0, 0.3, 0.9, -0.44], [rod(0.1, 0.14, 0.7, 7), "#4a4a54", 0, -0.3, 0.9, -0.44]]) },
    { bone: "head", shape: lump("mechhead", () => [[box(0.95, 0.62, 0.85), "#5a6a7a", 0, 0, 0.45, 0], [box(0.75, 0.16, 0.1), "#1c2028", 0, 0, 0.5, 0.44]]) }, { bone: "head", glow: true, shape: lump("mechvisor", () => [[box(0.3, 0.09, 0.05), "#ff8a3a", 0, 0, 0.5, 0.5]]) }, { bone: "chest", glow: true, shape: lump("mechcore", () => [[rod(0.16, 0.16, 0.06, 12), "#7ae0ff", 0, 0, 0.36, 0.47, 1.571]]) },
  ], attack: "2H_Melee_Attack_Chop" }),
  gearling: () => thing("gearling", 1.15, "roll", lump("gearling", () => [[rod(0.5, 0.5, 0.3, 16), "#c8963a", 0, 0, 0.62, 0, 1.571], ...Array.from({ length: 10 }, (_, i) => { const a = i * 0.628; return [box(0.18, 0.2, 0.28), "#a87430", 0, Math.cos(a) * 0.54, 0.62 + Math.sin(a) * 0.54, 0, 0, 0, a] as Lumps[number]; }), [rod(0.2, 0.2, 0.4, 12), "#5a3a18", 0, 0, 0.62, 0, 1.571]]), lump("gearlingeye", () => [[rod(0.13, 0.13, 0.05, 12), "#7ae0ff", 0, 0, 0.62, 0.21, 1.571]])),
  jelly: () => thing("jelly", 1.9, "float", lump("jelly", () => [[new THREE.SphereGeometry(0.62, 14, 8, 0, 6.3, 0, 1.65), "#b0a0ff", 0, 0, 1.2, 0, 0, 0, 0, 1, 0.9, 1], [rod(0.6, 0.5, 0.12, 14), "#8a7ae0", 0, 0, 1.14, 0], ...Array.from({ length: 8 }, (_, i) => [rod(0.05, 0.015, 0.9 + (i % 3) * 0.2, 5), i % 2 ? "#c8c0ff" : "#8a7ae0", 0, Math.sin(i * 0.785) * 0.42, 0.62, Math.cos(i * 0.785) * 0.42, Math.cos(i * 0.785) * 0.15, 0, -Math.sin(i * 0.785) * 0.15] as Lumps[number])]), lump("jellyglow", () => [[ball(0.26, 1), "#8affe8", 0, 0, 1.3, 0.34], ...[-1, 1].map((s) => [ball(0.07, 1), "#ffffff", 0, s * 0.2, 1.24, 0.58] as Lumps[number])])),
  whale: () => thing("whale", 2.1, "float", lump("whale", () => [[ball(0.95, 2), "#4a7ab0", 0, 0, 1, 0.1, 0, 0, 0, 0.95, 0.8, 1.5], [ball(0.8, 2), "#d8e8f4", 0, 0, 0.78, 0.34, 0, 0, 0, 0.92, 0.66, 1.4], [cone(0.5, 1.5, 9), "#4a7ab0", 0, 0, 1.1, -1.7, -1.7], ...[-1, 1].flatMap((s) => [[box(0.95, 0.08, 0.45), "#3a6a9a", 0, s * 0.45, 1.3, -2.4, 0, s * 0.5, s * 0.12], [box(1.1, 0.09, 0.42), "#3a6a9a", 0, s * 1.15, 0.62, 0.35, 0, s * 0.45, s * -0.35], [ball(0.08, 1), "#101820", 0, s * 0.74, 1.02, 1.02]] as Lumps)]), lump("whalespout", () => [0, 1, 2, 3, 4].map((i) => [ball(0.11 + (i % 2) * 0.04, 1), "#d8f8ff", 0, Math.sin(i * 1.3) * 0.26, 1.95 + i * 0.13, 0.2 + Math.cos(i * 1.3) * 0.2] as Lumps[number]))),
  bigcap: () => thing("bigcap", 1.35, "waddle", lump("bigcap", () => [[rod(0.3, 0.42, 0.8, 10), "#e0d8e8", 0, 0, 0.46, 0], [new THREE.SphereGeometry(0.86, 16, 9, 0, 6.3, 0, 1.6), "#a03a8a", 0, 0, 0.78, 0, 0, 0, 0, 1, 0.78, 1], ...[-1, 1].map((s) => [ball(0.13, 1), "#e0d8e8", 0, s * 0.42, 0.4, 0.2] as Lumps[number]), ...[-1, 1].map((s) => [ball(0.06, 1), "#1c1020", 0, s * 0.14, 0.56, 0.36] as Lumps[number]), [box(0.2, 0.05, 0.04), "#1c1020", 0, 0, 0.42, 0.38]]), lump("bigcapglow", () => Array.from({ length: 9 }, (_, i) => { const [a, b] = [i * 2.4, 0.35 + (i % 3) * 0.32]; return [ball(0.1 + (i % 2) * 0.04, 1), "#8affc0", 0, Math.sin(a) * Math.sin(b) * 0.86, 0.78 + Math.cos(b) * 0.67, Math.cos(a) * Math.sin(b) * 0.86] as Lumps[number]; }))),
  ledger: () => thing("ledger", 1.7, "float", lump("ledger", () => [...[-1, 1].flatMap((s) => [[box(0.8, 0.1, 1.05), "#8a2a1c", 0, s * 0.4, 0.95 + 0.16, 0, 0, 0, s * 0.42], [box(0.72, 0.16, 0.95), "#f0e4cc", 0, s * 0.38, 1.24, 0, 0, 0, s * 0.42]] as Lumps), ...Array.from({ length: 10 }, (_, i) => [cone(0.055, 0.26, 4), "#ffffff", 0, (i < 5 ? -1 : 1) * 0.12, 1.28, -0.4 + (i % 5) * 0.2, 0, 0, (i < 5 ? 1 : -1) * 0.5] as Lumps[number]), [box(0.12, 0.7, 0.04), "#c82a2a", 0, 0.1, 0.7, 0.5]]), lump("ledgereyes", () => [-1, 1].map((s) => [ball(0.1, 1), "#ffb03a", 0, s * 0.42, 1.44, 0.3] as Lumps[number]))),
  scales: () => thing("scales", 2.2, "waddle", lump("scales", () => [[rod(0.46, 0.6, 0.24, 10), "#8a6a2c", 0, 0, 0.12, 0], [rod(0.09, 0.14, 1.9, 8), "#c8a040", 0, 0, 1.1, 0], [box(2.2, 0.12, 0.16), "#d8b050", 0, 0, 2, 0, 0, 0, 0.14], ...[-1, 1].flatMap((s) => [[rod(0.42, 0.2, 0.14, 12), "#c8a040", 0, s * 1.02, 1.08 + s * 0.14, 0], ...[-1, 1].map((k) => [rod(0.015, 0.015, 0.85, 4), "#8a8a94", 0, s * 1.02 + k * 0.2, 1.52 + s * 0.14, 0, 0, 0, k * 0.42] as Lumps[number])] as Lumps), [ball(0.24, 1), "#f0e4cc", 0, 0, 2.2, 0.02]]), lump("scalesglow", () => [[cone(0.2, 0.5, 6), "#ff7a2a", 0, 1.02, 1.5, 0], [ball(0.16, 1), "#ffffff", 0, -1.02, 1.1, 0], ...[-1, 1].map((s) => [ball(0.06, 1), "#ff3a2a", 0, s * 0.1, 2.24, 0.24] as Lumps[number])])),
  darkstar: () => thing("darkstar", 1.6, "float", lump("darkstar", () => [[ball(0.58, 2), "#0c0816", 0, 0, 1, 0], ...Array.from({ length: 12 }, (_, i) => { const a = i * 0.5236; return [cone(0.13, i % 2 ? 0.7 : 0.45, 4), "#241a3a", 0, Math.cos(a) * 0.78, 1 + Math.sin(a) * 0.78, 0, 0, 0, a - 1.571] as Lumps[number]; })]), lump("darkstarrim", () => [[new THREE.TorusGeometry(0.62, 0.045, 6, 28), "#ffb03a", 0, 0, 1, 0], ...[-1, 1].map((s) => [box(0.16, 0.05, 0.05), "#ffb03a", 0, s * 0.2, 1.06, 0.55, 0, 0, s * 0.3] as Lumps[number])])),
};
const snout = (skin: string): Piece => ({ bone: "head", shape: lump(`snout${skin}`, () => [[box(0.46, 0.36, 0.42), skin, 0, 0, 0.28, 0.52], [box(0.5, 0.16, 0.2), dim(skin, 1.3), 0, 0, 0.2, 0.7], ...[-1, 1].map((s) => [ball(0.045, 0), "#140c08", 0, s * 0.12, 0.26, 0.8] as Lumps[number]), [ringed(0.1, 0.025), "#d8a83c", 0, 0, 0.1, 0.8], ...[-1, 1].map((s) => [cone(0.12, 0.4, 4), dim(skin, 0.9), 0, s * 0.62, 0.62, -0.02, 0, 0, s * -1.5, 1, 1, 0.5] as Lumps[number])]) });
const scarab = (shell: string, dark: string, light: string): Lumps => [
  [ball(0.55, 2), shell, 0, 0, 0.42, -0.1, 0, 0, 0, 1, 0.72, 1.25], [ball(0.34, 1), dark, 0, 0, 0.36, 0.62, 0, 0, 0, 1.15, 0.8, 0.8], [box(0.035, 0.06, 1.1), dark, 0, 0, 0.8, -0.14], [ball(0.1, 1), light, 0, 0, 0.78, 0.22], ...[-1, 1].flatMap((s) => [[cone(0.07, 0.46, 5), dark, 0, s * 0.14, 0.42, 0.98, 1.3, 0, 0], [ball(0.06, 0), light, 0, s * 0.2, 0.5, 0.86], ...[0, 1, 2].flatMap((i) => [[rod(0.045, 0.045, 0.42, 5), dark, 0, s * 0.66, 0.3, 0.34 - i * 0.4, 0, 0, s * 1.1], [cone(0.045, 0.36, 5), dark, 0, s * 0.9, 0.14, 0.34 - i * 0.4, 3.14, 0, s * 0.35]] as Lumps)] as Lumps),
];

/** A still thing in the colours of another: light and dark stay where they were. */
const recoloured = (id: string, shape: THREE.BufferGeometry, [body, light]: [string, string]): THREE.BufferGeometry => once(`re${id}`, () => {
  const out = shape.clone();
  const color = out.attributes.color.clone() as THREE.BufferAttribute;
  const [a, b] = [tone(body), tone(light)];
  for (let i = 0; i < color.count; i += 1) {
    const l = color.getX(i) * 0.3 + color.getY(i) * 0.59 + color.getZ(i) * 0.11;
    const [to, k] = l > 0.45 ? [b, 0.45] : [a, 0.7];
    const deep = 0.45 + l * 1.5;
    color.setXYZ(i, color.getX(i) * (1 - k) + to.r * deep * k, color.getY(i) * (1 - k) + to.g * deep * k, color.getZ(i) * (1 - k) + to.b * deep * k);
  }
  out.setAttribute("color", color);
  return out;
});

/** Those from the other side: the same bodies in violet light. */
const ECHO: Record<string, string> = { echo_bronze_scarab: "bronze_scarab" };
const plans = new Map<string, Plan | null>();
/** Who already has something better on the head than a crown. */
const REGAL = new Set(["pharaoh", "queen"]);
const HEADED = new Set(["knight", "barbarian", "mage", "rogue", "hooded", "boneguard", "bonemage", "bonethief"]);
export function monsterPlan(id: string): Plan | null {
  const known = plans.get(id);
  if (known !== undefined) return known;
  // Whoever has a body of its own is made as it is; the rest wear that of their kind, in their colours.
  const lord = PLANS[id] && !lordById(id) ? undefined : lookById(id);
  const base = lord ? lord.as ?? lord.of : id.startsWith("echo_") ? (ECHO[id] ?? id.slice(5)) : id;
  const maker = PLANS[base];
  let plan = maker ? maker() : null;
  if (plan && lord) {
    // The same body, larger, in the colours of the lord, and a crown where there is a head for it.
    const { dye, still } = plan;
    const boss = Boolean(lordById(id) || MONSTERS[id]?.boss);
    plan = { ...plan, key: id, tall: plan.tall * lord.size, ...(still ? { still: recoloured(id, still, lord.colors) } : {}), dye: dye && Object.fromEntries(Object.entries(dye).map(([part, color], i) => [part, mix(color, i % 3 === 2 && !boss ? lord.colors[1] : lord.colors[0], boss ? 0.55 : 0.68)])), pieces: [...(plan.pieces ?? []), ...(plan.model && HEADED.has(plan.model) && !REGAL.has(base) ? [boss ? crown(lord.colors[1], 1.06) : eyes(lord.colors[1], 0.5, 0.5)] : [])] };
  } else if (plan && base !== id) plan = { ...plan, key: id, ghost: "#b088ff" };
  plans.set(id, plan);
  return plan;
}
export { held };
