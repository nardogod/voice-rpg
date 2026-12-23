import type { ItemDef, ItemPalette, ItemShape, VocationId, WeaponFamily } from "../types";

/** Gear that only the workshop makes. Three makes: hunt (level 3), orc and silk (7), Warlord (11). */
const HUNT: ItemPalette = { primary: "#c9c2b2", secondary: "#6b4630", accent: "#e8c9a0" };
const ORC: ItemPalette = { primary: "#8fa06a", secondary: "#4a3a2c", accent: "#efe3c4" };
const SILK: ItemPalette = { primary: "#7d6bc4", secondary: "#3a2c5e", accent: "#dcd8ee" };
const BRIAR: ItemPalette = { primary: "#7d9a4e", secondary: "#5e4028", accent: "#e9dfb8" };
const VENOM: ItemPalette = { primary: "#4f9a5c", secondary: "#33403a", accent: "#c4f56a" };
const ANCIENT: ItemPalette = { primary: "#3fb58a", secondary: "#17463c", accent: "#ffe27a" };
const LORD: ItemPalette = { primary: "#d8574a", secondary: "#5a2024", accent: "#ffcf5a" };

type Names = [en: string, pt: string];

function weapon(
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

function wear(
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
    { id, name, namePt, kind, defBonus, power, weight, minLevel: 7, visual: { shape, palette, ...(shape !== "hat" && shape !== "robe" && palette !== SILK ? { finish: "metal" as const } : {}) }, value: 60 + defBonus * 20, aliases: [name.toLowerCase(), namePt.toLowerCase()], ...extra },
  ];
}

function ring(id: string, [name, namePt]: Names, minLevel: number, defBonus: number, power: number, palette: ItemPalette): [string, ItemDef] {
  return [id, { id, name, namePt, kind: "ring", weight: 1, defBonus, power, minLevel, visual: { shape: "ring", palette }, value: 40 + minLevel * 15, aliases: [name.toLowerCase(), namePt.toLowerCase()] }];
}

function potion(id: string, [name, namePt]: Names, restores: Partial<ItemDef>, palette: ItemPalette): [string, ItemDef] {
  return [id, { id, name, namePt, kind: "consumable", weight: 3.1, visual: { shape: "potion", palette }, value: 40, aliases: [name.toLowerCase(), namePt.toLowerCase()], ...restores }];
}

export const CRAFTED_ITEMS: Record<string, ItemDef> = Object.fromEntries([
  potion("strong_health_potion", ["Strong Health Potion", "Poção Forte de Vida"], { healHp: 50 }, { primary: "#ff5a8c", secondary: "#8e0040", accent: "#ffd0e0" }),
  potion("strong_mana_potion", ["Strong Mana Potion", "Poção Forte de Mana"], { healMana: 50 }, { primary: "#7d5cff", secondary: "#2c1a8e", accent: "#dcd0ff" }),

  weapon("wolf_mace", ["Wolfbone Mace", "Maça de Osso"], 3, "club", "knight", [5, 8, 8], HUNT, { defense: 11, stun: 18, weight: 38 }),
  weapon("wolf_blade", ["Wolf Blade", "Lâmina do Lobo"], 3, "sword", "knight", [9, 14, 16], HUNT, { defense: 9, weight: 36 }),
  weapon("wolf_wand", ["Ember Wand", "Varinha da Brasa"], 3, "wand", "mage", [8, 16, 13], { primary: "#ff8a3c", secondary: "#6b4630", accent: "#ffe0a0" }, { range: 3, element: "fire", spellBonus: 4 }),
  weapon("wolf_rod", ["Grove Rod", "Cajado do Bosque"], 3, "rod", "healer", [9, 19, 15], { primary: "#7fd05a", secondary: "#6b4630", accent: "#eaffb0" }, { range: 3, element: "earth", spellBonus: 4 }),
  weapon("wolf_bow", ["Wolf Bow", "Arco do Lobo"], 3, "bow", "archer", [8, 13, 15], HUNT, { range: 5 }),
  weapon("wolf_dagger", ["Wolf Fang", "Presa do Lobo"], 3, "dagger", "archer", [10, 15, 17], HUNT, { weight: 11 }),

  weapon("orc_mace", ["Orc Crusher", "Esmagador Orc"], 7, "club", "knight", [7, 11, 11], ORC, { defense: 12, stun: 23, weight: 42 }),
  weapon("orc_cleaver", ["Orc Cleaver", "Cutelo Orc"], 7, "sword", "knight", [19, 26, 32], ORC, { defense: 10, weight: 42 }),
  weapon("widow_wand", ["Widow Wand", "Varinha da Viúva"], 7, "wand", "mage", [14, 25, 20], SILK, { range: 3, element: "energy", spellBonus: 7 }),
  weapon("widow_rod", ["Widow Rod", "Cajado da Viúva"], 7, "rod", "healer", [14, 25, 20], SILK, { range: 3, element: "earth", spellBonus: 9 }),
  weapon("widow_bow", ["Silkstring Bow", "Arco de Seda"], 7, "bow", "archer", [19, 27, 32], SILK, { range: 6 }),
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
  wear("silk_hat", ["Silk Hat", "Chapéu de Seda"], "helmet", 3, 9, SILK, 20, { magicLevel: 2, manaRegen: 1 }, "hat"),
  wear("silk_robe", ["Silk Robe", "Manto de Seda"], "armor", 6, 22, SILK, 26, { magicLevel: 3, manaRegen: 1 }, "robe"),
  wear("silk_legs", ["Silk Trousers", "Calça de Seda"], "legs", 4, 14, SILK, 20, { magicLevel: 2 }),
  wear("silk_boots", ["Silk Slippers", "Sapatos de Seda"], "boots", 2, 8, SILK, 16, { magicLevel: 1, manaRegen: 1 }),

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
]);
