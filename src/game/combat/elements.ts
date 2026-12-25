import { MONSTERS } from "../content/data";
import type { DamageElement, Lang, SpellDef } from "../types";

export const WEAK_FACTOR = 1.25;
export const RESIST_FACTOR = 0.8;

const SPELL_ELEMENTS: Partial<Record<DamageElement, string[]>> = {
  fire: ["fireball", "fire_breath", "ember_lance", "eruption", "flame_wave", "meteor", "furnace", "sunfall", "explosive_arrow", "comet_arrow"],
  ice: ["ice_spike", "ice_orb", "ice_ray", "avalanche", "white_silence", "frostbite", "glacial_grip", "winter_crown"],
  energy: ["energy_beam", "volt_orb", "volt_lance", "tempest", "arcane_burst", "chain_lightning", "falling_star", "static_spark", "storm_eye", "unravel"],
  earth: ["poison", "plague", "thorn_lash", "vine_grip", "wild_storm", "ancient_roots", "poison_arrow", "envenom", "black_bloom", "hungry_grove", "mountain_wakes", "widows_kiss"],
  holy: ["holy_bolt", "divine_light", "judgement", "holy_strike", "oath_hammer", "noon_verdict"],
  death: ["life_drain", "hex", "death_strike", "blind", "shackles", "harvest"],
};
const BY_SPELL = Object.fromEntries(
  Object.entries(SPELL_ELEMENTS).flatMap(([element, ids]) => ids.map((id) => [id, element as DamageElement])),
);

export const ELEMENT_NAMES: Record<DamageElement, { pt: string; en: string; color: string }> = {
  physical: { pt: "Físico", en: "Physical", color: "#d9e2ec" },
  fire: { pt: "Fogo", en: "Fire", color: "#ff8a3c" },
  ice: { pt: "Gelo", en: "Ice", color: "#8fe3ff" },
  energy: { pt: "Energia", en: "Energy", color: "#c39bff" },
  earth: { pt: "Terra", en: "Earth", color: "#8ac926" },
  holy: { pt: "Sagrado", en: "Holy", color: "#ffe08a" },
  death: { pt: "Morte", en: "Death", color: "#d14fa8" },
};

export function spellElement(spell: SpellDef): DamageElement {
  return BY_SPELL[spell.id] ?? "physical";
}

/** How much an element hurts a kind of monster. */
export function elementFactor(element: DamageElement, templateId: string | undefined): number {
  const tpl = templateId ? MONSTERS[templateId] : undefined;
  if (tpl?.weak?.includes(element)) return WEAK_FACTOR;
  return tpl?.resist?.includes(element) ? RESIST_FACTOR : 1;
}

/** "Fraco: Fogo · Resiste: Gelo", or nothing for a monster without either. */
export function elementTips(templateId: string, lang: Lang): string {
  const list = (elements: DamageElement[] | undefined) => (elements ?? []).map((id) => ELEMENT_NAMES[id][lang]).join(", ");
  const { weak, resist } = MONSTERS[templateId];
  const pt = lang === "pt";
  return [weak?.length ? `${pt ? "Fraco" : "Weak"}: ${list(weak)}` : "", resist?.length ? `${pt ? "Resiste" : "Resists"}: ${list(resist)}` : ""].filter(Boolean).join(" · ");
}
