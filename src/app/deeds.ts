import { deedOf, thingBeside } from "../game/adventure/mysteries";
import { fighting } from "../game/battle/state";
import { MONSTERS } from "../game/content/data";
import { carcassNear } from "../game/player/carcass";
import type { GameAction, GameState, Lang } from "../game/types";

/** What the space bar does now, when there is something at hand and nobody to fight: a hide to take, a stone to read. */
export function handDeed(state: GameState): GameAction | null {
  if (state.activeMonsterUid || state.player.dead || fighting(state)) return null;
  const body = carcassNear(state.player);
  if (body) return { type: "flay", uid: body.uid };
  const thing = thingBeside(state.player);
  return thing ? { type: "touch", at: { x: thing.x, y: thing.y } } : null;
}
export function deedText(state: GameState, lang: Lang): string {
  const deed = handDeed(state);
  if (deed?.type === "flay") { const tpl = MONSTERS[carcassNear(state.player)!.templateId]; return lang === "pt" ? `Esfolar ${tpl.namePt}` : `Skin the ${tpl.name}`; }
  const thing = thingBeside(state.player);
  return thing ? deedOf(state.player, thing, lang) : "";
}
