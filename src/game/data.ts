import type {
  ItemDef,
  MapMonster,
  MonsterTemplate,
  QuestState,
  TileType,
  VocationDef,
  VocationId,
} from "./types";

export const ITEMS: Record<string, ItemDef> = {
  wooden_club: {
    id: "wooden_club",
    name: "Wooden Club",
    namePt: "Clava de Madeira",
    kind: "weapon",
    minDmg: 4,
    maxDmg: 7,
    value: 5,
    aliases: ["wooden club", "club", "clava", "clava de madeira"],
  },
  training_spear: {
    id: "training_spear",
    name: "Training Spear",
    namePt: "Lança de Treino",
    kind: "weapon",
    minDmg: 4,
    maxDmg: 8,
    value: 6,
    aliases: ["training spear", "spear", "lanca", "lança", "lança de treino"],
  },
  apprentice_wand: {
    id: "apprentice_wand",
    name: "Apprentice Wand",
    namePt: "Varinha de Aprendiz",
    kind: "weapon",
    minDmg: 3,
    maxDmg: 6,
    value: 6,
    aliases: ["apprentice wand", "wand", "varinha", "varinha de aprendiz"],
  },
  snakebite_rod: {
    id: "snakebite_rod",
    name: "Snakebite Rod",
    namePt: "Cajado Serpente",
    kind: "weapon",
    minDmg: 3,
    maxDmg: 6,
    value: 6,
    aliases: ["snakebite rod", "rod", "cajado", "cajado serpente"],
  },
  health_potion: {
    id: "health_potion",
    name: "Health Potion",
    namePt: "Poção de Vida",
    kind: "consumable",
    healHp: 18,
    value: 15,
    aliases: [
      "health potion",
      "hp potion",
      "life potion",
      "pocao de vida",
      "poção de vida",
      "pocao",
      "poção",
      "potion",
      "vida",
    ],
  },
  mana_potion: {
    id: "mana_potion",
    name: "Mana Potion",
    namePt: "Poção de Mana",
    kind: "consumable",
    healMana: 18,
    value: 15,
    aliases: ["mana potion", "mp potion", "pocao de mana", "poção de mana", "mana"],
  },
  iron_sword: {
    id: "iron_sword",
    name: "Iron Sword",
    namePt: "Espada de Ferro",
    kind: "weapon",
    minDmg: 7,
    maxDmg: 11,
    value: 30,
    aliases: ["iron sword", "espada de ferro", "espada"],
  },
  dwarven_axe: {
    id: "dwarven_axe",
    name: "Dwarven Axe",
    namePt: "Machado Anão",
    kind: "weapon",
    minDmg: 10,
    maxDmg: 15,
    value: 55,
    aliases: ["dwarven axe", "axe", "machado", "machado anao", "machado anão"],
  },
  runic_wand: {
    id: "runic_wand",
    name: "Runic Wand",
    namePt: "Varinha Rúnica",
    kind: "weapon",
    minDmg: 7,
    maxDmg: 11,
    spellBonus: 3,
    value: 55,
    aliases: ["runic wand", "varinha runica", "varinha rúnica"],
  },
  dwarf_ring: {
    id: "dwarf_ring",
    name: "Dwarf Ring",
    namePt: "Anel Anão",
    kind: "ring",
    atkBonus: 2,
    defBonus: 2,
    value: 60,
    aliases: ["dwarf ring", "ring", "anel", "anel anao", "anel anão"],
  },
  leather_helmet: {
    id: "leather_helmet",
    name: "Leather Helmet",
    namePt: "Capacete de Couro",
    kind: "helmet",
    defBonus: 1,
    value: 12,
    aliases: ["leather helmet", "helmet", "capacete", "capacete de couro", "elmo"],
  },
  leather_armor: {
    id: "leather_armor",
    name: "Leather Armor",
    namePt: "Armadura de Couro",
    kind: "armor",
    defBonus: 2,
    value: 20,
    aliases: ["leather armor", "armor", "armadura", "armadura de couro", "peitoral"],
  },
  leather_legs: {
    id: "leather_legs",
    name: "Leather Legs",
    namePt: "Calças de Couro",
    kind: "legs",
    defBonus: 1,
    value: 14,
    aliases: ["leather legs", "legs", "calcas", "calças", "calcas de couro", "calças de couro"],
  },
  leather_boots: {
    id: "leather_boots",
    name: "Leather Boots",
    namePt: "Botas de Couro",
    kind: "boots",
    defBonus: 1,
    value: 10,
    aliases: ["leather boots", "boots", "botas", "botas de couro"],
  },
  wooden_shield: {
    id: "wooden_shield",
    name: "Wooden Shield",
    namePt: "Escudo de Madeira",
    kind: "shield",
    defBonus: 2,
    value: 16,
    aliases: ["wooden shield", "shield", "escudo", "escudo de madeira"],
  },
  mage_hat: {
    id: "mage_hat",
    name: "Mage Hat",
    namePt: "Chapéu de Mago",
    kind: "helmet",
    defBonus: 1,
    value: 12,
    aliases: ["mage hat", "hat", "chapeu", "chapéu", "chapeu de mago", "chapéu de mago"],
  },
  mage_robe: {
    id: "mage_robe",
    name: "Mage Robe",
    namePt: "Túnica de Mago",
    kind: "armor",
    defBonus: 1,
    value: 18,
    aliases: ["mage robe", "robe", "tunica", "túnica", "tunica de mago", "túnica de mago"],
  },
  cloth_legs: {
    id: "cloth_legs",
    name: "Cloth Legs",
    namePt: "Calças de Pano",
    kind: "legs",
    defBonus: 1,
    value: 10,
    aliases: ["cloth legs", "calcas de pano", "calças de pano"],
  },
  cloth_boots: {
    id: "cloth_boots",
    name: "Cloth Boots",
    namePt: "Botas de Pano",
    kind: "boots",
    defBonus: 1,
    value: 8,
    aliases: ["cloth boots", "botas de pano"],
  },
  wooden_buckler: {
    id: "wooden_buckler",
    name: "Wooden Buckler",
    namePt: "Broquel de Madeira",
    kind: "shield",
    defBonus: 1,
    value: 12,
    aliases: ["wooden buckler", "buckler", "broquel", "broquel de madeira"],
  },
  chain_armor: {
    id: "chain_armor",
    name: "Chain Armor",
    namePt: "Cota de Malha",
    kind: "armor",
    defBonus: 4,
    value: 48,
    aliases: ["chain armor", "chain", "cota", "cota de malha", "malha"],
  },
  brass_shield: {
    id: "brass_shield",
    name: "Brass Shield",
    namePt: "Escudo de Latão",
    kind: "shield",
    defBonus: 3,
    value: 40,
    aliases: ["brass shield", "escudo de latao", "escudo de latão", "latao", "latão"],
  },
};

export const VOCATIONS: Record<VocationId, VocationDef> = {
  knight: {
    id: "knight",
    name: "Knight",
    namePt: "Cavaleiro",
    maxHp: 36,
    maxMana: 12,
    starterWeapon: ITEMS.wooden_club,
    starterGear: {
      head: ITEMS.leather_helmet,
      armor: ITEMS.leather_armor,
      legs: ITEMS.leather_legs,
      boots: ITEMS.leather_boots,
      shield: ITEMS.wooden_shield,
    },
    spriteColor: "#c0392b",
    accentColor: "#bdc3c7",
    summary: "High HP frontline tank. Whirlwind & Shield Block.",
    summaryPt: "Tanque com muita vida. Redemoinho e Bloqueio.",
    spells: [
      {
        id: "whirlwind",
        name: "Whirlwind",
        namePt: "Redemoinho",
        manaCost: 6,
        kind: "damage",
        minVal: 8,
        maxVal: 13,
        fxColor: "#e67e22",
        aliases: [
          "whirlwind",
          "redemoinho",
          "rede moinho",
          "redemoinhos",
          "roda moinho",
          "redemoinha",
          "girar",
          "exori",
        ],
      },
      {
        id: "shield_block",
        name: "Shield Block",
        namePt: "Bloqueio de Escudo",
        manaCost: 4,
        kind: "shield",
        minVal: 2,
        maxVal: 4,
        fxColor: "#3498db",
        aliases: [
          "shield block",
          "shield",
          "block",
          "escudo",
          "bloquear",
          "bloqueio",
          "bloqueio de escudo",
          "bloqueio escudo",
        ],
      },
    ],
  },
  paladin: {
    id: "paladin",
    name: "Paladin",
    namePt: "Paladino",
    maxHp: 28,
    maxMana: 20,
    starterWeapon: ITEMS.training_spear,
    starterGear: {
      head: ITEMS.leather_helmet,
      armor: ITEMS.leather_armor,
      legs: ITEMS.leather_legs,
      boots: ITEMS.leather_boots,
      shield: ITEMS.wooden_shield,
    },
    spriteColor: "#d4ac0d",
    accentColor: "#f7dc6f",
    summary: "Balanced hunter. Holy Bolt & Exura Light.",
    summaryPt: "Equilibrado. Raio Sagrado e Exura Light.",
    spells: [
      {
        id: "holy_bolt",
        name: "Holy Bolt",
        namePt: "Raio Sagrado",
        manaCost: 7,
        kind: "damage",
        minVal: 9,
        maxVal: 14,
        fxColor: "#f1c40f",
        aliases: ["holy bolt", "holy", "bolt", "raio sagrado", "sagrado", "exori san"],
      },
      {
        id: "exura_light",
        name: "Exura Light",
        namePt: "Exura Light",
        manaCost: 6,
        kind: "heal",
        minVal: 10,
        maxVal: 14,
        fxColor: "#2ecc71",
        aliases: ["exura light", "exura", "light", "curar", "heal", "cura"],
      },
    ],
  },
  sorcerer: {
    id: "sorcerer",
    name: "Sorcerer",
    namePt: "Feiticeiro",
    maxHp: 20,
    maxMana: 34,
    starterWeapon: ITEMS.apprentice_wand,
    starterGear: {
      head: ITEMS.mage_hat,
      armor: ITEMS.mage_robe,
      legs: ITEMS.cloth_legs,
      boots: ITEMS.cloth_boots,
      shield: ITEMS.wooden_buckler,
    },
    spriteColor: "#8e44ad",
    accentColor: "#e74c3c",
    summary: "Glass-cannon nuker. Fireball & Energy Beam.",
    summaryPt: "Alto dano mágico. Bola de Fogo e Raio de Energia.",
    spells: [
      {
        id: "fireball",
        name: "Fireball",
        namePt: "Bola de Fogo",
        manaCost: 8,
        kind: "damage",
        minVal: 11,
        maxVal: 17,
        fxColor: "#ff5722",
        aliases: ["fireball", "fire", "bola de fogo", "bola fogo", "boladefogo", "fogo", "exori flam"],
      },
      {
        id: "energy_beam",
        name: "Energy Beam",
        namePt: "Raio de Energia",
        manaCost: 12,
        kind: "damage",
        minVal: 16,
        maxVal: 23,
        fxColor: "#00bcd4",
        aliases: [
          "energy beam",
          "energy",
          "beam",
          "raio de energia",
          "raio energia",
          "raiodeenergia",
          "energia",
          "raio",
          "exevo vis lux",
        ],
      },
    ],
  },
  druid: {
    id: "druid",
    name: "Druid",
    namePt: "Druida",
    maxHp: 22,
    maxMana: 32,
    starterWeapon: ITEMS.snakebite_rod,
    starterGear: {
      head: ITEMS.mage_hat,
      armor: ITEMS.mage_robe,
      legs: ITEMS.cloth_legs,
      boots: ITEMS.cloth_boots,
      shield: ITEMS.wooden_buckler,
    },
    spriteColor: "#27ae60",
    accentColor: "#5dade2",
    summary: "Frost & healing specialist. Ice Strike & Exura Heal.",
    summaryPt: "Gelo e cura forte. Golpe de Gelo e Exura Heal.",
    spells: [
      {
        id: "ice_strike",
        name: "Ice Strike",
        namePt: "Golpe de Gelo",
        manaCost: 7,
        kind: "damage",
        minVal: 9,
        maxVal: 15,
        fxColor: "#5dade2",
        aliases: ["ice strike", "ice", "gelo", "golpe de gelo", "golpe gelo", "exori frigo"],
      },
      {
        id: "exura_heal",
        name: "Exura Heal",
        namePt: "Exura Heal",
        manaCost: 8,
        kind: "heal",
        minVal: 13,
        maxVal: 18,
        fxColor: "#2ecc71",
        aliases: ["exura heal", "exura", "heal", "curar", "cura"],
      },
    ],
  },
};

export const ALL_SPELLS = [
  ...VOCATIONS.knight.spells,
  ...VOCATIONS.paladin.spells,
  ...VOCATIONS.sorcerer.spells,
  ...VOCATIONS.druid.spells,
];

export const MONSTERS: Record<string, MonsterTemplate> = {
  rat: {
    id: "rat",
    name: "Rat",
    namePt: "Rato",
    zone: "meadows",
    maxHp: 12,
    minAtk: 2,
    maxAtk: 4,
    xp: 16,
    minGold: 5,
    maxGold: 10,
    bodyColor: "#8d6e63",
    eyeColor: "#ff5252",
    drops: [
      { itemId: "health_potion", chance: 0.25 },
      { itemId: "mana_potion", chance: 0.15 },
    ],
  },
  wolf: {
    id: "wolf",
    name: "Wolf",
    namePt: "Lobo",
    zone: "meadows",
    maxHp: 19,
    minAtk: 3,
    maxAtk: 6,
    xp: 26,
    minGold: 9,
    maxGold: 15,
    bodyColor: "#78909c",
    eyeColor: "#ffca28",
    drops: [
      { itemId: "health_potion", chance: 0.3 },
      { itemId: "iron_sword", chance: 0.22 },
      { itemId: "leather_boots", chance: 0.12 },
    ],
  },
  dwarf: {
    id: "dwarf",
    name: "Dwarf",
    namePt: "Anão",
    zone: "caves",
    maxHp: 28,
    minAtk: 5,
    maxAtk: 8,
    xp: 42,
    minGold: 15,
    maxGold: 24,
    bodyColor: "#a1887f",
    eyeColor: "#ffd54f",
    drops: [
      { itemId: "mana_potion", chance: 0.3 },
      { itemId: "iron_sword", chance: 0.25 },
      { itemId: "dwarf_ring", chance: 0.18 },
      { itemId: "chain_armor", chance: 0.12 },
    ],
  },
  dwarf_soldier: {
    id: "dwarf_soldier",
    name: "Dwarf Soldier",
    namePt: "Soldado Anão",
    zone: "caves",
    maxHp: 38,
    minAtk: 7,
    maxAtk: 11,
    xp: 62,
    minGold: 22,
    maxGold: 34,
    bodyColor: "#607d8b",
    eyeColor: "#ffab40",
    drops: [
      { itemId: "health_potion", chance: 0.35 },
      { itemId: "dwarven_axe", chance: 0.28 },
      { itemId: "runic_wand", chance: 0.24 },
      { itemId: "dwarf_ring", chance: 0.22 },
      { itemId: "brass_shield", chance: 0.16 },
      { itemId: "chain_armor", chance: 0.14 },
    ],
  },
  orc: {
    id: "orc",
    name: "Orc",
    namePt: "Orc",
    zone: "havoc",
    maxHp: 46,
    minAtk: 9,
    maxAtk: 14,
    xp: 85,
    minGold: 28,
    maxGold: 44,
    bodyColor: "#558b2f",
    eyeColor: "#ff1744",
    drops: [
      { itemId: "health_potion", chance: 0.4 },
      { itemId: "dwarven_axe", chance: 0.35 },
      { itemId: "runic_wand", chance: 0.3 },
    ],
  },
  giant_spider: {
    id: "giant_spider",
    name: "Giant Spider",
    namePt: "Aranha Gigante",
    zone: "havoc",
    maxHp: 64,
    minAtk: 13,
    maxAtk: 19,
    xp: 130,
    minGold: 45,
    maxGold: 70,
    bodyColor: "#37474f",
    eyeColor: "#ff1744",
    drops: [
      { itemId: "dwarven_axe", chance: 0.45 },
      { itemId: "runic_wand", chance: 0.45 },
      { itemId: "dwarf_ring", chance: 0.4 },
    ],
  },
};

export const MAP_W = 18;
export const MAP_H = 12;
export const TILE_PX = 32;

// Legend:
// C = cave_wall, f = cave_floor, T = torch
// g = grass, d = dirt, t = tree, W = water
// h = dark_grass, X = dead_tree
// # = wall, . = cobble, H = house, F = fountain, M = merchant, B = board
export const RAW_MAP: string[] = [
  "CCCCCCCCCggghhhhXh",
  "CTffffffCggghhhhhh",
  "CfffffffCggghXhhhh",
  "CffTffffCddghhhhhh",
  "CfffffffCgdghhhXhh",
  "CCCfffCCCgdghhhhhh",
  "###fffg###dghhhhhh",
  "#H....B..#dghXhhhh",
  "#...F....ddghhhhhh",
  "#..M.....#tghhhXhh",
  "#H.......#gghhhhhh",
  "##########gghhhhXh",
];

export function charToTile(ch: string): TileType {
  switch (ch) {
    case "C":
      return "cave_wall";
    case "f":
      return "cave_floor";
    case "T":
      return "torch";
    case "g":
      return "grass";
    case "d":
      return "dirt";
    case "t":
      return "tree";
    case "W":
      return "water";
    case "h":
      return "dark_grass";
    case "X":
      return "dead_tree";
    case "#":
      return "wall";
    case ".":
      return "cobble";
    case "H":
      return "house";
    case "F":
      return "fountain";
    case "M":
      return "merchant";
    case "B":
      return "board";
    default:
      return "grass";
  }
}

export const TILE_GRID: TileType[][] = RAW_MAP.map((row: string) =>
  row.split("").map((ch: string) => charToTile(ch)),
);

export const INITIAL_SPAWNS: { uid: string; templateId: string; x: number; y: number }[] = [
  { uid: "m1", templateId: "rat", x: 10, y: 7 },
  { uid: "m2", templateId: "rat", x: 11, y: 10 },
  { uid: "m3", templateId: "wolf", x: 10, y: 3 },
  { uid: "m4", templateId: "wolf", x: 11, y: 5 },
  { uid: "m5", templateId: "dwarf", x: 4, y: 4 },
  { uid: "m6", templateId: "dwarf", x: 2, y: 2 },
  { uid: "m7", templateId: "dwarf_soldier", x: 6, y: 1 },
  { uid: "m8", templateId: "orc", x: 13, y: 6 },
  { uid: "m9", templateId: "orc", x: 14, y: 2 },
  { uid: "m10", templateId: "giant_spider", x: 16, y: 8 },
];

export function createInitialMonsters(): MapMonster[] {
  return INITIAL_SPAWNS.map((s) => {
    const tpl = MONSTERS[s.templateId];
    return {
      uid: s.uid,
      templateId: s.templateId,
      x: s.x,
      y: s.y,
      hp: tpl.maxHp,
      maxHp: tpl.maxHp,
    };
  });
}

export function createInitialQuests(): QuestState[] {
  return [
    {
      id: "q_meadows",
      title: "Hunt 3 Rats or Wolves in Green Meadows",
      titlePt: "Caçar 3 Ratos ou Lobos nos Campos Verdes",
      targetIds: ["rat", "wolf"],
      required: 3,
      progress: 0,
      rewardGold: 25,
      rewardXp: 35,
      completed: false,
    },
    {
      id: "q_caves",
      title: "Defeat 2 Dwarves in Dwarf Caves",
      titlePt: "Derrotar 2 Anões nas Cavernas",
      targetIds: ["dwarf", "dwarf_soldier"],
      required: 2,
      progress: 0,
      rewardGold: 45,
      rewardXp: 60,
      completed: false,
    },
    {
      id: "q_havoc",
      title: "Slay 1 Orc or Giant Spider in Plains of Havoc",
      titlePt: "Abater 1 Orc ou Aranha Gigante nas Planícies do Caos",
      targetIds: ["orc", "giant_spider"],
      required: 1,
      progress: 0,
      rewardGold: 75,
      rewardXp: 100,
      completed: false,
    },
  ];
}
