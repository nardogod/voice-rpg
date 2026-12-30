import type { BranchId, Lang } from "../types";

/** What Jacinto shows and does not sell: how somebody looks, and what they ride. Nobody can have any of it yet. */
export interface Look { id: string; names: Record<Lang, string>; /** How a woman who wears it is called, where the name changes. */ hers?: Record<Lang, string> }
/** The colours of a costume, part by part: chest, trim, detail, legs and feet. Its own carvings are in art3d/costumes.ts. */
export interface Skin extends Look { head: string | null; armor: string; weapon?: string; shield?: string; body: { branch: BranchId; /** Only on men. */ beard?: boolean; /** No flesh on the hands. */ bone?: boolean; /** Hair, for him and for her. */ hair?: [number, number] }; dye: [chest: string, trim: string, detail: string, legs: string, feet: string]; /** Her colours, where they are others. */ herDye?: [string, string, string, string, string] }
export interface Mount extends Look { beast: string }
const t = (pt: string, en: string): Record<Lang, string> => ({ pt, en });
/** Thirteen ways of life, as the old games had them: the knight, the pirate, the beggar. These are ours. */
export const SKINS: Skin[] = [
  { id: "skin_ember", names: t("Soberano das Brasas", "Sovereign of Embers"), hers: t("Soberana das Brasas", "Sovereign of Embers"), head: "steel_helmet", armor: "steel_armor", weapon: "steel_sword", body: { branch: "guardian" }, dye: ["#8a2018", "#2a1412", "#e09a34", "#2c1c1c", "#1c1212"] },
  { id: "skin_moon", names: t("Guarda da Lua Fria", "Guard of the Cold Moon"), head: "steel_helmet", armor: "steel_armor", shield: "tower_shield", body: { branch: "guardian" }, dye: ["#a8c0ec", "#2c4088", "#ffe9a8", "#3a4a80", "#dfe8fa"] },
  { id: "skin_masque", names: t("Baile dos Ausentes", "Masque of the Absent"), head: null, armor: "arcane_robe", body: { branch: "elemental" }, dye: ["#5a1f78", "#e84a9a", "#ffd86a", "#2a1036", "#ffd86a"] },
  { id: "skin_thorn", names: t("Herdeiro dos Espinhos", "Heir of Thorns"), hers: t("Herdeira dos Espinhos", "Heiress of Thorns"), head: "stalker_hood", armor: "leather_armor", weapon: "hunter_bow", body: { branch: "hunter" }, dye: ["#3a7a3c", "#5a3c24", "#c8e06a", "#5a4630", "#3a2a1c"] },
  { id: "skin_dawn", names: t("Véu da Aurora", "Veil of Dawn"), head: null, armor: "mage_robe", weapon: "moonlight_rod", body: { branch: "classic" }, dye: ["#fff2dc", "#f0b050", "#ff8a7a", "#e8d0a8", "#c88a3a"] },
  { id: "skin_corsair", names: t("Corsário da Maré Seca", "Corsair of the Dry Tide"), hers: t("Corsária da Maré Seca", "Corsair of the Dry Tide"), head: null, armor: "leather_armor", weapon: "iron_sword", body: { branch: "assassin", beard: true }, dye: ["#7a1f2a", "#f0e6d0", "#e0b04a", "#20445a", "#2a1a12"] },
  { id: "skin_winter", names: t("Filho do Inverno", "Son of Winter"), hers: t("Filha do Inverno", "Daughter of Winter"), head: null, armor: "leather_armor", weapon: "dwarven_axe", body: { branch: "berserker", beard: true }, dye: ["#7a8a9c", "#5a4230", "#d8e4ee", "#4a5868", "#3a2c22"] },
  { id: "skin_plague", names: t("Arauto da Praga", "Herald of the Plague"), head: null, armor: "linen_robe", weapon: "runic_wand", body: { branch: "curse" }, dye: ["#2c3020", "#5a7a24", "#c8b04a", "#1a1c12", "#120f0a"] },
  { id: "skin_dusk", names: t("Duelista do Crepúsculo", "Duellist of Dusk"), head: "stalker_hood", armor: "leather_armor", weapon: "wolf_dagger", body: { branch: "assassin" }, dye: ["#4a2468", "#2a1640", "#ff9a4a", "#241432", "#ff9a4a"] },
  { id: "skin_nameless", names: t("Andarilho sem Nome", "Wanderer with No Name"), hers: t("Andarilha sem Nome", "Wanderer with No Name"), head: null, armor: "mage_robe", weapon: "training_spear", body: { branch: "classic", beard: true }, dye: ["#8a7250", "#5a4a34", "#b8a070", "#4a3a28", "#6a5236"] },
  { id: "skin_wizard", names: t("Mago das Velas Negras", "Mage of the Black Candles"), hers: t("Maga das Velas Negras", "Sorceress of the Black Candles"), head: null, armor: "arcane_robe", weapon: "turned_rod", body: { branch: "curse", bone: true }, dye: ["#2a1c3c", "#120c1a", "#9a6ae0", "#120c1a", "#1a1420"] },
  { id: "skin_abyss", names: t("Tritão do Abismo", "Merman of the Abyss"), hers: t("Sereia do Abismo", "Mermaid of the Abyss"), head: null, armor: "leather_armor", weapon: "tidal_rod", body: { branch: "naturalist", hair: [0x1f5a6a, 0xff9ed0] }, dye: ["#2f6a9a", "#5a3aa8", "#c8b0f0", "#3a62c4", "#2aa0c4"], herDye: ["#f4d4ee", "#d8b0f4", "#ffffff", "#f49ae0", "#8ce8f0"] },
  { id: "skin_wonder", names: t("Do Outro Lado do Espelho", "From Behind the Glass"), head: null, armor: "arcane_robe", body: { branch: "classic", hair: [0xe8e4ee, 0xf0dca0] }, dye: ["#b8283a", "#1c2a4a", "#e0b04a", "#f8f2ea", "#1a1a24"] },
];
export const MOUNTS: Mount[] = [
  { id: "mount_stag", names: t("Cervo de Vidro", "Glass Stag"), beast: "glass_stag" },
  { id: "mount_ram", names: t("Carneiro da Tempestade", "Storm Ram"), beast: "storm_ram" },
  { id: "mount_bear", names: t("Urso de Âmbar", "Amber Bear"), beast: "amber_bear" },
  { id: "mount_hound", names: t("Mastim de Cinzas", "Ash Hound"), beast: "ash_hound" },
  { id: "mount_ray", names: t("Arraia das Dunas", "Dune Ray"), beast: "sand_ray" },
  { id: "mount_spider", names: t("Tecelã da Geada", "Frost Weaver"), beast: "rime_weaver" },
  { id: "mount_scarab", names: t("Escaravelho de Bronze", "Bronze Scarab"), beast: "bronze_scarab" },
  { id: "mount_raptor", names: t("Rapina do Raio", "Bolt Raptor"), beast: "bolt_raptor" },
  { id: "mount_frog", names: t("Sapo de Jade", "Jade Frog"), beast: "jade_frog" },
  { id: "mount_dragon", names: t("Dragão de Papel", "Kite Dragon"), beast: "kite_dragon" },
];
/** Why all of it is shut, and all that anybody is told. */
export const LOOKS_SHUT = t("Quest Segredo do Poder incompleta", "Quest Secret of Power not complete");
