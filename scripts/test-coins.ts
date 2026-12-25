import { addGoldValue, coinStacksFromGold, convertCoinStacks, goldFromStacks, spendGoldValue } from "../src/game/player/coins.ts";
import { ITEMS } from "../src/game/content/data.ts";
import { depositToDepot, withdrawFromDepot } from "../src/game/player/depot.ts";
import { createInitialState } from "./kitted.ts";
import { addInventoryItem } from "../src/game/helpers.ts";
import { applyPersistedProgress, saveGameProgress, SAVE_KEY } from "../src/game/player/storage.ts";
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

function withMemoryStorage() {
  const store = new Map<string, string>();
  const memory = {
    getItem(key: string) {
      return store.has(key) ? store.get(key)! : null;
    },
    setItem(key: string, value: string) {
      store.set(key, String(value));
    },
    removeItem(key: string) {
      store.delete(key);
    },
    clear() {
      store.clear();
    },
    key(index: number) {
      return [...store.keys()][index] ?? null;
    },
    get length() {
      return store.size;
    },
  };
  Object.defineProperty(globalThis, "localStorage", {
    value: memory,
    configurable: true,
  });
}

const start = createInitialState("knight", true, "pt");
assert(
  start.player.inventory.some((entry) => entry.item.id === "gold_coin" && entry.qty === 20),
  "starter backpack holds 20 gold coins",
  start.player.inventory,
);
assert(goldFromStacks(start.player.inventory) === 20, "starter gold total comes from backpack coins");

const exactHundred = convertCoinStacks([{ item: ITEMS.gold_coin, qty: 100 }]);
assert(
  exactHundred.length === 1 && exactHundred[0]?.item.id === "platinum_coin" && exactHundred[0]?.qty === 1,
  "100 Gold Coins convert into 1 Platinum Coin",
  exactHundred,
);
const exactCrystal = convertCoinStacks([{ item: ITEMS.platinum_coin, qty: 100 }]);
assert(
  exactCrystal.length === 1 && exactCrystal[0]?.item.id === "crystal_coin" && exactCrystal[0]?.qty === 1,
  "100 Platinum Coins convert into 1 Crystal Coin",
  exactCrystal,
);

const looted = addGoldValue(
  { ...start.player, inventory: [{ item: ITEMS.gold_coin, qty: 95 }, { item: ITEMS.club, qty: 1 }] },
  5,
);
assert(
  looted.inventory.some((entry) => entry.item.id === "platinum_coin" && entry.qty === 1) &&
    goldFromStacks(looted.inventory) === 100,
  "looting gold converts 100 Gold Coins into 1 Platinum Coin",
  looted.inventory,
);

const hundred = addGoldValue(start.player, 80);
assert(
  hundred.inventory.some((entry) => entry.item.id === "platinum_coin" && entry.qty === 1) &&
    !hundred.inventory.some((entry) => entry.item.id === "gold_coin"),
  "100 gold coins convert into 1 platinum coin",
  hundred.inventory,
);
assert(hundred.gold === 100, "converted platinum keeps a 100 gold total", hundred.gold);

const crystal = addGoldValue(hundred, 9900);
assert(
  crystal.inventory.some((entry) => entry.item.id === "crystal_coin" && entry.qty === 1) &&
    goldFromStacks(crystal.inventory) === 10000,
  "100 platinum coins convert into 1 crystal coin",
  crystal.inventory,
);

const spent = spendGoldValue(crystal, 15);
assert(spent !== null && spent.gold === 9985, "spending gold makes change from crystal coins", spent?.inventory);
assert(
  spent?.inventory.some((entry) => entry.item.id === "platinum_coin" && entry.qty === 99) === true &&
    spent?.inventory.some((entry) => entry.item.id === "gold_coin" && entry.qty === 85) === true,
  "change leaves platinum and gold stacks",
  spent?.inventory,
);

const messy = convertCoinStacks([
  { item: ITEMS.gold_coin, qty: 250 },
  { item: ITEMS.health_potion, qty: 1 },
]);
assert(
  goldFromStacks(messy) === 250 &&
    messy.some((entry) => entry.item.id === "platinum_coin" && entry.qty === 2) &&
    messy.some((entry) => entry.item.id === "gold_coin" && entry.qty === 50),
  "loose gold stacks convert upward",
  messy,
);

assert(
  coinStacksFromGold(10000).some((entry) => entry.item.id === "crystal_coin" && entry.qty === 1),
  "10000 gold becomes one crystal coin",
);

const city = createInitialState("knight", true, "pt");
const deposited = depositToDepot(city, "gold coin", 20, "pt");
assert(deposited.ok, "gold coins can be deposited in the city", deposited.message);
assert(goldFromStacks(deposited.state.player.inventory) === 0, "depositing coins removes them from backpack gold");
assert(
  deposited.state.depot.some((entry) => entry.item.id === "gold_coin" && entry.qty === 20),
  "depot stores the gold coin stack",
  deposited.state.depot,
);
const withdrawn = withdrawFromDepot(deposited.state, "gold coin", 20, "pt");
assert(withdrawn.ok, "gold coins can be withdrawn from the depot", withdrawn.message);
assert(goldFromStacks(withdrawn.state.player.inventory) === 20, "withdrawn coins restore backpack gold");

withMemoryStorage();
const rich = addGoldValue(createInitialState("knight", true, "en").player, 180);
const richState: GameState = { ...createInitialState("knight", true, "en"), player: rich };
saveGameProgress(richState);
const reloaded = applyPersistedProgress(createInitialState("knight", true, "en"));
assert(goldFromStacks(reloaded.player.inventory) === 200, "coin stacks survive reload", reloaded.player.inventory);
assert(
  reloaded.player.inventory.some((entry) => entry.item.id === "platinum_coin" && entry.qty === 2),
  "reloaded backpack keeps converted platinum",
  reloaded.player.inventory,
);

localStorage.setItem(
  SAVE_KEY,
  JSON.stringify({ season: 2,
    depot: [],
    characters: {
      knight: {
        gold: 135,
        inventory: [{ id: "health_potion", qty: 1 }],
        equipment: {
          head: "leather_helmet",
          armor: "leather_armor",
          legs: "leather_legs",
          boots: "leather_boots",
          weapon: "club",
          shield: "wooden_shield",
          ring: null,
        },
      },
    },
  }),
);
const migrated = applyPersistedProgress(createInitialState("knight", true, "en"));
assert(goldFromStacks(migrated.player.inventory) === 135, "numeric gold saves migrate into backpack coins", migrated.player);
assert(
  migrated.player.inventory.some((entry) => entry.item.id === "platinum_coin" && entry.qty === 1) &&
    migrated.player.inventory.some((entry) => entry.item.id === "gold_coin" && entry.qty === 35),
  "migrated gold is converted into platinum and gold stacks",
  migrated.player.inventory,
);

const leftover = addInventoryItem([], ITEMS.gold_coin, 1);
assert(leftover[0]?.qty === 1, "coin helper inventory add still works");

if (failed > 0) {
  console.error(`\n${failed} coin test(s) failed`);
  process.exit(1);
}

console.log("\nAll coin tests passed");
