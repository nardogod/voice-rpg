import { fromOldMap as was } from "./old-map.ts";
import { addGoldValue, goldFromStacks } from "../src/game/player/coins.ts";
import { MAX_QUALITY, CRAFT_IDS, RECIPES, canRefine, craftItem, craftSkill, craftableUpgrade, dismantle, makeTool, qualityOdds, recipesFor, refine, refining, salvage, toolTier } from "../src/game/player/crafting.ts";
import { BRANCHES, ITEMS } from "../src/game/content/data.ts";
import { createInitialState } from "./kitted.ts";
import { applyEquip, quickPotion } from "../src/game/helpers.ts";
import { parseCommand } from "../src/game/voice/parser.ts";
import { MATERIALS, applyJourneyAction, createProgress, forgeCost, forgedName, gearBonus, nextGoal, sanitizeProgress, sellPrice } from "../src/game/player/progress.ts";
import { combatStats } from "../src/game/combat/stats.ts";
import { SAVE_KEY, applyProfileById, loadAccount } from "../src/game/player/storage.ts";
import type { BranchId, PlayerState } from "../src/game/types.ts";
import { LINES, LINE_IDS, MADE_WORTH, RAW_WORTH } from "../src/game/content/tiers.ts";
import { GATHER_NODES, unitMs } from "../src/game/player/gathering.ts";
import { equipBlock, trailBlock } from "../src/game/combat/weapons.ts";

let failed = 0;
function assert(ok: boolean, describe: string, got?: unknown) {
  if (ok) return console.log(`PASS  ${describe}`);
  failed += 1;
  console.error(`FAIL  ${describe}`, got ?? "");
}

const plenty = Object.fromEntries(Object.keys(MATERIALS).map((id) => [id, 99]));
const rich = (branch: BranchId, level = 12, craftXp = 5000): PlayerState => {
  const player = createInitialState(BRANCHES[branch].vocation, true, "pt", branch).player;
  return addGoldValue({ ...player, level, progress: { ...createProgress(), craftXp, materials: plenty } }, 5000);
};

// Recipes
assert(RECIPES.every((row) => ITEMS[row.itemId]), "every recipe makes a real item");
assert(RECIPES.every((row) => sellPrice(ITEMS[row.itemId]) * row.qty <= row.gold), "crafting to sell never makes money out of thin air", RECIPES.filter((row) => sellPrice(ITEMS[row.itemId]) * row.qty > row.gold).map((row) => row.itemId));
for (const branch of Object.keys(BRANCHES) as BranchId[]) {
  const player = rich(branch, 100);
  const items = recipesFor(player).map((row) => ITEMS[row.itemId]);
  const weapons = items.filter((item) => item.kind === "weapon");
  assert(items.every((item) => equipBlock(player, item, "pt") === null || trailBlock(player, item, "pt") !== null), `${branch} only sees recipes it can use`);
  assert([...new Set(weapons.map((item) => item.minLevel))].join() === "3,7,11,14,20,24,25,28,35,45,55,65,75,85,95", `${branch} has a weapon for each stage`, weapons.map((item) => item.id));
}

// Crafting
const hunter = rich("hunter", 7, 0);
const first = craftItem(hunter, "wolf_bow", "pt", 0.99);
assert(first.ok && first.player.inventory.some((row) => row.item.id === "wolf_bow") && first.player.progress.materials.plank === 95 && first.player.progress.materials.linen === 97, "crafting takes the materials and gives the item");
assert(goldFromStacks(first.player.inventory) === goldFromStacks(hunter.inventory) - 40, "crafting takes the gold");
assert(!craftItem(hunter, "widow_bow", "pt").ok, "better recipes wait for the trade");
assert(!craftItem({ ...hunter, progress: { ...hunter.progress, materials: {} } }, "wolf_bow", "pt").ok, "no materials, no item");
assert(craftSkill(first.player, "woodwork").level > 1 && craftSkill(first.player, "smithing").level === 1, "crafting trains its own craft, and no other");
const [masterwork] = qualityOdds(rich("hunter"), RECIPES[0]);
assert(masterwork > qualityOdds(hunter, RECIPES[0])[0], "a better trade makes finer pieces");
const master = craftItem(hunter, "wolf_bow", "pt", 0);
assert(master.player.progress.quality.wolf_bow === MAX_QUALITY && master.message.includes("Obra-prima"), "a lucky craft is a masterwork", master.message);
assert(craftItem(master.player, "wolf_bow", "pt", 0.99).player.progress.quality.wolf_bow === MAX_QUALITY, "quality never goes down");
assert(gearBonus(master.player, ITEMS.wolf_bow) === MAX_QUALITY && forgedName(master.player, ITEMS.wolf_bow, "pt").includes("★★★"), "quality counts and shows");
const armor = { ...rich("guardian"), equipment: { ...rich("guardian").equipment, armor: ITEMS.orc_armor } };
assert(combatStats({ ...armor, progress: { ...armor.progress, quality: { orc_armor: 3 } } }).def === combatStats(armor).def + 3, "armour quality raises defence");
assert(applyJourneyAction(hunter, { type: "craft", itemId: "wolf_bow" }, "pt").ok, "the village action crafts");

// Refining: two raw and one of the step below
const smith = { ...rich("guardian", 12, 0), ...was(5, 8), progress: { ...createProgress(), stored: { ore: 9, silverore: 4 } } };
const bars = refine(smith, "ironbar", true, "pt");
assert(bars.ok && bars.player.progress.stored.ironbar === 4 && bars.player.progress.stored.ore === 1 && goldFromStacks(bars.player.inventory) === goldFromStacks(smith.inventory) - 4, "two ores make a bar, and it waits in the Depot", bars.message);
assert(refine(smith, "ironbar", false, "pt").player.progress.stored.ironbar === 1, "one at a time works too");
assert(!refine(bars.player, "silverbar", true, "pt").ok && refine(bars.player, "silverbar", true, "pt").message.includes("Ferraria 5"), "a higher step asks for the craft");
const skilled = { ...bars.player, progress: { ...bars.player.progress, crafts: { smithing: 600 } } };
const silver = refine(skilled, "silverbar", true, "pt");
assert(canRefine(skilled, "silverbar") === 2 && silver.player.progress.stored.silverbar === 2 && silver.player.progress.stored.ironbar === 2, "each step uses the one below");
assert(refine({ ...skilled, progress: { ...skilled.progress, stored: { ore: 4, silverore: 4 } } }, null, true, "pt").player.progress.stored.silverbar === 2, "refining everything climbs the ladder");
assert(!refine({ ...smith, inventory: [] }, "ironbar", true, "pt").ok && !refine({ ...smith, progress: createProgress() }, null, true, "pt").ok, "no gold or no ore, no bar");
assert(LINE_IDS.every((line) => LINES[line].made.every(({ id }, tier) => MADE_WORTH[tier] * 0.04 < Object.entries(refining(id)!.materials).reduce((sum, [raw, qty]) => sum + qty! * (LINES[line].raw.some((entry) => entry.id === raw) ? RAW_WORTH[tier] : MADE_WORTH[tier - 1]) * 0.04, 0) + refining(id)!.gold)), "refining to sell never makes money out of thin air");

// Tools
const maker = { ...smith, progress: { ...createProgress(), materials: plenty } };
const pick = makeTool(maker, "mining", "pt");
assert(pick.ok && toolTier(pick.player, "mining") === 1 && !makeTool(pick.player, "mining", "pt").ok, "the first pickaxe is for anyone, the next one asks for Mining", pick.message);
assert(unitMs(pick.player, GATHER_NODES[0]) < unitMs(maker, GATHER_NODES[0]), "a tool makes the work faster");
assert(sanitizeProgress(pick.player.progress).tools?.mining === 1 && sanitizeProgress({ tools: { mining: 40, magic: 2 }, crafts: { smithing: 90, nope: 4 } }).tools?.mining === 7, "tools and crafts are saved, and damaged ones cleaned");

// Taking apart
const spare = { ...smith, inventory: [...smith.inventory, { item: ITEMS.slag_maul, qty: 1 }] };
const apart = dismantle(spare, "slag_maul", "pt");
assert(apart.ok && (apart.player.progress.stored.starbar ?? 0) >= 1 && !apart.player.inventory.some((row) => row.item.id === "slag_maul") && craftSkill(apart.player, "smithing").xp > 0, "an old piece becomes material of its own step", apart.message);
assert(!dismantle(smith, "slag_maul", "pt").ok && !dismantle({ ...smith, inventory: [{ item: ITEMS.health_potion, qty: 1 }] }, "health_potion", "pt").ok, "only spare weapons and armour");
assert(RECIPES.every((row) => Object.entries(salvage(ITEMS[row.itemId])).every(([id, qty]) => qty! <= (row.materials[id as keyof typeof row.materials] ?? 0) / 2)), "nobody gains by making and taking apart");

// The single trade of before
const old10 = rich("guardian", 28, 2000);
assert(CRAFT_IDS.every((id) => craftSkill(old10, id).level === 42) && CRAFT_IDS.every((id) => craftSkill(rich("guardian", 12, 0), id).level === 1), "whoever had the old trade at its top can still make everything");
const forger = { ...rich("guardian", 28), equipment: { ...rich("guardian").equipment, weapon: ITEMS.dawn_sword } };
const high = { ...forger, progress: { ...forger.progress, forge: { dawn_sword: 5 } } };
assert(forgeCost(ITEMS.wolf_mace, 5) === null && forgeCost(ITEMS.dawn_sword, 7) !== null && forgeCost(ITEMS.dawn_sword, 8) === null && applyJourneyAction(high, { type: "forge", itemId: "dawn_sword" }, "pt").player.progress.forge.dawn_sword === 6, "the best pieces go on to +8");
assert(gearBonus({ ...high, progress: { ...high.progress, forge: { dawn_sword: 8 } } }, ITEMS.dawn_sword) === 21, "and the last three steps give less each");

// Levels, goals, potions, voice
assert(applyEquip(first.player, ITEMS.wolf_bow).equipment.weapon?.id === "wolf_bow" && equipBlock(hunter, ITEMS.lord_bow, "pt")!.includes("11"), "gear asks for a level");
assert(equipBlock(createInitialState("mage", true, "pt", "curse").player, ITEMS.wand_of_decay, "pt") !== null, "a beginner cannot wield the depot wand");
assert(equipBlock(hunter, ITEMS.assassin_dagger, "pt") !== null && equipBlock(rich("assassin"), ITEMS.assassin_dagger, "pt") === null, "daggers belong to the Assassin");
assert(craftableUpgrade(hunter)?.id === "wolf_bow" && nextGoal(hunter, [], "pt").tab === "craft", "the goal card points at a useful craft");
const thirsty = { ...hunter, hp: 10, maxHp: 90, inventory: [{ item: ITEMS.health_potion, qty: 2 }, { item: ITEMS.strong_health_potion, qty: 1 }] };
assert(quickPotion(thirsty, "healHp").item.id === "strong_health_potion" && quickPotion({ ...thirsty, hp: 80 }, "healHp").item.id === "health_potion", "the quick button does not waste strong potions");
const say = (text: string) => parseCommand(text, { lang: "pt", vocation: "archer", branch: "hunter", inventory: [], inVillage: true } as Parameters<typeof parseCommand>[1]);
const heard = say("criar arco do lobo");
assert(heard?.type === "craft" && heard.itemId === "wolf_bow", "voice crafts by name", heard);
for (const [text, material] of [["refinar minério de ferro", "ironbar"], ["refinar barra de prata", "silverbar"], ["refinar tudo", undefined]] as const) { const said = say(text); assert(said?.type === "refine" && said.material === material, `"${text}" is understood`, said); }
const opened = say("criar itens");
assert(opened?.type === "journey_open" && opened.tab === "craft", "voice opens the workshop", opened);

// Saves
const clean = sanitizeProgress({ craftXp: -3, quality: { wolf_bow: 9, health_potion: 2, nope: 1 } });
assert(clean.craftXp === 0 && JSON.stringify(clean.quality) === `{"wolf_bow":${MAX_QUALITY}}`, "damaged trade saves are cleaned", clean);
const memory = new Map<string, string>();
(globalThis as { localStorage?: unknown }).localStorage = {
  getItem: (key: string) => memory.get(key) ?? null,
  setItem: (key: string, value: string) => memory.set(key, value),
  removeItem: (key: string) => memory.delete(key),
};
const old = { ...loadAccount().profiles[0], id: "old", name: "Velho", vocation: "archer", branch: "sniper", level: 6, gearApart: true, inventory: [], learnedSpells: ["exura", "precision_shot", "crippling_shot"], equipment: { head: null, armor: null, legs: null, boots: null, weapon: "sniper_bow", shield: null, ring: null } };
memory.set(SAVE_KEY, JSON.stringify({ season: 2, ...loadAccount(), profiles: [old], activeProfileId: "old" }));
const moved = applyProfileById(createInitialState("archer", true, "pt"), "old")?.player;
assert(moved?.branch === "assassin" && moved.level === 6 && moved.equipment.weapon?.weaponFamily === "dagger", "an old Sniper loads as an Assassin, with a dagger", moved?.branch);
assert(Boolean(moved?.learnedSpells.includes("shadow_strike") && moved.learnedSpells.includes("smoke_bomb") && moved.inventory.some((row) => row.item.id === "assassin_dagger")), "paid spells are swapped and a dagger waits in the bag", moved?.learnedSpells);

if (failed > 0) process.exit(1);
{
  const { applyJourneyAction, sellPrice } = await import("../src/game/player/progress.ts");
  const { craftTimes, RECIPES } = await import("../src/game/player/crafting.ts");
  const { createInitialState, addGoldValue, inventoryQty } = await import("../src/game/helpers.ts").then(async (h) => ({ ...h, addGoldValue: (await import("../src/game/player/coins.ts")).addGoldValue }));
  const { ITEMS } = await import("../src/game/content/data.ts");
  const born = createInitialState("knight", true, "pt", "guardian").player;
  const rich = addGoldValue({ ...born, inventory: [], progress: { ...born.progress, stored: { fiber: 21 } } }, 1000);
  const recipe = RECIPES.find((entry) => entry.itemId === "mana_potion")!;
  const most = craftTimes(rich, recipe);
  const seven = applyJourneyAction(rich, { type: "craft", itemId: "mana_potion", times: 7 }, "pt");
  const all = applyJourneyAction(rich, { type: "craft", itemId: "mana_potion", times: 99 }, "pt");
  const pile = applyJourneyAction(seven.player, { type: "shop_sell", itemId: "mana_potion", all: true }, "pt");
  const one = applyJourneyAction(seven.player, { type: "shop_sell", itemId: "mana_potion" }, "pt");
  const ok = most === 10 && inventoryQty(seven.player.inventory, "mana_potion") === 21 && seven.player.progress.stored.fiber === 7 && inventoryQty(all.player.inventory, "mana_potion") === 30
    && pile.ok && inventoryQty(pile.player.inventory, "mana_potion") === 0 && pile.message.includes(`x21 por ${sellPrice(ITEMS.mana_potion) * 21}g`) && inventoryQty(one.player.inventory, "mana_potion") === 20;
  console.log(`${ok ? "PASS" : "FAIL"}  many at once: seven times, as far as the material goes, and the whole pile sold`);
  if (!ok) { console.log(most, seven.message, all.message, pile.message, one.message); process.exit(1); }
}
