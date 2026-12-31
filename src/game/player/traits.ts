import { statsForLevel } from "./death";
import type { BranchId, Lang, Perk, PerkKind, PlayerState } from "../types";

/**
 * Points of the character itself: three for each level after the first, put where the player likes, as many as
 * they like. They say how somebody plays, not what they are: a mage may live by quick shots of the wand, and a
 * guardian by mana. Nothing here has a ceiling, so nothing here may reach zero or a hundred: what shortens a
 * wait or softens a blow divides, and each point is worth as much as the one before.
 */
export type TraitId = "might" | "speed" | "aim" | "mind" | "focus" | "mana" | "life" | "grit";
export interface Trait { id: TraitId; names: Record<Lang, string>; why: Record<Lang, string>; gives: Perk[]; /** What so many points do, in words. */ tells: (n: number, pt: boolean) => string }
const t = (pt: string, en: string): Record<Lang, string> => ({ pt, en });
export const TRAIT_EACH = 3;
/** What a point gives, in percent. */
const WORTH = { might: 1.1, speed: 0.8, pace: 0.13, aim: 0.4, keen: 0.5, mind: 0.4, focus: 0.5, mana: 1, life: 0.8, grit: 0.7 } as const;
const num = (n: number, pt: boolean, digits = 1): string => (Math.round(n * 10 ** digits) / 10 ** digits).toLocaleString(pt ? "pt-BR" : "en");
/** What is left out of a hundred when something is divided. */
const less = (n: number, each: number): number => 100 - 10_000 / (100 + n * each);
export const TRAITS: Trait[] = [
  { id: "might", names: t("Força", "Strength"), why: t("Golpe normal mais forte, com qualquer arma.", "A heavier plain blow, with any weapon."), gives: [{ kind: "basic", value: WORTH.might }], tells: (n, pt) => `+${num(n * WORTH.might, pt)}% ${pt ? "no golpe normal" : "to the plain blow"}` },
  { id: "speed", names: t("Agilidade", "Agility"), why: t("Golpes mais rápidos, até de varinha, e pernas mais rápidas.", "Quicker blows, with a wand too, and quicker legs."), gives: [{ kind: "speed", value: WORTH.speed }, { kind: "pace", value: WORTH.pace }], tells: (n, pt) => `+${num(n * WORTH.speed, pt)}% ${pt ? "golpes" : "blows"} · +${num(n * WORTH.pace, pt)}% ${pt ? "andar" : "walking"}` },
  { id: "aim", names: t("Precisão", "Precision"), why: t("Mais críticos, críticos mais fortes, e tiros de mais longe.", "More criticals, stronger ones, and shots from further away."), gives: [{ kind: "crit", value: WORTH.aim }], tells: (n, pt) => `+${num(n * WORTH.aim, pt)}% ${pt ? "chance de crítico" : "critical chance"} · +${num(n * WORTH.keen, pt)}% ${pt ? "dano crítico" : "critical damage"} · +${num(reachBy(n), pt)} ${pt ? "alcance" : "reach"}` },
  { id: "mind", names: t("Magia", "Magic"), why: t("Magias e tiros de varinha mais fortes.", "Stronger spells and wand shots."), gives: [{ kind: "spell", value: WORTH.mind }], tells: (n, pt) => `+${num(n * WORTH.mind, pt)}% ${pt ? "nas magias" : "to spells"}` },
  { id: "focus", names: t("Concentração", "Focus"), why: t("As magias voltam antes.", "Spells come back sooner."), gives: [], tells: (n, pt) => `−${num(less(n, WORTH.focus), pt)}% ${pt ? "de espera das magias" : "wait for spells"}` },
  { id: "mana", names: t("Mana", "Mana"), why: t("Mais mana, que também volta mais. As magias custam o mesmo.", "More mana, and more of it comes back. Spells cost the same."), gives: [], tells: (n, pt) => `+${num(n * WORTH.mana, pt)}% ${pt ? "de mana" : "mana"}` },
  { id: "life", names: t("Vitalidade", "Vitality"), why: t("Mais vida.", "More health."), gives: [], tells: (n, pt) => `+${num(n * WORTH.life, pt)}% ${pt ? "de vida" : "health"}` },
  { id: "grit", names: t("Defesa", "Defence"), why: t("Cada golpe machuca menos.", "Each blow hurts less."), gives: [], tells: (n, pt) => `−${num(less(n, WORTH.grit), pt)}% ${pt ? "de dano sofrido" : "damage taken"}` },
];
export type Traits = Partial<Record<TraitId, number>>;

/** The points are earned once, and kept: whoever falls and loses a level loses none of them. */
export const traitPoints = (player: PlayerState): number => Math.max(0, Math.max(player.level, player.progress?.peak ?? 0) - 1) * TRAIT_EACH;
const sumOf = (traits: Traits): number => Object.values(traits).reduce((sum: number, n) => sum + (n ?? 0), 0);
/** What was put where. More points than were ever earned count for nothing. */
export function traitsOf(player: PlayerState): Traits { const traits = player.progress?.traits ?? {}; return sumOf(traits) > traitPoints(player) ? {} : traits; }
export const traitsLeft = (player: PlayerState): number => traitPoints(player) - sumOf(traitsOf(player));
export const traitSum = (player: PlayerState, kind: PerkKind): number => { const has = traitsOf(player); return TRAITS.reduce((sum, { id, gives }) => sum + (has[id] ? has[id]! * (gives.find((gift) => gift.kind === kind)?.value ?? 0) : 0), 0); };
const share = (player: PlayerState, id: TraitId, each: number): number => 1 + ((traitsOf(player)[id] ?? 0) * each) / 100;
/** How much more health and mana, how much less a blow is worth, and how much sooner a spell is ready. */
export const lifeMore = (player: PlayerState): number => share(player, "life", WORTH.life);
export const manaMore = (player: PlayerState): number => share(player, "mana", WORTH.mana);
export const toughness = (player: PlayerState): number => share(player, "grit", WORTH.grit);
export const focusOf = (player: PlayerState): number => share(player, "focus", WORTH.focus);
export const critMore = (player: PlayerState): number => share(player, "aim", WORTH.keen) - 1;
/** The mana that prices are a share of: what was put in mana makes it last longer, not cost more. */
export const manaBase = (player: PlayerState): number => player.maxMana / manaMore(player);
/** Tiles further, always a little more and never out of the screen. */
const reachBy = (n: number): number => Math.sqrt(n) * 0.18;
export const traitReach = (player: PlayerState): number => reachBy(traitsOf(player).aim ?? 0);

/** Ways to play, for whoever does not want to count points: half in the first, then three and two of every ten. */
export interface Build { id: string; names: Record<Lang, string>; how: Record<Lang, string>; first: TraitId; second: TraitId; third: TraitId }
export const BUILDS: Build[] = [
  { id: "swift", names: t("Ataque rápido", "Quick strikes"), how: t("Muitos golpes seguidos, com críticos.", "Many blows in a row, with criticals."), first: "speed", second: "aim", third: "might" },
  { id: "heavy", names: t("Golpe forte", "Heavy blow"), how: t("Poucos golpes, cada um dói. Bom de longe.", "Few blows, and each one hurts. Good from afar."), first: "might", second: "aim", third: "life" },
  { id: "caster", names: t("Só magias", "All spells"), how: t("Magias fortes, uma atrás da outra.", "Strong spells, one after the other."), first: "mind", second: "focus", third: "mana" },
  { id: "steady", names: t("Resistente", "Steady"), how: t("Aguenta a luta e vence no cansaço.", "Holds out and wins by wearing them down."), first: "grit", second: "life", third: "might" },
  { id: "wand", names: t("Varinha ligeira", "Quick wand"), how: t("Tiros sem parar, e mana para todos eles.", "Shot after shot, and mana for them all."), first: "speed", second: "mind", third: "mana" },
  { id: "well", names: t("Poço de mana", "Well of mana"), how: t("Nunca fica sem mana.", "Never out of mana."), first: "mana", second: "mind", third: "life" },
];
/** Those that suit each calling best come first. */
const SUITS: Record<BranchId, string[]> = { guardian: ["steady", "heavy"], berserker: ["heavy", "swift"], elemental: ["caster", "wand"], curse: ["caster", "wand"], classic: ["caster", "steady"], naturalist: ["caster", "steady"], assassin: ["swift", "heavy"], hunter: ["heavy", "swift"] };
export const buildsFor = (branch: BranchId): Build[] => [...BUILDS].sort((a, b) => (SUITS[branch].includes(b.id) ? 1 : 0) - (SUITS[branch].includes(a.id) ? 1 : 0) || SUITS[branch].indexOf(a.id) - SUITS[branch].indexOf(b.id));
export const suits = (branch: BranchId, build: Build): boolean => SUITS[branch].includes(build.id);
export function buildTraits(build: Build, points: number): Traits {
  const second = Math.floor(points * 0.3), third = Math.floor(points * 0.2);
  return Object.fromEntries([[build.first, points - second - third], [build.second, second], [build.third, third]].filter(([, n]) => Number(n) > 0)) as Traits;
}

export function setTraits(player: PlayerState, traits: Traits, inFight: boolean, lang: Lang): { ok: boolean; player: PlayerState; message: string } {
  const pt = lang === "pt";
  const clean = sanitizeTraits(traits) ?? {};
  if (inFight) return { ok: false, player, message: pt ? "Termine a luta antes de mudar os atributos." : "Finish the fight before changing attributes." };
  if (sumOf(clean) > traitPoints(player)) return { ok: false, player, message: pt ? "Você não tem tantos pontos." : "You do not have that many points." };
  const { traits: _before, ...progress } = player.progress;
  const peak = Math.max(player.level, progress.peak ?? 0);
  const next = { ...player, progress: { ...progress, peak, ...(sumOf(clean) > 0 ? { traits: clean } : {}) } };
  // The bars keep how full they were.
  const { maxHp, maxMana } = statsForLevel(next, next.level);
  const full = { ...next, maxHp, maxMana, hp: player.hp <= 0 ? player.hp : Math.max(1, Math.round((player.hp / player.maxHp) * maxHp)), mana: Math.round((player.mana / Math.max(1, player.maxMana)) * maxMana) };
  const left = traitsLeft(full);
  return { ok: true, player: full, message: left > 0 ? (pt ? `Atributos salvos. Ainda há ${left} ${left === 1 ? "ponto" : "pontos"}.` : `Attributes saved. ${left} ${left === 1 ? "point" : "points"} left.`) : pt ? "Atributos salvos." : "Attributes saved." };
}
const MOST = 99 * TRAIT_EACH;
export function sanitizeTraits(raw: unknown): Traits | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const kept = Object.fromEntries(TRAITS.map(({ id }) => [id, Math.max(0, Math.min(MOST, Math.floor(Number((raw as Traits)[id]) || 0)))]).filter(([, n]) => Number(n) > 0)) as Traits;
  return Object.keys(kept).length > 0 ? kept : undefined;
}
/** As they are saved. When a level gave one point and not three, there was no highest level written beside them: each old point is worth three. */
export function savedTraits(raw: { traits?: unknown; peak?: unknown }): { traits?: Traits; peak?: number } {
  const traits = sanitizeTraits(raw.traits);
  const peak = Math.max(0, Math.min(100, Math.floor(Number(raw.peak) || 0)));
  if (peak > 0) return { peak, ...(traits ? { traits } : {}) };
  if (!traits) return {};
  return { peak: Math.min(100, sumOf(traits) + 1), traits: Object.fromEntries(Object.entries(traits).map(([id, n]) => [id, n * TRAIT_EACH])) as Traits };
}
