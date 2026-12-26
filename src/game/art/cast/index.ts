import { lookOf, type Body, type Pose } from "../figures/dress";
import { lens } from "../lens";
import { wholeCanvas } from "../sprite";
import type { Direction, EquipmentState } from "../../types";
import { orc, wolf } from "./beasts";
import { OUT, type Carve } from "./carve";
import { grown } from "./hero";
import { maren } from "./maren";

/** The grown-up look, one character at a time: whoever is not here yet keeps the old drawing. Only the 2.5D picture asks. */
const picture = (carve: Carve, eyes = false): HTMLCanvasElement => wholeCanvas(carve.finish(eyes), 48 * OUT);
const POSES: Record<Pose, [step: number, breath: number, swing: number]> = { idle: [0, 0, -1], breathe: [0, 1, -1], stepA: [1, 0, -1], stepB: [3, 0, -1], swing0: [0, 0, 0.05], swing1: [0, 0, 0.4], swing2: [0, 0, 0.75], swing3: [0, 0, 1] };
const BEASTS: Record<string, (step: number, breath: number, west: boolean) => Carve> = { orc, wolf };

export const hasGrown = (branch: string | undefined): boolean => lens.deep && branch === "guardian";
export const grownHero = (gear: EquipmentState, way: Direction, pose: Pose, cape: number, body: Body): HTMLCanvasElement => { const [step, breath, swing] = POSES[pose]; return picture(grown(lookOf(gear, body, cape), way, step, breath, swing, body.branch)); };
export const grownNpc = (id: string, frame: number): HTMLCanvasElement | null => (lens.deep && id === "maren" ? picture(maren(frame % 2)) : null);
/** Frames 0 and 1 stand, 2 and 3 walk. */
export const grownBeast = (id: string, frame: number, west: boolean, eyes = false): HTMLCanvasElement | null => { const paint = lens.deep ? BEASTS[id] : undefined; return paint ? picture(paint([0, 0, 1, 3][frame % 4], frame === 1 ? 1 : 0, west), eyes) : null; };
