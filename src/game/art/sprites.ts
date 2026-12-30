import type { Direction, EquipmentState } from "../types";
import { creature } from "./figures/creatures";
import { dressed, type Body, type Pose } from "./figures/dress";
import { Figure } from "./figures/brush";
import { figureCanvas } from "./sprite";
import { beastSitting, cast, heroSitting } from "./cast";
import { sit } from "./cast/studio";

export type { Body, Pose };

const characters = new Map<string, HTMLCanvasElement>();
export function characterSprite(equipment: EquipmentState, facing: Direction, pose: Pose, worn = 0, body: Body = {}): HTMLCanvasElement {
  const cape = worn % 10;
  if (cast.on) return sit(heroSitting(equipment, facing, pose, cape, body));
  const { head, armor, legs, boots, shield, weapon, amulet } = equipment;
  const key = [head, armor, legs, boots, shield, weapon, amulet].map((item) => item?.id ?? "").join("|") + `|${facing}|${pose}|${cape}|${body.branch ?? ""}|${body.girl ? "f" : "m"}${body.skin?.[2] ?? ""}`;
  let sprite = characters.get(key);
  if (!sprite) {
    if (characters.size > 400) characters.clear();
    characters.set(key, (sprite = figureCanvas(dressed(equipment, facing, pose, cape, body))));
  }
  return sprite;
}

const monsters = new Map<string, HTMLCanvasElement>();
/** Frames 0 and 1 stand, 2 and 3 walk. Other players' clients can announce unknown monsters; those are drawn as a rat. */
export function monsterSprite(templateId: string, frame: number, facingWest: boolean): HTMLCanvasElement {
  if (cast.on) return sit(beastSitting(templateId, frame, facingWest));
  const key = `${templateId}|${frame}|${facingWest}`;
  let sprite = monsters.get(key);
  if (!sprite) monsters.set(key, (sprite = figureCanvas(creature(templateId, frame, facingWest))));
  return sprite;
}

/** Only the eyes, in the same place as on the full picture: what shows of a monster in the dark. */
export function monsterEyes(templateId: string, frame: number, facingWest: boolean): HTMLCanvasElement {
  if (cast.on) return sit(beastSitting(templateId, frame, facingWest, true));
  const key = `eyes|${templateId}|${frame}|${facingWest}`;
  let sprite = monsters.get(key);
  if (!sprite) {
    const { w, h, eyes } = creature(templateId, frame, facingWest);
    const only = new Figure(w, h);
    for (const { x, y, color } of eyes) only.dot(x, y, color);
    monsters.set(key, (sprite = figureCanvas(only)));
  }
  return sprite;
}
