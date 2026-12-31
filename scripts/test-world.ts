import { YARD_STEP } from "../src/game/player/training";
import { SHOPS } from "../src/game/content/shops.ts";
import { DEEP_Y, FLOORS, GATHER_SPOTS, INITIAL_SPAWNS, tombAt, NPCS, MAP_H, MAP_W, REGIONS, WORLD_H, TILE_GRID, VIEW_H, VIEW_W, at, cameraAt, isKeep, isTurned, turnSpot, inSight, isWild, sizeOf, stairsAt } from "../src/game/content/data.ts";
import { ISLES } from "../src/game/adventure/home.ts";
import { RIFTS } from "../src/game/content/mysteries.ts";
import { GATHER_NODES } from "../src/game/player/gathering.ts";
import { chebyshev } from "../src/game/combat/combat.ts";
import { createInitialState } from "./kitted.ts";
import { getZoneAt, isCityZone, isWalkable } from "../src/game/helpers.ts";
import type { MapMonster } from "../src/game/types.ts";
import { WANDER_TICK_MS, wanderMonsters } from "../src/game/combat/wander.ts";
import { parseMessage } from "../src/game/online/multiplayer.ts";

let failed = 0;
function assert(ok: boolean, describe: string, detail?: unknown) {
  if (ok) return console.log(`PASS  ${describe}`);
  failed += 1;
  console.error(`FAIL  ${describe}`, detail === undefined ? "" : JSON.stringify(detail));
}
const inRooms = (y: number) => (y >= WORLD_H && y < DEEP_Y) || isKeep(y);
const open = (x: number, y: number) => x >= 0 && y >= 0 && x < MAP_W && y < MAP_H && !inRooms(y) && (isWalkable(TILE_GRID[y][x]) || ["gate", "stone_door"].includes(TILE_GRID[y][x]));
/** Everything that can be walked to from the village, stairs included. */
function walkAll(shut: string[]): Set<string> {
  const starts = [player, ...ISLES.map(({ pier }) => pier), YARD_STEP, ...(shut.length > 0 ? [] : [turnSpot(RIFTS[0].x - 1, RIFTS[0].y)])];
  const seen = new Set(starts.map(({ x, y }) => `${x},${y}`));
  const queue = starts.map(({ x, y }) => [x, y]);
  while (queue.length > 0) {
    const [x, y] = queue.pop()!;
    const stairs = stairsAt(x, y);
    for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1], ...(stairs ? [[stairs.x, stairs.y]] : [])]) {
      if (!open(nx, ny) || shut.includes(TILE_GRID[ny][nx]) || seen.has(`${nx},${ny}`)) continue;
      seen.add(`${nx},${ny}`);
      queue.push([nx, ny]);
    }
  }
  return seen;
}
const { player } = createInitialState("knight", true, "pt", "guardian");
assert(TILE_GRID.length === MAP_H && MAP_H > WORLD_H && TILE_GRID.every((row) => row.length === MAP_W), "the world grid is complete");

const seen = walkAll([]);
const lost = INITIAL_SPAWNS.filter((spawn) => !seen.has(`${spawn.x},${spawn.y}`));
assert(lost.length === 0, "every monster can be reached from the piers and the throne", lost.slice(0, 6));
const trapped: string[] = [];
for (let y = 0; y < MAP_H; y += 1) for (let x = 0; x < MAP_W; x += 1) if (open(x, y) && !seen.has(`${x},${y}`)) trapped.push(`${x},${y}`);
assert(trapped.length === 0, "no pocket of ground is cut off", trapped.slice(0, 12));

const locked = walkAll(["gate"]);
const inside = INITIAL_SPAWNS.filter((spawn) => !isTurned(spawn.y) && !locked.has(`${spawn.x},${spawn.y}`)).map((spawn) => getZoneAt(spawn.x, spawn.y));
assert(inside.length > 0 && inside.every((zone) => zone === "fortress" || zone === "lair"), "the gate shuts off the fortress and the lair, and nothing else", inside);
assert(NPCS.filter((npc) => npc.id !== "menina").every((npc) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => locked.has(`${npc.x + dx},${npc.y + dy}`))), "everybody can be reached without the gate key");
const BUILT = new Set(["inn", "temple", "keep", "smithy", "barn", "house", "merchant", "tent"]);
const keepers = NPCS.filter((npc) => SHOPS[npc.id]);
assert(keepers.length === 11 && new Set(keepers.map((npc) => SHOPS[npc.id]!.service)).size === 11 && keepers.every((npc) => BUILT.has(TILE_GRID[npc.y - 1][npc.x])), "each shopkeeper stands right before a building of the city", keepers.filter((npc) => !BUILT.has(TILE_GRID[npc.y - 1][npc.x])).map((npc) => npc.id));
assert(GATHER_SPOTS.every((spot) => seen.has(`${spot.x},${spot.y}`)), "everything on the ground can be reached", GATHER_SPOTS.filter((spot) => !seen.has(`${spot.x},${spot.y}`)));
assert(GATHER_NODES.every((node) => [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => seen.has(`${node.x + dx},${node.y + dy}`))), "every vein, log and plant can be reached");
const sealed = walkAll(["stone_door"]);
const behind = INITIAL_SPAWNS.filter((spawn) => !isTurned(spawn.y) && !tombAt(spawn.x, spawn.y) && !sealed.has(`${spawn.x},${spawn.y}`)).map((spawn) => spawn.uid);
assert(behind.length === 6 && behind.includes("boss5") && behind.includes("h13"), "the stone doors hide the bull and the last room of the ruins, and nothing else", behind);
const stairs: { x: number; y: number }[] = [];
for (let y = 0; y < MAP_H; y += 1) for (let x = 0; x < MAP_W; x += 1) if (/^stairs/.test(TILE_GRID[y][x])) stairs.push({ x, y });
assert(stairs.length === 48 + 2 * 39 + 2 * 9 && stairs.every(({ x, y }) => { const end = stairsAt(x, y); return end !== null && isWalkable(TILE_GRID[end.y][end.x]) && stairsAt(end.x, end.y) === null; }), "every stair leads to open floor", stairs.filter(({ x, y }) => !stairsAt(x, y)));
const camped = INITIAL_SPAWNS.filter((spawn) => stairs.some(({ x, y }) => { const end = stairsAt(x, y)!; return chebyshev(end.x, end.y, spawn.x, spawn.y) < 3; }));
assert(camped.length === 0, "no monster waits at the foot of the stairs", camped);
assert(INITIAL_SPAWNS.every((spawn) => !isCityZone(spawn.x, spawn.y)), "no monster is born in a city");
assert(INITIAL_SPAWNS.filter((spawn) => spawn.uid.startsWith("wild_")).length >= 140 && INITIAL_SPAWNS.filter((spawn) => spawn.uid.startsWith("wild_")).every((spawn) => isWild(spawn.x, spawn.y)), "the open land has life of its own", INITIAL_SPAWNS.filter((spawn) => spawn.uid.startsWith("wild_")).length);
assert(new Set(INITIAL_SPAWNS.map((spawn) => spawn.uid)).size === INITIAL_SPAWNS.length, "monster ids are unique");

const boxes = [...REGIONS, ...FLOORS].map((place) => ({ ...place, ...sizeOf(place.id) }));
assert(boxes.every((a, i) => boxes.every((b, j) => i === j || a.x >= b.x + b.w || b.x >= a.x + a.w || a.y >= b.y + b.h || b.y >= a.y + a.h)), "no place lies on another");
assert(FLOORS.every((a) => FLOORS.every((b) => { const [p, q] = [{ ...a, ...sizeOf(a.id) }, { ...b, ...sizeOf(b.id) }]; return a === b || p.x >= q.x + q.w + 9 || q.x >= p.x + p.w + 9 || p.y >= q.y + q.h + 6 || q.y >= p.y + p.h + 6; })), "no floor can be seen from another");

assert(inSight(40, 40, 51, 50) && !inSight(40, 40, 53, 40) && !inSight(40, 40, 40, 51) && !inSight(17, WORLD_H + 5, 18, WORLD_H + 5) && inSight(0, WORLD_H + 1, 17, WORLD_H + 11), "one sees what is near, and a whole dungeon room");
const middle = cameraAt(70, 60);
assert(middle.x + VIEW_W / 2 === 70.5 && middle.y + VIEW_H / 2 === 60.5 && cameraAt(1, 1).x === 0 && cameraAt(MAP_W - 1, WORLD_H - 1).y === WORLD_H - VIEW_H, "the camera follows, and stops at the coast");
assert([[3, 4], [100, 90]].every(([x, y]) => { const there = turnSpot(x, y); const back = turnSpot(there.x, there.y); return isTurned(there.y) && back.x === x && back.y === y; }) && !inSight(50, WORLD_H - 1, 50, WORLD_H + 1), "the other side is the same place, there and back");
const room = cameraAt(20, WORLD_H + 3);
assert(room.x === 18 && room.y === WORLD_H, "it stands still in a dungeon room");

const chat = (x: number, y: number) => parseMessage(JSON.stringify({ type: "chat", packetId: "p", id: "a", name: "A", text: "oi", x, y, updatedAt: 1 }));
assert(chat(30, 5) !== null && chat(5, MAP_H - 1) !== null && chat(MAP_W, 5) === null, "other players are accepted everywhere");

// Strolling
const spawned: MapMonster[] = INITIAL_SPAWNS.map((spawn) => ({ ...spawn, hp: 9, maxHp: 9 }));
const away = at("forest", 9, 4);
let strolling = spawned;
const visited = new Map(spawned.map((monster) => [monster.uid, new Set<string>()]));
let problem = "";
for (let tick = 0; tick < 1200; tick += 1) {
  const before = strolling;
  strolling = wanderMonsters(before, { now: tick * WANDER_TICK_MS, player: away, others: [], held: new Set() });
  strolling.forEach((monster, i) => {
    const spawn = INITIAL_SPAWNS[i];
    visited.get(monster.uid)!.add(`${monster.x},${monster.y}`);
    if (chebyshev(before[i].x, before[i].y, away.x, away.y) <= 24 && Math.abs(monster.x - before[i].x) + Math.abs(monster.y - before[i].y) > 1) problem = `${monster.uid} jumped`;
    if (!open(monster.x, monster.y) || chebyshev(monster.x, monster.y, spawn.x, spawn.y) > 2) problem = `${monster.uid} left its ground`;
    if (getZoneAt(monster.x, monster.y) !== getZoneAt(spawn.x, spawn.y)) problem = `${monster.uid} changed zone`;
  });
  if (new Set(strolling.map((monster) => `${monster.x},${monster.y}`)).size < strolling.length) problem = "two monsters share a tile";
}
assert(problem === "", "monsters stroll one tile at a time on their own ground", problem);
const around = (uid: string) => { const spawn = INITIAL_SPAWNS.find((entry) => entry.uid === uid)!; return chebyshev(spawn.x, spawn.y, away.x, away.y) <= 22; };
const walkers = [...visited].filter(([uid]) => around(uid));
assert(walkers.length >= 12 && walkers.filter(([, tiles]) => tiles.size > 1).length >= walkers.length - 2, "monsters really walk around", [...visited].map(([uid, tiles]) => [uid, tiles.size]));
const settle = (monsters: MapMonster[]) => {
  for (let tick = 0; tick < 60; tick += 1) monsters = wanderMonsters(monsters, { now: 9e6 + tick * WANDER_TICK_MS, player: away, others: [], held: new Set() });
  return monsters.filter(({ uid }) => around(uid)).map(({ uid, x, y }) => `${uid}:${x},${y}`).join();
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
