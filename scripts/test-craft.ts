import { addGoldValue, goldFromStacks } from "../src/game/player/coins.ts";
import { MAX_QUALITY, RECIPES, craftItem, craftableUpgrade, qualityOdds, recipesFor, tradeLevel } from "../src/game/player/crafting.ts";
import { BRANCHES, ITEMS } from "../src/game/content/data.ts";
import { applyEquip, createInitialState, quickPotion } from "../src/game/helpers.ts";
import { parseCommand } from "../src/game/voice/parser.ts";
import { applyJourneyAction, createProgress, forgedName, gearBonus, nextGoal, sanitizeProgress, sellPrice } from "../src/game/player/progress.ts";
import { combatStats } from "../src/game/combat/stats.ts";
import { SAVE_KEY, applyProfileById, loadAccount } from "../src/game/player/storage.ts";
import type { BranchId, PlayerState } from "../src/game/types.ts";
import { equipBlock } from "../src/game/combat/weapons.ts";

let failed = 0;
function assert(ok: boolean, describe: string, got?: unknown) {
  if (ok) return console.log(`PASS  ${describe}`);
  failed += 1;
  console.error(`FAIL  ${describe}`, got ?? "");
}

const rich = (branch: BranchId, level = 12, craftXp = 5000): PlayerState => {
  const player = createInitialState(BRANCHES[branch].vocation, true, "pt", branch).player;
  return addGoldValue({ ...player, level, progress: { ...createProgress(), craftXp, materials: { hide: 99, ore: 99, tusk: 99, silk: 99, crest: 9, fang: 9, core: 9, ash: 9, rune: 9, eye: 9, scale: 9, wood: 99, fiber: 99, blackore: 99, ironwood: 99, moonfiber: 99, thickhide: 99 } } }, 5000);
};

// Recipes
assert(RECIPES.every((row) => ITEMS[row.itemId]), "every recipe makes a real item");
assert(RECIPES.every((row) => sellPrice(ITEMS[row.itemId]) * row.qty <= row.gold), "crafting to sell never makes money out of thin air", RECIPES.filter((row) => sellPrice(ITEMS[row.itemId]) * row.qty > row.gold).map((row) => row.itemId));
for (const branch of Object.keys(BRANCHES) as BranchId[]) {
  const player = rich(branch, 28);
  const items = recipesFor(player).map((row) => ITEMS[row.itemId]);
  const weapons = items.filter((item) => item.kind === "weapon");
  assert(items.every((item) => equipBlock(player, item, "pt") === null), `${branch} only sees recipes it can use`);
  assert([...new Set(weapons.map((item) => item.minLevel))].join() === "3,7,11,14,24,28", `${branch} has a weapon for each stage`, weapons.map((item) => item.id));
}

// Crafting
const hunter = rich("hunter", 7, 0);
const first = craftItem(hunter, "wolf_bow", "pt", 0.99);
assert(first.ok && first.player.inventory.some((row) => row.item.id === "wolf_bow") && first.player.progress.materials.hide === 87, "crafting takes the materials and gives the item");
assert(goldFromStacks(first.player.inventory) === goldFromStacks(hunter.inventory) - 40, "crafting takes the gold");
assert(!craftItem(hunter, "widow_bow", "pt").ok, "better recipes wait for the trade");
assert(!craftItem({ ...hunter, progress: { ...hunter.progress, materials: {} } }, "wolf_bow", "pt").ok, "no materials, no item");
assert(tradeLevel(craftItem(first.player, "wolf_bow", "pt", 0.99).player).level === 2, "crafting trains the trade");
const [masterwork] = qualityOdds(rich("hunter"), RECIPES[0]);
assert(masterwork > qualityOdds(hunter, RECIPES[0])[0], "a better trade makes finer pieces");
const master = craftItem(hunter, "wolf_bow", "pt", 0);
assert(master.player.progress.quality.wolf_bow === MAX_QUALITY && master.message.includes("Obra-prima"), "a lucky craft is a masterwork", master.message);
assert(craftItem(master.player, "wolf_bow", "pt", 0.99).player.progress.quality.wolf_bow === MAX_QUALITY, "quality never goes down");
assert(gearBonus(master.player, ITEMS.wolf_bow) === MAX_QUALITY && forgedName(master.player, ITEMS.wolf_bow, "pt").includes("★★★"), "quality counts and shows");
const armor = { ...rich("guardian"), equipment: { ...rich("guardian").equipment, armor: ITEMS.orc_armor } };
assert(combatStats({ ...armor, progress: { ...armor.progress, quality: { orc_armor: 3 } } }).def === combatStats(armor).def + 3, "armour quality raises defence");
assert(applyJourneyAction(hunter, { type: "craft", itemId: "wolf_bow" }, "pt").ok, "the village action crafts");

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
memory.set(SAVE_KEY, JSON.stringify({ ...loadAccount(), profiles: [old], activeProfileId: "old" }));
const moved = applyProfileById(createInitialState("archer", true, "pt"), "old")?.player;
assert(moved?.branch === "assassin" && moved.level === 6 && moved.equipment.weapon?.id === "sniper_bow", "an old Sniper loads as an Assassin with the same gear", moved?.branch);
assert(Boolean(moved?.learnedSpells.includes("shadow_strike") && moved.learnedSpells.includes("smoke_bomb") && moved.inventory.some((row) => row.item.id === "assassin_dagger")), "paid spells are swapped and a dagger waits in the bag", moved?.learnedSpells);

if (failed > 0) process.exit(1);
