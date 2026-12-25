import { homeOf } from "../../game/adventure/home";
import { dropRun } from "../../game/adventure/crawl";
import { choosePath } from "../../game/combat/paths";
import { choosePerk } from "../../game/player/mastery";
import { formatDeathReport } from "../../game/player/death";
import { recoverGravestone } from "../../game/player/gravestone";
import { playBlockedSfx, playHealSfx, playUiSfx } from "../../game/audio/sfx";
import type { GameState, PlayerState } from "../../game/types";
import { EMPTY_EFFECTS, switchClass } from "../../game/combat/vocations";
import type { ActionContext, ActionOf } from "./context";

/** Changing class, coming back to life and picking up a grave. */
export function switchVocation(ctx: ActionContext, action: ActionOf<"class_switch">): GameState {
  const { prev, curLang, queueSfx, addLog } = ctx;

  const result = switchClass(prev, action.vocation, action.branch, curLang);
  ctx.spoken = result.message;
  queueSfx(result.ok ? playUiSfx : playBlockedSfx);
  return {
    ...result.state,
    logs: addLog(prev.logs, result.ok ? "system" : "blocked", result.message),
    nextLogId: ctx.logId,
  };
}

export function refuse(ctx: ActionContext, action: ActionOf<"blocked">): GameState {
  const { prev, curLang, queueSfx, addLog } = ctx;
  const { pushFx } = ctx.app;

  pushFx(prev.player.x, prev.player.y, curLang === "pt" ? "BLOQ" : "0", "#475569");
  ctx.spoken = action.reason;
  queueSfx(playBlockedSfx);
  return {
    ...prev,
    logs: addLog(prev.logs, "blocked", action.reason),
    nextLogId: ctx.logId,
  };
}

export function respawn(ctx: ActionContext): GameState {
  const prev = dropRun(ctx.prev);
  const { curLang, queueSfx, addLog } = ctx;
  const { counterTimerRef, pushFx } = ctx.app;

  if (counterTimerRef.current !== null) {
    window.clearTimeout(counterTimerRef.current);
    counterTimerRef.current = null;
  }
  const home = homeOf(prev.player);
  const respawned: PlayerState = {
    ...prev.player,
    hp: prev.player.maxHp,
    mana: prev.player.maxMana,
    ...home.wake,
    facing: "east",
    dead: false,
    shieldTurns: 0,
  };
  const reportText = prev.deathReport ? ` ${formatDeathReport(prev.deathReport, curLang)}` : "";
  const msg =
    (curLang === "pt"
      ? `Você renasceu na fonte. Cidade: ${home.names.pt}. Vida e mana cheias.`
      : `You woke up at the fountain of ${home.names.en} with full HP and Mana.`) + reportText;
  ctx.spoken = msg;
  pushFx(home.wake.x, home.wake.y, "RESPAWN", "#2ecc71");
  queueSfx(playHealSfx);
  return {
    ...prev,
    player: respawned,
    activeMonsterUid: null,
    combatTurn: null,
    effects: { ...EMPTY_EFFECTS, cooldowns: prev.effects.cooldowns },
    logs: addLog(prev.logs, "narrator", msg),
    nextLogId: ctx.logId,
  };
}

export function recoverGrave(ctx: ActionContext): GameState {
  const { prev, curLang, queueSfx, addLog } = ctx;

  const recovered = recoverGravestone(prev, curLang);
  ctx.spoken = recovered.message;
  queueSfx(recovered.ok ? playUiSfx : playBlockedSfx);
  return {
    ...recovered.state,
    logs: addLog(prev.logs, recovered.ok ? "loot" : "blocked", recovered.message),
    nextLogId: ctx.logId,
  };
}

/** Picks a gift on the mastery board. */
export function pickPerk(ctx: ActionContext, action: ActionOf<"choose_perk">): GameState {
  const { prev, curLang, queueSfx, addLog } = ctx;
  const result = choosePerk(prev.player, action.mastery, action.tier, action.pick, prev.activeMonsterUid !== null, curLang);
  ctx.spoken = result.message;
  queueSfx(result.ok ? playUiSfx : playBlockedSfx);
  return { ...prev, player: result.player, logs: addLog(prev.logs, result.ok ? "system" : "blocked", result.message), nextLogId: ctx.logId };
}

export function walkPath(ctx: ActionContext, action: ActionOf<"choose_path">): GameState {
  const { prev, curLang } = ctx;
  const result = choosePath(prev.player, action.path, curLang);
  ctx.spoken = result.message;
  ctx.queueSfx(result.ok ? playUiSfx : playBlockedSfx);
  const { x, y } = result.player;
  if (result.ok) ctx.app.pushCombatFx(({ fire: "fire_shield", lightning: "storm_shield", ice: "ice_shield" } as const)[action.path], x, y, x, y, 3);
  return { ...prev, player: result.player, logs: ctx.addLog(prev.logs, result.ok ? "loot" : "blocked", result.message), nextLogId: ctx.logId };
}
