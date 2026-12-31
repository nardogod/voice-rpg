import { shieldTrail } from "../combat/shieldArm";
import { shortOf, stavesOf } from "../content/twins";
import { canCarry, overweightMessage } from "./capacity";
import { goldFromStacks, spendGoldValue } from "./coins";
import { hasMaterials, ownedMaterial, spendMaterials } from "./materials";
import { REALMS } from "../content/realms";
import { piecesOf } from "../content/realmGear";
import { TRADES, levelAt, tradeSkill, tradeSkillXp } from "./gathering";
import { MATERIALS } from "./progress";
import { MAX_TRADE_SKILL, LINES, LINE_IDS, TIERS, TIER_NEEDS, TOOLS, TOOL_NAMES, bodyOf, lineOf, tierOf, toolCost } from "../content/tiers";
import { ITEMS } from "../content/data";
import type { CraftId, ItemDef, Lang, MaterialId, PlayerState, TradeId } from "../types";
import { gearFits, weaponAllowedFor } from "../combat/weapons";

/**
 * The workshop: raw material is refined, and refined material becomes gear and tools. Six crafts, up to
 * level 50 like the gathering trades: a higher one opens better recipes and raises the odds of a finer piece. Quality belongs to the character and the item id,
 * like the forge level, and only ever goes up.
 */
export interface Recipe {
  itemId: string;
  qty: number;
  craft: CraftId;
  /** Level of the craft it asks for. */
  needs: number;
  xp: number;
  gold: number;
  materials: Partial<Record<MaterialId, number>>;
}

type Pile = Partial<Record<MaterialId, number>>;
/** Level inside a step: the bigger the piece, the more it asks of the hand. */
const HARDER: Partial<Record<ItemDef["kind"], number>> = { helmet: 1, legs: 2, shield: 2, weapon: 0, armor: 3 };
/** Experience for each refined piece, by step. Working it into gear is worth half as much again. */
export const REFINE_XP = [10, 22, 50, 110, 220, 320, 450];
export const REFINE_GOLD = [1, 3, 8, 18, 35, 60, 110];

const charm = (itemId: string, needs: number, xp: number, gold: number, materials: Pile, qty = 1): Recipe => ({ itemId, qty, craft: "enchanting", needs, xp, gold, materials });
/** Potions are the work of the alchemist. The town only sells the plainest of them. */
const brew = (itemId: string, needs: number, xp: number, gold: number, materials: Pile, qty = 1): Recipe => ({ ...charm(itemId, needs, xp, gold, materials, qty), craft: "alchemy" });
/** Gear is made of the refined material of its own step (content/tiers.ts), plus what only monsters and dungeons leave. */
const gear = (ids: string[], gold: number, extra: Pile = {}): Recipe[] =>
  ids.map((itemId) => {
    const item = ITEMS[itemId];
    const body = bodyOf(item);
    const tier = tierOf(item);
    const pieces = Object.values(body).reduce((sum, qty) => sum + qty, 0);
    const needs = tier === 0 ? 1 + Math.floor((HARDER[item.kind] ?? 0) / 2) * ((item.minLevel ?? 1) < 3 ? 1 : 0) : Math.min(MAX_TRADE_SKILL, TIER_NEEDS[tier] + (HARDER[item.kind] ?? 0) + (tier === 4 && (item.minLevel ?? 1) >= 28 ? 3 : 0));
    return { itemId, qty: 1, craft: LINES[lineOf(item)!].craft, needs, xp: Math.round(pieces * REFINE_XP[tier] * 1.5), gold, materials: { ...body, ...extra } };
  });

/** The trophy each realm asks of the workshop. */
const TROPHY_OF = ["bone", "claw", "gem", "venom", "horn"] as const;
const MADE: Recipe[] = [
  brew("health_potion", 1, 12, 8, { fiber: 1, hide: 1 }, 3),
  brew("mana_potion", 1, 12, 8, { fiber: 2 }, 3),
  ...gear(["wolf_axe"], 40),
  ...gear(["wolf_spear"], 40),
  ...gear(["wolf_mace", "wolf_blade", "wolf_wand", "wolf_rod", "wolf_bow", "wolf_dagger"], 40),
  // The first wardrobe: what the shop sells dear, made of the stuff of the valley. It is also where the hands learn.
  ...[["boots", 17], ["legs", 36], ["helmet", 20], ["armor", 60]].flatMap(([slot, gold]) => gear([`steel_${slot}`, `tanned_${{ boots: "boots", legs: "legs", helmet: "hood", armor: "coat" }[slot as string]}`, `arcane_${{ boots: "boots", legs: "legs", helmet: "hat", armor: "robe" }[slot as string]}`], gold as number)),
  brew("strong_health_potion", 4, 30, 25, { fiber: 2, tusk: 1 }, 3),
  brew("strong_mana_potion", 4, 30, 25, { fiber: 2, silk: 1 }, 3),
  ...gear(["orc_mace", "orc_cleaver"], 180, { tusk: 7 }),
  ...gear(["widow_wand", "widow_rod", "widow_bow"], 180, { silk: 5 }),
  ...gear(["widow_dagger"], 180, { silk: 5 }),
  ...gear(["orc_boots"], 90, { tusk: 4 }),
  ...gear(["orc_helmet"], 120, { tusk: 5 }),
  ...gear(["orc_legs"], 140, { tusk: 6 }),
  ...gear(["orc_shield"], 150, { tusk: 5 }),
  ...gear(["briar_shield"], 45),
  ...gear(["venom_shield"], 180, { silk: 5, tusk: 4 }),
  ...gear(["lord_shield"], 600, { silk: 10, crest: 3 }),
  ...gear(["orc_armor"], 240, { tusk: 9 }),
  ...gear(["silk_boots"], 90, { silk: 3 }),
  ...gear(["silk_hat"], 120, { silk: 4 }),
  ...gear(["silk_legs"], 140, { silk: 5 }),
  ...gear(["silk_robe"], 240, { silk: 9 }),
  ...gear(["stalker_boots"], 90, { tusk: 3 }),
  ...gear(["stalker_hood"], 120, { tusk: 3 }),
  ...gear(["stalker_legs"], 140, { silk: 3 }),
  ...gear(["stalker_coat"], 240, { silk: 5 }),
  ...gear(["lord_mace", "lord_sword", "lord_wand", "lord_rod", "lord_bow", "lord_dagger"], 600, { tusk: 12, silk: 9, crest: 3 }),
  ...gear(["orc_axe"], 180, { tusk: 7 }),
  ...gear(["widow_spear"], 180, { silk: 5 }),
  ...gear(["lord_axe", "lord_spear"], 600, { tusk: 12, silk: 9, crest: 3 }),
  ...gear(["basalt_boots", "talon_boots", "vesper_boots"], 260, { tusk: 6, silk: 4 }),
  ...gear(["basalt_helmet", "talon_hood", "vesper_hat"], 300, { tusk: 8, silk: 5 }),
  ...gear(["basalt_legs", "talon_legs", "vesper_legs"], 360, { tusk: 10, silk: 6 }),
  ...gear(["basalt_armor", "talon_coat", "vesper_robe"], 480, { tusk: 13, silk: 8, crest: 1 }),
  ...gear(["basalt_shield"], 400, { tusk: 9 }),
  charm("ember_charm", 6, 120, 260, { claw: 6, silk: 6 }),
  charm("frost_charm", 6, 120, 260, { gem: 5, silk: 6 }),
  charm("storm_charm", 6, 120, 260, { gem: 5, ore: 10 }),
  charm("grove_charm", 6, 120, 260, { venom: 6, wood: 10 }),
  charm("grave_charm", 6, 120, 260, { bone: 5, silk: 6 }),
  brew("great_health_potion", 12, 90, 60, { thickhide: 2, venom: 1 }, 3),
  brew("great_mana_potion", 12, 90, 60, { moonfiber: 2, gem: 1 }, 3),
  charm("lunar_ring", 2, 60, 150, { hide: 20, fang: 2 }),
  charm("iron_heart_ring", 4, 100, 300, { ore: 24, core: 3 }),
  charm("ash_ring", 9, 200, 500, { silk: 22, ash: 3 }),
  charm("claw_ring", 3, 80, 220, { hide: 16, claw: 6 }),
  charm("venom_ring", 8, 160, 350, { silk: 10, venom: 7 }),
  charm("horn_ring", 10, 220, 450, { tusk: 18, horn: 8 }),
  charm("gem_ring", 13, 320, 600, { ore: 28, gem: 9 }),
  charm("bone_ring", 18, 700, 1100, { silk: 24, bone: 12, crest: 2 }),
  ...gear(["ancient_helmet", "ancient_hood", "ancient_hat"], 700, { tusk: 17, rune: 3 }),
  ...gear(["ancient_armor", "ancient_coat", "ancient_robe"], 1000, { silk: 17, eye: 4 }),
  ...gear(["ancient_mace", "ancient_sword", "ancient_wand", "ancient_rod", "ancient_bow", "ancient_dagger", "ancient_axe", "ancient_spear"], 1500, { tusk: 20, silk: 15, crest: 5, scale: 4 }),
  ...gear(["tidal_blade", "tidal_axe", "tidal_mace", "tidal_dagger", "tidal_bow", "tidal_spear", "tidal_wand", "tidal_rod"], 2600, { crest: 6, gem: 6 }),
  ...gear(["slag_boots"], 1200),
  ...gear(["slag_helmet"], 1400),
  ...gear(["slag_legs"], 1600),
  ...gear(["slag_armor"], 2400, { crest: 4 }),
  ...gear(["ashfang_boots"], 1200),
  ...gear(["ashfang_hood"], 1400),
  ...gear(["ashfang_legs"], 1600),
  ...gear(["ashfang_coat"], 2400, { crest: 4 }),
  ...gear(["moon_boots"], 1200),
  ...gear(["moon_hat"], 1400),
  ...gear(["moon_legs"], 1600),
  ...gear(["moon_robe"], 2400, { crest: 4 }),
  ...gear(["eclipse_mace", "eclipse_sword", "eclipse_dagger", "eclipse_axe"], 3500, { crest: 8 }),
  ...gear(["eclipse_wand", "eclipse_rod", "eclipse_bow", "eclipse_pike"], 3500, { crest: 8 }),
  charm("prism_amulet", 22, 1200, 2200, { gem: 16, bone: 12, dust: 15, crest: 3 }),
  ...gear(["meteor_boots"], 3600, { gem: 10 }),
  ...gear(["meteor_helmet"], 4000, { gem: 12, crest: 4 }),
  ...gear(["meteor_legs"], 4400, { gem: 14, crest: 4 }),
  ...gear(["meteor_armor"], 6000, { gem: 18, crest: 10 }),
  ...gear(["meteor_shield"], 5000, { horn: 18, crest: 6 }),
  ...gear(["nightfall_boots"], 3600, { claw: 10 }),
  ...gear(["nightfall_hood"], 4000, { claw: 12, crest: 4 }),
  ...gear(["nightfall_legs"], 4400, { claw: 14, crest: 4 }),
  ...gear(["nightfall_coat"], 6000, { claw: 18, crest: 10 }),
  ...gear(["starwoven_boots"], 3600, { bone: 10 }),
  ...gear(["starwoven_hat"], 4000, { bone: 12, crest: 4 }),
  ...gear(["starwoven_legs"], 4400, { bone: 14, crest: 4 }),
  ...gear(["starwoven_robe"], 6000, { bone: 18, crest: 10 }),
  ...gear(["dawn_sword", "dawn_axe", "dawn_mace", "dawn_dagger"], 8000, { horn: 20, crest: 14 }),
  ...gear(["dawn_wand", "dawn_rod", "dawn_bow", "dawn_spear"], 8000, { bone: 20, crest: 14 }),
  // The first wardrobe of each realm can be made as well as found; the finer one only falls.
  ...REALMS.map((realm, n) => ({ realm, i: realm.from > 30 ? n : 0 })).flatMap(({ realm, i }) => piecesOf(realm, "low").filter((id) => !id.endsWith("_ring")).map((id) => gear([id], realm.from * (/_(plate|leather|cloth)_/.test(id) ? 160 : 260), { crest: 4 + i * 2, [TROPHY_OF[i % TROPHY_OF.length]]: 14 + i * 3 })[0])),
  brew("elixir_health", 24, 220, 130, { warmhide: 3, venom: 2 }, 3),
  brew("elixir_mana", 24, 220, 130, { veinfiber: 3, gem: 2 }, 3),
  brew("nectar_health", 36, 420, 240, { stormhide: 3, claw: 3 }, 3),
  brew("nectar_mana", 36, 420, 240, { ashfiber: 3, bone: 3 }, 3),
  charm("dawn_ring", 30, 3000, 7000, { blackore: 60, gem: 24, bone: 24, crest: 12 }),
];
/** The twins ask for the same as the one they come from; the beast staves, for claws besides. */
export const RECIPES: Recipe[] = MADE.flatMap((recipe) => {
  const short = shortOf(recipe.itemId);
  return [recipe, ...(short ? [{ ...recipe, itemId: short }] : []), ...stavesOf(recipe.itemId).map((itemId): Recipe => ({ ...recipe, itemId, materials: { ...recipe.materials, claw: (recipe.materials.claw ?? 0) + 2 + tierOf(ITEMS[itemId]) * 2 } }))];
});

// ---------------------------------------------------------------- crafts

export const CRAFTS: Record<CraftId, { pt: string; en: string; makes: Record<Lang, string> }> = {
  smithing: { pt: "Ferraria", en: "Smithing", makes: { pt: "espadas, machados, maças, adagas, escudos e placas", en: "swords, axes, maces, daggers, shields and plate" } },
  woodwork: { pt: "Carpintaria", en: "Woodwork", makes: { pt: "arcos, lanças, varinhas e cajados", en: "bows, spears, wands and rods" } },
  tailoring: { pt: "Alfaiataria", en: "Tailoring", makes: { pt: "mantos e chapéus", en: "robes and hats" } },
  tanning: { pt: "Curtume", en: "Tanning", makes: { pt: "armaduras de couro", en: "leather armour" } },
  enchanting: { pt: "Encantamento", en: "Enchanting", makes: { pt: "anéis e amuletos", en: "rings and amulets" } },
  alchemy: { pt: "Alquimia", en: "Alchemy", makes: { pt: "poções de vida e de mana, da mais simples à mais forte", en: "potions of health and mana, from the plainest to the strongest" } },
};
export const CRAFT_IDS = Object.keys(CRAFTS) as CraftId[];

/** The one trade of before had ten levels. Whoever trained it starts every craft from the matching place. */
const OLD_TRADE = [0, 40, 100, 190, 320, 500, 740, 1050, 1450, 1950];
const OLD_WORTH = [1, 3, 9, 13, 16, 18, 21, 26, 30, 42];
const xpUpTo = (level: number): number => { let sum = 0; for (let i = 1; i < level; i += 1) sum += tradeSkillXp(i); return sum; };
const inherited = (player: PlayerState): number => xpUpTo(OLD_WORTH[OLD_TRADE.filter((from) => player.progress.craftXp >= from).length - 1] ?? 1);
/** Alchemy used to be a part of enchanting: whoever knew one starts the other from there. */
const knownOf = (player: PlayerState, craft: CraftId): number => player.progress.crafts?.[craft] ?? (craft === "alchemy" ? player.progress.crafts?.enchanting : undefined) ?? inherited(player);
export const masteredWorkshop = (player: PlayerState): boolean => player.progress.craftXp >= OLD_TRADE[9] || CRAFT_IDS.some((id) => craftSkill(player, id).next === 0);

export const craftSkill = (player: PlayerState, craft: CraftId) => levelAt(knownOf(player, craft));

export function trainCraft(player: PlayerState, craft: CraftId, xp: number, lang: Lang): { player: PlayerState; line: string } {
  const before = craftSkill(player, craft).level;
  const crafts = { ...player.progress.crafts, [craft]: knownOf(player, craft) + Math.round(xp) };
  const next = { ...player, progress: { ...player.progress, crafts } };
  const { level } = craftSkill(next, craft);
  return { player: next, line: level > before ? (lang === "pt" ? ` ${CRAFTS[craft].pt} subiu para ${level}!` : ` ${CRAFTS[craft].en} is now ${level}!`) : "" };
}

// ---------------------------------------------------------------- refining

/** Where a refined material stands on the ladder. */
export function refining(material: MaterialId): { craft: CraftId; tier: number; needs: number; gold: number; materials: Pile } | null {
  for (const line of LINE_IDS) {
    const { raw, made, craft } = LINES[line];
    const tier = made.findIndex((entry) => entry.id === material);
    if (tier >= 0) return { craft, tier, needs: TIER_NEEDS[tier], gold: REFINE_GOLD[tier], materials: { [raw[tier].id]: 2, ...(tier > 0 ? { [made[tier - 1].id]: 1 } : {}) } };
  }
  return null;
}

/** How many of it the character could refine right now. */
export function canRefine(player: PlayerState, material: MaterialId): number {
  const way = refining(material);
  if (!way || craftSkill(player, way.craft).level < way.needs) return 0;
  const stock = (Object.entries(way.materials) as [MaterialId, number][]).map(([id, qty]) => Math.floor(ownedMaterial(player, id) / qty));
  return Math.min(...stock, Math.floor(goldFromStacks(player.inventory) / way.gold));
}

type Result = { ok: boolean; player: PlayerState; message: string };

/** One piece, as many as there is stuff for, or, with no material named, every line from the bottom up. */
export function refine(player: PlayerState, material: MaterialId | null, all: boolean, lang: Lang): Result {
  const pt = lang === "pt";
  const name = (id: MaterialId) => MATERIALS[id][pt ? "namePt" : "name"];
  const wanted = material ? [material] : LINE_IDS.flatMap((line) => LINES[line].made.map((entry) => entry.id));
  let next = player;
  let lines = "";
  const made: string[] = [];
  for (const id of wanted) {
    const way = refining(id);
    const qty = way ? (all || !material ? canRefine(next, id) : Math.min(1, canRefine(next, id))) : 0;
    if (!way || qty <= 0) continue;
    const cost = Object.fromEntries(Object.entries(way.materials).map(([raw, each]) => [raw, each * qty])) as Pile;
    // Refined goods stay in the village, where they are used: they go to the Depot, safe from death.
    const paid = spendMaterials(spendGoldValue(next, way.gold * qty)!, cost)!;
    const stocked = { ...paid, progress: { ...paid.progress, stored: { ...paid.progress.stored, [id]: (paid.progress.stored[id] ?? 0) + qty } } };
    const trained = trainCraft(stocked, way.craft, REFINE_XP[way.tier] * qty, lang);
    next = trained.player;
    lines += trained.line;
    made.push(`${name(id)} x${qty}`);
  }
  if (made.length > 0) return { ok: true, player: next, message: (pt ? `Refinado: ${made.join(", ")}. Está no Depot.` : `Refined: ${made.join(", ")}. It is in the Depot.`) + lines };
  const way = material ? refining(material) : null;
  if (material && way) {
    const { level } = craftSkill(player, way.craft);
    if (level < way.needs) return { ok: false, player, message: pt ? `${name(material)} exige ${CRAFTS[way.craft].pt} ${way.needs}. A sua é ${level}.` : `${name(material)} needs ${CRAFTS[way.craft].en} ${way.needs}. Yours is ${level}.` };
    return { ok: false, player, message: pt ? `Faltam materiais ou ouro para ${name(material)}.` : `Not enough materials or gold for ${name(material)}.` };
  }
  return { ok: false, player, message: pt ? "Não há nada para refinar agora." : "There is nothing to refine right now." };
}

// ---------------------------------------------------------------- tools

export const toolTier = (player: PlayerState, trade: TradeId): number => player.progress.tools?.[trade] ?? 0;
export function toolName(trade: TradeId, tier: number, lang: Lang): string {
  const tool = TOOLS.find((entry) => entry.trade === trade)!;
  return lang === "pt" ? `${tool.pt} ${TOOL_NAMES[tier - 1].pt}` : `${TOOL_NAMES[tier - 1].en} ${tool.en}`;
}
/** The next tool for a trade: its price and the level of the trade it asks for. */
export function nextTool(player: PlayerState, trade: TradeId): { tier: number; needs: number; gold: number; materials: Pile } | null {
  const tier = toolTier(player, trade);
  return tier >= TIERS || !TOOLS.some((entry) => entry.trade === trade) ? null : { tier: tier + 1, needs: TIER_NEEDS[tier], ...toolCost(tier) };
}
export const canMakeTool = (player: PlayerState, trade: TradeId): boolean => {
  const next = nextTool(player, trade);
  return next !== null && tradeSkill(player, trade).level >= next.needs && goldFromStacks(player.inventory) >= next.gold && hasMaterials(player, next.materials);
};
export function makeTool(player: PlayerState, trade: TradeId, lang: Lang): Result {
  const pt = lang === "pt";
  const next = nextTool(player, trade);
  if (!next) return { ok: false, player, message: pt ? "Esta ferramenta já é a melhor." : "This tool is already the best." };
  const name = toolName(trade, next.tier, lang);
  if (tradeSkill(player, trade).level < next.needs) return { ok: false, player, message: pt ? `${name} exige ${TRADES[trade].pt} ${next.needs}.` : `${name} needs ${TRADES[trade].en} ${next.needs}.` };
  if (!canMakeTool(player, trade)) return { ok: false, player, message: pt ? `Faltam materiais ou ouro para ${name}.` : `Not enough materials or gold for ${name}.` };
  const paid = spendMaterials(spendGoldValue(player, next.gold)!, next.materials)!;
  return { ok: true, player: { ...paid, progress: { ...paid.progress, tools: { ...paid.progress.tools, [trade]: next.tier } } }, message: pt ? `${name} pronta. Você nunca a perde.` : `${name} ready. You never lose it.` };
}

// ---------------------------------------------------------------- dismantling

/** What comes back from a piece taken apart: about a third of what it would take to make. */
export function salvage(item: ItemDef): Pile {
  const line = lineOf(item);
  if (!line) return {};
  const id = LINES[line].made[tierOf(item)].id;
  return { [id]: Math.max(1, Math.floor((bodyOf(item)[id] ?? 0) / 3)) };
}
export function dismantle(player: PlayerState, itemId: string, lang: Lang): Result {
  const pt = lang === "pt";
  const item = ITEMS[itemId];
  const gained = item ? (Object.entries(salvage(item)) as [MaterialId, number][]) : [];
  if (!item || gained.length === 0 || !player.inventory.some((row) => row.item.id === itemId)) return { ok: false, player, message: pt ? "Só dá para desmontar armas e armaduras que estão na mochila." : "Only weapons and armour in the bag can be taken apart." };
  const [[id, qty]] = gained;
  const inventory = player.inventory.map((row) => (row.item.id === itemId ? { ...row, qty: row.qty - 1 } : row)).filter((row) => row.qty > 0);
  const stored = { ...player.progress.stored, [id]: (player.progress.stored[id] ?? 0) + qty };
  const trained = trainCraft({ ...player, inventory, progress: { ...player.progress, stored } }, LINES[lineOf(item)!].craft, REFINE_XP[tierOf(item)] * qty * 0.5, lang);
  const name = pt ? item.namePt : item.name;
  return { ok: true, player: trained.player, message: (pt ? `${name} virou ${qty}x ${MATERIALS[id].namePt}, no Depot.` : `${name} became ${qty}x ${MATERIALS[id].name}, in the Depot.`) + trained.line };
}

// ---------------------------------------------------------------- making

export const QUALITY_NAMES = [
  { pt: "", en: "" },
  { pt: "Boa", en: "Fine" },
  { pt: "Excelente", en: "Superb" },
  { pt: "Obra-prima", en: "Masterwork" },
];
export const MAX_QUALITY = QUALITY_NAMES.length - 1;

/** Chance of each quality, best first, in percent. */
export function qualityOdds(player: PlayerState, entry: Recipe): [masterwork: number, superb: number, fine: number] {
  const above = Math.min(18, Math.max(0, craftSkill(player, entry.craft).level - entry.needs));
  return [3 + Math.round(above * 0.6), 10 + Math.round(above * 1.2), 25 + Math.round(above * 1.5)];
}

export function hasQuality(item: ItemDef): boolean {
  return item.kind !== "consumable";
}

/** Recipes this character can put to use, easiest first. */
export function recipesFor(player: PlayerState): Recipe[] {
  const usable = ({ itemId }: Recipe) => {
    const item = ITEMS[itemId];
    if (item.kind === "shield") return player.branch === "guardian";
    if (item.kind === "ring" || item.kind === "amulet") return true;
    if (item.make) return gearFits(player, item);
    if (player.branch === "assassin" && item.weaponFamily === "bow") return false;
    if (player.branch === "berserker" && item.weaponFamily === "club") return false;
    return weaponAllowedFor(player, item);
  };
  return RECIPES.filter(usable).sort((a, b) => a.needs - b.needs);
}

export function canCraft(player: PlayerState, entry: Recipe): boolean {
  return (
    craftSkill(player, entry.craft).level >= entry.needs &&
    goldFromStacks(player.inventory) >= entry.gold &&
    hasMaterials(player, entry.materials)
  );
}

export function craftItem(
  player: PlayerState,
  itemId: string,
  lang: Lang,
  roll = Math.random(),
): { ok: boolean; player: PlayerState; message: string } {
  const pt = lang === "pt";
  const fail = (ptMsg: string, enMsg: string) => ({ ok: false, player, message: pt ? ptMsg : enMsg });
  const entry = RECIPES.find((row) => row.itemId === itemId);
  if (!entry) return fail("Não existe receita para isso.", "There is no recipe for that.");
  const item = ITEMS[itemId];
  const name = pt ? item.namePt : item.name;
  const { level } = craftSkill(player, entry.craft);
  if (level < entry.needs) return fail(`${name} exige ${CRAFTS[entry.craft].pt} ${entry.needs}. A sua é ${level}.`, `${name} needs ${CRAFTS[entry.craft].en} ${entry.needs}. Yours is ${level}.`);
  if (!canCraft(player, entry)) return fail(`Faltam materiais ou ouro para criar ${name}.`, `Not enough materials or gold to craft ${name}.`);
  const paid = spendMaterials(spendGoldValue(player, entry.gold)!, entry.materials)!;
  if (!canCarry(paid, item, entry.qty)) return { ok: false, player, message: overweightMessage(item, entry.qty, paid, lang) };

  const { progress } = paid;
  let rolled = 0;
  if (hasQuality(item)) {
    let left = roll * 100;
    qualityOdds(player, entry).some((chance, i) => {
      if (left < chance) rolled = MAX_QUALITY - i;
      left -= chance;
      return rolled > 0;
    });
  }
  const best = Math.max(rolled, progress.quality[itemId] ?? 0);
  const inventory = paid.inventory.some((row) => row.item.id === itemId)
    ? paid.inventory.map((row) => (row.item.id === itemId ? { ...row, qty: row.qty + entry.qty } : row))
    : [...paid.inventory, { item, qty: entry.qty }];
  const next: PlayerState = {
    ...paid,
    inventory,
    progress: {
      ...progress,
      quality: best > 0 ? { ...progress.quality, [itemId]: best } : progress.quality,
    },
  };
  const trained = trainCraft(next, entry.craft, entry.xp, lang);
  const made = `${name}${entry.qty > 1 ? ` x${entry.qty}` : ""}${rolled > 0 ? ` (${QUALITY_NAMES[rolled][lang]})` : ""}`;
  return { ok: true, player: trained.player, message: (pt ? `Você criou ${made}.` : `You crafted ${made}.`) + trained.line };
}

/** How many times in a row there is gold, material and room in the bag for it. */
export function craftTimes(player: PlayerState, entry: Recipe): number {
  if (!canCraft(player, entry)) return 0;
  const piles = (Object.entries(entry.materials) as [MaterialId, number][]).filter(([, need]) => need > 0).map(([id, need]) => ownedMaterial(player, id) / need);
  let times = Math.floor(Math.min(999, entry.gold > 0 ? goldFromStacks(player.inventory) / entry.gold : 999, ...piles));
  while (times > 1 && !canCarry(player, ITEMS[entry.itemId], entry.qty * times)) times -= 1;
  return times;
}
/** The same recipe over and over: it stops where something runs out, and what was made is kept. */
export function craftMany(player: PlayerState, itemId: string, times: number, lang: Lang): { ok: boolean; player: PlayerState; message: string } {
  const entry = RECIPES.find((row) => row.itemId === itemId);
  let result = craftItem(player, itemId, lang);
  if (!result.ok || !entry || !(times > 1)) return result;
  let made = 1;
  for (; made < Math.min(999, Math.floor(times)); made += 1) { const next = craftItem(result.player, itemId, lang); if (!next.ok) break; result = next; }
  const [before, { level }] = [craftSkill(player, entry.craft).level, craftSkill(result.player, entry.craft)];
  const name = ITEMS[itemId][lang === "pt" ? "namePt" : "name"];
  return { ok: true, player: result.player, message: `${lang === "pt" ? "Você criou" : "You crafted"} ${name} x${made * entry.qty}.${level > before ? (lang === "pt" ? ` ${CRAFTS[entry.craft].pt} subiu para ${level}!` : ` ${CRAFTS[entry.craft].en} is now ${level}!`) : ""}` };
}

/** A piece worth making now: affordable, wearable and better than what is worn in its place. */
export function craftableUpgrade(player: PlayerState): ItemDef | null {
  const better = (item: ItemDef) => {
    if (!hasQuality(item) || player.level < (item.minLevel ?? 1) || player.inventory.some((row) => row.item.id === item.id)) return false;
    // A twin is only worth the trip for the trail that fights with it.
    const trail = player.progress.arts?.[0] ?? 0;
    if (item.kind === "weapon" && (player.branch === "hunter" ? Boolean(item.short) !== (trail === 2) : player.branch === "naturalist" && Boolean(item.beast) !== (trail === 1))) return false;
    if (item.beast && player.equipment.weapon?.beast && item.beast !== player.equipment.weapon.beast) return false;
    if (item.kind === "weapon" && shieldTrail(player)) return false;
    if (item.kind === "weapon") return (item.attack ?? 0) > (player.equipment.weapon?.attack ?? 0);
    if (item.kind === "amulet") return (item.power ?? 0) > (player.equipment.amulet?.power ?? 0);
    if (item.kind === "ring") return (item.defBonus ?? 0) + (item.power ?? 0) > (player.equippedRing?.defBonus ?? 0) + (player.equippedRing?.atkBonus ?? 0) + (player.equippedRing?.power ?? 0);
    const slot = item.kind === "helmet" ? "head" : (item.kind as "armor" | "legs" | "boots" | "shield");
    const worth = (piece: ItemDef | null) => (piece?.defBonus ?? 0) + (piece?.power ?? 0);
    return worth(item) > worth(player.equipment[slot]);
  };
  // The weapon is what every spell leans on: it goes first.
  const could = recipesFor(player).reverse().filter((row) => canCraft(player, row) && better(ITEMS[row.itemId]));
  const entry = could.find((row) => ITEMS[row.itemId].kind === (shieldTrail(player) ? "shield" : "weapon")) ?? could[0];
  return entry ? ITEMS[entry.itemId] : null;
}
