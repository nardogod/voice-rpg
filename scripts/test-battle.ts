import { ARTS, OPENS, STYLES, VITA, artsOf, kitOf, opensAt } from "../src/game/battle/arts.ts";
import { aimAt, cast, pulse, type Env, type Happening } from "../src/game/battle/engine.ts";
import { PAINTED } from "../src/game/art/artIcons.ts";
import { battleOf, fighting, kit, lasts } from "../src/game/battle/state.ts";
import { lineOf, natureOf, temperLine } from "../src/game/battle/temper.ts";
import { AREAS_OF_MAP, BURIED, LOOKOUTS, LOST_PAGES, PIECES, addPiece, buyMap, chartSkill, chestNear, digUp, drawMap, inkFor, isDrawn, isSeen, lookAround, mapPrice, riddleOf, riddleText, shareSeen } from "../src/game/adventure/explore.ts";
import { BRANCHES, MONSTERS, NPCS, TILE_GRID, at } from "../src/game/content/data.ts";
import { PAGES } from "../src/game/content/pages.ts";
import { createInitialState, isWalkable } from "../src/game/helpers.ts";
import { addGoldValue, goldFromStacks } from "../src/game/player/coins.ts";
import { GATHER_NODES, MARK_MS, TOIL_MAX_MS, canToil, endToil, gatherOnce, startGathering, startToil, strikeWell, toilRate, toilUnits, unitMs } from "../src/game/player/gathering.ts";
import { speedOf, stepMs, stepOn } from "../src/game/player/pace.ts";
import { sanitizeProgress } from "../src/game/player/progress.ts";
import { createHeldWalk } from "../src/game/ui/heldWalk.ts";
import { FIELD, duel, usual } from "./battle-sim.ts";
import { hero } from "./balance-sim.ts";
import type { BranchId, GameState, MapMonster, PlayerState } from "../src/game/types.ts";

let failed = 0;
const check = (ok: boolean, name: string, got?: unknown) => { if (!ok) failed += 1; console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : ` (${JSON.stringify(got)?.slice(0, 600)})`}`); };
const CLASSES = Object.keys(BRANCHES) as BranchId[];

// The book
check(Object.keys(ARTS).length === 97 && CLASSES.every((id) => artsOf(id).length === 12 && [0, 1, 2, 3].every((slot) => [0, 1, 2].every((pick) => ARTS[`${id}_${slot}${pick}`]))), "eight callings, four places, three spells for each");
check(CLASSES.every((id) => STYLES[id].pt.length === 3 && artsOf(id).every((art) => PAINTED.includes(art.id))) && PAINTED.includes("vita"), "every spell has a painted picture of its own");
const at1 = hero("elemental", 1, 0, false);
check(kit(at1).map((art) => art?.name ?? null).join() === "Flama,,,,Vita" && kit({ ...at1, level: 10 }).every(Boolean), "the places open with the levels", kit(at1).map((art) => art?.name));
check(kit({ ...at1, level: 3, progress: { ...at1.progress, arts: [2, 2, 0, 0] } })[0]?.name === "Flama" && kit({ ...at1, level: 4, progress: { ...at1.progress, arts: [2, 0, 0, 0] } })[0]?.name === "Cristal", "a spell that is still shut leaves the first one in its place");
check(sanitizeProgress({ path: "ice" } as never).arts?.join() === "2,2,2,2" && sanitizeProgress({ arts: [1, 9, -3, "x"] } as never).arts?.join() === "1,2,0,0", "the bar is saved, and an old path becomes a style", sanitizeProgress({ arts: [1, 9, -3, "x"] } as never).arts);
check(OPENS.every((row, slot) => artsOf("curse").filter((art) => art.slot === slot).every((art) => opensAt(art) === row[art.pick])) && kitOf("hunter", undefined)[4] === VITA, "each spell knows its level");

// A fight
const env: Env = { lang: "pt", random: () => 0.5, fell: (state, monster) => ({ ...state, monsters: state.monsters.filter((other) => other.uid !== monster.uid) }) };
const scene = (branch: BranchId, foes: [string, number, number][], level = 12, more: Partial<PlayerState> = {}): GameState => ({ ...createInitialState(BRANCHES[branch].vocation, true, "pt", branch), started: true, player: { ...hero(branch, level, 2, true), ...FIELD, ...more }, monsters: foes.map(([templateId, i, j], n): MapMonster => ({ uid: `f${n}`, templateId, x: FIELD.x + i, y: FIELD.y + j, hp: MONSTERS[templateId].maxHp * 20, maxHp: MONSTERS[templateId].maxHp * 20 })), activeMonsterUid: null });
const run = (state: GameState, from: number, ms: number) => { let s = state; const out: Happening[] = []; for (let now = from; now <= from + ms; now += 100) { const step = pulse(s, now, env); s = step.state; out.push(...step.out); } return { s, out }; };
const calm = scene("guardian", [["orc", 6, 0]]);
const seen = run(calm, 1000, 6000);
check(fighting(seen.s) || Math.hypot(seen.s.monsters[0].x - FIELD.x, seen.s.monsters[0].y - FIELD.y) >= 5, "a monster sees who comes near by itself");
const met = run(aimAt(scene("guardian", [["orc", 3, 0]]), "f0", 1000, env).state, 1000, 6000);
check(met.s.monsters[0].hp < met.s.monsters[0].maxHp && met.out.some((e) => e.kind === "swing") && met.s.player.hp < calm.player.maxHp, "one click is enough: the fighter walks up and strikes, and is struck");
check(!run({ ...scene("guardian", [["orc", 3, 0]]), hunt: {} as never }, 1000, 3000).out.length && !run(scene("guardian", [["orc", 1, 0]], 12, { progress: { ...calm.player.progress, toil: { material: "ore", since: 1 } } }), 1000, 3000).out.length, "who is away in an AFK dungeon or gathering alone is left in peace");
const town = at("vale", 9, 14);
check(!fighting(run({ ...calm, player: { ...calm.player, ...town }, monsters: [{ ...calm.monsters[0], x: town.x + 1, y: town.y }] }, 1000, 3000).s), "nobody is attacked in the city");
for (const branch of CLASSES) {
  const wrong: string[] = [];
  for (const art of [...artsOf(branch), VITA]) {
    const base = scene(branch, [["orc", 1, 0], ["wolf", 2, 1], ["wolf", 1, 1]], 20);
    const ready = { ...base, player: { ...base.player, hp: Math.round(base.player.maxHp / 2), mana: 999, maxMana: 999, progress: { ...base.player.progress, arts: [art.pick, art.pick, art.pick, art.pick] } } };
    const aimed = aimAt(ready, "f0", 1000, env).state;
    const shot = cast(aimed, art.id, 1000, env);
    if (!shot.ok) { wrong.push(`${art.id}: ${shot.why}`); continue; }
    const later = run(shot.state, 1100, 3500);
    const b = battleOf(shot.state);
    const hurt = later.s.monsters.some((m, i) => m.hp < aimed.monsters[i].hp);
    const helped = later.s.player.hp > ready.player.hp || Object.values(b.buffs).some((until) => lasts(until, 1000)) || b.pets.length > 0 || shot.state.player.x !== ready.player.x || shot.state.player.y !== ready.player.y;
    if (!hurt && !helped) wrong.push(`${art.id} does nothing`);
    if (cast(shot.state, art.id, 1500, env).ok) wrong.push(`${art.id} has no wait`);
    if (shot.state.player.mana >= 999) wrong.push(`${art.id} is free`);
  }
  check(wrong.length === 0, `${branch}: all twelve spells and the heal work, cost and wait`, wrong);
}
const poor = scene("elemental", [["orc", 2, 0]], 12, { mana: 0 });
check(!cast(poor, "elemental_00", 1000, env).ok && Boolean(cast(poor, "elemental_00", 1000, env).why) && !cast(poor, "curse_00", 1000, env).ok, "not without mana, and not the spell of another calling");
check(new Set(Object.keys(MONSTERS).map((id) => natureOf(id).temper)).size >= 6 && Object.keys(MONSTERS).every((id) => temperLine(id, "pt").length > 4) && lineOf("orc", 0, "pt") !== null, "monsters have tempers and something to say", [...new Set(Object.keys(MONSTERS).map((id) => natureOf(id).temper))]);

// Fair fights: one of the same level is won by any style; the weakest and the strongest are not worlds apart.
const LEVELS = [3, 9, 15, 22];
for (const branch of CLASSES) {
  const rates = [0, 1, 2].map((pick) => { let won = 0; let all = 0; for (const level of LEVELS) usual(level).slice(0, 3).forEach((id, i) => { all += 1; if (duel(branch, [pick, pick, pick, pick], level, [id], 7 + i + level * 13).won) won += 1; }); return won / all; });
  check(Math.min(...rates) >= 0.8, `${branch}: each style wins a fight of its own level`, rates);
}

// Walking
check(stepOn("cobble", speedOf(1)) < stepOn("grass", speedOf(1)) && stepOn("grass", speedOf(1)) < stepOn("mud", speedOf(1)) && stepOn("grass", speedOf(30)) < stepOn("grass", speedOf(1)), "roads are quick, mud is slow, and levels make one faster");
const walker = { ...calm.player, level: 10 };
check(stepMs({ player: walker, battle: { ...battleOf(calm), buffs: { haste: 9e15 } } }, 1) < stepMs({ player: walker }, 1) && stepMs({ player: walker, battle: { ...battleOf(calm), curses: { slow: 9e15 } } }, 1) > stepMs({ player: walker }, 1), "haste and slowness change the pace");
{
  let steps = 0;
  const legs = createHeldWalk(() => { steps += 1; return true; }, () => 80);
  for (let i = 0; i < 5; i += 1) { legs.press("north"); legs.release("north"); }
  await new Promise((done) => setTimeout(done, 300));
  legs.stop();
  check(steps === 2, "tapping fast is not faster than walking, and the last tap still counts", steps);
}

// Gathering
const tree = GATHER_NODES.find((node) => node.wild && node.trade === "woodcutting" && node.needs === 1)!;
const beside = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([i, j]) => ({ x: tree.x + i, y: tree.y + j })).find((spot) => isWalkable(TILE_GRID[spot.y][spot.x]))!;
const lumber: PlayerState = { ...createInitialState("knight", true, "pt", "guardian").player, ...beside };
let work = { player: startGathering(lumber, false, "pt", 0).player, got: 0 };
let marks = 0;
for (let i = 0, now = 0; i < 40 && work.player.dig; i += 1, now += 2600) { work = gatherOnce(work.player, false, "pt", () => 0.3, now); if (work.player.dig?.mark && work.player.dig.mark > now) { marks += 1; const blow = strikeWell(work.player, "pt", now + 200); check(blow.hit && blow.got === Math.min(1 + blow.combo, work.player.dig.left) , `blow ${marks} at the right moment gives ${blow.got}`); work = blow; if (marks > 2) break; } }
check(marks === 3 && (work.player.dig?.combo ?? 0) === 3, "the right moment comes again, and a run of them pays more", [marks, work.player.dig]);
check(!strikeWell({ ...work.player, dig: { ...work.player.dig!, mark: 100 } }, "pt", 100 + MARK_MS).hit, "too late is too late");
check(GATHER_NODES.filter((node) => node.wild).length >= 110 && [1, 8, 15, 25, 35].every((needs) => GATHER_NODES.some((node) => node.wild && node.needs === needs)) && GATHER_NODES.some((node) => node.grade === 2), "the open land has trees, veins and plants of every step", GATHER_NODES.length);

// Alone
const home = { ...lumber, ...town };
check(!startToil(lumber, "wood", false, "pt", 0).ok && !startToil(home, "oak", true, "pt", 0).ok && canToil(home, "wood"), "it starts in a city, with a trade one knows");
const away = startToil(home, "wood", true, "pt", 1000).player;
const hour = toilUnits(away, 1000 + 3_600_000);
check(hour === toilRate(home, "wood") && toilUnits(away, 9e12) === Math.floor((TOIL_MAX_MS / 3_600_000) * hour) && hour * 5 < 3_600_000 / unitMs(home, tree), "alone it is much slower than by hand, and a night is the most", [hour, 3_600_000 / unitMs(home, tree)]);
const back = endToil(away, "pt", 1000 + 3_600_000 * 2);
check(back.ok && back.player.progress.stored.wood === hour * 2 && !back.player.progress.toil && sanitizeProgress(away.progress).toil?.material === "wood", "it all waits in the Depot, and the game may be closed meanwhile");

// Exploring
const first = lookAround(home, "pt")!.player;
check(isSeen(first, town.x, town.y) && !isSeen(first, 100, 90) && lookAround(first, "pt") === null, "the map opens where one stands and nowhere else");
check(sanitizeProgress(JSON.parse(JSON.stringify(first.progress))).charted === first.progress.charted, "what was seen is saved");
check(LOOKOUTS.length === 15 && LOST_PAGES.length === PAGES.length && BURIED.length >= 40 && [...LOOKOUTS, ...LOST_PAGES, ...BURIED].every((spot) => isWalkable(TILE_GRID[spot.y][spot.x]) && NPCS.every((npc) => npc.x !== spot.x || npc.y !== spot.y)), "lookouts, pages and chests lie where one can stand", [LOOKOUTS.length, LOST_PAGES.length, BURIED.length]);
const high = lookAround({ ...first, ...LOOKOUTS[0] }, "pt")!;
check(high.big && high.player.progress.found?.includes(LOOKOUTS[0].id) === true && lookAround(high.player, "pt") === null, "a lookout is climbed once", high.lines);
const lastPage = LOST_PAGES[LOST_PAGES.length - 1];
const reader = { ...first, ...lastPage, progress: { ...first.progress, found: LOST_PAGES.slice(0, -1).map((spot) => spot.id) } } as PlayerState;
const whole = lookAround(reader, "pt")!;
check(goldFromStacks(whole.player.inventory) > goldFromStacks(reader.inventory) + 2900 && riddleOf(whole.player) !== null, "the whole diary pays, and holds a map", whole.lines);
const vale = AREAS_OF_MAP[0];
const rich = addGoldValue(first, 5000) as PlayerState;
check(!buyMap(rich, "vale", false, "pt").ok && !buyMap(first, "vale", true, "pt").ok && !buyMap(rich, "glacier", true, "pt").ok, "maps cost gold, are sold in cities, and only of isles one has seen");
const bought = buyMap(rich, "vale", true, "pt");
check(bought.ok && shareSeen(bought.player, vale) === 1 && !isDrawn(bought.player, "vale") && goldFromStacks(bought.player.inventory) === goldFromStacks(rich.inventory) - mapPrice(vale) && riddleOf(bought.player) === null, "a bought map shows the land, and nothing that is hidden");
const inked: PlayerState = { ...bought.player, progress: { ...bought.player.progress, stored: { ...inkFor(vale) } } };
const drawn = drawMap(inked, "vale", "pt");
check(!drawMap(first, "vale", "pt").ok && drawn.ok && isDrawn(drawn.player, "vale") && (drawn.player.progress.chartXp ?? 0) > (inked.progress.chartXp ?? 0) && !drawMap(drawn.player, "vale", "pt").ok, "drawing takes having walked there, and ink", drawn.message);
check(chartSkill(drawn.player).level >= 1, "and teaches the Cartographer");
let hunter = first;
for (let i = 0; i < PIECES; i += 1) hunter = addPiece(hunter, () => 0.4, "pt").player;
const chest = riddleOf(hunter)!;
check(Boolean(chest) && /\d/.test(riddleText(chest, "pt")) && !digUp(hunter, () => 0.5, "pt").ok && chestNear({ ...hunter, x: chest.x, y: chest.y }) !== null, "three pieces make a riddle", chest && riddleText(chest, "pt"));
const dug = digUp({ ...hunter, x: chest.x, y: chest.y }, () => 0.5, "pt");
check(dug.ok && goldFromStacks(dug.player.inventory) > goldFromStacks(hunter.inventory) && riddleOf(dug.player) === null && dug.player.progress.chests === 1, "and the riddle a chest", dug.message);
if (failed) { console.error(`\n${failed} battle test(s) failed`); process.exit(1); }
