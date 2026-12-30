import { shieldTrail } from "../combat/shieldArm";
import type { ItemDef, Lang, PlayerState, SkillId, SkillProgress, SkillsState, VocationId } from "../types";

export const SKILL_IDS: SkillId[] = ["sword", "axe", "club", "distance", "shielding", "magic"];

export const SKILL_LABELS: Record<SkillId, { en: string; pt: string; icon: string }> = {
  sword: { en: "Sword Fighting", pt: "Sword Fighting", icon: "⚔️" },
  axe: { en: "Axe Fighting", pt: "Axe Fighting", icon: "🪓" },
  club: { en: "Club Fighting", pt: "Club Fighting", icon: "🔨" },
  distance: { en: "Distance Fighting", pt: "Distance Fighting", icon: "🏹" },
  shielding: { en: "Shielding", pt: "Shielding", icon: "🛡️" },
  magic: { en: "Magic Level", pt: "Magic Level", icon: "✨" },
};

const VOCATION_RATES: Record<VocationId, Record<SkillId, number>> = {
  knight: { sword: 1.1, axe: 1.1, club: 1.1, distance: 1.4, shielding: 1.1, magic: 3.0 },
  mage: { sword: 2.0, axe: 2.0, club: 2.0, distance: 2.0, shielding: 1.5, magic: 1.1 },
  healer: { sword: 1.8, axe: 1.8, club: 1.8, distance: 1.8, shielding: 1.5, magic: 1.1 },
  archer: { sword: 1.2, axe: 1.2, club: 1.2, distance: 1.1, shielding: 1.1, magic: 1.4 },
};

export function starterSkills(): SkillsState {
  return {
    sword: { level: 10, tries: 0 },
    axe: { level: 10, tries: 0 },
    club: { level: 10, tries: 0 },
    distance: { level: 10, tries: 0 },
    shielding: { level: 10, tries: 0 },
    magic: { level: 0, tries: 0 },
  };
}

export function sanitizeSkills(raw: Partial<SkillsState> | null | undefined): SkillsState {
  const base = starterSkills();
  if (!raw || typeof raw !== "object") return base;
  const next = { ...base };
  for (const id of SKILL_IDS) {
    const entry = raw[id];
    if (!entry || typeof entry !== "object") continue;
    const minLevel = id === "magic" ? 0 : 10;
    next[id] = {
      level: Math.max(minLevel, Math.floor(Number(entry.level) || minLevel)),
      tries: Math.max(0, Math.floor(Number(entry.tries) || 0)),
    };
  }
  return next;
}

export function skillRate(vocation: VocationId, skill: SkillId): number {
  return VOCATION_RATES[vocation][skill];
}

/** About 50 casts of a first spell, the same effort as 50 hits for a weapon skill. */
const MAGIC_BASE_MANA = 400;

export function triesForNextSkill(vocation: VocationId, skill: SkillId, level: number): number {
  const rate = skillRate(vocation, skill);
  if (skill === "magic") {
    return Math.max(1, Math.floor(MAGIC_BASE_MANA * rate ** Math.max(0, level)));
  }
  return Math.max(1, Math.floor(50 * rate ** Math.max(0, level - 10)));
}

export function skillProgressPct(player: PlayerState, skill: SkillId): number {
  const progress = player.skills[skill];
  const needed = triesForNextSkill(player.vocation, skill, progress.level);
  return Math.max(0, Math.min(100, Math.floor((progress.tries / needed) * 100)));
}

/** The skill a kind of weapon belongs to; wands have none. */
export const skillOfFamily = (family: ItemDef["weaponFamily"]): SkillId | null => weaponSkillId({ weaponFamily: family } as ItemDef);
export function weaponSkillId(weapon: ItemDef | null | undefined): SkillId | null {
  const family = weapon?.weaponFamily;
  if (family === "sword") return "sword";
  if (family === "axe") return "axe";
  if (family === "club") return "club";
  if (family === "bow" || family === "spear" || family === "dagger") return "distance";
  return null;
}

export function skillLevelUpMessage(skill: SkillId, level: number, lang: Lang): string {
  const meta = SKILL_LABELS[skill];
  if (lang === "pt") {
    return `${meta.icon} Você avançou para ${meta.pt} ${level}!`;
  }
  return `${meta.icon} You advanced to ${meta.en} ${level}!`;
}

export function trainSkill(
  player: PlayerState,
  skill: SkillId,
  tries: number,
  lang: Lang,
): { player: PlayerState; messages: string[]; advanced: boolean } {
  const gained = Math.max(0, Math.floor(tries));
  if (gained <= 0) return { player, messages: [], advanced: false };
  const current = player.skills[skill] ?? starterSkills()[skill];
  let level = current.level;
  let pool = current.tries + gained;
  const messages: string[] = [];
  let needed = triesForNextSkill(player.vocation, skill, level);
  while (pool >= needed) {
    pool -= needed;
    level += 1;
    messages.push(skillLevelUpMessage(skill, level, lang));
    needed = triesForNextSkill(player.vocation, skill, level);
  }
  const nextProgress: SkillProgress = { level, tries: pool };
  return {
    player: {
      ...player,
      skills: { ...player.skills, [skill]: nextProgress },
    },
    messages,
    advanced: messages.length > 0,
  };
}

/** What this character learns by striking: the kind of weapon in hand, or the shield of who fights with one. */
export const armSkill = (player: PlayerState): SkillId | null => (shieldTrail(player) && player.equipment?.shield ? "shielding" : weaponSkillId(player.equippedWeapon ?? player.equipment?.weapon));
export function trainWeaponSkill(
  player: PlayerState,
  lang: Lang,
): { player: PlayerState; messages: string[]; advanced: boolean } {
  const skill = armSkill(player);
  if (!skill) return { player, messages: [], advanced: false };
  return trainSkill(player, skill, 1, lang);
}

export function trainShielding(
  player: PlayerState,
  lang: Lang,
  tries = 1,
): { player: PlayerState; messages: string[]; advanced: boolean } {
  if (!player.equipment.shield) return { player, messages: [], advanced: false };
  return trainSkill(player, "shielding", tries, lang);
}

export function trainMagic(
  player: PlayerState,
  manaSpent: number,
  lang: Lang,
): { player: PlayerState; messages: string[]; advanced: boolean } {
  return trainSkill(player, "magic", Math.max(0, Math.floor(manaSpent)), lang);
}

/** What the straw man teaches ahead of the character: each level past what a character's own level can carry. */
export const AHEAD = 0.4;
/**
 * How many levels of a skill count. Up to the level of the character they all do; past it two in five, so that a
 * night of training is a real head start, paid out in full as the character grows, and not a way around the monsters.
 */
export function skillCounted(level: number, own: number, from: number): number {
  const above = Math.max(0, level - from);
  return Math.min(above, own) + Math.max(0, above - own) * AHEAD;
}

function skillsOf(player: PlayerState): SkillsState {
  return player.skills ?? starterSkills();
}

export function meleeSkillBonus(player: PlayerState): number {
  const skill = armSkill(player);
  if (!skill || skill === "distance") return 0;
  return skillCounted(skillsOf(player)[skill].level, player.level, 10);
}

export function distanceSkillBonus(player: PlayerState): number {
  const family = player.equipment.weapon?.weaponFamily;
  if (family !== "bow" && family !== "spear" && family !== "dagger") return 0;
  return skillCounted(skillsOf(player).distance.level, player.level, 10);
}

/** Magic levels lent by what the character wears. */
export function gearMagicLevel(player: PlayerState): number {
  return Object.values(player.equipment ?? {}).reduce((sum: number, item) => sum + (item?.magicLevel ?? 0), 0);
}

export function magicSkillBonus(player: PlayerState): number {
  return skillCounted(skillsOf(player).magic.level, player.level, 0) + gearMagicLevel(player);
}

export function shieldingSkillBonus(player: PlayerState): number {
  if (!player.equipment.shield) return 0;
  return Math.floor(skillCounted(skillsOf(player).shielding.level, player.level, 10) / 2);
}
