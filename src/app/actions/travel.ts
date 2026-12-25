import { answerRoll, fallenFor } from "../../game/adventure/groupChest";
import { applySharedXp } from "../../game/online/multiplayer";
import { startCombatTurn } from "../../game/combat/combat";
import { enterCrawl, quitCrawl, sealCrawl } from "../../game/adventure/crawl";
import { MONSTERS } from "../../game/content/data";
import { openPortal } from "../../game/adventure/portal";
import { castRecall, fleeChance } from "../../game/combat/escape";
import { POWER_WORDS } from "../../game/voice/powerWords";
import { playBlockedSfx, playHealSfx, playUiSfx } from "../../game/audio/sfx";
import type { GameState } from "../../game/types";
import { EMPTY_EFFECTS, effectsAfterFight, tickCooldowns } from "../../game/combat/vocations";
import { webbedMessage } from "../shared";
import type { ActionContext, ActionOf } from "./context";

/** Dungeons, the spell home and fleeing. */
export function crawl(ctx: ActionContext, action: ActionOf<"crawl_enter" | "crawl_seal" | "crawl_quit">): GameState {
  const { prev, curLang, queueSfx, addLog } = ctx;

  const result = action.type === "crawl_enter" ? enterCrawl(prev, curLang, Date.now(), Math.random().toString(36).slice(2, 8), ctx.app.openDoorRef.current) : action.type === "crawl_seal" ? sealCrawl(prev, curLang) : quitCrawl(prev, curLang);
  if (!result.message) return prev;
  ctx.spoken = result.message;
  queueSfx(result.ok ? playUiSfx : playBlockedSfx);
  return { ...result.state, logs: addLog(prev.logs, result.ok ? "narrator" : "blocked", result.message), nextLogId: ctx.logId };
}

export function recall(ctx: ActionContext): GameState {
  const { prev, curLang, queueSfx, addLog } = ctx;
  const { pushFx, pushFlash } = ctx.app;

  const result = castRecall(prev.player, prev.activeMonsterUid !== null, Date.now(), curLang);
  ctx.spoken = result.message;
  queueSfx(result.ok ? playHealSfx : playBlockedSfx);
  if (result.ok) {
    pushFx(result.player.x, result.player.y, POWER_WORDS.recall, "#9fd0ff");
    pushFlash(result.player.x, result.player.y, "#9fd0ff");
  }
  const runId = prev.player.run?.group;
  const friends = runId !== undefined && Object.values(ctx.app.peersRef.current).some((peer) => peer.run === runId);
  // Still where the spell was cast, so the portal knows the way back.
  const out = result.ok ? openPortal({ ...prev, player: { ...result.player, x: prev.player.x, y: prev.player.y } }, friends) : prev;
  const waits = out.player.paused !== undefined;
  const lost = !result.ok || !out.player.progress.portal ? ""
    : curLang === "pt"
      ? ` Um portal ficou aberto na cidade por 10 minutos${waits ? ": a masmorra espera por você" : prev.player.run ? ", até a porta da masmorra. A chave e o baú ficaram com o grupo" : ""}.`
      : ` A portal stays open in the city for 10 minutes${waits ? ": the dungeon waits for you" : prev.player.run ? ", to the dungeon door. The key and the chest stay with the group" : ""}.`;
  ctx.spoken = result.message + lost;
  const { x, y, facing } = result.player;
  return { ...out, player: { ...out.player, x, y, facing }, logs: addLog(prev.logs, result.ok ? "narrator" : "blocked", result.message + lost), nextLogId: ctx.logId };
}

export function flee(ctx: ActionContext): GameState {
  const { activeMonster, curLang, queueSfx, prev, addLog } = ctx;
  const { scheduleCounterattack } = ctx.app;

  if (!activeMonster) {
    const msg = curLang === "pt" ? "Você não está em combate." : "You are not in combat.";
    ctx.spoken = msg;
    queueSfx(playBlockedSfx);
    return { ...prev, logs: addLog(prev.logs, "system", msg), nextLogId: ctx.logId };
  }
  if (prev.effects.webTicks > 0) {
    const msg = webbedMessage(curLang);
    ctx.spoken = msg;
    queueSfx(playBlockedSfx);
    return { ...prev, logs: addLog(prev.logs, "blocked", msg), nextLogId: ctx.logId };
  }
  if (prev.player.run && MONSTERS[activeMonster.templateId].boss) {
    const msg = curLang === "pt" ? "REGRA BLOQUEADA: A sala do chefe está fechada. Daqui ninguém foge." : "RULE BLOCKED: The boss chamber is shut. Nobody flees from here.";
    ctx.spoken = msg;
    queueSfx(playBlockedSfx);
    return { ...prev, logs: addLog(prev.logs, "blocked", msg), nextLogId: ctx.logId };
  }
  const escaped = Math.random() * 100 < fleeChance(prev.player, activeMonster.templateId, prev.effects);
  if (escaped) {
    const msg =
      curLang === "pt"
        ? "Você escapou do combate com sucesso!"
        : "You successfully fled from combat!";
    ctx.spoken = msg;
    return {
      ...prev,
      activeMonsterUid: null,
      combatTurn: null,
      effects: { ...EMPTY_EFFECTS, cooldowns: tickCooldowns(prev.effects.cooldowns) },
      logs: addLog(prev.logs, "narrator", msg),
      nextLogId: ctx.logId,
    };
  }
  const triedEffects = { ...prev.effects, fleeTries: prev.effects.fleeTries + 1 };
  const msg = curLang === "pt" ? "Fuga falhou! A próxima tentativa é mais fácil." : "Flee failed! The next try is easier.";
  ctx.spoken = msg;
  scheduleCounterattack(activeMonster.uid, curLang);
  return {
    ...prev,
    effects: triedEffects,
    combatTurn: {
      ...(prev.combatTurn ?? startCombatTurn(false, prev.player)),
      actionsLeft: 0,
      waitingCounter: true,
      autoAttack: false,
    },
    logs: addLog(prev.logs, "combat", msg),
    nextLogId: ctx.logId,
  };
}

/** Somebody else of the group struck the last blow: the same experience and the same loot in the chest. */
export function friendStruck(ctx: ActionContext, action: ActionOf<"crawl_fallen">): GameState {
  const { prev, curLang } = ctx;
  const monster = prev.monsters.find((entry) => entry.uid === action.uid);
  if (!monster || !prev.player.run?.group) return prev;
  const tpl = MONSTERS[monster.templateId];
  const shared = applySharedXp(prev.player, tpl.xp);
  const fallen = fallenFor(shared.player, monster, curLang);
  if (shared.leveledUp) ctx.app.presentLevelUp(fallen.player, shared.fromLevel, shared.toLevel, curLang);
  const text = [curLang === "pt" ? `${tpl.namePt} caiu! +${tpl.xp} XP.` : `${tpl.name} is down! +${tpl.xp} XP.`, ...fallen.lines].join(" ");
  ctx.spoken = text;
  const mine = prev.activeMonsterUid === monster.uid;
  return {
    ...prev,
    player: fallen.player,
    monsters: prev.monsters.filter((entry) => entry.uid !== monster.uid),
    ...(mine ? { activeMonsterUid: null, combatTurn: null, effects: effectsAfterFight(prev.effects) } : {}),
    logs: ctx.addLog(prev.logs, "loot", text),
    nextLogId: ctx.logId,
  };
}

/** A friend of the party struck the last blow outside a dungeon: the kill, the loot and the experience are this player's too. */
export function packFell(ctx: ActionContext, action: ActionOf<"pack_fallen">): GameState {
  const { prev, curLang } = ctx;
  const monster = prev.monsters.find((entry) => entry.uid === action.uid);
  if (!monster || prev.player.dead) return prev;
  const victory = ctx.app.handleVictory(prev.player, monster, prev.monsters, prev.quests, curLang, true);
  if (victory.leveledUp) ctx.app.presentLevelUp(victory.player, victory.fromLevel, victory.toLevel, curLang);
  ctx.spoken = victory.lootLines.join(" ");
  const mine = prev.activeMonsterUid === monster.uid;
  if (mine) ctx.app.clearCombatTimers();
  return {
    ...prev,
    player: victory.player,
    monsters: victory.monsters,
    quests: victory.quests,
    ...(mine ? { activeMonsterUid: null, combatTurn: null, effects: effectsAfterFight(prev.effects) } : {}),
    logs: victory.lootLines.reduce((logs, line) => ctx.addLog(logs, "loot", line), prev.logs),
    nextLogId: ctx.logId,
  };
}

/** Wanting or passing on an item of the group's chest. */
export function roll(ctx: ActionContext, action: ActionOf<"roll">): GameState {
  const { prev, curLang } = ctx;
  const answer = answerRoll(prev.player, action.want, curLang, action.index, action.all);
  ctx.spoken = answer.message;
  return { ...prev, player: answer.player, logs: ctx.addLog(prev.logs, "system", answer.message), nextLogId: ctx.logId };
}
