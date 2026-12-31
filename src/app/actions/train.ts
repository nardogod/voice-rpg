import { ARTS } from "../../game/battle/arts";
import { degreeText } from "../../game/battle/ascend";
import { ELEMENT_NAMES } from "../../game/combat/elements";
import { ascend } from "../../game/player/anvil";
import { tradeMarks } from "../../game/adventure/coffers";
import { NPCS } from "../../game/content/data";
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

/** Marks of the hunt for what Greta keeps under the counter. */
export function handMarks(ctx: ActionContext, action: ActionOf<"marks">): GameState {
  if (!NPCS.some((npc) => npc.id === "greta" && Math.max(Math.abs(npc.x - ctx.prev.player.x), Math.abs(npc.y - ctx.prev.player.y)) <= 3)) return tell(ctx, { ok: false, player: ctx.prev.player, message: ctx.curLang === "pt" ? "Só Greta, na Vila, troca as marcas." : "Only Greta, in the Vale, takes marks." });
  return tell(ctx, tradeMarks(ctx.prev.player, action.what, Math.random, ctx.curLang));
}

/** A spell on the cold anvil of the Masters. */
export function onAnvil(ctx: ActionContext, action: ActionOf<"ascend">): GameState {
  const { prev, curLang } = ctx;
  const near = NPCS.some((npc) => npc.id === "bento" && Math.max(Math.abs(npc.x - prev.player.x), Math.abs(npc.y - prev.player.y)) <= 3);
  const done = ascend(prev.player, action.art, near, busy(prev), curLang);
  return tell(ctx, done, done.ok ? [degreeText(ARTS[action.art], curLang, (element) => ELEMENT_NAMES[element][curLang])] : []);
}

export function train(ctx: ActionContext, action: ActionOf<"train" | "train_end">): GameState {
  const { prev, curLang } = ctx;
  const learnt = prev.player.progress.train ? endTraining(prev.player, curLang) : null;
  if (action.type === "train_end") return tell(ctx, learnt ?? endTraining(prev.player, curLang), learnt?.messages);
  return tell(ctx, startTraining(learnt?.player ?? prev.player, action.skill, busy(prev), curLang), learnt?.messages);
}
