import { REALM_BEASTS } from "./realms";
import { TOMB_BEASTS } from "./tombs";
import { KIN_OF } from "./depths";
import type { MaterialId } from "../types";

/**
 * Trophies: what a hunter keeps of each family of monsters. They only go into rings and the last
 * steps of the forge, so every monster is worth hunting at some point.
 */
export const TROPHIES = {
  claw: ["rat", "wolf", "bear", "vault_bat", "reed_stalker", "dune_harpy", "ember_newt", "ash_hound", "frost_hydra", "dragon", "gravel_mole", "sand_ray", "tide_serpent", "glass_stag", "void_hound", "jade_frog", "mirror_eel", "abyss_ray", "storm_ram", "bolt_raptor", "amber_bear", "marrow_hound", "unfinished_dragon"],
  venom: ["snake", "rotworm", "mire_toad", "walking_cap", "giant_spider", "rime_weaver", "ditch_crab", "rust_moth", "pearl_widow", "thorn_gardener", "sun_moth", "honey_drone", "royal_larva", "hive_queen", "angler"],
  horn: ["goblin", "troll", "orc_spearman", "orc", "orc_shaman", "orc_berserker", "orc_warlord", "minotaur", "cyclops", "architect", "bull_king", "thistle_imp", "war_drummer", "powder_keg", "bridge_ogre", "cinder_smith", "hungry_house", "core_worm", "magma_crab"],
  gem: ["dwarf", "dwarf_soldier", "living_lantern", "bronze_scarab", "quarry_golem", "slag_giant", "elder_lantern", "bog_candle", "coral_knight", "mirror_twin", "hourglass", "broken_sentinel", "wax_soldier", "cistern_keeper", "lava_wisp", "sap_golem", "pressure_diver"],
  bone: ["skeleton", "ghoul", "bandaged_king", "bell_ringer", "necromancer", "velvet_vampire", "cinder_bones", "mute_wraith", "hollow_priest", "eclipse_lord", "choir_of_teeth", "drowned_bell", "star_eater", "last_confessor", "nameless_king", "well_drowned", "the_bottom", "empty_villager", "rib_colossus", "eraser"],
} as const satisfies Partial<Record<MaterialId, readonly string[]>>;

export type TrophyId = keyof typeof TROPHIES;
export const TROPHY_CHANCE = 0.1;

export function trophyOf(templateId: string): TrophyId | null {
  // An echo leaves what the creature would.
  const own = (Object.keys(TROPHIES) as TrophyId[]).find((id) => (TROPHIES[id] as readonly string[]).includes(templateId));
  if (own) return own;
  const realm = [...REALM_BEASTS, ...TOMB_BEASTS].find(({ id }) => id === templateId);
  if (realm) return ({ beast: "claw", dragon: "claw", reptile: "venom", vermin: "venom", giant: "horn", humanoid: "gem", undead: "bone" } as const)[realm.type];
  const kind = KIN_OF[templateId] ?? templateId.replace(/^echo_/, "");
  return (Object.keys(TROPHIES) as TrophyId[]).find((id) => (TROPHIES[id] as readonly string[]).includes(kind)) ?? null;
}

/** One in four kills leaves the trophy of the family; a boss always leaves two. */
export function trophyFrom(templateId: string, boss = false, random: () => number = Math.random): [MaterialId, number][] {
  const id = trophyOf(templateId);
  if (!id) return [];
  if (boss) return [[id, 2]];
  return random() < TROPHY_CHANCE ? [[id, 1]] : [];
}
