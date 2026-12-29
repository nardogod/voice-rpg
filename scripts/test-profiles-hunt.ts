import { createInitialState } from "./kitted.ts";
import { claimHunt, startHunt } from "../src/game/adventure/dungeons.ts";
import { createCharacterProfile, eraseProfile, listProfiles, mustSpell, sameName, switchCharacterProfile } from "../src/game/player/profiles.ts";
import {
  applyPersistedProgress,
  loadAccount,
  loadSaveData,
  SAVE_KEY,
  saveGameProgress,
} from "../src/game/player/storage.ts";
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
  JSON.stringify({ season: 2,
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
assert(migrated.player.equipment.shield?.id === "wooden_shield" && migrated.player.equipment.weapon === null && migrated.player.inventory.some((entry) => entry.item.id === "club"), "migrated profile keeps worn gear, and the club goes to the bag");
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

const HOUR = 3_600_000;
const away = startHunt(switched.state, "den", "defensive", "pt", 1_700_000_000_000);
assert(away.ok, "an AFK dungeon starts in the Safe Village", away.message);
saveGameProgress(away.state);
const reloaded = applyPersistedProgress(createInitialState("knight", true, "pt"));
assert(JSON.stringify(reloaded.hunt) === JSON.stringify(away.state.hunt), "the journey survives closing the game", reloaded.hunt);
const back = claimHunt(reloaded, "pt", 1_700_000_000_000 + 8 * HOUR);
saveGameProgress(back.state);
const home = applyPersistedProgress(createInitialState("knight", true, "pt"));
assert(home.hunt === null && home.huntReport?.runs === back.report?.runs && home.player.progress.dungeons.den === back.report?.wins, "the loot of the journey is saved");
const account = JSON.parse(localStorage.getItem(SAVE_KEY)!);
const active = account.profiles.find((profile: { id: string }) => profile.id === account.activeProfileId);
active.hunt = { id: "hunt-1", zone: "caves", durationId: "1h", startedAt: 1, endsAt: 2, seed: 3 };
active.huntReport = { zone: "caves", durationId: "1h", monstersDefeated: 3 };
delete active.progress.dungeons;
delete active.progress.shards;
localStorage.setItem(SAVE_KEY, JSON.stringify(account));
const old = applyPersistedProgress(createInitialState("knight", true, "pt"));
assert(old.hunt === null && old.huntReport === null && old.player.level === home.player.level && Object.keys(old.player.progress.dungeons).length === 0, "a save from before the dungeons still opens");

// Erasing
const before = listProfiles();
assert(before.length >= 2, "there is more than one to choose from", before);
const [other] = before.filter((entry) => !entry.active);
const mine = before.find((entry) => entry.active)!;
assert(eraseProfile(other.id) && !listProfiles().some((entry) => entry.id === other.id) && listProfiles().find((entry) => entry.active)?.id === mine.id, "a character is erased and the one in play stays");
saveGameProgress(old);
assert(!listProfiles().some((entry) => entry.id === other.id), "and the next save does not bring it back");
assert(!eraseProfile("nobody"), "nobody to erase");
for (const { id } of listProfiles()) eraseProfile(id);
assert(listProfiles().length === 0 && loadAccount().activeProfileId === "", "the last one may go as well");
assert(mustSpell({ level: 10 }) && !mustSpell({ level: 9 }) && sameName(" nardo ", "Nardo") && !sameName("", "Nardo"), "whoever came far asks for the name");

if (failed > 0) {
  console.error(`\n${failed} profile/hunt test(s) failed`);
  process.exit(1);
}

console.log("\nAll profile/hunt tests passed");
