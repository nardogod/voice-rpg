import type { MaterialId } from "../types";

/**
 * Trophies: what a hunter keeps of each family of monsters. They only go into rings and the last
 * steps of the forge, so every monster is worth hunting at some point.
 */
export const TROPHIES = {
  claw: ["rat", "wolf", "bear", "vault_bat", "reed_stalker", "dune_harpy", "ember_newt", "ash_hound", "frost_hydra", "dragon"],
  venom: ["snake", "rotworm", "mire_toad", "walking_cap", "giant_spider", "rime_weaver"],
  horn: ["goblin", "troll", "orc_spearman", "orc", "orc_shaman", "orc_berserker", "orc_warlord", "minotaur", "cyclops", "architect"],
  gem: ["dwarf", "dwarf_soldier", "living_lantern", "bronze_scarab", "quarry_golem", "slag_giant", "elder_lantern"],
  bone: ["skeleton", "ghoul", "bandaged_king", "bell_ringer", "necromancer", "velvet_vampire", "cinder_bones", "mute_wraith", "hollow_priest", "eclipse_lord"],
} as const satisfies Partial<Record<MaterialId, readonly string[]>>;

export type TrophyId = keyof typeof TROPHIES;
export const TROPHY_CHANCE = 0.25;

export function trophyOf(templateId: string): TrophyId | null {
  return (Object.keys(TROPHIES) as TrophyId[]).find((id) => (TROPHIES[id] as readonly string[]).includes(templateId)) ?? null;
}

/** One in four kills leaves the trophy of the family; a boss always leaves two. */
export function trophyFrom(templateId: string, boss = false, random: () => number = Math.random): [MaterialId, number][] {
  const id = trophyOf(templateId);
  if (!id) return [];
  if (boss) return [[id, 2]];
  return random() < TROPHY_CHANCE ? [[id, 1]] : [];
}
