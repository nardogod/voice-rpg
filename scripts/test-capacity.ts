import { ITEMS } from "../src/game/content/data.ts";
import { withdrawFromDepot } from "../src/game/player/depot.ts";
import { applyDeathPenalty, applyXpLoss, formatDeathReport, totalXp } from "../src/game/player/death.ts";
import {
  canCarry,
  carriedWeight,
  freeCap,
  maxCap,
  tryAddGold,
  tryAddItem,
} from "../src/game/player/capacity.ts";
import { createInitialState } from "./kitted.ts";
import { addInventoryItem } from "../src/game/helpers.ts";
import type { GameState } from "../src/game/types.ts";

let failed = 0;

function assert(ok: boolean, describe: string, detail?: unknown) {
  if (ok) {
    console.log(`PASS  ${describe}`);
    return;
  }
  failed += 1;
  console.error(`FAIL  ${describe}`);
  if (detail !== undefined) console.error("      got:", JSON.stringify(detail));
}

for (const item of Object.values(ITEMS)) {
  assert(typeof item.weight === "number" && item.weight > 0, `${item.id} has a positive weight`, item.weight);
}
assert(ITEMS.gold_coin.weight === 0.1, "gold coins weigh 0.1 oz");
assert(ITEMS.platinum_coin.weight === 0.1, "platinum coins weigh 0.1 oz");
assert(ITEMS.crystal_coin.weight === 0.1, "crystal coins weigh 0.1 oz");

const knight = createInitialState("knight", true, "pt");
const archer = createInitialState("archer", true, "pt");
const mage = createInitialState("mage", true, "pt");
const healer = createInitialState("healer", true, "pt");

assert(maxCap(knight.player) === 425, "level 1 knight max Cap is 425", maxCap(knight.player));
assert(maxCap(archer.player) === 420, "level 1 archer max Cap is 420", maxCap(archer.player));
assert(maxCap(mage.player) === 410, "level 1 mage max Cap is 410", maxCap(mage.player));
assert(maxCap(healer.player) === 410, "level 1 healer max Cap is 410", maxCap(healer.player));
assert(maxCap(knight.player) > maxCap(archer.player), "knight has more Cap than archer");
assert(maxCap(archer.player) > maxCap(mage.player), "archer has more Cap than mage");
assert(
  freeCap(knight.player) === Math.round((maxCap(knight.player) - carriedWeight(knight.player)) * 10) / 10,
  "free Cap is max Cap minus carried weight",
);
assert(carriedWeight(knight.player) > 0, "starter knight already carries weight");
assert(canCarry(knight.player, ITEMS.health_potion, 1), "starter knight can still carry a potion");

const heavyKnight: GameState = {
  ...knight,
  player: {
    ...knight.player,
    inventory: addInventoryItem(knight.player.inventory, ITEMS.chain_armor, 4),
  },
};
assert(freeCap(heavyKnight.player) < ITEMS.mace.weight, "loaded knight cannot fit a Mace", freeCap(heavyKnight.player));
const blocked = withdrawFromDepot(
  { ...heavyKnight, depot: [{ item: ITEMS.mace, qty: 1 }] },
  "mace",
  1,
  "pt",
);
assert(!blocked.ok, "overweight Depot withdraw is blocked", blocked.message);
assert(/Sem Cap|Cap/.test(blocked.message), "overweight withdraw message mentions Cap", blocked.message);
assert(
  blocked.state.depot.some((entry) => entry.item.id === "mace"),
  "blocked withdraw leaves the Mace in the Depot",
);

const almostFull = {
  ...mage.player,
  inventory: addInventoryItem(mage.player.inventory, ITEMS.chain_armor, 3),
};
assert(!canCarry(almostFull, ITEMS.dwarven_axe, 1), "full mage cannot carry a Dwarven Axe", freeCap(almostFull));
const left = tryAddItem(almostFull, ITEMS.dwarven_axe, 1, "pt");
assert(left.taken === 0 && left.left === 1, "loot is left behind when Cap is full");
assert(Boolean(left.note?.includes("Sem Cap! Deixou para trás")), "left-behind loot is logged clearly", left.note);
assert(
  !left.player.inventory.some((entry) => entry.item.id === "dwarven_axe"),
  "left-behind loot does not enter the backpack",
);

const goldLeft = tryAddGold(almostFull, 5000, "pt");
assert(goldLeft.taken < 5000, "coin loot that exceeds Cap is only partly taken", goldLeft);
assert(Boolean(goldLeft.note?.includes("Sem Cap")), "left-behind gold is logged", goldLeft.note);

const xpPlayer = { ...knight.player, xp: 40 };
assert(totalXp(xpPlayer) === 40, "level 1 total XP is current XP");
const xpLoss = applyXpLoss(xpPlayer);
assert(xpLoss.xpLost === 4, "death removes 10% of total XP", xpLoss.xpLost);
assert(xpLoss.player.xp === 36 && xpLoss.player.level === 1, "XP loss stays on level 1");

const leveled = { ...knight.player, level: 2, xp: 0, nextXp: 100, maxHp: 41, maxMana: 16 };
const levelDrop = applyXpLoss(leveled);
assert(levelDrop.xpLost === 5, "level 2 death loses 10% of 50 total XP", levelDrop.xpLost);
assert(levelDrop.player.level === 1 && levelDrop.player.xp === 45, "XP loss can drop a level cleanly", levelDrop.player);

const doomed: GameState = {
  ...knight,
  depot: [{ item: ITEMS.chain_armor, qty: 1 }],
  player: {
    ...knight.player,
    xp: 40,
    inventory: addInventoryItem(knight.player.inventory, ITEMS.health_potion, 2),
  },
};
const alwaysDrop = applyDeathPenalty(doomed, () => 0);
assert(alwaysDrop.report.xpLost > 0, "death report records XP lost");
assert(alwaysDrop.report.drops.length > 0, "backpack contents can drop on death", alwaysDrop.report.drops);
assert(
  alwaysDrop.state.depot.some((entry) => entry.item.id === "chain_armor" && entry.qty === 1),
  "Depot items stay safe on death",
  alwaysDrop.state.depot,
);
assert(alwaysDrop.report.depotSafe, "death report confirms Depot safety");
assert(alwaysDrop.state.player.dead && alwaysDrop.state.player.hp === 0, "death penalty leaves the player dead");
assert(alwaysDrop.state.gravestones.length === 1, "dropped death loot is stored on a gravestone");
assert(
  alwaysDrop.report.drops.every((drop) =>
    alwaysDrop.state.gravestones[0].items.some((entry) => entry.item.id === drop.itemId && entry.qty >= drop.qty),
  ),
  "gravestone keeps every dropped stack instead of deleting it",
);
assert(
  formatDeathReport(alwaysDrop.report, "pt").includes("Depot permanece 100% seguro"),
  "death report text confirms Depot safety",
);

const neverDrop = applyDeathPenalty(doomed, () => 0.99);
assert(neverDrop.report.drops.length === 0, "high death rolls keep backpack and equipment");
assert(
  neverDrop.state.player.inventory.some((entry) => entry.item.id === "health_potion"),
  "kept backpack items remain after a safe death roll",
);

if (failed > 0) {
  console.error(`\n${failed} capacity/death test(s) failed`);
  process.exit(1);
}

console.log("\nAll capacity/death tests passed");
