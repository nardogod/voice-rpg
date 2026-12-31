import type { ItemDef, ItemShape } from "../types";

/** What hunters bring to the merchant. It has no other use: common creatures pay for the road with it. */
const product = (id: string, en: string, pt: string, value: number, weight: number, shape: ItemShape, primary: string, secondary: string, accent: string): [string, ItemDef] => [
  id,
  { id, name: en, namePt: pt, kind: "product", weight, value, visual: { shape, palette: { primary, secondary, accent } }, aliases: [] },
];

export const PRODUCTS: Record<string, ItemDef> = Object.fromEntries([
  product("echo_shard", "Echo Shard", "Lasca de Eco", 420, 1, "ore", "#b87ae8", "#5a2a8a", "#fff0ff"),
  product("cheese", "Cheese", "Queijo", 12, 2, "cheese", "#f2c84b", "#b8862c", "#fff0b0"),
  product("raw_meat", "Raw Meat", "Carne Crua", 18, 4, "meat", "#c4584a", "#e8a08a", "#f3ecd4"),
  product("sticky_gland", "Sticky Gland", "Glândula Pegajosa", 24, 1, "potion", "#a8d04a", "#6f9f3a", "#e6f7a0"),
  product("spore_sack", "Spore Sack", "Saco de Esporos", 28, 1, "pouch", "#4f6fa8", "#33467a", "#a9d0e8"),
  product("hard_shell", "Hard Shell", "Casca Dura", 38, 5, "ore", "#b07a4a", "#ffb07a", "#ffe0c0"),
  product("worn_tool", "Worn Tool", "Ferramenta Gasta", 34, 6, "pickaxe", "#8d95a3", "#7a4f33", "#c98a4a"),
  product("dusty_wing", "Dusty Wing", "Asa Empoeirada", 50, 1, "silk", "#a08ac0", "#5a4668", "#e8dcf0"),
  product("cold_wax", "Cold Wax", "Cera Fria", 60, 2, "torch", "#8fd8c8", "#e0d8c0", "#eaffff"),
  product("orc_tooth", "Orc Tooth", "Dente de Orc", 64, 1, "tusk", "#efe3c4", "#a8875a", "#7a4a2c"),
  product("rusty_medal", "Rusty Medal", "Medalhão Enferrujado", 72, 2, "seal", "#b8683a", "#6e3a20", "#ffcf8a"),
  product("spider_jaw", "Spider Jaw", "Quelícera", 110, 2, "tusk", "#5a4a6a", "#2f2438", "#b8ff5a"),
  product("dune_feather", "Dune Feather", "Pena das Dunas", 105, 1, "horn", "#e8a04a", "#a8481c", "#fff0b0"),
  product("worn_gear", "Worn Gear", "Engrenagem Gasta", 100, 5, "gear", "#a08a6a", "#5a4a38", "#e0c89a"),
  product("heavy_buckle", "Heavy Buckle", "Fivela Pesada", 120, 5, "crest", "#c9a24a", "#7a5a24", "#fff0a0"),
  product("black_candle", "Black Candle", "Vela Negra", 170, 2, "torch", "#d85aff", "#2a2036", "#ffd0ff"),
  product("ember_heart", "Ember Heart", "Coração em Brasa", 220, 3, "heart", "#ff6a2a", "#8a1f0a", "#ffd84a"),
  product("ice_fang", "Ice Fang", "Presa de Gelo", 340, 3, "tusk", "#bfeaff", "#4a8ab8", "#ffffff"),
  product("black_pearl", "Black Pearl", "Pérola Negra", 420, 1, "eye", "#3a3454", "#8a84c0", "#ffffff"),
  product("mirror_shard", "Mirror Shard", "Caco de Espelho", 520, 2, "gem", "#c8f0ff", "#6aa8c8", "#ffffff"),
  product("wild_honey", "Remembering Honey", "Mel que Lembra", 66, 2, "potion", "#ffb82a", "#8a4a10", "#fff0a8"),
  product("wish_coin", "Wishing Coin", "Moeda de Desejo", 130, 1, "seal", "#7ad8c0", "#2a6a6a", "#fff0a0"),
  product("lit_lure", "Lit Lure", "Isca Acesa", 560, 2, "eye", "#8affd0", "#1c3a5a", "#ffffff"),
  product("amber_chip", "Amber Chip", "Lasca de Âmbar", 640, 2, "gem", "#ffa02a", "#8a4a10", "#fff0b0"),
  product("funeral_gold", "Funeral Gold", "Ouro Fúnebre", 480, 2, "seal", "#ffcf4a", "#8a5a14", "#fff6c0"),
  product("table_silver", "Silver of the 412", "Prataria dos 412", 820, 2, "crest", "#d8dce8", "#6a7088", "#ffffff"),
  product("star_splinter", "Star Splinter", "Lasca de Estrela", 760, 1, "gem", "#ffd86a", "#a86ad8", "#fffbe0"),
]);
