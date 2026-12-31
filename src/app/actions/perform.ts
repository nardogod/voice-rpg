import { sanitizeBar } from "../../game/player/barPlan";
import { handMarks, onAnvil, train, yard } from "./train";
import { chart, digChest, noticed, strike, toil } from "./wander";
import { settle } from "../../game/adventure/home";
import { callKing, closeTale, travel, useThing, flay, sawPlace } from "./world";
import { handleGround, throughPortal } from "./ground";
import { countMaterials } from "../../game/player/materials";
import { isCityZone } from "../../game/helpers";
import { playBlockedSfx } from "../../game/audio/sfx";
import type { GameAction, GameState, MapMonster } from "../../game/types";
import { recoverGrave, refuse, respawn, switchVocation, pickPerk, pickWear, putTraits, pickAwakening } from "./character";
import { aim, provoke, greatState, manaShield, autoMana, atPeace, buySpecial, writeSpecial, wearSpecial, castArt, chaseMode, guardMode, castOther, kite, letGo, setArts } from "./battle";
import type { ActionContext } from "./context";
import { bundle, gather, storeAway } from "./gather";
import { equip, unequip, useItem } from "./gear";
import { move } from "./move";
import { answerCase, answerQuest, evolveBeast, takeStep, buy, rest, useDepot, follow, wearTitle, workInTown } from "./town";
import { crawl, friendStruck, packFell, recall, roll } from "./travel";

/** Says no, with the reason, and leaves everything else as it was. */
function deny(ctx: ActionContext, kind: "blocked" | "system", pt: string, en: string): GameState {
  const msg = ctx.curLang === "pt" ? pt : en;
  ctx.spoken = msg;
  ctx.queueSfx(playBlockedSfx);
  return { ...ctx.prev, logs: ctx.addLog(ctx.prev.logs, kind, msg), nextLogId: ctx.logId };
}

/** The city one stands in becomes home. */
function settled(state: GameState): GameState {
  const player = settle(state.player);
  return player === state.player ? state : { ...state, player };
}

/** Sends one action to whoever knows its rules. */
export function performAction(ctx: ActionContext, action: GameAction): GameState {
  let next = answer(ctx, action);
  if (!next.player.dead) next = noticed(ctx, settled(next));
  // Coming home with materials at risk: say so once, at the gate.
  const { player } = next;
  const carried = countMaterials(player.progress.materials);
  const cameHome = isCityZone(player.x, player.y) && !isCityZone(ctx.prev.player.x, ctx.prev.player.y);
  if (!cameHome || player.dead || ctx.prev.player.dead || carried === 0) return next;
  const note = ctx.curLang === "pt" ? `Você traz ${carried} materiais. Diga "guardar materiais" para deixar no Depot.` : `You bring ${carried} materials. Say "store materials" to leave them in the Depot.`;
  ctx.logId = next.nextLogId;
  ctx.spoken = `${ctx.spoken} ${note}`.trim();
  return { ...next, logs: ctx.addLog(next.logs, "narrator", note), nextLogId: ctx.logId };
}

function answer(ctx: ActionContext, action: GameAction): GameState {
  if (action.type === "class_switch") return switchVocation(ctx, action);
  if (action.type === "blocked") return refuse(ctx, action);
  if (action.type === "tale_seen") return closeTale(ctx, action);
  if (action.type === "set_bar") {
    const { bar: _old, ...rest } = ctx.prev.player.progress;
    const bar = sanitizeBar(action.bar);
    return { ...ctx.prev, player: { ...ctx.prev.player, progress: bar ? { ...rest, bar } : rest } };
  }
  if (action.type === "respawn") return { ...atPeace(respawn(ctx)), battle: { ...atPeace(ctx.prev).battle!, buffs: {}, pets: [] } };
  if (action.type === "crawl_fallen") return friendStruck(ctx, action);
  if (action.type === "pack_fallen") return packFell(ctx, action);
  if (action.type === "crawl_seal") return crawl(ctx, action);
  if (action.type === "roll") return roll(ctx, action);
  if (ctx.prev.player.dead) {
    return deny(
      ctx,
      "blocked",
      'REGRA BLOQUEADA: Você está morto. Clique ou diga "reviver" para voltar à Fonte da Vila.',
      'RULE BLOCKED: You are dead. Tap or say "respawn" to return to the Village Fountain.',
    );
  }
  if (action.type === "recover_gravestone") return recoverGrave(ctx);
  if (ctx.prev.hunt) {
    return deny(
      ctx,
      "blocked",
      "REGRA BLOQUEADA: Seu personagem está em uma masmorra AFK. Diga voltar da masmorra.",
      "RULE BLOCKED: Your character is in an AFK dungeon. Say leave dungeon.",
    );
  }

  const { activeMonsterUid, monsters } = ctx.prev;
  ctx.activeMonster = activeMonsterUid ? (monsters.find((m: MapMonster) => m.uid === activeMonsterUid) ?? null) : null;

  if (ctx.prev.player.progress.toil && action.type !== "toil_end") {
    return deny(ctx, "blocked", "Seu personagem está coletando sozinho. Diga \"voltar da coleta\" para chamá-lo de volta.", "Your character is gathering alone. Say \"stop gathering\" to call it back.");
  }
  switch (action.type) {
    case "saw_place":
      return sawPlace(ctx, action);
    case "flay":
    case "flay_end":
      return flay(ctx, action);
    case "strike":
      return strike(ctx);
    case "toil":
    case "toil_end":
      return toil(ctx, action);
    case "map_buy":
    case "map_draw":
      return chart(ctx, action);
    case "dig_chest":
      return digChest(ctx);
    case "art":
      return castArt(ctx, action.id, action.at, action.spoken);
    case "special_write":
      return writeSpecial(ctx, action.id);
    case "special_buy":
      return buySpecial(ctx, action.id);
    case "special_wear":
      return wearSpecial(ctx, action.id);
    case "veil":
      return manaShield(ctx);
    case "exeta_res":
      return provoke(ctx);
    case "surge":
      return greatState(ctx);
    case "auto_mana":
      return autoMana(ctx);
    case "chase_mode":
      return chaseMode(ctx);
    case "guard_mode":
      return guardMode(ctx, action.up);
    case "aim":
      return aim(ctx, action.uid, action.next, action.near);
    case "set_arts":
      return setArts(ctx, action);
    case "stop_auto":
    case "end_turn":
      return { ...letGo(ctx), player: { ...ctx.prev.player, dig: undefined } };
    case "kaitar":
      return kite(ctx);
    case "move":
      return move(ctx, action);
    case "rest":
      return rest(ctx);
    case "contract_take":
    case "contract_drop":
    case "forge":
    case "craft":
    case "refine":
    case "tool":
    case "wings":
    case "dismantle":
    case "shop_buy":
    case "shop_sell":
    case "sell_spoils":
      return workInTown(ctx, action);
    case "evolve":
      return evolveBeast(ctx, action);
    case "first_step":
      return takeStep(ctx, action);
    case "case_solve":
      return answerCase(ctx, action);
    case "quest_accept":
    case "quest_deliver":
      return answerQuest(ctx, action);
    case "buy":
      return buy(ctx, action);
    case "equip_item":
      return equip(ctx, action);
    case "unequip_item":
      return unequip(ctx, action);
    case "depot_store":
      return storeAway(ctx, action);
    case "depot_deposit":
    case "depot_withdraw":
    case "depot_deposit_coins":
    case "depot_withdraw_coins":
    case "depot_deposit_all":
      return useDepot(ctx, action);
    case "awaken":
      return pickAwakening(ctx, action);
    case "traits":
      return putTraits(ctx, action);
    case "choose_perk":
      return pickPerk(ctx, action);
    case "choose_wear":
      return pickWear(ctx, action);
    case "title":
      return wearTitle(ctx, action);
    case "follow":
      return follow(ctx, action);
    case "gather":
      return gather(ctx);
    case "bundle":
      return bundle(ctx, action);
    case "use_item":
      return useItem(ctx, action);
    case "crawl_put_away":
      return { ...ctx.prev, player: { ...ctx.prev.player, picking: undefined } };
    case "crawl_enter":
    case "crawl_quit":
      return crawl(ctx, action);
    case "loot_take":
    case "loot_leave":
    case "loot_auto":
    case "drop_item":
      return handleGround(ctx, action);
    case "portal":
      return throughPortal(ctx);
    case "touch":
      return useThing(ctx, action);
    case "ascend":
      return onAnvil(ctx, action);
    case "marks":
      return handMarks(ctx, action);
    case "yard_go":
    case "yard_leave":
      return yard(ctx, action);
    case "train":
    case "train_end":
      return train(ctx, action);
    case "sail":
    case "via":
      return travel(ctx, action);
    case "speak_name":
      return callKing(ctx);
    case "recall":
      return recall(ctx);
    case "flee":
      return letGo(ctx);
    case "attack":
    case "auto_attack":
      return aim(ctx);
    case "spell":
      return castOther(ctx, action);
    default:
      return ctx.prev;
  }
}
