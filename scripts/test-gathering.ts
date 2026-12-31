import { CAVE_LORDS } from "../src/game/content/caveLords.ts";
import { TOMB_BEASTS } from "../src/game/content/tombs.ts";
import { REALM_BEASTS } from "../src/game/content/realms.ts";
import { lordById } from "../src/game/content/depths.ts";
import { findTrainerSpell } from "../src/game/player/spells.ts";
import { POWER_WORDS } from "../src/game/voice/powerWords.ts";
import { spellElement } from "../src/game/combat/elements.ts";
import { fromOldMap as was } from "./old-map.ts";
import { LINES, LINE_IDS, TIER_NEEDS } from "../src/game/content/tiers.ts";
import { ownedMaterial, spendMaterials, storeMaterials } from "../src/game/player/materials.ts";
import { maxCap } from "../src/game/player/capacity.ts";
import { FORMS, bookOf, inForm, PATHS, PATH_DUST, PATH_IDS, choosePath, dustFrom } from "../src/game/combat/paths.ts";
import { castRecall, recallPrice } from "../src/game/combat/escape.ts";
import { equipBlock } from "../src/game/combat/weapons.ts";
import { BRANCHES, GATHER_SPOTS, INITIAL_SPAWNS, ITEMS, MONSTERS, NPCS, TILE_GRID } from "../src/game/content/data.ts";
import { TROPHIES, trophyFrom, trophyOf } from "../src/game/content/trophies.ts";
import { FOUND_ITEMS } from "../src/game/content/foundItems.ts";
import { createInitialState } from "./kitted.ts";
import { isWalkable } from "../src/game/helpers.ts";
import { RECIPES, recipesFor, toolName } from "../src/game/player/crafting.ts";
import { applyDeathPenalty, formatDeathReport } from "../src/game/player/death.ts";
import { BUNDLED, GATHER_NODES, canToil, hideStep, MASTERIES, MAX_TRADE_SKILL, TRADE_IDS, UNIT_XP, bundleId, capeTier, gatherOnce, skin, startGathering, tradeSkill, tradeSkillXp, trainTrade, unitMs } from "../src/game/player/gathering.ts";
import { ELITE_HUNTING, contractOffers, recordKill, sanitizeProgress } from "../src/game/player/progress.ts";
import { retailor } from "../src/game/player/retailor.ts";
import { hasLearnedSpell, trainerCatalogFor } from "../src/game/player/spells.ts";
import { parseCommand } from "../src/game/voice/parser.ts";
import { startFlay } from "../src/game/player/carcass.ts";
import type { BranchId, MaterialId, PlayerState, TradeId } from "../src/game/types.ts";
import { hero, strength } from "./balance-sim.ts";

let failed = 0;
const check = (ok: boolean, name: string, got?: unknown) => {
  if (!ok) failed += 1;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : ` (${JSON.stringify(got)})`}`);
};
const someone = (branch: BranchId = "guardian"): PlayerState => createInitialState(BRANCHES[branch].vocation, true, "pt", branch).player;
const master = (player: PlayerState, ...trades: (typeof TRADE_IDS)[number][]): PlayerState => ({ ...player, progress: { ...player.progress, trades: Object.fromEntries(trades.map((trade) => [trade, 9_000_000])) } });

// Where
const far = (node: { x: number; y: number }, list: { x: number; y: number }[], tiles: number) => list.every((entry) => Math.max(Math.abs(entry.x - node.x), Math.abs(entry.y - node.y)) >= tiles);
const badNodes = GATHER_NODES.filter((node) => isWalkable(TILE_GRID[node.y][node.x]) === Boolean(node.wild) || !far(node, INITIAL_SPAWNS, 2) || !far(node, NPCS, 1) || !far(node, GATHER_SPOTS, 1));
check(badNodes.length === 0, "every spot is on open ground, away from where monsters are born", badNodes.map((node) => node.id));

// Work
const node = GATHER_NODES.find((entry) => entry.id === "ore_1")!;
const miner = { ...someone(), x: node.x, y: node.y };
const begun = startGathering(miner, false, "pt", 0);
check(begun.ok && begun.player.dig?.node === "ore_1" && !startGathering(miner, true, "pt", 0).ok && !startGathering({ ...miner, ...was(5, 8) }, false, "pt", 0).ok, "one word starts it, beside a spot and out of a fight");
let worker = begun.player;
let turns = 0;
let done: string | null = null;
while (!done && turns < 200) { const work = gatherOnce(worker, false, "pt", () => 0.99, 0); worker = work.player; done = work.done; turns += 1; }
check(worker.progress.materials.ore === 45 && Boolean(done?.includes("acabou")) && worker.dig === undefined && !startGathering(worker, false, "pt", 1000).ok, "it goes on alone until the spot is spent, straight into the crafting bag", [worker.progress.materials, done]);
check(startGathering(worker, false, "pt", 121_000).ok, "the spot comes back after two minutes");
const fallen = applyDeathPenalty({ ...createInitialState("knight", true, "pt", "guardian"), player: worker }, () => 1);
check(Object.keys(fallen.state.player.progress.materials).length === 0 && fallen.report.materials.ore === 45 && formatDeathReport(fallen.report, "pt").includes("Minério de Ferro x45"), "dying loses the crafting bag, and the report says so");
check(!storeMaterials(worker, "pt").ok, "the Depot is only in the village");
const kept = storeMaterials({ ...worker, ...was(5, 8) }, "pt");
const risked = { ...kept.player, progress: { ...kept.player.progress, materials: { ore: 5 } } };
const later = applyDeathPenalty({ ...createInitialState("knight", true, "pt", "guardian"), player: risked }, () => 1).state.player;
check(kept.ok && kept.player.progress.stored.ore === 45 && ownedMaterial(risked, "ore") === 50 && ownedMaterial(later, "ore") === 45, "what is in the Depot survives");
const spent = spendMaterials(risked, { ore: 12 })!;
check(spent.progress.materials.ore === 0 && spent.progress.stored.ore === 38 && spendMaterials(risked, { ore: 51 }) === null, "the village spends the bag first, then the Depot");
const reloaded = sanitizeProgress(JSON.parse(JSON.stringify(risked.progress)));
check(reloaded.materials.ore === 5 && reloaded.stored.ore === 45, "both places are saved");
check(gatherOnce({ ...begun.player, x: 1 }, false, "pt").done !== null && gatherOnce(begun.player, true, "pt").done !== null, "moving or fighting stops the work");
const tooled = (player: PlayerState, trade: TradeId, tier: number): PlayerState => ({ ...player, progress: { ...player.progress, tools: { ...player.progress.tools, [trade]: tier } } });
const dark = GATHER_NODES.find((entry) => entry.needs === TIER_NEEDS[2])!;
const at15 = { ...someone(), x: dark.x, y: dark.y };
check(!startGathering(at15, false, "pt", 0).ok && !startGathering(master(at15, dark.trade), false, "pt", 0).ok && startGathering(tooled(master(at15, dark.trade), dark.trade, 2), false, "pt", 0).ok, "the far lands ask for a trained hand and the tool of their step");
check(startGathering(master(at15, dark.trade), false, "pt", 0).message.includes(toolName(dark.trade, 2, "pt")) && !startGathering(tooled(master(at15, dark.trade), dark.trade, 1), false, "pt", 0).ok, "and says which tool is missing");
{
  const bear = (player: PlayerState) => startFlay({ ...player, carcasses: [{ uid: "c", templateId: "dragon", x: player.x, y: player.y, until: 9e15 }] } as never, "c", false, "pt", 0);
  const hand = master(someone(), "skinning");
  check(!bear(hand).ok && bear(hand).message.includes("Faca de Esfola") && bear(tooled(hand, "skinning", hideStep(hand, "dragon"))).ok && bear(someone()).ok, "a trained hand needs the knife of the hide, and a new one takes the plain hide", bear(hand).message);
  check(!canToil(master(someone(), dark.trade), dark.material) && canToil(tooled(master(someone(), dark.trade), dark.trade, 2), dark.material), "the same goes for working alone");
}
check(unitMs(master(miner, "mining"), node) < unitMs(miner, node) * 0.6, "training makes it faster");
let hours = 0;
for (let level = 1; level < MAX_TRADE_SKILL; level += 1) hours += (tradeSkillXp(level) / UNIT_XP[TIER_NEEDS.filter((needs) => level >= needs).length - 1]) * (2600 / (1 + level / 50 / 2)) / 3_600_000;
check(hours > 6 && hours < 25, "a cape takes many hours of one craft", hours);

// Beasts
check(skin(someone(), "skeleton", "pt").got === null && skin(someone(), "wolf", "pt", () => 0).got?.[0] === "hide" && skin(master(someone(), "skinning"), "dragon", "pt").got?.[0] === "thickhide", "hides come from beasts, and thick ones from the great");

const skinner = { ...someone(), progress: { ...someone().progress, trades: { skinning: 700 } } };
check(skin(skinner, "dune_harpy", "pt", () => 0.99).got?.[0] === "furhide" && skin(skinner, "void_hound", "pt", () => 0.99).got?.[0] === "furhide" && skin(master(someone(), "skinning"), "void_hound", "pt").got?.[0] === "voidhide", "the hide follows both the beast and the hand");
check(GATHER_NODES.length === new Set(GATHER_NODES.map((entry) => `${entry.x},${entry.y}`)).size && LINE_IDS.filter((line) => line !== "leather").every((line) => LINES[line].raw.every(({ id }, tier) => GATHER_NODES.filter((entry) => entry.material === id && entry.needs === TIER_NEEDS[tier]).length >= 3)), "every step has at least three spots");

// Capes
check(MASTERIES === 6 && capeTier(someone()) === 0 && capeTier(master(someone(), "mining", "hunting")) === 2, "each mastered craft joins a cape");
const maxed = { ...master(someone(), ...TRADE_IDS), progress: { ...master(someone(), ...TRADE_IDS).progress, craftXp: 99_999 } };
check(capeTier(maxed) === MASTERIES && maxCap(maxed) === maxCap(someone()) + MASTERIES * 12 && recallPrice(maxed) === 0 && castRecall({ ...maxed, inventory: [], mana: maxed.maxMana }, false, 9e9, "pt").ok, "the Max Cape carries more and pays the way home");
check(trainTrade(someone(), "mining", 40, "pt").line?.includes("2") === true && tradeSkill(master(someone(), "mining"), "mining").next === 0, "levels are announced and stop at the top");

// Hunt Master
const hunter = { ...someone("hunter"), level: 8 };
const task = contractOffers(hunter)[0];
let tracked: PlayerState = { ...hunter, progress: { ...hunter.progress, contract: { templateId: task.templateId, required: task.required, progress: 0 } } };
for (let i = 0; i < task.required; i += 1) tracked = recordKill(tracked, task.templateId, "pt").player;
check(tradeSkill(tracked, "hunting").level > 1 && tracked.progress.contract === null, "tasks train Hunting");
check(recordKill(hunter, "wolf", "pt").player.progress.trades?.hunting === undefined, "and only tasks do");
const seasoned = { ...hunter, progress: { ...hunter.progress, trades: { hunting: Array.from({ length: ELITE_HUNTING }, (_, i) => tradeSkillXp(i + 1)).reduce((a, b) => a + b, 0) } } };
const elite = contractOffers(seasoned).find((offer) => offer.elite);
check(contractOffers(hunter).length === 3 && contractOffers(seasoned).length === 4 && elite !== undefined && new Set(contractOffers(seasoned).map((offer) => offer.templateId)).size === 4, "a trained hunter is offered an elite hunt");

// Gear
for (const branch of Object.keys(BRANCHES) as BranchId[]) {
  const top = { ...someone(branch), level: 30 };
  const kinds = recipesFor(top).filter((row) => (ITEMS[row.itemId].minLevel ?? 0) >= 21).map((row) => ITEMS[row.itemId]);
  check(["helmet", "armor", "legs", "boots", "weapon"].every((kind) => kinds.some((item) => item.kind === kind)), `${branch}: a whole set waits past the last boss`);
}
const wearable = (branch: BranchId, id: string) => equipBlock({ ...someone(branch), level: 30 }, ITEMS[id], "pt") === null;
check(!wearable("classic", "orc_armor") && !wearable("hunter", "orc_armor") && wearable("hunter", "stalker_coat") && wearable("elemental", "stalker_coat") && wearable("elemental", "silk_robe") && !wearable("curse", "stalker_coat"), "each class wears its own make, and only the Elementalist wears two");
const old = someone("hunter");
const dressed = retailor({ ...old, equipment: { ...old.equipment, armor: ITEMS.orc_armor }, progress: { ...old.progress, forge: { orc_armor: 4 } } });
check(dressed.equipment.armor?.id === "stalker_coat" && dressed.progress.forge.stalker_coat === 4, "old saves keep the worth of what they wore");
const falls = new Set(Object.values(MONSTERS).flatMap((tpl) => tpl.drops.map((drop) => drop.itemId)));
check(Object.keys(FOUND_ITEMS).filter((id) => !id.startsWith("bundle_")).every((id) => falls.has(id) || RECIPES.some((row) => row.itemId === id)), "every found piece falls from somebody or is made of trophies");
check(RECIPES.every((row) => Object.keys(row.materials).length > 0) && RECIPES.some((row) => row.materials.plank) && RECIPES.some((row) => row.materials.mooncloth) && LINE_IDS.every((line) => LINES[line].made.every(({ id }) => RECIPES.some((row) => row.materials[id]))), "the workshop uses what is gathered");
check(BUNDLED.every((id) => ITEMS[bundleId(id)]?.kind === "consumable"), "materials can be tied to trade with friends");

// Trophies
const families = Object.values(TROPHIES).flat() as string[];
check(Object.keys(MONSTERS).every((id) => trophyOf(id) !== null) && Object.keys(MONSTERS).filter((id) => !id.startsWith("echo_") && !lordById(id) && ![...REALM_BEASTS, ...TOMB_BEASTS].some((beast) => beast.id === id)).every((id) => families.filter((entry) => entry === id).length === 1) && families.every((id) => MONSTERS[id]), "every monster belongs to one family", Object.keys(MONSTERS).filter((id) => !families.includes(id)));
check(trophyFrom("orc", false, () => 0)[0]?.[0] === "horn" && trophyFrom("orc", false, () => 0.9).length === 0 && trophyFrom("dragon", true)[0][1] === 2, "one in four leaves it, a boss always does");
check((Object.keys(TROPHIES) as MaterialId[]).every((id) => RECIPES.some((row) => row.materials[id])), "the workshop has a use for each trophy");
// Who owns a cave leaves what its strongest leave: that is no news.
const folk = Object.values(MONSTERS).filter(({ id }) => !CAVE_LORDS.some((lord) => lord.id === id));
const own = folk.filter((tpl) => !tpl.drops.some((drop) => ITEMS[drop.itemId].kind !== "consumable" && folk.filter((other) => other.drops.some((entry) => entry.itemId === drop.itemId)).length === 1));
check(own.every((tpl) => tpl.id.startsWith("echo_") && tpl.drops.some((drop) => drop.itemId.startsWith("turned_"))), "every monster drops a piece that no other does, and echoes share the arms of the other side", own.map((tpl) => tpl.id));

// Paths
const mage = { ...hero("elemental", 12, 2, true), ...was(5, 8), progress: { ...hero("elemental", 12, 2, true).progress, path: undefined, materials: {} as Partial<Record<MaterialId, number>> } };
const fire = choosePath(mage, "fire", "pt");
check(fire.ok && !choosePath(fire.player, "ice", "pt").ok && !choosePath({ ...mage, ...was(30, 8) }, "fire", "pt").ok && !choosePath(someone("curse"), "fire", "pt").ok, "the first path is free, in the village, for the Elementalist");
const turned = choosePath({ ...fire.player, progress: { ...fire.player.progress, materials: { dust: PATH_DUST } } }, "ice", "pt");
check(turned.ok && turned.player.progress.materials.dust === 0, "changing takes dust");
const all = { ...fire.player, learnedSpells: BRANCHES.elemental.spells.map((spell) => spell.id) };
check(hasLearnedSpell(all, "meteor") && !hasLearnedSpell(all, "white_silence") && hasLearnedSpell(all, "ember_lance") && !hasLearnedSpell(all, "ice_spike") && hasLearnedSpell(all, "prism"), "the path decides the whole book");
const young = { ...mage, learnedSpells: ["exura", "fireball", "ice_spike", "magic_shield"] };
const iced = choosePath(young, "ice", "pt").player;
check(["ice_orb", "ice_spike", "ice_shield"].every((id) => hasLearnedSpell(iced, id)) && !hasLearnedSpell(iced, "ice_ray") && !hasLearnedSpell(iced, "fireball"), "what was learned takes the shape of the path, and nothing else comes for free", iced.learnedSpells);
const back = choosePath({ ...iced, progress: { ...iced.progress, materials: { dust: PATH_DUST } } }, "fire", "pt").player;
check(["fireball", "ember_lance", "flame_shield"].every((id) => hasLearnedSpell(back, id)), "and changes again with the next one", back.learnedSpells);
for (const path of PATH_IDS) {
  const walker = { ...mage, progress: { ...mage.progress, path } };
  const book = bookOf(walker);
  check(book.filter((spell) => spell.kind === "damage" && spell.id !== "unravel").every((spell) => spellElement(spell) === PATHS[path].element) && new Set(book.map((spell) => POWER_WORDS[spell.id])).size === book.length, `${path}: every attack is of its element, with words and a key of its own`, book.map((spell) => spell.id));
  check(book.every((spell) => trainerCatalogFor(walker).some((entry) => entry.spell === spell)) && inForm(walker, BRANCHES.elemental.spells[0]).id === FORMS.fireball[path] && findTrainerSpell(walker, "Flama")?.spell.id === FORMS.fireball[path], `${path}: the trainer teaches it, and the old words still work`);
}
check(PATH_IDS.every((path) => PATHS[path].spells.length === 4 && PATHS[path].spells.every((id) => BRANCHES.elemental.spells.some((spell) => spell.id === id))), "four spells on each path");
check(!trainerCatalogFor(all).some((entry) => entry.spell.id === "winter_crown"), "the trainer only offers what can be used");
const power = PATH_IDS.map((path) => strength(hero("elemental", 12, 2, true, true, path)));
check(Math.max(...power) / Math.min(...power) < 1.35, "no path leaves the others behind", power.map((value) => value.toFixed(2)));
check(dustFrom(3, false, () => 0).length === 0 && dustFrom(9, false, () => 0).length === 1 && dustFrom(20, true)[0][1] === 3, "dust falls from the strong");

// Voice and saves
for (const [text, type] of [["minerar", "gather"], ["cortar lenha", "gather"], ["colher linho", "gather"], ["caminho do gelo", "set_arts"], ["estilo fogo", "set_arts"], ["agora", "strike"], ["cavar", "dig_chest"], ["voltar da coleta", "toil_end"], ["guardar materiais", "depot_store"], ["depositar os materiais", "depot_store"], ["guardar tudo", "depot_deposit_all"], ["bolsa de criação", "craft_open"], ["capas", "journey_open"], ["tarefas", "journey_open"]]) check(parseCommand(text, { lang: "pt", vocation: "mage", branch: "elemental", inventory: [], inCombat: false, inVillage: true } as Parameters<typeof parseCommand>[1])?.type === type, `"${text}" is understood`);
const saved = sanitizeProgress({ trades: { mining: 500, magic: 9 } as never, materials: { ore: 2 }, haul: { ore: 7 }, path: "ice" } as never);
check(saved.trades?.mining === 500 && saved.stored.ore === 9 && !saved.materials.ore && !("haul" in saved) && saved.path === "ice" && !("magic" in saved.trades), "crafts and path are saved, and an old save starts with everything in the Depot");
if (failed) process.exit(1);
