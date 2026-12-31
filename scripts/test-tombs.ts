import { FAR_THINGS, STONE_DOORS, COFFERS, TOMB_HOARDS } from "../src/game/content/mysteries.ts";
import { SWARM, TOMBS, TOMB_BANDS, TOMB_BEASTS, TOMB_FLOORS, TOMB_IDS, TOMB_LORDS, TOMB_MOUTHS, TOMB_WRITINGS } from "../src/game/content/tombs.ts";
import { INITIAL_SPAWNS, ITEMS, MONSTERS, NPCS, TILE_GRID, at, stairsAt, tombAt, zoneAt } from "../src/game/content/data.ts";
import { doorTale, isSolved, isSpent, sanitizeSecrets, thingAt, touch } from "../src/game/adventure/mysteries.ts";
import { blockedBy, canStepOn, QUESTS, QUEST_ITEMS } from "../src/game/adventure/story.ts";
import { sanitizeProgress } from "../src/game/player/progress.ts";
import { isWalkable, placeName } from "../src/game/helpers.ts";
import { trackOf, wayToQuest } from "../src/game/adventure/guide.ts";
import { hero } from "./balance-sim.ts";
import type { PlayerState } from "../src/game/types.ts";

/** The Necropolis: seven floors of one pyramid, two lesser ones, and doors that open from far away. */
let failed = 0;
const check = (ok: boolean, name: string, got?: unknown) => { if (!ok) failed += 1; console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : ` (${JSON.stringify(got)?.slice(0, 500)})`}`); };
const beside = (player: PlayerState, spot: { x: number; y: number }): PlayerState => { const [i, j] = [[0, 1], [1, 0], [-1, 0], [0, -1]].find(([dx, dy]) => isWalkable(TILE_GRID[spot.y + dy][spot.x + dx]))!; return { ...player, x: spot.x + i, y: spot.y + j }; };
const start = hero("guardian", 45, 2, true);
const doorOf = (mystery: string) => STONE_DOORS.find((door) => door.mystery === mystery)!;
const thing = (id: string) => FAR_THINGS.find((entry) => entry.id === id)!;

// Every floor can be walked from end to end, with no key but the feet, up to the doors.
const reach = (from: { x: number; y: number }, player: PlayerState) => {
  const seen = new Set([`${from.x},${from.y}`]);
  const queue = [from];
  while (queue.length > 0) { const { x, y } = queue.pop()!; for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const key = `${x + i},${y + j}`; if (!seen.has(key) && canStepOn(player, x + i, y + j)) { seen.add(key); if (!TILE_GRID[y + j][x + i].startsWith("stairs")) queue.push({ x: x + i, y: y + j }); } } }
  return seen;
};
for (const id of TOMB_IDS) {
  const floor = TOMB_FLOORS[id];
  const foot = at(id, floor.back[0], floor.back[1] + 1);
  const seen = reach(foot, start);
  const folk = INITIAL_SPAWNS.filter((beast) => tombAt(beast.x, beast.y) === id);
  check(seen.size > 600 && folk.every((beast) => seen.has(`${beast.x},${beast.y}`)) && [...floor.chests, ...(floor.great ? [floor.great] : [])].every((spot) => { const { x, y } = at(id, ...spot); return seen.has(`${x},${y + 1}`); }), `${id}: wide, and everybody in it can be met`, [seen.size, folk.length]);
  check(folk.length >= 20, `${id}: enough to hunt (${folk.length})`);
  const doored = floor.on.map((spot) => ({ stair: at(id, ...spot), door: STONE_DOORS.find((door) => door.x === at(id, ...spot).x && door.y === at(id, ...spot).y + 2) }));
  check(doored.every(({ stair, door }) => seen.has(`${stair.x},${stair.y}`) === !door), `${id}: a way on is open, or it has a door`);
}
check(TOMB_MOUTHS.every(({ to, x, y }) => { const mouth = at("necropolis", x, y); const land = stairsAt(mouth.x, mouth.y)!; const back = at(to, ...TOMB_FLOORS[to].back); return tombAt(land.x, land.y) === to && stairsAt(back.x, back.y)!.y === mouth.y + 1; }), "each mouth leads in, and out again");
const road = reach(at("dock_mirage", 8, 3), start);
check([at("necropolis", 16, 14), at("necropolis", 6, 23), at("necropolis", 26, 23)].every(({ x, y }) => road.has(`${x},${y}`)) && !road.has(`${doorOf("queens").x},${doorOf("queens").y}`), "from the pier one walks to all three, and two are shut");
const depth = (id: (typeof TOMB_IDS)[number]) => { const kinds = [...new Set(TOMB_BANDS[id].flatMap(([names]) => names.split(" ")))]; return kinds.reduce((sum, kind) => sum + MONSTERS[kind].level, 0) / kinds.length; };
check(depth("tomb") < depth("tombup1") && depth("tombup1") < depth("tombup2") && depth("tombup2") < depth("tombup3") && depth("tomb") < depth("tombdn1") && depth("tombdn1") < depth("tombdn2") && depth("tombdn2") < depth("tombdn3"), "each floor is harder than the one before, up and down");
check(Math.min(...TOMB_BEASTS.map(({ level }) => level)) >= 20 && TOMB_BEASTS.every(({ id }) => INITIAL_SPAWNS.some((beast) => beast.templateId === id)), "nobody under level twenty, and nobody left out");
check(TOMB_LORDS.every(({ id, zone }) => { const born = INITIAL_SPAWNS.filter((beast) => beast.templateId === id); return born.length === 1 && zoneAt(born[0].x, born[0].y) === zone; }), "one owner for each of the four");

// The doors.
check(["light", "water", "scale", "queens", "scarabs"].every((mystery) => { const { x, y } = doorOf(mystery); return TILE_GRID[y][x] === "stone_door" && !canStepOn({ ...start, x, y: y + 1 }, x, y) && canStepOn({ ...start, x, y: y - 1 }, x, y) && blockedBy({ ...start, x, y: y + 1 }, x, y, "pt") === doorTale(start, mystery as "light", "pt"); }), "five doors are shut from outside, say what they wait for, and let anybody out");
check(FAR_THINGS.every((entry) => thingAt(entry.x, entry.y) === entry && TILE_GRID[entry.y][entry.x] === "lever" && !zoneAt(entry.x, entry.y).startsWith("tomb")), "what opens them stands where it should");
let player = start;
for (const id of ["mirror_canyon", "mirror_oasis"]) player = touch(beside(player, thing(id)), "pt").player;
check(!isSolved(player, "light") && doorTale(player, "light", "pt").includes("(2/3)"), "two mirrors are not enough");
const third = touch(beside(player, thing("mirror_ruins")), "pt");
check(third.solved === true && isSolved(third.player, "light") && !touch(third.player, "pt").ok, "three are", third.message);
player = touch(beside(third.player, thing("sluice")), "pt").player;
check(isSolved(player, "water"), "the sluice under the oasis opens the water");
check(!touch(beside(player, thing("scale")), "pt").ok && touch(beside(player, thing("scale")), "pt").message.includes("Falta a pluma"), "the scales want two things");
player = touch(beside(player, thing("feather")), "pt").player;
check(!touch(beside(player, thing("scale")), "pt").ok, "and the feather alone is not enough");
const slain = { ...player, progress: { ...player.progress, kills: { ...player.progress.kills, pharaoh_name: 1 } } };
player = touch(beside(slain, thing("scale")), "pt").player;
check(isSolved(player, "scale"), "with the heart it is");
check(!isSolved(player, "scarabs") && isSolved({ ...player, progress: { ...player.progress, kills: { gold_scarab: 60, black_scarab: SWARM.need - 60 } } }, "scarabs"), "a hundred scarabs, of either colour");
check(isSolved({ ...player, progress: { ...player.progress, secrets: ["anselmo", "betina", "caio", "dora"].map((id) => `gave:${id}`) } }, "queens"), "the queens wait for the four altars");
const kept = sanitizeProgress(JSON.parse(JSON.stringify({ ...player.progress, coffers: { coffer_tomb_1: 5, coffer_tombup3_9: 1, nonsense_1: 2 } })));
check(isSolved({ ...player, progress: kept }, "light") && isSolved({ ...player, progress: kept }, "scale") && kept.coffers?.coffer_tomb_1 === 5 && kept.coffers.coffer_tombup3_9 === 1 && !("nonsense_1" in kept.coffers) && sanitizeSecrets(["far:everything"]).length === 0, "a save keeps the doors open and the chests counted", kept.coffers);
check([...new Set(COFFERS.map(({ id }) => id))].length === COFFERS.length && COFFERS.filter(({ x, y }) => tombAt(x, y)).length >= 34, "chests everywhere", COFFERS.filter(({ x, y }) => tombAt(x, y)).length);
for (const [id, guard] of [["queens", "first_queen"], ["scarabs", "night_pusher"]] as const) {
  const spot = at(id, ...TOMB_HOARDS[id]);
  const poor = beside({ ...start, inventory: start.inventory.slice(0, 1) }, spot);
  const won = { ...poor, progress: { ...poor.progress, kills: { [guard]: 1 } } };
  const rich = touch(won, "pt", { at: spot });
  check(!touch(poor, "pt", { at: spot }).ok && rich.ok && isSpent(rich.player, thingAt(spot.x, spot.y)!) && !touch(rich.player, "pt", { at: spot }).ok, `the dowry of ${id} is given once, after its owner falls`, rich.message);
}
check(TOMB_WRITINGS.every(({ id, place }) => INITIAL_SPAWNS.length > 0 && thingAt(at(place, TOMB_FLOORS[place].back[0] - 3, TOMB_FLOORS[place].back[1]).x, at(place, ...TOMB_FLOORS[place].back).y)?.id === id), "the walls can be read");
check(NPCS.some(({ id }) => id === "nefa") && ["white_sand", "only_name", "only_man"].every((id) => { const quest = QUESTS.find((entry) => entry.id === id)!; return quest.giver === "nefa" && Object.keys(quest.items).every((item) => QUEST_ITEMS[item].from!.monsters.every((beast) => MONSTERS[beast])); }), "Nefa has three errands");
check(["pharaoh_mask", "light_heart", "three_queens", "night_scarab"].every((id) => ITEMS[id] !== undefined), "and there is something to go for");
check(TOMB_IDS.every((id) => { const { x, y } = at(id, ...TOMB_FLOORS[id].back); return placeName(x, y, "pt") === TOMBS[id].names.pt; }), "each floor has a name");
const seeking = (beast: string, who: PlayerState) => wayToQuest({ ...who, ...at("dock_mirage", 8, 3), progress: { ...who.progress, follow: trackOf(beast) } }, INITIAL_SPAWNS.map((spawn) => ({ ...spawn, hp: 9, maxHp: 9 })) as never)?.target;
const [before, below, after] = [seeking("sphinx", start), seeking("embalmer", start), seeking("sphinx", player)];
check(FAR_THINGS.some((far) => far.what === "mirror" && far.x === before?.x) && below?.x === thing("sluice").x && after !== undefined && tombAt(after.x, after.y) !== null, "the arrow leads to what opens the door, and then to the beast", [before, below, after]);
console.log(failed ? `\n${failed} test(s) of the Necropolis failed` : "\nThe Necropolis tests passed");
process.exit(failed ? 1 : 0);
