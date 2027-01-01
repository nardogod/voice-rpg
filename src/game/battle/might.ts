import { armInHand } from "../combat/shieldArm";
import { shieldTrail } from "../combat/shieldArm";
import { lifeMore, toughness, traitsOf } from "../player/traits";
import { combatStats, gearResist, gearStats, spellPowerBonus } from "../combat/stats";
import { distanceSkillBonus, magicSkillBonus, meleeSkillBonus, skillCounted } from "../player/skills";
import { forgeLevel } from "../player/progress";
import { wayOf } from "./ways";
import { perkSum } from "../player/mastery";
import type { BranchId, DamageElement, ItemDef, PlayerState } from "../types";

/**
 * How strong a blow is. Monsters set the scale: a character dressed for the level brings one of the same
 * level down in some fifteen seconds of plain work, and better or worse gear moves that up or down.
 */
const LEVELS = [1, 4, 7, 10, 14, 18, 22, 26, 30, 45, 60, 80, 100];
/** Whole levels are asked for over and over: each table is worked out once. */
const worked = new WeakMap<readonly number[], number[]>();
const between = (table: readonly number[], level: number, at: readonly number[] = LEVELS): number => {
  if (!Number.isInteger(level) || level < 0 || level > 200) return read(table, level, at);
  let row = worked.get(table);
  if (!row) worked.set(table, (row = []));
  return (row[level] ??= read(table, level, at));
};
const read = (table: readonly number[], level: number, at: readonly number[]): number => {
  const i = Math.max(1, at.findIndex((step) => step >= level));
  if (level >= at[at.length - 1]) return table[table.length - 1];
  const t = (level - at[i - 1]) / (at[i] - at[i - 1]);
  return table[i - 1] + (table[i] - table[i - 1]) * Math.max(0, t);
};
/** Health and blow of an ordinary monster of each level. */
const HEALTH = [18, 85, 200, 330, 690, 1050, 1356, 1710, 2150, 3720, 5480, 8080, 10_920];
const BLOW = [5, 16, 27, 37, 46, 56, 64, 69, 72, 92, 109, 130, 148];
/** What somebody well dressed for the level has: strength of weapon and stats. */
const DRESSED: Record<BranchId, number[]> = {
  guardian: [6, 7, 16, 49, 78, 85, 104, 118, 122, 162, 196, 239, 283], berserker: [15, 17, 33, 73, 111, 120, 146, 165, 171, 238, 297, 372, 447], elemental: [8, 10, 35, 78, 129, 139, 168, 192, 198, 276, 342, 426, 510], curse: [8, 9, 33, 75, 125, 134, 163, 186, 191, 265, 327, 406, 485],
  classic: [16, 17, 33, 86, 129, 138, 168, 192, 197, 273, 338, 420, 501], naturalist: [15, 17, 32, 85, 129, 137, 167, 191, 196, 273, 338, 420, 501], assassin: [17, 19, 30, 73, 112, 121, 147, 166, 171, 238, 297, 372, 447], hunter: [12, 13, 34, 73, 108, 116, 141, 160, 164, 227, 282, 352, 422],
};
/** The defence that the pieces of somebody well dressed add up to, at each of the LEVELS. */
const PLATE = [7, 9, 40, 67, 94, 94, 124, 138, 145, 182, 207, 237, 263], LEATHER = [5, 5, 26, 47, 69, 69, 94, 107, 107, 132, 149, 171, 190], CLOTH = [5, 5, 24, 37, 61, 61, 82, 92, 92, 108, 118, 130, 141];
const WARDROBE: Record<BranchId, number[]> = { guardian: PLATE, berserker: LEATHER, assassin: LEATHER, hunter: LEATHER, elemental: CLOTH, curse: CLOTH, classic: CLOTH, naturalist: CLOTH };
/** How much more a blow is worth on somebody with nothing on: that is what the workshop sells. */
const BARE = [1.15, 1.3, 1.6, 1.75, 1.85, 1.9, 2, 2.1, 2.2, 2.2, 2.2, 2.2, 2.2];
/** What is left of a blow for the gear: 1 for somebody dressed for the level, more for whoever is behind, less for finer pieces. */
const coat = (branch: BranchId, def: number, level: number): number => between(BARE, level) ** Math.max(-0.5, 1 - def / between(WARDROBE[branch], level));
const hardened = (player: PlayerState): number => (1 - Math.min(40, perkSum(player, "guard") * 1.6) / 100) / toughness(player);
export const armourOf = (player: PlayerState): number => coat(player.branch, gearStats(player).def, player.level) * hardened(player);
/** What a level makes of the blow of a monster, for somebody of this calling and trail with this much defence. */
const weights = new Map<string, number>();
function weighed(player: PlayerState, attack: number): number {
  const { def } = gearStats(player);
  const key = `${player.branch}${player.progress?.arts?.[0] ?? 0}|${def}|${attack}|${player.level}`;
  let least = weights.get(key);
  if (least === undefined) {
    least = Infinity;
    for (let level = 1; level <= player.level; level += 1) least = Math.min(least, (40 + level * 3.2) ** 0.35 * (level < 14 ? 0.052 : 0.062) * (attack / between(BLOW, level)) ** 1.25 * coat(player.branch, def, level) * edgeOf(player, 1, level) * (player.branch === "guardian" ? between(PLATED, level, REALM_STEPS) : 1));
    if (weights.size > 4000) weights.clear();
    weights.set(key, least);
  }
  return least;
}
/** How much of a hit each calling feels, dressed alike: plate stops most, leather little, cloth nothing. Measured with scripts/test-battle.ts. */
export const TOUGH: Record<BranchId, number> = { guardian: 0.72, berserker: 1.2, elemental: 1.4, curse: 1.4, classic: 1.4, naturalist: 1.3, assassin: 1, hunter: 1 };
/**
 * From level eleven on each trail is weighed by itself: what it gives and what it takes, beside its calling. Measured
 * against one, two and three of its own level with scripts/mid-sim.ts. Past thirty the awakenings take over, but for those in leather, who need it to the end.
 */
const EDGE: Record<BranchId, [gives: number, takes: number][]> = {
  guardian: [[1.06, 1.08], [1.08, 1.12], [1.12, 1.25]], berserker: [[1, 0.78], [1.05, 0.72], [1.05, 0.72]], elemental: [[1.05, 0.76], [0.95, 0.92], [1.1, 0.85]], curse: [[1, 1.15], [1.2, 0.92], [1, 1]],
  classic: [[1.05, 1], [1.2, 0.9], [1.05, 0.8]], naturalist: [[1.05, 0.95], [1.25, 0.6], [0.97, 1]], assassin: [[1.15, 0.82], [1.12, 0.78], [1, 0.75]], hunter: [[1.22, 0.7], [0.92, 1.05], [1.1, 0.9]],
};
const edgeOf = (player: PlayerState, side: 0 | 1, level = player.level): number => {
  const share = Math.max(0, Math.min(1, (level - 8) / 3, WARDROBE[player.branch] === LEATHER ? 1 : (45 - level) / 15));
  return 1 + (EDGE[player.branch][player.progress?.arts?.[0] ?? 0][side] - 1) * share;
};
/** What each calling makes of the same strength. The guardian starts lower: what is missing comes back with the training of the arm. */
export const DRIVE: Record<BranchId, number> = { guardian: 0.93, berserker: 1.1, elemental: 1, curse: 1, classic: 1, naturalist: 1, assassin: 1, hunter: 1 };

/** Past level 30 a character also has attributes, awakenings and the late steps of its spells: beasts keep up with them. */
const REALM_STEPS = [30, 45, 60, 80, 100];
const HIDES = [0.48, 0.5, 0.48, 0.46, 0.4, 0.36, 0.3, 0.27, 0.25, 0.228, 0.205, 0.178, 0.155];
const BOSS_HIDES = [0.17, 0.158, 0.148, 0.138, 0.142];
const BOSS_ARMS = [1.3, 1.3, 1.38, 1.4, 1.36];
const ARMS = [2.3, 1.95, 2, 1.85, 1.8, 1.9, 1.95, 1.9, 1.85, 1.95, 2.6, 2.6, 2.9];
const PLATED = [1, 1.35, 1.6, 1.6, 1.6];
/**
 * Masteries, pieces and spells of the second degree came after the beasts had been weighed, and left them behind. These
 * say how much tougher they became, and how much harder they hit, for whoever has masteries as high as the own level;
 * the second degree stays an advantage. Measured with scripts/grown-sim.ts.
 */
const GROWN_AT = [10, 14, 17, 20, 26, 30, 45, 60, 80, 100];
const TOUGHER = [1, 1.12, 1.15, 1.22, 1.3, 1.38, 1.6, 1.65, 1.45, 1.75];
const HARDER = [1, 1.04, 1.07, 1.14, 1.23, 1.3, 1.32, 1.32, 1.05, 1.35];
const BOSS_HARDER = [1, 1.1, 1.15, 1.25, 1.35, 1.4, 1.6, 1.75, 1.85, 2];
/** The great ones were uneven: some fell in a third of the time of others of their level. Each now takes a minute and a half, more or less, alone. */
const THICKER: Record<string, number> = { necromancer: 1.3, bull_king: 1.55, dragon: 1.5, ice_bride: 1.35, dead_sun: 1.1, eclipse_lord: 2.15, spilt_sun: 1.45, head_gardener: 1.6, bone_leviathan: 1.1, mother_root: 1.1, the_bottom: 1.25, clockmaker: 1.25, blind_astronomer: 2.15, eighth_master: 1.4, locked_librarian: 2.25, missing_name: 1.75, nameless_king: 3.85, pharaoh_name: 1.4, school_deep: 1.25, draft_deep: 1.25, first_sentence: 1.7, smudged_king: 2.5, body_deep: 1.45, stubborn_heart: 2.4, the_itch: 2.25, chief_engineer: 4, second_hand: 2.6, works_deep: 1.45, hurricane_eye: 4, raining_whale: 2.55, upper_deep: 1.5, mother_spore: 3, spore_deep: 1.75, the_wood_itself: 2.55, court_deep: 1.75, deaf_judge: 4, the_appeal: 3.25, hush_deep: 2.25, the_forgetter: 4, the_swallower: 4 };
export const bossThick = (templateId: string): number => 1 / (THICKER[templateId] ?? 1);
/** Monsters are tough, and more so the further one goes: this much of a blow gets through, and theirs weigh this much more. */
export const foeHide = (level: number): number => between(HIDES, level) / between(TOUGHER, level, GROWN_AT);
/** A boss is a long fight, and the last ones longer still. */
export const bossHide = (level: number): number => (level < 13 ? 0.25 : level < 18 ? 0.185 : level < 25 ? 0.2 : level <= 30 ? 0.17 : between(BOSS_HIDES, level, REALM_STEPS));
export const bossArm = (level: number): number => (level < 13 ? 1.85 : level < 18 ? 1.6 : level <= 30 ? 1.3 : between(BOSS_ARMS, level, REALM_STEPS)) * between(BOSS_HARDER, level, GROWN_AT);
export const foeArm = (level: number): number => (level === 3 ? 1.95 : between(ARMS, level) * between(HARDER, level, GROWN_AT));
const CASTERS = new Set<BranchId>(["elemental", "curse", "classic", "naturalist"]);
/**
 * What a level of a skill is worth, in the hands of each calling: `swing` on every blow of the weapon, `arm` of that same
 * skill on the spells of those who fight with it, `magic` on spells and `heal` on cures, for each magic level. It goes by
 * what they are: a Berserker is all arm, slow and terrible; an Assassin finds the weak spot; a mage is the word said well.
 */
export interface Taught { swing: number; arm: number; magic: number; heal: number; /** Of critical, in percent. */ keen?: number }
const WORD: Taught = { swing: 0.02, arm: 0, magic: 0.017, heal: 0.012 };
export const TAUGHT: Record<BranchId, Taught> = {
  guardian: { swing: 0.028, arm: 0.01, magic: 0.01, heal: 0.01 }, berserker: { swing: 0.04, arm: 0.018, magic: 0.01, heal: 0.01 },
  assassin: { swing: 0.03, arm: 0.014, magic: 0.01, heal: 0.01, keen: 0.2 }, hunter: { swing: 0.034, arm: 0.015, magic: 0.01, heal: 0.01 },
  elemental: WORD, curse: WORD, classic: { ...WORD, heal: 0.014 }, naturalist: WORD,
};
/** How far the skills of somebody of a level usually are. The numbers of the fight were weighed with these. */
const USUAL_ARM = 0.7;
const usualMagic = (branch: BranchId): number => (CASTERS.has(branch) ? 0.8 : 0.3);
/** So that a steeper stair does not lift everybody at once: who trains as usual stays as they were, who trains more goes past, who does not falls behind. */
const spellFit = (branch: BranchId, level: number): number => { const { arm, magic } = TAUGHT[branch]; const word = usualMagic(branch) * level; return (1 + 0.01 * word) / (1 + magic * word + arm * USUAL_ARM * level); };
const handFit = (branch: BranchId, level: number): number => (1 + 0.02 * USUAL_ARM * level) / (1 + TAUGHT[branch].swing * USUAL_ARM * level);
const armLevels = (player: PlayerState): number => Math.max(meleeSkillBonus(player), distanceSkillBonus(player));
export const spellForce = (player: PlayerState): number => 1 + magicSkillBonus(player) * TAUGHT[player.branch].magic + (TAUGHT[player.branch].arm > 0 ? armLevels(player) * TAUGHT[player.branch].arm : 0);
export const healForce = (player: PlayerState): number => 1 + magicSkillBonus(player) * TAUGHT[player.branch].heal + perkSum(player, "heal") / 100;
export const swingForce = (player: PlayerState): number => 1 + armLevels(player) * TAUGHT[player.branch].swing;
/** The eye that comes with the hand: chance of a critical, in percent. */
export const keenOf = (player: PlayerState): number => armLevels(player) * (TAUGHT[player.branch].keen ?? 0);

/** A shield stops this much more for each level with it, up to so much. */
export const BLOCK_STEP = 0.9, BLOCK_MOST = 36;
/** How often a shield stops a blow whole, from 0 to 1. */
export function blockChance(player: PlayerState, guard: boolean): number {
  if (!player.equipment.shield) return 0;
  return Math.min(guard ? 0.55 : BLOCK_MOST / 100, 0.05 + (skillCounted(player.skills?.shielding.level ?? 10, player.level, 10) * BLOCK_STEP) / 100 + (guard ? 0.15 : 0)) + (wayOf(player)?.id === "counter" ? 0.1 : 0) + perkSum(player, "block") / 100;
}
/** In guard: what is left of a blow taken, and of a blow given. */
export const GUARD_TAKES = 0.8;
export const GUARD_GIVES = 0.6;
export const GUARD_LEARNS = 3;

/**
 * What Vita gives back, as a share of the health. Those who live by magic heal for real, and wear cloth. The others
 * know only the first word of it: a handful of health that matters until level eight or so, and then potions do the work.
 */
export const vitaShare = (player: PlayerState, art: { fx: { heal?: number } }): number =>
  (CASTERS.has(player.branch) ? art.fx.heal ?? 0 : ((art.fx.heal ?? 0) / 0.3) * Math.min(0.24, Math.min(14, 9 + player.level * 0.6) / player.maxHp));

/** The middle of the damage written on a weapon that suits each level. */
const USUAL: Record<"magic" | "blade" | "club", number[]> = {
  magic: [4.5, 12, 19, 28, 37, 41, 45, 50, 54.5, 78.5, 101.7, 131.7, 161], blade: [9, 13, 22, 28, 36.5, 40, 44, 49, 53.5, 77, 99.8, 129.3, 158], club: [4, 6.5, 9, 12, 16, 18.5, 20, 22.5, 24.5, 35.3, 45.7, 59.2, 72.4],
};
/** What the character strikes with: the weapon in hand, or the shield. */
export const armOf = armInHand;

/** The club stuns, weakens and cracks the guard, and whoever holds it hardly bleeds: its blows are the price of it. */
const CLUB_ARM = 0.76;
const strengths = new WeakMap<PlayerState, number>();
/**
 * What suits a level grows faster than what a level gives, so with the same weapon in hand the bare sums would say that
 * whoever goes up a level hits softer. Nobody ever does: the best that the same gear made of any level so far is kept.
 */
const best = (level: number, at: (level: number) => number): number => { let most = 0; for (let l = 1; l <= level; l += 1) most = Math.max(most, at(l)); return most; };
/** Plain work of these hands with this weapon, by the measure of one level; without what masteries add. */
function workAt(player: PlayerState, weapon: ItemDef | null | undefined, strength: number, level: number): number {
  const ratio = Math.min(2, Math.max(0.3, strength / (between(DRESSED[player.branch], level) + (player.branch === "guardian" && weapon?.weaponFamily === "sword" ? between(USUAL.blade, level) - between(USUAL.club, level) : 0))));
  return (between(HEALTH, level) / 14) * (0.28 + 0.72 * ratio) * edgeOf(player, 0, level);
}
const strengthOf = (player: PlayerState, weapon: ItemDef | null | undefined): number => spellPowerBonus(player, weapon ?? null) + ((weapon?.minDmg ?? 1) + (weapon?.maxDmg ?? 3)) / 2;
/** Of each point of Grit, for who strikes with the shield, in percent. */
export const GRIT_STRIKES = 0.1;
/** Weight behind the shield: a little more damage for all the defence there is, and for Grit. In percent, and never much: this trail is there to hold. */
export const bulwark = (player: PlayerState): number => (shieldTrail(player) && player.equipment?.shield ? Math.sqrt(combatStats(player).def) * 0.42 + (traitsOf(player).grit ?? 0) * GRIT_STRIKES : 0);
/** What does not hang on the level: the way of the trail, the calling and its masteries. */
function driveOf(player: PlayerState): number {
  // A guardian with a sword hits for more than one with a club, and still for less than whoever lives by it.
  const way = wayOf(player)?.id;
  return (way === "arcane" ? 0.85 : way === "stagger" ? CLUB_ARM : 1) * DRIVE[player.branch] * (1 + perkSum(player, "spell") / 100) * (1 + bulwark(player) / 100);
}
/** One second of plain work. */
export function unitOf(player: PlayerState): number {
  let unit = strengths.get(player);
  if (unit === undefined) {
    const weapon = armOf(player);
    const strength = strengthOf(player, weapon);
    unit = driveOf(player) * best(player.level, (level) => workAt(player, weapon, strength, level) * spellFit(player.branch, level));
    strengths.set(player, unit);
  }
  return unit;
}

/** What a beast of the Naturalist brings: mostly the strength of the level, and a part of what the master wears. */
export function beastUnit(player: PlayerState): number {
  const plain = (between(HEALTH, player.level) / 14) * spellFit(player.branch, player.level) * DRIVE[player.branch] * (1 + perkSum(player, "spell") / 100);
  const ratio = Math.max(0, (unitOf(player) / plain - 0.28) / 0.72);
  return plain * (0.6 + 0.4 * Math.min(1.4, ratio));
}
/** Bare fists are worth this much of what the character is. */
const FISTS = 0.3;
/**
 * One plain blow, the way of Tibia, with luck from 0 to 1: the weapon has the last word. The blow falls anywhere
 * between its least and its most, so a better wand is felt at once, and without one there are only the fists.
 * In the first levels the character is worth next to nothing, so the weapon's bare numbers are added there.
 * Steel and bows grow with the skill of the arm (swingForce). A wand or a rod hits by its own numbers alone, whoever
 * holds it, and what it gives a mage besides is the strength of the spells.
 * A beast fights with its claws.
 */
export function handOf(player: PlayerState, luck: number, beast = false): number {
  const weapon = armOf(player);
  if (beast) return (unitOf(player) / spellFit(player.branch, player.level)) * 0.6 * (0.85 + luck * 0.3);
  if (!weapon) return (unitOf(player) / spellFit(player.branch, player.level)) * 0.6 * FISTS * (0.7 + luck * 0.6);
  const [min, max] = [weapon.minDmg ?? 1, weapon.maxDmg ?? 3];
  const roll = min + (max - min) * luck;
  const family = weapon.weaponFamily === "wand" || weapon.weaponFamily === "rod" ? "magic" : weapon.weaponFamily === "club" ? "club" : "blade";
  const strength = strengthOf(player, weapon);
  const drive = driveOf(player);
  const magic = (1 + forgeLevel(player, weapon) * 0.04) * (1 + perkSum(player, "spell") / 100);
  return best(player.level, (level) => {
    const worth = Math.min(1.8, roll / between(USUAL[family], level));
    const early = Math.min(6, roll) * 0.8 * Math.max(0, (7 - level) / 6);
    return (family === "magic" ? (between(HEALTH, level) / 14) * 0.6 * worth * magic : workAt(player, weapon, strength, level) * handFit(player.branch, level) * drive * 0.6 * (0.25 + 0.75 * worth)) + early;
  });
}

/** Mana of one shot of a wand or a rod: the great ones drink more. Nothing else asks for mana to strike. */
export const shotCost = (weapon: ItemDef | null | undefined): number => (weapon?.weaponFamily === "wand" || weapon?.weaponFamily === "rod" ? 1 + Math.floor((weapon.minLevel ?? 1) / 7) : 0);
/** What is left of a shot without mana: a spark, so that nobody stands there with nothing to do. */
export const SPARK = 0.35;

/** The blow of an ordinary monster of this level. */
export const usualBlow = (level: number): number => between(BLOW, level);
/** What a monster's blow takes from the player. */
export function blowOn(player: PlayerState, attack: number, element?: DamageElement): number {
  const held = element ? 1 - gearResist(player, element) / 100 : 1;
  // The other side of the same promise: in the same gear, nobody bears less for having gone up a level.
  return Math.max(1, (player.maxHp / lifeMore(player)) ** 0.65 * weighed(player, attack) * hardened(player) * held * TOUGH[player.branch]);
}
