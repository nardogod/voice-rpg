import { CAVE_LORDS, isCaveLord } from "../src/game/content/caveLords.ts";
import { COFFERS } from "../src/game/content/mysteries.ts";
import { isTombZone } from "../src/game/content/tombs.ts";
import { DELVES } from "../src/game/content/delves.ts";
import { INITIAL_SPAWNS, ITEMS, MONSTERS, NPCS, TILE_GRID, depthAt, isWild, zoneAt } from "../src/game/content/data.ts";
import { GREAT_BLADE, REFILL_MS, TRADES_FOR, bladesNear, cofferShut, marksOf, plainNear, sealsOf, tradeMarks } from "../src/game/adventure/coffers.ts";
import { isSpent, thingAt, touch } from "../src/game/adventure/mysteries.ts";
import { gearFits } from "../src/game/combat/weapons.ts";
import { goldFromStacks } from "../src/game/player/coins.ts";
import { sanitizeProgress } from "../src/game/player/progress.ts";
import { TITLES } from "../src/game/player/titles.ts";
import { isWalkable } from "../src/game/helpers.ts";
import { hero } from "./balance-sim.ts";
import type { BranchId, PlayerState } from "../src/game/types.ts";

/** The owners of the caves, the chests they sit beside, and what the Hunt Master gives for a mark. */
let failed = 0;
const check = (ok: boolean, name: string, got?: unknown) => { if (!ok) failed += 1; console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : ` (${JSON.stringify(got)?.slice(0, 500)})`}`); };
/** The Necropolis has a test of its own (test-tombs.ts). */
const owners = CAVE_LORDS.filter(({ cave }) => !isTombZone(cave));
const dug = COFFERS.filter(({ cave }) => !isTombZone(cave));
const born = owners.map(({ id }) => INITIAL_SPAWNS.filter((spawn) => spawn.templateId === id));
check(owners.length === DELVES.length && born.every((list, i) => list.length === 1 && depthAt(list[0].x, list[0].y) === 3 && zoneAt(list[0].x, list[0].y) === owners[i].cave), "one owner for each cave, on its third floor", born.map((list) => list.length));
check(INITIAL_SPAWNS.filter(({ uid }) => /^boss1[0-3]$|^boss_/.test(uid)).every(({ x, y }) => depthAt(x, y) === 1), "the ones the quests ask for stay on the first");
check([1, 2, 3].map((floor) => dug.filter(({ x, y }) => depthAt(x, y) === floor).length).join() === `0,${DELVES.length * 2},${DELVES.length}`, "no chest on the first floor, two on the second, the great one on the third", COFFERS.length);
check(COFFERS.every((coffer) => TILE_GRID[coffer.y][coffer.x] === "hoard" && thingAt(coffer.x, coffer.y) === coffer && [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([i, j]) => isWalkable(TILE_GRID[coffer.y + j][coffer.x + i]))), "each stands in the open");
check(COFFERS.filter(({ great }) => great).every((coffer) => { const owner = INITIAL_SPAWNS.find((spawn) => isCaveLord(spawn.templateId) && zoneAt(spawn.x, spawn.y) === coffer.cave)!; return Math.hypot(owner.x - coffer.x, owner.y - coffer.y) < 4; }), "and the great one lies under its owner's nose");

const base = hero("curse", 20, 2, true);
const beside = (id: string, player: PlayerState = base): PlayerState => { const coffer = COFFERS.find((entry) => entry.id === id)!; return { ...player, inventory: player.inventory.slice(0, 1), x: coffer.x, y: coffer.y + 1 }; };
const plain = COFFERS.find(({ great, cave }) => !great && cave === "furnace")!;
const great = COFFERS.find((entry) => entry.great && entry.cave === "furnace")!;
const first = touch(beside(plain.id), "pt");
check(first.ok && goldFromStacks(first.player.inventory) > goldFromStacks(beside(plain.id).inventory) && !touch(first.player, "pt").ok && isSpent(first.player, plain), "a plain chest opens once", first.message);
check(cofferShut(first.player, plain, Date.now() + REFILL_MS - 1000) && !cofferShut(first.player, plain, Date.now() + REFILL_MS + 1000), "and is full again four hours later");
check(!touch(beside(great.id), "pt").ok && touch(beside(great.id), "pt").message.includes("O Foguista"), "the great one stays locked while its owner stands", touch(beside(great.id), "pt").message);
const won = { ...base, progress: { ...base.progress, kills: { ...base.progress.kills, the_stoker: 1 } } };
const rich = touch(beside(great.id, won), "pt");
check(rich.ok && !touch(rich.player, "pt").ok && touch({ ...rich.player, progress: { ...rich.player.progress, kills: { ...rich.player.progress.kills, the_stoker: 2 } } }, "pt").ok, "it opens once for each fall", rich.message);
let blades = 0;
for (let i = 0; i < 1500; i += 1) if (Object.values(touch(beside(great.id, won), "pt").player.inventory).some(({ item }) => item.kind === "weapon" && !beside(great.id, won).inventory.some((held) => held.item.id === item.id))) blades += 1;
check(Math.abs(blades / 1500 - GREAT_BLADE) < 0.035, "and holds a rare weapon one time in ten", blades / 1500);

const BRANCHES: BranchId[] = ["guardian", "berserker", "assassin", "hunter", "elemental", "curse", "classic", "naturalist"];
check(BRANCHES.every((branch) => [12, 20, 30, 45, 70, 100].every((level) => { const p = hero(branch, level, 2, true); return plainNear(p, level).length > 0 && bladesNear(p, level).length > 0 && [...plainNear(p, level), ...bladesNear(p, level)].every((id) => gearFits(p, ITEMS[id])); })), "there is always something this calling can use");
const marked = { ...base, progress: { ...base.progress, kills: { the_stoker: 3, first_bee: 2, hive_queen: 9 } } };
check(marksOf(marked) === 5 && marksOf(base) === 0, "a mark for each owner beaten, and for nobody else", marksOf(marked));
const sealed = tradeMarks(marked, "seal", Math.random, "pt");
check(sealed.ok && marksOf(sealed.player) === 5 - TRADES_FOR.seal.marks && sealsOf(sealed.player) === 1 && !tradeMarks(sealed.player, "seal", Math.random, "pt").ok, "three marks make a seal", sealed.message);
const kept = sanitizeProgress(JSON.parse(JSON.stringify({ ...sealed.player.progress, coffers: { [great.id]: 2, nonsense: 3 } })));
check(kept.marks?.seals === 1 && kept.marks.spent === 3 && kept.coffers?.[great.id] === 2 && !("nonsense" in kept.coffers!), "a save keeps them", [kept.marks, kept.coffers]);
check(tradeMarks({ ...marked, inventory: marked.inventory.slice(0, 1) }, "piece", Math.random, "pt").ok, "or a piece to wear");
check(CAVE_LORDS.every(({ id }) => TITLES.some((title) => title.id === id && title.won({ ...base, progress: { ...base.progress, kills: { [id]: 1 } } }))) && MONSTERS.first_bee.boss === true, "each owner is worth a title");
check(NPCS.some(({ id }) => id === "greta") && !isWild(great.x, great.y), "Greta is there to take them");
if (failed > 0) { console.error(`${failed} coffer test(s) failed`); process.exit(1); }
console.log("All coffer tests passed");
