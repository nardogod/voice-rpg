import type { PlayerState } from "../types";
import { ARTS, FORGED_SLOT, HEAL_SLOT, PLACES, PRICE, opensAt, trailArts, type Art } from "./arts";
import { parentOf } from "./beastArts";
import { callingLevel, type Trail } from "../player/calling";
import { triesForNextSkill } from "../player/skills";
import { vocationPools } from "../combat/stats";

/**
 * A spell grows by being cast. There are no points to share out: each spell of a trail, and Vita, has a level from 1
 * to 100 of its own, and only its use in a fight moves it. Eleven levels are worth one of the old ranks, so that
 * level 45 is the old fifth rank and level 100 the old tenth; between them the spell grows a little with every level.
 */
export const MAX_SPELL = 100;
export const LEVELS_A_RANK = 11;
export const rankAt = (level: number): number => 1 + (level - 1) / LEVELS_A_RANK;
export const levelAt = (rank: number): number => 1 + (rank - 1) * LEVELS_A_RANK;

/** What each level asks: as much as a spell in steady use gets while the character gains a level (scripts/battle-sim.ts counts the casts). */
export const spellStep = (level: number): number => Math.round(20 + 50 * Math.min(1, (level - 1) / 6) + Math.max(0, level - 40) * 2.1);
const REACHED = [0, 0];
for (let level = 2; level <= MAX_SPELL; level += 1) REACHED[level] = REACHED[level - 1] + spellStep(level - 1);
export const spellReached = (level: number): number => REACHED[Math.max(1, Math.min(MAX_SPELL, Math.round(level)))];
/** What one use teaches: slow spells are cast seldom, and learn more from each. */
export const castWorth = (art: Pick<Art, "wait">): number => Math.round(1.26 * art.wait ** 0.75 * 10) / 10;
/** Every bite of a beast teaches the spell that called it. */
export const BITE_WORTH = 1;
/** Past the level of the character a spell learns this much slower, like the skills of the straw man. */
export const AHEAD_LEARNS = 0.25;

/** The spell whose level counts: in another body, the one that gave it. */
export const rootOf = (id: string): string => parentOf(id) ?? id;
/** The spells that live by use. What is bought, won or written has its own road. */
export const practised = (id: string): boolean => { const art = ARTS[rootOf(id)]; return art !== undefined && (art.slot <= HEAL_SLOT) && art.slot !== FORGED_SLOT; };

export interface SpellStanding { level: number; xp: number; next: number }
export function spellStanding(player: Pick<PlayerState, "progress">, id: string): SpellStanding {
  const { spells, ranks } = player.progress ?? {};
  const root = rootOf(id);
  // A character made up for a test has only the old ranks.
  const xp = spells ? spells[root] ?? 0 : spellReached(levelAt(ranks?.[root] ?? 1));
  let level = 1;
  while (level < MAX_SPELL && xp >= REACHED[level + 1]) level += 1;
  return level === MAX_SPELL ? { level, xp: 0, next: 0 } : { level, xp: xp - REACHED[level], next: spellStep(level) };
}
/** How many more uses bring the next level. */
export function usesLeft(player: PlayerState, art: Art): number {
  const { level, xp, next } = spellStanding(player, art.id);
  return Math.max(1, Math.ceil((next - xp) / ((art.shape === "ally" ? BITE_WORTH : castWorth(ARTS[art.id] ?? art)) * (level >= player.level ? AHEAD_LEARNS : 1))));
}

/** The spell was used: what it learns, and the level it reaches, if it reaches one. */
export function practise(player: PlayerState, id: string, worth: number): { player: PlayerState; level: number | null } {
  const { spells } = player.progress ?? {};
  if (!spells || !practised(id)) return { player, level: null };
  const root = rootOf(id);
  const { level } = spellStanding(player, root);
  if (level >= MAX_SPELL) return { player, level: null };
  const xp = Math.min(REACHED[MAX_SPELL], Math.round(((spells[root] ?? 0) + worth * (level >= player.level ? AHEAD_LEARNS : 1)) * 100) / 100);
  return { player: { ...player, progress: { ...player.progress, spells: { ...spells, [root]: xp } } }, level: xp >= REACHED[level + 1] ? level + 1 : null };
}

/**
 * Whoever comes from the days of points: how often each spell must have been cast to get here. The mastery of its trail
 * says how long it was fought with; the mana behind the magic level says how much of that time went into spells. Nobody
 * loses by it: a spell never starts below what its points had made of it.
 */
export function guessUse(player: PlayerState, id: string): number {
  const art = ARTS[id];
  const trail = art.slot === HEAL_SLOT ? undefined : (art.pick as Trail);
  const fought = Math.min(MAX_SPELL, trail === undefined ? player.level : Math.min(player.level, callingLevel(player, trail)));
  let sum = 0;
  for (let level = opensAt(art); level < fought; level += 1) sum += spellStep(level);
  return sum * manaShare(player);
}
/** The mana spent so far, beside what a steady caster of the same level would have spent; never less than half. */
export function manaShare(player: PlayerState): number {
  let spent = player.skills.magic.tries;
  for (let level = 0; level < player.skills.magic.level; level += 1) spent += triesForNextSkill(player.vocation, "magic", level);
  let steady = 0;
  const arts = trailArts(player.branch, player.progress.arts?.[0] ?? 0);
  for (let level = 1; level < player.level; level += 1) arts.forEach((art, i) => { if (opensAt(art) <= level) steady += (spellStep(level) / castWorth(art)) * PRICE[PLACES[i]] * vocationPools(player, level).maxMana; });
  return steady > 0 ? Math.max(0.5, Math.min(1, spent / steady)) : 1;
}
export function keepSpells(player: PlayerState): PlayerState {
  if (player.progress.spells) return player;
  const { ranks = {}, known } = player.progress;
  const spells: Record<string, number> = {};
  if (player.level > 1) for (const art of [0, 1, 2].flatMap((trail) => trailArts(player.branch, trail)).concat(ARTS.vita)) {
    const mine = art.slot === HEAL_SLOT || !known || known.includes(art.id) || [0, 4, 1].includes(art.slot);
    const xp = Math.max(spellReached(levelAt(ranks[art.id] ?? 1)), mine ? Math.floor(guessUse(player, art.id)) : 0);
    if (xp > 0) spells[art.id] = xp;
  }
  return { ...player, progress: { ...player.progress, spells } };
}
export function sanitizeSpells(raw: unknown): Record<string, number> | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  return Object.fromEntries(Object.entries(raw).map(([id, xp]): [string, number] => [id, Math.max(0, Math.min(REACHED[MAX_SPELL], Number(xp) || 0))]).filter(([id, xp]) => id in ARTS && practised(id) && xp > 0));
}
