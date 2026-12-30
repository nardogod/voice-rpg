import { hero } from "./balance-sim.ts";
import { dressedFor, duel } from "./battle-sim.ts";
import { canStepOn, QUESTS, QUEST_ITEMS } from "../src/game/adventure/story.ts";
import { guideWay } from "../src/game/adventure/guide.ts";
import { GATHER_SPOTS, INITIAL_SPAWNS, MONSTERS, NPCS, at } from "../src/game/content/data.ts";
import { SURGE_QUESTS, surgeQuestId } from "../src/game/content/surges.ts";
import { stairsAt } from "../src/game/content/world.ts";
import { BRANCHES } from "../src/game/content/data.ts";
import { TRAIL_NAMES } from "../src/game/player/calling.ts";
import type { BranchId, PlayerState } from "../src/game/types.ts";

/** What is asked of somebody at level ten can be done where they are: on foot, on the first isle, by any calling. */
let failed = 0;
const check = (ok: boolean, name: string, got?: unknown) => { if (!ok) failed += 1; console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : ` (${JSON.stringify(got)?.slice(0, 600)})`}`); };
const start = at("vale", 31, 26);
const walker = { ...hero("guardian", 10, ...dressedFor("guardian", 10)), ...start };
const steps = new Map<string, number>([[`${start.x},${start.y}`, 0]]);
const queue = [start];
for (let i = 0; i < queue.length; i += 1) {
  const { x, y } = queue[i];
  const d = steps.get(`${x},${y}`)!;
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const next = { x: x + dx, y: y + dy };
    if (steps.has(`${next.x},${next.y}`) || !canStepOn(walker, next.x, next.y)) continue;
    steps.set(`${next.x},${next.y}`, d + 1);
    const to = stairsAt(next.x, next.y);
    if (!to) queue.push(next);
    else if (!steps.has(`${to.x},${to.y}`)) { steps.set(`${to.x},${to.y}`, d + 1); queue.push({ x: to.x, y: to.y }); }
  }
}
const far = ({ x, y }: { x: number; y: number }) => Math.min(...[[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => steps.get(`${x + dx},${y + dy}`) ?? Infinity));
const prey = (id: string) => INITIAL_SPAWNS.filter((spawn) => spawn.templateId === id && far(spawn) < Infinity);

const ALL = Object.keys(BRANCHES) as BranchId[];
for (const branch of ALL) {
  const quest = SURGE_QUESTS.find(({ id }) => id === surgeQuestId(branch, 1))!;
  const [[item, need]] = Object.entries(quest.items);
  const from = QUEST_ITEMS[item].from!.monsters;
  const there = from.flatMap(prey);
  check(there.length >= 5 && from.some((id) => MONSTERS[id].level <= 7 && prey(id).length >= 4), `${branch}: the prey of the first great quest is on the first isle, and enough of it`, [from, there.length]);
  check(Math.min(...there.map(far)) <= 140, `${branch}: and not at the end of the world`, Math.min(...there.map(far)));
  // As the dots lead: from the fountain, with the quest taken.
  const base = hero(branch, 10, ...dressedFor(branch, 10));
  const player = { ...base, ...start, progress: { ...base.progress, follow: quest.id, story: { ...base.progress.story, [quest.id]: "active" as const } } } as PlayerState;
  let way = null;
  for (let i = 0; i < 4000 && !way; i += 1) way = guideWay(player, INITIAL_SPAWNS.map((spawn) => ({ ...spawn, hp: 1, maxHp: 1 })) as never, branch, i);
  check(Boolean(way) && far(way!.target) < Infinity && way!.all!.length === way!.steps && way!.all!.slice(1).every((spot, i) => { const was = way!.all![i]; return Math.abs(spot.x - was.x) + Math.abs(spot.y - was.y) === 1 || Boolean(stairsAt(was.x, was.y)); }), `${branch}: the dots lead there without a ship`, way && [way.target, way.steps]);
  // And it can be done alone, with what somebody of the level wears.
  for (const trail of TRAIL_NAMES[branch].en.map((_, i) => i)) for (const id of [from.find((beast) => MONSTERS[beast].level <= 7)!]) { let won = 0; for (let seed = 1; seed <= 4; seed += 1) won += Number(duel(branch, [trail], 10, [id], seed, { dress: dressedFor(branch, 10), clever: true, limit: 90, potions: 1 }).won); check(won === 4, `${branch}, ${TRAIL_NAMES[branch].en[trail]}: a ${MONSTERS[id].name} is no trouble alone`, won); }
  void need;
}
// The rest of what is offered up to there.
const near = QUESTS.filter((quest) => quest.level <= 9 && !quest.surge && !quest.secret && far(NPCS.find(({ id }) => id === quest.giver)!) < Infinity);
const lost = near.filter((quest) => Object.keys(quest.items).some((item) => { const { from } = QUEST_ITEMS[item]; const spots = GATHER_SPOTS.filter((spot) => spot.itemId === item); return !spots.some((spot) => far(spot) < Infinity) && !(from?.monsters.some((id) => prey(id).length > 0) ?? false); }));
console.log("      asks for more than the first isle has:", lost.map(({ id, level }) => `${id} (${level})`).join(", ") || "none");
check(near.length > 5 && lost.length === 0, "nobody of the first city sends a beginner over the sea", lost.map(({ id }) => id));
if (failed > 0) { console.error(`\n${failed} near-home tests failed`); process.exit(1); }
console.log("\nAll near-home tests passed");
