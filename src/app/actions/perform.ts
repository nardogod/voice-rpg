import { settle } from "../../game/adventure/home";
import { callKing, closeTale, travel, useThing } from "./world";
import { handleGround, throughPortal } from "./ground";
import { countMaterials } from "../../game/player/materials";
import { isCityZone } from "../../game/helpers";
import { startCombatTurn, targetFromAfar } from "../../game/combat/combat";
import { MONSTERS } from "../../game/content/data";
import { playBlockedSfx } from "../../game/audio/sfx";
import { hasLearnedSpell } from "../../game/player/spells";
import type { GameAction, GameState, MapMonster } from "../../game/types";
import { effectsAtStart } from "../../game/combat/vocations";
import { attack } from "./attack";
import { recoverGrave, refuse, respawn, switchVocation, pickPerk, walkPath } from "./character";
import type { ActionContext } from "./context";
import { callPack } from "./pack";
import { bundle, gather, storeAway } from "./gather";
import { equip, unequip, useItem } from "./gear";
import { kite } from "./kite";
import { move } from "./move";
import { castSpell } from "./spell";
import { answerQuest, buy, rest, useDepot, follow, workInTown } from "./town";
import { crawl, flee, friendStruck, packFell, recall, roll } from "./travel";
import { endTurn, stopAuto } from "./turn";

/** Says no, with the reason, and leaves everything else as it was. */
function deny(ctx: ActionContext, kind: "blocked" | "system", pt: string, en: string): GameState {
  const msg = ctx.curLang === "pt" ? pt : en;
  ctx.spoken = msg;
  ctx.queueSfx(playBlockedSfx);
  return { ...ctx.prev, logs: ctx.addLog(ctx.prev.logs, kind, msg), nextLogId: ctx.logId };
}

/** Whoever can shoot starts the fight from where they stand. */
function openFromAfar(ctx: ActionContext, action: GameAction): void {
  const { prev, curLang } = ctx;
  const opens = action.type === "attack" || action.type === "auto_attack" || (action.type === "spell" && action.spell.kind === "damage" && hasLearnedSpell(prev.player, action.spell.id));
  const spotted = !ctx.activeMonster && opens ? targetFromAfar(prev.player, prev.monsters) : null;
  if (!spotted) return;
  const tpl = MONSTERS[spotted.templateId];
  const line = curLang === "pt" ? `De longe, você mira em ${tpl.namePt}, nível ${tpl.level}.` : `From afar, you aim at the level ${tpl.level} ${tpl.name}.`;
  const { monsters, foe, note } = callPack(ctx, prev.monsters, spotted);
  ctx.activeMonster = foe;
  ctx.prev = {
    ...prev,
    monsters,
    activeMonsterUid: spotted.uid,
    combatTurn: startCombatTurn(action.type === "auto_attack", prev.player),
    effects: effectsAtStart(prev.effects),
    logs: ctx.addLog(prev.logs, "combat", line + note),
    nextLogId: ctx.logId,
  };
}

/** The city one stands in becomes home. */
function settled(state: GameState): GameState {
  const player = settle(state.player);
  return player === state.player ? state : { ...state, player };
}

/** Sends one action to whoever knows its rules. */
export function performAction(ctx: ActionContext, action: GameAction): GameState {
  let next = answer(ctx, action);
  if (!next.player.dead) next = settled(next);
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
  if (action.type === "respawn") return respawn(ctx);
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
  openFromAfar(ctx, action);

  if (action.type === "auto_attack") {
    if (!ctx.activeMonster) {
      return deny(ctx, "system", "Nenhum inimigo em combate. Ande até um monstro para lutar.", "No enemy in combat. Move next to a monster to fight.");
    }
    const { prev } = ctx;
    ctx.prev = { ...prev, combatTurn: { ...(prev.combatTurn ?? startCombatTurn(false, prev.player)), autoAttack: true } };
  }

  switch (action.type) {
    case "stop_auto":
      return stopAuto(ctx);
    case "end_turn":
      return endTurn(ctx);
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
    case "dismantle":
    case "shop_buy":
    case "shop_sell":
      return workInTown(ctx, action);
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
    case "choose_perk":
      return pickPerk(ctx, action);
    case "follow":
      return follow(ctx, action);
    case "choose_path":
      return walkPath(ctx, action);
    case "gather":
      return gather(ctx);
    case "bundle":
      return bundle(ctx, action);
    case "use_item":
      return useItem(ctx, action);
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
    case "sail":
    case "via":
      return travel(ctx, action);
    case "speak_name":
      return callKing(ctx);
    case "recall":
      return recall(ctx);
    case "flee":
      return flee(ctx);
    case "attack":
    case "auto_attack":
      return attack(ctx, action);
    case "spell":
      return castSpell(ctx, action) ?? ctx.prev;
    default:
      return ctx.prev;
  }
}
