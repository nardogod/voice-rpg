import { playWorkSfx } from "../../game/audio/artSfx";
import { buyMap, digUp, drawMap, giveMap, lookAround, MAP_GIFTS } from "../../game/adventure/explore";
import { fighting } from "../../game/battle/state";
import { showWork } from "../../game/battle/stage";
import { playBlockedSfx, playSkillUpSfx, playStepSfx, playUiSfx, playVictorySfx } from "../../game/audio/sfx";
import { isCityZone } from "../../game/helpers";
import { endToil, nodeOf, startToil, strikeWell } from "../../game/player/gathering";
import type { GameState, PlayerState } from "../../game/types";
import type { ActionContext, ActionOf } from "./context";

function tell(ctx: ActionContext, { ok, player, message }: { ok: boolean; player: PlayerState; message: string }, good: () => void = playUiSfx): GameState {
  ctx.spoken = message;
  ctx.queueSfx(ok ? good : playBlockedSfx);
  const { prev } = ctx;
  if (player.level > prev.player.level) ctx.app.presentLevelUp(player, prev.player.level, player.level, ctx.curLang);
  return { ...prev, player, logs: ctx.addLog(prev.logs, ok ? "loot" : "blocked", message), nextLogId: ctx.logId };
}

/** What a step taken brings into sight. Runs after every action, and costs nothing while nothing is new. */
export function noticed(ctx: ActionContext, next: GameState): GameState {
  const { player } = next;
  if (player.dead || (player.x === ctx.prev.player.x && player.y === ctx.prev.player.y && player.progress.charted)) return next;
  const step = lookAround(player, ctx.curLang);
  if (!step) return next;
  let state = { ...next, player: step.player };
  if (step.levels) ctx.app.presentLevelUp(step.player, step.levels.from, step.levels.to, ctx.curLang);
  if (step.lines.length === 0) return state;
  ctx.logId = state.nextLogId;
  for (const line of step.lines) state = { ...state, logs: ctx.addLog(state.logs, "loot", line), nextLogId: ctx.logId };
  if (step.big) { ctx.spoken = step.lines.join(" "); ctx.app.pushFlash(player.x, player.y, "#ffe27a"); ctx.queueSfx(() => playVictorySfx(false)); } else ctx.queueSfx(playSkillUpSfx);
  return state;
}

export function chart(ctx: ActionContext, action: ActionOf<"map_buy" | "map_draw">): GameState {
  const { player } = ctx.prev;
  return tell(ctx, action.type === "map_buy" ? buyMap(player, action.area, isCityZone(player.x, player.y), ctx.curLang) : drawMap(player, action.area, ctx.curLang), playSkillUpSfx);
}

export function digChest(ctx: ActionContext): GameState {
  const { prev, curLang } = ctx;
  if (fighting(prev)) return tell(ctx, { ok: false, player: prev.player, message: curLang === "pt" ? "Termine a luta antes de cavar." : "Finish the fight before digging." });
  const result = digUp(prev.player, Math.random, curLang);
  const at = result.spot ?? prev.player;
  showWork({ kind: "work", x: at.x, y: at.y, trade: "mining", color: result.ok ? "#ffd45a" : "#8a6a48", strike: true, last: result.ok });
  return tell(ctx, result, () => playVictorySfx(true));
}

export function toil(ctx: ActionContext, action: ActionOf<"toil" | "toil_end">): GameState {
  const { player } = ctx.prev;
  const result = action.type === "toil" ? startToil(player, action.material, isCityZone(player.x, player.y), ctx.curLang) : endToil(player, ctx.curLang);
  return tell(ctx, result);
}

/** The blow at the right moment. */
export function strike(ctx: ActionContext): GameState {
  const { prev, curLang } = ctx;
  const { dig } = prev.player;
  if (!dig) return prev;
  const node = nodeOf(dig.node);
  const blow = strikeWell(prev.player, curLang);
  if (!blow.hit) { ctx.queueSfx(playStepSfx); return { ...prev, player: blow.player }; }
  ctx.app.pushFx(node.x, node.y, `+${blow.got}${blow.combo > 1 ? ` x${blow.combo}` : ""}`, "#ffd84a");
  showWork({ kind: "work", x: node.x, y: node.y, trade: node.trade, color: "#ffe27a", strike: true, last: blow.done !== null });
  ctx.queueSfx(() => playWorkSfx(node.trade, true, blow.done !== null));
  const news = [...blow.lines, ...(blow.done ? [blow.done] : [])];
  if (news.length > 0) ctx.spoken = news.join(" ");
  return { ...prev, player: blow.player, logs: news.reduce((logs, text) => ctx.addLog(logs, "loot", text), prev.logs), nextLogId: ctx.logId };
}

/** The map that comes with the thanks of a quest. */
export function mapWith(player: PlayerState, questId: string): PlayerState { const area = MAP_GIFTS[questId]; return area ? giveMap(player, area) : player; }
