import { crawl } from "./travel";
import { dungeonOf } from "../../game/adventure/crawl";
import { battleOf, fighting } from "../../game/battle/state";
import { applyEquip, applyUnequip, findInBag, findOwnedItemByQuery, potionGives, potionWait, removeInventoryItem, slotForItem } from "../../game/helpers";
import { lightMessage, lightUp } from "../../game/player/light";
import { readBook } from "../../game/player/scribe";
import { playBlockedSfx, playHealSfx, playSkillUpSfx, playUiSfx } from "../../game/audio/sfx";
import type { GameState, MaterialId, PlayerState } from "../../game/types";
import { equipBlock } from "../../game/combat/weapons";

import { bundle } from "./gather";
import type { ActionContext, ActionOf } from "./context";

/** Wearing, taking off and using what is in the bag. */
export function equip(ctx: ActionContext, action: ActionOf<"equip_item">): GameState {
  const { prev, curLang, queueSfx, addLog } = ctx;

  const { entry: found, worn } = findInBag(prev.player, action.itemQuery);
  if (!found) {
    const msg = worn
      ? curLang === "pt"
        ? `${worn.namePt} já está equipado.`
        : `${worn.name} is already equipped.`
      : curLang === "pt"
        ? `REGRA BLOQUEADA: Você não possui "${action.itemQuery}" no inventário.`
        : `RULE BLOCKED: You don't own "${action.itemQuery}" in your inventory.`;
    ctx.spoken = msg;
    queueSfx(playBlockedSfx);
    return {
      ...prev,
      logs: addLog(prev.logs, "blocked", msg),
      nextLogId: ctx.logId,
    };
  }
  if (found.item.kind === "shield" && prev.player.branch === "berserker") {
    const msg =
      curLang === "pt" ? "Berserker não pode usar escudo!" : "Berserker cannot use a shield!";
    ctx.spoken = msg;
    queueSfx(playBlockedSfx);
    return {
      ...prev,
      logs: addLog(prev.logs, "blocked", msg),
      nextLogId: ctx.logId,
    };
  }
  const blocked = equipBlock(prev.player, found.item, curLang);
  if (blocked) {
    const msg = blocked;
    ctx.spoken = msg;
    queueSfx(playBlockedSfx);
    return {
      ...prev,
      logs: addLog(prev.logs, "blocked", msg),
      nextLogId: ctx.logId,
    };
  }
  const slot = slotForItem(found.item);
  if (!slot) {
    const msg =
      curLang === "pt"
        ? "Esse item é consumível, não equipável."
        : "That item is a consumable, not equippable.";
    ctx.spoken = msg;
    queueSfx(playBlockedSfx);
    return {
      ...prev,
      logs: addLog(prev.logs, "blocked", msg),
      nextLogId: ctx.logId,
    };
  }
  const iName = curLang === "pt" ? found.item.namePt : found.item.name;
  const bonusBits: string[] = [];
  if (found.item.minDmg !== undefined && found.item.maxDmg !== undefined) {
    bonusBits.push(
      curLang === "pt"
        ? `${found.item.minDmg}–${found.item.maxDmg} dano`
        : `${found.item.minDmg}–${found.item.maxDmg} dmg`,
    );
  }
  if (found.item.atkBonus) bonusBits.push(`+${found.item.atkBonus} ATK`);
  if (found.item.defBonus) bonusBits.push(`+${found.item.defBonus} DEF`);
  if (found.item.spellBonus) bonusBits.push(`+${found.item.spellBonus} spell`);
  const bonusText = bonusBits.length > 0 ? ` (${bonusBits.join(", ")})` : "";
  const msg =
    curLang === "pt" ? `Equipou ${iName}${bonusText}.` : `Equipped ${iName}${bonusText}.`;
  ctx.spoken = msg;
  queueSfx(playUiSfx);
  return {
    ...prev,
    player: applyEquip(prev.player, found.item),
    logs: addLog(prev.logs, "system", msg),
    nextLogId: ctx.logId,
  };
}

export function unequip(ctx: ActionContext, action: ActionOf<"unequip_item">): GameState {
  const { prev, curLang, queueSfx, addLog } = ctx;

  const current =
    action.slot === "ring"
      ? prev.player.equippedRing
      : prev.player.equipment[action.slot];
  if (!current) {
    const msg =
      curLang === "pt"
        ? "REGRA BLOQUEADA: Esse espaço já está vazio."
        : "RULE BLOCKED: That slot is already empty.";
    ctx.spoken = msg;
    queueSfx(playBlockedSfx);
    return {
      ...prev,
      logs: addLog(prev.logs, "blocked", msg),
      nextLogId: ctx.logId,
    };
  }
  const iName = curLang === "pt" ? current.namePt : current.name;
  const msg = curLang === "pt" ? `Desequipou ${iName}.` : `Unequipped ${iName}.`;
  ctx.spoken = msg;
  queueSfx(playUiSfx);
  return {
    ...prev,
    player: applyUnequip(prev.player, action.slot),
    logs: addLog(prev.logs, "system", msg),
    nextLogId: ctx.logId,
  };
}

export function useItem(ctx: ActionContext, action: ActionOf<"use_item">): GameState {
  const { prev, curLang, queueSfx, addLog } = ctx;
  const { pushFx, pushCombatFx } = ctx.app;

  const found = findOwnedItemByQuery(prev.player.inventory, action.itemQuery);
  if (!found) {
    const msg =
      curLang === "pt"
        ? `REGRA BLOQUEADA: Você não possui "${action.itemQuery}" no inventário. Nenhuma ação executada.`
        : `RULE BLOCKED: You don't own "${action.itemQuery}" in your inventory. No action taken.`;
    ctx.spoken = msg;
    queueSfx(playBlockedSfx);
    return {
      ...prev,
      logs: addLog(prev.logs, "blocked", msg),
      nextLogId: ctx.logId,
    };
  }
  // One bottle at a time, and the finer ones go down sooner.
  const sip = battleOf(prev).sip - Date.now();
  if (found.item.book) {
    const read = readBook(prev.player, found.item, fighting(prev), curLang);
    ctx.spoken = read.message;
    queueSfx(read.ok ? playSkillUpSfx : playBlockedSfx);
    if (read.ok) pushCombatFx("heal_sparkles", prev.player.x, prev.player.y, prev.player.x, prev.player.y);
    return { ...prev, player: read.player, logs: addLog(prev.logs, read.ok ? "loot" : "blocked", read.message), nextLogId: ctx.logId };
  }
  if (found.item.kind === "consumable" && !found.item.light && sip > 0) {
    ctx.spoken = curLang === "pt" ? "Espere um instante para beber outra." : "Wait a moment before the next one.";
    queueSfx(playBlockedSfx);
    return prev;
  }
  if (found.item.kind !== "consumable") {
    const iName = curLang === "pt" ? found.item.namePt : found.item.name;
    const msg =
      curLang === "pt"
        ? `${iName} é um equipamento. Diga "equipar ${iName}" para usar.`
        : `${iName} is equipment. Say "equip ${iName}" to wear it.`;
    ctx.spoken = msg;
    return {
      ...prev,
      logs: addLog(prev.logs, "system", msg),
      nextLogId: ctx.logId,
    };
  }
  if (found.item.light) {
    const lit = lightUp(prev.player, found.item.light, "torch", Date.now());
    const msg = lightMessage(curLang === "pt" ? found.item.namePt : found.item.name, null, found.item.light.minutes, Boolean(lit), curLang);
    ctx.spoken = msg;
    queueSfx(lit ? playUiSfx : playBlockedSfx);
    return {
      ...prev,
      player: lit ? { ...lit, inventory: removeInventoryItem(lit.inventory, found.item.id) } : prev.player,
      logs: addLog(prev.logs, lit ? "system" : "blocked", msg),
      nextLogId: ctx.logId,
    };
  }
  if (found.item.id.startsWith("bundle_")) return bundle(ctx, { type: "bundle", material: found.item.id.slice(7) as MaterialId, open: true });
  if (dungeonOf(found.item.id)) return crawl(ctx, { type: "crawl_enter", keyId: found.item.id });
  if (!found.item.healHp && !found.item.healMana) {
    const msg = curLang === "pt" ? `${found.item.namePt} não se usa daqui.` : `${found.item.name} is of no use here.`;
    ctx.spoken = msg;
    queueSfx(playBlockedSfx);
    return { ...prev, logs: addLog(prev.logs, "blocked", msg), nextLogId: ctx.logId };
  }
  const nextInv = removeInventoryItem(prev.player.inventory, found.item.id);
  const nextHp = Math.min(prev.player.maxHp, prev.player.hp + potionGives(prev.player, found.item, "healHp"));
  const nextMana = Math.min(prev.player.maxMana, prev.player.mana + potionGives(prev.player, found.item, "healMana"));
  const nextPlayer: PlayerState = {
    ...prev.player,
    hp: nextHp,
    mana: nextMana,
    inventory: nextInv,
  };
  const iName = curLang === "pt" ? found.item.namePt : found.item.name;
  if (found.item.healHp) {
    pushFx(prev.player.x, prev.player.y, String(potionGives(prev.player, found.item, "healHp")), "#16a34a", "heal");
    pushCombatFx("heal_sparkles", prev.player.x, prev.player.y, prev.player.x, prev.player.y);
  }
  if (found.item.healMana) {
    pushFx(prev.player.x, prev.player.y, `+${potionGives(prev.player, found.item, "healMana")} MP`, "#0284c7");
  }
  const logs = addLog(
    prev.logs,
    "loot",
    curLang === "pt"
      ? `Usou ${iName} (HP ${nextHp}/${prev.player.maxHp}, MP ${nextMana}/${prev.player.maxMana}).`
      : `Used ${iName} (HP ${nextHp}/${prev.player.maxHp}, MP ${nextMana}/${prev.player.maxMana}).`,
  );
  ctx.spoken = logs[0].text;
  queueSfx(playHealSfx);
  return {
    ...prev,
    player: nextPlayer,
    battle: { ...battleOf(prev), sip: Date.now() + potionWait(found.item), sipWait: potionWait(found.item) },
    logs,
    nextLogId: ctx.logId,
  };
}
