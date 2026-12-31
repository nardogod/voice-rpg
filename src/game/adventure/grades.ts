import { DEPTHS } from "../content/depths";
import type { DungeonRun, Lang, PlayerState } from "../types";

/**
 * The same dungeon, harder: each grade puts its monsters two levels up, with no end to it. From the second
 * grade on a rule of the day changes how it is fought, and what waits in the chest grows along.
 */
type CrawlId = DungeonRun["crawl"];
type Text = Record<Lang, string>;
export const GRADE_LEVELS = 2;
export const MOST_GRADE = 999;
/** From these grades on: one rule, two, three. */
export const RULES_FROM = [2, 5, 9];
export type RuleId = "fury" | "embers" | "grudge" | "haste" | "stars" | "crown";
export const RULES: Record<RuleId, { name: Text; text: Text }> = {
  fury: { name: { pt: "Fúria", en: "Fury" }, text: { pt: "Feridos, os monstros batem 40% mais forte.", en: "Wounded monsters hit 40% harder." } },
  embers: { name: { pt: "Brasas", en: "Embers" }, text: { pt: "Quem cai explode logo depois: saia de perto do corpo.", en: "The fallen burst a moment later: step away from the body." } },
  grudge: { name: { pt: "Vingança", en: "Grudge" }, text: { pt: "Cada morte deixa os outros em luta 15% mais fortes.", en: "Each death makes the others in the fight 15% stronger." } },
  haste: { name: { pt: "Pressa", en: "Haste" }, text: { pt: "Os monstros andam e atacam mais rápido.", en: "Monsters walk and strike faster." } },
  stars: { name: { pt: "Céu Partido", en: "Broken Sky" }, text: { pt: "Durante a luta, estrelas caem onde você está.", en: "During a fight, stars fall where you stand." } },
  crown: { name: { pt: "Coroados", en: "Crowned" }, text: { pt: "Um campeão dourado espera em cada sala.", en: "A golden champion waits in each room." } },
};
export const isRule = (id: unknown): id is RuleId => typeof id === "string" && Object.hasOwn(RULES, id);

const dayOf = (now: number): string => { const d = new Date(now); return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`; };
function hash(text: string): number { let h = 2166136261; for (const letter of text) h = Math.imul(h ^ letter.charCodeAt(0), 16777619) >>> 0; h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0; return (h ^ (h >>> 13)) >>> 0; }
/** The rules change every day, and are not the same in every dungeon. */
export function rulesOf(crawl: CrawlId, grade: number, now = Date.now()): RuleId[] {
  const many = RULES_FROM.filter((from) => grade >= from).length;
  return (Object.keys(RULES) as RuleId[]).sort((a, b) => hash(`${crawl}${dayOf(now)}${a}`) - hash(`${crawl}${dayOf(now)}${b}`)).slice(0, many);
}
export const hasRule = (player: PlayerState, rule: RuleId): boolean => player.run?.rules?.includes(rule) === true;

export const bestGrade = (player: PlayerState, crawl: CrawlId): number => player.progress?.grades?.[crawl] ?? 0;
/** The highest one that may be tried: one past the best, or the one whose monsters are of the level of the player. */
export const openGrade = (player: PlayerState, crawl: CrawlId, level: number): number => Math.min(MOST_GRADE, Math.max(bestGrade(player, crawl) + (hasBeaten(player, crawl) ? 1 : 0), Math.floor((player.level - level) / GRADE_LEVELS), 0));
const LORD_OF: Partial<Record<CrawlId, string>> = { belfry: "bell_ringer", maze: "architect", ...Object.fromEntries(DEPTHS.map(({ id, lord }) => [id, lord.id])) };
const hasBeaten = (player: PlayerState, crawl: CrawlId): boolean => bestGrade(player, crawl) > 0 || (player.progress?.kills[LORD_OF[crawl] ?? ""] ?? 0) > 0;
/** The grade marked in the window of the door, for whoever then says "enter". */
const marked = new Map<string, number>();
export const markGrade = (crawl: CrawlId, grade: number): void => { marked.set(crawl, grade); };
/** The one marked, or the next one to win. */
export function gradeFor(player: PlayerState, crawl: CrawlId, level: number): number {
  const most = openGrade(player, crawl, level);
  return Math.min(most, marked.get(crawl) ?? bestGrade(player, crawl) + 1);
}
/** What everybody's grades come to: the light around the body grows with it. */
export const gloryOf = (player: PlayerState): number => player.glory ?? Object.values(player.progress?.grades ?? {}).reduce((sum, grade) => sum + (grade ?? 0), 0);
export const GLORY = [
  { at: 10, color: "#7ad0ff", name: { pt: "Aura", en: "Aura" } },
  { at: 25, color: "#8affc0", name: { pt: "Aura viva", en: "Living aura" } },
  { at: 45, color: "#c08aff", name: { pt: "Asas de luz", en: "Wings of light" } },
  { at: 80, color: "#ffb03a", name: { pt: "Asas de fogo", en: "Wings of fire" } },
  { at: 130, color: "#ff5ad0", name: { pt: "Asas do Silêncio", en: "Wings of the Silence" } },
];
/** 0 with none; from 3 on with wings. */
export const gloryTier = (glory: number): number => GLORY.filter(({ at }) => glory >= at).length;
export const WINGS_FROM = 3;

/** How much more the chest holds. */
export const richer = (grade = 0) => ({ gold: 1 + grade * 0.15, materials: 1 + grade * 0.1, pieces: Math.min(3, Math.floor(grade / 4)), treasure: Math.min(0.2, grade * 0.01), blade: Math.min(0.15, grade * 0.01) });
/** Won in half of the time, a grade was too easy: it counts for two. */
export const SWIFT = 2;
/** Won within this time after the door shuts, the chest holds one piece more. */
export const parMs = (people: number): number => (people > 1 ? 15 : 12) * 60_000;

/** The treasure of a dungeon grows with the best grade its bearer has won there: 5% each, up to twice as strong. */
export const TREASURE_STEP = 0.05;
export const treasureGrowth = (grade: number): number => 1 + Math.min(20, grade) * TREASURE_STEP;
const HOME_OF = new Map<string, CrawlId>(DEPTHS.map(({ id, treasure }) => [treasure.id, id]));
export const treasureWorth = (player: PlayerState, itemId: string): number => { const home = HOME_OF.get(itemId); return home ? treasureGrowth(bestGrade(player, home)) : 1; };

export function sanitizeGrades(raw: unknown, known: (id: string) => boolean): { grades?: Partial<Record<CrawlId, number>> } {
  if (!raw || typeof raw !== "object") return {};
  const rows = Object.entries(raw).flatMap(([id, value]) => { const grade = Math.min(MOST_GRADE, Math.floor(Number(value))); return known(id) && grade > 0 ? [[id, grade] as const] : []; });
  return rows.length > 0 ? { grades: Object.fromEntries(rows) } : {};
}
