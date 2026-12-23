import type { ItemDef, ItemPalette, ItemShape, VocationId, WeaponFamily } from "./types";

/** Gear that only the workshop makes. Three makes: hunt (level 3), orc and silk (7), Warlord (11). */
const HUNT: ItemPalette = { primary: "#c9c2b2", secondary: "#6b4630", accent: "#e8c9a0" };
const ORC: ItemPalette = { primary: "#8fa06a", secondary: "#4a3a2c", accent: "#efe3c4" };
const SILK: ItemPalette = { primary: "#7d6bc4", secondary: "#3a2c5e", accent: "#dcd8ee" };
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
  shape: ItemShape = kind,
): [string, ItemDef] {
  return [
    id,
    { id, name, namePt, kind, defBonus, weight, minLevel: 7, visual: { shape, palette, ...(shape === kind ? { finish: "metal" as const } : {}) }, value: 60 + defBonus * 20, aliases: [name.toLowerCase(), namePt.toLowerCase()] },
  ];
}

function potion(id: string, [name, namePt]: Names, restores: Partial<ItemDef>, palette: ItemPalette): [string, ItemDef] {
  return [id, { id, name, namePt, kind: "consumable", weight: 3.1, visual: { shape: "potion", palette }, value: 40, aliases: [name.toLowerCase(), namePt.toLowerCase()], ...restores }];
}

export const CRAFTED_ITEMS: Record<string, ItemDef> = Object.fromEntries([
  potion("strong_health_potion", ["Strong Health Potion", "Poção Forte de Vida"], { healHp: 50 }, { primary: "#ff5a8c", secondary: "#8e0040", accent: "#ffd0e0" }),
  potion("strong_mana_potion", ["Strong Mana Potion", "Poção Forte de Mana"], { healMana: 50 }, { primary: "#7d5cff", secondary: "#2c1a8e", accent: "#dcd0ff" }),

  weapon("wolf_mace", ["Wolfbone Mace", "Maça de Osso"], 3, "club", "knight", [5, 8, 8], HUNT, { defense: 11, weight: 38 }),
  weapon("wolf_blade", ["Wolf Blade", "Lâmina do Lobo"], 3, "sword", "knight", [9, 14, 16], HUNT, { defense: 9, weight: 36 }),
  weapon("wolf_wand", ["Ember Wand", "Varinha da Brasa"], 3, "wand", "mage", [8, 16, 13], { primary: "#ff8a3c", secondary: "#6b4630", accent: "#ffe0a0" }, { range: 3, element: "fire", spellBonus: 2 }),
  weapon("wolf_rod", ["Grove Rod", "Cajado do Bosque"], 3, "rod", "healer", [9, 19, 15], { primary: "#7fd05a", secondary: "#6b4630", accent: "#eaffb0" }, { range: 3, element: "earth", spellBonus: 2 }),
  weapon("wolf_bow", ["Wolf Bow", "Arco do Lobo"], 3, "bow", "archer", [8, 13, 15], HUNT, { range: 5 }),
  weapon("wolf_dagger", ["Wolf Fang", "Presa do Lobo"], 3, "dagger", "archer", [10, 15, 17], HUNT, { weight: 11 }),

  weapon("orc_mace", ["Orc Crusher", "Esmagador Orc"], 7, "club", "knight", [7, 11, 11], ORC, { defense: 12, weight: 42 }),
  weapon("orc_cleaver", ["Orc Cleaver", "Cutelo Orc"], 7, "sword", "knight", [14, 20, 23], ORC, { defense: 10, weight: 42 }),
  weapon("widow_wand", ["Widow Wand", "Varinha da Viúva"], 7, "wand", "mage", [14, 25, 20], SILK, { range: 3, element: "energy", spellBonus: 4 }),
  weapon("widow_rod", ["Widow Rod", "Cajado da Viúva"], 7, "rod", "healer", [14, 25, 20], SILK, { range: 3, element: "earth", spellBonus: 4 }),
  weapon("widow_bow", ["Silkstring Bow", "Arco de Seda"], 7, "bow", "archer", [14, 21, 23], SILK, { range: 6 }),
  weapon("widow_dagger", ["Widow Sting", "Ferrão da Viúva"], 7, "dagger", "archer", [14, 21, 23], SILK, { weight: 11 }),

  weapon("lord_mace", ["Warlord Mace", "Maça do Senhor da Guerra"], 11, "club", "knight", [10, 15, 16], LORD, { defense: 14, weight: 44 }),
  weapon("lord_sword", ["Warlord Sword", "Espada do Senhor da Guerra"], 11, "sword", "knight", [17, 25, 28], LORD, { defense: 12, weight: 44 }),
  weapon("lord_wand", ["Warlord Wand", "Varinha do Senhor da Guerra"], 11, "wand", "mage", [22, 36, 28], LORD, { range: 3, element: "fire", spellBonus: 7 }),
  weapon("lord_rod", ["Warlord Rod", "Cajado do Senhor da Guerra"], 11, "rod", "healer", [22, 36, 28], LORD, { range: 3, element: "holy", spellBonus: 7 }),
  weapon("lord_bow", ["Warlord Bow", "Arco do Senhor da Guerra"], 11, "bow", "archer", [17, 26, 28], LORD, { range: 6 }),
  weapon("lord_dagger", ["Warlord Dagger", "Adaga do Senhor da Guerra"], 11, "dagger", "archer", [17, 26, 28], LORD, { weight: 12 }),

  wear("orc_armor", ["Orc Cuirass", "Couraça Orc"], "armor", 11, 115, ORC),
  wear("orc_legs", ["Orc Greaves", "Grevas Orc"], "legs", 7, 58, ORC),
  wear("orc_boots", ["Orc Boots", "Botas Orc"], "boots", 5, 24, ORC),
  wear("orc_shield", ["Orc Bulwark", "Baluarte Orc"], "shield", 8, 72, ORC),
  wear("silk_robe", ["Silk Robe", "Manto de Seda"], "armor", 10, 22, SILK, "robe"),
  wear("silk_hat", ["Silk Hat", "Chapéu de Seda"], "helmet", 6, 9, SILK, "hat"),
]);
