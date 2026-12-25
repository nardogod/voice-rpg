import { areaText } from "../content/areas";
import { BRANCHES, LIGHT_SPELLS, STARTER_SPELL } from "../content/data";
import { EXTRA_TRAINER_SPELLS, hasLearnedSpell, trainerCatalogFor, trainerSpellStatus } from "./spells";
import type { PlayerState, SpellDef } from "../types";

export type SpellStatus = ReturnType<typeof trainerSpellStatus>;

export interface SpellBookEntry {
  spell: SpellDef;
  requiredLevel: number;
  goldCost: number;
  status: SpellStatus;
}

const SPELL_BLURBS: Record<string, { pt: string; en: string }> = {
  exura: { pt: "Cura leve. Todo personagem já começa com ela.", en: "Light heal. Every character starts with it." },
  shield_slam: { pt: "Golpe de escudo que fere o alvo.", en: "Shield strike that batters the target." },
  guard: { pt: "Levanta a guarda: metade do dano por alguns turnos.", en: "Raises guard: half damage for a few turns." },
  heavy_strike: { pt: "Golpe pesado. Na insanidade, bate 50% mais forte.", en: "Heavy strike. In madness it hits 50% harder." },
  bleed: { pt: "Corta o alvo, que sangra por 3 turnos.", en: "Cuts the target, which bleeds for 3 turns." },
  fireball: { pt: "Explosão de fogo à distância.", en: "Ranged fire burst." },
  energy_beam: { pt: "Rajada de energia, a magia mais forte do mago.", en: "Energy bolt, the mage's strongest spell." },
  poison: { pt: "Envenena o alvo por 3 turnos.", en: "Poisons the target for 3 turns." },
  blind: { pt: "Cega o monstro: ele erra por 2 turnos. Chefes ainda atacam uma vez.", en: "Blinds the monster: it misses for 2 turns. Bosses still strike once." },
  exura_heal: { pt: "Cura média.", en: "Medium heal." },
  greater_heal: { pt: "Cura forte.", en: "Strong heal." },
  thorn_lash: { pt: "Chicote de espinhos.", en: "Thorn whip." },
  regrowth: { pt: "Cura agora e mais um pouco por 3 turnos.", en: "Heals now and a little more for 3 turns." },
  shadow_strike: { pt: "Golpe com crítico garantido.", en: "Strike with a guaranteed crit." },
  envenom: { pt: "Fere e envenena o alvo por 3 turnos.", en: "Wounds and poisons the target for 3 turns." },
  double_shot: { pt: "Duas flechas em uma ação.", en: "Two arrows in one action." },
  snare: { pt: "Prende o monstro: ele ataca só uma vez por turno, por 2 turnos.", en: "Traps the monster: it strikes only once a turn, for 2 turns." },
  exeta_res: { pt: "Provoca os monstros para o Guardião.", en: "Taunts monsters onto the Guardian." },
};

export function spellBlurb(spell: SpellDef): { pt: string; en: string } {
  const base = spell.blurb ?? SPELL_BLURBS[spell.id] ?? { pt: spell.namePt, en: spell.name };
  const area = areaText(spell.id);
  return area ? { pt: `${base.pt} ${area.pt}`, en: `${base.en} ${area.en}` } : base;
}

export function allGameSpells(): SpellDef[] {
  const spells = [
    STARTER_SPELL,
    ...Object.values(BRANCHES).flatMap((branch) => branch.spells),
    ...EXTRA_TRAINER_SPELLS.map((entry) => entry.spell),
    ...LIGHT_SPELLS.map((entry) => entry.spell),
  ];
  return spells.filter((spell, index) => spells.findIndex((other) => other.id === spell.id) === index);
}

/** Every spell this character can ever know, in the order they become available. */
export function spellBook(player: PlayerState): SpellBookEntry[] {
  const offers = trainerCatalogFor(player).map((offer) => ({
    spell: offer.spell,
    requiredLevel: offer.requiredLevel,
    goldCost: offer.goldCost,
    status: trainerSpellStatus(player, offer),
  }));
  return [
    { spell: STARTER_SPELL, requiredLevel: 1, goldCost: 0, status: "learned" as const },
    ...offers.sort((a, b) => a.requiredLevel - b.requiredLevel),
  ].map((entry) => (hasLearnedSpell(player, entry.spell.id) ? { ...entry, status: "learned" as const } : entry));
}
