import { NO_TITLE, titleById } from "../../game/player/titles";
import { npcNear } from "../../game/adventure/story";
import { SHOPS } from "../../game/content/shops";
import { MAP_GIFTS } from "../../game/adventure/explore";
import { mapWith } from "./wander";
import { setFollow } from "../../game/adventure/guide";
import { canCarry, overweightMessage } from "../../game/player/capacity";
import { goldFromStacks, spendGoldValue } from "../../game/player/coins";
import { ITEMS } from "../../game/content/data";
import { depositAllToDepot, depositCoinsToDepot, depositToDepot, withdrawCoinsFromDepot, withdrawFromDepot } from "../../game/player/depot";
import { addInventoryItem, findOwnedItemByQuery, isCityZone, isNearTile } from "../../game/helpers";
import { evolve } from "../../game/player/evolve";
import { nextStep } from "../../game/player/firstSteps";
import { applyJourneyAction } from "../../game/player/progress";
import { playBlockedSfx, playHealSfx, playSkillUpSfx, playUiSfx, playVictorySfx } from "../../game/audio/sfx";
import { solveCase } from "../../game/adventure/cases";
import { applyQuestAction } from "../../game/adventure/story";
import type { GameState } from "../../game/types";
import type { ActionContext, ActionOf } from "./context";

/** The village: resting, the workshop, quests, the merchant and the depot. */
export function rest(ctx: ActionContext): GameState {
  const { prev, curLang, queueSfx, addLog } = ctx;
  const { pushFx } = ctx.app;

  const healer = npcNear(prev.player.x, prev.player.y);
  const byHand = healer !== null && SHOPS[healer.id]?.service === "heal";
  if (!isNearTile(prev.player.x, prev.player.y, "fountain") && !byHand) {
    const msg =
      curLang === "pt"
        ? "REGRA BLOQUEADA: Você precisa estar perto da Fonte da Vila Segura para descansar."
        : "RULE BLOCKED: You must be next to the Safe Village Fountain to rest.";
    ctx.spoken = msg;
    queueSfx(playBlockedSfx);
    return {
      ...prev,
      logs: addLog(prev.logs, "blocked", msg),
      nextLogId: ctx.logId,
    };
  }
  pushFx(prev.player.x, prev.player.y, "FULL REST", "#2ecc71");
  const msg =
    curLang === "pt"
      ? byHand ? "Aurora restaurou 100% da sua Vida e Mana!" : "A água da Fonte restaurou 100% da sua Vida e Mana!"
      : byHand ? "Aurora restored your HP and Mana to full!" : "The Village Fountain restored your HP and Mana to full!";
  ctx.spoken = msg;
  queueSfx(playHealSfx);
  return {
    ...prev,
    player: { ...prev.player, hp: prev.player.maxHp, mana: prev.player.maxMana },
    logs: addLog(prev.logs, "loot", msg),
    nextLogId: ctx.logId,
  };
}

export function workInTown(ctx: ActionContext, action: ActionOf<"contract_take" | "contract_drop" | "forge" | "craft" | "refine" | "tool" | "wings" | "dismantle" | "shop_buy" | "shop_sell" | "sell_spoils">): GameState {
  const { prev, curLang, queueSfx, addLog } = ctx;

  const inTown = isCityZone(prev.player.x, prev.player.y);
  const result =
    inTown || action.type === "contract_drop"
      ? applyJourneyAction(prev.player, action, curLang)
      : {
          ok: false,
          player: prev.player,
          message:
            curLang === "pt" ? "REGRA BLOQUEADA: Volte para uma cidade." : "RULE BLOCKED: Return to a city.",
        };
  ctx.spoken = result.message;
  queueSfx(result.ok ? (["forge", "craft", "refine", "tool", "wings"].includes(action.type) ? playSkillUpSfx : playUiSfx) : playBlockedSfx);
  return {
    ...prev,
    player: result.player,
    logs: addLog(prev.logs, result.ok ? "loot" : "blocked", result.message),
    nextLogId: ctx.logId,
  };
}

export function evolveBeast(ctx: ActionContext, action: ActionOf<"evolve">): GameState {
  const { prev, curLang, queueSfx, addLog } = ctx;
  const result = evolve(prev.player, action.kind, curLang);
  ctx.spoken = result.message;
  queueSfx(result.ok ? () => playVictorySfx(false) : playBlockedSfx);
  if (!result.ok) return { ...prev, logs: addLog(prev.logs, "blocked", result.message), nextLogId: ctx.logId };
  // The old ones go home: the new breed answers the next call.
  const battle = prev.battle ? { ...prev.battle, pets: prev.battle.pets.filter((pet) => pet.look !== action.kind) } : prev.battle;
  return { ...prev, player: result.player, battle, logs: addLog(prev.logs, "loot", result.message), nextLogId: ctx.logId };
}

export function takeStep(ctx: ActionContext, action: ActionOf<"first_step">): GameState {
  const { prev, curLang, queueSfx, addLog } = ctx;
  const { player, message, done } = nextStep(prev.player, action.skip === true, curLang);
  if (!done) return prev;
  ctx.spoken = message;
  queueSfx(action.skip ? playUiSfx : playSkillUpSfx);
  return { ...prev, player, logs: addLog(prev.logs, "loot", message), nextLogId: ctx.logId };
}

export function answerQuest(ctx: ActionContext, action: ActionOf<"quest_accept" | "quest_deliver">): GameState {
  const { prev, curLang, queueSfx, addLog } = ctx;
  const { presentLevelUp } = ctx.app;

  const result = applyQuestAction(prev.player, action, curLang);
  if (result.ok && action.type === "quest_deliver" && MAP_GIFTS[action.questId]) {
    result.player = mapWith(result.player, action.questId);
    result.message += curLang === "pt" ? " Você ganhou o mapa de uma região nova." : " You were given the map of a new land.";
  }
  ctx.spoken = result.message;
  queueSfx(result.ok ? (action.type === "quest_deliver" ? () => playVictorySfx(false) : playUiSfx) : playBlockedSfx);
  if (result.player.level > prev.player.level) presentLevelUp(result.player, prev.player.level, result.player.level, curLang);
  return {
    ...prev,
    player: result.player,
    logs: addLog(prev.logs, result.ok ? "loot" : "blocked", result.message),
    nextLogId: ctx.logId,
  };
}

export function answerCase(ctx: ActionContext, action: ActionOf<"case_solve">): GameState {
  const { prev, curLang, queueSfx, addLog } = ctx;
  const result = solveCase(prev.player, action.id, action.answers, curLang);
  ctx.spoken = result.message;
  queueSfx(result.ok ? () => playVictorySfx(false) : playBlockedSfx);
  if (result.player.level > prev.player.level) ctx.app.presentLevelUp(result.player, prev.player.level, result.player.level, curLang);
  return { ...prev, player: result.player, logs: addLog(prev.logs, result.ok ? "loot" : "blocked", result.message), nextLogId: ctx.logId };
}

export function buy(ctx: ActionContext, action: ActionOf<"buy">): GameState {
  const { prev, curLang, queueSfx, addLog } = ctx;

  if (
    !isNearTile(prev.player.x, prev.player.y, "merchant") &&
    !isCityZone(prev.player.x, prev.player.y)
  ) {
    const msg =
      curLang === "pt"
        ? "REGRA BLOQUEADA: Volte para a Vila Segura para comprar do Mercador."
        : "RULE BLOCKED: Return to a city to buy from the Merchant.";
    ctx.spoken = msg;
    queueSfx(playBlockedSfx);
    return {
      ...prev,
      logs: addLog(prev.logs, "blocked", msg),
      nextLogId: ctx.logId,
    };
  }
  const item = ITEMS[action.itemId];
  const carriedGold = goldFromStacks(prev.player.inventory);
  if (carriedGold < item.value) {
    const msg =
      curLang === "pt"
        ? `REGRA BLOQUEADA: Ouro insuficiente (${carriedGold}g). ${item.namePt} custa ${item.value}g.`
        : `RULE BLOCKED: Not enough gold (${carriedGold}g). ${item.name} costs ${item.value}g.`;
    ctx.spoken = msg;
    queueSfx(playBlockedSfx);
    return {
      ...prev,
      logs: addLog(prev.logs, "blocked", msg),
      nextLogId: ctx.logId,
    };
  }
  const paid = spendGoldValue(prev.player, item.value);
  if (!paid) {
    const msg =
      curLang === "pt"
        ? `REGRA BLOQUEADA: Ouro insuficiente (${carriedGold}g). ${item.namePt} custa ${item.value}g.`
        : `RULE BLOCKED: Not enough gold (${carriedGold}g). ${item.name} costs ${item.value}g.`;
    ctx.spoken = msg;
    queueSfx(playBlockedSfx);
    return {
      ...prev,
      logs: addLog(prev.logs, "blocked", msg),
      nextLogId: ctx.logId,
    };
  }
  if (!canCarry(paid, item, 1)) {
    const msg = overweightMessage(item, 1, paid, curLang);
    ctx.spoken = msg;
    queueSfx(playBlockedSfx);
    return {
      ...prev,
      logs: addLog(prev.logs, "blocked", msg),
      nextLogId: ctx.logId,
    };
  }
  const nextInv = addInventoryItem(paid.inventory, item);
  const iName = curLang === "pt" ? item.namePt : item.name;
  const msg =
    curLang === "pt"
      ? `Comprou ${iName} por ${item.value}g (restam ${paid.gold}g).`
      : `Bought ${iName} for ${item.value}g (${paid.gold}g left).`;
  ctx.spoken = msg;
  return {
    ...prev,
    player: {
      ...paid,
      inventory: nextInv,
    },
    logs: addLog(prev.logs, "loot", msg),
    nextLogId: ctx.logId,
  };
}

export function useDepot(ctx: ActionContext, action: ActionOf<"depot_deposit" | "depot_withdraw" | "depot_deposit_coins" | "depot_withdraw_coins" | "depot_deposit_all">): GameState {
  const { prev, curLang, queueSfx, addLog } = ctx;

  const result =
    action.type === "depot_deposit"
      ? depositToDepot(
          prev,
          action.itemQuery,
          action.qty ?? findOwnedItemByQuery(prev.player.inventory, action.itemQuery)?.qty ?? 1,
          curLang,
        )
      : action.type === "depot_withdraw"
        ? withdrawFromDepot(
            prev,
            action.itemQuery,
            action.qty ?? findOwnedItemByQuery(prev.depot, action.itemQuery)?.qty ?? 1,
            curLang,
          )
        : action.type === "depot_deposit_coins"
          ? depositCoinsToDepot(prev, curLang)
          : action.type === "depot_withdraw_coins"
            ? withdrawCoinsFromDepot(prev, curLang)
            : depositAllToDepot(prev, curLang);
  ctx.spoken = result.message;
  queueSfx(result.ok ? playUiSfx : playBlockedSfx);
  return {
    ...result.state,
    logs: addLog(prev.logs, result.ok ? "loot" : "blocked", result.message),
    nextLogId: ctx.logId,
  };
}

/** The words under the name. */
export function wearTitle(ctx: ActionContext, action: ActionOf<"title">): GameState {
  const { player } = ctx.prev;
  if (action.id !== NO_TITLE && !titleById(action.id)?.won(player)) return ctx.prev;
  ctx.queueSfx(playUiSfx);
  return { ...ctx.prev, player: { ...player, progress: { ...player.progress, title: action.id } } };
}

/** Picks what the quest arrow follows. It works anywhere. */
export function follow(ctx: ActionContext, action: ActionOf<"follow">): GameState {
  const result = setFollow(ctx.prev.player, action.quest, ctx.curLang);
  ctx.queueSfx(playUiSfx);
  if (action.quiet) return { ...ctx.prev, player: result.player };
  ctx.spoken = result.message;
  return { ...ctx.prev, player: result.player, logs: ctx.addLog(ctx.prev.logs, "narrator", result.message), nextLogId: ctx.logId };
}
