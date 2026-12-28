import type { BranchId, Lang, Perk, PerkKind, PlayerState } from "../types";

/**
 * Points of the character itself: one for each level after the first, put where the player likes. They
 * say how somebody plays, not what they are: the same hunter can be quick, heavy-handed or all spells.
 */
export type TraitId = "might" | "speed" | "aim" | "mind" | "grit";
export interface Trait { id: TraitId; names: Record<Lang, string>; why: Record<Lang, string>; gives: Perk[] }
const t = (pt: string, en: string): Record<Lang, string> => ({ pt, en });
/** The most points one of them takes: nobody can put everything in one place. */
export const TRAIT_MOST = 15;
/** Past level 30 one more for every five levels, up to 25. */
export const traitMost = (level: number): number => Math.min(25, TRAIT_MOST + Math.max(0, Math.floor((level - 30) / 5)));
export const TRAITS: Trait[] = [
  { id: "might", names: t("Força", "Strength"), why: t("Golpes mais pesados.", "Heavier blows."), gives: [{ kind: "basic", value: 2.5 }] },
  { id: "speed", names: t("Destreza", "Dexterity"), why: t("Ataca mais vezes e anda mais rápido.", "Strikes more often and walks faster."), gives: [{ kind: "speed", value: 1.5 }, { kind: "pace", value: 0.4 }] },
  { id: "aim", names: t("Mira", "Aim"), why: t("Acertos críticos, e tiros de mais longe.", "Critical hits, and shots from further away."), gives: [{ kind: "crit", value: 1 }, { kind: "reach", value: 0.1 }] },
  { id: "mind", names: t("Mente", "Mind"), why: t("Magias mais fortes e que voltam antes.", "Stronger spells that come back sooner."), gives: [{ kind: "spell", value: 0.6 }, { kind: "quick", value: 0.4 }] },
  { id: "grit", names: t("Vigor", "Grit"), why: t("Apanha menos e se recupera na luta.", "Takes less and recovers in a fight."), gives: [{ kind: "guard", value: 0.5 }, { kind: "regen", value: 0.1 }] },
];
export type Traits = Partial<Record<TraitId, number>>;

export const traitPoints = (player: PlayerState): number => Math.max(0, player.level - 1);
const sumOf = (traits: Traits): number => Object.values(traits).reduce((sum: number, n) => sum + (n ?? 0), 0);
/** What was put where. More points than the level gives count for nothing. */
export function traitsOf(player: PlayerState): Traits { const traits = player.progress?.traits ?? {}; return sumOf(traits) > traitPoints(player) ? {} : traits; }
export const traitsLeft = (player: PlayerState): number => traitPoints(player) - sumOf(traitsOf(player));
export const traitSum = (player: PlayerState, kind: PerkKind): number => { const has = traitsOf(player); return TRAITS.reduce((sum, { id, gives }) => sum + (has[id] ? has[id]! * (gives.find((gift) => gift.kind === kind)?.value ?? 0) : 0), 0); };

/** Ways to play, for whoever does not want to count points: the first gets three of every five. */
export interface Build { id: string; names: Record<Lang, string>; how: Record<Lang, string>; first: TraitId; second: TraitId }
export const BUILDS: Build[] = [
  { id: "swift", names: t("Ataque rápido", "Quick strikes"), how: t("Muitos golpes seguidos, com críticos.", "Many blows in a row, with criticals."), first: "speed", second: "aim" },
  { id: "heavy", names: t("Golpe forte", "Heavy blow"), how: t("Poucos golpes, cada um dói. Bom de longe.", "Few blows, and each one hurts. Good from afar."), first: "might", second: "aim" },
  { id: "caster", names: t("Só magias", "All spells"), how: t("Magias fortes, uma atrás da outra.", "Strong spells, one after the other."), first: "mind", second: "speed" },
  { id: "steady", names: t("Resistente", "Steady"), how: t("Aguenta a luta e vence no cansaço.", "Holds out and wins by wearing them down."), first: "grit", second: "might" },
];
/** Those that suit each calling best come first. */
const SUITS: Record<BranchId, string[]> = { guardian: ["steady", "heavy"], berserker: ["heavy", "swift"], elemental: ["caster", "swift"], curse: ["caster", "steady"], classic: ["caster", "steady"], naturalist: ["caster", "steady"], assassin: ["swift", "heavy"], hunter: ["heavy", "swift"] };
export const buildsFor = (branch: BranchId): Build[] => [...BUILDS].sort((a, b) => (SUITS[branch].includes(b.id) ? 1 : 0) - (SUITS[branch].includes(a.id) ? 1 : 0) || SUITS[branch].indexOf(a.id) - SUITS[branch].indexOf(b.id));
export const suits = (branch: BranchId, build: Build): boolean => SUITS[branch].includes(build.id);
export function buildTraits(build: Build, points: number): Traits {
  const most = traitMost(points + 1);
  const first = Math.min(most, Math.ceil(points * 0.6));
  const second = Math.min(most, points - first);
  // What is left over goes to the others, the ones that help anybody first.
  let left = points - first - second;
  const rest = (["mind", "grit", "aim", "speed", "might"] as TraitId[]).filter((id) => id !== build.first && id !== build.second).map((id): [TraitId, number] => { const n = points <= 29 ? 0 : Math.min(most, left); left -= n; return [id, n]; });
  return Object.fromEntries([[build.first, first], [build.second, second], ...rest].filter(([, n]) => Number(n) > 0)) as Traits;
}

export function setTraits(player: PlayerState, traits: Traits, inFight: boolean, lang: Lang): { ok: boolean; player: PlayerState; message: string } {
  const pt = lang === "pt";
  const clean = sanitizeTraits(traits) ?? {};
  if (inFight) return { ok: false, player, message: pt ? "Termine a luta antes de mudar os atributos." : "Finish the fight before changing attributes." };
  const most = traitMost(player.level);
  if (Object.values(clean).some((n) => (n ?? 0) > most)) return { ok: false, player, message: pt ? `No nível ${player.level}, cada atributo vai até ${most}.` : `At level ${player.level} each attribute goes up to ${most}.` };
  if (sumOf(clean) > traitPoints(player)) return { ok: false, player, message: pt ? "Você não tem tantos pontos." : "You do not have that many points." };
  const { traits: _before, ...progress } = player.progress;
  const next = { ...player, progress: sumOf(clean) > 0 ? { ...progress, traits: clean } : progress };
  const left = traitsLeft(next);
  return { ok: true, player: next, message: left > 0 ? (pt ? `Atributos salvos. Ainda há ${left} ${left === 1 ? "ponto" : "pontos"}.` : `Attributes saved. ${left} ${left === 1 ? "point" : "points"} left.`) : pt ? "Atributos salvos." : "Attributes saved." };
}
export function sanitizeTraits(raw: unknown): Traits | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const kept = Object.fromEntries(TRAITS.map(({ id }) => [id, Math.max(0, Math.min(25, Math.floor(Number((raw as Traits)[id]) || 0)))]).filter(([, n]) => Number(n) > 0)) as Traits;
  return Object.keys(kept).length > 0 ? kept : undefined;
}
