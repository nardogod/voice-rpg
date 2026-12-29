import type { ItemDef, ItemPalette, ItemShape, VocationId, WeaponFamily } from "../types";

/** Gear that only the workshop makes. Three makes: hunt (level 3), orc and silk (7), Warlord (11). */
const HUNT: ItemPalette = { primary: "#c9c2b2", secondary: "#6b4630", accent: "#e8c9a0" };
const ORC: ItemPalette = { primary: "#8fa06a", secondary: "#4a3a2c", accent: "#efe3c4" };
const SILK: ItemPalette = { primary: "#7d6bc4", secondary: "#3a2c5e", accent: "#dcd8ee" };
const BRIAR: ItemPalette = { primary: "#7d9a4e", secondary: "#5e4028", accent: "#e9dfb8" };
const VENOM: ItemPalette = { primary: "#4f9a5c", secondary: "#33403a", accent: "#c4f56a" };
const ANCIENT: ItemPalette = { primary: "#3fb58a", secondary: "#17463c", accent: "#ffe27a" };
const STALKER: ItemPalette = { primary: "#4f6b46", secondary: "#2f2418", accent: "#d8c07a" };
const SLAG: ItemPalette = { primary: "#5a4a58", secondary: "#2a2028", accent: "#ff8a3c" };
const ASHFANG: ItemPalette = { primary: "#7a3f34", secondary: "#2c1c1e", accent: "#ffcf8a" };
const MOON: ItemPalette = { primary: "#8fb8e8", secondary: "#3a4a8a", accent: "#ffffff" };
const ECLIPSE: ItemPalette = { primary: "#2e2850", secondary: "#14102a", accent: "#ffb03a" };
const LORD: ItemPalette = { primary: "#d8574a", secondary: "#5a2024", accent: "#ffcf5a" };

type Names = [en: string, pt: string];

export function weapon(
  id: string,
  [name, namePt]: Names,
  minLevel: number,
  family: WeaponFamily,
  vocation: VocationId,
  [minDmg, maxDmg, attack]: [number, number, number],
  palette: ItemPalette,
  extra: Partial<ItemDef> = {},
): [string, ItemDef] {
  const shape: ItemShape = family === "club" ? "mace" : family === "spear" ? "spear" : family;
  return [
    id,
    {
      id,
      name,
      namePt,
      kind: "weapon",
      minDmg,
      maxDmg,
      attack,
      element: "physical",
      range: 1,
      weight: 24,
      weaponFamily: family,
      allowedVocations: [vocation],
      minLevel,
      visual: { shape, palette, ...(minLevel > 3 ? { build: "heavy" as const } : {}) },
      value: minLevel * 25,
      aliases: [name.toLowerCase(), namePt.toLowerCase()],
      ...extra,
    },
  ];
}

const makeOf = (shape: ItemShape, palette: ItemPalette): ItemDef["make"] => (shape === "hat" || shape === "robe" || palette === SILK ? "cloth" : "plate");

export function wear(
  id: string,
  [name, namePt]: Names,
  kind: "helmet" | "armor" | "legs" | "boots" | "shield",
  defBonus: number,
  weight: number,
  palette: ItemPalette,
  power: number,
  extra: Partial<ItemDef> = {},
  shape: ItemShape = kind,
): [string, ItemDef] {
  return [
    id,
    { id, name, namePt, kind, ...(kind === "shield" ? {} : { make: makeOf(shape, palette) }), defBonus, power, weight, minLevel: 7, visual: { shape, palette, ...(shape !== "hat" && shape !== "robe" && palette !== SILK ? { finish: "metal" as const } : {}) }, value: 60 + defBonus * 20, aliases: [name.toLowerCase(), namePt.toLowerCase()], ...extra },
  ];
}

export function ring(id: string, [name, namePt]: Names, minLevel: number, defBonus: number, power: number, palette: ItemPalette): [string, ItemDef] {
  return [id, { id, name, namePt, kind: "ring", weight: 1, defBonus, power, minLevel, visual: { shape: "ring", palette }, value: 40 + minLevel * 15, aliases: [name.toLowerCase(), namePt.toLowerCase()] }];
}

function potion(id: string, [name, namePt]: Names, restores: Partial<ItemDef>, palette: ItemPalette): [string, ItemDef] {
  return [id, { id, name, namePt, kind: "consumable", weight: 3.1, visual: { shape: "potion", palette }, value: 40, aliases: [name.toLowerCase(), namePt.toLowerCase()], ...restores }];
}

export const CRAFTED_ITEMS: Record<string, ItemDef> = Object.fromEntries([
  potion("strong_health_potion", ["Strong Health Potion", "Poção Forte de Vida"], { healHp: 130 }, { primary: "#ff5a8c", secondary: "#8e0040", accent: "#ffd0e0" }),
  potion("strong_mana_potion", ["Strong Mana Potion", "Poção Forte de Mana"], { healMana: 90 }, { primary: "#7d5cff", secondary: "#2c1a8e", accent: "#dcd0ff" }),

  weapon("wolf_mace", ["Wolfbone Mace", "Maça de Osso"], 3, "club", "knight", [5, 8, 8], HUNT, { defense: 11, stun: 18, weight: 38 }),
  weapon("wolf_blade", ["Wolf Blade", "Lâmina do Lobo"], 3, "sword", "knight", [9, 14, 20], HUNT, { defense: 9, weight: 36 }),
  weapon("wolf_wand", ["Ember Wand", "Varinha da Brasa"], 3, "wand", "mage", [8, 16, 15], { primary: "#ff8a3c", secondary: "#6b4630", accent: "#ffe0a0" }, { range: 3, element: "fire", spellBonus: 4 }),
  weapon("wolf_rod", ["Grove Rod", "Cajado do Bosque"], 3, "rod", "healer", [9, 19, 17], { primary: "#7fd05a", secondary: "#6b4630", accent: "#eaffb0" }, { range: 3, element: "earth", spellBonus: 4 }),
  weapon("wolf_bow", ["Wolf Bow", "Arco do Lobo"], 3, "bow", "archer", [8, 13, 19], HUNT, { range: 5 }),
  weapon("wolf_dagger", ["Wolf Fang", "Presa do Lobo"], 3, "dagger", "archer", [10, 15, 20], HUNT, { weight: 11 }),

  weapon("orc_mace", ["Orc Crusher", "Esmagador Orc"], 7, "club", "knight", [7, 11, 11], ORC, { defense: 12, stun: 23, weight: 42 }),
  weapon("orc_cleaver", ["Orc Cleaver", "Cutelo Orc"], 7, "sword", "knight", [19, 26, 32], ORC, { defense: 10, weight: 42 }),
  weapon("widow_wand", ["Widow Wand", "Varinha da Viúva"], 7, "wand", "mage", [14, 25, 20], SILK, { range: 3, element: "energy", spellBonus: 7 }),
  weapon("widow_rod", ["Widow Rod", "Cajado da Viúva"], 7, "rod", "healer", [17, 30, 26], SILK, { range: 3, element: "earth", spellBonus: 12 }),
  weapon("widow_bow", ["Silkstring Bow", "Arco de Seda"], 7, "bow", "archer", [21, 29, 34], SILK, { range: 6 }),
  weapon("widow_dagger", ["Widow Sting", "Ferrão da Viúva"], 7, "dagger", "archer", [19, 27, 32], SILK, { weight: 11 }),

  weapon("lord_mace", ["Warlord Mace", "Maça do Senhor da Guerra"], 11, "club", "knight", [10, 15, 16], LORD, { defense: 14, stun: 28, weight: 44 }),
  weapon("lord_sword", ["Warlord Sword", "Espada do Senhor da Guerra"], 11, "sword", "knight", [25, 34, 42], LORD, { defense: 12, weight: 44 }),
  weapon("lord_wand", ["Warlord Wand", "Varinha do Senhor da Guerra"], 11, "wand", "mage", [22, 36, 28], LORD, { range: 3, element: "fire", spellBonus: 12 }),
  weapon("lord_rod", ["Warlord Rod", "Cajado do Senhor da Guerra"], 11, "rod", "healer", [22, 36, 28], LORD, { range: 3, element: "holy", spellBonus: 15 }),
  weapon("lord_bow", ["Warlord Bow", "Arco do Senhor da Guerra"], 11, "bow", "archer", [25, 35, 42], LORD, { range: 6 }),
  weapon("lord_dagger", ["Warlord Dagger", "Adaga do Senhor da Guerra"], 11, "dagger", "archer", [25, 35, 42], LORD, { weight: 12 }),

  // Full sets are the way to get strong: steel only protects, these also feed ATK, ARQ or MAG.
  wear("orc_helmet", ["Orc Helmet", "Elmo Orc"], "helmet", 7, 30, ORC, 20),
  wear("orc_armor", ["Orc Cuirass", "Couraça Orc"], "armor", 13, 115, ORC, 26),
  wear("orc_legs", ["Orc Greaves", "Grevas Orc"], "legs", 9, 58, ORC, 20),
  wear("orc_boots", ["Orc Boots", "Botas Orc"], "boots", 6, 24, ORC, 18),
  wear("orc_shield", ["Orc Bulwark", "Baluarte Orc"], "shield", 10, 72, ORC, 14),
  // Thorn shields guard a little less than the bulwark, and hurt whoever strikes the Guardian.
  wear("briar_shield", ["Briar Shield", "Escudo de Espinhos"], "shield", 5, 48, BRIAR, 6, { thorns: 3, minLevel: 3, value: 90 }, "thorn_shield"),
  wear("venom_shield", ["Venom Thorn Shield", "Escudo de Espinhos Venenosos"], "shield", 9, 66, VENOM, 14, { thorns: 5, minLevel: 7 }, "thorn_shield"),
  wear("lord_shield", ["Warlord Thorn Aegis", "Égide de Espinhos do Senhor da Guerra"], "shield", 13, 78, LORD, 22, { thorns: 9, minLevel: 11 }, "thorn_shield"),
  wear("silk_hat", ["Silk Hat", "Chapéu de Seda"], "helmet", 3, 9, SILK, 24, { magicLevel: 3, manaRegen: 1 }, "hat"),
  wear("silk_robe", ["Silk Robe", "Manto de Seda"], "armor", 6, 22, SILK, 26, { magicLevel: 3, manaRegen: 1 }, "robe"),
  wear("silk_legs", ["Silk Trousers", "Calça de Seda"], "legs", 5, 14, SILK, 24, { magicLevel: 3 }),
  wear("silk_boots", ["Silk Slippers", "Sapatos de Seda"], "boots", 2, 8, SILK, 16, { magicLevel: 2, manaRegen: 1 }),

  // Made with the pieces that only the AFK dungeons drop. The last ones also ask for boss crests.
  ring("lunar_ring", ["Moon Ring", "Anel Lunar"], 4, 3, 8, { primary: "#d8f0ff", secondary: "#6a8fd0", accent: "#ffffff" }),
  ring("iron_heart_ring", ["Iron Heart Ring", "Anel do Coração de Ferro"], 6, 6, 14, { primary: "#6d7288", secondary: "#3a3d50", accent: "#ff7a3c" }),
  ring("ash_ring", ["Ashen Ring", "Anel das Cinzas"], 9, 8, 24, { primary: "#b7a7d8", secondary: "#4a3a63", accent: "#e8dcff" }),
  wear("ancient_helmet", ["Ancient Helmet", "Elmo Ancestral"], "helmet", 10, 28, ANCIENT, 28, { minLevel: 12 }),
  wear("ancient_hat", ["Ancient Hat", "Chapéu Ancestral"], "helmet", 5, 9, ANCIENT, 28, { minLevel: 12, magicLevel: 3, manaRegen: 2 }, "hat"),
  wear("ancient_armor", ["Ancient Cuirass", "Couraça Ancestral"], "armor", 17, 105, ANCIENT, 36, { minLevel: 13 }),
  wear("ancient_robe", ["Ancient Robe", "Manto Ancestral"], "armor", 8, 22, ANCIENT, 36, { minLevel: 13, magicLevel: 5, manaRegen: 2 }, "robe"),
  weapon("ancient_mace", ["Ancient Mace", "Maça Ancestral"], 14, "club", "knight", [13, 19, 21], ANCIENT, { defense: 16, stun: 33, weight: 44 }),
  weapon("ancient_sword", ["Ancient Sword", "Espada Ancestral"], 14, "sword", "knight", [31, 42, 52], ANCIENT, { defense: 14, weight: 44 }),
  weapon("ancient_wand", ["Ancient Wand", "Varinha Ancestral"], 14, "wand", "mage", [28, 46, 36], ANCIENT, { range: 3, element: "energy", spellBonus: 17 }),
  weapon("ancient_rod", ["Ancient Rod", "Cajado Ancestral"], 14, "rod", "healer", [28, 46, 36], ANCIENT, { range: 3, element: "holy", spellBonus: 20 }),
  weapon("ancient_bow", ["Ancient Bow", "Arco Ancestral"], 14, "bow", "archer", [31, 43, 52], ANCIENT, { range: 6 }),
  weapon("ancient_dagger", ["Ancient Dagger", "Adaga Ancestral"], 14, "dagger", "archer", [31, 43, 52], ANCIENT, { weight: 12 }),

  // Leather: a little less guard than plate, light on the feet, for whoever aims.
  wear("stalker_hood", ["Stalker Hood", "Capuz do Rastreador"], "helmet", 6, 9, STALKER, 20, { make: "leather" }),
  wear("stalker_coat", ["Stalker Coat", "Casaco do Rastreador"], "armor", 12, 40, STALKER, 26, { make: "leather" }),
  wear("stalker_legs", ["Stalker Trousers", "Calça do Rastreador"], "legs", 8, 20, STALKER, 20, { make: "leather" }),
  wear("stalker_boots", ["Stalker Boots", "Botas do Rastreador"], "boots", 5, 10, STALKER, 18, { make: "leather" }),
  wear("ancient_hood", ["Ancient Hood", "Capuz Ancestral"], "helmet", 9, 9, ANCIENT, 28, { minLevel: 12, make: "leather" }),
  wear("ancient_coat", ["Ancient Coat", "Casaco Ancestral"], "armor", 15, 40, ANCIENT, 36, { minLevel: 13, make: "leather" }),

  // Past the Eclipse Lord: made of what only a trained gatherer can take from the far lands.
  wear("slag_helmet", ["Slag Helmet", "Elmo de Escória"], "helmet", 14, 30, SLAG, 36, { minLevel: 22 }),
  wear("slag_armor", ["Slag Cuirass", "Couraça de Escória"], "armor", 23, 110, SLAG, 46, { minLevel: 23 }),
  wear("slag_legs", ["Slag Greaves", "Grevas de Escória"], "legs", 15, 55, SLAG, 34, { minLevel: 22 }),
  wear("slag_boots", ["Slag Boots", "Botas de Escória"], "boots", 10, 24, SLAG, 30, { minLevel: 21 }),
  wear("ashfang_hood", ["Ashfang Hood", "Capuz Presa-de-Cinza"], "helmet", 12, 9, ASHFANG, 36, { minLevel: 22, make: "leather" }),
  wear("ashfang_coat", ["Ashfang Coat", "Casaco Presa-de-Cinza"], "armor", 20, 40, ASHFANG, 46, { minLevel: 23, make: "leather" }),
  wear("ashfang_legs", ["Ashfang Trousers", "Calça Presa-de-Cinza"], "legs", 13, 20, ASHFANG, 34, { minLevel: 22, make: "leather" }),
  wear("ashfang_boots", ["Ashfang Boots", "Botas Presa-de-Cinza"], "boots", 9, 10, ASHFANG, 30, { minLevel: 21, make: "leather" }),
  wear("moon_hat", ["Moonweave Hat", "Chapéu Lunar"], "helmet", 7, 9, MOON, 36, { minLevel: 22, magicLevel: 4, manaRegen: 2 }, "hat"),
  wear("moon_robe", ["Moonweave Robe", "Manto Lunar"], "armor", 11, 22, MOON, 46, { minLevel: 23, magicLevel: 6, manaRegen: 3 }, "robe"),
  wear("moon_legs", ["Moonweave Trousers", "Calça Lunar"], "legs", 8, 14, MOON, 34, { minLevel: 22, magicLevel: 3, make: "cloth" }),
  wear("moon_boots", ["Moonweave Shoes", "Sapatos Lunares"], "boots", 5, 8, MOON, 30, { minLevel: 21, magicLevel: 2, manaRegen: 1, make: "cloth" }),
  weapon("eclipse_mace", ["Eclipse Mace", "Maça do Eclipse"], 24, "club", "knight", [17, 24, 27], ECLIPSE, { defense: 18, stun: 36, weight: 44 }),
  weapon("eclipse_sword", ["Eclipse Sword", "Espada do Eclipse"], 24, "sword", "knight", [39, 52, 64], ECLIPSE, { defense: 16, weight: 44 }),
  weapon("eclipse_wand", ["Eclipse Wand", "Varinha do Eclipse"], 24, "wand", "mage", [35, 57, 45], ECLIPSE, { range: 3, element: "fire", spellBonus: 22 }),
  weapon("eclipse_rod", ["Eclipse Rod", "Cajado do Eclipse"], 24, "rod", "healer", [35, 57, 45], ECLIPSE, { range: 3, element: "holy", spellBonus: 26 }),
  weapon("eclipse_bow", ["Eclipse Bow", "Arco do Eclipse"], 24, "bow", "archer", [39, 53, 64], ECLIPSE, { range: 6 }),
  weapon("eclipse_dagger", ["Eclipse Dagger", "Adaga do Eclipse"], 24, "dagger", "archer", [39, 53, 64], ECLIPSE, { weight: 12 }),
]);
