import { MAX_LEVEL, xpForLevel } from "../content/config";
import type { BranchId, Lang, PerkKind, PlayerState, WeaponFamily } from "../types";

/**
 * The mastery of a calling: every trail of every calling has a road of its own, and only walking it counts. All the
 * experience a character earns goes to the trail in use as well. Whoever stays on one trail is always at their full
 * strength; whoever changes keeps the level of the character, but fights as the beginner they are, holds the weapons of
 * a beginner and has the spells of one, until the hands learn. Nothing is lost: each trail waits where it was left.
 */
type Progress = Pick<PlayerState, "level" | "branch" | "progress">;
export const TRAIL_NAMES: Record<BranchId, Record<Lang, [string, string, string]>> = {
  guardian: { pt: ["Escudo", "Espada Arcana", "Clava"], en: ["Shield", "Arcane Sword", "Club"] },
  berserker: { pt: ["Machado", "Espadão", "Duas Armas"], en: ["Axe", "Greatsword", "Two Weapons"] },
  elemental: { pt: ["Fogo", "Raio", "Gelo"], en: ["Fire", "Lightning", "Ice"] },
  curse: { pt: ["Praga", "Pacto", "Espectro"], en: ["Plague", "Pact", "Spectre"] },
  classic: { pt: ["Luz", "Proteção", "Julgamento"], en: ["Light", "Protection", "Judgement"] },
  naturalist: { pt: ["Espinhos", "Metamorfose", "Invocação"], en: ["Thorns", "Metamorphosis", "Summoning"] },
  assassin: { pt: ["Veneno", "Sombra", "Duelista"], en: ["Poison", "Shadow", "Duelist"] },
  hunter: { pt: ["Precisão", "Armadilha", "Tempestade"], en: ["Precision", "Trap", "Tempest"] },
};
/** What each trail holds in its hands, the first one being its own. */
const FAMILIES: Record<BranchId, [WeaponFamily[], WeaponFamily[], WeaponFamily[]]> = {
  guardian: [["club"], ["sword"], ["club"]], berserker: [["axe"], ["sword"], ["sword", "axe"]],
  elemental: [["wand"], ["wand"], ["wand"]], curse: [["wand"], ["wand"], ["wand"]], classic: [["rod"], ["rod"], ["rod"]], naturalist: [["rod"], ["rod"], ["rod"]],
  assassin: [["dagger"], ["dagger"], ["dagger"]], hunter: [["bow"], ["bow", "spear"], ["bow"]],
};
export type Trail = 0 | 1 | 2;
export const trailIn = (player: Pick<PlayerState, "progress">): Trail => { const pick = player.progress?.arts?.[0]; return pick === 1 || pick === 2 ? pick : 0; };
export const familiesOf = (branch: BranchId, trail: Trail): WeaponFamily[] => FAMILIES[branch][trail];
export const trailName = (player: Progress, lang: Lang, trail: Trail = trailIn(player)): string => TRAIL_NAMES[player.branch][lang][trail];
const keyOf = (branch: BranchId, trail: Trail): string => `${branch}:${trail}`;

/** A level of mastery asks for a little less than a level of the character: who never leaves the trail is always ahead. */
const SHARE = 0.9;
export const masteryStep = (level: number): number => Math.round(xpForLevel(level) * SHARE);
const REACHED = [0, 0];
for (let level = 2; level <= MAX_LEVEL; level += 1) REACHED[level] = REACHED[level - 1] + masteryStep(level - 1);

export interface Standing { level: number; xp: number; next: number }
/** How far this character has come on a trail. Without any record (a character made up for a test), as far as its level. */
export function standing(player: Progress, trail: Trail = trailIn(player)): Standing {
  const kept = player.progress?.callings;
  if (!kept) return { level: Math.min(MAX_LEVEL, player.level), xp: 0, next: player.level >= MAX_LEVEL ? 0 : masteryStep(player.level) };
  const xp = kept[keyOf(player.branch, trail)] ?? 0;
  let level = 1;
  while (level < MAX_LEVEL && xp >= REACHED[level + 1]) level += 1;
  return level === MAX_LEVEL ? { level, xp: 0, next: 0 } : { level, xp: xp - REACHED[level], next: masteryStep(level) };
}
export const callingLevel = (player: Progress, trail?: Trail): number => standing(player, trail).level;

/** How green the hands are, from 0 (as good as the level says) to nearly 1. In the first levels it hardly shows: that is the time to try things. */
export const greenness = (player: Progress, trail?: Trail): number => Math.max(0, player.level - callingLevel(player, trail)) / Math.max(10, player.level);
/** What green hands cost, at the very worst, in percent. */
export const GREEN = { damage: 45, guard: 22, heal: 40 } as const;
export function greenPerk(player: PlayerState, kind: PerkKind): number {
  if (kind !== "spell" && kind !== "guard" && kind !== "heal") return 0;
  return -greenness(player) * (kind === "spell" ? GREEN.damage : kind === "guard" ? GREEN.guard : GREEN.heal);
}
/** The same for people: how much of the damage is there, and how much more every blow hurts. */
export function forceOf(player: Progress, trail?: Trail): { damage: number; hurt: number } {
  const green = greenness(player, trail);
  return { damage: Math.round(100 - green * GREEN.damage), hurt: Math.round(green * GREEN.guard * 1.6) };
}

/** The same character as if they had always been at home on their trail, at any level: for what looks ahead. */
export const seasoned = <P extends PlayerState>(player: P, level = player.level): P => { const { callings: _callings, ...progress } = player.progress; return { ...player, level, progress }; };

/** Whatever is earned teaches the trail in use too. */
export function trainCalling(player: PlayerState, xp: number): PlayerState {
  const { callings } = player.progress ?? {};
  if (!callings || !(xp > 0)) return player;
  const key = keyOf(player.branch, trailIn(player));
  return { ...player, progress: { ...player.progress, callings: { ...callings, [key]: Math.min(REACHED[MAX_LEVEL], (callings[key] ?? 0) + Math.round(xp)) } } };
}

/** Whoever comes from before the callings keeps, on the trail in use, a mastery as high as their level or as their weapon. */
export function keepCallings(player: PlayerState): PlayerState {
  const { progress } = player;
  if (progress.callings) return player;
  const { mastery = {}, ...rest } = progress;
  const arms = new Set<string>(Object.values(FAMILIES).flat(2));
  const worn = Object.fromEntries(Object.entries(mastery).filter(([id]) => !arms.has(id)));
  return { ...player, progress: { ...rest, ...(Object.keys(worn).length > 0 ? { mastery: worn } : {}), callings: player.level > 1 ? { [keyOf(player.branch, trailIn(player))]: REACHED[Math.min(MAX_LEVEL, player.level)] } : {} } };
}
export function sanitizeCallings(raw: unknown): Record<string, number> | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const out: Record<string, number> = {};
  for (const [key, value] of Object.entries(raw)) {
    const [branch, trail] = key.split(":");
    const xp = Math.max(0, Math.min(REACHED[MAX_LEVEL], Math.floor(Number(value) || 0)));
    if (Object.hasOwn(FAMILIES, branch) && /^[0-2]$/.test(trail ?? "") && xp > 0) out[key] = xp;
  }
  return out;
}
