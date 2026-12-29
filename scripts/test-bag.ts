import { ITEMS } from "../src/game/content/data.ts";
import { carriedWeight } from "../src/game/player/capacity.ts";
import { applyDeathPenalty } from "../src/game/player/death.ts";
import { depositAllToDepot, depositToDepot } from "../src/game/player/depot.ts";
import { createInitialState } from "./kitted.ts";
import { addInventoryItem, applyEquip, applyUnequip, inventoryQty, ownedEntries, wornItems } from "../src/game/helpers.ts";
import { applyJourneyAction } from "../src/game/player/progress.ts";
import { SAVE_KEY, applyPersistedProgress, loadAccount, saveGameProgress } from "../src/game/player/storage.ts";
import { BRANCH_IDS, switchClass } from "../src/game/combat/vocations.ts";
import { BRANCHES } from "../src/game/content/data.ts";
import type { GameState, PlayerState } from "../src/game/types.ts";

let failed = 0;
function assert(ok: boolean, describe: string, detail?: unknown) {
  if (ok) return console.log(`PASS  ${describe}`);
  failed += 1;
  console.error(`FAIL  ${describe}`, detail === undefined ? "" : JSON.stringify(detail));
}

const memory = new Map<string, string>();
Object.defineProperty(globalThis, "localStorage", {
  value: { getItem: (key: string) => memory.get(key) ?? null, setItem: (key: string, value: string) => memory.set(key, value) },
  configurable: true,
});

/** Everything the player owns, so any move that creates or loses an item shows up. */
const owned = (player: PlayerState) =>
  ownedEntries(player)
    .map((entry) => `${entry.item.id}:${entry.qty}`)
    .sort()
    .join(" ");
const start = (branch: (typeof BRANCH_IDS)[number]) => createInitialState(BRANCHES[branch].vocation, true, "pt", branch);

for (const branch of BRANCH_IDS) {
  const { player } = start(branch);
  assert(wornItems(player).every((item) => inventoryQty(player.inventory, item.id) === 0), `${branch} starts with worn gear out of the bag`);
}

const born = start("berserker").player;
const knight = { ...born, equippedWeapon: ITEMS.club, equipment: { ...born.equipment, weapon: ITEMS.club }, progress: { ...born.progress, arts: [2] }, inventory: [...born.inventory, { item: ITEMS.iron_sword, qty: 1 }] };
const total = owned(knight);
const weight = carriedWeight(knight);
const swapped = applyEquip(knight, ITEMS.iron_sword);
assert(inventoryQty(swapped.inventory, "iron_sword") === 0, "equipping takes the item out of the bag");
assert(inventoryQty(swapped.inventory, knight.equipment.weapon!.id) === inventoryQty(knight.inventory, knight.equipment.weapon!.id) + 1, "the weapon it replaces goes back to the bag");
assert(owned(swapped) === total && carriedWeight(swapped) === weight, "swapping neither creates nor loses anything", [total, owned(swapped)]);
assert(applyEquip(swapped, ITEMS.iron_sword) === swapped, "equipping what is already worn changes nothing");
const bare = applyUnequip(swapped, "weapon");
assert(bare.equippedWeapon === null && inventoryQty(bare.inventory, "iron_sword") === 1, "taking a weapon off puts it in the bag");
assert(owned(bare) === total && applyUnequip(bare, "weapon") === bare, "taking off an empty slot adds nothing");
const ringed = applyEquip({ ...knight, inventory: addInventoryItem(knight.inventory, ITEMS.dwarf_ring, 2) }, ITEMS.dwarf_ring);
assert(ringed.equippedRing?.id === "dwarf_ring" && inventoryQty(ringed.inventory, "dwarf_ring") === 1, "a second copy stays in the bag");
assert(carriedWeight(ringed) === carriedWeight({ ...knight, inventory: addInventoryItem(knight.inventory, ITEMS.dwarf_ring, 2) }), "both copies still weigh");

const town = start("guardian");
const wornId = town.player.equipment.shield!.id;
assert(depositToDepot(town, wornId, 1, "pt").message.includes("está equipado"), "worn gear cannot be deposited");
const emptied = depositAllToDepot(town, "pt").state;
assert(emptied.player.inventory.length === 0 && wornItems(emptied.player).length === wornItems(town.player).length, "deposit all empties the bag and leaves worn gear on");
assert(!applyJourneyAction(town.player, { type: "sell", itemId: wornId }, "pt").ok, "worn gear cannot be sold");

const dead = applyDeathPenalty(town, () => 0).state;
assert(wornItems(dead.player).length === 0 && dead.player.inventory.length === 0, "a death that drops everything leaves nothing behind");
const stone = dead.gravestones[0].items;
assert(owned(town.player) === stone.map((entry) => `${entry.item.id}:${entry.qty}`).sort().join(" "), "the gravestone holds exactly what was owned");
const kept = applyDeathPenalty(town, () => 0.99).state.player;
assert(owned(kept) === owned(town.player), "a lucky death keeps everything");

// Saves
saveGameProgress(emptied);
let back: GameState = applyPersistedProgress(start("guardian"));
assert(back.player.inventory.length === 0 && owned(back.player) === owned(emptied.player), "an empty bag stays empty after a reload", back.player.inventory);
saveGameProgress({ ...town, player: ringed.branch === "guardian" ? ringed : town.player });
back = applyPersistedProgress(start("guardian"));
assert(owned(back.player) === owned(town.player), "a new save reloads unchanged");

const account = loadAccount();
const oldProfile = { ...account.profiles[0], inventory: ownedEntries(town.player).map((entry) => ({ id: entry.item.id, qty: entry.qty })) } as Record<string, unknown>;
delete oldProfile.gearApart;
memory.set(SAVE_KEY, JSON.stringify({ season: 2, ...account, profiles: [oldProfile] }));
back = applyPersistedProgress(start("guardian"));
assert(owned(back.player) === owned(town.player), "an old save loses only the bag copy of worn gear", [owned(back.player), owned(town.player)]);
for (let i = 0; i < 3; i += 1) {
  saveGameProgress(back);
  back = applyPersistedProgress(start("guardian"));
}
assert(owned(back.player) === owned(town.player), "saving and loading again removes nothing more");

const switched = switchClass(town, "mage", "elemental", "pt", true).state;
const idsAfter = [...ownedEntries(switched.player), ...switched.depot].map((entry) => entry.item.id);
assert(ownedEntries(town.player).every((entry) => idsAfter.includes(entry.item.id)), "changing vocation keeps the old gear");
assert(wornItems(switched.player).some((item) => item.id === BRANCHES.elemental.starterWeapon.id), "and puts on the new weapon");

if (failed > 0) {
  console.error(`\n${failed} bag test(s) failed`);
  process.exit(1);
}
console.log("\nAll bag tests passed");
