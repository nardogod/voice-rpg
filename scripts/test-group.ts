import { fromOldMap as old } from "./old-map.ts";
import { CRAWLS, beaten, enterCrawl, gateIsOpen, groupDrops, isCleared, leaveInTime, recordCrawlKill, sealCrawl, doorMs } from "../src/game/adventure/crawl.ts";
import { answerRoll, fallenFor, openGroupChest, settleRolls } from "../src/game/adventure/groupChest.ts";
import { addThreat, fits, groupPrize, healThreat, pickTarget, shareOf, winnersOf, type GroupMember, type GroupPrize } from "../src/game/adventure/groupLoot.ts";
import { autoFight } from "../src/game/combat/autoFight.ts";
import { executeMonsterAction } from "../src/game/combat/monsterTurn.ts";
import { EMPTY_EFFECTS } from "../src/game/combat/vocations.ts";
import { INITIAL_SPAWNS, ITEMS, MONSTERS, TILE_GRID } from "../src/game/content/data.ts";
import { createInitialState } from "./kitted.ts";
import { getZoneAt, isWalkable } from "../src/game/helpers.ts";
import { parseMessage, presenceFromPlayer } from "../src/game/online/multiplayer.ts";
import { goldFromStacks } from "../src/game/player/coins.ts";
import { applyDeathPenalty, seededRandom } from "../src/game/player/death.ts";
import { parseCommand } from "../src/game/voice/parser.ts";
import type { GameState } from "../src/game/types.ts";
import { hero } from "./balance-sim.ts";

let failed = 0;
const check = (ok: boolean, name: string, got?: unknown) => {
  if (!ok) failed += 1;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : ` (${JSON.stringify(got)})`}`);
};
const maze = CRAWLS.maze;
const now = 5_000_000;
const someone = (key: boolean): GameState => {
  const base = createInitialState("knight", true, "pt", "guardian");
  return { ...base, player: { ...base.player, level: 12, ...maze.outside, inventory: key ? [{ item: ITEMS.maze_key, qty: 1 }] : [] } };
};
check(maze.spawns.every((entry) => isWalkable(TILE_GRID[entry.y][entry.x]) && getZoneAt(entry.x, entry.y) === "maze") && isWalkable(TILE_GRID[maze.outside.y][maze.outside.x]), "the maze stands on free ground");
check(maze.spawns.slice(0, -1).reduce((sum, entry) => sum + maze.worth[entry.templateId], 0) === 100, "its monsters add up to a hundred", maze.spawns.slice(0, -1).reduce((sum, entry) => sum + maze.worth[entry.templateId], 0));
const host = enterCrawl(someone(true), "pt", now, "abc123").state;
check(host.player.run?.group === "abc123" && host.monsters.some((monster) => monster.uid === "crawl_3a#abc123") && host.monsters.find((monster) => monster.uid === "crawl_1a#abc123")!.maxHp > MONSTERS.minotaur.maxHp * 2, "one key opens it, and its monsters are made for a group");
const door = { crawl: "maze" as const, runId: "abc123", openedAt: now, hostName: "Lia" };
const guest = enterCrawl(someone(false), "pt", now + 4000, "zzz", door).state;
check(guest.player.run?.group === "abc123" && guest.player.run.enteredAt === now && !enterCrawl(someone(false), "pt", now + doorMs(maze) + 1, "zzz", door).ok, "friends follow without a key, while the door is open");
check(leaveInTime(guest, "pt", now + 5000)!.state.player.inventory.length === 0 && leaveInTime(host, "pt", now + 5000)!.state.player.inventory.length === 1, "only the one who paid gets the key back");

// The same kills, seen from both sides
let [a, b] = [host, guest].map((state) => sealCrawl(state, "pt", now + doorMs(maze)).state);
for (const entry of maze.spawns) {
  const monster = a.monsters.find((row) => row.uid === `${entry.uid}#abc123`)!;
  const { gold, items } = groupDrops(monster);
  if (entry.uid === "crawl_3a") check(gateIsOpen({ ...a.player, x: 35 }, 35) && !isCleared(a.player), "a hundred percent opens the chamber");
  a = { ...a, player: recordCrawlKill(a.player, monster, gold, items, "pt").player };
  b = { ...b, player: fallenFor(b.player, monster, "pt").player };
}
check(beaten(a.player) === 100 && JSON.stringify(a.player.run!.loot) === JSON.stringify(b.player.run!.loot) && a.player.run!.gold === b.player.run!.gold, "everybody finds the same loot, whoever struck last");
check(JSON.stringify(groupPrize(a.player)) === JSON.stringify(groupPrize(b.player)), "and the chest is the same for all");

// Sharing
const people: GroupMember[] = [{ id: "a", vocation: "knight", branch: "guardian" }, { id: "b", vocation: "mage", branch: "curse" }, { id: "c", vocation: "archer", branch: "hunter" }];
const prize: GroupPrize = { golden: true, gold: 900, materials: { ore: 5 }, items: [{ id: "silk_robe", qty: 1 }, { id: "strong_health_potion", qty: 3 }, { id: "orc_armor", qty: 1 }] };
const winners = winnersOf("abc123", prize, people, { a: [true, true, false], b: [true, false, false], c: [true, false, null] });
check(winners[0] === "b" && winners[1] === "a" && winners[2] === "", "whoever can wear it comes first, and wanting decides the rest", winners);
check(winnersOf("abc123", prize, people, { a: [true, false, true], c: [true, false, false] })[0] !== "", "somebody else may still take it when the right class passes");
const shares = people.map(({ id }) => shareOf(id, prize, winners, 3));
check(shares.every((share) => share.gold === shares[0].gold && share.gold > 300 && share.materials.ore === 5) && shares[1].loot.silk_robe === 1 && shares[0].loot.silk_robe === undefined, "gold is split, with what nobody wanted sold into it, and materials are for all");
check(fits(people[1], "silk_robe") && !fits(people[0], "silk_robe") && fits(people[2], "maze_key"), "the window tells who can use what");
const seen = new Set(Array.from({ length: 40 }, (_, i) => winnersOf(`run${i}`, prize, people, { a: [false, true, false], b: [false, true, false], c: [false, true, false] })[1]));
check(seen.size === 3, "luck is even");
const opened = openGroupChest({ ...a, player: a.player }, "pt", now);
check(opened.ok && opened.state.player.run?.rolls !== undefined && goldFromStacks(opened.state.player.inventory) === 0, "opening the chest gives nothing yet");
const answered = answerRoll(opened.state.player, true, "pt");
check(answered.player.run!.rolls!.mine[0] === true && answered.player.run!.rolls!.mine[1] === null && answerRoll(answered.player, false, "pt", undefined, true).player.run!.rolls!.mine.every((want) => want !== null), "one answer at a time, or all at once");
const settled = settleRolls(opened.state, "me", opened.state.player.run!.rolls!.prize.items.map((_, i) => (i === 0 ? "me" : "other")), 2, "pt");
check(settled.ok && settled.state.player.run === undefined && goldFromStacks(settled.state.player.inventory) > 500 && getZoneAt(settled.state.player.x, settled.state.player.y) === "desert", "then each one leaves with their share", settled.message);

// Who the boss is after
let threat = addThreat({}, "boss", "tank", 30, "guardian");
threat = addThreat(threat, "boss", "mage", 80);
check(pickTarget(threat.boss, ["mage", "tank"]) === "tank", "the Guardian draws it with fewer blows");
check(pickTarget(addThreat(threat, "boss", "mage", 15).boss, ["mage", "tank"], "tank") === "tank" && pickTarget(addThreat(threat, "boss", "mage", 60).boss, ["mage", "tank"], "tank") === "mage", "it does not spin around, but it does turn");
check(healThreat(threat, "healer", 100).boss.healer === 50 && pickTarget(threat.boss, ["mage"], "tank") === "mage" && pickTarget({}, [], "tank") === null, "healing bothers it too, and the fallen are forgotten");
const boss = a.monsters.find((monster) => monster.uid === "crawl_3a#abc123")!;
const elsewhere = executeMonsterAction({ player: { ...a.player, x: boss.x - 1, y: boss.y }, monster: boss, monsters: [boss], actionIndex: 0, effects: EMPTY_EFFECTS, skipTaunt: false, aimedAt: "Lia", aggro: { ...old(0, 0) }, lang: "pt", rollAtk: (_low, high) => high });
check(elsewhere.dmg === 0 && elsewhere.text.includes("Lia") && elsewhere.monster.x === boss.x, "whoever is not hunted is not hit, and reads who is");

// Falling
const fallen = applyDeathPenalty({ ...a, player: { ...a.player, inventory: [{ item: ITEMS.health_potion, qty: 2 }] } }, () => 0);
check(fallen.state.player.run?.group === "abc123" && fallen.state.gravestones.every((stone) => getZoneAt(stone.x, stone.y) === "desert"), "the body stays for a friend to raise, and the grave is outside");

// Network
const presence = parseMessage(JSON.stringify(presenceFromPlayer(a.player, { id: "me", name: "Nardo" })));
check(presence?.type === "presence" && presence.run === "abc123" && presence.y >= 60, "friends see each other inside", presence);
const packet = { type: "crawl", packetId: "p1", id: "x", runId: "abc123", kind: "sync", data: "{}", updatedAt: 1 };
check(parseMessage(JSON.stringify(packet))?.type === "crawl" && parseMessage(JSON.stringify({ ...packet, kind: "hack" })) === null, "only known messages pass");
const say = (text: string, rolling: boolean) => parseCommand(text, { lang: "pt", vocation: "knight", branch: "guardian", inventory: [], rolling })?.type;
check(say("quero", true) === "roll" && say("passo tudo", true) === "roll" && say("quero", false) !== "roll", "quero and passo only answer a chest");
check(INITIAL_SPAWNS.every((entry) => !entry.uid.includes("#")), "the open world keeps its names");

// How hard: one alone, and a Guardian with two friends striking and a Healer behind
const alone = (["guardian", "berserker", "hunter"] as const).map((branch) => { const random = seededRandom(4); let won = 0; for (let i = 0; i < 20; i += 1) if (autoFight(hero(branch, 12, 3, "crafted"), "architect", { random, healBelow: 0.5, healthPotions: 6, healthPerPotion: 50 }).won) won += 1; return won / 20; });
check(Math.max(...alone) <= 0.2, "the Architect is not for one", alone);
const random = seededRandom(8);
let held = 0;
for (let i = 0; i < 30; i += 1) if (autoFight(hero("guardian", 12, 3, "crafted"), "architect", { random, healBelow: 0.5, healthPotions: 8, healthPerPotion: 50, dealt: 4.2, taken: 0.75 }).won) held += 1;
check(held / 30 >= 0.6, "a Guardian with friends holds him", held / 30);
if (failed) process.exit(1);
