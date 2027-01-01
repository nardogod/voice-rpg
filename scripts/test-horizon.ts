import { CRAWLS, CRAWL_LIST, beaten, enterCrawl, gateIsOpen, openChest, recordCrawlKill, roomNumber } from "../src/game/adventure/crawl.ts";
import { DEPTHS, WORLD_LORDS } from "../src/game/content/depths.ts";
import { INITIAL_SPAWNS, ITEMS, MONSTERS } from "../src/game/content/data.ts";
import { TILE_GRID } from "../src/game/content/world.ts";
import { createInitialState, getZoneAt, isWalkable } from "../src/game/helpers.ts";
import { CHAMPION_AFTER, cardNow, celebrate, champions, surpriseOf, worthOf, wondersNow } from "../src/game/battle/wonders.ts";
import { advanceDaily, dailyKey, dayOf, openDay, sanitizeDaily, spendRest, wakeUp } from "../src/game/player/daily.ts";
import { forgetHunt, huntRate, noteKill } from "../src/game/player/ledger.ts";
import { almostDone, goalsOf, recordKill, sanitizeProgress } from "../src/game/player/progress.ts";
import { TITLES, titleOf } from "../src/game/player/titles.ts";
import { goneList, readShared } from "../src/game/online/sharedWorld.ts";
import { parseMessage, presenceFromPlayer } from "../src/game/online/multiplayer.ts";
import type { GameState, PlayerState } from "../src/game/types.ts";

let failed = 0;
const check = (ok: boolean, name: string, extra?: unknown) => { if (!ok) { failed += 1; console.error(`FAIL ${name}`, extra ?? ""); } };
const base = createInitialState("knight", true, "pt", "guardian") as GameState;
const at = (level: number): PlayerState => ({ ...base.player, level, xp: 0, nextXp: 1000 });

// ---- finds
check(worthOf("spark_ring", 0.03) === "great" && worthOf("lantern_wand", 0.05) === "fine" && worthOf("cold_wax", 0.3) === null && worthOf("health_potion", 0.02) === null && worthOf("den_key", 0.07) === "fine", "only what is rare is celebrated");
celebrate("spark_ring", { x: 1, y: 1 }, true, undefined, 1000); celebrate("den_key", { x: 1, y: 1 }, false, undefined, 1100);
check(cardNow()?.itemId === "spark_ring" && wondersNow(1200).length === 2 && wondersNow(4500).length === 1 && wondersNow(9000).length === 0, "the greater find keeps the card, and the light goes out");

// ---- dungeons
const flood = (x: number, y: number, also: string[]) => { const seen = new Set<string>(); const open = [[x, y]]; while (open.length) { const [a, b] = open.pop()!; const key = `${a},${b}`; const tile = TILE_GRID[b]?.[a]; if (seen.has(key) || !tile || (!isWalkable(tile) && !also.includes(tile))) continue; seen.add(key); open.push([a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]); } return seen; };
check(CRAWL_LIST.length === 12 && new Set(CRAWL_LIST.map(({ level }) => level)).size === 12, "twelve dungeons, each for another level");
for (const def of CRAWL_LIST) {
  const inside = flood(def.inside.x, def.inside.y, ["crawl_gate"]);
  check(TILE_GRID[def.door.y][def.door.x] === "crawl_door" && flood(def.outside.x, def.outside.y, ["gate"]).size > 3000, `${def.id}: the door stands in the open land`);
  check(def.spawns.every(({ x, y }) => inside.has(`${x},${y}`) && getZoneAt(x, y) === def.id), `${def.id}: everybody can be reached`);
  check(def.spawns.length === 20 && def.spawns.slice(0, -1).every(({ uid }) => def.worth[uid] > 0) && def.champions.length === 2, `${def.id}: every guard counts, and two are champions`);
  const sources = Object.values(MONSTERS).filter(({ boss, drops }) => !boss && drops.some(({ itemId }) => itemId === def.keyId));
  check(sources.length >= 3 && sources.some(({ level }) => Math.abs(level - def.level) <= 4), `${def.id}: its key falls near its level`, sources.map(({ id }) => id));
  check(def.gear.length >= 9 && ITEMS[def.keyId].visual.shape === "key", `${def.id}: gear and key`);
  // From the door to the chest, whatever its rooms are called.
  let state: GameState = { ...base, player: { ...at(def.level), ...def.outside, inventory: [{ item: ITEMS[def.keyId], qty: 1 }] } };
  const went = enterCrawl(state, "pt", 1000, "run1");
  check(went.ok && roomNumber(went.state.player) === 1, `${def.id}: the key opens it`, went.message);
  state = went.state;
  const gate = def.gate;
  check(!gateIsOpen(state.player, gate) && inside.size > 500, `${def.id}: only the chamber is barred`);
  let player = state.player;
  for (const monster of state.monsters.filter(({ uid }) => uid.startsWith("crawl_"))) { player = recordCrawlKill(player, monster, 1, [], "pt").player; if (beaten(player) >= def.opensAt && player.run!.alive.length > 1) check(gateIsOpen(player, gate), `${def.id}: the bars open at ${def.opensAt}%`); }
  const out = openChest({ ...state, player }, "pt", () => 0.01);
  check(out.ok && getZoneAt(out.state.player.x, out.state.player.y) !== def.id, `${def.id}: the chest leads out`);
  if (def.treasure) check(out.message.includes(ITEMS[def.treasure].namePt) && ITEMS[def.treasure].gifts!.length >= 2, `${def.id}: a golden chest may hide its treasure`, out.message);
}
check(DEPTHS.every(({ id, level }) => CRAWLS[id].level === level) && new Set(DEPTHS.map(({ door }) => door.place)).size >= 6, "spread over the isles");

// ---- surprises
let found = 0; let n = 1; const random = () => { n = (Math.imul(n, 1664525) + 1013904223) >>> 0; return n / 4294967296; };
for (let i = 0; i < 20000; i += 1) if (surpriseOf(at(9), "living_lantern", random)) found += 1;
check(found > 45 && found < 120, "any creature may carry a surprise, seldom", found);
check(Array.from({ length: CHAMPION_AFTER }, (_, i) => champions("wolf", 1000 + i)).filter(Boolean).length === 1 && !champions("wolf", 2000), "after many of a kind a champion comes");

// ---- the day
const monday = new Date(2026, 0, 5, 10).getTime();
const DAY = 86_400_000;
let hero = openDay(at(9), monday);
check(hero.progress.daily!.tasks.length === 3 && openDay(hero, monday + 1000) === hero, "three tasks, once a day");
check(MONSTERS[openDay({ ...hero, level: 20 }, monday + 1000).progress.daily!.tasks[0].templateId!].level >= 15, "whoever has grown gets better prey");
const prey = hero.progress.daily!.tasks[0].templateId!;
let paid = 0;
for (let i = 0; i < 10; i += 1) { const step = recordKill(hero, prey, "pt"); hero = step.player; paid += step.xp; }
check(paid >= 100 && hero.progress.daily!.tasks[0].progress === 10, "killing them pays", paid);
const gathered = advanceDaily(hero, { kind: "gather", much: 40 }, "pt");
const keyId = dailyKey(gathered.player);
const all = advanceDaily(gathered.player, { kind: "kill", templateId: "wolf", mighty: true }, "pt");
check(all.player.inventory.some(({ item }) => item.id === keyId) && ITEMS[keyId].visual.shape === "key" && all.player.progress.daily!.n === 1, "all three bring a key", keyId);
check(openDay(all.player, monday + DAY).progress.daily!.tasks.every(({ progress }) => progress === 0), "a new day, new tasks");
const away = openDay(all.player, monday + 5 * DAY);
check(away.progress.daily!.more === 2, "missed days wait, two at most", away.progress.daily);
check(openDay(openDay(at(9), monday), monday + DAY).progress.daily!.more === 1, "an unfinished day is not lost");
check(JSON.stringify(sanitizeProgress(JSON.parse(JSON.stringify(away.progress))).daily) === JSON.stringify(away.progress.daily) && sanitizeDaily({ day: "x", tasks: [] }).daily === undefined && dayOf(monday) === "2026-01-05", "the day is saved");

// ---- rest
const slept = wakeUp({ ...at(9), progress: { ...at(9).progress, seenAt: monday } }, monday + 10 * 3_600_000);
check(slept.gained === Math.round(at(9).nextXp * 0.5) && wakeUp(slept.player, monday + 100 * 3_600_000).player.progress.rested === at(9).nextXp && wakeUp(at(9), monday).gained === 0, "rest gathers by the hour, up to a limit", slept.gained);
const spent = spendRest(slept.player, 100);
check(spent.bonus === 100 && spent.player.progress.rested === slept.gained - 100, "and goes with the kills");

// ---- the pace, and what is almost done
forgetHunt();
for (let i = 0; i <= 10; i += 1) noteKill(100, 10, monday + i * 30_000);
const rate = huntRate({ xp: 0, nextXp: 1000 }, monday + 300_000)!;
check(rate.xp === 13200 && rate.gold === 1320 && rate.toLevel === 5 && huntRate({ xp: 0, nextXp: 1000 }, monday + 900_000) === null, "experience by the hour", rate);
check(almostDone(goalsOf({ ...at(9), xp: 900 }, [], "pt"))?.id === "level" && almostDone(goalsOf(at(9), [], "pt")) === null, "the end of a level calls");

// ---- titles
check(titleOf(at(3)) === undefined && new Set(TITLES.map(({ id }) => id)).size === TITLES.length, "nobody begins with a title");
const wolfish: PlayerState = { ...at(9), progress: { ...at(9).progress, kills: { rat: 100, pack_mother: 1 } } };
check(titleOf(wolfish)?.id === "pack_mother" && titleOf({ ...wolfish, progress: { ...wolfish.progress, title: "hunter100" } })?.id === "hunter100" && !titleOf({ ...wolfish, progress: { ...wolfish.progress, title: "none" } }), "the greatest one won, or the chosen one");
const forged: PlayerState = { ...wolfish, progress: { ...wolfish.progress, forge: { [wolfish.equipment.shield!.id]: 6 } } };
const heard = parseMessage(JSON.stringify(presenceFromPlayer(forged, { id: "a", name: "Ana" })));
check(heard?.type === "presence" && heard.title === titleOf(forged)!.id && heard.shine === 6, "friends see title and forge", heard);

// ---- the great ones
for (const lord of WORLD_LORDS) {
  const born = INITIAL_SPAWNS.find(({ uid }) => uid === lord.uid)!;
  check(isWalkable(TILE_GRID[born.y][born.x]) && getZoneAt(born.x, born.y) === lord.place.replace("_land", "_three") && INITIAL_SPAWNS.every((other) => other === born || Math.max(Math.abs(other.x - born.x), Math.abs(other.y - born.y)) >= 4), `${lord.id} has room`);
}
const gone = goneList(new Map([["lord_vale", { at: 2 * 3_600_000, rare: false }], ["m1", { at: 2 * 3_600_000, rare: false }]]), 0);
const list = readShared({ type: "gone", list: gone }, "p", "a", 0);
check(list?.type === "gone" && list.list.length === 1 && list.list[0][0] === "lord_vale", "friends hear how long a great one sleeps", list);

if (failed > 0) { console.error(`${failed} failed`); process.exit(1); }
console.log("horizon: ok");
