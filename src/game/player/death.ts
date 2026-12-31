import { MAX_LEVEL, xpForLevel } from "../content/config";
import { goldFromStacks } from "./coins";
import { MATERIALS } from "./progress";
import { dropRun, outsideOf } from "../adventure/crawl";
import { spawnGravestone } from "./gravestone";
import { applyUnequip, removeInventoryItem, slotForItem, wornItems } from "../helpers";
import { vocationPools } from "../combat/stats";
import { lifeMore, manaMore } from "./traits";
import type { DeathDrop, DeathReport, GameState, Lang, MaterialId, PlayerState } from "../types";


export const XP_LOSS_RATIO = 0.1;
export const BACKPACK_DROP_CHANCE = 0.5;
export const EQUIPPED_DROP_CHANCE = 0.1;

export function xpToReachLevel(level: number): number {
  let total = 0;
  for (let lv = 1; lv < level; lv++) total += xpForLevel(lv);
  return total;
}

export function totalXp(player: PlayerState): number {
  return xpToReachLevel(player.level) + player.xp;
}

/** Health and mana at a level, with what was put into them. */
export function statsForLevel(player: PlayerState, level: number): { maxHp: number; maxMana: number; nextXp: number } {
  const pools = vocationPools(player, level);
  return { ...pools, maxHp: Math.round(pools.maxHp * lifeMore(player)), maxMana: Math.round(pools.maxMana * manaMore(player)) };
}

export function applyXpLoss(player: PlayerState, ratio = XP_LOSS_RATIO): { player: PlayerState; xpLost: number } {
  const before = totalXp(player);
  const xpLost = Math.floor(before * ratio);
  let remaining = Math.max(0, before - xpLost);
  let level = 1;
  while (level < MAX_LEVEL && remaining >= xpForLevel(level)) {
    remaining -= xpForLevel(level);
    level += 1;
  }
  // What was put into the attributes stays as it was, whatever level is left.
  player = { ...player, progress: { ...player.progress, peak: Math.max(player.level, player.progress?.peak ?? 0) } };
  const stats = statsForLevel(player, level);
  return {
    xpLost,
    player: {
      ...player,
      level,
      xp: remaining,
      nextXp: stats.nextXp,
      maxHp: stats.maxHp,
      maxMana: stats.maxMana,
      hp: 0,
    },
  };
}

export function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

function dropLabel(drop: DeathDrop, lang: Lang): string {
  const name = lang === "pt" ? drop.namePt : drop.name;
  return drop.qty > 1 ? `${name} x${drop.qty}` : name;
}

function materialNote(report: DeathReport, lang: Lang): string {
  const lost = (Object.entries(report.materials) as [MaterialId, number][]).filter(([, qty]) => qty > 0).map(([id, qty]) => `${MATERIALS[id][lang === "pt" ? "namePt" : "name"]} x${qty}`);
  if (lost.length === 0) return "";
  return lang === "pt" ? ` Materiais da bolsa de criação perdidos: ${lost.join(", ")}.` : ` Materials lost from the crafting bag: ${lost.join(", ")}.`;
}

export function formatDeathReport(report: DeathReport, lang: Lang): string {
  const drops =
    report.drops.length === 0
      ? lang === "pt"
        ? "nenhum item caiu"
        : "no items dropped"
      : report.drops.map((drop) => dropLabel(drop, lang)).join(", ");
  if (lang === "pt") {
    const levelNote =
      report.nextLevel < report.previousLevel
        ? ` Nível caiu de ${report.previousLevel} para ${report.nextLevel}.`
        : "";
    const graveNote =
      report.drops.length > 0
        ? ` Você morreu em (${report.x}, ${report.y})! Seus itens caídos ficaram na sua lápide — volte lá para recuperar.`
        : ` Você morreu em (${report.x}, ${report.y}).`;
    return `Relatório de morte: perdeu ${report.xpLost} XP.${levelNote} Itens perdidos: ${drops}.${materialNote(report, lang)} O Depot permanece 100% seguro.${graveNote}`;
  }
  const levelNote =
    report.nextLevel < report.previousLevel
      ? ` Level dropped from ${report.previousLevel} to ${report.nextLevel}.`
      : "";
  const graveNote =
    report.drops.length > 0
      ? ` You died at (${report.x}, ${report.y})! Your dropped items remain on your gravestone — return there to recover them.`
      : ` You died at (${report.x}, ${report.y}).`;
  return `Death report: lost ${report.xpLost} XP.${levelNote} Items lost: ${drops}.${materialNote(report, lang)} The Depot remains 100% safe.${graveNote}`;
}

export function applyDeathPenalty(
  state: GameState,
  random: () => number = seededRandom(state.nextLogId + state.player.level * 17 + state.player.xp),
): { state: GameState; report: DeathReport } {
  // Whoever falls in a dungeon is found at its door, where the grave can be reached.
  // In a group the body stays, so a friend can raise it.
  const grave = state.player.run?.group ? outsideOf(state.player) : null;
  if (!grave) state = dropRun(state);
  const previousLevel = state.player.level;
  const xpResult = applyXpLoss(state.player);
  let player = xpResult.player;
  const drops: DeathDrop[] = [];

  const backpackStacks = player.inventory;

  for (const stack of backpackStacks) {
    if (random() >= BACKPACK_DROP_CHANCE) continue;
    player = {
      ...player,
      inventory: removeInventoryItem(player.inventory, stack.item.id, stack.qty),
    };
    drops.push({
      itemId: stack.item.id,
      name: stack.item.name,
      namePt: stack.item.namePt,
      qty: stack.qty,
    });
  }

  for (const item of wornItems(player)) {
    if (random() >= EQUIPPED_DROP_CHANCE) continue;
    const slot = slotForItem(item);
    if (slot) player = applyUnequip(player, slot);
    player = {
      ...player,
      inventory: removeInventoryItem(player.inventory, item.id, 1),
    };
    drops.push({ itemId: item.id, name: item.name, namePt: item.namePt, qty: 1 });
  }

  player = {
    ...player,
    mana: Math.min(player.mana, player.maxMana),
    gold: goldFromStacks(player.inventory),
    hp: 0,
    dead: true,
    shieldTurns: 0,
  };

  // The crafting bag is lost for good; what was put away in the Depot is not touched.
  const { dig: _dig, ...idle } = player;
  const { materials } = player.progress;
  player = { ...idle, progress: { ...player.progress, materials: {} } };

  const report: DeathReport = {
    xpLost: xpResult.xpLost,
    previousLevel,
    nextLevel: player.level,
    drops,
    materials,
    depotSafe: true,
    x: state.player.x,
    y: state.player.y,
  };

  const fallen: GameState = { ...state, player, deathReport: report };
  if (!grave) return { report, state: spawnGravestone(fallen, drops) };
  const outside = spawnGravestone({ ...fallen, player: { ...player, ...grave } }, drops);
  return { report, state: { ...outside, player } };
}
