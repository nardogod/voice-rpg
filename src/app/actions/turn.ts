import { startCombatTurn } from "../../game/combat/combat";
import { playBlockedSfx } from "../../game/audio/sfx";
import type { GameState } from "../../game/types";
import type { ActionContext } from "./context";

/** Ending a turn and stopping the automatic attack. */
export function stopAuto(ctx: ActionContext): GameState {
  const { curLang, prev, addLog } = ctx;

  const msg =
    curLang === "pt" ? "Ações automáticas interrompidas." : "Automatic actions stopped.";
  ctx.spoken = msg;
  const { dig: _dig, ...player } = prev.player;
  return {
    ...prev,
    player,
    combatTurn: prev.combatTurn ? { ...prev.combatTurn, autoAttack: false } : null,
    logs: addLog(prev.logs, "system", msg),
    nextLogId: ctx.logId,
  };
}

export function endTurn(ctx: ActionContext): GameState {
  const { activeMonster, curLang, prev, addLog, queueSfx } = ctx;
  const { scheduleCounterattack } = ctx.app;

  if (!activeMonster) {
    const msg = curLang === "pt" ? "Você não está em combate." : "You are not in combat.";
    ctx.spoken = msg;
    return { ...prev, logs: addLog(prev.logs, "system", msg), nextLogId: ctx.logId };
  }
  const turn = prev.combatTurn ?? startCombatTurn(false, prev.player);
  if (turn.waitingCounter) {
    const msg =
      curLang === "pt" ? "Aguarde o contra-ataque do monstro." : "Wait for the monster counterattack.";
    ctx.spoken = msg;
    queueSfx(playBlockedSfx);
    return { ...prev, logs: addLog(prev.logs, "blocked", msg), nextLogId: ctx.logId };
  }
  scheduleCounterattack(activeMonster.uid, curLang);
  const msg = curLang === "pt" ? "Você encerrou o turno." : "You ended your turn.";
  ctx.spoken = msg;
  return {
    ...prev,
    combatTurn: { ...turn, actionsLeft: 0, waitingCounter: true },
    logs: addLog(prev.logs, "combat", msg),
    nextLogId: ctx.logId,
  };
}
