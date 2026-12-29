import type { CraftId, ItemDef, ItemPalette, ItemShape, LineId, MaterialId, TradeId } from "../types";

/**
 * The ladder of materials. Four lines, seven steps each: what is gathered (`raw`) and what the workshop
 * makes of it (`made`). Refining a step takes two of its raw material and one refined piece of the step
 * below, so the first veins of the valley are still worth the walk at the end of the road.
 */
export const TIERS = 7;
/** The end of every trade and craft. */
export const MAX_TRADE_SKILL = 50;
/** Level that each step asks for, in the gathering trade and in the craft. */
export const TIER_NEEDS = [1, 5, 12, 22, 33, 41, 46];

/** Level of the beasts that leave each hide. */
export const HIDE_LEVELS = [1, 5, 12, 18, 23, 31, 66];

interface Look { id: MaterialId; pt: string; en: string; palette: ItemPalette }
export interface Line { trade: TradeId; craft: CraftId; raw: Look[]; made: Look[] }
const look = (id: MaterialId, pt: string, en: string, primary: string, secondary: string, accent: string): Look => ({ id, pt, en, palette: { primary, secondary, accent } });

export const LINES: Record<LineId, Line> = {
  metal: {
    trade: "mining", craft: "smithing",
    raw: [
      look("ore", "Minério de Ferro", "Iron Ore", "#6d6a75", "#c98a5a", "#ffe2b8"),
      look("silverore", "Minério de Prata", "Silver Ore", "#6a7484", "#dfe9f4", "#ffffff"),
      look("blackore", "Minério Negro", "Black Ore", "#3a3448", "#8a5ad8", "#ff8a3c"),
      look("starore", "Minério Estelar", "Star Ore", "#34406e", "#ffd86a", "#fffbe0"),
      look("voidore", "Minério do Vazio", "Void Ore", "#241a30", "#ff4d8a", "#ffc0dc"),
      look("inkore", "Minério de Tinta", "Ink Ore", "#1c1a30", "#8a9aff", "#f4f0ff"),
      look("hushore", "Minério Mudo", "Mute Ore", "#5a4a8a", "#ffd84a", "#ffffff"),
    ],
    made: [
      look("ironbar", "Barra de Ferro", "Iron Bar", "#a8a4b4", "#c98a5a", "#ffffff"),
      look("silverbar", "Barra de Prata", "Silver Bar", "#dfe9f4", "#8fa4bc", "#ffffff"),
      look("blackbar", "Barra Negra", "Black Bar", "#544a68", "#8a5ad8", "#d4a8ff"),
      look("starbar", "Barra Estelar", "Star Bar", "#4a62b8", "#ffd86a", "#fffbe0"),
      look("voidbar", "Barra do Vazio", "Void Bar", "#3a2450", "#ff4d8a", "#ffc0dc"),
      look("inkbar", "Barra de Tinta", "Ink Bar", "#2a2848", "#8a9aff", "#f4f0ff"),
      look("hushbar", "Barra Muda", "Mute Bar", "#7a6ab8", "#ffd84a", "#ffffff"),
    ],
  },
  wood: {
    trade: "woodcutting", craft: "woodwork",
    raw: [
      look("wood", "Madeira", "Wood", "#a87446", "#6d482c", "#e8c98a"),
      look("oak", "Carvalho", "Oak", "#8a5230", "#4e2c1a", "#f0b878"),
      look("ironwood", "Madeira de Ferro", "Ironwood", "#5a4a58", "#2f2630", "#b7a7d8"),
      look("amberwood", "Madeira de Âmbar", "Amberwood", "#c87a2c", "#7a3e18", "#ffd86a"),
      look("glasswood", "Madeira de Vidro", "Glasswood", "#5ab0b8", "#28586a", "#eaffff"),
      look("paperwood", "Madeira de Papel", "Paperwood", "#e8e0cc", "#8a8070", "#ffffff"),
      look("glowwood", "Madeira Acesa", "Glowwood", "#3a8a6a", "#1c3a3a", "#8affc0"),
    ],
    made: [
      look("plank", "Tábua", "Plank", "#c0905c", "#7a5030", "#f0d8a0"),
      look("oakplank", "Tábua de Carvalho", "Oak Plank", "#a4643a", "#5a3420", "#f0b878"),
      look("ironplank", "Tábua Férrea", "Ironwood Plank", "#7c6a7c", "#3c3040", "#d8c8f0"),
      look("amberplank", "Tábua de Âmbar", "Amber Plank", "#e09a40", "#8a4a1c", "#ffe89a"),
      look("glassplank", "Tábua de Vidro", "Glass Plank", "#84d0d4", "#306a7c", "#ffffff"),
      look("paperplank", "Tábua de Papel", "Paper Plank", "#f4ecd8", "#a89a80", "#ffffff"),
      look("glowplank", "Tábua Acesa", "Glowing Plank", "#5ac89a", "#24504a", "#d8ffe8"),
    ],
  },
  cloth: {
    trade: "harvesting", craft: "tailoring",
    raw: [
      look("fiber", "Fibra", "Fiber", "#d8d8a0", "#6fae4a", "#f6f6d8"),
      look("cotton", "Algodão", "Cotton", "#f4efe4", "#a08a68", "#ffffff"),
      look("moonfiber", "Fibra Lunar", "Moon Fiber", "#8fb8e8", "#3a4a8a", "#ffffff"),
      look("sunfiber", "Fibra Solar", "Sun Fiber", "#ffb84a", "#a04a1c", "#fff6c8"),
      look("voidfiber", "Fibra do Vazio", "Void Fiber", "#a04a9a", "#341a44", "#ffc0ec"),
      look("veinfiber", "Fibra de Veia", "Vein Fiber", "#c83a4a", "#5a0c1c", "#ffd0a0"),
      look("ashfiber", "Fibra de Cinza", "Ash Fiber", "#c8c0b8", "#6a3a2c", "#ffb04a"),
    ],
    made: [
      look("linen", "Tecido de Linho", "Linen", "#e0dcb0", "#8a9a5a", "#ffffff"),
      look("cottoncloth", "Tecido de Algodão", "Cotton Cloth", "#fbf7ee", "#b09a78", "#ffffff"),
      look("mooncloth", "Tecido Lunar", "Moon Cloth", "#86a8e4", "#3a4a8a", "#eaf4ff"),
      look("suncloth", "Tecido Solar", "Sun Cloth", "#ffae3c", "#a8481c", "#fff0a8"),
      look("voidcloth", "Tecido do Vazio", "Void Cloth", "#8a3a8a", "#2c1440", "#ff9ee0"),
      look("veincloth", "Tecido de Veia", "Vein Cloth", "#d84a5a", "#6a1424", "#ffe0c0"),
      look("ashcloth", "Tecido de Cinza", "Ash Cloth", "#e0d8d0", "#8a4a34", "#ffd08a"),
    ],
  },
  leather: {
    trade: "skinning", craft: "tanning",
    raw: [
      look("hide", "Pele Crua", "Hide", "#8a5a38", "#c9976a", "#e8c9a0"),
      look("furhide", "Pele Felpuda", "Furry Hide", "#a08a78", "#e0d0bc", "#ffffff"),
      look("thickhide", "Pele Grossa", "Thick Hide", "#7a3f34", "#c98a6a", "#ffcf8a"),
      look("scalehide", "Pele de Escamas", "Scaled Hide", "#2f7a6a", "#8ff0c0", "#e8ffe0"),
      look("voidhide", "Pele do Vazio", "Void Hide", "#3a2a54", "#b06ad8", "#ffc0ec"),
      look("warmhide", "Pele Morna", "Warm Hide", "#e0a088", "#a81c34", "#fff0e0"),
      look("stormhide", "Pele de Tempestade", "Storm Hide", "#3a5a9a", "#8ac8e8", "#ffffff"),
    ],
    made: [
      look("leather", "Couro Curtido", "Leather", "#a86c40", "#6a4024", "#f0d0a0"),
      look("furleather", "Couro Felpudo", "Furry Leather", "#b8a28c", "#6a5848", "#fff4e4"),
      look("thickleather", "Couro Reforçado", "Thick Leather", "#94493a", "#4c2018", "#ffcf8a"),
      look("scaleleather", "Couro de Escamas", "Scaled Leather", "#3a9a82", "#18483c", "#c8ffdc"),
      look("voidleather", "Couro do Vazio", "Void Leather", "#5a3a84", "#22143a", "#ff9ee0"),
      look("warmleather", "Couro Morno", "Warm Leather", "#c87a64", "#6a2030", "#fff0e0"),
      look("stormleather", "Couro de Tempestade", "Storm Leather", "#5a7ab8", "#1c3058", "#d8f4ff"),
    ],
  },
};
export const RAW_SHAPES: Record<LineId, ItemShape> = { metal: "ore", wood: "log", cloth: "silk", leather: "hide" };
export const MADE_SHAPES: Record<LineId, ItemShape> = { metal: "bar", wood: "plank", cloth: "cloth", leather: "leather" };
export const LINE_IDS = Object.keys(LINES) as LineId[];

/** The finished piece each make and weapon is mostly made of, and what goes with it. */
const SMITHED = ["sword", "axe", "club", "dagger"];
export function lineOf(item: ItemDef): LineId | null {
  if (item.kind === "weapon") return SMITHED.includes(item.weaponFamily ?? "sword") ? "metal" : "wood";
  if (item.kind === "shield") return "metal";
  if (!["helmet", "armor", "legs", "boots"].includes(item.kind)) return null;
  return item.make === "cloth" ? "cloth" : item.make === "leather" ? "leather" : "metal";
}

/** Step of the ladder a piece of gear belongs to, from 0 to 6. */
export const tierOf = (item: ItemDef): number => [6, 10, 15, 24, 31, 66].filter((from) => (item.minLevel ?? 1) >= from).length;

const PIECES: Partial<Record<ItemDef["kind"], number>> = { boots: 6, helmet: 8, legs: 10, shield: 10, armor: 14, weapon: 10 };
const SHARE = [0.4, 0.5, 1, 1, 1.3, 1.3, 1.5];
type Pile = Partial<Record<MaterialId, number>>;

/** Refined materials in a piece: one line for armour, and a grip or a string besides for weapons. */
export function bodyOf(item: ItemDef): Pile {
  const line = lineOf(item);
  if (!line) return {};
  const tier = tierOf(item);
  const amount = (pieces: number) => Math.max(1, Math.round(pieces * SHARE[tier]));
  const pile: Pile = { [LINES[line].made[tier].id]: amount(PIECES[item.kind] ?? 8) };
  // The grip and the string are of the step below: whoever forges a blade does not have to master another craft as well.
  if (item.kind === "weapon") pile[LINES[line === "metal" ? "leather" : "cloth"].made[Math.max(0, tier - 1)].id] = amount(4);
  return pile;
}

// ---------------------------------------------------------------- tools

export const TOOLS: { trade: TradeId; pt: string; en: string; shape: "pickaxe" | "axe" | "sickle" | "dagger" }[] = [
  { trade: "mining", pt: "Picareta", en: "Pickaxe", shape: "pickaxe" },
  { trade: "woodcutting", pt: "Machadinha", en: "Hatchet", shape: "axe" },
  { trade: "harvesting", pt: "Foice", en: "Sickle", shape: "sickle" },
  { trade: "skinning", pt: "Faca de Esfola", en: "Skinning Knife", shape: "dagger" },
];
export const TOOL_NAMES = [
  { pt: "de Ferro", en: "Iron" }, { pt: "de Prata", en: "Silver" }, { pt: "Negra", en: "Black" }, { pt: "Estelar", en: "Star" }, { pt: "do Vazio", en: "Void" }, { pt: "de Tinta", en: "Ink" }, { pt: "do Silêncio", en: "Hush" },
];
/** Each step of a tool: this much faster, or this much more chance of another hide. */
export const TOOL_SPEED = 0.1;
export const TOOL_HIDE = 0.15;
export const toolCost = (tier: number): { gold: number; materials: Pile } => ({
  gold: [25, 120, 450, 1400, 3500, 9000, 24_000][tier],
  materials: { [LINES.metal.made[tier].id]: 4 + tier, [LINES.wood.made[tier].id]: 2 + tier },
});

/** Worth of ten of each, tied in a bundle. */
export const RAW_WORTH = [32, 70, 130, 220, 350, 620, 1100];
export const MADE_WORTH = [75, 210, 460, 880, 1550, 2900, 5200];
