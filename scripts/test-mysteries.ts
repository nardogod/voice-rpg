import { tombAt, ITEMS, stairsAt } from "../src/game/content/data.ts";
import { BELL_CALL, BELLS, BRAZIERS, RIFTS, SLABS, WAYSTONES, ALTARS, LEVERS, LEVER_ORDER, OFFERING, OIL_QUEST, STONE_DOORS, THINGS } from "../src/game/content/mysteries.ts";
import { fires, insight, nameRead, speakName, hasOil, isSolved, sanitizeSecrets, touch } from "../src/game/adventure/mysteries.ts";
import { ISLES, fare, homeId, homeOf, sail, settle, via } from "../src/game/adventure/home.ts";
import { routeTo } from "../src/game/adventure/guide.ts";
import { QUESTS, canStepOn } from "../src/game/adventure/story.ts";
import { addGoldValue } from "../src/game/player/coins.ts";
import { sanitizeProgress } from "../src/game/player/progress.ts";
import { createInitialState } from "./kitted.ts";
import { isWalkable } from "../src/game/helpers.ts";
import { TILE_GRID } from "../src/game/content/data.ts";
import { parseCommand } from "../src/game/voice/parser.ts";
import { BRANCHES, isTurned } from "../src/game/content/data.ts";
import { CHRONICLES, ORIGINS } from "../src/game/content/lore.ts";
import { taleDue, tellTale } from "../src/game/adventure/lore.ts";
import { rememberSecret } from "../src/game/adventure/mysteries.ts";
import type { GameState, MaterialId, PlayerState } from "../src/game/types.ts";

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

check(THINGS.filter((thing) => !["hoard", "rift"].includes(thing.kind) && thing.id !== "slab_mirage" && !tombAt(thing.x, thing.y)).every((thing) => beside(start, thing) !== null), "every lever, altar and writing can be walked to before anything is solved", THINGS.filter((thing) => !beside(start, thing)).map(({ id }) => id));
check(QUESTS.some(({ id }) => id === OIL_QUEST) && ITEMS.bull_amulet !== undefined && ITEMS.four_ring !== undefined, "the oil and the rewards exist");

// The pyramid, from its clues alone.
const rusted = use(start, "moon")!;
check(!rusted.ok && /[Óó]leo/.test(rusted.message) && /Miragem/.test(rusted.message) && !hasOil(start), "the rusted lever says what it needs and where to ask");
let hero = oiled(start);
for (const id of ["bull", "moon", "river", "sun"]) hero = use(hero, id)!.player;
check(!isSolved(hero, "pyramid") && (hero.progress.secrets ?? []).join() === "pull:sun", "out of order they spring back, and the one whose turn it is stays");
const book = of("book_bull");
const story = book.kind === "writing" ? book.text.pt : "";
check(/lua chegou, o touro já dormia/.test(story) && /levantado depois que o rio encheu/.test(story) && /antes de todos, derreteu/.test(story) && LEVER_ORDER.join() === "sun,river,bull,moon", "the book tells the order the levers want");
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

// The temple: five fires, each stirring its neighbours.
let acolyte = start;
check(!use(acolyte, "slab_eclipse")!.ok && fires(acolyte).filter(Boolean).length === 4, "the slab of the temple is dark at first");
for (const { id } of BRAZIERS) acolyte = use(acolyte, id)!.player;
check(!isSolved(acolyte, "sanctum"), "touching every fire once does not do it");
let solution: number[] | null = null;
for (let mask = 0; mask < 32; mask += 1) {
  let trying = start;
  const picks = [0, 1, 2, 3, 4].filter((n) => mask & (1 << n));
  for (const n of picks) trying = use(trying, `brazier_${n}`)!.player;
  if (isSolved(trying, "sanctum")) { solution = picks; acolyte = trying; }
}
check(solution !== null && use(acolyte, "slab_eclipse")!.ok, "there is a way to light all five", solution);

// The bells.
let ringer = start;
for (const tone of [0, 1, 2, 0]) ringer = use(ringer, BELLS[tone].id)!.player;
check(!isSolved(ringer, "reef") && (ringer.progress.secrets ?? []).length === 0, "a wrong call has to be started over");
const log = of("log_bells");
check(log.kind === "writing" && /mesmo sino.*maior.*médio.*Só entra depois do agudo/.test(log.text.pt) && BELL_CALL.join() === "0,2,1,0", "the log tells the call");
for (const tone of BELL_CALL) ringer = use(ringer, BELLS[tone].id)!.player;
check(isSolved(ringer, "reef") && use(ringer, "slab_broken")!.ok, "the right call uncovers the slab");
check(insight({ ...ringer, ...{ x: of("bell_mid").x, y: of("bell_mid").y + 1 } }) > 1 && insight(start) === 1, "whoever understood a place finds more in it");

// The name.
const state = (player: PlayerState, hp: number, fighting = true): GameState => ({ ...createInitialState("knight", true, "pt", "guardian"), player, monsters: [{ uid: "boss4", templateId: "nameless_king", x: RIFTS[0].x - 2, y: RIFTS[0].y, hp, maxHp: 100 }], activeMonsterUid: fighting ? "boss4" : null }) as GameState;
let reader: PlayerState = { ...start, ...{ x: RIFTS[0].x - 3, y: RIFTS[0].y } };
check(!speakName(state(reader, 10), "pt").ok, "a name nobody has read calls nobody");
check(!use(start, "slab_vale")!.ok && /coroa/.test(use(start, "slab_vale")!.message), "Aldemar wants his crown before one reads his slab");
const ready = { ...start, progress: { ...start.progress, story: { ...start.progress.story, crown: "done" as const, [OIL_QUEST]: "done" as const }, secrets: ["open:pyramid", "open:sanctum", "open:reef"] } };
let scholar: PlayerState = ready;
for (const { id } of SLABS) scholar = use(scholar, id)!.player;
check(nameRead(scholar).join("") === "AURÉLIO", "four slabs make one name", nameRead(scholar));
reader = { ...scholar, x: reader.x, y: reader.y };
check(!speakName(state(reader, 100), "pt").ok && !speakName(state(reader, 40, false), "pt").ok && !speakName(state({ ...reader, ...{ x: start.x, y: start.y } }, 40), "pt").ok && speakName(state(reader, 40), "pt").king === "boss4", "he only hears it when worn out, in a fight, in his hall");
const beyond = touch({ ...rememberSecret(reader, "name:spoken"), x: RIFTS[0].x - 1, y: RIFTS[0].y }, "pt");
check(beyond.ok && isTurned(beyond.player.y) && !touch({ ...reader, x: RIFTS[0].x - 1, y: RIFTS[0].y }, "pt").ok, "then the throne leads to the other side");
const back = touch(beyond.player, "pt");
check(back.ok && !isTurned(back.player.y), "and back", back.message);

// Ships and the spoken way
const poor = settle(start);
const pier = (id: string) => ISLES.find((entry) => entry.id === id)!.pier;
check(homeId(poor) === "village" && !sail({ ...poor, ...pier("vale") }, false, "mirage", "pt").ok && !sail(addGoldValue(start, 500) as PlayerState, false, "mirage", "pt").ok, "no gold or no pier, no boat");
const sailor = { ...(addGoldValue(start, 500) as PlayerState), ...pier("vale") };
const landed = sail(sailor, false, "mirage", "pt");
check(landed.ok && landed.player.x === pier("mirage").x && fare("vale", "broken") > fare("vale", "mirage") && !sail(sailor, true, "mirage", "pt").ok, "the ship lands at the other pier", landed.message);
const visitor = settle({ ...landed.player, ...ISLES[1].stone });
check(homeId(visitor) === "mirage" && homeOf(visitor).wake.x > 100, "the last city is home", homeId(visitor));
check(WAYSTONES.every(({ id }) => beside(start, of(id)) !== null) && !via({ ...start, mana: 99, maxMana: 99 }, false, "mirage", "pt", 0).ok, "one has to touch a stone first");
const attuned = { ...use(start, "way_mirage")!.player, ...{ x: start.x, y: start.y }, mana: 60, maxMana: 60, progress: { ...use(start, "way_mirage")!.player.progress, materials: { dust: 3 } } };
const spoken = via(attuned, false, "mirage", "pt", 1e9);
check(spoken.ok && spoken.player.mana === 30 && spoken.player.progress.materials.dust === 1 && !via(spoken.player, false, "mirage", "pt", 1e9 + 1000).ok && !via(attuned, true, "mirage", "pt", 1e9).ok, "Via costs mana and dust, waits, and does not work in a fight", spoken.message);

// The story tells itself once
check(taleDue(start)?.id === "arrival" && taleDue(tellTale(start, "arrival")) === null, "the arrival is told once");
const slayer = { ...tellTale(start, "arrival"), progress: { ...tellTale(start, "arrival").progress, kills: { nameless_king: 1 } } };
check(taleDue(slayer)?.id === "false_end" && taleDue(rememberSecret(slayer, "name:spoken"))?.id === "turn", "killing him is one ending, calling him another");
check(Object.keys(BRANCHES).every((id) => ORIGINS[id as keyof typeof ORIGINS]) && CHRONICLES.every((entry) => entry.text.pt && entry.text.en), "all eight have a reason to be here");

const said = (text: string) => JSON.stringify(parseCommand(text, { vocation: "knight", equippedWeapon: fresh.equippedWeapon, inventory: [] } as never));
check(said("puxar alavanca") === said("puxar") && said("puxar").includes("touch") && said("ler livro").includes("touch"), "levers and books by voice", said("puxar alavanca"));
check(ALTARS.every(({ wants }) => said(`oferecer ${{ ore: "minerio de ferro", silk: "seda", claw: "garra", fiber: "fibra" }[wants as string]}`).includes(`"${wants}"`)), "offerings by voice", ALTARS.map(({ wants }) => said(`oferecer ${{ ore: "minerio de ferro", silk: "seda", claw: "garra", fiber: "fibra" }[wants as string]}`)));
check(said("navegar para miragem").includes("sail") && said("via eclipse").includes("\"via\"") && said("teleporte vale").includes("vale") && said("Aurélio").includes("speak_name") && said("tocar sino").includes("touch"), "ships, the spoken way, bells and the name by voice", [said("navegar para miragem"), said("via eclipse"), said("Aurélio"), said("tocar sino")]);
check(LEVERS.length === LEVER_ORDER.length, "a lever for each part of the story");
if (failed) process.exit(1);
