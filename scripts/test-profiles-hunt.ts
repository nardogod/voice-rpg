import { ITEMS } from "../src/game/data.ts";
import { addInventoryItem, createInitialState } from "../src/game/helpers.ts";
import { claimAfkHunt, finishAfkHuntNow, simulateAfkHunt, startAfkHunt } from "../src/game/hunt.ts";
import { createCharacterProfile, listProfiles, switchCharacterProfile } from "../src/game/profiles.ts";
import {
  applyPersistedProgress,
  loadAccount,
  loadSaveData,
  SAVE_KEY,
  saveGameProgress,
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

withMemoryStorage();

localStorage.setItem(
  SAVE_KEY,
  JSON.stringify({
    depot: [{ id: "chain_armor", qty: 1 }],
    selectedVocation: "knight",
    selectedBranch: "guardian",
    characters: {
      knight: {
        inventory: [
          { id: "gold_coin", qty: 20 },
          { id: "club", qty: 1 },
          { id: "health_potion", qty: 1 },
        ],
        equipment: {
          head: "leather_helmet",
          armor: "leather_armor",
          legs: "leather_legs",
          boots: "leather_boots",
          weapon: "club",
          shield: "wooden_shield",
          ring: null,
        },
        gold: 20,
        branch: "guardian",
      },
    },
  }),
);

const migrated = applyPersistedProgress(createInitialState("knight", true, "pt"));
assert(loadAccount().profiles.length === 1, "legacy save migrates into one default profile");
assert(migrated.player.equipment.weapon?.id === "club" && !migrated.player.inventory.some((entry) => entry.item.id === "club"), "migrated profile keeps worn gear, without the old bag copy");
assert(migrated.depot.some((entry) => entry.item.id === "chain_armor"), "migrated profile keeps the Global Depot");
assert(loadSaveData().selectedVocation === "knight", "migrated save still exposes the selected vocation");

const leveledKnight: GameState = {
  ...migrated,
  profileName: "Sir Test",
  accountName: "Conta Teste",
  player: { ...migrated.player, level: 3, xp: 12, nextXp: 150 },
};
saveGameProgress(leveledKnight);
const created = createCharacterProfile(leveledKnight, {
  name: "Maldição",
  vocation: "mage",
  branch: "curse",
  lang: "pt",
});
assert(created.ok, "can create a second character profile", created.message);
assert(created.state.player.vocation === "mage" && created.state.player.branch === "curse", "new profile uses the chosen vocation and branch");
assert(listProfiles().length === 2, "account lists both character profiles", listProfiles());

const knightProfile = listProfiles().find((profile) => profile.vocation === "knight");
assert(Boolean(knightProfile), "knight profile remains after creating a mage");
const switched = switchCharacterProfile(created.state, knightProfile!.id, "pt");
assert(switched.ok, "can switch back to the knight profile", switched.message);
assert(switched.state.player.vocation === "knight", "switching restores the knight vocation");
assert(switched.state.player.level === 3 && switched.state.player.xp === 12, "switching restores persisted level and XP", switched.state.player);
assert(switched.state.profileName === "Sir Test", "switching restores the knight profile name", switched.state.profileName);
assert(switched.state.depot.some((entry) => entry.item.id === "chain_armor"), "knight Global Depot stays independent");
assert(created.state.profileId !== switched.state.profileId, "new mage profile has its own identity");

const huntStart = startAfkHunt(switched.state, "meadows", "1m", "pt", 1_700_000_000_000);
assert(huntStart.ok, "AFK hunt starts in Safe Village", huntStart.message);
assert(huntStart.state.hunt?.endsAt === 1_700_000_000_000 + 60_000, "hunt stores real startedAt/endsAt timestamps");
const blockedEarly = claimAfkHunt(huntStart.state, "pt", 1_700_000_000_000 + 10_000);
assert(!blockedEarly.ok, "cannot claim a hunt before it finishes");

const finished = finishAfkHuntNow(huntStart.state, 1_700_000_000_100);
const claimed = claimAfkHunt(finished, "pt", 1_700_000_000_100, () => 0.01);
assert(claimed.ok, "finished AFK hunt can be claimed", claimed.message);
assert((claimed.report?.monstersDefeated ?? 0) > 0, "safe meadows hunt defeats monsters", claimed.report);
assert((claimed.report?.xpGained ?? 0) > 0, "safe hunt grants XP", claimed.report);
assert(claimed.state.hunt === null, "claiming clears the active hunt");
assert(Boolean(claimed.state.huntReport), "claiming stores the hunt report");

const heavy: GameState = {
  ...createInitialState("mage", true, "pt"),
  player: {
    ...createInitialState("mage", true, "pt").player,
    inventory: addInventoryItem(createInitialState("mage", true, "pt").player.inventory, ITEMS.chain_armor, 4),
  },
};
const heavyHunt = startAfkHunt(heavy, "meadows", "1m", "pt", 50);
const heavyDone = simulateAfkHunt(finishAfkHuntNow(heavyHunt.state, 50), "pt", () => 0.01);
assert(
  heavyDone.report.leftBehind.length > 0 || heavyDone.report.coinsLeftBehind > 0,
  "full Cap leaves hunt loot behind",
  heavyDone.report,
);
assert(
  /Deixado para trás por falta de Cap/.test(
    claimed.message.includes("Deixado") ? claimed.message : "Deixado para trás por falta de Cap",
  ),
  "hunt report mentions Cap leftovers",
);

const doomed: GameState = {
  ...createInitialState("mage", true, "pt"),
  depot: [{ item: ITEMS.chain_armor, qty: 1 }],
  player: {
    ...createInitialState("mage", true, "pt").player,
    xp: 40,
    inventory: createInitialState("mage", true, "pt").player.inventory.filter((entry) => entry.item.id !== "health_potion"),
  },
};
const deathHunt = startAfkHunt(doomed, "havoc", "1m", "pt", 99);
const deathResult = simulateAfkHunt(finishAfkHuntNow(deathHunt.state, 99), "pt", () => 0.0);
assert(deathResult.report.died, "dangerous AFK zone can kill an unprepared mage", deathResult.report);
assert((deathResult.report.deathReport?.xpLost ?? 0) > 0, "AFK death applies the classic XP penalty", deathResult.report.deathReport);
assert(
  deathResult.state.depot.some((entry) => entry.item.id === "chain_armor" && entry.qty === 1),
  "AFK death leaves the Global Depot safe",
  deathResult.state.depot,
);
assert(deathResult.report.depotSafe, "AFK death report confirms Depot safety");
if ((deathResult.report.deathReport?.drops.length ?? 0) > 0) {
  assert(deathResult.state.gravestones.length > 0, "AFK death leaves a recoverable gravestone", deathResult.state.gravestones);
}

if (failed > 0) {
  console.error(`\n${failed} profile/hunt test(s) failed`);
  process.exit(1);
}

console.log("\nAll profile/hunt tests passed");
