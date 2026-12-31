import { DEPTHS, TREASURES } from "./depths";
import { ring, wear, weapon } from "./craftItems";
import type { DamageElement, ItemDef, ItemPalette, PerkKind, WeaponFamily } from "../types";

/**
 * The big wardrobe: sets, weapons, shields, rings and amulets for every stretch of the road. All
 * names and looks are ours. Where each piece comes from is worked out by `player/itemSources.ts`
 * from the recipes, the quests and the monsters, so there is no second list to keep in step.
 */
type Names = [en: string, pt: string];
type Resist = Partial<Record<DamageElement, number>>;
type Make = NonNullable<ItemDef["make"]>;
type Slot = "helmet" | "armor" | "legs" | "boots";
const p = (primary: string, secondary: string, accent: string): ItemPalette => ({ primary, secondary, accent });

/** What a set gives at its level: guard and power for head, body, legs and feet. */
interface Tier { level: number; guard: Record<Make, [number, number, number, number]>; power: [number, number, number, number]; magic: [number, number, number, number]; mana: [number, number, number, number] }
const TIERS = {
  wayfarer: { level: 4, guard: { plate: [3, 5, 4, 2], leather: [2, 4, 3, 2], cloth: [1, 2, 2, 1] }, power: [6, 8, 7, 5], magic: [1, 1, 1, 0], mana: [0, 1, 0, 0] },
  tenth: { level: 10, guard: { plate: [8, 15, 10, 7], leather: [7, 13, 9, 6], cloth: [4, 7, 5, 3] }, power: [24, 31, 24, 21], magic: [3, 4, 3, 2], mana: [1, 1, 0, 1] },
  reef: { level: 20, guard: { plate: [12, 21, 14, 9], leather: [11, 18, 12, 8], cloth: [6, 10, 7, 4] }, power: [33, 42, 32, 28], magic: [4, 5, 3, 2], mana: [2, 2, 0, 1] },
  zenith: { level: 27, guard: { plate: [16, 26, 17, 12], leather: [14, 23, 15, 11], cloth: [8, 13, 9, 6] }, power: [42, 54, 40, 35], magic: [5, 7, 4, 3], mana: [2, 3, 1, 1] },
  sunken: { level: 16, guard: { plate: [10, 18, 12, 8], leather: [9, 15, 11, 7], cloth: [5, 9, 6, 4] }, power: [29, 37, 28, 25], magic: [4, 5, 3, 2], mana: [1, 2, 0, 1] },
  recalled: { level: 30, guard: { plate: [18, 28, 19, 13], leather: [15, 25, 17, 12], cloth: [9, 14, 10, 7] }, power: [46, 59, 44, 38], magic: [5, 8, 5, 3], mana: [2, 3, 1, 1] },
} satisfies Record<string, Tier>;
const SLOTS: Slot[] = ["helmet", "armor", "legs", "boots"];
const WEIGHTS: Record<Make, [number, number, number, number]> = { plate: [28, 105, 55, 24], leather: [9, 40, 20, 10], cloth: [9, 22, 14, 8] };

function piece(id: string, names: Names, tier: Tier, make: Make, slot: Slot, palette: ItemPalette, resist?: Resist): [string, ItemDef] {
  const i = SLOTS.indexOf(slot);
  const cloth = make === "cloth";
  const shape = cloth && slot === "helmet" ? "hat" : cloth && slot === "armor" ? "robe" : slot;
  const [key, item] = wear(id, names, slot, tier.guard[make][i], WEIGHTS[make][i], palette, tier.power[i], {
    minLevel: tier.level, make, value: 40 + tier.level * 28, ...(resist ? { resist } : {}),
    ...(cloth && tier.magic[i] ? { magicLevel: tier.magic[i] } : {}), ...(cloth && tier.mana[i] ? { manaRegen: tier.mana[i] } : {}),
  }, shape);
  return [key, { ...item, visual: { shape, palette, ...(make === "plate" ? { finish: "metal" as const } : {}) } }];
}
const set = (ids: (string | null)[], names: Names[], tier: Tier, make: Make, palette: ItemPalette, resist?: Resist): [string, ItemDef][] =>
  ids.flatMap((id, i) => (id ? [piece(id, names[i], tier, make, SLOTS[i], palette, resist)] : []));

type Hit = [min: number, max: number, attack: number];
/** One weapon of each family, all worth the same at their level. An axe swings wider than a sword, and a
 * spear hits harder than a bow because it opens the fight closer. */
function arsenal(prefix: string, level: number, names: Record<WeaponFamily, Names>, blade: Hit, magic: Hit, [wand, rod]: [number, number], club: { hit: Hit; stun: number }, defense: number, palette: ItemPalette, elements: Partial<Record<WeaponFamily, DamageElement>> = {}): Record<WeaponFamily, [string, ItemDef]> {
  const [min, max, atk] = blade;
  const of = (family: WeaponFamily) => (elements[family] ? { element: elements[family] } : {});
  const wide = Math.max(2, Math.round(max * 0.09));
  return {
    sword: weapon(`${prefix}_sword`, names.sword, level, "sword", "knight", blade, palette, { defense, weight: 44, ...of("sword") }),
    axe: weapon(`${prefix}_axe`, names.axe, level, "axe", "knight", [min - wide, max + wide, atk], palette, { defense: Math.max(4, defense - 3), weight: 46, ...of("axe") }),
    club: weapon(`${prefix}_mace`, names.club, level, "club", "knight", club.hit, palette, { defense: defense + 2, stun: club.stun, weight: 44, ...of("club") }),
    bow: weapon(`${prefix}_bow`, names.bow, level, "bow", "archer", [min, max + 1, atk], palette, { range: 6, ...of("bow") }),
    spear: weapon(`${prefix}_spear`, names.spear, level, "spear", "archer", [Math.round(min * 1.05), Math.round(max * 1.05), Math.round(atk * 1.05)], palette, { range: 5, weight: 22, ...of("spear") }),
    dagger: weapon(`${prefix}_dagger`, names.dagger, level, "dagger", "archer", [min, max + 1, atk], palette, { weight: 12, ...of("dagger") }),
    wand: weapon(`${prefix}_wand`, names.wand, level, "wand", "mage", magic, palette, { range: 3, element: elements.wand ?? "energy", spellBonus: wand }),
    rod: weapon(`${prefix}_rod`, names.rod, level, "rod", "healer", magic, palette, { range: 3, element: elements.rod ?? "holy", spellBonus: rod }),
  };
}

/** A charm on the neck: it gives a little strength and holds back part of the magic of monsters. */
function amulet(id: string, [name, namePt]: Names, minLevel: number, power: number, resist: Resist, palette: ItemPalette): [string, ItemDef] {
  return [id, { id, name, namePt, kind: "amulet", weight: 1, power, resist, minLevel, visual: { shape: "amulet", palette }, value: 60 + minLevel * 22, aliases: [name.toLowerCase(), namePt.toLowerCase()] }];
}
/** An amulet that also gives something of its own. */
const gifted = ([id, item]: [string, ItemDef], ...gifts: [PerkKind, number][]): [string, ItemDef] => [id, { ...item, gifts: gifts.map(([kind, value]) => ({ kind, value })) }];
const everything = (share: number): Resist => ({ fire: share, ice: share, energy: share, earth: share, death: share });

const WAY = p("#8a7a5a", "#4a3c2c", "#e8d8a8");
const WAY_CLOTH = p("#a89468", "#5a4a34", "#7fd8b0");
const TIDE_CLOTH = p("#4aa8c0", "#24506a", "#ffd8c8");
const BASALT = p("#5a5f6e", "#2e313c", "#ff9a5a");
const TALON = p("#8a5a34", "#4a2e1c", "#f0d08a");
const VESPER = p("#5a4a9a", "#2c2454", "#ffc06a");
const TIDE = p("#3a8f9a", "#1c4a58", "#e8fff6");
const METEOR = p("#4a4458", "#221e2e", "#ff6a3c");
const NIGHT = p("#2e3a5a", "#161c30", "#7fd8ff");
const STAR = p("#3a2f7a", "#1a1444", "#fff0a8");
const TURNED = p("#7a4ab8", "#2a1450", "#ffe0ff");
const VEIN = p("#6a3428", "#2a1614", "#ffa03a");
const CINDER_CLOTH = p("#a8482c", "#3a1c1c", "#ffd87a");
const RIB = p("#e0d4b4", "#7a6a4a", "#5affd0");
const AMBER = p("#c87a24", "#4a2a14", "#ffe9a0");
const LINEN = p("#e8e8f4", "#6a6a94", "#ff5a7a");
const DAWN = p("#2a1e34", "#120c1a", "#ff4d8a");

export const WAYFARER_ARMS = arsenal("wayfarer", 5, {
  sword: ["Wayfarer Sword", "Espada do Andarilho"], axe: ["Wayfarer Axe", "Machado do Andarilho"], club: ["Wayfarer Mace", "Maça do Andarilho"], bow: ["Wayfarer Bow", "Arco do Andarilho"],
  spear: ["Wayfarer Spear", "Lança do Andarilho"], dagger: ["Wayfarer Knife", "Faca do Andarilho"], wand: ["Wayfarer Wand", "Varinha do Andarilho"], rod: ["Wayfarer Rod", "Cajado do Andarilho"],
}, [13, 19, 23], [11, 20, 16], [5, 6], { hit: [6, 9, 9], stun: 20 }, 10, WAY);
const TIDAL = arsenal("tidal", 20, {
  sword: ["Tidal Blade", "Lâmina da Maré"], axe: ["Tidal Axe", "Machado da Maré"], club: ["Tidal Mace", "Maça da Maré"], bow: ["Tidal Bow", "Arco da Maré"],
  spear: ["Tidal Spear", "Lança da Maré"], dagger: ["Tidal Dagger", "Adaga da Maré"], wand: ["Tidal Wand", "Varinha da Maré"], rod: ["Tidal Rod", "Cajado da Maré"],
}, [35, 47, 58], [32, 52, 41], [20, 24], { hit: [16, 22, 25], stun: 35 }, 15, TIDE, { sword: "ice", axe: "ice", club: "ice", bow: "ice", spear: "ice", dagger: "ice", wand: "ice", rod: "ice" });
export const DAWN_ARMS = arsenal("dawn", 28, {
  sword: ["Black Dawn Sword", "Espada da Aurora Negra"], axe: ["Black Dawn Axe", "Machado da Aurora Negra"], club: ["Black Dawn Mace", "Maça da Aurora Negra"], bow: ["Black Dawn Bow", "Arco da Aurora Negra"],
  spear: ["Black Dawn Spear", "Lança da Aurora Negra"], dagger: ["Black Dawn Dagger", "Adaga da Aurora Negra"], wand: ["Black Dawn Wand", "Varinha da Aurora Negra"], rod: ["Black Dawn Rod", "Cajado da Aurora Negra"],
}, [43, 57, 70], [39, 63, 50], [25, 30], { hit: [19, 27, 30], stun: 38 }, 18, DAWN);

/** Struck on the fallen sun: the step between the ancient weapons and those of the dry sea. */
export const VEIN_ARMS = arsenal("vein", 17, {
  sword: ["Vein Sword", "Espada da Veia"], axe: ["Vein Axe", "Machado da Veia"], club: ["Vein Mace", "Maça da Veia"], bow: ["Vein Bow", "Arco da Veia"],
  spear: ["Vein Spear", "Lança da Veia"], dagger: ["Vein Dagger", "Adaga da Veia"], wand: ["Vein Wand", "Varinha da Veia"], rod: ["Vein Rod", "Cajado da Veia"],
}, [33, 44, 55], [30, 49, 38], [18, 22], { hit: [14, 20, 23], stun: 34 }, 14, VEIN, { sword: "fire", axe: "fire", club: "fire", bow: "fire", spear: "fire", dagger: "fire", wand: "fire", rod: "fire" });

/** What the turned world makes of a weapon: the best there is, and only echoes carry it. */
export const TURNED_ARMS = arsenal("turned", 30, {
  sword: ["Turned Blade", "Lâmina do Avesso"], axe: ["Turned Axe", "Machado do Avesso"], club: ["Turned Mace", "Maça do Avesso"], bow: ["Turned Bow", "Arco do Avesso"],
  spear: ["Turned Spear", "Lança do Avesso"], dagger: ["Turned Dagger", "Adaga do Avesso"], wand: ["Turned Wand", "Varinha do Avesso"], rod: ["Turned Rod", "Cajado do Avesso"],
}, [46, 61, 75], [42, 67, 54], [27, 32], { hit: [20, 29, 32], stun: 40 }, 19, TURNED);

/** The gifts of the road: whoever helps the valley is dressed for their own class. */
export const WAYFARER: Record<Make, Record<Slot, string>> = {
  plate: { helmet: "wayfarer_helm", armor: "wayfarer_mail", legs: "wayfarer_greaves", boots: "wayfarer_boots" },
  leather: { helmet: "wayfarer_hood", armor: "wayfarer_coat", legs: "wayfarer_trousers", boots: "wayfarer_shoes" },
  cloth: { helmet: "wayfarer_hat", armor: "wayfarer_robe", legs: "wayfarer_skirt", boots: "wayfarer_sandals" },
};

const { sword: tidalSword, ...tidalRest } = TIDAL;

export const REALM_ITEMS: Record<string, ItemDef> = Object.fromEntries([
  // Quests: the first full set, and a weapon to go with it.
  ...set(Object.values(WAYFARER.plate), [["Wayfarer Helm", "Elmo do Andarilho"], ["Wayfarer Mail", "Cota do Andarilho"], ["Wayfarer Greaves", "Grevas do Andarilho"], ["Wayfarer Boots", "Botas do Andarilho"]], TIERS.wayfarer, "plate", WAY),
  ...set(Object.values(WAYFARER.leather), [["Wayfarer Hood", "Capuz do Andarilho"], ["Wayfarer Coat", "Casaco do Andarilho"], ["Wayfarer Trousers", "Calça do Andarilho"], ["Wayfarer Shoes", "Sapatos do Andarilho"]], TIERS.wayfarer, "leather", WAY),
  ...set(Object.values(WAYFARER.cloth), [["Wayfarer Hat", "Chapéu do Andarilho"], ["Wayfarer Robe", "Manto do Andarilho"], ["Wayfarer Skirt", "Saiote do Andarilho"], ["Wayfarer Sandals", "Sandálias do Andarilho"]], TIERS.wayfarer, "cloth", WAY_CLOTH),
  ...Object.values(WAYFARER_ARMS),

  // Workshop, level 10: each make holds back one element.
  ...set(["basalt_helmet", "basalt_armor", "basalt_legs", "basalt_boots"], [["Basalt Helm", "Elmo de Basalto"], ["Basalt Plate", "Peitoral de Basalto"], ["Basalt Greaves", "Grevas de Basalto"], ["Basalt Boots", "Botas de Basalto"]], TIERS.tenth, "plate", BASALT, { fire: 3 }),
  ...set(["talon_hood", "talon_coat", "talon_legs", "talon_boots"], [["Talon Hood", "Capuz da Rapina"], ["Talon Coat", "Casaco da Rapina"], ["Talon Trousers", "Calça da Rapina"], ["Talon Boots", "Botas da Rapina"]], TIERS.tenth, "leather", TALON, { earth: 3 }),
  ...set(["vesper_hat", "vesper_robe", "vesper_legs", "vesper_boots"], [["Vesper Hat", "Chapéu da Vigília"], ["Vesper Robe", "Manto da Vigília"], ["Vesper Trousers", "Calça da Vigília"], ["Vesper Slippers", "Sapatos da Vigília"]], TIERS.tenth, "cloth", VESPER, { death: 3 }),
  wear("basalt_shield", ["Basalt Shield", "Escudo de Basalto"], "shield", 11, 76, BASALT, 18, { minLevel: 10, resist: { fire: 4 }, value: 320 }),

  // Axes and spears the workshop was missing.
  weapon("wolf_axe", ["Wolfbone Axe", "Machado de Osso"], 3, "axe", "knight", [7, 16, 20], p("#c9c2b2", "#6b4630", "#e8c9a0"), { defense: 7, weight: 38 }),
  weapon("orc_axe", ["Orc Splitter", "Rachador Orc"], 7, "axe", "knight", [16, 29, 32], p("#8fa06a", "#4a3a2c", "#efe3c4"), { defense: 8, weight: 44 }),
  weapon("lord_axe", ["Warlord Axe", "Machado do Senhor da Guerra"], 11, "axe", "knight", [21, 38, 42], p("#d8574a", "#5a2024", "#ffcf5a"), { defense: 9, weight: 46 }),
  weapon("ancient_axe", ["Ancient Axe", "Machado Ancestral"], 14, "axe", "knight", [27, 46, 52], p("#3fb58a", "#17463c", "#ffe27a"), { defense: 11, weight: 46 }),
  weapon("eclipse_axe", ["Eclipse Axe", "Machado do Eclipse"], 24, "axe", "knight", [34, 57, 64], p("#2e2850", "#14102a", "#ffb03a"), { defense: 13, weight: 46 }),
  weapon("wolf_spear", ["Wolfbone Spear", "Lança de Osso"], 3, "spear", "archer", [9, 15, 20], p("#c9c2b2", "#6b4630", "#e8c9a0"), { range: 5, weight: 18 }),
  weapon("widow_spear", ["Widow Lance", "Lança da Viúva"], 7, "spear", "archer", [22, 31, 37], p("#7d6bc4", "#3a2c5e", "#dcd8ee"), { range: 5, weight: 20 }),
  weapon("lord_spear", ["Warlord Spear", "Lança do Senhor da Guerra"], 11, "spear", "archer", [26, 37, 44], p("#d8574a", "#5a2024", "#ffcf5a"), { range: 5, weight: 22 }),
  weapon("ancient_spear", ["Ancient Spear", "Lança Ancestral"], 14, "spear", "archer", [32, 45, 55], p("#3fb58a", "#17463c", "#ffe27a"), { range: 5, weight: 22 }),
  weapon("eclipse_pike", ["Eclipse Pike", "Pique do Eclipse"], 24, "spear", "archer", [41, 56, 67], p("#2e2850", "#14102a", "#ffb03a"), { range: 5, weight: 22 }),

  // Rare finds of the dry reef and the glass garden. The coral helm and the pearl hat finish the sets.
  ...set([null, "reef_mail", "reef_greaves", "reef_boots"], [["", ""], ["Tidewatch Mail", "Cota da Maré"], ["Tidewatch Greaves", "Grevas da Maré"], ["Tidewatch Boots", "Botas da Maré"]], TIERS.reef, "plate", TIDE, { ice: 4 }),
  ...set(["reef_hood", "reef_coat", "reef_legs", "reef_shoes"], [["Tidewatch Hood", "Capuz da Maré"], ["Tidewatch Coat", "Casaco da Maré"], ["Tidewatch Trousers", "Calça da Maré"], ["Tidewatch Shoes", "Sapatos da Maré"]], TIERS.reef, "leather", TIDE, { ice: 4 }),
  ...set([null, "reef_robe", "reef_trousers", "reef_slippers"], [["", ""], ["Tidewatch Robe", "Manto da Maré"], ["Tidewatch Skirt", "Saiote da Maré"], ["Tidewatch Slippers", "Sandálias da Maré"]], TIERS.reef, "cloth", TIDE_CLOTH, { ice: 4 }),
  ...Object.values(tidalRest),
  ["tidal_blade", { ...tidalSword[1], id: "tidal_blade" }],
  wear("reef_shield", ["Reef Shield", "Escudo do Recife"], "shield", 15, 80, TIDE, 28, { minLevel: 20, thorns: 13, resist: { ice: 6 }, value: 700 }, "thorn_shield"),

  // The last work of the forge.
  ...set(["meteor_helmet", "meteor_armor", "meteor_legs", "meteor_boots"], [["Meteor Helm", "Elmo de Meteoro"], ["Meteor Plate", "Peitoral de Meteoro"], ["Meteor Greaves", "Grevas de Meteoro"], ["Meteor Boots", "Botas de Meteoro"]], TIERS.zenith, "plate", METEOR, { death: 4, energy: 4 }),
  ...set(["nightfall_hood", "nightfall_coat", "nightfall_legs", "nightfall_boots"], [["Nightfall Hood", "Capuz do Anoitecer"], ["Nightfall Coat", "Casaco do Anoitecer"], ["Nightfall Trousers", "Calça do Anoitecer"], ["Nightfall Boots", "Botas do Anoitecer"]], TIERS.zenith, "leather", NIGHT, { death: 4, energy: 4 }),
  ...set(["starwoven_hat", "starwoven_robe", "starwoven_legs", "starwoven_boots"], [["Starwoven Hat", "Chapéu Constelar"], ["Starwoven Robe", "Manto Constelar"], ["Starwoven Trousers", "Calça Constelar"], ["Starwoven Shoes", "Sapatos Constelares"]], TIERS.zenith, "cloth", STAR, { death: 4, energy: 4 }),
  wear("meteor_shield", ["Meteor Aegis", "Égide de Meteoro"], "shield", 19, 82, METEOR, 36, { minLevel: 27, resist: { death: 6, energy: 6 }, value: 900 }),
  ...Object.values(DAWN_ARMS),
  ...Object.values(TURNED_ARMS),
  ring("dawn_ring", ["Black Dawn Ring", "Anel da Aurora Negra"], 28, 12, 46, DAWN),

  // Amulets. Five from the workshop, one for each element; the others are found or earned.
  amulet("ember_charm", ["Ember Charm", "Amuleto da Brasa"], 8, 8, { fire: 12 }, p("#d8572a", "#6a4428", "#ffe27a")),
  amulet("frost_charm", ["Frost Charm", "Amuleto da Geada"], 8, 8, { ice: 12 }, p("#6ac4f0", "#4a5a7a", "#ffffff")),
  amulet("storm_charm", ["Storm Charm", "Amuleto da Tempestade"], 8, 8, { energy: 12 }, p("#a06af0", "#4a3a6a", "#fff0a8")),
  amulet("grove_charm", ["Grove Charm", "Amuleto do Bosque"], 8, 8, { earth: 12 }, p("#6fae4a", "#5e4028", "#eaffb0")),
  amulet("grave_charm", ["Grave Charm", "Amuleto do Túmulo"], 8, 8, { death: 12 }, p("#8a4a7a", "#3a3448", "#ffc0ec")),
  amulet("lamp_amulet", ["King's Lamp", "Lamparina do Rei"], 11, 13, { death: 10 }, p("#e0a83a", "#6a4a1c", "#fff6c8")),
  amulet("bull_amulet", ["Amulet of the Bull", "Amuleto do Touro"], 12, 14, { earth: 14 }, p("#c98a3a", "#5a3018", "#ffd84a")),
  ring("horn_ring", ["Horn Ring", "Anel de Chifre"], 14, 9, 24, p("#e8d8a8", "#7a4f33", "#c03c30")),
  ring("four_ring", ["Ring of the Four", "Anel dos Quatro"], 11, 8, 20, p("#8fd8c8", "#3a5a60", "#fff6c8")),
  amulet("dragon_tear", ["Dragon Tear", "Lágrima de Dragão"], 14, 16, { fire: 18 }, p("#e8364a", "#e0a83a", "#ffd0a0")),
  amulet("prism_amulet", ["Prism Amulet", "Amuleto do Prisma"], 18, 19, everything(7), p("#eaffff", "#8a7ad8", "#ff9ec7")),
  amulet("eclipse_eye", ["Eclipse Eye", "Olho do Eclipse"], 20, 22, { death: 15, energy: 8 }, p("#1f1a36", "#6a5aa8", "#ffb03a")),
  amulet("tide_amulet", ["Dry Sea Shell", "Concha do Mar Seco"], 20, 22, { ice: 15, earth: 8 }, p("#f0c8b8", "#3a8f9a", "#ffffff")),
  ring("turned_ring", ["Ring Said Aloud", "Anel Dito em Voz Alta"], 28, 14, 48, p("#ffd84a", "#7a4ab8", "#ffffff")),
  ring("fifth_isle_band", ["Band of the Fifth Isle", "Argola da Quinta Ilha"], 28, 15, 44, p("#a86ac0", "#4a2a6a", "#ffb0a0")),
  ring("oathless_nose_ring", ["Oathless Nose Ring", "Argola sem Juramento"], 29, 16, 40, p("#ffd0a0", "#8a3a7a", "#ffffa0")),
  amulet("ember_promise", ["Ember's Promise", "Promessa de Brasa"], 30, 35, { fire: 22, death: 14, energy: 10 }, p("#ff8a3a", "#6a2a8a", "#ffe08a")),
  amulet("noon_amulet", ["Noon", "Meio-Dia"], 30, 35, { death: 22, ice: 14, earth: 10 }, p("#ffd070", "#b8782a", "#ffffff")),
  amulet("nameless_seal", ["Nameless Seal", "Selo Sem Nome"], 30, 34, everything(12), p("#3a2a52", "#e0a83a", "#ffd84a")),

  // The keys of the dungeons, and what each of them hides (depths.ts).
  ...DEPTHS.map(({ id, key }): [string, ItemDef] => [`${id}_key`, { id: `${id}_key`, name: key.names[1], namePt: key.names[0], kind: "consumable", weight: 1, visual: { shape: "key", palette: p(...key.palette), finish: "metal" }, value: key.value, aliases: [key.names[1].toLowerCase(), key.names[0].toLowerCase()] }]),
  ...TREASURES.map(({ level, ...treasure }): [string, ItemDef] => { const [id, item] = amulet(treasure.id, [treasure.names[1], treasure.names[0]], level, treasure.power, treasure.resist, p(...treasure.palette)); return [id, { ...item, gifts: treasure.gifts.map(([kind, value]) => ({ kind: kind as PerkKind, value })) }]; }),

  // What only one creature carries.
  weapon("thistle_sling", ["Thistle Bow", "Arco de Cardo"], 3, "bow", "archer", [8, 13, 14], p("#8a5a9a", "#5e4028", "#ffe27a"), { range: 5, element: "earth" }),
  wear("ditch_buckler", ["Pincer Shield", "Escudo de Pinça"], "shield", 4, 30, p("#a8543a", "#5a2a20", "#fff0a8"), 4, { minLevel: 3 }),
  wear("mole_mitts", ["Mole Boots", "Botas da Toupeira"], "boots", 4, 10, p("#6a5a50", "#3a302a", "#ff9a8a"), 8, { minLevel: 5, make: "leather" }),
  weapon("candle_rod", ["Candle Rod", "Cajado da Vela"], 6, "rod", "healer", [14, 25, 21], p("#7fd8b0", "#5a4a3a", "#ffffff"), { range: 3, element: "fire", spellBonus: 9 }),
  wear("rust_cloak", ["Rust Coat", "Casaco Ferrugem"], "armor", 9, 36, p("#b8683a", "#5a3020", "#5affc8"), 18, { minLevel: 7, make: "leather" }),
  wear("drum_shield", ["War Drum Shield", "Escudo Tambor"], "shield", 11, 58, p("#a8713f", "#6f8a3a", "#ffe9c8"), 16, { minLevel: 9 }),
  weapon("keg_axe", ["Fuse Axe", "Machado do Pavio"], 10, "axe", "knight", [19, 36, 40], p("#8a5a30", "#3a2a24", "#ff5a2c"), { defense: 8, element: "fire", weight: 44 }),
  weapon("ray_dagger", ["Dune Sting", "Ferrão da Duna"], 11, "dagger", "archer", [25, 35, 42], p("#d8b070", "#6a5030", "#3fe0d0"), { element: "earth", weight: 11 }),
  weapon("choir_wand", ["Choir Wand", "Varinha do Coro"], 11, "wand", "mage", [22, 36, 28], p("#c8b8d8", "#5a4a6a", "#ff4d5e"), { range: 3, element: "death", spellBonus: 13 }),
  wear("toll_belt_legs", ["Toll Ogre Greaves", "Grevas do Pedágio"], "legs", 11, 66, p("#7a8a9a", "#3f4a58", "#ffd84a"), 25, { minLevel: 12, make: "plate" }),
  wear("coral_helm", ["Coral Helm", "Elmo de Coral"], "helmet", 12, 28, p("#e07a6a", "#7a3040", "#8ff0ff"), 33, { minLevel: 19, make: "plate", resist: { ice: 5 } }),
  ring("sunken_ring", ["Sunken Ring", "Anel Afundado"], 20, 11, 36, p("#4a9a8a", "#1f4a44", "#ffe27a")),
  weapon("serpent_spear", ["Brine Spear", "Lança de Salmoura"], 21, "spear", "archer", [38, 52, 63], p("#3a7ac8", "#1f3a6a", "#ffb03a"), { range: 5, element: "ice", weight: 22 }),
  wear("pearl_hat", ["Pearl Hat", "Chapéu de Pérolas"], "helmet", 6, 9, p("#e8e0f0", "#b62b79", "#ffffff"), 34, { minLevel: 21, magicLevel: 4, manaRegen: 2, resist: { death: 5 } }, "hat"),
  weapon("antler_bow", ["Antler Bow", "Arco de Galhada"], 22, "bow", "archer", [37, 51, 61], p("#a8e8f0", "#4a8a9a", "#ff7ad8"), { range: 6, element: "energy" }),
  ring("twin_ring", ["Twin Ring", "Anel Gêmeo"], 23, 14, 38, p("#b8b8d0", "#5a5a7a", "#ff5a6a")),
  weapon("gardener_rod", ["Pruning Rod", "Cajado da Poda"], 24, "rod", "healer", [35, 58, 46], p("#5a7a3a", "#2e3a1c", "#ff8fa8"), { range: 3, element: "earth", spellBonus: 27 }),
  wear("moth_robe", ["Sun Dust Robe", "Manto de Pó Solar"], "armor", 11, 22, p("#ffb83a", "#8a4a1c", "#ffffff"), 47, { minLevel: 24, magicLevel: 6, manaRegen: 3, resist: { fire: 7 } }, "robe"),
  wear("hourglass_boots", ["Hourglass Boots", "Botas da Ampulheta"], "boots", 11, 24, p("#d8a858", "#6a4a28", "#8fe3ff"), 33, { minLevel: 25, make: "plate", resist: { ice: 5 } }),
  wear("void_hood", ["Void Hood", "Capuz do Vazio"], "helmet", 14, 9, p("#3a3060", "#1a1430", "#b06aff"), 41, { minLevel: 26, make: "leather", resist: { death: 7 } }),
  wear("sentinel_shield", ["Half Sentinel", "Meia Sentinela"], "shield", 18, 84, p("#7a7488", "#3a3648", "#ff8a3c"), 35, { minLevel: 27, thorns: 14 }),
  weapon("starless_wand", ["Starless Wand", "Varinha Sem Estrelas"], 28, "wand", "mage", [39, 62, 50], p("#24204a", "#6a5aa8", "#fff0a8"), { range: 3, element: "death", spellBonus: 26 }),
  wear("confessor_legs", ["Confessor Trousers", "Calça do Confessor"], "legs", 9, 14, p("#5a2a3a", "#2a121c", "#eaffd0"), 41, { minLevel: 28, magicLevel: 5, manaRegen: 1, make: "cloth", resist: { death: 6 } }),
  // Three sets for the long stretch between ten and twenty, from the veins under the Crater.
  ...set(["vein_helm", "vein_plate", "vein_greaves", "vein_boots"], [["Vein Helm", "Elmo da Veia"], ["Vein Plate", "Peitoral da Veia"], ["Vein Greaves", "Grevas da Veia"], ["Vein Boots", "Botas da Veia"]], TIERS.sunken, "plate", VEIN, { fire: 4 }),
  ...set(["soot_hood", "soot_coat", "soot_legs", "soot_shoes"], [["Soot Hood", "Capuz de Fuligem"], ["Soot Coat", "Casaco de Fuligem"], ["Soot Trousers", "Calça de Fuligem"], ["Soot Shoes", "Sapatos de Fuligem"]], TIERS.sunken, "leather", p("#4a3a38", "#1e1616", "#ff8a3a"), { fire: 4 }),
  ...set(["kiln_hat", "kiln_robe", "kiln_skirt", "kiln_slippers"], [["Kiln Hat", "Chapéu da Fornalha"], ["Kiln Robe", "Manto da Fornalha"], ["Kiln Skirt", "Saiote da Fornalha"], ["Kiln Slippers", "Sandálias da Fornalha"]], TIERS.sunken, "cloth", CINDER_CLOTH, { fire: 4 }),
  ...Object.values(VEIN_ARMS),
  // And the last three, from the isle that came back.
  ...set(["rib_helm", "rib_plate", "rib_greaves", "rib_boots"], [["Giant's Brow", "Fronte do Gigante"], ["Giant's Ribs", "Costelas do Gigante"], ["Giant's Shins", "Canelas do Gigante"], ["Giant's Heels", "Calcanhares do Gigante"]], TIERS.recalled, "plate", RIB, { death: 5, earth: 5 }),
  ...set(["amber_hood", "amber_coat", "amber_legs", "amber_boots"], [["Amber Hood", "Capuz de Âmbar"], ["Amber Coat", "Casaco de Âmbar"], ["Amber Trousers", "Calça de Âmbar"], ["Amber Boots", "Botas de Âmbar"]], TIERS.recalled, "leather", AMBER, { earth: 5, energy: 5 }),
  ...set(["named_hat", "named_robe", "named_skirt", "named_slippers"], [["Hat of the 412", "Chapéu dos 412"], ["Robe of the 412", "Manto dos 412"], ["Skirt of the 412", "Saiote dos 412"], ["Slippers of the 412", "Sandálias dos 412"]], TIERS.recalled, "cloth", LINEN, { death: 5, energy: 5 }),
  // What each creature of the halls below and of the fifth isle carries, and nobody else.
  weapon("sting_dagger", ["Drone Sting", "Ferrão do Zangão"], 7, "dagger", "archer", [20, 29, 35], p("#ffb82a", "#3a2408", "#fff0a8"), { element: "earth", weight: 9 }),
  wear("wax_shield", ["Wax Shield", "Escudo de Cera"], "shield", 9, 40, p("#f0c860", "#8a5210", "#fff6d0"), 13, { minLevel: 8 }),
  wear("royal_silk", ["Royal Silk", "Seda Real"], "armor", 7, 18, p("#fff0c8", "#c8862a", "#ff8a5a"), 25, { minLevel: 9, magicLevel: 3, manaRegen: 1 }, "robe"),
  wear("jade_leap", ["Jade Leapers", "Botas do Salto de Jade"], "boots", 7, 12, p("#4ac890", "#1c5a40", "#fff0a0"), 21, { minLevel: 10, make: "leather", resist: { ice: 4 } }),
  weapon("eel_wand", ["Mirror Eel Wand", "Varinha da Enguia"], 11, "wand", "mage", [23, 38, 29], p("#c8dce8", "#3a5a7a", "#5ad0ff"), { range: 3, element: "energy", spellBonus: 14 }),
  weapon("bucket_mace", ["Somebody's Bucket", "Balde de Alguém"], 12, "club", "knight", [12, 17, 19], p("#6a90a0", "#4a3a2c", "#c8f0ff"), { defense: 14, element: "ice", stun: 33, weight: 42 }),
  wear("pincer_shield", ["Glowing Pincer", "Pinça em Brasa"], "shield", 14, 78, p("#5a2e28", "#ff7a2c", "#ffe08a"), 23, { minLevel: 16, thorns: 10, resist: { fire: 5 } }),
  ring("sunrise_ring", ["Drop of Sun", "Gota de Sol"], 17, 10, 30, p("#ff7a1c", "#5a2010", "#fff0a0")),
  weapon("quench_hammer", ["Hammer of the Quench", "Martelo da Têmpera"], 18, "club", "knight", [15, 21, 24], p("#3a2a2c", "#1a1214", "#ffb04a"), { defense: 16, element: "fire", stun: 35, weight: 50 }),
  weapon("lure_rod", ["Friendly Light", "Luz Amiga"], 22, "rod", "healer", [34, 55, 44], p("#2a3a5a", "#16203a", "#8affd0"), { range: 3, element: "ice", spellBonus: 26 }),
  wear("ray_cloak", ["Cold Mantle", "Manto Frio"], "armor", 19, 34, p("#24305a", "#101830", "#6ab0ff"), 47, { minLevel: 23, make: "leather", resist: { ice: 8 } }),
  weapon("diver_harpoon", ["Forgotten Harpoon", "Arpão Esquecido"], 24, "spear", "archer", [42, 57, 68], p("#b8863a", "#4a3a2a", "#a8e8ff"), { range: 5, weight: 24 }),
  wear("ram_helm", ["Thunder Horns", "Chifres do Trovão"], "helmet", 15, 28, p("#6a7090", "#2a2e48", "#fff05a"), 39, { minLevel: 25, make: "plate", resist: { energy: 8 } }),
  weapon("flash_bow", ["Before the Flash", "Antes do Clarão"], 26, "bow", "archer", [42, 57, 68], p("#3a4a9a", "#1a2250", "#ffe03a"), { range: 6, element: "energy" }),
  weapon("bear_axe", ["Golden Embrace", "Abraço Dourado"], 26, "axe", "knight", [36, 60, 67], p("#d8841c", "#5a3010", "#fff0b0"), { defense: 14, element: "earth", weight: 46 }),
  wear("sap_legs", ["Slow Greaves", "Grevas Lentas"], "legs", 17, 58, p("#c8701c", "#4a2a10", "#ffe08a"), 41, { minLevel: 27, make: "plate", resist: { earth: 8 } }),
  wear("empty_gloves", ["Slippers of Nobody", "Sapatos de Ninguém"], "boots", 7, 8, p("#b8c0d0", "#5a6078", "#ffffff"), 37, { minLevel: 27, magicLevel: 4, manaRegen: 1, make: "cloth", resist: { death: 6 } }),
  wear("front_door", ["The Front Door", "A Porta da Frente"], "shield", 20, 90, p("#8a5a3a", "#3a2414", "#ffb03a"), 38, { minLevel: 28, thorns: 16 }),
  weapon("marrow_fang", ["Marrow Fang", "Presa de Medula"], 28, "dagger", "archer", [44, 59, 71], p("#e8dcc0", "#7a5a3a", "#ff5a3a"), { weight: 11 }),
  weapon("fallen_rib", ["Fallen Rib", "Costela Caída"], 29, "sword", "knight", [44, 59, 72], p("#d8c8a0", "#6a5a3a", "#8affe0"), { defense: 18, weight: 52 }),
  weapon("red_ruler", ["The Ruler", "A Régua"], 30, "wand", "mage", [42, 66, 53], p("#f0ecf8", "#c82a4a", "#ffffff"), { range: 3, element: "death", spellBonus: 27 }),
  weapon("draft_rod", ["Draft of Fire", "Rascunho de Fogo"], 30, "rod", "healer", [42, 66, 53], p("#e8e0f0", "#5a4a6a", "#ffb03a"), { range: 3, element: "fire", spellBonus: 32 }),
  // The charms of the four lords below.
  gifted(amulet("queen_drop", ["Queen's Drop", "Gota da Rainha"], 10, 13, { earth: 12 }, p("#ffd24a", "#a85a10", "#ff8a3a")), ["heal", 4]),
  gifted(amulet("sluice_charm", ["Sluice Charm", "Amuleto da Comporta"], 13, 16, { ice: 14 }, p("#2a9a9a", "#1c4a4a", "#ffe08a")), ["guard", 3]),
  gifted(amulet("core_ember", ["Ember of the Core", "Brasa do Núcleo"], 19, 21, { fire: 18 }, p("#ff6a1c", "#5a1a10", "#ffe27a")), ["crit", 4]),
  gifted(amulet("bottom_eye", ["Eye of the Bottom", "Olho do Fundo"], 26, 29, { ice: 14, death: 14 }, p("#101a3a", "#2a4a7a", "#5affe0")), ["spell", 5]),
  // The Necropolis: what its dead carry, and what waits behind its doors.
  wear("gilded_shell", ["Gilded Shell", "Casca Dourada"], "shield", 15, 80, p("#e8b83a", "#7a4a14", "#3affc8"), 29, { minLevel: 21, thorns: 13, resist: { earth: 6 } }),
  wear("servant_linen", ["Servant's Linen", "Linho do Servo"], "armor", 10, 20, p("#e0d4b0", "#8a7a5a", "#8affe0"), 44, { minLevel: 22, magicLevel: 5, manaRegen: 3, resist: { death: 7 } }, "robe"),
  weapon("jackal_tooth", ["Jackal's Tooth", "Dente de Chacal"], 23, "dagger", "archer", [39, 53, 64], p("#e8dcc0", "#6a4a24", "#ffd84a"), { weight: 11 }),
  weapon("door_halberd", ["Halberd of the Door", "Alabarda da Porta"], 24, "axe", "knight", [34, 56, 63], p("#e0b04a", "#2a2430", "#fff0a8"), { defense: 13, weight: 46 }),
  weapon("falcon_bow", ["Falcon Bow", "Arco do Falcão"], 25, "bow", "archer", [41, 55, 66], p("#ffb83a", "#6a3a14", "#ff5a1c"), { range: 6, element: "fire" }),
  wear("robber_boots", ["Robber's Boots", "Botas do Saqueador"], "boots", 11, 12, p("#6a5a40", "#3a2c1c", "#ffd84a"), 36, { minLevel: 25, make: "leather", resist: { death: 6 } }),
  weapon("asp_rod", ["Asp Rod", "Cajado da Naja"], 26, "rod", "healer", [37, 60, 48], p("#3a7a3a", "#c89a2c", "#ffd84a"), { range: 3, element: "earth", spellBonus: 28 }),
  weapon("sun_disc", ["Sun Disc", "Disco do Sol"], 26, "wand", "mage", [37, 60, 48], p("#ffb03a", "#8a4a14", "#fff6c0"), { range: 3, element: "fire", spellBonus: 25 }),
  wear("night_greaves", ["Greaves of the Night", "Grevas da Noite"], "legs", 17, 57, p("#2a2440", "#120e20", "#a86aff"), 40, { minLevel: 26, make: "plate", resist: { death: 7 } }),
  weapon("block_maul", ["Thousandth Block", "Milésimo Bloco"], 27, "club", "knight", [19, 27, 30], p("#c8a878", "#6a5434", "#5affe0"), { defense: 19, element: "earth", stun: 38, weight: 52 }),
  wear("queens_veil", ["Veil of the Handmaiden", "Véu da Aia"], "helmet", 8, 9, p("#c83a6a", "#5a1430", "#ffe08a"), 40, { minLevel: 27, magicLevel: 5, manaRegen: 2, resist: { death: 7 } }, "hat"),
  weapon("sphinx_claw", ["Sphinx's Claw", "Garra da Esfinge"], 29, "sword", "knight", [44, 59, 72], p("#e0b870", "#7a5024", "#3ad8ff"), { defense: 18, weight: 42 }),
  weapon("embalmer_hook", ["Embalmer's Hook", "Gancho do Embalsamador"], 32, "dagger", "archer", [48, 64, 77], p("#b8c0a8", "#5a3a24", "#8affa0"), { element: "death", weight: 11 }),
  wear("jar_lid", ["Lid of the Living Jar", "Tampa do Vaso Vivo"], "shield", 22, 84, p("#c87a4a", "#2c4a9a", "#6affd8"), 41, { minLevel: 33, resist: { death: 7 } }),
  wear("vizier_robe", ["Vizier's Robe", "Manto do Vizir"], "armor", 15, 22, p("#2a1c4a", "#ffb03a", "#a86aff"), 66, { minLevel: 35, magicLevel: 9, manaRegen: 3, resist: { death: 9 } }, "robe"),
  weapon("eater_spine", ["Spine of the Eater", "Espinha da Devoradora"], 38, "spear", "archer", [58, 78, 93], p("#c8b88a", "#5a7a3a", "#ff3a4a"), { range: 5, weight: 24 }),
  weapon("lineless_axe", ["Axe of No Line", "Machado sem Linhagem"], 40, "axe", "knight", [52, 84, 95], p("#6a5a8a", "#2a2040", "#ffd84a"), { defense: 19, element: "death", weight: 46 }),
  gifted(amulet("night_scarab", ["The Night's Scarab", "Escaravelho da Noite"], 26, 29, { earth: 15, death: 12 }, p("#2a2040", "#e0a02a", "#8a5aff")), ["guard", 4]),
  gifted(ring("three_queens", ["Ring of the Three Queens", "Anel das Três Rainhas"], 27, 14, 46, p("#3aa8a0", "#c83a6a", "#ffe08a")), ["heal", 5]),
  ["pharaoh_mask", (() => { const [, item] = wear("pharaoh_mask", ["Mask of Ankhemar", "Máscara de Ankhemar"], "helmet", 15, 14, p("#ffcf4a", "#2c4a9a", "#3ad8ff"), 48, { minLevel: 30, resist: { fire: 9, death: 6 }, value: 4200 }); const { make: _make, ...open } = item; return open; })()],
  gifted(amulet("light_heart", ["A Light Heart", "Coração Leve"], 42, 45, { death: 20, fire: 12 }, p("#f4ecd8", "#c83a4a", "#ffd84a")), ["regen", 5]),
  // The only headgear that every class can wear.
  ["nameless_crown", (() => { const [, item] = wear("nameless_crown", ["Nameless Crown", "Coroa Sem Nome"], "helmet", 15, 12, p("#e0a83a", "#3a2a52", "#ffd84a"), 48, { minLevel: 30, resist: everything(5), value: 4000 }); const { make: _make, ...open } = item; return open; })()],
]);

const potion = (id: string, [name, namePt]: Names, restores: Partial<ItemDef>, palette: ItemPalette): [string, ItemDef] => [id, { id, name, namePt, kind: "consumable", weight: 3.6, visual: { shape: "potion", palette }, value: 110, aliases: [name.toLowerCase(), namePt.toLowerCase()], ...restores }];
for (const [id, item] of [
  potion("great_health_potion", ["Great Health Potion", "Poção Suprema de Vida"], { healHp: 200 }, p("#ff3a6a", "#5a0024", "#ffe0a0")),
  potion("great_mana_potion", ["Great Mana Potion", "Poção Suprema de Mana"], { healMana: 150 }, p("#5a4dff", "#140a5a", "#a0fff0")),
]) REALM_ITEMS[id] = item;
