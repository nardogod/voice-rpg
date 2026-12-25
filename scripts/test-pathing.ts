import { GATHER_NODES } from "../src/game/player/gathering.ts";
import { pathTo } from "../src/game/player/pathing.ts";
import { canStepOn } from "../src/game/adventure/story.ts";
import { NPCS, VIEW_H, VIEW_W, at as spot, cameraAt } from "../src/game/content/data.ts";
import { createInitialState } from "../src/game/helpers.ts";
import { routeTo } from "../src/game/adventure/guide.ts";
import type { Direction, MapMonster } from "../src/game/types.ts";

let failed = 0;
const check = (ok: boolean, name: string, got?: unknown) => {
  if (!ok) failed += 1;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : ` (${JSON.stringify(got)})`}`);
};
const { player } = createInitialState("knight", true, "pt", "guardian");
const STEP: Record<Direction, [number, number]> = { north: [0, -1], south: [0, 1], east: [1, 0], west: [-1, 0] };
const follow = (path: Direction[], x = player.x, y = player.y) => path.map((dir) => { x += STEP[dir][0]; y += STEP[dir][1]; return [x, y] as const; });
const v = (x: number, y: number) => { const { x: vx, y: vy } = spot("vale", x, y); return [vx, vy] as const; };
const foe = (x: number, y: number) => ({ uid: "f", templateId: "rat", ...spot("vale", x, y), hp: 9, maxHp: 9 }) as unknown as MapMonster;

let broken = 0;
const view = cameraAt(player.x, player.y);
for (let y = Math.ceil(view.y); y < view.y + VIEW_H; y += 1) for (let x = Math.ceil(view.x); x < view.x + VIEW_W; x += 1) {
  const path = pathTo(player, [], x, y);
  if (!path) continue;
  const tiles = follow(path);
  if (!tiles.some(([tx, ty]) => tx === x && ty === y) || tiles.slice(0, -1).some(([tx, ty]) => !canStepOn(player, tx, ty))) broken += 1;
}
check(broken === 0, "every path ends where one clicked and never crosses a wall", broken);
check(pathTo(player, [], player.x, player.y) === null && pathTo(player, [], player.x + VIEW_W, player.y) === null, "nowhere to go on one's own tile or out of the picture");
const elder = NPCS[0];
const talk = pathTo(player, [], elder.x, elder.y)!;
check(follow(talk).at(-1)!.join() === `${elder.x},${elder.y}`, "a click on somebody walks into them, which opens the talk");
const at = { ...player, ...spot("vale", 11, 17) };
const straight = pathTo(at, [], ...v(15, 17));
const around = pathTo(at, [foe(13, 17)], ...v(15, 17));
check(Boolean(straight && around) && follow(around!, at.x, at.y).every(([x, y]) => x !== v(13, 17)[0] || y !== v(13, 17)[1]), "it walks around a monster in the way", around);
check(pathTo({ ...player, ...spot("vale", 32, 2) }, [foe(31, 0), foe(32, 0), foe(33, 0)].map((m, i) => ({ ...m, uid: `g${i}` })), spot("vale", 32, 0).x, spot("vale", 32, 0).y - 3) !== null, "a monster in the only gate does not leave the click without an answer");
check(pathTo(at, [foe(13, 17)], ...v(13, 17)) !== null, "a click on a monster goes to it");
const nodes = GATHER_NODES.filter((node) => canStepOn(player, node.x, node.y));
check(nodes.length > 0, "gathering spots can be stood on");
const goal = spot("mirage", 12, 7);
const trek = routeTo(player, [goal]);
check(trek !== null && trek.length > 60 && trek.at(-1)!.x === goal.x, "there is a way from the village to Mirage, by ship", trek?.length);
const deep = spot("pyramid1", 15, 7);
check(routeTo(player, [deep])?.at(-1)!.y === deep.y, "a route goes down the stairs");
check(routeTo(player, [spot("pyramid3", 8, 5)]) === null, "and not through a stone door");
if (failed) process.exit(1);
