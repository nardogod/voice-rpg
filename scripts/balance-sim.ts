import { fromOldMap as old } from "../src/game/content/world.ts";
import { autoFight } from "../src/game/combat/autoFight.ts";
import { BRANCHES, ITEMS, STARTER_SPELL } from "../src/game/content/data.ts";
import { createInitialState } from "../src/game/helpers.ts";
import { trainerCatalogFor } from "../src/game/player/spells.ts";
import { vocationPools } from "../src/game/combat/stats.ts";
import type { BranchId, PathId, PlayerState } from "../src/game/types.ts";

/** Plays whole fights with the real combat rules, so a class that drifts out of line fails here. */
const FIGHTS = 100;
/** A player heals at the point that suits the class: each fight plan is tried and the best one counts. */
const HEAL_BELOW = [0.35, 0.5, 0.65];

const STEEL = ["steel_helmet", "steel_armor", "steel_legs", "steel_boots"];
const TANNED = ["tanned_hood", "tanned_coat", "tanned_legs", "tanned_boots"];
const ARCANE = ["arcane_hat", "arcane_robe", "arcane_legs", "arcane_boots"];
/** What the workshop makes for level 7: the way to beat the boss. */
export const CRAFTED: Record<BranchId, string[]> = {
  guardian: ["orc_helmet", "orc_armor", "orc_legs", "orc_boots", "orc_mace"],
  berserker: ["orc_helmet", "orc_armor", "orc_legs", "orc_boots", "orc_cleaver"],
  elemental: ["silk_hat", "silk_robe", "silk_legs", "silk_boots", "widow_wand"],
  curse: ["silk_hat", "silk_robe", "silk_legs", "silk_boots", "widow_wand"],
  classic: ["silk_hat", "silk_robe", "silk_legs", "silk_boots", "widow_rod"],
  naturalist: ["silk_hat", "silk_robe", "silk_legs", "silk_boots", "widow_rod"],
  assassin: ["stalker_hood", "stalker_coat", "stalker_legs", "stalker_boots", "widow_dagger"],
  hunter: ["stalker_hood", "stalker_coat", "stalker_legs", "stalker_boots", "widow_bow"],
};
/** The best the workshop makes, with the pieces of the AFK dungeons. */
export const ANCIENT: Record<BranchId, string[]> = Object.fromEntries(
  Object.entries(CRAFTED).map(([branch, gear]) => {
    const caster = gear[0] === "silk_hat";
    const arm = { guardian: "mace", berserker: "sword", elemental: "wand", curse: "wand", classic: "rod", naturalist: "rod", assassin: "dagger", hunter: "bow" }[branch];
    return [branch, [caster ? "ancient_hat" : gear[0] === "stalker_hood" ? "ancient_hood" : "ancient_helmet", caster ? "ancient_robe" : gear[0] === "stalker_hood" ? "ancient_coat" : "ancient_armor", gear[2], gear[3], `ancient_${arm}`]];
  }),
) as Record<BranchId, string[]>;
/** For the lands past the temple: the clothes of the far gatherers and the weapons of the Eclipse. */
export const FAR: Record<BranchId, string[]> = Object.fromEntries(
  Object.entries(ANCIENT).map(([branch, gear]) => {
    const [set, head, body] = gear[0] === "ancient_hat" ? ["moon", "hat", "robe"] : gear[0] === "ancient_hood" ? ["ashfang", "hood", "coat"] : ["slag", "helmet", "armor"];
    return [branch, [`${set}_${head}`, `${set}_${body}`, `${set}_legs`, `${set}_boots`, gear[4].replace("ancient", "eclipse")]];
  }),
) as Record<BranchId, string[]>;
/** The last work of the forge, for whoever goes after the Nameless King. */
export const ZENITH: Record<BranchId, string[]> = Object.fromEntries(
  Object.entries(FAR).map(([branch, gear]) => {
    const [set, head, body] = gear[0] === "moon_hat" ? ["starwoven", "hat", "robe"] : gear[0] === "ashfang_hood" ? ["nightfall", "hood", "coat"] : ["meteor", "helmet", "armor"];
    return [branch, [`${set}_${head}`, `${set}_${body}`, `${set}_legs`, `${set}_boots`, gear[4].replace("eclipse", "dawn")]];
  }),
) as Record<BranchId, string[]>;
export type Gear = boolean | "crafted" | string[];
export const BUILDS: Record<BranchId, { gear: string[]; weapon: string }> = {
  guardian: { gear: STEEL, weapon: "mace" },
  berserker: { gear: STEEL, weapon: "steel_sword" },
  elemental: { gear: ARCANE, weapon: "wand_of_dragonbreath" },
  curse: { gear: ARCANE, weapon: "wand_of_dragonbreath" },
  classic: { gear: ARCANE, weapon: "moonlight_rod" },
  naturalist: { gear: ARCANE, weapon: "moonlight_rod" },
  assassin: { gear: TANNED, weapon: "wolf_dagger" },
  hunter: { gear: TANNED, weapon: "elven_bow" },
};

let seed = 11;
function random(): number {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** `spells` false is a player who never visits the Spell Trainer. */
export function hero(branch: BranchId, level: number, forge: number, geared: Gear, spells = true, path: PathId = "fire"): PlayerState {
  const p: PlayerState = { ...createInitialState(BRANCHES[branch].vocation, true, "pt", branch).player, level, ...old(5, 5) };
  if (geared) {
    const ids = Array.isArray(geared) ? geared : geared === "crafted" ? CRAFTED[branch] : [...BUILDS[branch].gear, BUILDS[branch].weapon];
    const [head, armor, legs, boots, weapon] = ids.map((id) => ITEMS[id]);
    p.equipment = { ...p.equipment, head, armor, legs, boots, weapon };
    p.equippedWeapon = weapon;
  }
  const worn = Object.values(p.equipment).flatMap((item) => (item ? [[item.id, forge] as const] : []));
  p.progress = { ...p.progress, forge: Object.fromEntries(worn), ...(branch === "elemental" && level >= 5 ? { path } : {}) };
  const pools = vocationPools(p);
  const learned = trainerCatalogFor(p).flatMap((offer) => (spells && offer.requiredLevel <= level ? [offer.spell.id] : []));
  return { ...p, learnedSpells: [STARTER_SPELL.id, ...learned], maxHp: pools.maxHp, hp: pools.maxHp, maxMana: pools.maxMana, mana: pools.maxMana };
}

/** Health left in percent, or -1 for a defeat. */
function fight(start: PlayerState, monsterId: string, healBelow: number, potions: number, scale = 1): number {
  const { won, player } = autoFight(start, monsterId, { random, healBelow, healthPotions: potions, scale });
  return won ? Math.round((player.hp / player.maxHp) * 100) : -1;
}

export interface Outcome {
  /** Fights won, in percent. */
  win: number;
  /** Average health left after a win, in percent. */
  left: number;
}

export function outcome(branch: BranchId, monsterId: string, level: number, forge: number, geared: Gear, spells = true): Outcome {
  const start = hero(branch, level, forge, geared, spells);
  // Each pairing has its own luck: a change in one class never shifts the numbers of another.
  seed = [...`${branch}${monsterId}${level}`].reduce((sum, letter) => Math.imul(sum, 31) + letter.charCodeAt(0), 11);
  return HEAL_BELOW.map((limit) => {
    const wins: number[] = [];
    for (let i = 0; i < FIGHTS; i += 1) {
      const left = fight(start, monsterId, limit, geared ? 3 : 1);
      if (left >= 0) wins.push(left);
    }
    return {
      win: Math.round((wins.length / FIGHTS) * 100),
      left: wins.length > 0 ? Math.round(wins.reduce((sum, left) => sum + left, 0) / wins.length) : 0,
    };
  }).sort((a, b) => b.win - a.win || b.left - a.left)[0];
}

/** Share of fights won against an orc made stronger or weaker by `scale`: a yardstick for single spells. */
export function winShare(start: PlayerState, scale: number): number {
  return Math.max(
    ...HEAL_BELOW.map((limit) => {
      // The same luck for everybody, so two pieces of gear differ by what they do and nothing else.
      seed = Math.round(scale * 1000) * 7 + 11;
      let won = 0;
      for (let i = 0; i < 60; i += 1) if (fight(start, "orc", limit, 1, scale) >= 0) won += 1;
      return won / 60;
    }),
  );
}

/**
 * How strong an orc this character can take on. Clever monsters make single results jumpy, so this
 * adds up the wins over a whole range of orcs instead of looking for one tipping point.
 */
export function strength(player: PlayerState): number {
  const STEP = 1.1;
  let reach = 0.25;
  let lost = 0;
  for (let scale = 0.25; scale < 4 && lost < 3; scale *= STEP) {
    const share = winShare(player, scale);
    reach *= STEP ** share;
    lost = share === 0 ? lost + 1 : 0;
  }
  return reach;
}
