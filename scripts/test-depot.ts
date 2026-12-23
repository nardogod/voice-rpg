import { goldFromStacks } from "../src/game/coins.ts";
import { ITEMS } from "../src/game/data.ts";
import {
  depositAllToDepot,
  depositCoinsToDepot,
  depositToDepot,
  withdrawCoinsFromDepot,
  withdrawFromDepot,
} from "../src/game/depot.ts";
import {
  addInventoryItem,
  applyEquip,
  applyUnequip,
  createInitialState,
  equipmentDefense,
  findOwnedItemByQuery,
} from "../src/game/helpers.ts";
import {
  applyPersistedProgress,
  HUD_PREF_KEY,
  loadHudMinimized,
  saveGameProgress,
  saveHudMinimized,
  SAVE_KEY,
} from "../src/game/storage.ts";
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

function villageState(): GameState {
  const state = createInitialState("knight", true, "pt");
  state.player.inventory = addInventoryItem(state.player.inventory, ITEMS.health_potion, 2);
  return state;
}

const start = createInitialState("knight", true, "pt");
assert(start.player.x === 5 && start.player.y === 8, "starts in Safe Village");
assert(start.player.equipment.head?.id === "leather_helmet", "knight starts with leather helmet");
assert(start.player.equipment.armor?.id === "leather_armor", "knight starts with leather armor");
assert(start.player.equipment.weapon?.id === "club", "knight starts with Club");
assert(equipmentDefense(start.player) === 16, "starter guardian DEF includes vocation, branch, leather, and shield", equipmentDefense(start.player));
assert(start.depot.some((entry) => entry.item.id === "wand_of_decay"), "starter depot seeds Wand of Decay");
assert(start.player.inventory.some((entry) => entry.item.id === "hand_axe"), "knight backpack seeds Hand Axe");
assert(
  findOwnedItemByQuery(start.player.inventory, "machado")?.item.id === "hand_axe",
  "machado matches the starter Hand Axe",
);

const outside = villageState();
outside.player.x = 12;
outside.player.y = 4;
const outsideDeposit = depositToDepot(outside, "health potion", 1, "pt");
assert(!outsideDeposit.ok, "depot deposit is blocked outside the city", outsideDeposit.message);
assert(!depositCoinsToDepot(outside, "pt").ok, "depositing coins is blocked outside the city");
assert(!depositAllToDepot(outside, "pt").ok, "depositing everything is blocked outside the city");
assert(!withdrawCoinsFromDepot(outside, "pt").ok, "withdrawing coins is blocked outside the city");
assert(!withdrawFromDepot(outside, "axe", 1, "pt").ok, "withdrawing an item is blocked outside the city");

const city = villageState();
const deposited = depositToDepot(city, "poção de vida", 2, "pt");
assert(deposited.ok, "can deposit owned potions in the city", deposited.message);
assert(
  deposited.state.depot.some((entry) => entry.item.id === "health_potion" && entry.qty === 2),
  "depot stores deposited potion quantity",
  deposited.state.depot,
);

const missing = depositToDepot(deposited.state, "dwarven axe", 1, "pt");
assert(!missing.ok, "cannot deposit an unowned item", missing.message);

const worn = depositToDepot(city, "club", 1, "pt");
assert(!worn.ok, "cannot deposit equipped unique gear", worn.message);

const unequipped = {
  ...city,
  player: applyUnequip(
    { ...city.player, equipment: { ...city.player.equipment, shield: null } },
    "shield",
  ),
};
const shieldState: GameState = {
  ...city,
  player: { ...city.player, equipment: { ...city.player.equipment, shield: null } },
};
const shieldDeposit = depositToDepot(shieldState, "wooden shield", 1, "pt");
assert(shieldDeposit.ok, "can deposit unique gear after unequipping", shieldDeposit.message);
assert(unequipped.player.equipment.shield === null, "unequip clears the shield slot");

const withdrawn = withdrawFromDepot(deposited.state, "health potion", 1, "pt");
assert(withdrawn.ok, "can withdraw a stored potion in the city", withdrawn.message);
assert(
  withdrawn.state.depot.some((entry) => entry.item.id === "health_potion" && entry.qty === 1),
  "withdraw reduces depot quantity",
  withdrawn.state.depot,
);

const emptyWithdraw = withdrawFromDepot(city, "iron sword", 1, "pt");
assert(!emptyWithdraw.ok, "cannot withdraw an item the depot does not own", emptyWithdraw.message);

withMemoryStorage();
const persisted = depositToDepot(villageState(), "health potion", 1, "en").state;
saveGameProgress(persisted);
const reloaded = applyPersistedProgress(createInitialState("knight", true, "en"));
assert(
  reloaded.depot.some((entry) => entry.item.id === "health_potion" && entry.qty === 1),
  "depot survives reload from localStorage",
  reloaded.depot,
);
assert(
  reloaded.player.equipment.head?.id === "leather_helmet",
  "equipped helmet survives reload",
  reloaded.player.equipment,
);
assert(localStorage.getItem(SAVE_KEY) !== null, "save payload is written to localStorage");
assert(loadHudMinimized() === false, "HUD starts expanded when no preference is saved");
saveHudMinimized(true);
assert(loadHudMinimized() === true, "minimized HUD preference survives reload");
assert(localStorage.getItem(HUD_PREF_KEY) === "1", "minimized HUD preference is written to localStorage");
saveHudMinimized(false);
assert(loadHudMinimized() === false, "expanded HUD preference survives reload");

const coinCity = createInitialState("knight", true, "pt");
const coinDeposit = depositCoinsToDepot(coinCity, "pt");
assert(coinDeposit.ok, "voice deposit coins moves every backpack coin", coinDeposit.message);
assert(goldFromStacks(coinDeposit.state.player.inventory) === 0, "backpack gold is empty after depositing coins");
assert(
  coinDeposit.state.depot.some((entry) => entry.item.id === "gold_coin" && entry.qty === 20),
  "depot stores the deposited gold stack",
  coinDeposit.state.depot,
);
const coinWithdraw = withdrawCoinsFromDepot(coinDeposit.state, "pt");
assert(coinWithdraw.ok, "voice withdraw coins returns the stacks", coinWithdraw.message);
assert(goldFromStacks(coinWithdraw.state.player.inventory) === 20, "withdrawn coins restore backpack gold");

const richDepot = {
  ...createInitialState("knight", true, "pt"),
  depot: [{ item: ITEMS.gold_coin, qty: 100 }],
  player: {
    ...createInitialState("knight", true, "pt").player,
    inventory: createInitialState("knight", true, "pt").player.inventory.filter((entry) => entry.item.id !== "gold_coin"),
    gold: 0,
  },
};
const convertedWithdraw = withdrawCoinsFromDepot(richDepot, "pt");
assert(
  convertedWithdraw.state.player.inventory.some((entry) => entry.item.id === "platinum_coin" && entry.qty === 1),
  "withdrawing 100 gold coins converts them into 1 platinum coin",
  convertedWithdraw.state.player.inventory,
);

const dump = depositAllToDepot(createInitialState("knight", true, "pt"), "pt");
assert(dump.ok, "deposit all moves free backpack items", dump.message);
assert(
  dump.state.player.inventory.every((entry) => {
    const worn =
      dump.state.player.equipment.weapon?.id === entry.item.id ||
      dump.state.player.equipment.head?.id === entry.item.id ||
      dump.state.player.equipment.armor?.id === entry.item.id ||
      dump.state.player.equipment.legs?.id === entry.item.id ||
      dump.state.player.equipment.boots?.id === entry.item.id ||
      dump.state.player.equipment.shield?.id === entry.item.id;
    return worn;
  }),
  "deposit all keeps equipped copies in the backpack",
  dump.state.player.inventory,
);
assert(dump.state.depot.some((entry) => entry.item.id === "health_potion"), "deposit all stores the potion");
assert(dump.state.depot.some((entry) => entry.item.id === "hand_axe"), "deposit all stores the spare axe");
assert(goldFromStacks(dump.state.player.inventory) === 0, "deposit all stores the coin stacks");

const equippedAxe = applyEquip(createInitialState("knight", true, "pt", "berserker").player, ITEMS.hand_axe);
assert(equippedAxe.equipment.weapon?.id === "hand_axe", "equipar machado updates the weapon layer");
const bareHands = applyUnequip(equippedAxe, "weapon");
assert(bareHands.equipment.weapon === null, "desequipar arma clears the weapon layer");

if (failed > 0) {
  console.error(`\n${failed} depot/equipment test(s) failed`);
  process.exit(1);
}

console.log("\nAll depot/equipment tests passed");
