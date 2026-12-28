import { CALM, fresh } from "../src/game/battle/state.ts";
import { fromOldMap as old } from "./old-map.ts";
import { autoFight } from "../src/game/combat/autoFight.ts";
import { goldFromStacks } from "../src/game/player/coins.ts";
import { CRAWL, DOOR_MS, beaten, crawlBarrier, enterCrawl, gateIsOpen, isCleared, keysOf, leaveInTime, openChest, quitCrawl, recordCrawlKill, sealCrawl } from "../src/game/adventure/crawl.ts";
import { BRANCHES, INITIAL_SPAWNS, ITEMS, MONSTERS, TILE_GRID } from "../src/game/content/data.ts";
import { applyDeathPenalty, seededRandom } from "../src/game/player/death.ts";
import { castRecall, fleeChance } from "../src/game/combat/escape.ts";
import { createInitialState } from "./kitted.ts";
import { getZoneAt, isWalkable } from "../src/game/helpers.ts";
import { parseCommand } from "../src/game/voice/parser.ts";
import { sellPrice } from "../src/game/player/progress.ts";
import { profileFromState } from "../src/game/player/storage.ts";
import { canStepOn } from "../src/game/adventure/story.ts";
import { EMPTY_EFFECTS } from "../src/game/combat/vocations.ts";
import type { BranchId, GameState } from "../src/game/types.ts";
import { hero } from "./balance-sim.ts";

let failed = 0;
const check = (ok: boolean, name: string, got?: unknown) => {
  if (!ok) failed += 1;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : ` (${JSON.stringify(got)})`}`);
};
const now = 1_000_000;
const base = createInitialState("knight", true, "pt", "guardian");
const atDoor: GameState = { ...base, player: { ...base.player, level: 8, ...CRAWL.outside, inventory: [{ item: ITEMS.ringer_key, qty: 1 }] } };

check(!enterCrawl({ ...atDoor, player: { ...atDoor.player, inventory: [] } }, "pt", now).ok, "no key, no entry");
check(!enterCrawl({ ...atDoor, player: { ...atDoor.player, ...old(5, 8) } }, "pt", now).ok, "only at the door");
check(!canStepOn(atDoor.player, CRAWL.door.x, CRAWL.door.y) && crawlBarrier(atDoor.player, CRAWL.door.x, CRAWL.door.y, "pt")!.includes("8"), "the door says its level");
const inside = enterCrawl(atDoor, "pt", now).state;
check(getZoneAt(inside.player.x, inside.player.y) === "belfry" && keysOf(inside.player) === 0 && inside.monsters.length === INITIAL_SPAWNS.length + CRAWL.spawns.length, "going in takes the key and wakes the dungeon");
check(CRAWL.spawns.every((entry) => isWalkable(TILE_GRID[entry.y][entry.x]) && getZoneAt(entry.x, entry.y) === "belfry"), "its monsters stand on free ground");
const back = leaveInTime(inside, "pt", now + DOOR_MS - 1)!;
check(keysOf(back.state.player) === 1 && back.state.monsters.length === INITIAL_SPAWNS.length && back.state.player.run === undefined, "ten seconds to change your mind");
check(!sealCrawl(inside, "pt", now + DOOR_MS - 1).ok && leaveInTime(inside, "pt", now + DOOR_MS) === null, "after that there is no way back");
const sealed = sealCrawl(inside, "pt", now + DOOR_MS).state;
const quit = quitCrawl(sealed, "pt");
check(quit.ok && keysOf(quit.state.player) === 0 && goldFromStacks(quit.state.player.inventory) === 0, "giving up loses the key and brings nothing");
// The key works from anywhere, and one comes back to where it was used.
{
  const far: GameState = { ...atDoor, player: { ...atDoor.player, x: base.player.x, y: base.player.y } };
  check(!enterCrawl(far, "pt", now).ok, "without naming a key nothing happens far from the door");
  const gone = enterCrawl(far, "pt", now, undefined, null, "ringer_key");
  check(gone.ok && getZoneAt(gone.state.player.x, gone.state.player.y) === "belfry" && keysOf(gone.state.player) === 0, "a key used far away goes straight to its dungeon");
  const home = leaveInTime(gone.state, "pt", now + 3000)!;
  check(home.state.player.x === far.player.x && home.state.player.y === far.player.y && keysOf(home.state.player) === 1, "and one comes back to where it was used, with the key");
  check(!enterCrawl({ ...far, battle: { ...CALM, foes: { m1: fresh(now) } } }, "pt", now, undefined, null, "ringer_key").ok, "nobody runs from a fight with a key");
  const friend = enterCrawl({ ...far, player: { ...far.player, inventory: [] } }, "pt", now + 20_000, undefined, { crawl: "maze", runId: "r", openedAt: now, hostName: "Ana" });
  check(friend.ok && friend.state.player.run?.guest === true && friend.state.player.run.group === "r", "the party follows a friend from anywhere");
  check(!enterCrawl({ ...far, player: { ...far.player, inventory: [] } }, "pt", now + 30_000, undefined, { crawl: "maze", runId: "r", openedAt: now, hostName: "Ana" }).ok, "until the door shuts");
}
check(!quitCrawl({ ...sealed, battle: { ...CALM, foes: { crawl_1a: fresh(now) } } }, "pt").ok, "nobody gives up in the middle of a fight");

let state = sealed;
const slay = (uid: string) => {
  const monster = state.monsters.find((entry) => entry.uid === uid)!;
  const counted = recordCrawlKill(state.player, monster, 30, uid === "crawl_2a" ? [ITEMS.health_potion] : [], "pt");
  state = { ...state, player: counted.player, monsters: state.monsters.filter((entry) => entry.uid !== uid) };
  return counted.lines.join(" ");
};
const chamber = CRAWL.gate;
const enter = (player = state.player) => canStepOn({ ...player, x: chamber - 1 }, chamber, CRAWL.inside.y);
const guards = CRAWL.spawns.slice(0, -1).map(({ uid }) => uid);
const boss = CRAWL.spawns.at(-1)!.uid;
check(TILE_GRID[CRAWL.inside.y][chamber] === "crawl_gate" && guards.length === 19 && CRAWL.champions.length === 2 && inside.monsters.filter(({ rare }) => rare).length === 2, "nineteen guards, two of them champions, and the bars");
const open = guards.findIndex((_, i) => { slay(guards[i]); return beaten(state.player) >= 80; });
check(open > 11 && open < 18 && enter() && !enter({ ...sealed.player }), "eighty percent opens the chamber, and nothing less", open);
state = { ...state, player: { ...state.player, x: chamber + 1 } };
check(!canStepOn(state.player, chamber, CRAWL.inside.y) && fleeChance(state.player, "bell_ringer", EMPTY_EFFECTS) === 0, "nobody leaves the chamber of the Ringer");
check(!openChest(state, "pt").ok, "the chest waits for the Ringer");
const poor = goldFromStacks(state.player.inventory);
slay(boss);
check(isCleared(state.player) && goldFromStacks(state.player.inventory) === poor, "nothing reaches the bag before the end");
const won = openChest(state, "pt", () => 0);
const goldWon = goldFromStacks(won.state.player.inventory);
check(won.ok && !won.message.includes("dourado") && goldWon === CRAWL.chest.gold[0] + 30 * (open + 2) && won.state.player.inventory.some((entry) => entry.item.id === "health_potion") && won.state.player.progress.materials.silk! > 4, "the chest pays everything at once", [goldWon, won.message]);
check(won.state.player.run === undefined && getZoneAt(won.state.player.x, won.state.player.y) === "crypt" && won.state.monsters.length === INITIAL_SPAWNS.length, "and leads back to the crypt");
check(sellPrice(ITEMS.ringer_key) >= 100 && sellPrice(ITEMS.ringer_key) < CRAWL.chest.gold[0], "the key is worth good money, and the dungeon more", sellPrice(ITEMS.ringer_key));
check(canStepOn(state.player, chamber, CRAWL.inside.y), "with the Ringer down, there is time to go back for the rest");
const whole = { ...state };
for (const uid of guards.slice(open + 1)) slay(uid);
const golden = openChest(state, "pt", () => 0);
check(beaten(state.player) === 100 && golden.message.includes("dourado") && goldFromStacks(golden.state.player.inventory) > goldWon + 150 && golden.state.player.inventory.length > won.state.player.inventory.length, "all of it makes the chest golden", golden.message);
state = whole;
const packed = openChest({ ...state, player: { ...state.player, inventory: [{ item: ITEMS.steel_armor, qty: 40 }] } }, "pt", () => 0);
check(packed.state.gravestones.length === 1, "what does not fit waits on the ground");

const dead = applyDeathPenalty({ ...sealed, player: { ...sealed.player, inventory: [{ item: ITEMS.health_potion, qty: 3 }] } }, () => 0);
check(dead.state.player.run === undefined && dead.state.gravestones.every((stone) => getZoneAt(stone.x, stone.y) === "crypt") && dead.state.monsters.length === INITIAL_SPAWNS.length, "whoever dies leaves the grave outside, where it can be reached");
check(!castRecall({ ...sealed.player, mana: 99, inventory: [] }, true, now, "pt").ok, "the way home does not work in a fight");
check(!("run" in profileFromState(sealed)), "closing the game loses the dungeon");
const sources = Object.values(MONSTERS).filter((tpl) => tpl.drops.some((drop) => drop.itemId === "ringer_key"));
check(sources.length >= 3 && sources.every((tpl) => tpl.zone === "crypt") && sources.filter((tpl) => !tpl.boss).every((tpl) => tpl.drops.find((drop) => drop.itemId === "ringer_key")!.chance <= 0.12), "the key is rare and comes from the crypt");
for (const [text, type] of [["entrar", "crawl_enter"], ["Entrar na masmorra", "crawl_enter"], ["desistir", "crawl_quit"], ["sair da masmorra", "crawl_quit"]]) check(parseCommand(text, { lang: "pt", vocation: "knight", branch: "guardian", inventory: [], inCombat: false })?.type === type, `"${text}" is understood`);

/** The whole dungeon, room by room, with the bag of a prepared player. */
function clears(branch: BranchId, gear: "crafted" | boolean, forge: number): number {
  return Math.max(...[0.4, 0.55, 0.7].map((healBelow) => {
    const random = seededRandom(9);
    let wins = 0;
    for (let i = 0; i < 40; i += 1) {
      let player = hero(branch, CRAWL.level, forge, gear);
      let [health, mana] = [8, 6];
      // The least it takes: one lantern may be left alone.
      wins += CRAWL.spawns.filter((entry) => entry.uid !== "crawl_2d").every((entry) => {
        player = { ...player, hp: Math.min(player.maxHp, player.hp + Math.round(player.maxHp * 0.15)), mana: Math.min(player.maxMana, player.mana + Math.round(player.maxMana * 0.3)), shieldTurns: 0 };
        const fight = autoFight(player, entry.templateId, { random, healBelow, healthPotions: health, manaPotions: mana });
        player = fight.player; health = fight.healthPotions; mana = fight.manaPotions;
        return fight.won;
      }) ? 1 : 0;
    }
    return wins / 40;
  }));
}
for (const branch of Object.keys(BRANCHES) as BranchId[]) {
  const [ready, bare] = [clears(branch, "crafted", 1), clears(branch, true, 0)];
  check(ready >= 0.7 && bare <= 0.3, `${branch}: beats it in workshop gear at its level, and not in shop gear`, [ready, bare]);
}
if (failed) process.exit(1);
