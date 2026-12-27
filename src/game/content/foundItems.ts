import { ring, wear, weapon } from "./craftItems";
import { LINES, LINE_IDS, MADE_SHAPES, MADE_WORTH, RAW_SHAPES, RAW_WORTH } from "./tiers";
import { SIGNATURES } from "./signatures";
import type { ItemDef, ItemPalette } from "../types";

/** Gear that no workshop makes: each piece falls from one creature, and carries something of it. */
const p = (primary: string, secondary: string, accent: string): ItemPalette => ({ primary, secondary, accent });

const bundle = (material: string, name: string, namePt: string, value: number, shape: ItemDef["visual"]["shape"], palette: ItemPalette): [string, ItemDef] => [
  `bundle_${material}`,
  { id: `bundle_${material}`, name: `Bundle of ${name}`, namePt: `Fardo de ${namePt}`, kind: "consumable", weight: 5, visual: { shape, palette }, value, aliases: [`bundle of ${name.toLowerCase()}`, `fardo de ${namePt.toLowerCase()}`] },
];

export const FOUND_ITEMS: Record<string, ItemDef> = Object.fromEntries([
  // Ten of a material tied together, to trade or to sell.
  ...LINE_IDS.flatMap((line) => [
    ...LINES[line].raw.map(({ id, en, pt, palette }, tier) => bundle(id, en, pt, RAW_WORTH[tier], RAW_SHAPES[line], palette)),
    ...LINES[line].made.map(({ id, en, pt, palette }, tier) => bundle(id, en, pt, MADE_WORTH[tier], MADE_SHAPES[line], palette)),
  ]),
  bundle("silk", "Spider Silk", "Seda de Aranha", 60, "silk", p("#dcd8ee", "#8a5a38", "#ffffff")),
  bundle("tusk", "Orc Tusk", "Presa de Orc", 45, "tusk", p("#efe3c4", "#a8875a", "#7a4a2c")),
  wear("mud_boots", ["Mud Boots", "Botas do Lodo"], "boots", 3, 9, p("#7a8f3c", "#4a5a24", "#d8d08a"), 5, { minLevel: 3, make: "leather" }),
  wear("spore_hat", ["Spore Hat", "Chapéu de Esporos"], "helmet", 2, 7, p("#4f6fa8", "#33467a", "#a9d0e8"), 6, { minLevel: 4, magicLevel: 1, manaRegen: 1 }, "hat"),
  weapon("vault_fang", ["Vault Fang", "Presa da Abóbada"], 5, "dagger", "archer", [14, 20, 24], p("#e8dcf0", "#5a4668", "#ff5a4a"), { weight: 10 }),
  weapon("reed_spear", ["Reed Spear", "Lança de Junco"], 6, "spear", "archer", [15, 22, 27], p("#3f7a68", "#6b5a30", "#ffd23f"), { range: 5, weight: 20 }),
  wear("linen_robe", ["Linen Robe", "Manto de Linho"], "armor", 5, 20, p("#d8c79a", "#a8925a", "#4ad8c8"), 22, { minLevel: 8, magicLevel: 2, manaRegen: 1 }, "robe"),
  weapon("lantern_wand", ["Lantern Wand", "Varinha da Lanterna"], 9, "wand", "mage", [16, 28, 23], p("#d8a03a", "#6a4a1c", "#fff6c0"), { range: 3, element: "energy", spellBonus: 9 }),
  wear("scarab_shield", ["Scarab Shield", "Escudo do Escaravelho"], "shield", 11, 60, p("#b07a34", "#5a3a18", "#5affc8"), 16, { minLevel: 9 }),
  wear("harpy_hood", ["Harpy Hood", "Capuz da Harpia"], "helmet", 7, 7, p("#c8683c", "#6a2f1c", "#ffe27a"), 24, { minLevel: 10, make: "leather" }),
  wear("quarry_legs", ["Quarry Greaves", "Grevas da Pedreira"], "legs", 11, 70, p("#8a8f9a", "#4a4e5a", "#7fe3ff"), 23, { minLevel: 11 }),
  wear("velvet_robe", ["Velvet Robe", "Manto de Veludo"], "armor", 7, 20, p("#7a2440", "#3a1020", "#ff4d5e"), 30, { minLevel: 12, magicLevel: 4, manaRegen: 1 }, "robe"),
  weapon("ember_rod", ["Ember Rod", "Cajado de Brasa"], 13, "rod", "healer", [25, 41, 32], p("#5a2c3a", "#2a1620", "#ff8a3c"), { range: 3, element: "fire", spellBonus: 17 }),
  weapon("cinder_sword", ["Cinder Sword", "Espada em Brasa"], 14, "sword", "knight", [30, 40, 50], p("#3a2f38", "#1e181e", "#ff8a3c"), { defense: 12, element: "fire", weight: 40 }),
  wear("hound_boots", ["Ash Hound Boots", "Botas do Cão de Cinzas"], "boots", 7, 9, p("#6a5f66", "#3a3338", "#ff5a2c"), 26, { minLevel: 14, make: "leather" }),
  wear("rime_legs", ["Rime Trousers", "Calça de Geada"], "legs", 6, 12, p("#a8d8f0", "#5a4bd8", "#ffffff"), 27, { minLevel: 15, magicLevel: 3, make: "cloth" }),
  weapon("slag_maul", ["Slag Maul", "Malho de Escória"], 16, "club", "knight", [15, 21, 24], p("#4a3a44", "#241c22", "#ffb03a"), { defense: 16, stun: 34, element: "fire", weight: 48 }),
  ring("hush_ring", ["Ring of Hush", "Anel do Silêncio"], 16, 10, 30, p("#8fb8d8", "#4a6a8a", "#eaffff")),
  weapon("seven_lights", ["Seven Lights", "Sete Luzes"], 17, "wand", "mage", [31, 50, 40], p("#8a4ad8", "#4a2478", "#fff0a8"), { range: 3, element: "energy", spellBonus: 19 }),
  wear("hydra_armor", ["Hydra Cuirass", "Couraça da Hidra"], "armor", 20, 95, p("#3f8fa8", "#1f4a5a", "#ffe27a"), 40, { minLevel: 18 }),
  wear("hollow_hat", ["Hollow Hat", "Chapéu Oco"], "helmet", 6, 8, p("#3f3552", "#221c30", "#b8ff5a"), 32, { minLevel: 18, magicLevel: 4, manaRegen: 2 }, "hat"),
  // The older creatures, each with a piece of its own too.
  wear("ratcatcher_hood", ["Ratcatcher Hood", "Capuz do Caça-Ratos"], "helmet", 2, 7, p("#7a6a5c", "#4a3a34", "#e8a0a8"), 4, { minLevel: 2, make: "leather" }),
  ring("serpent_ring", ["Serpent Ring", "Anel da Serpente"], 2, 1, 4, p("#6fae4a", "#33502a", "#ffe27a")),
  wear("miner_helmet", ["Miner Helmet", "Elmo de Mineiro"], "helmet", 4, 26, p("#a88a4a", "#5a4a30", "#fff0a8"), 5, { minLevel: 4 }),
  wear("rib_shield", ["Rib Shield", "Escudo de Costelas"], "shield", 6, 34, p("#e0d8c4", "#6d6a75", "#a8364a"), 6, { minLevel: 5 }),
  wear("raider_legs", ["Raider Trousers", "Calça do Saqueador"], "legs", 6, 20, p("#7a5a34", "#3f4a2a", "#efe3c4"), 12, { minLevel: 6, make: "leather" }),
  weapon("deep_hammer", ["Deep Hammer", "Martelo das Profundezas"], 6, "club", "knight", [6, 10, 10], p("#7a8296", "#4a3a2c", "#ffb84a"), { defense: 12, stun: 22, weight: 42 }),
  wear("grave_shroud", ["Grave Shroud", "Mortalha"], "armor", 5, 18, p("#7f8f78", "#3f4a40", "#d8e0b8"), 19, { minLevel: 7, magicLevel: 2 }, "robe"),
  wear("warband_boots", ["Warband Boots", "Botas do Bando"], "boots", 5, 24, p("#6a7a3c", "#3a2f24", "#e8d8a8"), 14, { minLevel: 7 }),
  weapon("maze_axe", ["Maze Axe", "Machado do Labirinto"], 8, "axe", "knight", [20, 28, 34], p("#b0a8b8", "#7a3a2a", "#ffcf5a"), { defense: 8, weight: 42 }),
  wear("weaver_shoes", ["Weaver Shoes", "Sapatos da Tecelã"], "boots", 3, 8, p("#4a3a63", "#241a34", "#ff5a6a"), 18, { minLevel: 9, magicLevel: 2, manaRegen: 1, make: "cloth" }),
  ring("tolling_ring", ["Tolling Ring", "Anel das Badaladas"], 9, 9, 22, p("#c89a3a", "#5a4020", "#fff0c0")),
  weapon("grave_rod", ["Grave Rod", "Cajado do Túmulo"], 10, "rod", "healer", [21, 34, 27], p("#5a3f78", "#2a1c3a", "#a8f05a"), { range: 3, element: "death", spellBonus: 13 }),
  wear("boulder_shield", ["Boulder Shield", "Escudo de Rocha"], "shield", 12, 80, p("#9a8f80", "#5a5248", "#d8c8a8"), 18, { minLevel: 10 }),

  // One ring for each trail of spells, on the creature that lives the same way.
  ...Object.values(SIGNATURES).flat().map(({ ring: id, names, level, palette, gifts }): [string, ItemDef] => { const [key, item] = ring(id, names, level, 1 + Math.round(level / 3), 6 + Math.round(level * 1.2), p(...palette)); return [key, { ...item, gifts }]; }),

  // Rings of the trophies: made in the workshop, one for each family.
  ring("claw_ring", ["Claw Ring", "Anel da Garra"], 5, 1, 13, p("#8a6a5a", "#3a2a2c", "#ffcf8a")),
  ring("venom_ring", ["Venom Ring", "Anel do Veneno"], 8, 4, 22, p("#5a9a3c", "#23381f", "#d8ff7a")),
  ring("horn_ring", ["Horn Ring", "Anel do Chifre"], 10, 14, 16, p("#d0a874", "#6a4028", "#fff0cf")),
  ring("gem_ring", ["Gem Ring", "Anel da Gema"], 12, 8, 27, p("#4aa8c8", "#1f4a63", "#eaffff")),
  ring("bone_ring", ["Bone Ring", "Anel do Osso"], 18, 9, 34, p("#e0d8c8", "#6a5a80", "#c07ae8")),
  weapon("eclipse_spear", ["Dusk Spear", "Lança do Crepúsculo"], 20, "spear", "archer", [35, 48, 58], p("#1f1a36", "#4a3a7a", "#ffb03a"), { range: 5, weight: 22 }),
]);
