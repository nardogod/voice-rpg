import { STYLES } from "../battle/arts";
import { SIGNATURES } from "../content/signatures";
import { TALENTS, type Pair } from "./talents";
import { BOOTS_GIFTS, HEAD_GIFTS, LEGS_GIFTS } from "./pieceGifts";
import { BOTH, FULL_EDGE, LEGEND, MAX_MASTERY, MILESTONES, levelForXp, masteryXpFor, perkText, trailIndex } from "./mastery";
import type { ItemDef, Lang, Perk, PerkKind, PlayerState, WearNote } from "../types";

/**
 * Helmet, legs and boots are learned one by one, on the same road as the clothes (mastery.ts): four milestones, one of
 * two gifts at each, both together later on. What they give goes by the piece and by the calling (pieceGifts.ts), and what
 * each level adds by itself goes by what the piece is made of.
 * What was learned belongs to the place on the body, not to the thing: a better helmet starts where the last one stopped.
 */
export type WearSlot = "head" | "legs" | "boots";
export const WEAR_SLOTS: WearSlot[] = ["head", "legs", "boots"];
export type WearMake = "plate" | "leather" | "cloth";
export const SLOT_NAMES: Record<WearSlot, Record<Lang, string>> = { head: { pt: "Capacete", en: "Helmet" }, legs: { pt: "Calça", en: "Legs" }, boots: { pt: "Botas", en: "Boots" } };
/** What each piece is for, in a word. */
export const SLOT_AIMS: Record<WearSlot, Record<Lang, string>> = { head: { pt: "sobreviver", en: "survival" }, legs: { pt: "força da classe", en: "strength of the calling" }, boots: { pt: "ritmo e movimento", en: "pace and movement" } };
/** What each level of a piece gives by itself, by what it is made of: plate holds, leather finds the weak spot, cloth strengthens the spells. In percent. */
export const PIECE_EDGE: Record<WearMake, Perk> = { plate: { kind: "guard", value: 0.05 }, leather: { kind: "crit", value: 0.04 }, cloth: { kind: "spell", value: 0.06 } };
/** These come in whole points: half a point of mana is nothing. */
const WHOLE: PerkKind[] = ["mana", "thorns"];
/** The legs are for striking: what keeps alive is taught by the helmet. */
const ALIVE: PerkKind[] = ["leech", "regen", "guard", "block", "heal", "ward"];

const bare = (item: ItemDef | null | undefined): WearMake | undefined => item?.make ?? (item?.id.startsWith("leather_") ? "leather" : undefined);
/** What a piece is made of; a crown, which is of nothing, goes with the chest under it. */
export const makeOf = (player: PlayerState, slot: WearSlot, item: ItemDef | null | undefined = player.equipment?.[slot]): WearMake | null => (item ? bare(item) ?? (slot === "head" ? bare(player.equipment?.armor) : undefined) ?? null : null);

const note = (player: PlayerState, slot: WearSlot): WearNote | undefined => player.progress?.wear?.[slot];
/** Who comes from before the pieces were learned apart brings half of what the clothes had taught. */
const xpOf = (player: PlayerState, slot: WearSlot): number => note(player, slot)?.xp ?? Math.floor(Math.max(0, ...(["plate", "leather", "cloth"] as const).map((make) => player.progress?.mastery?.[make] ?? 0)) / 2);
export function pieceOf(player: PlayerState, slot: WearSlot): { level: number; xp: number; next: number } {
  const { level, into } = levelForXp(xpOf(player, slot));
  return level === MAX_MASTERY ? { level, xp: 0, next: 0 } : { level, xp: into, next: masteryXpFor(level) };
}
const steps = (level: number): number => Math.min(level, FULL_EDGE) - 1 + Math.max(0, level - FULL_EDGE) / 2;
export const pieceEdge = (make: WearMake, level: number): Perk => ({ kind: PIECE_EDGE[make].kind, value: PIECE_EDGE[make].value * steps(level) });

/** The two gifts of a milestone. */
export function pairOf(player: PlayerState, slot: WearSlot, tier: number): Pair {
  if (slot === "head") return HEAD_GIFTS[player.branch][tier];
  if (slot === "boots") return BOOTS_GIFTS[player.branch][tier];
  const calling = LEGS_GIFTS[player.branch][tier];
  const trail = trailIndex(player);
  const { weapon } = TALENTS[player.branch][trail];
  const rings = SIGNATURES[player.branch][trail].gifts;
  const good = ({ kind }: Perk) => kind !== calling.kind && !ALIVE.includes(kind);
  // Half of what the great masteries give. The gifts of the rings are smaller to begin with: at the last milestone they come whole.
  const own = [...(tier === 3 ? [...rings, ...weapon[2]] : [...weapon[tier], ...weapon[2], ...weapon[1]])].find(good)!;
  const half = own.value / (rings.includes(own) ? 1 : 2);
  const [pt, en] = [STYLES[player.branch].pt[trail], STYLES[player.branch].en[trail]];
  return [calling, { ...own, name: own.name ?? { pt: `Domínio: ${pt}`, en: `Mastery: ${en}` }, value: WHOLE.includes(own.kind) ? Math.max(1, Math.round(half)) : Math.round(half * 10) / 10 }];
}
/** Every trail remembers its own choices. */
const keyOf = (player: PlayerState, tier: number): string => `${trailIndex(player)}-${tier}`;
/** The gift taken at a milestone, or null while it is out of reach or still to be chosen. */
export function piecePick(player: PlayerState, slot: WearSlot, tier: number): 0 | 1 | null {
  const pick = note(player, slot)?.picks?.[keyOf(player, tier)];
  return pick !== undefined && pieceOf(player, slot).level >= MILESTONES[tier] ? (pick === 1 ? 1 : 0) : null;
}
export function pieceSum(player: PlayerState, kind: PerkKind): number {
  if (!player.progress) return 0;
  let sum = 0;
  for (const slot of WEAR_SLOTS) {
    // A character of before the pieces has nothing of them until the first victory with them on.
    if (!note(player, slot)) continue;
    const make = makeOf(player, slot);
    if (!make) continue;
    const { level } = pieceOf(player, slot);
    if (kind === PIECE_EDGE[make].kind) sum += pieceEdge(make, level).value;
    for (let tier = 0; tier < MILESTONES.length && level >= MILESTONES[tier]; tier += 1) {
      const pair = pairOf(player, slot, tier);
      const pick = piecePick(player, slot, tier);
      if (tier < BOTH.length && level >= BOTH[tier]) { for (const entry of pair) if (entry.kind === kind) sum += entry.value; }
      else if (pick !== null && pair[pick].kind === kind) sum += pair[pick].value * (tier === BOTH.length && level >= MAX_MASTERY ? LEGEND : 1);
    }
  }
  return sum;
}
/** Milestones of a piece that is worn, open and not chosen yet. */
const openOf = (player: PlayerState, slot: WearSlot): number => {
  if (!makeOf(player, slot)) return 0;
  const { level } = pieceOf(player, slot);
  return MILESTONES.filter((needs, tier) => level >= needs && level < (BOTH[tier] ?? Infinity) && piecePick(player, slot, tier) === null).length;
};
export const openPiece = (player: PlayerState, slot: WearSlot): boolean => openOf(player, slot) > 0;
export const openWear = (player: PlayerState): number => WEAR_SLOTS.reduce((sum, slot) => sum + openOf(player, slot), 0);

export function chooseWear(player: PlayerState, slot: WearSlot, tier: number, pick: number, inFight: boolean, lang: Lang): { ok: boolean; player: PlayerState; message: string } {
  const pt = lang === "pt";
  const no = (ptText: string, enText: string) => ({ ok: false, player, message: pt ? `REGRA BLOQUEADA: ${ptText}` : `RULE BLOCKED: ${enText}` });
  if (MILESTONES[tier] === undefined || (pick !== 0 && pick !== 1)) return no("Essa escolha não existe.", "There is no such choice.");
  const name = SLOT_NAMES[slot][lang];
  const make = makeOf(player, slot);
  if (inFight) return no("Termine a luta antes de mudar a maestria.", "Finish the fight before changing a mastery.");
  if (!make) return no(`Vista ${slot === "head" ? "um capacete" : slot === "legs" ? "uma calça" : "botas"} primeiro.`, `Put on the ${name.toLowerCase()} first.`);
  const { level } = pieceOf(player, slot);
  if (level >= (BOTH[tier] ?? Infinity)) return no("Os dois bônus já valem juntos.", "Both gifts already work together.");
  if (level < MILESTONES[tier]) return no(`${name}: chegue ao nível ${MILESTONES[tier]}.`, `${name}: reach level ${MILESTONES[tier]}.`);
  const next: WearNote = { xp: xpOf(player, slot), picks: { ...note(player, slot)?.picks, [keyOf(player, tier)]: pick } };
  return { ok: true, player: { ...player, progress: { ...player.progress, wear: { ...player.progress.wear, [slot]: next } } }, message: `${name}: ${pairOf(player, slot, tier)[pick].name?.[lang] ?? ""}. ${perkText(pairOf(player, slot, tier)[pick], lang)}.` };
}

/** Each piece worn learns a third of what a victory is worth. */
export function trainPieces(player: PlayerState, xp: number, lang: Lang): { player: PlayerState; lines: string[] } {
  const lines: string[] = [];
  let next = player;
  for (const slot of WEAR_SLOTS) {
    if (!makeOf(next, slot)) continue;
    const before = pieceOf(next, slot).level;
    next = { ...next, progress: { ...next.progress, wear: { ...next.progress.wear, [slot]: { ...note(next, slot), xp: Math.min(10_000_000, xpOf(next, slot) + Math.max(1, Math.round(xp / 3))) } } } };
    const { level } = pieceOf(next, slot);
    // Only what asks for a choice or changes something is told: three pieces growing at once would drown the rest.
    const opened = MILESTONES.some((needs) => needs > before && needs <= level);
    const both = BOTH.some((needs) => needs > before && needs <= level);
    if (opened || both) lines.push(lang === "pt" ? `${SLOT_NAMES[slot].pt} no nível ${level}! ${opened ? "Escolha um bônus no quadro de maestrias." : "Mais um par de bônus vale inteiro."}` : `${SLOT_NAMES[slot].en} at level ${level}! ${opened ? "Pick a gift on the mastery board." : "One more pair of gifts works in full."}`);
  }
  return { player: next, lines };
}

export function sanitizeWear(raw: unknown): Partial<Record<WearSlot, WearNote>> | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const out: Partial<Record<WearSlot, WearNote>> = {};
  for (const slot of WEAR_SLOTS) {
    const entry = (raw as Record<string, unknown>)[slot] as { xp?: unknown; picks?: unknown } | undefined;
    if (!entry || typeof entry !== "object") continue;
    // Saves of the first days of the pieces, when they gave other things, keep what they learned, and choose again.
    const picks = Object.fromEntries(Object.entries(entry.picks && typeof entry.picks === "object" ? entry.picks : {}).filter(([key, pick]) => /^[0-2]-[0-3]$/.test(key) && (pick === 0 || pick === 1))) as Record<string, number>;
    out[slot] = { xp: Math.max(0, Math.min(10_000_000, Math.floor(Number(entry.xp) || 0))), ...(Object.keys(picks).length > 0 ? { picks } : {}) };
  }
  return Object.keys(out).length > 0 ? out : undefined;
}
