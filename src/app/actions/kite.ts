import { canReach, findKiteStep, spendAction, startCombatTurn } from "../../game/combat/combat";
import { markElement } from "../../game/art/elementFx";
import { spellElement } from "../../game/combat/elements";
import { spellFxKind, spellPower, weaponFxKind } from "../../game/art/fx";
import { equipmentAttackBonus, randInt } from "../../game/helpers";
import { withBestiaryBonus } from "../../game/player/progress";
import { playAttackSfx, playBlockedSfx, playSkillUpSfx, playSpellSfx, playStepSfx, playVictorySfx } from "../../game/audio/sfx";
import { trainMagic, trainWeaponSkill } from "../../game/player/skills";
import { spellPowerBonus } from "../../game/combat/stats";
import type { GameState, MapMonster, PlayerState } from "../../game/types";
import {
  basicAttackDamage, basicHit, dazeAfterHit, drainedHealth, effectsAfterCast, effectsAfterFight, layCurse,
  madnessHeal, ownPrice, spellHit, spendFocus, strongestSpell,
} from "../../game/combat/vocations";
import { webbedMessage } from "../shared";
import type { ActionContext } from "./context";

/** A step back and a shot in the same turn. */
export function kite(ctx: ActionContext): GameState {
  const { activeMonster, curLang, queueSfx, prev, addLog } = ctx;
  const { pushFx, pushCombatFx, presentLevelUp, handleVictory, clearCombatTimers, scheduleCounterattack } = ctx.app;

  if (!activeMonster) {
    const msg = curLang === "pt" ? "Kaitar só funciona em combate." : "Kite only works in combat.";
    ctx.spoken = msg;
    queueSfx(playBlockedSfx);
    return { ...prev, logs: addLog(prev.logs, "blocked", msg), nextLogId: ctx.logId };
  }
  const turn = prev.combatTurn ?? startCombatTurn(false, prev.player);
  if (prev.effects.webTicks > 0) {
    const msg = webbedMessage(curLang);
    ctx.spoken = msg;
    queueSfx(playBlockedSfx);
    return { ...prev, logs: addLog(prev.logs, "blocked", msg), nextLogId: ctx.logId };
  }
  if (turn.waitingCounter || turn.actionsLeft < 2 || turn.walked) {
    const msg =
      curLang === "pt"
        ? "REGRA BLOQUEADA: Kaitar precisa de um passo e um ataque livres no turno."
        : "RULE BLOCKED: Kite needs a step and an attack left in the turn.";
    ctx.spoken = msg;
    queueSfx(playBlockedSfx);
    return { ...prev, logs: addLog(prev.logs, "blocked", msg), nextLogId: ctx.logId };
  }
  const step = findKiteStep(prev.player, activeMonster, prev.monsters);
  if (!step) {
    const msg =
      curLang === "pt"
        ? "REGRA BLOQUEADA: Não há SQM livre para kaitar."
        : "RULE BLOCKED: No free tile to kite onto.";
    ctx.spoken = msg;
    queueSfx(playBlockedSfx);
    return { ...prev, logs: addLog(prev.logs, "blocked", msg), nextLogId: ctx.logId };
  }
  const movedPlayer: PlayerState = {
    ...prev.player,
    x: step.x,
    y: step.y,
    facing: step.dir,
  };
  queueSfx(playStepSfx);
  const spell = strongestSpell(prev.player, prev.effects);
  const useSpell =
    !canReach(movedPlayer, activeMonster) &&
    spell !== null;
  let nextMonsterHp = activeMonster.hp;
  let nextMana = movedPlayer.mana;
  let nextEffects = prev.effects;
  let hitText = "";
  let trainedPlayer = movedPlayer;
  if (canReach(movedPlayer, activeMonster)) {
    const weapon = movedPlayer.equippedWeapon;
    const dmg = withBestiaryBonus(prev.player, activeMonster.templateId, basicHit(prev.effects, basicAttackDamage(
      movedPlayer,
      randInt(weapon?.minDmg ?? 1, weapon?.maxDmg ?? 3),
      movedPlayer.level - 1,
      equipmentAttackBonus(movedPlayer),
    ), weapon?.element, activeMonster.templateId));
    const trained = trainWeaponSkill(movedPlayer, curLang);
    trainedPlayer = { ...trained.player, hp: Math.min(trained.player.maxHp, trained.player.hp + madnessHeal(trained.player, dmg)) };
    if (trained.advanced) queueSfx(playSkillUpSfx);
    nextMonsterHp = Math.max(0, activeMonster.hp - dmg);
    nextEffects = layCurse(spendFocus(dazeAfterHit(prev.effects, movedPlayer, activeMonster.templateId)), movedPlayer);
    const wName = weapon
      ? curLang === "pt"
        ? weapon.namePt
        : weapon.name
      : curLang === "pt"
        ? "mãos"
        : "fists";
    hitText =
      (curLang === "pt"
        ? `Kaitou e atacou com ${wName} causando ${dmg} de dano.`
        : `Kited and hit with ${wName} for ${dmg} damage.`) +
      (trained.messages.length > 0 ? ` ${trained.messages.join(" ")}` : "");
    pushFx(activeMonster.x, activeMonster.y, `-${dmg}`, "#dc2626");
    pushCombatFx(
      weaponFxKind(movedPlayer.equippedWeapon, movedPlayer.branch),
      movedPlayer.x,
      movedPlayer.y,
      activeMonster.x,
      activeMonster.y,
    );
    markElement(activeMonster.uid, weapon?.element ?? "physical");
    queueSfx(playAttackSfx);
  } else if (useSpell && spell) {
    nextMana -= spell.manaCost;
    const trained = trainMagic({ ...movedPlayer, mana: nextMana }, spell.manaCost, curLang);
    trainedPlayer = trained.player;
    if (trained.advanced) queueSfx(playSkillUpSfx);
    const dmg = withBestiaryBonus(prev.player, activeMonster.templateId, spellHit(
      prev.effects,
      spell,
      activeMonster,
      randInt(spell.minVal, spell.maxVal),
      spellPowerBonus(movedPlayer, movedPlayer.equippedWeapon),
      movedPlayer,
    ));
    nextMonsterHp = Math.max(0, activeMonster.hp - dmg);
    nextEffects = effectsAfterCast(prev.effects, spell, prev.player, activeMonster.templateId);
    trainedPlayer = ownPrice(trainedPlayer, spell);
    trainedPlayer = { ...trainedPlayer, hp: Math.min(trainedPlayer.maxHp, trainedPlayer.hp + drainedHealth(spell, dmg, trainedPlayer) + madnessHeal(trainedPlayer, dmg)) };
    hitText =
      (curLang === "pt"
        ? `Kaitou e lançou ${spell.namePt} causando ${dmg} de dano.`
        : `Kited and cast ${spell.name} for ${dmg} damage.`) +
      (trained.messages.length > 0 ? ` ${trained.messages.join(" ")}` : "");
    pushFx(activeMonster.x, activeMonster.y, `-${dmg}`, spell.fxColor);
    pushCombatFx(spellFxKind(spell), movedPlayer.x, movedPlayer.y, activeMonster.x, activeMonster.y, spellPower(spell));
    markElement(activeMonster.uid, spellElement(spell));
    queueSfx(() => playSpellSfx(spell.kind));
  } else {
    hitText =
      curLang === "pt"
        ? "Kaitou, mas o ataque não alcançou o monstro."
        : "Kited, but the attack could not reach the monster.";
  }
  ctx.spoken = hitText;
  const nextTurn = spendAction(spendAction(turn, "walk"), useSpell ? "spell" : "attack");
  if (nextMonsterHp === 0) {
    const victory = handleVictory(
      { ...trainedPlayer, mana: nextMana },
      activeMonster,
      prev.monsters,
      prev.quests,
      curLang,
    );
    clearCombatTimers();
    queueSfx(() => playVictorySfx(victory.leveledUp));
    if (victory.leveledUp) {
      presentLevelUp(victory.player, victory.fromLevel, victory.toLevel, curLang);
    }
    return {
      ...prev,
      player: victory.player,
      monsters: victory.monsters,
      quests: victory.quests,
      activeMonsterUid: null,
      combatTurn: null,
      effects: effectsAfterFight(prev.effects, nextEffects.cooldowns),
      logs: addLog(addLog(prev.logs, "combat", hitText), "loot", victory.lootLines.join(" ")),
      nextLogId: ctx.logId,
    };
  }
  scheduleCounterattack(activeMonster.uid, curLang);
  return {
    ...prev,
    player: { ...trainedPlayer, mana: nextMana },
    monsters: prev.monsters.map((m: MapMonster) =>
      m.uid === activeMonster.uid ? { ...m, hp: nextMonsterHp } : m,
    ),
    combatTurn: nextTurn,
    effects: nextEffects,
    logs: addLog(prev.logs, "combat", hitText),
    nextLogId: ctx.logId,
  };
}
