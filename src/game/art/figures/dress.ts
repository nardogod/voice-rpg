import { blend, Figure, ramp, tint, type Ramp } from "./brush";
import { ASH, BLACK_HAIR, BROWN_HAIR, FAIR, person, RUST, type Look, type Way } from "./folk";
import type { BranchId, EquipmentState, ItemDef } from "../../types";

export type Pose = "idle" | "breathe" | "stepA" | "stepB" | "swing0" | "swing1" | "swing2" | "swing3";
/** Who is under the gear. Nothing here touches the rules. */
export interface Body { branch?: BranchId; girl?: boolean; skin?: Ramp; hair?: Ramp; beard?: boolean; /** The way the weapon is held. */ hold?: "shield" | "great" | "dual"; /** How far the weapon is forged: only the light on it. */ shine?: number }

export const MIDDLE = 32;
export const FLOOR = 56;

/** Every calling has its own head, so four friends in the same armour can still be told apart. */
const HEADS: Record<BranchId, { boy: Ramp; girl: Ramp; beard?: boolean; heavy?: boolean; paint?: boolean }> = {
  guardian: { boy: BROWN_HAIR, girl: FAIR, beard: true },
  berserker: { boy: RUST, girl: ASH, beard: true, heavy: true, paint: true },
  elemental: { boy: BLACK_HAIR, girl: ramp("1c0c2c 442058 743c8c a868bc dcaCe8"), beard: true },
  curse: { boy: ASH, girl: BLACK_HAIR },
  classic: { boy: FAIR, girl: RUST },
  naturalist: { boy: ramp("1c1808 4c4420 7c7034 aca058 d8d090"), girl: BROWN_HAIR, beard: true },
  assassin: { boy: BLACK_HAIR, girl: ramp("280814 641830 a03048 d06068 f4a8a0") },
  hunter: { boy: BROWN_HAIR, girl: ramp("240c08 6c2c14 a85024 d08044 f0b880") },
};
/** One colour for each mastered craft; the last is the Max Cape, trimmed in gold. */
const CAPES = ["#6b5a4a", "#4f7a4a", "#3f6fa8", "#7a4a9a", "#a8364a", "#2f2648"].map((c) => tint(c, 0.12));
const SHIRT = ramp("38302a 6c6054 9c9080 c4b8a4 e8e0d0");
const TROUSERS = ramp("201812 4c3a2c 7a6048 a48868 ccb494");
const BAREFOOT = ramp("4a2a24 94603f c08a62 dcae84 f0d0a8");

const dye = new Map<string, Ramp>();
const cloth = (color: string, mute = 0.14): Ramp => { let r = dye.get(color + mute); if (!r) dye.set(color + mute, (r = tint(color, mute))); return r; };
const main = (item: ItemDef) => cloth(item.visual.palette.primary);
const second = (item: ItemDef) => cloth(item.visual.palette.secondary);
const gem = (item: ItemDef) => cloth(item.visual.palette.accent, 0);
const hex = (color: string) => parseInt(color.slice(1), 16);
const TOOLS = { sword: "sword", axe: "axe", club: "club", mace: "mace", wand: "wand", rod: "crook", dagger: "dagger", spear: "spear", bow: "bow" } as const;

export function lookOf(gear: EquipmentState, body: Body = {}, cape = 0): Look {
  const { head, armor, legs, boots, weapon, shield, amulet } = gear;
  const face = HEADS[body.branch ?? "guardian"];
  const girl = body.girl ?? false;
  const hooded = head && (head.make === "leather" || /hood/.test(head.id));
  const look: Look = {
    girl, ...(body.skin ? { skin: body.skin } : {}), hair: body.hair ?? (girl ? face.girl : face.boy), beard: !girl && (body.beard ?? face.beard ?? false), heavy: !girl && face.heavy, paint: face.paint, skin: body.skin,
    cloth: armor ? (armor.make === "plate" ? second(armor) : main(armor)) : SHIRT, trim: armor ? (armor.visual.shape === "robe" ? gem(armor) : armor.make === "plate" ? gem(armor) : second(armor)) : TROUSERS,
    torso: !armor ? "tunic" : armor.visual.shape === "robe" ? "robe" : armor.make === "plate" ? "plate" : "tunic",
    metal: armor?.make === "plate" ? main(armor) : undefined, legs: legs ? main(legs) : TROUSERS, greaves: legs?.make === "plate" ? main(legs) : undefined, boots: boots ? main(boots) : BAREFOOT,
    head: !head ? "bare" : /crown/.test(head.id) ? "crown" : head.visual.shape === "hat" ? "hat" : hooded ? "hood" : "helm",
    soft: head?.id.startsWith("leather_helmet"), hat: head ? main(head) : undefined, helmet: head ? main(head) : undefined, crest: head ? gem(head) : undefined,
    cape: cape > 0 ? CAPES[Math.min(cape, CAPES.length) - 1] : undefined, charm: amulet ? hex(amulet.visual.palette.primary) : undefined,
  };
  if (weapon) {
    const kind = weapon.visual.shape === "mace" ? "mace" : (weapon.weaponFamily ?? "sword");
    look.tool = TOOLS[kind as keyof typeof TOOLS] ?? "sword";
    const level = weapon.minLevel ?? 1;
    look.size = 0.68 + Math.min(1, level / 27) * 0.26;
    [look.blade, look.guard, look.grip, look.orb] = [main(weapon), gem(weapon), second(weapon), gem(weapon)];
    if (look.tool === "bow") [look.grip, look.guard] = [main(weapon), second(weapon)];
    if (look.tool === "wand" || look.tool === "crook") look.grip = blend(main(weapon)[2], second(weapon)[2], 0.5) === main(weapon)[2] ? main(weapon) : second(weapon);
    if (look.tool === "crook") look.grip = main(weapon);
    // From level 12 on a weapon carries lights of its own colour, so a rare one is seen from afar.
    if (level >= 12) look.gleam = hex(weapon.visual.palette.accent);
  }
  if (shield) [look.shield, look.board, look.rim, look.boss, look.round, look.spikes] = [true, main(shield), second(shield), gem(shield), shield.visual.shape === "buckler" || /buckler|drum|scarab|wooden/.test(shield.id), shield.visual.shape === "thorn_shield"];
  return look;
}

const POSES: Record<Pose, [step: number, breath: number, swing: number]> = { idle: [0, 0, -1], breathe: [0, 1, -1], stepA: [1, 0, -1], stepB: [3, 0, -1], swing0: [0, 0, 0.05], swing1: [0, 0, 0.4], swing2: [0, 0, 0.75], swing3: [0, 0, 1] };

export function dressed(gear: EquipmentState, way: Way, pose: Pose, cape = 0, body?: Body): Figure {
  const [step, breath, swing] = POSES[pose];
  // Spears and staves stand on the ground: they thrust by leaning in, which the painter does.
  const long = gear.weapon && ["rod", "spear", "bow"].includes(gear.weapon.weaponFamily ?? "");
  const figure = person(lookOf(gear, body, cape), way, step, breath, long ? -1 : swing);
  return figure.fit(MIDDLE, FLOOR);
}
