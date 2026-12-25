import { canSpendAction, isInstant, spendAction, startCombatTurn } from "../../game/combat/combat";
import { lightTarget } from "../../game/combat/coop";
import { MONSTERS } from "../../game/content/data";
import { markElement } from "../../game/art/elementFx";
import { spellElement } from "../../game/combat/elements";
import { spellFxKind, spellPower } from "../../game/art/fx";
import { randInt } from "../../game/helpers";
import { lightMessage, lightUp } from "../../game/player/light";
import { healOver } from "../../game/combat/overheal";
import { partyViewsFromWorld } from "../../game/online/party";
import { POWER_WORDS } from "../../game/voice/powerWords";
import { withBestiaryBonus } from "../../game/player/progress";
import { playBlockedSfx, playSkillUpSfx, playSpellSfx, playVictorySfx } from "../../game/audio/sfx";
import { trainMagic } from "../../game/player/skills";
import { spellBlurb } from "../../game/player/skillTree";
import { inForm } from "../../game/combat/paths";
import { hasLearnedSpell, unlearnedSpellMessage } from "../../game/player/spells";
import { healPowerBonus, spellPowerBonus } from "../../game/combat/stats";
import type { GameState, MapMonster, PlayerState } from "../../game/types";
import {
  cooldownLeft, IDLE_TURN_MS, startCooldown, DETONATE_NEEDS, drainedHealth, effectsAfterCast, effectsAfterFight, lacksCurses, madnessHeal, ownPrice,
  sharedLight, shieldHits, spellHit,
} from "../../game/combat/vocations";
import { extraActionMessage, SPLAT_COLORS } from "../shared";
import { sumHauls } from "../../game/combat/area";
import { splash } from "./splash";
import type { ActionContext, ActionOf } from "./context";

/** Casting a spell on the monster or on oneself. */
export function castSpell(ctx: ActionContext, action: ActionOf<"spell">): GameState | null {
  const { curLang, prev, queueSfx, addLog, activeMonster } = ctx;
  const {
    pushFx, pushCombatFx, pushFlash, publishMmo, nextPacketId, presentLevelUp, scheduleCounterattack, playerIdRef,
    partyRef, peersRef, handleVictory, clearCombatTimers,
  } = ctx.app;

  const sp = inForm(ctx.prev.player, action.spell);
  const spName = curLang === "pt" ? sp.namePt : sp.name;

  if (!hasLearnedSpell(prev.player, sp.id)) {
    const msg = unlearnedSpellMessage(sp, prev.player, curLang);
    ctx.spoken = msg;
    queueSfx(playBlockedSfx);
    return {
      ...prev,
      logs: addLog(prev.logs, "blocked", msg),
      nextLogId: ctx.logId,
    };
  }

  if (prev.player.mana < sp.manaCost) {
    pushFx(prev.player.x, prev.player.y, curLang === "pt" ? "SEM MANA!" : "NO MANA!", "#0284c7");
    const msg =
      curLang === "pt"
        ? `SEM MANA! ${spName} precisa de ${sp.manaCost} MP, você tem ${prev.player.mana} MP.`
        : `NO MANA! ${spName} needs ${sp.manaCost} MP, you have ${prev.player.mana} MP.`;
    ctx.spoken = msg;
    queueSfx(playBlockedSfx);
    return {
      ...prev,
      logs: addLog(prev.logs, "blocked", msg),
      nextLogId: ctx.logId,
    };
  }

  if (activeMonster && prev.effects.muteTicks > 0) {
    const msg = curLang === "pt" ? "REGRA BLOQUEADA: Você está silenciado neste turno. Ataque ou use uma poção." : "RULE BLOCKED: You are silenced this turn. Attack or drink a potion.";
    ctx.spoken = msg;
    queueSfx(playBlockedSfx);
    return { ...prev, logs: addLog(prev.logs, "blocked", msg), nextLogId: ctx.logId };
  }

  const waitIdle = activeMonster ? 0 : cooldownLeft(prev.effects, sp.id);
  if (waitIdle > 0) {
    const seconds = Math.ceil((waitIdle * IDLE_TURN_MS) / 1000);
    const msg = curLang === "pt" ? `${spName} ainda não está pronta. Fora de luta, espere uns ${seconds} segundos.` : `${spName} is not ready. Out of a fight, wait about ${seconds} seconds.`;
    ctx.spoken = msg;
    queueSfx(playBlockedSfx);
    return { ...prev, logs: addLog(prev.logs, "blocked", msg), nextLogId: ctx.logId };
  }

  if (activeMonster) {
    const gate = canSpendAction(prev.combatTurn ?? startCombatTurn(false, prev.player), isInstant(sp) ? "attack" : "spell");
    const wait = cooldownLeft(prev.effects, sp.id);
    if (gate.ok && wait === 0 && lacksCurses(prev.player, prev.effects, sp)) {
      const msg = curLang === "pt" ? `REGRA BLOQUEADA: ${spName} precisa de ${DETONATE_NEEDS} maldições. Ataque com a varinha primeiro.` : `RULE BLOCKED: ${spName} needs ${DETONATE_NEEDS} curses. Strike with the wand first.`;
      ctx.spoken = msg;
      queueSfx(playBlockedSfx);
      return { ...prev, logs: addLog(prev.logs, "blocked", msg), nextLogId: ctx.logId };
    }
    if (!gate.ok || wait > 0) {
      const pt = curLang === "pt";
      const msg = gate.ok
        ? pt
          ? `${spName} ainda não está pronta. Espere ${wait} turno(s).`
          : `${spName} is not ready. Wait ${wait} turn(s).`
        : gate.reason === "basic"
          ? extraActionMessage(curLang)
        : gate.reason === "spelled"
          ? pt
            ? "REGRA BLOQUEADA: Você já lançou uma magia neste turno."
            : "RULE BLOCKED: You already cast a spell this turn."
          : pt
            ? "Aguarde o contra-ataque do monstro."
            : "Wait for the monster counterattack.";
      ctx.spoken = msg;
      queueSfx(playBlockedSfx);
      return { ...prev, logs: addLog(prev.logs, "blocked", msg), nextLogId: ctx.logId };
    }
  }

  if ((sp.kind === "damage" || (sp.kind === "buff" && sp.effect !== "prism")) && !activeMonster) {
    pushFx(prev.player.x, prev.player.y, curLang === "pt" ? "SEM ALVO!" : "NO TARGET!", "#0284c7");
    const msg =
      curLang === "pt"
        ? `SEM ALVO! Nenhum alvo para ${spName}. Encontre um monstro primeiro.`
        : `NO TARGET! No target for ${spName}. Engage a monster first.`;
    ctx.spoken = msg;
    queueSfx(playBlockedSfx);
    return { ...prev, logs: addLog(prev.logs, "system", msg), nextLogId: ctx.logId };
  }

  const lit = sp.light ? lightUp(prev.player, sp.light, "spell", Date.now()) : prev.player;
  if (!lit) {
    const msg = lightMessage(spName, sp, 0, false, curLang);
    ctx.spoken = msg;
    queueSfx(playBlockedSfx);
    return { ...prev, logs: addLog(prev.logs, "blocked", msg), nextLogId: ctx.logId };
  }

  const spentPlayer: PlayerState = {
    ...lit,
    mana: prev.player.mana - sp.manaCost,
  };
  const trainedMagic = trainMagic(spentPlayer, sp.manaCost, curLang);
  let nextPlayer: PlayerState = { ...ownPrice(trainedMagic.player, sp) };
  if (trainedMagic.advanced) queueSfx(playSkillUpSfx);
  let logs = prev.logs;
  for (const line of trainedMagic.messages) {
    logs = addLog(logs, "system", line);
  }
  queueSfx(() => playSpellSfx(sp.kind));
  // The words go to the side where the damage number is not.
  const foe = prev.monsters.find((m) => m.uid === prev.activeMonsterUid);
  if (POWER_WORDS[sp.id]) pushFx(prev.player.x, prev.player.y + (foe && foe.y < prev.player.y ? 1 : -1), POWER_WORDS[sp.id], "#ffb03a");

  if (sp.light) {
    pushCombatFx(spellFxKind(sp), nextPlayer.x, nextPlayer.y, nextPlayer.x, nextPlayer.y, spellPower(sp));
    const msg = lightMessage(spName, sp, sp.light.minutes, true, curLang);
    ctx.spoken = msg;
    return { ...prev, player: nextPlayer, logs: addLog(logs, "system", msg), nextLogId: ctx.logId };
  }

  if (sp.kind === "heal") {
    const healAmt = randInt(sp.minVal, sp.maxVal) + healPowerBonus(prev.player);
    const over = healOver(nextPlayer, healAmt);
    nextPlayer.hp = over.player.hp;
    nextPlayer.overheal = over.player.overheal;
    const extra = over.grey > 0 ? (curLang === "pt" ? ` Sobrecura: +${over.grey} de vida cinza.` : ` Overheal: +${over.grey} grey life.`) : "";
    pushFx(nextPlayer.x, nextPlayer.y, `+${healAmt}`, "#16a34a");
    pushFlash(nextPlayer.x, nextPlayer.y, "#16a34a");
    pushCombatFx(spellFxKind(sp), nextPlayer.x, nextPlayer.y, nextPlayer.x, nextPlayer.y, spellPower(sp));
    const healMsg =
      curLang === "pt"
        ? `Você lançou ${spName} (-${sp.manaCost} MP) e curou ${over.healed} HP (${nextPlayer.hp}/${nextPlayer.maxHp}).${extra}`
        : `Cast ${spName} (-${sp.manaCost} MP) and healed ${over.healed} HP (${nextPlayer.hp}/${nextPlayer.maxHp}).${extra}`;
    logs = addLog(logs, "loot", healMsg);
    ctx.spoken = healMsg;
    if (activeMonster) {
      const turn = spendAction(prev.combatTurn ?? startCombatTurn(false, prev.player), "spell");
      if (turn.waitingCounter) scheduleCounterattack(activeMonster.uid, curLang);
      return {
        ...prev,
        player: nextPlayer,
        combatTurn: { ...turn, autoAttack: false },
        effects: effectsAfterCast(prev.effects, sp),
        logs,
        nextLogId: ctx.logId,
      };
    }
    return {
      ...prev,
      player: nextPlayer,
      effects: startCooldown(prev.effects, sp, prev.player),
      logs,
      nextLogId: ctx.logId,
    };
  }

  if (sp.kind === "shield" || sp.kind === "buff") {
    const shield = sp.kind === "shield";
    const color = shield ? "#0284c7" : "#d97706";
    if (shield) nextPlayer.shieldTurns = shieldHits(sp);
    pushFx(nextPlayer.x, nextPlayer.y, shield ? "SHIELD" : sp.effect !== "rage" ? spName : curLang === "pt" ? "FÚRIA!" : "RAGE!", color);
    pushFlash(nextPlayer.x, nextPlayer.y, color);
    pushCombatFx(spellFxKind(sp), nextPlayer.x, nextPlayer.y, nextPlayer.x, nextPlayer.y, spellPower(sp));
    const what = shield
      ? curLang === "pt"
        ? `-50% dano recebido por ${sp.turns ?? 1} turno(s).`
        : `-50% incoming damage for ${sp.turns ?? 1} turn(s).`
      : spellBlurb(sp)[curLang];
    const shMsg = curLang === "pt" ? `Você ativou ${spName} (-${sp.manaCost} MP): ${what}` : `Activated ${spName} (-${sp.manaCost} MP): ${what}`;
    logs = addLog(logs, "system", shMsg);
    ctx.spoken = shMsg;
    if (activeMonster) {
      return { ...prev, player: nextPlayer, effects: effectsAfterCast(prev.effects, sp, prev.player, activeMonster.templateId), logs, nextLogId: ctx.logId };
    }
    return {
      ...prev,
      player: nextPlayer,
      effects: sp.effect === "prism" ? effectsAfterCast(prev.effects, sp, prev.player) : startCooldown(prev.effects, sp, prev.player),
      logs,
      nextLogId: ctx.logId,
    };
  }

  if (activeMonster) {
    const spellBonus = spellPowerBonus(prev.player, prev.player.equippedWeapon);
    const dmg = withBestiaryBonus(prev.player, activeMonster.templateId, spellHit(prev.effects, sp, activeMonster, randInt(sp.minVal, sp.maxVal), spellBonus, prev.player));
    const nextMhp = Math.max(0, activeMonster.hp - dmg);
    const area = splash(ctx, sp, nextPlayer, activeMonster);
    nextPlayer = { ...area.player };
    const nextEffects = effectsAfterCast(prev.effects, sp, prev.player, activeMonster.templateId);
    const drained = Math.min(nextPlayer.maxHp - nextPlayer.hp, drainedHealth(sp, dmg, nextPlayer) + madnessHeal(nextPlayer, dmg));
    if (drained > 0) {
      nextPlayer.hp += drained;
      pushFx(nextPlayer.x, nextPlayer.y, `+${drained}`, "#16a34a");
    }
    const light = sharedLight(nextPlayer, sp, dmg);
    if (light > 0) {
      const friend = lightTarget(nextPlayer, playerIdRef.current, partyViewsFromWorld(playerIdRef.current, nextPlayer, prev.profileName, partyRef.current, peersRef.current));
      if (friend) {
        pushFx(friend.x, friend.y, `+${light}`, "#16a34a");
        queueSfx(() => publishMmo({ type: "party_heal", packetId: nextPacketId(), id: playerIdRef.current, healerName: prev.profileName, targetId: friend.id, amount: light, x: friend.x, y: friend.y, updatedAt: Date.now() }));
      } else if (nextPlayer.hp < nextPlayer.maxHp) {
        const gained = Math.min(nextPlayer.maxHp - nextPlayer.hp, light);
        nextPlayer.hp += gained;
        pushFx(nextPlayer.x, nextPlayer.y, `+${gained}`, "#16a34a");
      }
    }
    const tpl = MONSTERS[activeMonster.templateId];
    const mName = curLang === "pt" ? tpl.namePt : tpl.name;
    const element = spellElement(sp);
    const splatColor = element === "physical" ? "#ea580c" : SPLAT_COLORS[element];

    pushFx(activeMonster.x, activeMonster.y, `-${dmg}`, splatColor);
    pushFlash(activeMonster.x, activeMonster.y, splatColor);
    pushCombatFx(spellFxKind(sp), prev.player.x, prev.player.y, activeMonster.x, activeMonster.y, spellPower(sp));
    markElement(activeMonster.uid, spellElement(sp));

    logs = addLog(
      logs,
      "combat",
      curLang === "pt"
        ? `${spName} (-${sp.manaCost} MP) acertou ${mName} com ${dmg} de dano (HP ${nextMhp}/${activeMonster.maxHp})!`
        : `${spName} (-${sp.manaCost} MP) hit ${mName} for ${dmg} damage (HP ${nextMhp}/${activeMonster.maxHp})!`,
    );

    for (const line of area.lines) logs = addLog(logs, line.kind, line.text);

    if (nextMhp === 0) {
      const victory = handleVictory(
        nextPlayer,
        activeMonster,
        area.monsters,
        area.quests,
        curLang,
      );
      for (const line of victory.lootLines) {
        logs = addLog(logs, "loot", line);
      }
      ctx.spoken = victory.lootLines.join(" ");
      clearCombatTimers();
      queueSfx(() => playVictorySfx(victory.leveledUp));
      if (victory.leveledUp) {
        presentLevelUp(victory.player, victory.fromLevel, victory.toLevel, curLang);
      }
      return {
        ...prev,
        player: { ...victory.player, haul: sumHauls(area.haul, victory.player.haul) },
        roused: area.roused,
        monsters: victory.monsters,
        quests: victory.quests,
        activeMonsterUid: null,
        combatTurn: null,
        effects: effectsAfterFight(prev.effects, nextEffects.cooldowns),
        logs,
        nextLogId: ctx.logId,
      };
    }

    const updatedMonsters = area.monsters.map((m: MapMonster) =>
      m.uid === activeMonster.uid ? { ...m, hp: nextMhp } : m,
    );
    ctx.spoken =
      curLang === "pt" ? `${spName} causou ${dmg} em ${mName}.` : `${spName} dealt ${dmg} to ${mName}.`;
    if (area.lines.length > 0) ctx.spoken += ` ${area.lines[0].text}`;
    const nextTurn = spendAction(prev.combatTurn ?? startCombatTurn(false, prev.player), "spell");
    if (nextTurn.waitingCounter) scheduleCounterattack(activeMonster.uid, curLang);

    return {
      ...prev,
      player: nextPlayer,
      monsters: updatedMonsters,
      quests: area.quests,
      roused: area.roused,
      combatTurn: { ...nextTurn, autoAttack: false },
      effects: nextEffects,
      logs,
      nextLogId: ctx.logId,
    };
  }
  return null;
}
