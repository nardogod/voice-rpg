import { canCarry, overweightMessage } from "./capacity";
import { goldFromStacks, spendGoldValue } from "./coins";
import { ITEMS } from "./data";
import type { ItemDef, Lang, MaterialId, PlayerState } from "./types";
import { weaponAllowedFor } from "./weapons";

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
  ...each(["wolf_mace", "wolf_blade", "wolf_wand", "wolf_rod", "wolf_bow", "wolf_dagger"], 1, 25, 40, { hide: 5, ore: 2 }),
  recipe("strong_health_potion", 3, 20, 35, { hide: 2, tusk: 1 }, 2),
  recipe("strong_mana_potion", 3, 20, 35, { hide: 2, tusk: 1 }, 2),
  ...each(["orc_mace", "orc_cleaver"], 4, 60, 180, { ore: 8, tusk: 6 }),
  ...each(["widow_wand", "widow_rod", "widow_bow", "widow_dagger"], 4, 60, 180, { tusk: 4, silk: 4 }),
  recipe("orc_boots", 3, 45, 90, { hide: 6, tusk: 3 }),
  recipe("orc_legs", 4, 50, 140, { ore: 6, tusk: 5 }),
  recipe("orc_shield", 4, 50, 150, { ore: 8, tusk: 4 }),
  recipe("orc_armor", 5, 70, 240, { ore: 12, tusk: 8 }),
  recipe("silk_hat", 4, 45, 120, { hide: 4, silk: 3 }),
  recipe("silk_robe", 5, 70, 240, { hide: 6, silk: 8 }),
  ...each(["lord_mace", "lord_sword", "lord_wand", "lord_rod", "lord_bow", "lord_dagger"], 7, 150, 600, { tusk: 8, silk: 6, crest: 2 }),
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
    if (item.kind === "shield") return player.vocation === "knight" && player.branch !== "berserker";
    if (item.visual.shape === "robe" || item.visual.shape === "hat") return player.vocation === "mage" || player.vocation === "healer";
    if (player.branch === "assassin" && item.weaponFamily === "bow") return false;
    return weaponAllowedFor(player, item);
  };
  return RECIPES.filter(usable).sort((a, b) => a.trade - b.trade);
}

export function canCraft(player: PlayerState, entry: Recipe): boolean {
  return (
    tradeLevel(player).level >= entry.trade &&
    goldFromStacks(player.inventory) >= entry.gold &&
    Object.entries(entry.materials).every(([id, qty]) => (player.progress.materials[id as MaterialId] ?? 0) >= qty)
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
  const paid = spendGoldValue(player, entry.gold)!;
  if (!canCarry(paid, item, entry.qty)) return { ok: false, player, message: overweightMessage(item, entry.qty, paid, lang) };

  const { progress } = paid;
  const materials = { ...progress.materials };
  for (const [id, qty] of Object.entries(entry.materials)) materials[id as MaterialId]! -= qty;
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
      materials,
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
    const slot = item.kind === "helmet" ? "head" : (item.kind as "armor" | "legs" | "boots" | "shield");
    return (item.defBonus ?? 0) > (player.equipment[slot]?.defBonus ?? 0);
  };
  const entry = recipesFor(player).reverse().find((row) => canCraft(player, row) && better(ITEMS[row.itemId]));
  return entry ? ITEMS[entry.itemId] : null;
}
