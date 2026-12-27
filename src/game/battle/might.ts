import { gearResist, incomingDamage, spellPowerBonus } from "../combat/stats";
import { distanceSkillBonus, magicSkillBonus, meleeSkillBonus } from "../player/skills";
import { perkSum } from "../player/mastery";
import type { BranchId, DamageElement, PlayerState } from "../types";

/**
 * How strong a blow is. Monsters set the scale: a character dressed for the level brings one of the same
 * level down in some fifteen seconds of plain work, and better or worse gear moves that up or down.
 */
const LEVELS = [1, 4, 7, 10, 14, 18, 22, 26, 30];
const between = (table: readonly number[], level: number, at: readonly number[] = LEVELS): number => {
  const i = Math.max(1, at.findIndex((step) => step >= level));
  if (level >= at[at.length - 1]) return table[table.length - 1];
  const t = (level - at[i - 1]) / (at[i] - at[i - 1]);
  return table[i - 1] + (table[i] - table[i - 1]) * Math.max(0, t);
};
/** Health and blow of an ordinary monster of each level. */
const HEALTH = [18, 85, 200, 330, 690, 1050, 1356, 1710, 2150];
const BLOW = [5, 16, 27, 37, 46, 56, 64, 69, 72];
/** What somebody well dressed for the level has: strength of weapon and stats, and what is left of a blow of 60. */
const DRESSED: Record<BranchId, number[]> = {
  guardian: [6, 7, 16, 49, 78, 85, 104, 118, 122], berserker: [15, 17, 33, 73, 111, 120, 146, 165, 171], elemental: [8, 10, 35, 78, 129, 139, 168, 192, 198], curse: [8, 9, 33, 75, 125, 134, 163, 186, 191],
  classic: [16, 17, 33, 86, 129, 138, 168, 192, 197], naturalist: [15, 17, 32, 85, 129, 137, 167, 191, 196], assassin: [17, 19, 30, 73, 112, 121, 147, 166, 171], hunter: [12, 13, 34, 73, 108, 116, 141, 160, 164],
};
const ARMOURED: Record<BranchId, number[]> = {
  guardian: [57, 56, 51, 45, 40, 37, 32, 28, 27], berserker: [71, 70, 65, 60, 54, 52, 47, 44, 44], elemental: [59, 59, 55, 53, 48, 46, 43, 41, 40], curse: [59, 59, 55, 53, 48, 46, 43, 41, 40],
  classic: [59, 58, 55, 52, 47, 45, 43, 40, 40], naturalist: [59, 59, 55, 52, 48, 45, 43, 40, 40], assassin: [60, 59, 55, 50, 45, 43, 39, 35, 34], hunter: [59, 58, 53, 49, 44, 41, 37, 34, 32],
};
/** How much of a hit each calling feels, and how hard its work is: measured with scripts/test-battle.ts. */
export const TOUGH: Record<BranchId, number> = { guardian: 0.72, berserker: 0.9, elemental: 1, curse: 1, classic: 0.95, naturalist: 0.95, assassin: 0.84, hunter: 0.86 };
export const DRIVE: Record<BranchId, number> = { guardian: 1, berserker: 1, elemental: 1, curse: 1, classic: 1, naturalist: 1, assassin: 1, hunter: 1 };

/** Monsters are tough, and more so the further one goes: this much of a blow gets through, and theirs weigh this much more. */
export const foeHide = (level: number): number => between([0.63, 0.56, 0.5, 0.46, 0.4, 0.36, 0.3, 0.27, 0.25], level);
/** A boss is a long fight, and the last ones longer still. */
export const bossHide = (level: number): number => (level < 13 ? 0.25 : level < 18 ? 0.185 : level < 25 ? 0.2 : 0.17);
export const bossArm = (level: number): number => (level < 13 ? 1.85 : level < 18 ? 1.6 : 1.3);
export const foeArm = (level: number): number => between([1.2, 1.45, 1.7, 1.8, 1.85, 1.85, 1.9, 1.9, 1.95], level);
/** Each magic level makes every spell 1% stronger and every heal 1% larger; each level with the weapon, the plain attack. */
export const MAGIC_STEP = 0.01;
export const spellForce = (player: PlayerState): number => 1 + magicSkillBonus(player) * MAGIC_STEP;
export const healForce = (player: PlayerState): number => 1 + magicSkillBonus(player) * MAGIC_STEP + perkSum(player, "heal") / 100;
export const swingForce = (player: PlayerState): number => 1 + Math.max(meleeSkillBonus(player), distanceSkillBonus(player)) * MAGIC_STEP;

/** How often a shield stops a blow whole, from 0 to 1. */
export function blockChance(player: PlayerState, guard: boolean): number {
  if (!player.equipment.shield) return 0;
  return Math.min(guard ? 0.5 : 0.3, 0.05 + Math.max(0, (player.skills?.shielding.level ?? 10) - 10) * 0.007 + (guard ? 0.15 : 0)) + perkSum(player, "block") / 100;
}
/** In guard: what is left of a blow taken, and of a blow given. */
export const GUARD_TAKES = 0.8;
export const GUARD_GIVES = 0.6;
export const GUARD_LEARNS = 3;

const strengths = new WeakMap<PlayerState, number>();
/** One second of plain work. */
export function unitOf(player: PlayerState): number {
  let unit = strengths.get(player);
  if (unit === undefined) {
    const weapon = player.equippedWeapon;
    const strength = spellPowerBonus(player, weapon) + ((weapon?.minDmg ?? 1) + (weapon?.maxDmg ?? 3)) / 2;
    const ratio = Math.min(2, Math.max(0.3, strength / between(DRESSED[player.branch], player.level)));
    unit = (between(HEALTH, player.level) / 14) * (0.28 + 0.72 * ratio) * DRIVE[player.branch] * (1 + perkSum(player, "spell") / 100);
    strengths.set(player, unit);
  }
  return unit;
}

/** What a monster's blow takes from the player. */
export function blowOn(player: PlayerState, attack: number, element?: DamageElement): number {
  const usual = 40 + player.level * 3.2;
  const size = player.maxHp ** 0.65 * usual ** 0.35;
  const armour = incomingDamage({ ...player, shieldTurns: 0 }, 60) / between(ARMOURED[player.branch], player.level);
  const held = element ? 1 - gearResist(player, element) / 100 : 1;
  return Math.max(1, size * (player.level < 14 ? 0.052 : 0.062) * (attack / between(BLOW, player.level)) ** 1.25 * armour ** 1.8 * held * TOUGH[player.branch]);
}
