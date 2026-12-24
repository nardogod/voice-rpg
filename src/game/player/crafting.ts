import { canCarry, overweightMessage } from "./capacity";
import { goldFromStacks, spendGoldValue } from "./coins";
import { hasMaterials, spendMaterials } from "./materials";
import { ITEMS } from "../content/data";
import type { ItemDef, Lang, MaterialId, PlayerState } from "../types";
import { gearFits, weaponAllowedFor } from "../combat/weapons";

/**
 * The workshop: materials become gear. Every craft trains the trade, a higher trade opens better
 * recipes and raises the odds of a finer piece. Quality belongs to the character and the item id,
 * like the forge level, and only ever goes up.
 */
export interface Recipe {
  itemId: string;
  qty: number;
  trade: number;
  xp: number;
  gold: number;
  materials: Partial<Record<MaterialId, number>>;
}

const recipe = (itemId: string, trade: number, xp: number, gold: number, materials: Recipe["materials"], qty = 1): Recipe => ({ itemId, qty, trade, xp, gold, materials });
const each = (ids: string[], ...rest: [trade: number, xp: number, gold: number, materials: Recipe["materials"]]) => ids.map((id) => recipe(id, ...rest));

export const RECIPES: Recipe[] = [
  recipe("health_potion", 1, 10, 12, { hide: 2 }, 2),
  recipe("mana_potion", 1, 10, 12, { hide: 2 }, 2),
  recipe("wolf_axe", 1, 40, 40, { hide: 12, ore: 3 }),
  recipe("wolf_spear", 1, 40, 40, { hide: 12, wood: 3 }),
  ...each(["wolf_mace", "wolf_blade", "wolf_wand", "wolf_rod", "wolf_bow", "wolf_dagger"], 1, 40, 40, { hide: 12, ore: 3 }),
  recipe("strong_health_potion", 3, 20, 35, { hide: 2, tusk: 1 }, 2),
  recipe("strong_mana_potion", 3, 20, 35, { hide: 2, tusk: 1 }, 2),
  ...each(["orc_mace", "orc_cleaver"], 4, 100, 180, { ore: 18, tusk: 14 }),
  ...each(["widow_wand", "widow_rod", "widow_bow"], 4, 100, 180, { wood: 16, silk: 10 }),
  recipe("widow_dagger", 4, 100, 180, { ore: 14, silk: 10 }),
  recipe("orc_boots", 3, 60, 90, { hide: 16, tusk: 8 }),
  recipe("orc_helmet", 3, 70, 120, { ore: 14, tusk: 10 }),
  recipe("orc_legs", 4, 80, 140, { ore: 16, tusk: 12 }),
  recipe("orc_shield", 4, 80, 150, { ore: 20, tusk: 10 }),
  recipe("briar_shield", 1, 40, 45, { hide: 10, ore: 6 }),
  recipe("venom_shield", 4, 100, 180, { ore: 20, silk: 10, tusk: 8 }),
  recipe("lord_shield", 7, 150, 600, { ore: 26, silk: 20, crest: 3 }),
  recipe("orc_armor", 5, 120, 240, { ore: 28, tusk: 18 }),
  recipe("silk_boots", 3, 60, 90, { fiber: 12, silk: 6 }),
  recipe("silk_hat", 3, 70, 120, { fiber: 14, silk: 8 }),
  recipe("silk_legs", 4, 80, 140, { fiber: 16, silk: 10 }),
  recipe("silk_robe", 5, 120, 240, { fiber: 24, silk: 18 }),
  recipe("stalker_boots", 3, 60, 90, { hide: 18, tusk: 6 }),
  recipe("stalker_hood", 3, 70, 120, { hide: 22, tusk: 6 }),
  recipe("stalker_legs", 4, 80, 140, { hide: 26, silk: 6 }),
  recipe("stalker_coat", 5, 120, 240, { hide: 38, silk: 10 }),
  ...each(["lord_mace", "lord_sword", "lord_wand", "lord_rod", "lord_bow", "lord_dagger"], 7, 150, 600, { tusk: 24, silk: 18, crest: 3 }),
  recipe("orc_axe", 4, 100, 180, { ore: 18, tusk: 14 }),
  recipe("widow_spear", 4, 100, 180, { wood: 16, silk: 10 }),
  ...each(["lord_axe", "lord_spear"], 7, 150, 600, { tusk: 24, silk: 18, crest: 3 }),
  ...each(["basalt_boots", "talon_boots", "vesper_boots"], 5, 100, 260, { tusk: 12, hide: 14, silk: 8 }),
  ...each(["basalt_helmet", "talon_hood", "vesper_hat"], 5, 110, 300, { tusk: 16, hide: 16, silk: 10 }),
  ...each(["basalt_legs", "talon_legs", "vesper_legs"], 6, 120, 360, { tusk: 20, hide: 20, silk: 12 }),
  ...each(["basalt_armor", "talon_coat", "vesper_robe"], 6, 140, 480, { tusk: 26, hide: 26, silk: 16, crest: 1 }),
  recipe("basalt_shield", 6, 130, 400, { ore: 34, tusk: 18 }),
  recipe("ember_charm", 4, 90, 260, { claw: 6, silk: 6 }),
  recipe("frost_charm", 4, 90, 260, { gem: 5, silk: 6 }),
  recipe("storm_charm", 4, 90, 260, { gem: 5, ore: 10 }),
  recipe("grove_charm", 4, 90, 260, { venom: 6, wood: 10 }),
  recipe("grave_charm", 4, 90, 260, { bone: 5, silk: 6 }),
  recipe("great_health_potion", 8, 60, 160, { thickhide: 2, venom: 1 }, 2),
  recipe("great_mana_potion", 8, 60, 160, { moonfiber: 2, gem: 1 }, 2),
  recipe("lunar_ring", 2, 60, 150, { hide: 20, fang: 2 }),
  recipe("iron_heart_ring", 3, 80, 300, { ore: 24, core: 3 }),
  recipe("ash_ring", 5, 120, 500, { silk: 22, ash: 3 }),
  recipe("claw_ring", 3, 70, 220, { hide: 16, claw: 6 }),
  recipe("venom_ring", 4, 90, 350, { silk: 10, venom: 7 }),
  recipe("horn_ring", 5, 110, 450, { tusk: 18, horn: 8 }),
  recipe("gem_ring", 6, 130, 600, { ore: 28, gem: 9 }),
  recipe("bone_ring", 8, 180, 1100, { silk: 24, bone: 12, crest: 2 }),
  ...each(["ancient_helmet", "ancient_hood", "ancient_hat"], 7, 160, 700, { tusk: 34, ore: 24, rune: 3 }),
  ...each(["ancient_armor", "ancient_coat", "ancient_robe"], 8, 200, 1000, { silk: 34, hide: 30, eye: 4 }),
  ...each(["ancient_mace", "ancient_sword", "ancient_wand", "ancient_rod", "ancient_bow", "ancient_dagger", "ancient_axe", "ancient_spear"], 9, 250, 1500, { tusk: 40, silk: 30, crest: 5, scale: 4 }),
  recipe("slag_boots", 9, 260, 1200, { blackore: 40, ironwood: 10 }),
  recipe("slag_helmet", 9, 280, 1400, { blackore: 50, thickhide: 10 }),
  recipe("slag_legs", 10, 300, 1600, { blackore: 60, thickhide: 15 }),
  recipe("slag_armor", 10, 400, 2400, { blackore: 90, thickhide: 20, crest: 4 }),
  recipe("ashfang_boots", 9, 260, 1200, { thickhide: 40, moonfiber: 10 }),
  recipe("ashfang_hood", 9, 280, 1400, { thickhide: 50, moonfiber: 10 }),
  recipe("ashfang_legs", 10, 300, 1600, { thickhide: 60, blackore: 15 }),
  recipe("ashfang_coat", 10, 400, 2400, { thickhide: 90, blackore: 20, crest: 4 }),
  recipe("moon_boots", 9, 260, 1200, { moonfiber: 40, thickhide: 10 }),
  recipe("moon_hat", 9, 280, 1400, { moonfiber: 50, ironwood: 10 }),
  recipe("moon_legs", 10, 300, 1600, { moonfiber: 60, thickhide: 15 }),
  recipe("moon_robe", 10, 400, 2400, { moonfiber: 90, ironwood: 20, crest: 4 }),
  ...each(["eclipse_mace", "eclipse_sword", "eclipse_dagger", "eclipse_axe"], 10, 500, 3500, { blackore: 90, ironwood: 40, crest: 8 }),
  ...each(["eclipse_wand", "eclipse_rod", "eclipse_bow", "eclipse_pike"], 10, 500, 3500, { ironwood: 90, moonfiber: 40, crest: 8 }),
  recipe("prism_amulet", 9, 300, 2200, { gem: 16, bone: 12, dust: 15, crest: 3 }),
  recipe("meteor_boots", 10, 420, 3600, { blackore: 80, thickhide: 30, gem: 10 }),
  recipe("meteor_helmet", 10, 440, 4000, { blackore: 95, thickhide: 30, gem: 12, crest: 4 }),
  recipe("meteor_legs", 10, 460, 4400, { blackore: 110, thickhide: 35, gem: 14, crest: 4 }),
  recipe("meteor_armor", 10, 560, 6000, { blackore: 150, thickhide: 45, gem: 18, crest: 10 }),
  recipe("meteor_shield", 10, 500, 5000, { blackore: 130, ironwood: 40, horn: 18, crest: 6 }),
  recipe("nightfall_boots", 10, 420, 3600, { thickhide: 80, moonfiber: 30, claw: 10 }),
  recipe("nightfall_hood", 10, 440, 4000, { thickhide: 95, moonfiber: 30, claw: 12, crest: 4 }),
  recipe("nightfall_legs", 10, 460, 4400, { thickhide: 110, blackore: 35, claw: 14, crest: 4 }),
  recipe("nightfall_coat", 10, 560, 6000, { thickhide: 150, blackore: 45, claw: 18, crest: 10 }),
  recipe("starwoven_boots", 10, 420, 3600, { moonfiber: 80, thickhide: 30, bone: 10 }),
  recipe("starwoven_hat", 10, 440, 4000, { moonfiber: 95, ironwood: 30, bone: 12, crest: 4 }),
  recipe("starwoven_legs", 10, 460, 4400, { moonfiber: 110, thickhide: 35, bone: 14, crest: 4 }),
  recipe("starwoven_robe", 10, 560, 6000, { moonfiber: 150, ironwood: 45, bone: 18, crest: 10 }),
  ...each(["dawn_sword", "dawn_axe", "dawn_mace", "dawn_dagger"], 10, 700, 8000, { blackore: 160, ironwood: 70, horn: 20, crest: 14 }),
  ...each(["dawn_wand", "dawn_rod", "dawn_bow", "dawn_spear"], 10, 700, 8000, { ironwood: 160, moonfiber: 70, bone: 20, crest: 14 }),
  recipe("dawn_ring", 10, 600, 7000, { blackore: 60, gem: 24, bone: 24, crest: 12 }),
];

export const MAX_TRADE = 10;
/** Total experience for each level of the trade. */
const TRADE_XP = [0, 40, 100, 190, 320, 500, 740, 1050, 1450, 1950];

export function tradeLevel(player: PlayerState): { level: number; xp: number; next: number } {
  const total = player.progress.craftXp;
  const level = TRADE_XP.filter((needed) => total >= needed).length;
  const from = TRADE_XP[level - 1];
  return { level, xp: total - from, next: level < MAX_TRADE ? TRADE_XP[level] - from : 0 };
}

export const QUALITY_NAMES = [
  { pt: "", en: "" },
  { pt: "Boa", en: "Fine" },
  { pt: "Excelente", en: "Superb" },
  { pt: "Obra-prima", en: "Masterwork" },
];
export const MAX_QUALITY = QUALITY_NAMES.length - 1;

/** Chance of each quality, best first, in percent. */
export function qualityOdds(player: PlayerState, entry: Recipe): [masterwork: number, superb: number, fine: number] {
  const above = Math.max(0, tradeLevel(player).level - entry.trade);
  return [3 + above * 2, 10 + above * 4, 25 + above * 5];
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
  return RECIPES.filter(usable).sort((a, b) => a.trade - b.trade);
}

export function canCraft(player: PlayerState, entry: Recipe): boolean {
  return (
    tradeLevel(player).level >= entry.trade &&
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
  const { level } = tradeLevel(player);
  if (level < entry.trade) return fail(`${name} exige Ofício ${entry.trade}. O seu é ${level}.`, `${name} needs Trade ${entry.trade}. Yours is ${level}.`);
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
      craftXp: progress.craftXp + entry.xp,
      quality: best > 0 ? { ...progress.quality, [itemId]: best } : progress.quality,
    },
  };
  const grew = tradeLevel(next).level;
  const made = `${name}${entry.qty > 1 ? ` x${entry.qty}` : ""}${rolled > 0 ? ` (${QUALITY_NAMES[rolled][lang]})` : ""}`;
  const trained = grew > level ? (pt ? ` Ofício subiu para ${grew}!` : ` Trade is now ${grew}!`) : "";
  return { ok: true, player: next, message: (pt ? `Você criou ${made}.` : `You crafted ${made}.`) + trained };
}

/** A piece worth making now: affordable, wearable and better than what is worn in its place. */
export function craftableUpgrade(player: PlayerState): ItemDef | null {
  const better = (item: ItemDef) => {
    if (!hasQuality(item) || player.level < (item.minLevel ?? 1) || player.inventory.some((row) => row.item.id === item.id)) return false;
    if (item.kind === "weapon") return (item.attack ?? 0) > (player.equipment.weapon?.attack ?? 0);
    if (item.kind === "amulet") return (item.power ?? 0) > (player.equipment.amulet?.power ?? 0);
    if (item.kind === "ring") return (item.defBonus ?? 0) + (item.power ?? 0) > (player.equippedRing?.defBonus ?? 0) + (player.equippedRing?.atkBonus ?? 0) + (player.equippedRing?.power ?? 0);
    const slot = item.kind === "helmet" ? "head" : (item.kind as "armor" | "legs" | "boots" | "shield");
    const worth = (piece: ItemDef | null) => (piece?.defBonus ?? 0) + (piece?.power ?? 0);
    return worth(item) > worth(player.equipment[slot]);
  };
  const entry = recipesFor(player).reverse().find((row) => canCraft(player, row) && better(ITEMS[row.itemId]));
  return entry ? ITEMS[entry.itemId] : null;
}
