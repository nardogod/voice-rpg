import type { Direction, EquipmentState } from "../types";
import { creature } from "./figures/creatures";
import { dressed, type Body, type Pose } from "./figures/dress";
import { Figure } from "./figures/brush";
import { figureCanvas } from "./sprite";
import { lens } from "./lens";
import { grownBeast, grownHero, hasGrown } from "./cast";

export type { Body, Pose };

const characters = new Map<string, HTMLCanvasElement>();
export function characterSprite(equipment: EquipmentState, facing: Direction, pose: Pose, cape = 0, body: Body = {}): HTMLCanvasElement {
  const { head, armor, legs, boots, shield, weapon, amulet } = equipment;
  const key = [head, armor, legs, boots, shield, weapon, amulet].map((item) => item?.id ?? "").join("|") + `|${facing}|${pose}|${cape}|${body.branch ?? ""}|${body.girl ? "f" : "m"}|${lens.deep}`;
  let sprite = characters.get(key);
  if (!sprite) {
    if (characters.size > 400) characters.clear();
    characters.set(key, (sprite = hasGrown(body.branch) ? grownHero(equipment, facing, pose, cape, body) : figureCanvas(dressed(equipment, facing, pose, cape, body))));
  }
  return sprite;
}

const monsters = new Map<string, HTMLCanvasElement>();
/** Frames 0 and 1 stand, 2 and 3 walk. Other players' clients can announce unknown monsters; those are drawn as a rat. */
export function monsterSprite(templateId: string, frame: number, facingWest: boolean): HTMLCanvasElement {
  const key = `${templateId}|${frame}|${facingWest}|${lens.deep}`;
  let sprite = monsters.get(key);
  if (!sprite) monsters.set(key, (sprite = grownBeast(templateId, frame, facingWest) ?? figureCanvas(creature(templateId, frame, facingWest))));
  return sprite;
}

/** Only the eyes, in the same place as on the full picture: what shows of a monster in the dark. */
export function monsterEyes(templateId: string, frame: number, facingWest: boolean): HTMLCanvasElement {
  const key = `eyes|${templateId}|${frame}|${facingWest}|${lens.deep}`;
  let sprite = monsters.get(key);
  if (!sprite && (sprite = grownBeast(templateId, frame, facingWest, true) ?? undefined)) monsters.set(key, sprite);
  if (!sprite) {
    const { w, h, eyes } = creature(templateId, frame, facingWest);
    const only = new Figure(w, h);
    for (const { x, y, color } of eyes) only.dot(x, y, color);
    monsters.set(key, (sprite = figureCanvas(only)));
  }
  return sprite;
}
