import { KIN_OF } from "../../content/depths";
import { ECHO_OF } from "../../content/creatures4";
import type { Direction, EquipmentState } from "../../types";
import { CREATURES } from "../figures/creatures";
import { lookOf, type Body, type Pose } from "../figures/dress";
import type { Orcish } from "./beasts";
import type { Order } from "./paint";
import { cutOf } from "./record";
import { sit, type Sitting } from "./studio";
import { FUR, SHEET } from "./stuff";

export { cast } from "./studio";

const POSES: Record<Pose, [step: number, breath: number, swing: number]> = { idle: [0, 0, -1], breathe: [0, 1, -1], stepA: [1, 0, -1], stepB: [3, 0, -1], swing0: [0, 0, 0.05], swing1: [0, 0, 0.4], swing2: [0, 0, 0.75], swing3: [0, 0, 1] };

export function heroSitting(gear: EquipmentState, way: Direction, pose: Pose, cape = 0, body: Body = {}, wash?: "ghost"): Sitting {
  const { head, armor, legs, boots, shield, weapon, amulet } = gear;
  const who = `hero|${[head, armor, legs, boots, shield, weapon, amulet].map((item) => (item ? `${item.id}${item.visual.palette.primary}` : "")).join("|")}|${cape}|${body.branch ?? ""}|${body.girl ? "f" : "m"}${body.beard ?? ""}${body.skin?.[2] ?? ""}${wash ?? ""}`;
  return {
    who, key: `${who}|${way}|${pose}`,
    order: () => { const [step, breath, swing] = POSES[pose]; return { kind: "hero", look: lookOf(gear, body, cape), way, step, breath, swing, branch: body.branch, wash }; },
  };
}
const warmed = new Set<string>();
/** Whoever is played moves in every way sooner or later: the poses are carved while nothing else is asked for. */
export function warm(gear: EquipmentState, worn: number, body: Body): void {
  const cape = worn % 10;
  const { who } = heroSitting(gear, "south", "idle", cape, body);
  if (warmed.has(who)) return;
  warmed.add(who);
  for (const way of ["south", "east", "west", "north"] as const) for (const pose of ["idle", "stepA", "stepB", "swing0", "swing1", "swing2", "swing3", "breathe"] as const) sit(heroSitting(gear, way, pose, cape, body), false);
}

const ORCS: Record<string, Orcish> = {
  orc: {}, orc_spearman: { tool: "spear", rag: "#4e4a36" }, orc_shaman: { tool: "staff", skin: "#4f6650", rag: "#41355a", paint: "#c9ccc0" }, orc_berserker: { skin: "#7a7644", rag: "#6e2420", paint: "#8e2420" }, orc_warlord: { skin: "#4c5e45", rag: "#5e1e1c", plate: true, crown: true, big: 1 },
};
/** Frames 0 and 1 stand, 2 and 3 walk. */
export function beastSitting(id: string, frame: number, west: boolean, eyes = false): Sitting {
  const own = ECHO_OF[id] ?? KIN_OF[id] ?? id;
  const wash = ECHO_OF[id] ? ("beyond" as const) : undefined;
  const [step, breath] = [[0, 0, 1, 3][frame % 4], frame === 1 ? 1 : 0];
  const order = (): Order => {
    if (ORCS[own]) return { kind: "orc", step, breath, west: wash ? !west : west, look: ORCS[own], eyes, wash };
    if (own === "wolf") return { kind: "wolf", step, breath, west: wash ? !west : west, eyes, wash };
    const art = CREATURES[own] ?? CREATURES.rat;
    const flip = (art.west ? !west : west) !== Boolean(wash);
    const cut = (s: number, b: number) => cutOf(() => art.draw(s, b), art.cx, art.foot, flip, FUR[own] ?? "skin", SHEET[own] ?? "cloth");
    let made = cut(step, breath);
    // Some have a single step: they go back to standing between one and the next.
    if (step === 3 && JSON.stringify(made.strokes) === JSON.stringify(cut(1, 0).strokes)) made = cut(0, 0);
    return { kind: "cut", cut: made, eyes, wash };
  };
  return { who: `beast|${id}|${west}|${eyes}`, key: `beast|${id}|${west}|${eyes}|${frame % 4}`, order };
}
export const marenSitting = (frame: number): Sitting => ({ who: "maren", key: `maren|${frame % 2}`, order: () => ({ kind: "maren", breath: frame % 2 }) });
