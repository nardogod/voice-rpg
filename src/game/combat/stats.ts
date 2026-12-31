import { toughness } from "../player/traits";
import { armInHand } from "./shieldArm";
import { perkSum } from "../player/mastery";
import { maxCap } from "../player/capacity";
import { xpForLevel } from "../content/config";
import { VOCATIONS } from "../content/data";
import { gearBonus, gearPower, powerName } from "../player/progress";
import { distanceSkillBonus, magicSkillBonus, meleeSkillBonus, shieldingSkillBonus } from "../player/skills";
import type { BranchId, DamageElement, ItemDef, Lang, PlayerState, VocationId } from "../types";

export interface CombatStats {
  atk: number;
  def: number;
  mag: number;
  arq: number;
}

export interface LevelGrowth extends CombatStats {
  hp: number;
  mp: number;
  cap: number;
}

export interface LevelUpDelta extends LevelGrowth {
  fromLevel: number;
  toLevel: number;
}

const VOCATION_BASE: Record<VocationId, CombatStats> = {
  knight: { atk: 7, def: 6, mag: 1, arq: 1 },
  mage: { atk: 2, def: 2, mag: 8, arq: 1 },
  healer: { atk: 3, def: 3, mag: 7, arq: 1 },
  archer: { atk: 3, def: 3, mag: 2, arq: 8 },
};

const BRANCH_BASE: Record<BranchId, CombatStats> = {
  guardian: { atk: -3, def: 3, mag: 0, arq: 0 },
  berserker: { atk: 3, def: -2, mag: 0, arq: 0 },
  elemental: { atk: 0, def: -1, mag: 3, arq: 0 },
  curse: { atk: 0, def: -1, mag: 2, arq: 0 },
  classic: { atk: 0, def: 1, mag: 2, arq: 0 },
  naturalist: { atk: 1, def: 0, mag: 1, arq: 0 },
  assassin: { atk: 0, def: -2, mag: 0, arq: 3 },
  hunter: { atk: 1, def: 1, mag: 0, arq: 2 },
};

export const BRANCH_GROWTH: Record<BranchId, LevelGrowth> = {
  guardian: { atk: 1, def: 2, mag: 1, arq: 1, hp: 6, mp: 3, cap: 25 },
  berserker: { atk: 3, def: 2, mag: 1, arq: 1, hp: 10, mp: 3, cap: 25 },
  elemental: { atk: 1, def: 1, mag: 3, arq: 1, hp: 4, mp: 6, cap: 10 },
  curse: { atk: 1, def: 1, mag: 2, arq: 1, hp: 4, mp: 6, cap: 10 },
  classic: { atk: 1, def: 1, mag: 2, arq: 1, hp: 3, mp: 5, cap: 10 },
  naturalist: { atk: 1, def: 1, mag: 2, arq: 1, hp: 3, mp: 5, cap: 10 },
  assassin: { atk: 1, def: 2, mag: 1, arq: 3, hp: 6, mp: 4, cap: 20 },
  hunter: { atk: 1, def: 2, mag: 1, arq: 2, hp: 5, mp: 4, cap: 20 },
};

const BRANCH_POOL: Record<BranchId, { hp: number; mp: number }> = {
  guardian: { hp: 4, mp: 0 },
  berserker: { hp: 0, mp: 0 },
  elemental: { hp: -2, mp: 2 },
  curse: { hp: -2, mp: 2 },
  classic: { hp: 2, mp: 2 },
  naturalist: { hp: 0, mp: 0 },
  assassin: { hp: -2, mp: 0 },
  hunter: { hp: 0, mp: 0 },
};

export function gearStats(player: PlayerState): CombatStats {
  const weapon = armInHand(player);
  const family = weapon?.weaponFamily;
  const melee = family === "sword" || family === "axe" || family === "club";
  const ranged = family === "bow" || family === "spear" || family === "dagger";
  const magic = family === "wand" || family === "rod";
  const armorDef =
    (player.equipment.head?.defBonus ?? 0) +
    (player.equipment.armor?.defBonus ?? 0) +
    (player.equipment.legs?.defBonus ?? 0) +
    (player.equipment.boots?.defBonus ?? 0) +
    (player.equipment.shield?.defBonus ?? 0) +
    (player.equippedRing?.defBonus ?? 0) +
    [player.equipment.head, player.equipment.armor, player.equipment.legs, player.equipment.boots, player.equipment.shield].reduce(
      (sum, item) => sum + gearBonus(player, item),
      0,
    );
  const { head, armor, legs, boots, shield, amulet } = player.equipment;
  const power = [head, armor, legs, boots, shield, amulet, player.equippedRing].reduce((sum, item) => sum + gearPower(player, item), 0);
  const feeds = powerName(player);
  return {
    atk: (melee ? weapon?.attack ?? 0 : 0) + (player.equippedRing?.atkBonus ?? 0) + (feeds === "ATK" ? power : 0),
    def: armorDef,
    mag: (magic ? (weapon?.spellBonus ?? 0) + Math.floor((weapon?.attack ?? 0) / 4) : 0) + (feeds === "MAG" ? power : 0),
    arq: (ranged ? weapon?.attack ?? 0 : 0) + (feeds === "ARQ" ? power : 0),
  };
}

/** Monsters mastered in the bestiary: each gives one point of everything, for good. */
export const MASTER_KILLS = 150;
const masteries = new WeakMap<object, number>();
export function monstersMastered(player: PlayerState): number {
  const kills = player.progress?.kills;
  if (!kills) return 0;
  let count = masteries.get(kills);
  if (count === undefined) masteries.set(kills, (count = Object.values(kills).filter((times) => (times ?? 0) >= MASTER_KILLS).length));
  return count;
}

export function combatStats(player: PlayerState): CombatStats {
  const mastered = monstersMastered(player);
  const levels = Math.max(0, player.level - 1);
  const growth = BRANCH_GROWTH[player.branch];
  const base = VOCATION_BASE[player.vocation];
  const branch = BRANCH_BASE[player.branch];
  const gear = gearStats(player);
  return {
    atk: Math.max(1, base.atk + branch.atk + growth.atk * levels + gear.atk + Math.floor(meleeSkillBonus(player)) + mastered),
    def: Math.max(0, base.def + branch.def + growth.def * levels + gear.def + shieldingSkillBonus(player) + mastered),
    mag: Math.max(1, base.mag + branch.mag + growth.mag * levels + gear.mag + Math.floor(magicSkillBonus(player)) + mastered),
    arq: Math.max(1, base.arq + branch.arq + growth.arq * levels + gear.arq + Math.floor(distanceSkillBonus(player)) + mastered),
  };
}

export function vocationPools(player: PlayerState, level = player.level): { maxHp: number; maxMana: number; nextXp: number } {
  const voc = VOCATIONS[player.vocation];
  const growth = BRANCH_GROWTH[player.branch];
  const pool = BRANCH_POOL[player.branch];
  const steps = Math.max(0, level - 1);
  return {
    maxHp: voc.maxHp + pool.hp + steps * growth.hp,
    maxMana: voc.maxMana + pool.mp + steps * growth.mp,
    nextXp: xpForLevel(level),
  };
}

export function levelUpDelta(player: PlayerState, fromLevel: number, toLevel: number): LevelUpDelta {
  const growth = BRANCH_GROWTH[player.branch];
  const steps = Math.max(0, toLevel - fromLevel);
  const beforeCap = maxCap({ ...player, level: fromLevel });
  const afterCap = maxCap({ ...player, level: toLevel });
  return {
    fromLevel,
    toLevel,
    hp: growth.hp * steps,
    mp: growth.mp * steps,
    atk: growth.atk * steps,
    def: growth.def * steps,
    mag: growth.mag * steps,
    arq: growth.arq * steps,
    cap: afterCap - beforeCap,
  };
}

export function formatLevelUpSummary(delta: LevelUpDelta, lang: Lang): string {
  const bits = [
    `+${delta.hp} HP`,
    `+${delta.mp} MP`,
    `+${delta.atk} ATK`,
    `+${delta.def} DEF`,
    `+${delta.mag} MAG`,
    `+${delta.arq} ARQ`,
    `+${delta.cap} Cap`,
  ];
  if (lang === "pt") {
    return `⭐ LEVEL UP! Nível ${delta.fromLevel} → ${delta.toLevel}: ${bits.join(", ")}`;
  }
  return `⭐ LEVEL UP! Level ${delta.fromLevel} → ${delta.toLevel}: ${bits.join(", ")}`;
}

export function incomingDamage(player: PlayerState, rawAtk: number): number {
  const def = combatStats(player).def;
  let dmg = Math.max(1, rawAtk - Math.floor(def / 6));
  if (player.branch === "berserker") {
    dmg = Math.max(2, Math.ceil(dmg * 1.2));
  } else if (player.branch === "guardian") {
    dmg = Math.max(1, dmg - 1);
  } else if (player.branch === "assassin") {
    dmg += 1;
  }
  dmg = Math.max(1, Math.round(dmg / toughness(player)));
  const guard = perkSum(player, "guard");
  if (guard > 0) dmg = Math.max(1, Math.round(dmg * (1 - guard / 100)));
  if (player.shieldTurns > 0) {
    dmg = Math.max(1, Math.floor(dmg * 0.5));
  }
  return dmg;
}

/** However well dressed, more than half of a spell always gets through. */
export const MAX_RESIST = 45;

/** Share of a monster's spell that worn gear holds back, in percent. */
export function gearResist(player: PlayerState, element: DamageElement): number {
  return Math.min(MAX_RESIST, [...Object.values(player.equipment), player.equippedRing].reduce((sum: number, item) => sum + (item?.resist?.[element] ?? 0), 0));
}

export function basicAttackBonus(player: PlayerState): number {
  const stats = combatStats(player);
  const family = armInHand(player)?.weaponFamily;
  const forged = gearBonus(player, armInHand(player));
  if (family === "bow" || family === "spear" || family === "dagger") return forged + Math.floor(stats.arq / 4);
  if (family === "wand" || family === "rod") return forged + Math.floor(stats.mag / 5);
  return forged + Math.floor(stats.atk / 4);
}

/** Spells grow with what the vocation is good at: strength, aim or magic. */
function spellStat(player: PlayerState): number {
  const stats = combatStats(player);
  if (player.vocation === "knight") return stats.atk;
  return player.vocation === "archer" ? stats.arq : stats.mag;
}

export function spellPowerBonus(player: PlayerState, weapon: ItemDef | null): number {
  return (weapon?.spellBonus ?? 0) + gearBonus(player, weapon) + Math.floor(spellStat(player) / 4);
}

export function healPowerBonus(player: PlayerState): number {
  const trained = player.vocation === "healer" ? Math.floor(magicSkillBonus(player) * 0.6) : 0;
  return Math.floor(combatStats(player).mag / 7) + trained + perkSum(player, "heal");
}
