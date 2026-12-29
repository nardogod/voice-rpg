import { spendGoldValue, goldFromStacks } from "./coins";
import { hasMaterials, spendMaterials } from "./materials";
import { callingLevel, trailName } from "./calling";
import type { BranchId, Lang, MaterialId, PerkKind, PlayerState } from "../types";
import type { ReagentId } from "./scribe";

/**
 * Wings: made by Tomás from what only strong monsters carry. They weigh nothing, are not lost on death and take no
 * slot, and they obey the mastery of the trail: on a trail one hardly knows, the great ones stay folded.
 */
export interface WingStep { tier: number; needs: number; gold: number; materials: Partial<Record<MaterialId, number>>; pair: [number, number]; heart?: ReagentId; damage: number; guard: number; pace: number }
export const WINGS: WingStep[] = [
  { tier: 1, needs: 10, gold: 1500, materials: { dust: 10, claw: 12 }, pair: [3, 2], damage: 3, guard: 2, pace: 4 },
  { tier: 2, needs: 22, gold: 12_000, materials: { dust: 25, crest: 2 }, pair: [6, 6], heart: "old_voice", damage: 6, guard: 4, pace: 6 },
  { tier: 3, needs: 40, gold: 60_000, materials: { dust: 50, crest: 6 }, pair: [10, 10], heart: "dead_star", damage: 9, guard: 6, pace: 8 },
  { tier: 4, needs: 70, gold: 250_000, materials: { dust: 90, crest: 12 }, pair: [16, 16], heart: "struck_letter", damage: 13, guard: 8, pace: 10 },
];
const NAMES: Record<BranchId, Record<Lang, string>> = {
  guardian: { pt: "Asas de Muralha", en: "Wings of the Rampart" }, berserker: { pt: "Asas de Sangue", en: "Wings of Blood" }, elemental: { pt: "Asas do Temporal", en: "Wings of the Storm" }, curse: { pt: "Asas de Mariposa", en: "Moth Wings" },
  classic: { pt: "Asas da Vigília", en: "Wings of the Vigil" }, naturalist: { pt: "Asas de Folha", en: "Leaf Wings" }, assassin: { pt: "Asas de Corvo", en: "Raven Wings" }, hunter: { pt: "Asas de Falcão", en: "Falcon Wings" },
};
/** Feathers, and the light along them. */
export const WING_COLORS: Record<BranchId, [feather: string, light: string]> = {
  guardian: ["#c8d0dc", "#ffd45a"], berserker: ["#a8322a", "#ff8a4a"], elemental: ["#5a8ae0", "#a8f0ff"], curse: ["#6a4a8a", "#c88aff"],
  classic: ["#f4ecd0", "#fff0a0"], naturalist: ["#5a9a4a", "#c8f08a"], assassin: ["#2c2a38", "#8affb0"], hunter: ["#a8743c", "#ffd88a"],
};
const DEGREE = ["", "I", "II", "III", "IV"];
export const wingName = (branch: BranchId, tier: number, lang: Lang): string => `${NAMES[branch][lang]} ${DEGREE[tier]}`.trim();
/** The best pair made so far, and the best of them that the trail in use can open. */
export const madeWings = (player: PlayerState): number => player.progress?.wings ?? 0;
export function openWings(player: PlayerState): number {
  const made = madeWings(player);
  return made === 0 ? 0 : WINGS.filter(({ tier, needs }) => tier <= made && callingLevel(player) >= needs).length;
}
export function wingPerk(player: PlayerState, kind: PerkKind): number {
  if (kind !== "spell" && kind !== "guard" && kind !== "pace") return 0;
  const step = WINGS[openWings(player) - 1];
  return !step ? 0 : kind === "spell" ? step.damage : kind === "guard" ? step.guard : step.pace;
}
export interface NextWings extends WingStep { reagents: Partial<Record<ReagentId, number>> }
/** What the next pair asks for. Each calling needs what its own spells are written with. */
export function nextWings(player: PlayerState, pairs: [ReagentId, ReagentId][]): NextWings | null {
  const step = WINGS[madeWings(player)];
  if (!step) return null;
  const [one, two] = pairs[Math.min(2, Math.max(0, step.tier - 2))];
  return { ...step, reagents: { [one]: step.pair[0], [two]: step.pair[1], ...(step.heart ? { [step.heart]: 1 } : {}) } };
}
export const canMakeWings = (player: PlayerState, next: NextWings): boolean => callingLevel(player) >= next.needs && goldFromStacks(player.inventory) >= next.gold && hasMaterials(player, next.materials) && Object.entries(next.reagents).every(([id, need]) => (player.progress.reagents?.[id] ?? 0) >= need!);
export function makeWings(player: PlayerState, next: NextWings | null, inTown: boolean, lang: Lang): { ok: boolean; player: PlayerState; message: string } {
  const pt = lang === "pt";
  const no = (ptText: string, enText: string) => ({ ok: false, player, message: pt ? ptText : enText });
  if (!next) return no("Você já tem as melhores asas.", "You already have the best wings.");
  if (!inTown) return no("Asas se fazem na cidade, com Tomás.", "Wings are made in the city, by Tomás.");
  if (callingLevel(player) < next.needs) return no(`Estas asas pedem maestria ${next.needs} em ${trailName(player, "pt")}. Você tem ${callingLevel(player)}.`, `These wings need mastery ${next.needs} in ${trailName(player, "en")}. You have ${callingLevel(player)}.`);
  if (!canMakeWings(player, next)) return no("Ainda falta material para as asas.", "Something is still missing for the wings.");
  const paid = spendGoldValue(spendMaterials(player, next.materials)!, next.gold);
  if (!paid) return no(`As asas custam ${next.gold} de ouro.`, `The wings cost ${next.gold} gold.`);
  const reagents = { ...paid.progress.reagents };
  for (const [id, need] of Object.entries(next.reagents)) { reagents[id] = (reagents[id] ?? 0) - need!; if (reagents[id]! <= 0) delete reagents[id]; }
  const name = wingName(player.branch, next.tier, lang);
  return { ok: true, player: { ...paid, progress: { ...paid.progress, reagents, wings: next.tier } }, message: pt ? `${name}: prontas, e já abertas nas suas costas.` : `${name}: ready, and already open on your back.` };
}
