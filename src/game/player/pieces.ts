import { ARTS, type Art } from "../battle/arts";
import { MAKE_GIFTS, POWER_LEVELS, WEAR_SLOTS, powerId, type WearMake, type WearSlot } from "../battle/pieces";
import { SIGNATURES } from "../content/signatures";
import { levelForXp, masteryXpFor, perkText } from "./mastery";
import type { ItemDef, Lang, Perk, PerkKind, PlayerState, WearNote } from "../types";

/**
 * Helmet, legs and boots are learned one by one, as the chest and the weapon are. A piece brings a power (battle/pieces.ts)
 * and, from its fifth level on, a gift: one from what it is made of, two from the trail. What was learned belongs to the
 * place on the body, not to the thing: a better helmet starts where the last one stopped.
 */
export const GIFT_LEVEL = 5;
/** The levels at which the gift grows by half of itself. */
export const GIFT_GROWS = [20, 40] as const;
const trailOf = (player: PlayerState): number => player.progress?.arts?.[0] ?? 0;
const bare = (item: ItemDef | null | undefined): WearMake | undefined => item?.make ?? (item?.id.startsWith("leather_") ? "leather" : undefined);
/** What a piece is made of; a crown, which is of nothing, goes with the chest under it. */
export const makeOf = (player: PlayerState, slot: WearSlot, item: ItemDef | null | undefined = player.equipment?.[slot]): WearMake | null => (item ? bare(item) ?? (slot === "head" ? bare(player.equipment?.armor) : undefined) ?? null : null);

const note = (player: PlayerState, slot: WearSlot): WearNote | undefined => player.progress?.wear?.[slot];
/** Who comes from before the pieces were learned apart brings half of what the clothes had taught. */
const xpOf = (player: PlayerState, slot: WearSlot): number => note(player, slot)?.xp ?? Math.floor(Math.max(0, ...(["plate", "leather", "cloth"] as const).map((make) => player.progress?.mastery?.[make] ?? 0)) / 2);
export function pieceOf(player: PlayerState, slot: WearSlot): { level: number; xp: number; next: number } {
  const { level, into } = levelForXp(xpOf(player, slot));
  return { level, xp: into, next: masteryXpFor(level) };
}
/** From 1 to 5, a step every twelve levels: the power grows like a spell that is used. */
export const powerRank = (player: PlayerState, slot: WearSlot): number => Math.min(5, 1 + (pieceOf(player, slot).level - 1) / 12);
export const powerPick = (player: PlayerState, slot: WearSlot, make: WearMake): number => { const pick = note(player, slot)?.picks?.[make] ?? 0; return pieceOf(player, slot).level >= POWER_LEVELS[pick] ? pick : 0; };
/** The three powers of what is on, bare: state.ts makes them of the trail and of the level. */
export const powersOn = (player: PlayerState): (Art | null)[] => WEAR_SLOTS.map((slot) => { const make = player.progress ? makeOf(player, slot) : null; return make && ARTS[powerId(make, slot, powerPick(player, slot, make))]; });

/** The gifts on offer: the make of the piece, and half of each thing the ring of the trail gives. */
export function giftsFor(player: PlayerState, slot: WearSlot, make: WearMake): [Perk, Perk, Perk] {
  const [kind, value] = MAKE_GIFTS[make][slot];
  const [one, two] = SIGNATURES[player.branch][trailOf(player)].gifts;
  const half = (gift: Perk): Perk => ({ kind: gift.kind, value: Math.max(1, Math.round((gift.value / 2) * 10) / 10) });
  return [{ kind, value }, half(one), half(two)];
}
const grows = (level: number): number => 1 + GIFT_GROWS.filter((from) => level >= from).length / 2;
export const giftNow = (player: PlayerState, slot: WearSlot, gift: Perk): Perk => ({ ...gift, value: Math.round(gift.value * grows(pieceOf(player, slot).level) * 10) / 10 });
export const giftPick = (player: PlayerState, slot: WearSlot): number | null => (pieceOf(player, slot).level >= GIFT_LEVEL ? note(player, slot)?.gift ?? null : null);
export function pieceSum(player: PlayerState, kind: PerkKind): number {
  if (!player.progress?.wear) return 0;
  let sum = 0;
  for (const slot of WEAR_SLOTS) {
    const pick = note(player, slot)?.gift;
    if (pick === undefined) continue;
    const make = makeOf(player, slot);
    if (!make || giftPick(player, slot) === null) continue;
    const gift = giftsFor(player, slot, make)[pick];
    if (gift.kind === kind) sum += giftNow(player, slot, gift).value;
  }
  return sum;
}
/** Gifts open and not chosen yet, of what is worn. */
export const openPiece = (player: PlayerState, slot: WearSlot): boolean => makeOf(player, slot) !== null && pieceOf(player, slot).level >= GIFT_LEVEL && giftPick(player, slot) === null;
export const openWear = (player: PlayerState): number => WEAR_SLOTS.filter((slot) => openPiece(player, slot)).length;

export const SLOT_NAMES: Record<WearSlot, Record<Lang, string>> = { head: { pt: "Capacete", en: "Helmet" }, legs: { pt: "Calça", en: "Legs" }, boots: { pt: "Botas", en: "Boots" } };
export function chooseWear(player: PlayerState, slot: WearSlot, what: "power" | "gift", pick: number, inFight: boolean, lang: Lang): { ok: boolean; player: PlayerState; message: string } {
  const pt = lang === "pt";
  const no = (ptText: string, enText: string) => ({ ok: false, player, message: pt ? `REGRA BLOQUEADA: ${ptText}` : `RULE BLOCKED: ${enText}` });
  const make = makeOf(player, slot);
  const name = SLOT_NAMES[slot][lang];
  if (![0, 1, 2].includes(pick)) return no("Essa escolha não existe.", "There is no such choice.");
  if (inFight) return no("Termine a luta antes de mudar o poder de uma peça.", "Finish the fight before changing what a piece does.");
  if (!make) return no(`Vista ${slot === "head" ? "um capacete" : slot === "legs" ? "uma calça" : "botas"} primeiro.`, `Put on the ${name.toLowerCase()} first.`);
  const needs = what === "gift" ? GIFT_LEVEL : POWER_LEVELS[pick];
  if (pieceOf(player, slot).level < needs) return no(`${name} precisa chegar ao nível ${needs}. Lute com a peça vestida.`, `${name} must reach level ${needs}. Fight with the piece on.`);
  const old = note(player, slot);
  const next: WearNote = { ...old, xp: xpOf(player, slot), ...(what === "gift" ? { gift: pick } : { picks: { ...old?.picks, [make]: pick } }) };
  const done = { ...player, progress: { ...player.progress, wear: { ...player.progress.wear, [slot]: next } } };
  return { ok: true, player: done, message: `${name}: ${what === "gift" ? perkText(giftNow(done, slot, giftsFor(done, slot, make)[pick]), lang) : ARTS[powerId(make, slot, pick)].name}.` };
}

/** Each piece worn learns a third of what a victory is worth. */
export function trainPieces(player: PlayerState, xp: number, lang: Lang): { player: PlayerState; lines: string[] } {
  const lines: string[] = [];
  let next = player;
  for (const slot of WEAR_SLOTS) {
    const make = makeOf(next, slot);
    if (!make) continue;
    const before = pieceOf(next, slot).level;
    next = { ...next, progress: { ...next.progress, wear: { ...next.progress.wear, [slot]: { ...note(next, slot), xp: Math.min(10_000_000, xpOf(next, slot) + Math.max(1, Math.round(xp / 3))) } } } };
    const { level } = pieceOf(next, slot);
    if (level === before) continue;
    const power = POWER_LEVELS.findIndex((from) => from > before && from <= level);
    const news = [
      ...(power > 0 ? [lang === "pt" ? `novo poder, ${ARTS[powerId(make, slot, power)].name}` : `a new power, ${ARTS[powerId(make, slot, power)].name}`] : []),
      ...(before < GIFT_LEVEL && level >= GIFT_LEVEL ? [lang === "pt" ? "escolha um bônus" : "pick a gift"] : []),
      ...(GIFT_GROWS.some((from) => from > before && from <= level) ? [lang === "pt" ? "o bônus cresceu" : "the gift has grown"] : []),
    ];
    if (news.length > 0) lines.push(lang === "pt" ? `${SLOT_NAMES[slot].pt} no nível ${level}: ${news.join(" e ")}. Veja em Maestrias.` : `${SLOT_NAMES[slot].en} at level ${level}: ${news.join(" and ")}. See Masteries.`);
  }
  return { player: next, lines };
}

export function sanitizeWear(raw: unknown): Partial<Record<WearSlot, WearNote>> | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const out: Partial<Record<WearSlot, WearNote>> = {};
  const third = (value: unknown): value is number => value === 0 || value === 1 || value === 2;
  for (const slot of WEAR_SLOTS) {
    const entry = (raw as Record<string, unknown>)[slot] as { xp?: unknown; picks?: Record<string, unknown>; gift?: unknown } | undefined;
    if (!entry || typeof entry !== "object") continue;
    const picks = Object.fromEntries((["plate", "leather", "cloth"] as const).flatMap((make) => { const pick = entry.picks?.[make]; return third(pick) ? [[make, pick]] : []; }));
    out[slot] = { xp: Math.max(0, Math.min(10_000_000, Math.floor(Number(entry.xp) || 0))), ...(Object.keys(picks).length > 0 ? { picks } : {}), ...(third(entry.gift) ? { gift: entry.gift } : {}) };
  }
  return Object.keys(out).length > 0 ? out : undefined;
}
