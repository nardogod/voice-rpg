import type { BranchId, DamageElement, Lang, PerkKind } from "../types";
import type { Art, ArtEffects, Shape } from "./arts";

/**
 * What a helmet, a pair of legs and a pair of boots can do. Each piece brings one power to a key of its own: which three
 * it offers is said by what it is made of, and what else the power does is said by the trail its bearer follows. The
 * chest keeps the gifts of its mastery (player/mastery.ts).
 */
export type WearSlot = "head" | "legs" | "boots";
export const WEAR_SLOTS: WearSlot[] = ["head", "legs", "boots"];
export const WEAR_KEYS = ["Z", "X", "N"] as const;
export type WearMake = "plate" | "leather" | "cloth";
/** The places of the powers among the spells: twelve, thirteen and fourteen. */
export const WEAR_SLOT = 12;
/** The level of the piece at which each of the three powers opens. */
export const POWER_LEVELS = [1, 8, 16] as const;
type Text = Record<Lang, string>;
type Row = [name: string, shape: Shape, reach: number, power: number, wait: number, fx: ArtEffects, color: string, element: DamageElement, pt: string, en: string, /** Whose picture it borrows. */ icon: string];
const TABLE: Record<WearMake, Record<WearSlot, [Row, Row, Row]>> = {
  plate: {
    head: [
      ["Cabeçada", "one", 1.7, 0.9, 25, { stun: 1.2 }, "#ffd0a0", "physical", "Bate com o elmo e atordoa o alvo.", "Strikes with the helmet and stuns the target.", "berserker_41"],
      ["Viseira", "self", 0, 0, 40, { shield: 3 }, "#a8ccff", "physical", "Fecha a viseira: metade do dano por um instante.", "Shuts the visor: half the damage for a moment.", "guardian_20"],
      ["Carranca", "around", 3.6, 0.35, 32, { weak: 1, fear: 0.8 }, "#ff9a5a", "physical", "Um rosto de ferro: todos em volta recuam e batem mais fraco.", "A face of iron: all around step back and hit softer.", "berserker_11"],
    ],
    legs: [
      ["Alicerce", "self", 0, 0, 45, { regen: 6 }, "#cfe0ff", "physical", "Pés firmes: a vida volta por 6 segundos.", "Firm feet: health comes back for 6 seconds.", "guardian_60"],
      ["Farpado", "self", 0, 0, 35, { reflect: 5 }, "#c39bff", "physical", "Placas com farpas: quem bate se fere.", "Barbed plates: whoever strikes is hurt.", "guardian_22"],
      ["Desabar", "around", 2.8, 0.8, 28, { slow: 1 }, "#c98a4a", "earth", "Cai com todo o peso: fere e atrasa quem está em volta.", "Comes down with all the weight: hurts and slows those around.", "guardian_10"],
    ],
    boots: [
      ["Arranque", "rush", 5.5, 0.5, 25, { stun: 0.5 }, "#ffe85c", "physical", "Corre até o alvo e bate de ombro.", "Runs to the target, shoulder first.", "guardian_21"],
      ["Passada", "self", 0, 0, 32, { haste: 4 }, "#ffd48a", "physical", "Marcha forçada: acelera e se livra do que prende.", "Forced march: speeds up and shakes off what holds.", "guardian_62"],
      ["Baque", "around", 2.4, 0.6, 32, { stun: 0.8 }, "#d9b0a0", "earth", "Pisa forte: todos em volta caem.", "A hard stamp: all around go down.", "berserker_52"],
    ],
  },
  leather: {
    head: [
      ["Mira", "self", 0, 0, 38, { next: 1 }, "#ffe8c0", "physical", "Concentra: a próxima magia de ataque dobra.", "Focus: the next attack spell doubles.", "hunter_60"],
      ["Poeira", "cone", 3.6, 0.35, 30, { blind: 2 }, "#d8b87a", "earth", "Joga areia nos olhos: eles erram.", "Throws sand in the eyes: they miss.", "assassin_41"],
      ["Faro", "self", 0, 0, 42, { rage: 4 }, "#ff8a5a", "physical", "Sente o sangue: bate 50% mais forte por um instante.", "Smells blood: hits 50% harder for a moment.", "berserker_20"],
    ],
    legs: [
      ["Respiro", "self", 0, 0, 45, { heal: 0.14 }, "#7be08a", "physical", "Respira fundo e recupera vida na hora.", "A deep breath gives back health at once.", "berserker_60"],
      ["Rasteira", "cone", 2.6, 0.5, 28, { root: 1.2 }, "#c8b89a", "physical", "Derruba quem está na frente e prende no chão.", "Trips those ahead and pins them down.", "hunter_41"],
      ["Gingado", "self", 0, 0, 40, { dodge: 3 }, "#ff8ad8", "physical", "Esquiva de um em cada três golpes por um instante.", "Dodges one blow in three for a moment.", "assassin_22"],
    ],
    boots: [
      ["Disparada", "self", 0, 0, 32, { haste: 5 }, "#ffd84a", "physical", "Corre muito mais rápido e se livra do que prende.", "Runs much faster and shakes off what holds.", "berserker_22"],
      ["Cambalhota", "back", 4.5, 0, 22, {}, "#9fe8ff", "physical", "Rola para longe do perigo.", "Rolls away from danger.", "hunter_20"],
      ["Tocaia", "rush", 6, 0.5, 26, { behind: 1, slow: 1 }, "#a45cf0", "physical", "Chega pelas costas e atrasa o alvo.", "Comes from behind and slows the target.", "assassin_21"],
    ],
  },
  cloth: {
    head: [
      ["Lucidez", "self", 0, 0, 45, { tap: 0.2 }, "#7ab8ff", "energy", "A mente clareia: devolve 20% da mana.", "The mind clears: gives back 20% of the mana.", "elemental_61"],
      ["Agouro", "one", 7, 0.4, 25, { mark: 1, weak: 1 }, "#c58aff", "death", "Um olhar que marca: o alvo sofre mais e bate menos.", "A look that marks: the target takes more and hits softer.", "curse_02"],
      ["Quietude", "self", 0, 0, 42, { regen: 6 }, "#ffe0b0", "holy", "Fecha os olhos: a vida volta por 6 segundos.", "Eyes shut: health comes back for 6 seconds.", "classic_60"],
    ],
    legs: [
      ["Casulo", "self", 0, 0, 45, { shield: 3 }, "#dff6ff", "ice", "O tecido endurece: metade do dano por um instante.", "The cloth hardens: half the damage for a moment.", "elemental_62"],
      ["Nascente", "self", 0, 0, 45, { heal: 0.08, tap: 0.1 }, "#8fe3c8", "holy", "Recupera um pouco de vida e de mana.", "Gives back a little health and mana.", "naturalist_60"],
      ["Repulsa", "around", 3.2, 0.45, 28, { push: 1 }, "#ffe8b0", "energy", "Empurra todos para longe.", "Pushes everybody away.", "classic_51"],
    ],
    boots: [
      ["Lampejo", "back", 6, 0, 26, {}, "#c39bff", "energy", "Some e aparece longe do perigo.", "Vanishes and appears far from danger.", "elemental_21"],
      ["Levitar", "self", 0, 0, 36, { haste: 4, dodge: 2 }, "#c8d8ff", "energy", "Os pés deixam o chão: acelera e esquiva.", "The feet leave the ground: speeds up and dodges.", "curse_62"],
      ["Rastro", "zone", 1.9, 0.16, 30, { hold: 4, follow: 1, slow: 1 }, "#ff9a3c", "energy", "O chão queima atrás de você e atrasa quem pisa.", "The ground burns behind you and slows whoever steps on it.", "elemental_20"],
    ],
  },
};
export const powerId = (make: WearMake, slot: WearSlot, pick: number): string => `wear_${make}_${slot}_${pick}`;
const ROWS = (Object.keys(TABLE) as WearMake[]).flatMap((make) => WEAR_SLOTS.flatMap((slot) => TABLE[make][slot].map((row, pick) => ({ make, slot, pick, row }))));
export const WEAR_ARTS: Art[] = ROWS.map(({ make, slot, pick, row: [name, shape, reach, power, wait, fx, color, element, pt, en] }) => ({ id: powerId(make, slot, pick), branch: null, slot: WEAR_SLOT + WEAR_SLOTS.indexOf(slot), pick, name, shape, reach, power, wait, fx, color, element, text: { pt, en } }));
export const WEAR_ICONS: Record<string, string> = Object.fromEntries(ROWS.map(({ make, slot, pick, row }) => [powerId(make, slot, pick), row[10]]));
export const isWear = (id: string): boolean => id.startsWith("wear_");

/** What each trail adds to the power of a piece: one thing to those that strike, another to those that fall on oneself. */
interface Combo { strike: ArtEffects; own: ArtEffects; text: { strike: Text; own: Text } }
const c = (strike: ArtEffects, strikePt: string, strikeEn: string, own: ArtEffects, ownPt: string, ownEn: string): Combo => ({ strike, own, text: { strike: { pt: strikePt, en: strikeEn }, own: { pt: ownPt, en: ownEn } } });
export const COMBOS: Record<BranchId, [Combo, Combo, Combo]> = {
  guardian: [
    c({ weak: 1 }, "quem é atingido bate mais fraco", "whoever is hit strikes softer", { reflect: 3 }, "quem bater em você se fere", "whoever strikes you is hurt"),
    c({ mark: 1 }, "marca: o alvo sofre mais", "marks: the target takes more", { rage: 2.5 }, "você bate 50% mais forte por um instante", "you hit 50% harder for a moment"),
    c({ slow: 1 }, "deixa lento", "slows", { regen: 3 }, "a vida volta aos poucos", "health comes back"),
  ],
  berserker: [
    c({ dot: 1 }, "deixa sangrando", "leaves a bleeding wound", { rage: 3 }, "você bate 50% mais forte por um instante", "you hit 50% harder for a moment"),
    c({ mark: 1 }, "marca: o alvo sofre mais", "marks: the target takes more", { next: 1 }, "a próxima magia de ataque dobra", "the next attack spell doubles"),
    c({ slow: 1 }, "deixa lento", "slows", { haste: 3 }, "você acelera", "you speed up"),
  ],
  elemental: [
    c({ dot: 1 }, "deixa queimando", "leaves it burning", { reflect: 3 }, "quem encosta em você se queima", "whoever touches you is burned"),
    c({ stun: 0.5 }, "dá um choque que trava", "a shock that locks", { haste: 3 }, "você acelera", "you speed up"),
    c({ slow: 1 }, "deixa lento", "slows", { shield: 1.5 }, "uma camada de gelo corta metade do dano", "a coat of ice halves the damage"),
  ],
  curse: [
    c({ brand: 1 }, "põe 1 carga de praga", "lays 1 charge of plague", { heal: 0.05 }, "devolve um pouco de vida", "gives back a little health"),
    c({ drain: 1 }, "rouba vida", "steals health", { tap: 0.08 }, "devolve um pouco de mana", "gives back a little mana"),
    c({ weak: 1 }, "quem é atingido bate mais fraco", "whoever is hit strikes softer", { bond: 0.25 }, "seus fantasmas recuperam vida", "your ghosts get health back"),
  ],
  classic: [
    c({ mend: 0.06 }, "cura o amigo mais ferido", "heals the most wounded friend", { heal: 0.06 }, "cura um pouco mais", "heals a little more"),
    c({ weak: 1 }, "quem é atingido bate mais fraco", "whoever is hit strikes softer", { aegis: 12 }, "20% menos dano por mais tempo", "20% less damage for longer"),
    c({ mark: 1 }, "marca: o alvo sofre mais", "marks: the target takes more", { rage: 2.5 }, "você bate 50% mais forte por um instante", "you hit 50% harder for a moment"),
  ],
  naturalist: [
    c({ dot: 1 }, "deixa espinhos que ferem", "leaves thorns that wound", { reflect: 3 }, "quem bater em você se fura", "whoever strikes you is pricked"),
    c({ weak: 1 }, "quem é atingido bate mais fraco", "whoever is hit strikes softer", { rouse: 1 }, "ganha 1 marca de instinto", "gains 1 mark of instinct"),
    c({ mark: 1 }, "marca: o alvo sofre mais", "marks: the target takes more", { bond: 0.25 }, "suas feras recuperam vida", "your beasts get health back"),
  ],
  assassin: [
    c({ dot: 1 }, "envenena", "poisons", { haste: 3 }, "você acelera", "you speed up"),
    c({ blind: 1 }, "cega por um instante", "blinds for a moment", { next: 1 }, "a próxima magia de ataque dobra", "the next attack spell doubles"),
    c({ weak: 1 }, "quem é atingido bate mais fraco", "whoever is hit strikes softer", { dodge: 1.5 }, "você esquiva por um instante", "you dodge for a moment"),
  ],
  hunter: [
    c({ mark: 1 }, "marca: o alvo sofre mais", "marks: the target takes more", { rage: 2.5 }, "você bate 50% mais forte por um instante", "you hit 50% harder for a moment"),
    c({ root: 0.8 }, "prende os pés", "holds the feet", { shield: 1.5 }, "metade do dano por um instante", "half the damage for a moment"),
    c({ dot: 0.8 }, "deixa sangrando", "leaves a bleeding wound", { haste: 3 }, "você acelera", "you speed up"),
  ],
};
const strikes = (art: Art): boolean => art.power > 0;
/** Where the power already does the same, it does it half as well again. */
const together = (fx: ArtEffects, more: ArtEffects): ArtEffects => {
  const out: Record<string, number | string> = { ...(fx as Record<string, number | string>) };
  for (const [key, much] of Object.entries(more) as [string, number][]) out[key] = typeof out[key] === "number" ? Math.round((out[key] as number) * 1.5 * 100) / 100 : much;
  return out as ArtEffects;
};
export const comboText = (art: Art, branch: BranchId, trail: number, lang: Lang): string => COMBOS[branch][trail].text[strikes(art) ? "strike" : "own"][lang];
const made = new Map<string, Art>();
/** The power as this trail uses it. */
export function comboOf(art: Art, branch: BranchId, trail: number): Art {
  const key = `${art.id}:${branch}:${trail}`;
  let out = made.get(key);
  if (!out) {
    const combo = COMBOS[branch][trail];
    out = { ...art, fx: together(art.fx, strikes(art) ? combo.strike : combo.own), text: { pt: `${art.text.pt} Com a sua trilha: ${comboText(art, branch, trail, "pt")}.`, en: `${art.text.en} With your trail: ${comboText(art, branch, trail, "en")}.` } };
    made.set(key, out);
  }
  return out;
}
/** The gift a piece gives by what it is made of. The other two on offer come from the trail (content/signatures.ts). */
export const MAKE_GIFTS: Record<WearMake, Record<WearSlot, [PerkKind, number]>> = {
  plate: { head: ["hold", 8], legs: ["guard", 2], boots: ["thorns", 2] },
  leather: { head: ["crit", 3], legs: ["regen", 1], boots: ["pace", 4] },
  cloth: { head: ["mana", 1], legs: ["bless", 10], boots: ["quick", 2] },
};
