import type { Lang } from "../types";

/**
 * The moments of a boss. When its health passes two marks the fight stops being a fight like any other for a
 * few seconds: something has to be broken, interrupted or run from. Everybody in the room answers for themselves.
 */
export type ActKind =
  /** A crust that swallows blows and breaks after so many of them. */ | "shell"
  /** A long spell over the whole room, unless it is stunned or hurt enough. */ | "chant"
  /** The whole room burns but for two spots of green light. */ | "refuge"
  /** Lines of fire out of it, turning. */ | "cross"
  /** Servants: while one of them stands it barely feels a thing. */ | "brood"
  /** Stars that follow whoever fights it. */ | "stars"
  /** Beaten at its own game: it stands there and takes more. */ | "open";
export interface Act { kind: ActKind; from: number; until: number; /** When its next beat comes, and how many are left. */ next: number; beats: number; /** Blows still to land, or its health when the chant began. */ left: number }
/** The shares of health where they come. The last only in the higher grades of a dungeon. */
export const ACT_AT = [0.7, 0.35, 0.12];
export const LAST_ACT_FROM = 4;
export const SHELL_BLOWS = 9;
/** Of its whole health, to silence the chant. */
export const CHANT_SHARE = 0.05;
export const ACT_MS: Record<ActKind, number> = { shell: 13_000, chant: 5000, refuge: 6200, cross: 4600, brood: 16_000, stars: 5200, open: 0 };

const ACTS: Record<string, [ActKind, ActKind]> = {
  pack_mother: ["brood", "stars"], bell_ringer: ["chant", "cross"], necromancer: ["brood", "chant"], old_hill: ["stars", "shell"], orc_warlord: ["brood", "cross"],
  architect: ["shell", "refuge"], dragon: ["refuge", "stars"], bull_king: ["shell", "cross"], scarab_queen: ["shell", "brood"], smelter: ["stars", "refuge"],
  ice_bride: ["chant", "refuge"], dead_sun: ["cross", "refuge"], eclipse_lord: ["refuge", "chant"], dry_captain: ["brood", "shell"], head_gardener: ["brood", "stars"],
  bone_leviathan: ["cross", "shell"], clockmaker: ["cross", "chant"], blind_astronomer: ["stars", "refuge"], hunger: ["chant", "brood"], nameless_king: ["shell", "refuge"],
  hive_queen: ["brood", "stars"], cistern_keeper: ["shell", "cross"], core_worm: ["cross", "stars"], the_bottom: ["chant", "refuge"], missing_name: ["refuge", "chant"],
  smudged_king: ["chant", "refuge"], first_sentence: ["cross", "chant"], stubborn_heart: ["brood", "stars"], the_itch: ["brood", "shell"], chief_engineer: ["shell", "cross"], second_hand: ["cross", "stars"], hurricane_eye: ["refuge", "stars"],
  raining_whale: ["stars", "shell"], mother_spore: ["brood", "refuge"], the_wood_itself: ["shell", "stars"], deaf_judge: ["chant", "cross"], the_appeal: ["cross", "refuge"], the_swallower: ["refuge", "brood"], the_forgetter: ["chant", "refuge"],
  echo_dragon: ["stars", "refuge"], echo_orc_warlord: ["brood", "cross"], echo_bull_king: ["cross", "shell"], echo_eclipse_lord: ["chant", "refuge"],
};
export const actsOf = (templateId: string): [ActKind, ActKind] => ACTS[templateId] ?? ["shell", "stars"];
/** The act of each mark. */
export const actAt = (templateId: string, n: number): ActKind => actsOf(templateId)[n % 2];

export const ACT_WORDS: Record<ActKind, Record<Lang, [name: string, how: string]>> = {
  shell: { pt: ["Carapaça", "Bata sem parar para quebrar"], en: ["Crust", "Keep hitting to break it"] },
  chant: { pt: ["Canto", "Atordoe ou machuque depressa"], en: ["Chant", "Stun it, or hurt it fast"] },
  refuge: { pt: ["Tempestade", "Corra para a luz verde"], en: ["Storm", "Run to the green light"] },
  cross: { pt: ["Raios", "Fique entre as linhas"], en: ["Rays", "Stay between the lines"] },
  brood: { pt: ["Servos", "Derrube os servos primeiro"], en: ["Servants", "Bring the servants down first"] },
  stars: { pt: ["Estrelas", "Não pare de andar"], en: ["Stars", "Do not stop walking"] },
  open: { pt: ["Exposto", "Bata agora: 40% mais dano"], en: ["Exposed", "Strike now: 40% more damage"] },
};
