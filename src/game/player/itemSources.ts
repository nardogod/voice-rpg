import { TREASURES } from "../content/depths";
import { CRAWL_LIST } from "../adventure/crawl";
import { REWARDS, type MysteryId } from "../content/mysteries";
import { QUESTS } from "../adventure/story";
import { INITIAL_SPAWNS, ITEMS, MONSTERS, BRANCHES } from "../content/data";
import { WAYFARER, WAYFARER_ARMS } from "../content/realmItems";
import { getZoneAt, getZoneName } from "../helpers";
import type { Lang, ZoneId } from "../types";
import { CRAFTS, RECIPES } from "./crafting";
import { SHOP_ITEMS } from "./progress";

export type SourceKind = "craft" | "drop" | "quest" | "shop" | "dungeon" | "start";
export interface ItemSource { kind: SourceKind; pt: string; en: string }

const zoneOf = (templateId: string, lang: Lang): string => {
  const spawn = [...INITIAL_SPAWNS, ...CRAWL_LIST.flatMap((entry) => entry.spawns)].find((entry) => entry.templateId === templateId);
  return spawn ? getZoneName(getZoneAt(spawn.x, spawn.y), lang) : "";
};

/** Where an item comes from, read from the recipes, the monsters, the quests and the shop themselves. */
function trace(): Map<string, ItemSource[]> {
  const found = new Map<string, ItemSource[]>();
  const add = (id: string, source: ItemSource) => found.set(id, [...(found.get(id) ?? []), source]);
  for (const row of RECIPES) add(row.itemId, { kind: "craft", pt: `Oficina, ${CRAFTS[row.craft].pt} ${row.needs}`, en: `Workshop, ${CRAFTS[row.craft].en} ${row.needs}` });
  for (const id of SHOP_ITEMS) add(id, { kind: "shop", pt: `Mercador, ${ITEMS[id].value}g`, en: `Merchant, ${ITEMS[id].value}g` });
  for (const quest of QUESTS) {
    const gifts = (quest.reward.gear ?? []).flatMap((kind) => (kind === "weapon" ? Object.values(WAYFARER_ARMS).map(([id]) => id) : Object.values(WAYFARER).map((set) => set[kind])));
    for (const id of [...Object.keys(quest.reward.items ?? {}), ...gifts]) add(id, { kind: "quest", pt: `Missão: ${quest.title.pt} (nível ${quest.level})`, en: `Quest: ${quest.title.en} (level ${quest.level})` });
  }
  for (const tpl of Object.values(MONSTERS)) {
    for (const { itemId, chance } of tpl.drops) {
      const percent = Math.round(chance * 100);
      add(itemId, { kind: "drop", pt: `${tpl.namePt} (nível ${tpl.level}, ${zoneOf(tpl.id, "pt")}): ${percent}%`, en: `${tpl.name} (level ${tpl.level}, ${zoneOf(tpl.id, "en")}): ${percent}%` });
    }
  }
  for (const crawl of CRAWL_LIST) for (const id of [...crawl.gear, ...(crawl.treasure ? [crawl.treasure] : []), ...Object.keys(crawl.chest.loot)]) add(id, { kind: "dungeon", pt: `Baú: ${crawl.names.pt}`, en: `Chest: ${crawl.names.en}` });
  for (const [id, { items }] of Object.entries(REWARDS) as [keyof typeof REWARDS & ZoneId, NonNullable<(typeof REWARDS)[MysteryId]>][]) for (const item of Object.keys(items)) add(item, { kind: "quest", pt: `Mistério: ${getZoneName(id, "pt")}`, en: `Mystery: ${getZoneName(id, "en")}` });
  const begin = Object.values(BRANCHES).map((branch) => branch.starterWeapon);
  for (const id of new Set(begin.map((item) => item.id))) add(id, { kind: "start", pt: "Arma inicial", en: "First weapon" });
  return found;
}

let known: Map<string, ItemSource[]> | null = null;
export const sourcesOf = (itemId: string): ItemSource[] => (known ??= trace()).get(itemId) ?? [];

export type Rarity = "common" | "uncommon" | "rare" | "legendary";
/** How hard it is to get, from the easiest of its sources. */
export function rarityOf(itemId: string): Rarity {
  const item = ITEMS[itemId];
  const list = sourcesOf(itemId);
  const level = item.minLevel ?? 1;
  if (list.some((entry) => entry.kind === "shop" || entry.kind === "start")) return "common";
  if (level >= 27 || TREASURES.some(({ id }) => id === itemId)) return "legendary";
  const chance = Math.max(0, ...Object.values(MONSTERS).flatMap((tpl) => tpl.drops.filter((drop) => drop.itemId === itemId).map((drop) => drop.chance)));
  if (list.some((entry) => entry.kind === "craft") || chance >= 0.15) return level >= 18 ? "rare" : "uncommon";
  return chance > 0 || level >= 18 ? "rare" : "uncommon";
}
