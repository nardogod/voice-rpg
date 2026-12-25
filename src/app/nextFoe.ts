import { nextInLine } from "../game/combat/area";
import { startCombatTurn } from "../game/combat/combat";
import { effectsAtStart } from "../game/combat/vocations";
import { MONSTERS } from "../game/content/data";
import type { GameState, Lang } from "../game/types";

/** After every step of a fight: when the monster fell and others were hurt, the fight goes on with the next one. */
export function goOn(before: GameState, after: GameState, lang: Lang): { state: GameState; line: string } {
  const { state, foe } = nextInLine(before, after);
  if (!foe) return { state, line: "" };
  const name = lang === "pt" ? MONSTERS[foe.templateId].namePt : MONSTERS[foe.templateId].name;
  const line = lang === "pt" ? `${name} continua a luta (HP ${foe.hp}/${foe.maxHp})!` : `${name} fights on (HP ${foe.hp}/${foe.maxHp})!`;
  return {
    line,
    state: { ...state, combatTurn: startCombatTurn(Boolean(before.combatTurn?.autoAttack), state.player), effects: effectsAtStart(state.effects), logs: [{ id: state.nextLogId, kind: "combat" as const, text: line }, ...state.logs].slice(0, 30), nextLogId: state.nextLogId + 1 },
  };
}
