import { ITEMS, stairsAt } from "../src/game/content/data.ts";
import { ALTARS, LEVERS, LEVER_ORDER, OFFERING, OIL_QUEST, STONE_DOORS, THINGS } from "../src/game/content/mysteries.ts";
import { hasOil, isSolved, sanitizeSecrets, touch } from "../src/game/adventure/mysteries.ts";
import { caravan, homeId, homeOf, settle } from "../src/game/adventure/home.ts";
import { routeTo } from "../src/game/adventure/guide.ts";
import { QUESTS, canStepOn } from "../src/game/adventure/story.ts";
import { addGoldValue } from "../src/game/player/coins.ts";
import { sanitizeProgress } from "../src/game/player/progress.ts";
import { createInitialState, isWalkable } from "../src/game/helpers.ts";
import { TILE_GRID } from "../src/game/content/data.ts";
import { parseCommand } from "../src/game/voice/parser.ts";
import type { MaterialId, PlayerState } from "../src/game/types.ts";

let failed = 0;
const check = (ok: boolean, name: string, got?: unknown) => {
  if (!ok) failed += 1;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : ` (${JSON.stringify(got)})`}`);
};
const { player: fresh } = createInitialState("knight", true, "pt", "guardian");
const start: PlayerState = { ...fresh, level: 14, inventory: [] };
/** Walks up to a thing the way a player would, or says that nobody can. */
const beside = (player: PlayerState, thing: { x: number; y: number }): PlayerState | null => {
  const spots = [[0, 1], [1, 0], [-1, 0], [0, -1]].map(([dx, dy]) => ({ x: thing.x + dx, y: thing.y + dy })).filter(({ x, y }) => isWalkable(TILE_GRID[y][x]) && !stairsAt(x, y));
  const route = routeTo(player, spots);
  return route ? { ...player, ...(route.at(-1) ?? {}) } : null;
};
const of = (id: string) => THINGS.find((thing) => thing.id === id)!;
const use = (player: PlayerState, id: string, material?: MaterialId) => { const there = beside(player, of(id)); return there ? touch(there, "pt", { at: of(id), material }) : null; };
const oiled = (player: PlayerState): PlayerState => ({ ...player, progress: { ...player.progress, story: { ...player.progress.story, [OIL_QUEST]: "done" } } });

check(THINGS.filter((thing) => thing.kind !== "hoard").every((thing) => beside(start, thing) !== null), "every lever, altar and writing can be walked to before anything is solved", THINGS.filter((thing) => !beside(start, thing)).map(({ id }) => id));
check(QUESTS.some(({ id }) => id === OIL_QUEST) && ITEMS.bull_amulet !== undefined && ITEMS.four_ring !== undefined, "the oil and the rewards exist");

// The pyramid, from its clues alone.
const rusted = use(start, "moon")!;
check(!rusted.ok && /[Óó]leo/.test(rusted.message) && /Miragem/.test(rusted.message) && !hasOil(start), "the rusted lever says what it needs and where to ask");
let hero = oiled(start);
for (const id of ["bull", "moon", "river", "sun"]) hero = use(hero, id)!.player;
check(!isSolved(hero, "pyramid") && (hero.progress.secrets ?? []).length === 0, "the wrong order puts every lever back");
const book = of("book_bull");
const story = book.kind === "writing" ? book.text.pt : "";
check(story.indexOf("sol") < story.indexOf("touro") && /touro só se levantou depois que o rio/.test(story) && /lua chegou por último/.test(story) && LEVER_ORDER.join() === "sun,river,bull,moon", "the book tells the order the levers want");
for (const id of LEVER_ORDER) hero = use(hero, id)!.player;
check(isSolved(hero, "pyramid") && STONE_DOORS.every((door) => canStepOn(hero, door.x, door.y) === (door.mystery === "pyramid")), "the right one opens the door of the pyramid only");
const guarded = use(hero, "hoard_pyramid")!;
check(!guarded.ok && /Rei Touro/.test(guarded.message), "the bull keeps the hoard while he stands");
hero = { ...hero, progress: { ...hero.progress, kills: { ...hero.progress.kills, bull_king: 1 } } };
const rich = use(hero, "hoard_pyramid")!;
check(rich.ok && rich.player.inventory.some(({ item }) => item.id === "bull_amulet") && !use(rich.player, "hoard_pyramid")!.ok, "one hoard for each character", rich.message);

// The ruins.
const bag = { ore: 9, silk: 9, claw: 9, fiber: 9, wood: 9 };
let pilgrim: PlayerState = { ...start, progress: { ...start.progress, materials: bag } };
check(!use(pilgrim, "anselmo", "wood")!.ok && use(pilgrim, "anselmo", "wood")!.player.progress.materials.wood === 9, "a wrong gift costs nothing");
check(!use({ ...pilgrim, progress: { ...pilgrim.progress, materials: { ore: 1 } } }, "anselmo", "ore")!.ok, "it takes the whole offering");
check(beside(pilgrim, of("hoard_ruins")) === null, "the last room is shut");
for (const altar of ALTARS) pilgrim = use(pilgrim, altar.id, altar.wants)!.player;
check(isSolved(pilgrim, "ruins") && pilgrim.progress.materials.ore === 9 - OFFERING && use(pilgrim, "hoard_ruins")!.ok, "four right gifts open it");
const clue = (id: string) => { const grave = of(id); return grave.kind === "writing" ? grave.text.pt : ""; };
check(/minério/.test(clue("grave_anselmo")) && /oito patas/.test(clue("grave_betina")) && /arranha/.test(clue("grave_caio")) && /linho/.test(clue("grave_dora")), "each grave tells what its owner loved");

const kept = sanitizeProgress(JSON.parse(JSON.stringify(hero.progress)));
check(isSolved({ ...hero, progress: kept }, "pyramid") && sanitizeSecrets(["open:pyramid", "open:everything", 7]).join() === "open:pyramid", "what is solved stays solved in the save, and nothing else gets in");

// Cities
const poor = settle(start);
check(homeId(poor) === "village" && !caravan(poor, false, "mirage", "pt").ok, "the caravan does not go where one has never been");
const visitor = settle({ ...(addGoldValue(start, 100) as PlayerState), ...{ x: 126, y: 54 } });
check(homeId(visitor) === "mirage" && homeOf(visitor).wake.x > 100, "the last city is home", homeId(visitor));
const ride = caravan(visitor, false, "village", "pt");
check(ride.ok && homeId(ride.player) === "village" && caravan(ride.player, false, "mirage", "pt").ok && !caravan(ride.player, true, "mirage", "pt").ok, "it goes both ways, for gold and not in a fight", ride.message);

const said = (text: string) => JSON.stringify(parseCommand(text, { vocation: "knight", equippedWeapon: fresh.equippedWeapon, inventory: [] } as never));
check(said("puxar alavanca") === said("puxar") && said("puxar").includes("touch") && said("ler livro").includes("touch"), "levers and books by voice", said("puxar alavanca"));
check(ALTARS.every(({ wants }) => said(`oferecer ${{ ore: "minerio de ferro", silk: "seda", claw: "garra", fiber: "fibra" }[wants as string]}`).includes(`"${wants}"`)), "offerings by voice", ALTARS.map(({ wants }) => said(`oferecer ${{ ore: "minerio de ferro", silk: "seda", claw: "garra", fiber: "fibra" }[wants as string]}`)));
check(said("viajar para miragem").includes("mirage") && said("viajar para a vila").includes("village"), "the caravan by voice");
check(LEVERS.length === LEVER_ORDER.length, "a lever for each part of the story");
if (failed) process.exit(1);
