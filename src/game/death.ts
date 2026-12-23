import { VOCATIONS } from "./data";
import { goldFromStacks } from "./coins";
import { spawnGravestone } from "./gravestone";
import { applyUnequip, equippedCount, removeInventoryItem, slotForItem } from "./helpers";
import type { DeathDrop, DeathReport, GameState, Lang, PlayerState } from "./types";


export const XP_LOSS_RATIO = 0.1;
export const BACKPACK_DROP_CHANCE = 0.5;
export const EQUIPPED_DROP_CHANCE = 0.1;

export function xpToReachLevel(level: number): number {
  let total = 0;
  for (let lv = 1; lv < level; lv++) total += lv * 50;
  return total;
}

export function totalXp(player: PlayerState): number {
  return xpToReachLevel(player.level) + player.xp;
}

export function statsForLevel(player: PlayerState, level: number): { maxHp: number; maxMana: number; nextXp: number } {
  const voc = VOCATIONS[player.vocation];
  return {
    maxHp: voc.maxHp + (level - 1) * 5,
    maxMana: voc.maxMana + (level - 1) * 4,
    nextXp: level * 50,
  };
}

export function applyXpLoss(player: PlayerState, ratio = XP_LOSS_RATIO): { player: PlayerState; xpLost: number } {
  const before = totalXp(player);
  const xpLost = Math.floor(before * ratio);
  let remaining = Math.max(0, before - xpLost);
  let level = 1;
  while (remaining >= level * 50) {
    remaining -= level * 50;
    level += 1;
  }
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
    return `Relatório de morte: perdeu ${report.xpLost} XP.${levelNote} Itens perdidos: ${drops}. O Depot permanece 100% seguro.${graveNote}`;
  }
  const levelNote =
    report.nextLevel < report.previousLevel
      ? ` Level dropped from ${report.previousLevel} to ${report.nextLevel}.`
      : "";
  const graveNote =
    report.drops.length > 0
      ? ` You died at (${report.x}, ${report.y})! Your dropped items remain on your gravestone — return there to recover them.`
      : ` You died at (${report.x}, ${report.y}).`;
  return `Death report: lost ${report.xpLost} XP.${levelNote} Items lost: ${drops}. The Depot remains 100% safe.${graveNote}`;
}

export function applyDeathPenalty(
  state: GameState,
  random: () => number = seededRandom(state.nextLogId + state.player.level * 17 + state.player.xp),
): { state: GameState; report: DeathReport } {
  const previousLevel = state.player.level;
  const xpResult = applyXpLoss(state.player);
  let player = xpResult.player;
  const drops: DeathDrop[] = [];

  const backpackStacks = player.inventory
    .map((entry) => {
      const worn = equippedCount(player, entry.item.id);
      return { item: entry.item, qty: Math.max(0, entry.qty - worn) };
    })
    .filter((entry) => entry.qty > 0);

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

  const equippedItems = [
    player.equipment.weapon,
    player.equipment.shield,
    player.equipment.head,
    player.equipment.armor,
    player.equipment.legs,
    player.equipment.boots,
    player.equippedRing,
  ];
  for (const item of equippedItems) {
    if (!item) continue;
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
    gold: goldFromStacks(player.inventory),
    hp: 0,
    dead: true,
    shieldTurns: 0,
  };

  const report: DeathReport = {
    xpLost: xpResult.xpLost,
    previousLevel,
    nextLevel: player.level,
    drops,
    depotSafe: true,
    x: state.player.x,
    y: state.player.y,
  };

  return {
    report,
    state: spawnGravestone(
      {
        ...state,
        player,
        deathReport: report,
      },
      drops,
    ),
  };
}
