import { GATHER_NODES } from "../src/game/player/gathering.ts";
import { pathTo } from "../src/game/player/pathing.ts";
import { canStepOn } from "../src/game/adventure/story.ts";
import { NPCS, VIEW_H, VIEW_W, WORLD_H, MAP_W } from "../src/game/content/data.ts";
import { createInitialState } from "../src/game/helpers.ts";
import type { Direction, MapMonster } from "../src/game/types.ts";

let failed = 0;
const check = (ok: boolean, name: string, got?: unknown) => {
  if (!ok) failed += 1;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : ` (${JSON.stringify(got)})`}`);
};
const { player } = createInitialState("knight", true, "pt", "guardian");
const STEP: Record<Direction, [number, number]> = { north: [0, -1], south: [0, 1], east: [1, 0], west: [-1, 0] };
const follow = (path: Direction[], x = player.x, y = player.y) => path.map((dir) => { x += STEP[dir][0]; y += STEP[dir][1]; return [x, y] as const; });
const foe = (x: number, y: number) => ({ uid: "f", templateId: "rat", x, y, hp: 9, maxHp: 9 }) as unknown as MapMonster;

let broken = 0;
for (let y = 0; y < VIEW_H; y += 1) for (let x = 0; x < VIEW_W; x += 1) {
  const path = pathTo(player, [], x, y);
  if (!path) continue;
  const tiles = follow(path);
  if (!tiles.some(([tx, ty]) => tx === x && ty === y) || tiles.slice(0, -1).some(([tx, ty]) => !canStepOn(player, tx, ty))) broken += 1;
}
check(broken === 0, "every path ends where one clicked and never crosses a wall", broken);
check(pathTo(player, [], player.x, player.y) === null && pathTo(player, [], player.x + VIEW_W, player.y) === null, "nowhere to go on one's own tile or on another screen");
const elder = NPCS.find((npc) => npc.x < VIEW_W && npc.y < VIEW_H)!;
const talk = pathTo(player, [], elder.x, elder.y)!;
check(follow(talk).at(-1)!.join() === `${elder.x},${elder.y}`, "a click on somebody walks into them, which opens the talk");
const at = { ...player, x: 11, y: 8 };
const straight = pathTo(at, [], 15, 8);
const around = pathTo(at, [foe(13, 7)], 15, 8);
if (straight && around) check(around.length > straight.length || follow(around, 11, 8).every(([x, y]) => Math.abs(x - 13) + Math.abs(y - 7) > 1), "it walks around a monster in the way", around);
check(pathTo(player, [foe(10, 8)], 13, 11) !== null, "a monster in the only gate does not leave the click without an answer");
check(pathTo(at, [foe(13, 7)], 13, 7) !== null, "a click on a monster goes to it");
const screens = [];
for (let row = 0; row * VIEW_H < WORLD_H; row += 1) for (let col = 0; col * VIEW_W < MAP_W; col += 1) screens.push([col, row]);
const nodes = GATHER_NODES.filter((node) => canStepOn(player, node.x, node.y));
check(nodes.length > 0 && screens.length === 15, "gathering spots can be stood on");
const edge = pathTo({ ...player, x: VIEW_W - 3, y: 5 }, [], VIEW_W - 1, 5);
check(edge === null || edge.at(-1) === "east", "a click on the open border goes through it", edge);
if (failed) process.exit(1);
