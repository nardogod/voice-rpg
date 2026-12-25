import { canReach, canSpendAction, spendAction, startCombatTurn } from "../../game/combat/combat";
import { MONSTERS } from "../../game/content/data";
import { markElement } from "../../game/art/elementFx";
import { weaponFxKind } from "../../game/art/fx";
import { equipmentAttackBonus, findOwnedItemByQuery, ownedEntries, randInt } from "../../game/helpers";
import { foeIntent } from "../../game/combat/monsterTurn";
import { withBestiaryBonus } from "../../game/player/progress";
import { playAttackSfx, playBlockedSfx, playSkillUpSfx, playVictorySfx } from "../../game/audio/sfx";
import { trainWeaponSkill } from "../../game/player/skills";
import type { GameState, MapMonster } from "../../game/types";
import { basicAttackDamage, basicHit, dazeAfterHit, effectsAfterFight, layCurse, madnessHeal, spendFocus } from "../../game/combat/vocations";
import { sumHauls } from "../../game/combat/area";
import { splash } from "./splash";
import type { ActionContext, ActionOf } from "./context";

/** A plain attack with the weapon in hand. */
export function attack(ctx: ActionContext, action: ActionOf<"attack" | "auto_attack">): GameState {
  const { prev, curLang, activeMonster, queueSfx, addLog } = ctx;
  const { pushFx, pushFlash, pushCombatFx, presentLevelUp, handleVictory, clearCombatTimers, scheduleCounterattack } = ctx.app;

  if (action.type === "attack" && action.namedItem) {
    const owned = findOwnedItemByQuery(ownedEntries(prev.player), action.namedItem);
    if (!owned || owned.item.kind !== "weapon") {
      const eqName = prev.player.equippedWeapon
        ? curLang === "pt"
          ? prev.player.equippedWeapon.namePt
          : prev.player.equippedWeapon.name
        : curLang === "pt"
          ? "mãos"
          : "fists";
      const targetX = activeMonster ? activeMonster.x : prev.player.x;
      const targetY = activeMonster ? activeMonster.y : prev.player.y;
      pushFx(targetX, targetY, curLang === "pt" ? "BLOQ" : "0", "#475569");
      const msg =
        curLang === "pt"
          ? `REGRA BLOQUEADA: Você não possui "${action.namedItem}". Arma equipada: ${eqName}. 0 de dano causado.`
          : `RULE BLOCKED: You don't own "${action.namedItem}". Equipped: ${eqName}. 0 damage dealt.`;
      ctx.spoken = msg;
      queueSfx(playBlockedSfx);
      return {
        ...prev,
        logs: addLog(prev.logs, "blocked", msg),
        nextLogId: ctx.logId,
      };
    }
  }

  if (!activeMonster) {
    const msg =
      curLang === "pt"
        ? "Nenhum inimigo em combate. Ande até um monstro para lutar."
        : "No enemy in combat. Move next to a monster to fight.";
    ctx.spoken = msg;
    queueSfx(playBlockedSfx);
    return { ...prev, logs: addLog(prev.logs, "system", msg), nextLogId: ctx.logId };
  }

  const turn = prev.combatTurn ?? startCombatTurn(action.type === "auto_attack", prev.player);
  const gate = canSpendAction(turn, "attack");
  if (!gate.ok) {
    const msg =
      curLang === "pt"
        ? "Aguarde o contra-ataque do monstro."
        : "Wait for the monster counterattack.";
    ctx.spoken = msg;
    queueSfx(playBlockedSfx);
    return { ...prev, logs: addLog(prev.logs, "blocked", msg), nextLogId: ctx.logId };
  }
  if (!canReach(prev.player, activeMonster)) {
    const msg =
      curLang === "pt"
        ? "REGRA BLOQUEADA: O monstro está fora do alcance da arma."
        : "RULE BLOCKED: The monster is out of weapon range.";
    ctx.spoken = msg;
    queueSfx(playBlockedSfx);
    return { ...prev, logs: addLog(prev.logs, "blocked", msg), nextLogId: ctx.logId };
  }

  const weapon = prev.player.equippedWeapon;
  const levelBonus = prev.player.level - 1;
  const gearAtk = equipmentAttackBonus(prev.player);
  const dmg = withBestiaryBonus(prev.player, activeMonster.templateId, basicHit(prev.effects, basicAttackDamage(
    prev.player,
    randInt(weapon?.minDmg ?? 1, weapon?.maxDmg ?? 3),
    levelBonus,
    gearAtk,
  ), weapon?.element, activeMonster.templateId));
  const trainedAttack = trainWeaponSkill(prev.player, curLang);
  const stolen = Math.min(prev.player.maxHp - prev.player.hp, madnessHeal(prev.player, dmg));
  if (stolen > 0) {
    trainedAttack.player = { ...trainedAttack.player, hp: trainedAttack.player.hp + stolen };
    pushFx(prev.player.x, prev.player.y, `+${stolen}`, "#16a34a");
  }
  if (trainedAttack.advanced) queueSfx(playSkillUpSfx);
  const nextMhp = Math.max(0, activeMonster.hp - dmg);
  const tpl = MONSTERS[activeMonster.templateId];
  const mName = curLang === "pt" ? tpl.namePt : tpl.name;
  const wName = weapon
    ? curLang === "pt"
      ? weapon.namePt
      : weapon.name
    : curLang === "pt"
      ? "mãos"
      : "fists";

  pushFx(activeMonster.x, activeMonster.y, `-${dmg}`, "#dc2626");
  pushFlash(activeMonster.x, activeMonster.y, "#ffffff");
  const struck = dazeAfterHit(prev.effects, prev.player, activeMonster.templateId);
  const effects = layCurse(spendFocus(struck), prev.player);
  pushCombatFx(
    weaponFxKind(weapon, prev.player.branch),
    prev.player.x,
    prev.player.y,
    activeMonster.x,
    activeMonster.y,
  );
  markElement(activeMonster.uid, weapon?.element ?? "physical");
  queueSfx(playAttackSfx);

  let logs = addLog(
    prev.logs,
    "combat",
    curLang === "pt"
      ? `Você atacou ${mName} com ${wName} causando ${dmg} de dano (HP ${nextMhp}/${activeMonster.maxHp}).`
      : `You hit ${mName} with ${wName} for ${dmg} damage (HP ${nextMhp}/${activeMonster.maxHp}).`,
  );
  for (const line of trainedAttack.messages) {
    logs = addLog(logs, "system", line);
  }
  const dazed = nextMhp > 0 && struck !== prev.effects;
  if (dazed) logs = addLog(logs, "combat", `${mName}: ${foeIntent(effects, curLang)}.`);

  const area = splash(ctx, null, trainedAttack.player, activeMonster);
  for (const line of area.lines) logs = addLog(logs, line.kind, line.text);

  if (nextMhp === 0) {
    const victory = handleVictory(
      area.player,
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
      effects: effectsAfterFight(prev.effects),
      logs,
      nextLogId: ctx.logId,
    };
  }

  const updatedMonsters = area.monsters.map((m: MapMonster) =>
    m.uid === activeMonster.uid ? { ...m, hp: nextMhp } : m,
  );
  ctx.spoken =
    (curLang === "pt" ? `${dmg} de dano em ${mName}.` : `${dmg} damage to ${mName}.`) +
    (dazed ? ` ${foeIntent(effects, curLang)}.` : "");
  const nextTurn = spendAction(
    { ...turn, autoAttack: turn.autoAttack || action.type === "auto_attack" },
    "attack",
  );
  if (nextTurn.waitingCounter) scheduleCounterattack(activeMonster.uid, curLang);

  return {
    ...prev,
    player: area.player,
    monsters: updatedMonsters,
    quests: area.quests,
    roused: area.roused,
    combatTurn: nextTurn,
    effects,
    logs,
    nextLogId: ctx.logId,
  };
}
