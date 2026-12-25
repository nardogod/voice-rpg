import { at } from "../src/game/content/world.ts";
import { oldScreens as old } from "./old-map.ts";
import { BRANCHES, ITEMS } from "../src/game/content/data.ts";
import { chebyshev, findKiteStep } from "../src/game/combat/combat.ts";
import { COMBAT_FX_MS, spellFxKind, weaponFxKind } from "../src/game/art/fx.ts";
import { createInitialState } from "./kitted.ts";
import { applyEquip, findOwnedItemByQuery } from "../src/game/helpers.ts";
import { parseCommand } from "../src/game/voice/parser.ts";
import { applyPersistedProgress, SAVE_KEY, saveGameProgress } from "../src/game/player/storage.ts";
import { switchClass } from "../src/game/combat/vocations.ts";
import type { MapMonster } from "../src/game/types.ts";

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

function monsterAt(x: number, y: number, uid = "k1"): MapMonster {
  return { uid, templateId: "rat", ...old(x, y), hp: 12, maxHp: 12 };
}

const mage = createInitialState("mage", true, "pt");
const openPlayer = { ...mage.player, ...old(5, 8) };
const openMonster = monsterAt(6, 8);
const openKite = findKiteStep(openPlayer, openMonster, [openMonster]);
assert(Boolean(openKite), "open-ground kaitar finds a walkable tile", openKite);
assert(
  Boolean(openKite) && chebyshev(openKite!.x, openKite!.y, openMonster.x, openMonster.y) >
    chebyshev(openPlayer.x, openPlayer.y, openMonster.x, openMonster.y),
  "open-ground kaitar steps farther from the monster",
  openKite,
);

/** A corner of the town: walls to the north and the west. */
const city = (x: number, y: number) => at("vale", x, y);
const wallPlayer = { ...mage.player, ...city(1, 1) };
const wallMonster = { ...monsterAt(2, 8, "wall"), ...city(2, 1) };
const wallKite = findKiteStep(wallPlayer, wallMonster, [wallMonster]);
assert(Boolean(wallKite), "kaitar sidesteps when the direct-away tile is a village wall", wallKite);
assert(
  Boolean(wallKite) && !(wallKite!.x === city(0, 1).x && wallKite!.y === city(0, 1).y),
  "kaitar never walks into the blocked west wall",
  wallKite,
);
assert(
  Boolean(wallKite) && wallKite!.x === city(1, 2).x && wallKite!.y === city(1, 2).y,
  "kaitar takes the open south escape tile beside the wall",
  wallKite,
);

const boxedPlayer = { ...mage.player, ...city(1, 1) };
const boxedEast = { ...monsterAt(2, 8, "east"), ...city(2, 1) };
const boxedSouth = { ...monsterAt(1, 9, "south"), ...city(1, 2) };
const boxedKite = findKiteStep(boxedPlayer, boxedEast, [boxedEast, boxedSouth]);
assert(boxedKite === null, "kaitar reports blocked only when every adjacent tile is closed", boxedKite);

const berserker = createInitialState("knight", true, "pt", "berserker");
assert(berserker.player.equipment.shield === null, "berserker starts without an equipped shield");
assert(
  berserker.player.inventory.some((entry) => entry.item.id === "wooden_shield" && entry.qty > 0),
  "berserker still carries the starter shield in the backpack",
);
const refused = applyEquip(berserker.player, ITEMS.wooden_shield);
assert(refused.equipment.shield === null, "applyEquip refuses a shield for Berserker");
const parsedEquip = parseCommand("equipar escudo", {
  lang: "pt",
  vocation: "knight",
  branch: "berserker",
  inventory: berserker.player.inventory,
  inCombat: false,
  mapOpen: false,
  nearFountain: false,
  nearMerchant: false,
  inVillage: true,
});
assert(parsedEquip?.type === "equip_item", "voice 'equipar escudo' parses as an equip command", parsedEquip);
assert(
  Boolean(findOwnedItemByQuery(berserker.player.inventory, "escudo")),
  "Berserker backpack still owns the shield that equip would try to wear",
);

const guardian = createInitialState("knight", true, "pt", "guardian");
assert(guardian.player.equipment.shield?.id === "wooden_shield", "guardian still starts with a shield");
const switched = switchClass(guardian, "knight", "berserker", "pt", false);
assert(!switched.ok, "guardian cannot switch to berserker when the test flag is off", switched.message);
assert(berserker.player.equipment.shield === null, "new Berserker characters start without a worn shield");
assert(
  berserker.player.inventory.some((entry) => entry.item.id === "wooden_shield") ||
    berserker.player.equipment.shield === null,
  "Berserker shield restriction is applied at character creation",
);
assert(
  switched.message.includes("permanente"),
  "class switch logs the permanent vocation lock",
  switched.message,
);

withMemoryStorage();
const savedBerserker = {
  ...berserker,
  started: true,
  player: {
    ...berserker.player,
    equipment: { ...berserker.player.equipment, shield: ITEMS.wooden_shield },
  },
};
saveGameProgress(savedBerserker);
const restored = applyPersistedProgress(createInitialState("knight", true, "pt", "berserker"));
assert(restored.player.branch === "berserker", "persisted Berserker profile reloads as Berserker");
assert(restored.player.equipment.shield === null, "loading a Berserker save strips a previously worn shield");
assert(localStorage.getItem(SAVE_KEY) !== null, "berserker save was written");

assert(COMBAT_FX_MS >= 300 && COMBAT_FX_MS <= 550, "combat FX duration stays snappy", COMBAT_FX_MS);
assert(weaponFxKind(ITEMS.wand_of_vortex, "elemental") === "energy_bolt", "Vortex maps to an energy bolt");
assert(weaponFxKind(ITEMS.wand_of_dragonbreath, "elemental") === "fire_bolt", "Dragonbreath maps to a fire bolt");
assert(weaponFxKind(ITEMS.wand_of_decay, "curse") === "death_bolt", "Decay maps to a death bolt");
assert(weaponFxKind(ITEMS.snakebite_rod, "classic") === "earth_bolt", "Snakebite maps to an earth bolt");
assert(weaponFxKind(ITEMS.moonlight_rod, "naturalist") === "ice_bolt", "Moonlight maps to an ice bolt");
assert(weaponFxKind(ITEMS.necrotic_rod, "classic") === "death_bolt", "Necrotic Rod maps to a death bolt");
assert(weaponFxKind(ITEMS.hand_axe, "berserker") === "slash", "axes map to a slash arc");
assert(weaponFxKind(ITEMS.club, "guardian") === "blunt", "clubs map to a blunt shockwave");
assert(weaponFxKind(ITEMS.assassin_dagger, "assassin") === "slash", "daggers slash");
assert(weaponFxKind(ITEMS.hunter_bow, "hunter") === "snare_arrow", "Hunter bow shots get a snare arrow");

const spellById = Object.fromEntries(
  Object.values(BRANCHES).flatMap((branch) => branch.spells.map((spell) => [spell.id, spell])),
);
assert(spellFxKind(spellById.fireball) === "fire_burst", "Fireball maps to a fire burst");
assert(spellFxKind(spellById.energy_beam) === "lightning", "Energy Beam maps to lightning");
assert(spellFxKind(spellById.poison) === "poison_bubbles", "Poison maps to toxic bubbles");
assert(spellFxKind(spellById.blind) === "sigil", "Blind/Mute maps to a mystic sigil");
assert(spellFxKind(spellById.shield_slam) === "shield_wave", "Shield Slam maps to a golden shockwave");
assert(spellFxKind(spellById.guard) === "shield_wave", "Guard maps to a shield wave");
assert(spellFxKind(spellById.exura_heal) === "heal_sparkles", "heals map to golden sparkles");
assert(spellFxKind(spellById.regrowth) === "regen_sparkles", "Regrowth maps to emerald sparkles");
assert(spellFxKind(spellById.bleed) === "bleed_slash", "Bleed maps to crimson slashes");
assert(spellFxKind(spellById.shadow_strike) === "slash", "Shadow Strike maps to a slash");
assert(spellFxKind(spellById.snare) === "snare_arrow", "Snare maps to a snare arrow");
assert(spellFxKind(spellById.thorn_lash) === "poison_bubbles", "Thorn Lash maps to nature bubbles");

if (failed > 0) {
  console.error(`\n${failed} kite/berserker/FX test(s) failed`);
  process.exit(1);
}

console.log("\nAll kite/berserker/FX tests passed");
