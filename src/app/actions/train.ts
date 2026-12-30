import { fighting } from "../../game/battle/state";
import { playBlockedSfx, playSkillUpSfx, playUiSfx } from "../../game/audio/sfx";
import { endTraining, fromYard, startTraining, toYard } from "../../game/player/training";
import type { GameState, PlayerState } from "../../game/types";
import type { ActionContext, ActionOf } from "./context";

function tell(ctx: ActionContext, { ok, player, message }: { ok: boolean; player: PlayerState; message: string }, more: string[] = []): GameState {
  ctx.spoken = message;
  ctx.queueSfx(!ok ? playBlockedSfx : more.length > 0 ? playSkillUpSfx : playUiSfx);
  const logs = [...more, message].reduce((all, text) => ctx.addLog(all, ok ? "narrator" : "blocked", text), ctx.prev.logs);
  return { ...ctx.prev, player, logs, nextLogId: ctx.logId };
}
/** Whoever has an errand elsewhere does not train. */
const busy = (state: GameState): boolean => fighting(state) || Boolean(state.hunt || state.player.run);

/** The boat to the training yard, and back to the pier it was taken at. */
export function yard(ctx: ActionContext, action: ActionOf<"yard_go" | "yard_leave">): GameState {
  const { prev, curLang } = ctx;
  if (action.type === "yard_go") return tell(ctx, toYard(prev.player, busy(prev), curLang));
  const learnt = prev.player.progress.train ? endTraining(prev.player, curLang) : null;
  return tell(ctx, fromYard(learnt?.player ?? prev.player, curLang), learnt?.messages);
}

export function train(ctx: ActionContext, action: ActionOf<"train" | "train_end">): GameState {
  const { prev, curLang } = ctx;
  const learnt = prev.player.progress.train ? endTraining(prev.player, curLang) : null;
  if (action.type === "train_end") return tell(ctx, learnt ?? endTraining(prev.player, curLang), learnt?.messages);
  return tell(ctx, startTraining(learnt?.player ?? prev.player, action.skill, busy(prev), curLang), learnt?.messages);
}
