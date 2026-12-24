import { EXITS, GATHER_SPOTS, INITIAL_SPAWNS, NPCS, MAP_H, MAP_W, WORLD_H, TILE_GRID, VIEW_H, VIEW_W } from "../src/game/content/data.ts";
import { chebyshev, findKiteStep, stepMonsterToward } from "../src/game/combat/combat.ts";
import { createInitialState, getZoneAt, isWalkable, sameScreen } from "../src/game/helpers.ts";
import type { MapMonster } from "../src/game/types.ts";
import { WANDER_TICK_MS, wanderMonsters } from "../src/game/combat/wander.ts";
import { parseMessage } from "../src/game/online/multiplayer.ts";

let failed = 0;
function assert(ok: boolean, describe: string, detail?: unknown) {
  if (ok) return console.log(`PASS  ${describe}`);
  failed += 1;
  console.error(`FAIL  ${describe}`, detail === undefined ? "" : JSON.stringify(detail));
}
const open = (x: number, y: number) => x >= 0 && y >= 0 && x < MAP_W && y < WORLD_H && (isWalkable(TILE_GRID[y][x]) || TILE_GRID[y][x] === "gate");

assert(TILE_GRID.length === MAP_H && MAP_H > WORLD_H && TILE_GRID.every((row) => row.length === MAP_W), "the world grid is complete");

const { player } = createInitialState("knight", true, "pt", "guardian");
const seen = new Set([`${player.x},${player.y}`]);
const queue = [[player.x, player.y]];
while (queue.length > 0) {
  const [x, y] = queue.pop()!;
  for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
    if (!open(nx, ny) || seen.has(`${nx},${ny}`)) continue;
    seen.add(`${nx},${ny}`);
    queue.push([nx, ny]);
  }
}
const lost = INITIAL_SPAWNS.filter((spawn) => !seen.has(`${spawn.x},${spawn.y}`));
assert(lost.length === 0, "every monster can be reached on foot from the village", lost);
const trapped: string[] = [];
for (let y = 0; y < MAP_H; y += 1) for (let x = 0; x < MAP_W; x += 1) if (open(x, y) && !seen.has(`${x},${y}`)) trapped.push(`${x},${y}`);
assert(trapped.length === 0, "no pocket of ground is cut off", trapped);

const crossings = [...seen].map((key) => key.split(",").map(Number)).filter(([x, y]) =>
  [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]].some(([nx, ny]) => open(nx, ny) && !sameScreen(x, y, nx, ny)),
);
assert(crossings.length === 64 && EXITS.length === 32, "sixteen ways between screens, two tiles wide, seen from both sides", [crossings.length, EXITS.length]);
const locked = new Set([`${player.x},${player.y}`]);
const walk = [[player.x, player.y]];
while (walk.length > 0) {
  const [x, y] = walk.pop()!;
  for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
    if (!open(nx, ny) || TILE_GRID[ny][nx] === "gate" || locked.has(`${nx},${ny}`)) continue;
    locked.add(`${nx},${ny}`);
    walk.push([nx, ny]);
  }
}
const inside = INITIAL_SPAWNS.filter((spawn) => !locked.has(`${spawn.x},${spawn.y}`)).map((spawn) => getZoneAt(spawn.x, spawn.y));
assert(inside.length > 0 && inside.every((zone) => zone === "fortress" || zone === "lair"), "the gate shuts off the fortress and the lair, and nothing else", inside);
assert(NPCS.every((npc) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => locked.has(`${npc.x + dx},${npc.y + dy}`))), "everybody can be reached without the gate key");
assert(GATHER_SPOTS.every((spot) => seen.has(`${spot.x},${spot.y}`)), "everything on the ground can be reached", GATHER_SPOTS.filter((spot) => !seen.has(`${spot.x},${spot.y}`)));
const camped = INITIAL_SPAWNS.filter((spawn) => crossings.some(([x, y]) => chebyshev(x, y, spawn.x, spawn.y) < (spawn.templateId === "rat" ? 2 : 3)));
assert(camped.length === 0, "no monster waits right behind an exit", camped);
assert(new Set(INITIAL_SPAWNS.map((spawn) => spawn.uid)).size === INITIAL_SPAWNS.length, "monster ids are unique");

assert(getZoneAt(5, 8) === "village" && getZoneAt(5, 20) === "forest" && getZoneAt(20, 8) === "mine", "zones do not leak between screens");
assert(getZoneAt(3, 3) === "caves" && getZoneAt(10, 4) === "meadows" && getZoneAt(15, 5) === "havoc", "the first map keeps its zones");

const wolf = { uid: "w", templateId: "wolf", x: 10, y: 10, hp: 9, maxHp: 9 };
const kite = findKiteStep({ ...player, x: 10, y: 11 }, wolf, [wolf]);
assert(kite === null || kite.y < VIEW_H, "kiting stays on the screen", kite);
const chaser = stepMonsterToward({ ...wolf, x: VIEW_W - 1, y: 5 }, { ...player, x: VIEW_W + 1, y: 5 }, []);
assert(chaser.x === VIEW_W - 1, "monsters do not follow onto the next screen", chaser);

const chat = (x: number, y: number) => parseMessage(JSON.stringify({ type: "chat", packetId: "p", id: "a", name: "A", text: "oi", x, y, updatedAt: 1 }));
assert(chat(30, 5) !== null && chat(5, 20) !== null && chat(MAP_W, 5) === null, "other players are accepted on every screen");

// Strolling
const spawned: MapMonster[] = INITIAL_SPAWNS.map((spawn) => ({ ...spawn, hp: 9, maxHp: 9 }));
const away = { x: 5, y: 8 };
let strolling = spawned;
const visited = new Map(spawned.map((monster) => [monster.uid, new Set<string>()]));
let problem = "";
for (let tick = 0; tick < 1200; tick += 1) {
  const before = strolling;
  strolling = wanderMonsters(before, { now: tick * WANDER_TICK_MS, player: away, others: [], held: new Set() });
  strolling.forEach((monster, i) => {
    const spawn = INITIAL_SPAWNS[i];
    visited.get(monster.uid)!.add(`${monster.x},${monster.y}`);
    if (Math.abs(monster.x - before[i].x) + Math.abs(monster.y - before[i].y) > 1) problem = `${monster.uid} jumped`;
    if (!open(monster.x, monster.y) || chebyshev(monster.x, monster.y, spawn.x, spawn.y) > 2) problem = `${monster.uid} left its ground`;
    if (getZoneAt(monster.x, monster.y) !== getZoneAt(spawn.x, spawn.y)) problem = `${monster.uid} changed zone`;
  });
  if (new Set(strolling.map((monster) => `${monster.x},${monster.y}`)).size < strolling.length) problem = "two monsters share a tile";
}
assert(problem === "", "monsters stroll one tile at a time on their own ground", problem);
assert([...visited.values()].filter((tiles) => tiles.size > 1).length >= spawned.length - 2, "monsters really walk around", [...visited].map(([uid, tiles]) => [uid, tiles.size]));
const settle = (monsters: MapMonster[]) => {
  for (let tick = 0; tick < 60; tick += 1) monsters = wanderMonsters(monsters, { now: 9e6 + tick * WANDER_TICK_MS, player: away, others: [], held: new Set() });
  return monsters.map(({ uid, x, y }) => `${uid}:${x},${y}`).join();
};
assert(settle(spawned) === settle(strolling), "every player ends up seeing the monsters on the same tiles", settle(spawned).split(",").filter((part, i) => part !== settle(strolling).split(",")[i]));
const near = { x: strolling[0].x + 2, y: strolling[0].y };
const still = Array.from({ length: 60 }, (_, tick) => wanderMonsters(strolling, { now: tick * WANDER_TICK_MS, player: near, others: [], held: new Set([strolling[1].uid]) }));
assert(still.every((list) => list[0] === strolling[0] && list[1] === strolling[1]), "monsters stand still near the player and in fights");

if (failed > 0) {
  console.error(`\n${failed} world test(s) failed`);
  process.exit(1);
}
console.log("\nAll world tests passed");
