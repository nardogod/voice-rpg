import { BRANCHES } from "./branches";
import type { SpellDef, VocationId } from "../types";

export const STARTER_SPELL: SpellDef = {
  id: "exura",
  name: "Exura",
  namePt: "Exura",
  manaCost: 5,
  kind: "heal",
  minVal: 8,
  maxVal: 12,
  fxColor: "#2ecc71",
  aliases: ["exura", "heal", "curar", "cura", "light heal", "cura leve"],
};

const lightSpell = (id: string, name: string, level: number, goldCost: number, manaCost: number, radius: number, minutes: number, blurb: SpellDef["blurb"], aliases: string[]): SpellDef => ({
  id, name, namePt: name, level, goldCost, manaCost, kind: "light", minVal: 0, maxVal: 0, fxColor: "#ffe9a8", light: { radius, minutes }, blurb, aliases,
});

/** Open to every vocation, except the last one, which only casters learn. */
export const LIGHT_SPELLS: { spell: SpellDef; vocations: VocationId[] }[] = [
  { spell: lightSpell("utevo_lux", "Utevo Lux", 2, 20, 4, 3.5, 6, { pt: "Uma luz mágica acompanha você. No escuro, mostra o nível e a vida dos monstros.", en: "A magic light follows you. In the dark it shows the level and health of monsters." }, ["utevo lux", "lux", "luz magica", "criar luz"]), vocations: ["knight", "mage", "healer", "archer"] },
  { spell: lightSpell("utevo_gran_lux", "Utevo Gran Lux", 5, 110, 9, 5.5, 11, { pt: "Luz forte, que clareia boa parte da caverna.", en: "A strong light that brightens much of a cave." }, ["utevo gran lux", "gran lux", "luz grande"]), vocations: ["knight", "mage", "healer", "archer"] },
  { spell: lightSpell("utevo_vis_lux", "Utevo Vis Lux", 8, 260, 14, 8.5, 30, { pt: "A maior luz do jogo: ilumina quase a tela inteira.", en: "The greatest light there is: it covers almost the whole screen." }, ["utevo vis lux", "vis lux", "luz maxima"]), vocations: ["mage", "healer"] },
];

export const ALL_SPELLS = [...new Set([STARTER_SPELL,
  ...LIGHT_SPELLS.map((entry) => entry.spell), ...Object.values(BRANCHES).flatMap((branch) => branch.spells)])];
