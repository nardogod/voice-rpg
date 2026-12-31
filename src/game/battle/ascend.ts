import { elementFactor } from "../combat/elements";
import type { BranchId, DamageElement, Lang, MaterialId } from "../types";
import { ARTS, HEAL_SLOT, SOLD_SLOT, baseOf, type Art, type ArtEffects } from "./arts";
import { parentOf } from "./beastArts";

/**
 * The second degree of a spell. It changes colour, because it is made of two things now: the fire burns blue, for there
 * is lightning in it. A blow lands with whichever of the two the monster bears worse, so what shrugs off fire does not
 * shrug off this. It hits much harder as well. Spells that do not strike have nothing to mix, so each learns something
 * new instead. Vita is not among them: hers is a rite of its own (adventure/story.ts).
 */
export const DEGREE = { power: 1.3, more: 1.2 };

type Mix = [second: DamageElement, color: string];
/** What each calling lays over each thing its spells are made of. Chosen so that hardly any monster resists both. */
const MIXES: Record<BranchId, Partial<Record<DamageElement, Mix>>> = {
  guardian: { physical: ["holy", "#ff8ad0"], holy: ["energy", "#4ab8ff"], fire: ["energy", "#3a8aff"], energy: ["holy", "#ff9ae0"], ice: ["holy", "#ffd86a"], earth: ["fire", "#ff4a2a"] },
  berserker: { physical: ["fire", "#ffb01c"], fire: ["energy", "#3a8aff"] },
  elemental: { fire: ["energy", "#3a8aff"], energy: ["fire", "#ff3a4a"], ice: ["fire", "#c85aff"] },
  curse: { earth: ["death", "#c04aff"], death: ["fire", "#ff5a1c"] },
  classic: { holy: ["energy", "#5ac8ff"] },
  naturalist: { earth: ["ice", "#3ae0e0"], physical: ["ice", "#5ab8ff"], holy: ["ice", "#3ae0e0"], fire: ["energy", "#3a8aff"], death: ["fire", "#ff5a1c"] },
  assassin: { physical: ["death", "#a84aff"], earth: ["energy", "#ffe03a"], death: ["fire", "#ff3a5a"] },
  hunter: { physical: ["energy", "#3ac8ff"], fire: ["energy", "#3a6aff"], holy: ["energy", "#5ac8ff"], energy: ["fire", "#ff5a3a"], earth: ["energy", "#3ac8ff"] },
};
/** For what belongs to no calling. */
const OPEN: Record<DamageElement, Mix> = { physical: ["energy", "#3ac8ff"], fire: ["energy", "#3a8aff"], ice: ["fire", "#c85aff"], energy: ["holy", "#ff9ae0"], earth: ["fire", "#ff4a2a"], holy: ["energy", "#5ac8ff"], death: ["fire", "#ff5a1c"] };
const branchOf = (art: Art): BranchId | null => art.branch ?? ((Object.keys(MIXES) as BranchId[]).find((branch) => art.id.endsWith(`_${branch}`)) ?? null);
export const mixOf = (art: Art): Mix => { const branch = branchOf(art) ?? (art.id.startsWith("beast_") ? "naturalist" : null); return (branch && MIXES[branch][art.element]) || OPEN[art.element]; };

/** What a spell that does not strike learns. */
const LEARNS: Record<string, [fx: ArtEffects, pt: string, en: string]> = {
  guardian_20: [{ reflect: 3 }, "Quem bate no escudo leva parte do golpe de volta por 3 s.", "Whoever hits the shield gets part of the blow back for 3 s."],
  guardian_22: [{ heal: 0.08 }, "Cura 8% da vida ao erguer.", "Heals 8% of your health as it rises."],
  guardian_30: [{ rage: 6 }, "Dentro dele você também bate mais forte por 6 s.", "Behind it you also hit harder for 6 s."],
  guardian_60: [{ shield: 2 }, "Começa com 2 s de proteção.", "Begins with 2 s of guard."],
  guardian_61: [{ next: 1 }, "A próxima magia de ataque dobra.", "The next attack spell doubles."],
  guardian_62: [{ rage: 4 }, "Os seus golpes ficam mais fortes por 4 s.", "Your blows are stronger for 4 s."],
  guardian_70: [{ heal: 0.3 }, "Cura 30% da vida ao crescer.", "Heals 30% of your health as you grow."],
  berserker_20: [{ next: 1 }, "O sangue pega fogo: a próxima magia de ataque dobra.", "The blood catches fire: the next attack spell doubles."],
  berserker_22: [{ rage: 4 }, "Além de rápido, mais forte por 4 s.", "Not only fast: stronger for 4 s."],
  berserker_30: [{ heal: 0.2 }, "Cura 20% da vida ao recusar a morte.", "Heals 20% of your health as you refuse to die."],
  berserker_60: [{ haste: 4 }, "Ataca mais rápido por 4 s.", "Strikes faster for 4 s."],
  berserker_61: [{ rage: 4 }, "Mais forte por 4 s.", "Stronger for 4 s."],
  elemental_60: [{ haste: 4 }, "O raio dentro do fogo acelera você por 4 s.", "The lightning in the fire speeds you up for 4 s."],
  elemental_61: [{ rage: 5 }, "O fogo dentro do raio deixa você mais forte por 5 s.", "The fire in the lightning makes you stronger for 5 s."],
  elemental_62: [{ heal: 0.1 }, "Cura 10% da vida ao se formar.", "Heals 10% of your health as it forms."],
  curse_21: [{ haste: 4 }, "O pacto agora também acelera você por 4 s.", "The pact now speeds you up for 4 s as well."],
  curse_60: [{ regen: 4 }, "A vida continua voltando por 4 s.", "Health goes on coming back for 4 s."],
  curse_61: [{ rage: 4 }, "Mais forte por 4 s.", "Stronger for 4 s."],
  curse_62: [{ next: 1 }, "Ao voltar, a próxima magia de ataque dobra.", "As you return, the next attack spell doubles."],
  classic_20: [{ heal: 0.12 }, "Cura 12% da vida na hora, sua e do grupo.", "Heals 12% at once, for you and the party."],
  classic_21: [{ shield: 2 }, "Começa com 2 s de proteção forte.", "Begins with 2 s of strong guard."],
  classic_22: [{ regen: 4 }, "A vida continua voltando por 4 s.", "Health goes on coming back for 4 s."],
  classic_30: [{ regen: 6 }, "A vida continua voltando por 6 s.", "Health goes on coming back for 6 s."],
  classic_41: [{ rage: 3 }, "Começa com 3 s de força dobrada em cima da bênção.", "Begins with 3 s of extra strength on top of the blessing."],
  classic_60: [{ haste: 4 }, "Limpa os males e acelera por 4 s.", "Cleans every ill and speeds up for 4 s."],
  classic_61: [{ rage: 4 }, "Mais forte por 4 s.", "Stronger for 4 s."],
  classic_62: [{ next: 1 }, "A próxima magia de ataque dobra.", "The next attack spell doubles."],
  naturalist_20: [{ regen: 4 }, "Da casca nasce folha: a vida volta por 4 s.", "Leaves grow from the bark: health comes back for 4 s."],
  naturalist_21: [{ haste: 4 }, "Mais rápido por 4 s.", "Faster for 4 s."],
  naturalist_41: [{ haste: 5 }, "Entra no corpo correndo, e as magias dele também são de nível II.", "You enter the body running, and its own spells are of degree II as well."],
  naturalist_60: [{ heal: 0.08 }, "Cura 8% da vida na hora.", "Heals 8% of your health at once."],
  naturalist_61: [{ heal: 0.12 }, "Cura 12% da vida, e as magias do Cervo também são de nível II.", "Heals 12% of your health, and the spells of the Stag are of degree II as well."],
  naturalist_62: [{ haste: 5 }, "Você também fica mais rápido por 5 s.", "You are faster as well, for 5 s."],
  naturalist_71: [{ heal: 0.25 }, "Cura 25% da vida, e as magias da Quimera também são de nível II.", "Heals 25% of your health, and the spells of the Chimera are of degree II as well."],
  assassin_20: [{ next: 1 }, "Ao pousar, a próxima magia de ataque dobra.", "As you land, the next attack spell doubles."],
  assassin_22: [{ rage: 4 }, "Mais forte por 4 s.", "Stronger for 4 s."],
  assassin_60: [{ heal: 0.08 }, "Cura 8% da vida na hora.", "Heals 8% of your health at once."],
  assassin_61: [{ haste: 4 }, "Mais rápido por 4 s.", "Faster for 4 s."],
  assassin_62: [{ dodge: 2 }, "Desvia de boa parte dos golpes por 2 s.", "Dodges a good part of the blows for 2 s."],
  hunter_20: [{ haste: 3 }, "Pousa atirando mais rápido por 3 s.", "You land shooting faster for 3 s."],
  hunter_31: [{ next: 1 }, "O primeiro tiro dobra.", "The first shot doubles."],
  hunter_60: [{ haste: 4 }, "Mais rápido por 4 s.", "Faster for 4 s."],
  hunter_61: [{ next: 1 }, "Ao sair do mato, a próxima magia de ataque dobra.", "As you leave the brush, the next attack spell doubles."],
  hunter_62: [{ rage: 3 }, "Mais forte por 3 s.", "Stronger for 3 s."],
  sold_oasis: [{ glory: 1 }, "Quem está dentro bate mais forte.", "Whoever stands inside hits harder."],
  sold_oasis_classic: [{ slow: 1 }, "Atrasa os monstros que entram.", "Slows the monsters that step in."],
  sold_cronos: [{ rage: 5 }, "Mais forte por 5 s.", "Stronger for 5 s."],
  sold_cronos_guardian: [{ rage: 5 }, "Mais forte por 5 s.", "Stronger for 5 s."],
  sold_cronos_berserker: [{ haste: 5 }, "Mais rápido por 5 s.", "Faster for 5 s."],
  sold_cronos_assassin: [{ rage: 5 }, "Mais forte por 5 s.", "Stronger for 5 s."],
  sold_cronos_hunter: [{ rage: 5 }, "Mais forte por 5 s.", "Stronger for 5 s."],
  sold_cronos_curse: [{ haste: 5 }, "Mais rápido por 5 s.", "Faster for 5 s."],
  sold_cronos_classic: [{ haste: 5 }, "Limpa os males e acelera por 5 s.", "Cleans every ill and speeds up for 5 s."],
  sold_cronos_naturalist: [{ haste: 5 }, "Mais rápido por 5 s.", "Faster for 5 s."],
  forged_guardian_0: [{ heal: 0.15 }, "Cura 15% da vida ao jurar.", "Heals 15% of your health as you swear."],
  forged_guardian_1: [{ rage: 6 }, "Mais forte por 6 s.", "Stronger for 6 s."],
  forged_berserker_1: [{ next: 1 }, "O primeiro golpe de magia dobra.", "The first attack spell doubles."],
  forged_classic_0: [{ regen: 6 }, "Depois de voltar, a vida continua subindo por 6 s.", "After it turns back, health goes on rising for 6 s."],
  forged_classic_2: [{ haste: 8 }, "Todos levantam mais rápidos por 8 s.", "Everybody rises faster for 8 s."],
};
/** What only gets longer or larger. Guards, holds and the refusal to die keep their time: those are already as long as a fight bears. */
const GROWS = ["heal", "regen", "rage", "haste", "reflect", "dot", "drain", "mend", "bless", "feast", "tap", "bond", "might", "aegis", "flow"] as const;

/** The spells of another body follow the one that called it, and what was bought follows the word. */
export const stemOf = (id: string): string => baseOf(parentOf(id) ?? id);
/** Whether a spell has a second degree at all. */
export const ascends = (id: string): boolean => { const art = ARTS[stemOf(id)]; return art !== undefined && art.slot !== HEAL_SLOT && !art.id.startsWith("beast_") && !art.id.startsWith("wear_"); };
/** Whether it strikes by itself or through somebody it calls. */
export const strikes = (art: Art): boolean => art.power > 0;

const made = new Map<Art, Art>();
/** The same spell in its second degree. */
export function ascended(art: Art): Art {
  if (art.second || art.slot === HEAL_SLOT) return art;
  let out = made.get(art);
  if (out) return out;
  const [second, color] = mixOf(art);
  const fx: ArtEffects = { ...art.fx };
  for (const key of GROWS) if (fx[key]) fx[key] = Math.round(fx[key]! * DEGREE.more * 1000) / 1000;
  // Something new, and never less than what is there already.
  for (const [key, much] of Object.entries(LEARNS[art.id]?.[0] ?? {}) as [keyof ArtEffects, number][]) (fx as Record<string, number>)[key] = Math.max(((fx as Record<string, number>)[key] ?? 0), much);
  out = { ...art, name: `${art.name} II`, power: art.power * DEGREE.power, fx, color, second };
  made.set(art, out);
  return out;
}
/** What the second degree brings, in one line. */
export function degreeText(art: Art, lang: Lang, name: (element: DamageElement) => string): string {
  const pt = lang === "pt";
  const learnt = LEARNS[art.id];
  const [second] = mixOf(art);
  const mixed = strikes(art) ? (pt ? `Dano de ${name(art.element)} e ${name(second)}: vale o que o monstro aguenta menos. Bate 30% mais forte.` : `${name(art.element)} and ${name(second)} damage: whichever the monster bears worse. Hits 30% harder.`) : "";
  return [mixed, learnt ? learnt[pt ? 1 : 2] : ""].filter(Boolean).join(" ") || (pt ? "Os efeitos ficam 20% mais fortes." : "Its effects are 20% stronger.");
}
/** Which half of the spell this monster feels. Between equals it is now one, now the other. */
export function elementFor(art: Pick<Art, "element" | "second">, templateId: string, random: () => number): DamageElement {
  if (!art.second) return art.element;
  const apart = elementFactor(art.element, templateId) - elementFactor(art.second, templateId);
  return apart > 0 || (apart === 0 && random() < 0.5) ? art.element : art.second;
}
/** The second degree behind something that was told with a name and a colour alone, as friends hear of it. */
export const byColor = (id: string | undefined, color: string): Art | null => { const art = id ? ARTS[id] : undefined; return art && art.slot !== HEAL_SLOT && ascended(art).color === color && art.color !== color ? ascended(art) : null; };

// ---------------------------------------------------------------- what it asks

export interface Ask { seals: number; gold: number; level: number; /** Of the spell itself. */ spell: number; materials: Partial<Record<MaterialId, number>> }
/** The cold anvil of the Masters takes seals: one for a common spell, two for an ultimate, three for the great ones and for those of no trail. */
export function askOf(id: string): Ask {
  const { slot } = ARTS[stemOf(id)];
  if (slot === 7 || slot >= SOLD_SLOT) return { seals: 3, gold: 30_000, level: 25, spell: 25, materials: { dust: 30, crest: 4 } };
  if (slot === 3) return { seals: 2, gold: 15_000, level: 20, spell: 25, materials: { dust: 20, crest: 2 } };
  return { seals: 1, gold: 6000, level: 20, spell: 20, materials: { dust: 10, crest: 1 } };
}
