import { tryAddGold, tryAddItem } from "./capacity";
import { goldFromStacks } from "./coins";
import { BRANCHES, ITEMS, MONSTERS, STARTER_SPELL } from "./data";
import { applyDeathPenalty, seededRandom, statsForLevel } from "./death";
import {
  equipmentAttackBonus,
  getZoneName,
  inventoryQty,
  removeInventoryItem,
} from "./helpers";
import { healPowerBonus, incomingDamage, spellPowerBonus } from "./stats";
import { hasLearnedSpell } from "./spells";
import { trainMagic, trainShielding, trainWeaponSkill } from "./skills";
import { EMPTY_EFFECTS, NATURALIST_REGEN, basicAttackDamage, cooldownLeft, decayControlEffects, effectsAfterCast, manaPerTurn, spellHitDamage, strongestSpell } from "./vocations";
import type {
  AfkHunt,
  GameState,
  HuntDurationId,
  HuntLootLine,
  HuntReport,
  HuntZoneId,
  Lang,
  MonsterTemplate,
  PlayerState,
  SpellDef,
} from "./types";

export const HUNT_DURATIONS: Record<HuntDurationId, { ms: number; encounters: number; labelPt: string; labelEn: string }> = {
  "1m": { ms: 60_000, encounters: 6, labelPt: "1 min", labelEn: "1 min" },
  "15m": { ms: 15 * 60_000, encounters: 18, labelPt: "15 min", labelEn: "15 min" },
  "30m": { ms: 30 * 60_000, encounters: 36, labelPt: "30 min", labelEn: "30 min" },
  "1h": { ms: 60 * 60_000, encounters: 72, labelPt: "1 hora", labelEn: "1 hour" },
};

export const HUNT_ZONES: Record<HuntZoneId, { difficultyPt: string; difficultyEn: string; monsters: string[] }> = {
  meadows: { difficultyPt: "Fácil", difficultyEn: "Easy", monsters: ["rat", "wolf"] },
  caves: { difficultyPt: "Médio", difficultyEn: "Medium", monsters: ["dwarf", "dwarf_soldier"] },
  havoc: { difficultyPt: "Difícil", difficultyEn: "Hard", monsters: ["orc", "giant_spider"] },
};

export function huntDurationMs(durationId: HuntDurationId): number {
  return HUNT_DURATIONS[durationId].ms;
}

export function huntRemainingMs(hunt: AfkHunt, now = Date.now()): number {
  return Math.max(0, hunt.endsAt - now);
}

export function huntIsReady(hunt: AfkHunt, now = Date.now()): boolean {
  return now >= hunt.endsAt;
}

export function formatHuntClock(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}

function randInt(random: () => number, min: number, max: number): number {
  return min + Math.floor(random() * (max - min + 1));
}

function addLootLine(lines: HuntLootLine[], itemId: string, qty: number): HuntLootLine[] {
  if (qty <= 0) return lines;
  const item = ITEMS[itemId];
  const existing = lines.find((line) => line.itemId === itemId);
  if (existing) {
    return lines.map((line) => (line.itemId === itemId ? { ...line, qty: line.qty + qty } : line));
  }
  return [...lines, { itemId, name: item.name, namePt: item.namePt, qty }];
}

function drinkPotion(player: PlayerState, itemId: "health_potion" | "mana_potion"): PlayerState {
  const item = ITEMS[itemId];
  if (inventoryQty(player.inventory, itemId) <= 0) return player;
  const inventory = removeInventoryItem(player.inventory, itemId, 1);
  return {
    ...player,
    inventory,
    gold: goldFromStacks(inventory),
    hp: Math.min(player.maxHp, player.hp + (item.healHp ?? 0)),
    mana: Math.min(player.maxMana, player.mana + (item.healMana ?? 0)),
  };
}

function applyXpGain(player: PlayerState, xpGain: number): PlayerState {
  let nextXp = player.xp + xpGain;
  let level = player.level;
  let nextXpCap = player.nextXp;
  let maxHp = player.maxHp;
  let maxMana = player.maxMana;
  let hp = player.hp;
  let mana = player.mana;
  while (nextXp >= nextXpCap) {
    nextXp -= nextXpCap;
    level += 1;
    const stats = statsForLevel(player, level);
    nextXpCap = stats.nextXp;
    maxHp = stats.maxHp;
    maxMana = stats.maxMana;
    hp = Math.min(maxHp, hp + Math.ceil(maxHp * 0.5));
    mana = Math.min(maxMana, mana + Math.ceil(maxMana * 0.5));
  }
  return { ...player, level, xp: nextXp, nextXp: nextXpCap, maxHp, maxMana, hp, mana };
}

function pickMonster(zone: HuntZoneId, random: () => number): MonsterTemplate {
  const ids = HUNT_ZONES[zone].monsters;
  return MONSTERS[ids[Math.floor(random() * ids.length)] ?? ids[0]];
}

function fightMonster(player: PlayerState, monster: MonsterTemplate, random: () => number): { player: PlayerState; won: boolean } {
  let next = { ...player };
  let monsterHp = monster.maxHp;
  const heals = [STARTER_SPELL, ...BRANCHES[next.branch].spells].filter((spell) => spell.kind === "heal" && hasLearnedSpell(next, spell.id));
  // Only the waits matter here; damage over time and debuffs stay a perk of playing yourself.
  let effects = EMPTY_EFFECTS;
  let rounds = 0;
  while (monsterHp > 0 && next.hp > 0 && rounds < 60) {
    rounds += 1;
    let spelled = false;
    for (let action = 0; action < 2 && monsterHp > 0; action += 1) {
      const cast = (spell: SpellDef) => {
        spelled = true;
        next = trainMagic({ ...next, mana: next.mana - spell.manaCost }, spell.manaCost, "pt").player;
        effects = effectsAfterCast(effects, spell);
      };
      const hurt = next.hp <= Math.ceil(next.maxHp * 0.5);
      const heal = heals.filter((spell) => next.mana >= spell.manaCost && cooldownLeft(effects, spell.id) === 0).sort((a, b) => b.maxVal - a.maxVal)[0];
      if (hurt && !spelled && heal) {
        cast(heal);
        next = { ...next, hp: Math.min(next.maxHp, next.hp + randInt(random, heal.minVal, heal.maxVal) + healPowerBonus(next)) };
        continue;
      }
      if (hurt && inventoryQty(next.inventory, "health_potion") > 0) {
        next = drinkPotion(next, "health_potion");
        continue;
      }
      const attack = spelled ? null : strongestSpell(next, effects);
      if (attack) {
        cast(attack);
        monsterHp = Math.max(0, monsterHp - spellHitDamage(attack, randInt(random, attack.minVal, attack.maxVal), spellPowerBonus(next, next.equippedWeapon)));
        continue;
      }
      const weapon = next.equippedWeapon;
      const rolled = randInt(random, weapon?.minDmg ?? 1, weapon?.maxDmg ?? 3);
      monsterHp = Math.max(0, monsterHp - basicAttackDamage(next, rolled, next.level - 1, equipmentAttackBonus(next)));
      next = trainWeaponSkill(next, "pt").player;
    }
    effects = decayControlEffects(effects);
    next = { ...next, mana: Math.min(next.maxMana, next.mana + manaPerTurn(next)) };
    if (monsterHp <= 0) break;
    for (let action = 0; action < 2 && next.hp > 0; action += 1) {
      const raw = incomingDamage(next, Math.max(1, Math.round(randInt(random, monster.minAtk, monster.maxAtk) * 0.62)));
      next = { ...next, hp: Math.max(0, next.hp - raw) };
      next = trainShielding(next, "pt").player;
    }
    if (next.branch === "naturalist" && next.hp > 0) {
      next = { ...next, hp: Math.min(next.maxHp, next.hp + NATURALIST_REGEN) };
    }
    if (next.mana < 8) next = drinkPotion(next, "mana_potion");
  }
  return { player: next, won: monsterHp <= 0 && next.hp > 0 };
}

export function startAfkHunt(
  state: GameState,
  zone: HuntZoneId,
  durationId: HuntDurationId,
  lang: Lang,
  now = Date.now(),
): { ok: boolean; state: GameState; message: string } {
  if (state.player.dead) {
    return {
      ok: false,
      state,
      message: lang === "pt" ? "REGRA BLOQUEADA: Reviva antes de caçar AFK." : "RULE BLOCKED: Respawn before AFK hunting.",
    };
  }
  if (state.hunt) {
    return {
      ok: false,
      state,
      message: lang === "pt" ? "REGRA BLOQUEADA: Já existe uma caça AFK em andamento." : "RULE BLOCKED: An AFK hunt is already running.",
    };
  }
  if (state.player.x > 9 || state.player.y < 6) {
    return {
      ok: false,
      state,
      message:
        lang === "pt"
          ? "REGRA BLOQUEADA: A caça AFK só pode começar na Vila Segura."
          : "RULE BLOCKED: AFK hunting can only start in Safe Village.",
    };
  }
  const duration = HUNT_DURATIONS[durationId];
  const hunt: AfkHunt = {
    id: `hunt-${now}`,
    zone,
    durationId,
    startedAt: now,
    endsAt: now + duration.ms,
    seed: (now + state.player.level * 97 + state.player.xp * 13 + state.nextLogId) >>> 0,
  };
  const zoneName = getZoneName(zone, lang);
  return {
    ok: true,
    state: { ...state, hunt, huntReport: null },
    message:
      lang === "pt"
        ? `Caça AFK iniciada em ${zoneName} por ${duration.labelPt}.`
        : `AFK hunt started in ${zoneName} for ${duration.labelEn}.`,
  };
}

export function finishAfkHuntNow(state: GameState, now = Date.now()): GameState {
  if (!state.hunt) return state;
  return { ...state, hunt: { ...state.hunt, endsAt: Math.min(state.hunt.endsAt, now) } };
}

export function simulateAfkHunt(state: GameState, lang: Lang, random?: () => number): { state: GameState; report: HuntReport } {
  const hunt = state.hunt;
  if (!hunt) {
    throw new Error("No AFK hunt to simulate");
  }
  const rng = random ?? seededRandom(hunt.seed);
  const encounters = HUNT_DURATIONS[hunt.durationId].encounters;
  let player = { ...state.player, dead: false };
  let monstersDefeated = 0;
  let xpGained = 0;
  let coinsCollected = 0;
  let coinsLeftBehind = 0;
  let itemsCollected: HuntLootLine[] = [];
  let leftBehind: HuntLootLine[] = [];
  let died = false;
  let deathReport = null as HuntReport["deathReport"];
  let gravestones = state.gravestones;

  for (let i = 0; i < encounters; i++) {
    const monster = pickMonster(hunt.zone, rng);
    const fight = fightMonster(player, monster, rng);
    player = fight.player;
    if (!fight.won) {
      died = true;
      const penalty = applyDeathPenalty(
        { ...state, player: { ...player, hp: 0, dead: true } },
        rng,
      );
      player = {
        ...penalty.state.player,
        hp: penalty.state.player.maxHp,
        mana: penalty.state.player.maxMana,
        dead: false,
        x: 5,
        y: 8,
      };
      deathReport = penalty.report;
      gravestones = penalty.state.gravestones;
      break;
    }
    monstersDefeated += 1;
    xpGained += monster.xp;
    player = applyXpGain(player, monster.xp);
    const goldGain = randInt(rng, monster.minGold, monster.maxGold);
    const goldLoot = tryAddGold(player, goldGain, lang);
    player = goldLoot.player;
    coinsCollected += goldLoot.taken;
    coinsLeftBehind += goldLoot.left;
    for (const drop of monster.drops) {
      if (rng() > drop.chance) continue;
      const item = ITEMS[drop.itemId];
      const loot = tryAddItem(player, item, 1, lang);
      player = loot.player;
      if (loot.taken > 0) itemsCollected = addLootLine(itemsCollected, item.id, loot.taken);
      if (loot.left > 0) leftBehind = addLootLine(leftBehind, item.id, loot.left);
    }
  }

  const report: HuntReport = {
    zone: hunt.zone,
    durationId: hunt.durationId,
    durationMs: HUNT_DURATIONS[hunt.durationId].ms,
    monstersDefeated,
    xpGained: died ? 0 : xpGained,
    died,
    deathReport,
    coinsCollected,
    itemsCollected,
    leftBehind,
    coinsLeftBehind,
    depotSafe: true,
  };

  return {
    report,
    state: {
      ...state,
      player: {
        ...player,
        x: 5,
        y: 8,
        facing: "east",
        dead: false,
      },
      hunt: null,
      huntReport: report,
      deathReport: deathReport,
      gravestones,
      activeMonsterUid: null,
      combatTurn: null,
    },
  };
}

export function claimAfkHunt(
  state: GameState,
  lang: Lang,
  now = Date.now(),
  random?: () => number,
): { ok: boolean; state: GameState; message: string; report: HuntReport | null } {
  if (!state.hunt) {
    return {
      ok: false,
      state,
      message: lang === "pt" ? "Nenhuma caça AFK para resgatar." : "No AFK hunt to claim.",
      report: null,
    };
  }
  if (!huntIsReady(state.hunt, now)) {
    return {
      ok: false,
      state,
      message:
        lang === "pt"
          ? `A caça ainda está em andamento (${formatHuntClock(huntRemainingMs(state.hunt, now))}).`
          : `The hunt is still running (${formatHuntClock(huntRemainingMs(state.hunt, now))}).`,
      report: null,
    };
  }
  const result = simulateAfkHunt(state, lang, random);
  return {
    ok: true,
    state: result.state,
    report: result.report,
    message: formatHuntReport(result.report, lang),
  };
}

function lootLabel(line: HuntLootLine, lang: Lang): string {
  const name = lang === "pt" ? line.namePt : line.name;
  return line.qty > 1 ? `${name} x${line.qty}` : name;
}

export function formatHuntReport(report: HuntReport, lang: Lang): string {
  const zone = getZoneName(report.zone, lang);
  const duration = lang === "pt" ? HUNT_DURATIONS[report.durationId].labelPt : HUNT_DURATIONS[report.durationId].labelEn;
  const items =
    report.itemsCollected.length === 0
      ? lang === "pt"
        ? "nenhum item"
        : "no items"
      : report.itemsCollected.map((line) => lootLabel(line, lang)).join(", ");
  const left =
    report.leftBehind.length === 0 && report.coinsLeftBehind <= 0
      ? lang === "pt"
        ? "nada"
        : "nothing"
      : [
          ...report.leftBehind.map((line) => lootLabel(line, lang)),
          report.coinsLeftBehind > 0 ? (lang === "pt" ? `${report.coinsLeftBehind} ouro` : `${report.coinsLeftBehind} gold`) : "",
        ]
          .filter(Boolean)
          .join(", ");
  if (lang === "pt") {
    const grave =
      report.died && (report.deathReport?.drops.length ?? 0) > 0
        ? ` Você morreu em (${report.deathReport?.x}, ${report.deathReport?.y})! Seus itens caídos ficaram na sua lápide — volte lá para recuperar.`
        : report.died
          ? ` Você morreu em (${report.deathReport?.x}, ${report.deathReport?.y}).`
          : "";
    const death = report.died
      ? ` Penalidade de morte: perdeu ${report.deathReport?.xpLost ?? 0} XP. O Depot permanece 100% seguro.${grave}`
      : ` XP ganho: ${report.xpGained}.`;
    return `Relatório de Caça: ${zone} · ${duration}. Monstros derrotados: ${report.monstersDefeated}.${death} Moedas na mochila: ${report.coinsCollected}. Itens: ${items}. Deixado para trás por falta de Cap: ${left}.`;
  }
  const grave =
    report.died && (report.deathReport?.drops.length ?? 0) > 0
      ? ` You died at (${report.deathReport?.x}, ${report.deathReport?.y})! Your dropped items remain on your gravestone — return there to recover them.`
      : report.died
        ? ` You died at (${report.deathReport?.x}, ${report.deathReport?.y}).`
        : "";
  const death = report.died
    ? ` Death penalty: lost ${report.deathReport?.xpLost ?? 0} XP. The Depot remains 100% safe.${grave}`
    : ` XP gained: ${report.xpGained}.`;
  return `Hunt Report: ${zone} · ${duration}. Monsters defeated: ${report.monstersDefeated}.${death} Coins in backpack: ${report.coinsCollected}. Items: ${items}. Left behind for lack of Cap: ${left}.`;
}
