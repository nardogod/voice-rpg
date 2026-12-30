import { fromOldMap as old } from "./old-map.ts";
import { addGoldValue, goldFromStacks } from "../src/game/player/coins.ts";
import { INITIAL_SPAWNS, ITEMS, MONSTERS, TILE_GRID } from "../src/game/content/data.ts";
import { armInHand } from "../src/game/combat/shieldArm.ts";
import { createInitialState, createStarterDepot, withClub } from "./kitted.ts";
import { isWalkable } from "../src/game/helpers.ts";
import { parseCommand } from "../src/game/voice/parser.ts";
import {
  FORGE_ATK,
  FORGE_DEF,
  MATERIALS,
  FORGE_SOFT,
  MONSTER_LEVEL,
  applyJourneyAction,
  bestiaryStage,
  contractOffers,
  forgeCost,
  forgeLevel,
  nextGoal,
  recordKill,
  sanitizeProgress,
  sellPrice,
  withBestiaryBonus,
} from "../src/game/player/progress.ts";
import { basicAttackBonus, combatStats, vocationPools } from "../src/game/combat/stats.ts";
import { basicAttackDamage } from "../src/game/combat/vocations.ts";
import { simulateMonsterTurn } from "../src/game/combat/monsterTurn.ts";
import { applyProfileById, saveGameProgress } from "../src/game/player/storage.ts";
import type { BranchId, PlayerState, VocationId } from "../src/game/types.ts";

let failed = 0;
function assert(ok: boolean, describe: string, detail?: unknown) {
  if (ok) return console.log(`PASS  ${describe}`);
  failed += 1;
  console.error(`FAIL  ${describe}`, detail === undefined ? "" : JSON.stringify(detail));
}

const fresh = (): PlayerState => createInitialState("knight", true, "pt", "guardian").player;
const kill = (player: PlayerState, id: string, times = 1) => {
  for (let i = 0; i < times; i += 1) player = recordKill(player, id, "pt").player;
  return player;
};

assert(Object.keys(MONSTERS).every((id) => MONSTER_LEVEL[id] && kill(fresh(), id).progress.kills[id] === 1), "every monster counts and has a level");
assert(Object.keys(MONSTERS).every((id) => Object.keys(kill(fresh(), id).progress.materials).length === 1), "every monster gives a material");

// Contracts
let player = fresh();
const [offer] = contractOffers(player);
player = applyJourneyAction(player, { type: "contract_take", templateId: offer.templateId }, "pt").player;
assert(player.progress.contract?.required === offer.required, "a contract can be taken");
assert(!applyJourneyAction(player, { type: "contract_take", templateId: "wolf" }, "pt").ok, "only one contract at a time");
player = kill(player, offer.templateId, offer.required - 1);
const last = recordKill(player, offer.templateId, "pt");
assert(last.gold === offer.gold && last.xp === offer.xp && last.player.progress.contract === null, "finishing pays once and frees the slot");
assert(recordKill(last.player, offer.templateId, "pt").gold === 0, "no second payment");
assert(
  JSON.stringify(contractOffers(last.player)) !== JSON.stringify(contractOffers(fresh())),
  "offers change after a contract",
);
assert(!applyJourneyAction(fresh(), { type: "contract_take", templateId: "orc_warlord" }, "pt").ok, "the boss is not offered to a beginner");

// Forge
player = withClub(createInitialState("knight", true, "pt", "guardian")).player;
const sword = player.equipment.weapon!;
assert(!applyJourneyAction(player, { type: "forge", itemId: sword.id }, "pt").ok, "forging needs materials");
player = addGoldValue(kill(player, "rat", 6), 100);
const goldBefore = goldFromStacks(player.inventory);
const forged = applyJourneyAction(player, { type: "forge", itemId: sword.id }, "pt");
assert(forged.ok && forgeLevel(forged.player, sword) === 1, "forging raises the item");
assert(goldFromStacks(forged.player.inventory) === goldBefore - 20 && forged.player.progress.materials.hide === 0, "forging spends gold and materials");
assert(basicAttackBonus(forged.player) === basicAttackBonus(player) + FORGE_ATK, "a forged weapon hits harder");
const helmet = player.equipment.head!;
const armored = applyJourneyAction(player, { type: "forge", itemId: helmet.id }, "pt").player;
assert(combatStats(armored).def === combatStats(player).def + FORGE_DEF, "forged armour protects more");
assert(forgeCost(sword, FORGE_SOFT) === null, "the forge has a last level");

// Shop
player = addGoldValue(fresh(), 500);
const bought = applyJourneyAction(player, { type: "shop_buy", itemId: "steel_helmet" }, "pt");
assert(bought.ok && goldFromStacks(bought.player.inventory) === goldFromStacks(player.inventory) - 120, "buying costs the listed price");
const sold = applyJourneyAction(bought.player, { type: "shop_sell", itemId: "steel_helmet" }, "pt");
assert(sold.ok && sellPrice(ITEMS.steel_helmet) < 120, "selling back always loses gold");
assert(!applyJourneyAction(player, { type: "shop_sell", itemId: sword.id }, "pt").ok, "worn items cannot be sold");
assert(!applyJourneyAction(player, { type: "shop_buy", itemId: "warlord_ring" }, "pt").ok, "boss loot is not for sale");
assert(!applyJourneyAction(player, { type: "shop_sell", itemId: "gold_coin" }, "pt").ok, "coins cannot be sold");
assert(createStarterDepot().reduce((sum, entry) => sum + sellPrice(entry.item), 0) < 200, "the starter depot is not a gold mine");

// Bestiary
assert(withBestiaryBonus(fresh(), "rat", 10) === 10, "no bonus before studying a monster");
player = kill(fresh(), "rat", 25);
assert(bestiaryStage(player, "rat") === 2 && withBestiaryBonus(player, "rat", 20) === 22 && withBestiaryBonus(player, "wolf", 20) === 20, "bonus only against the studied monster");
assert(withBestiaryBonus(player, "rat", 0) === 0, "spells without damage stay harmless");

// Goals
assert(nextGoal(fresh(), [], "pt").title.length > 0 && nextGoal(kill(addGoldValue(fresh(), 99), "rat", 6), [], "en").tab === "forge", "there is always a next goal");

// Balance: fights with the real monster turn, a fixed random seed; three potions once geared, one before
let seed = 7;
const roll = (min: number, max: number) => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return min + Math.floor((((t ^ (t >>> 14)) >>> 0) / 4294967296) * (max - min + 1));
};
const STEEL = ["steel_helmet", "steel_armor", "steel_legs", "steel_boots"];
const ARCANE = ["arcane_hat", "arcane_robe", "steel_legs", "steel_boots"];
const BUILDS: [VocationId, BranchId, string[], string][] = [
  ["knight", "guardian", STEEL, "mace"],
  ["knight", "berserker", STEEL, "hatchet"],
  ["mage", "elemental", ARCANE, "wand_of_dragonbreath"],
  ["mage", "curse", ARCANE, "wand_of_dragonbreath"],
  ["healer", "classic", ARCANE, "moonlight_rod"],
  ["healer", "naturalist", ARCANE, "moonlight_rod"],
  ["archer", "assassin", STEEL, "assassin_dagger"],
  ["archer", "hunter", STEEL, "elven_bow"],
];
function winRate([vocation, branch, armor, weapon]: (typeof BUILDS)[number], level: number, forge: number, geared: boolean, monsterId: string) {
  const startPotions = geared ? 3 : 1;
  const base = createInitialState(vocation, true, "pt", branch).player;
  base.level = level;
  if (geared) {
    const [head, body, legs, boots] = armor.map((id) => ITEMS[id]);
    base.equipment = { ...base.equipment, head, armor: body, legs, boots, weapon: ITEMS[weapon] };
    base.equippedWeapon = ITEMS[weapon];
  }
  for (const item of Object.values(base.equipment)) if (item) base.progress.forge[item.id] = forge;
  const { maxHp } = vocationPools(base, level);
  const arm = armInHand(base)!;
  let wins = 0;
  for (let n = 0; n < 200; n += 1) {
    let hero: PlayerState = { ...base, hp: maxHp, maxHp, ...old(5, 5) };
    let monster = { uid: "t", templateId: monsterId, ...old(6, 5), hp: MONSTERS[monsterId].maxHp, maxHp: MONSTERS[monsterId].maxHp };
    let potions = startPotions;
    while (!hero.dead && monster.hp > 0) {
      for (let action = 0; action < 2 && monster.hp > 0; action += 1) {
        if (hero.hp < maxHp * 0.4 && potions > 0) {
          potions -= 1;
          hero = { ...hero, hp: Math.min(maxHp, hero.hp + 20) };
        } else {
          monster = { ...monster, hp: Math.max(0, monster.hp - basicAttackDamage(hero, roll(arm.minDmg ?? 1, arm.maxDmg ?? 3), 0, basicAttackBonus(hero))) };
        }
      }
      if (monster.hp > 0) {
        const turn = simulateMonsterTurn({ player: hero, monster, monsters: [monster], rollAtk: roll });
        hero = turn.player;
        monster = turn.monster;
      }
    }
    if (!hero.dead) wins += 1;
  }
  return Math.round(wins / 2);
}
const table = BUILDS.map((build) => ({
  branch: build[1],
  rat: winRate(build, 1, 0, false, "rat"),
  spiderEarly: winRate(build, 1, 0, false, "giant_spider"),
  bossEarly: winRate(build, 5, 2, false, "orc_warlord"),
}));
if (process.argv.includes("--table")) console.table(table);
assert(table.every((row) => row.rat === 100), "every branch beats a rat at level 1", table);
assert(table.every((row) => row.spiderEarly < 20), "the deep zone punishes a beginner", table);
assert(table.every((row) => row.bossEarly === 0), "the boss cannot be rushed", table);

// Saves
const dirty = sanitizeProgress({ kills: { rat: -4, unicorn: 9 }, materials: { ore: "7", gem: 3 }, forge: { health_potion: 2, [sword.id]: 99 }, contract: { templateId: "nope" } });
assert(!("unicorn" in dirty.kills) && dirty.stored.ore === 7 && dirty.forge[sword.id] === FORGE_SOFT && !("health_potion" in dirty.forge) && dirty.contract === null, "damaged saves are cleaned", dirty);
assert(Object.keys(sanitizeProgress(undefined).kills).length === 0, "old saves without progress still load");
const memory = new Map<string, string>();
(globalThis as { localStorage?: unknown }).localStorage = {
  getItem: (key: string) => memory.get(key) ?? null,
  setItem: (key: string, value: string) => memory.set(key, value),
  removeItem: (key: string) => memory.delete(key),
};
const state = createInitialState("knight", true, "pt", "guardian");
state.player = { ...state.player, progress: { ...state.player.progress, callings: {} } };
state.player = kill(applyJourneyAction(state.player, { type: "contract_take", templateId: offer.templateId }, "pt").player, "wolf", 6);
saveGameProgress(state);
const loaded = applyProfileById(createInitialState("knight", true, "pt", "guardian"), state.profileId);
assert(JSON.stringify({ ...loaded.player.progress, known: undefined, twinned: undefined, shielded: undefined, callings: undefined, spells: undefined }) === JSON.stringify({ ...state.player.progress, callings: undefined }) && Array.isArray(loaded.player.progress.known), "progress survives a reload", loaded.player.progress);

// World and voice
assert(INITIAL_SPAWNS.every((spawn) => isWalkable(TILE_GRID[spawn.y][spawn.x])), "every monster stands on free ground");
assert(Object.keys(MATERIALS).length === 71, "forty-eight on the ladder and the rest that only monsters and dungeons leave");
const say = (text: string, lang: "pt" | "en") => {
  const parsed = parseCommand(text, { lang, vocation: "knight", branch: "guardian", inventory: fresh().inventory, inCombat: false, mapOpen: false, bagOpen: true, hudMinimized: false, nearFountain: false, nearMerchant: false, inVillage: true });
  return parsed?.type === "journey_open" ? parsed.tab : parsed?.type;
};
assert(say("contratos", "pt") === "contracts" && say("abrir forja", "pt") === "forge" && say("mercador", "pt") === "shop" && say("bestiário", "pt") === "bestiary", "voice opens each screen in Portuguese");
assert(say("contracts", "en") === "contracts" && say("forge", "en") === "forge" && say("shop", "en") === "shop" && say("bestiary", "en") === "bestiary", "voice opens each screen in English");
assert(say("comprar poção de vida", "pt") === "buy", "buying by voice still works");

if (failed > 0) {
  console.error(`\n${failed} progress test(s) failed`);
  process.exit(1);
}
console.log("\nAll progress tests passed");
