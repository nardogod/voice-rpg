import { CRAWL_LIST, beaten, enterCrawl, gearAt, openChest, recordCrawlKill } from "../src/game/adventure/crawl.ts";
import { GLORY, RULES, bestGrade, gloryOf, gloryTier, gradeFor, markGrade, openGrade, richer, rulesOf, treasureWorth } from "../src/game/adventure/grades.ts";
import { ACT_AT, ACT_WORDS, CHANT_SHARE, SHELL_BLOWS, actsOf, type ActKind } from "../src/game/battle/acts.ts";
import { BREATH, cast, pulse, sheltered, type Env, type Happening } from "../src/game/battle/engine.ts";
import { battleOf, fresh, kit } from "../src/game/battle/state.ts";
import { CLIMAX, nextTempo } from "../src/game/battle/tempo.ts";
import { disband, fullHealth, strengthOf } from "../src/game/combat/might.ts";
import { ITEMS, MONSTERS } from "../src/game/content/data.ts";
import { createInitialState } from "../src/game/helpers.ts";
import { parseMessage, presenceFromPlayer } from "../src/game/online/multiplayer.ts";
import { giftsOf } from "../src/game/player/mastery.ts";
import { gearPower, sanitizeProgress } from "../src/game/player/progress.ts";
import type { GameState, MapMonster, PlayerState } from "../src/game/types.ts";
import { FIELD, duel } from "./battle-sim.ts";

let failed = 0;
const check = (ok: boolean, name: string, extra?: unknown) => { if (!ok) { failed += 1; console.error(`FAIL ${name}`, extra ?? ""); } };
const base = createInitialState("mage", true, "pt", "elemental") as GameState;
const at = (level: number, grades?: PlayerState["progress"]["grades"]): PlayerState => ({ ...base.player, level, progress: { ...base.player.progress, ...(grades ? { grades } : {}) } });
const NOON = new Date(2026, 11, 28, 12).getTime();

// ---- what is open
check(openGrade(at(6), "den", 6) === 0 && openGrade(at(24), "den", 6) === 9 && openGrade(at(6, { den: 3 }), "den", 6) === 4, "one past the best, or as far as the level goes");
check(openGrade({ ...at(6), progress: { ...at(6).progress, kills: { pack_mother: 1 } } }, "den", 6) === 1, "whoever has beaten the lord may try the first");
check(gradeFor(at(24), "den", 6) === 1, "the next one is offered"); markGrade("den", 40); check(gradeFor(at(24), "den", 6) === 9, "and never one still shut"); markGrade("den", 0);
check([1, 2, 5, 9, 50].map((grade) => rulesOf("den", grade, NOON).length).join() === "0,1,2,3,3", "rules come with the grades");
check(new Set(Array.from({ length: 30 }, (_, i) => rulesOf("den", 2, NOON + i * 86_400_000)[0])).size === Object.keys(RULES).length && rulesOf("den", 9, NOON).join() === rulesOf("den", 9, NOON + 3_600_000).join(), "another day, another rule");

// ---- how strong they get, without end
const wolf = (grown: number) => ({ templateId: "wolf", grown });
check(Array.from({ length: 60 }, (_, i) => i).every((i) => fullHealth(wolf(i + 1)) > fullHealth(wolf(i)) && strengthOf(wolf(i + 1)) >= strengthOf(wolf(i))), "each level is stronger than the last, also past thirty");
check(Number.isFinite(fullHealth(wolf(200))), "far up it is still a number");

for (const def of CRAWL_LIST) {
  const player = { ...at(30, { [def.id]: 6 }), ...def.outside, inventory: [{ item: ITEMS[def.keyId], qty: 1 }] };
  const shut = enterCrawl({ ...base, player }, "pt", NOON, "r", null, def.keyId, 99);
  check(!shut.ok && shut.state.player.inventory.length === 1, `${def.id}: a grade still shut costs no key`);
  const went = enterCrawl({ ...base, player }, "pt", NOON, "r", null, def.keyId, 5);
  const inside = went.state.monsters.filter(({ uid }) => uid.startsWith("crawl_"));
  check(went.ok && went.state.player.run!.grade === 5 && went.state.player.run!.rules!.length === 2 && inside.every(({ grown, maxHp, templateId }) => grown === 10 && maxHp > MONSTERS[templateId].maxHp) && inside.every((monster) => disband(monster) === monster), `${def.id}: grade five`, went.message);
  let run = went.state.player;
  for (const monster of inside) run = recordCrawlKill(run, monster, 1, [], "pt", NOON + 40_000).player;
  check(beaten(run) === 100, `${def.id}: all of it`);
  const out = openChest({ ...went.state, player: run }, "pt", () => 0.01);
  check(bestGrade(out.state.player, def.id) === 6 && !out.message.includes("Conta como"), `${def.id}: a record is never lowered`, out.message);
  const low = openChest({ ...went.state, player: { ...run, progress: { ...run.progress, grades: {} } } }, "pt", () => 0.01);
  check(low.state.player.progress.grades![def.id] === 6 && low.message.includes("Conta como grau 6"), `${def.id}: so fast that it counts for the next`, low.message);
  const slow = openChest({ ...went.state, player: { ...run, run: { ...run.run!, wonAt: NOON + 3_600_000 }, progress: { ...run.progress, grades: {} } } }, "pt", () => 0.01);
  check(slow.state.player.progress.grades![def.id] === 5, `${def.id}: at leisure it counts for itself`);
  check(gearAt(def, 6).length > 5 && gearAt(def) === def.gear, `${def.id}: gear for its level`);
  const part = openChest({ ...went.state, player: { ...run, run: { ...run.run!, alive: [inside[0].uid] }, progress: { ...run.progress, grades: {} } } }, "pt", () => 0.01);
  check(part.ok && part.state.player.progress.grades?.[def.id] === undefined, `${def.id}: short of a hundred it does not count`);
}
check(richer(4).pieces === 1 && richer(100).pieces === 3 && richer(4).gold > richer(3).gold, "a richer chest");
// A friend who follows meets the same ones.
const open = { crawl: "foundry" as const, runId: "abc", openedAt: NOON, hostName: "Ana", grade: 7, rules: ["haste", "crown"] as never };
const friend = enterCrawl({ ...base, player: { ...at(16), x: FIELD.x, y: FIELD.y } }, "pt", NOON + 1000, "zzz", open);
check(friend.ok && friend.state.player.run!.grade === 7 && friend.state.monsters.filter(({ uid, rare }) => uid.startsWith("crawl_") && rare).length === 2, "a friend follows into the same grade", friend.message);

// ---- the treasure and the light
const tooth = ITEMS.cub_tooth;
check(treasureWorth(at(20, { den: 10 }), "cub_tooth") === 1.5 && gearPower(at(20, { den: 20 }), tooth) === tooth.power! * 2 && gearPower(at(20), tooth) === tooth.power && giftsOf(at(20, { den: 20 }), tooth)[0].value === tooth.gifts![0].value * 2 && treasureWorth(at(20, { den: 90 }), "cub_tooth") === 2, "the treasure answers to the grades of its own dungeon");
check(gloryOf(at(30, { den: 20, chapel: 26 })) === 46 && gloryTier(46) === 3 && gloryTier(9) === 0 && gloryTier(999) === GLORY.length, "the light comes from all of them");
const seen = parseMessage(JSON.stringify(presenceFromPlayer(at(30, { den: 46 }), { id: "x1", name: "Pega" } as never)));
check(seen?.type === "presence" && seen.glory === 46, "and friends see it");
check(JSON.stringify(sanitizeProgress({ grades: { den: 4, maze: 2, nowhere: 5, belly: -3, hold: "x" } }).grades) === JSON.stringify({ den: 4, maze: 2 }), "saved, and only what is real");

// ---- the beat
let tempo = nextTempo(undefined, 0, false);
check(tempo.n === 1 && tempo.gives === 1, "the first spell is only a spell");
for (let i = 1; i < CLIMAX - 1; i += 1) tempo = nextTempo(tempo, i * 2000, true);
check(tempo.n === CLIMAX - 1 && tempo.gives > 1.2 && nextTempo(tempo, 20_000, true).peak === true && nextTempo(tempo, 20_000, true).gives === 1.6 && nextTempo(tempo, 20_000, false).n === 4, "it grows, peaks, and a slip halves it");
check(nextTempo(tempo, 60_000, true).n === 1 && nextTempo(undefined, 0, false, true).n === 2 && nextTempo({ n: 3, until: 9000, gives: 1 }, 0, false, true).n === 5, "it goes out alone; a spoken one counts for two");

const env: Env = { lang: "pt", random: () => 0.5, fell: (s, m) => ({ ...s, monsters: s.monsters.filter(({ uid }) => uid !== m.uid) }) };
const strong = { ...at(24), x: FIELD.x, y: FIELD.y, hp: 9000, maxHp: 9000, mana: 9000, maxMana: 9000 };
const stage = (templateId: string, share: number, change: Partial<MapMonster> = {}): GameState => { const { maxHp } = MONSTERS[templateId]; return { ...base, player: strong, monsters: [{ uid: "b", templateId, x: FIELD.x + 3, y: FIELD.y, hp: Math.floor(maxHp * share), maxHp, ...change }], activeMonsterUid: "b", battle: { ...battleOf({}), foes: { b: fresh(1000) } } } as unknown as GameState; };
const spell = kit(strong)[0]!.id;
const press = (state: GameState, now: number, spoken = false) => cast(state, spell, now, env, undefined, undefined, spoken).state;
const s = press(stage("nameless_king", 1), 1000);
const free = battleOf(s).breath;
check(free === 1000 + BREATH && battleOf(s).tempo!.n === 1, "one spell");
const again = { ...s, battle: { ...battleOf(s), ready: {} } };
const early = press(again, free - 200);
check(battleOf(early).onBeat === true && battleOf(press(press(again, free - 600), free - 200)).onBeat === false, "just ahead is on the beat; hammering is not");
check(battleOf(pulse(early, free + 20, env).state).tempo!.n === 2, "what was asked for on the beat keeps it when it comes out");
check(battleOf(press(again, free + 300)).tempo!.n === 2 && battleOf(press(again, free + 1500)).tempo!.n === 1 && battleOf(press(again, free + 1500, true)).tempo!.n === 3, "a little late still counts, much later does not, and the voice always does");

// ---- the moments of the bosses
for (const { id, boss } of Object.values(MONSTERS)) if (boss) check(actsOf(id).length === 2 && actsOf(id)[0] !== actsOf(id)[1], `${id}: two moments of its own`);
const start = (kind: ActKind) => {
  const id = Object.values(MONSTERS).find(({ id, boss }) => boss && actsOf(id)[0] === kind)!.id;
  let now = 2000; const out: Happening[] = [];
  let state = stage(id, ACT_AT[0] - 0.01);
  const run = (ms: number, each?: (state: GameState) => GameState) => { for (const end = now + ms; now < end;) { now += 100; const step = pulse(state, now, env); state = each ? each(step.state) : step.state; out.push(...step.out); } };
  run(100);
  return { id, out, run, get now() { return now; }, get state() { return state; }, set state(next: GameState) { state = next; }, act: () => battleOf(state).foes.b?.act, boss: () => state.monsters.find(({ uid }) => uid === "b")! };
};
for (const kind of ["shell", "chant", "refuge", "cross", "brood", "stars"] as ActKind[]) {
  const fight = start(kind);
  check(fight.act()?.kind === kind && fight.out.some((event) => event.kind === "say" && event.text.startsWith(ACT_WORDS[kind].pt[0])), `${kind}: it says so`, fight.act());
  const before = fight.state.player.hp;
  fight.run(17_500, (state) => ({ ...state, battle: { ...battleOf(state), chase: undefined, prey: undefined, swing: Infinity, foes: { ...battleOf(state).foes, ...(battleOf(state).foes.b ? { b: { ...battleOf(state).foes.b, blow: Infinity } } : {}) } } }));
  check(fight.act() === undefined && battleOf(fight.state).foes.b?.acts === 1, `${kind}: it ends, and only comes once`, fight.act());
  if (kind !== "brood") check(fight.state.player.hp < before, `${kind}: standing still hurts`);
}
const crust = start("shell");
crust.state = { ...crust.state, battle: { ...battleOf(crust.state), foes: { b: { ...battleOf(crust.state).foes.b, act: { ...crust.act()!, left: 0 } } } } };
crust.run(100);
check(crust.act()?.kind === "open" && SHELL_BLOWS > 4, "the crust breaks and leaves it exposed");
const song = start("chant");
song.state = { ...song.state, monsters: [{ ...song.boss(), hp: Math.floor(song.act()!.left - song.boss().maxHp * CHANT_SHARE) - 1 }] };
song.run(100);
check(song.act()?.kind === "open", "hurt enough, it stops singing");
const lonely = start("brood");
check(lonely.state.monsters.length === 4, "three servants come", lonely.state.monsters.length);
lonely.state = { ...lonely.state, monsters: [lonely.boss()] };
lonely.run(100);
check(lonely.act()?.kind === "open", "without them it is exposed");
const storm = start("refuge");
storm.run(900);
const wave = battleOf(storm.state).coming.find((coming) => coming.kind === "trick" && coming.trick.safe);
check(wave?.kind === "trick" && wave.trick.safe!.length >= 1 && sheltered(wave.trick, wave.trick.safe![0]) && !sheltered(wave.trick, storm.state.player), "there is somewhere to run to");
if (wave?.kind === "trick") {
  const hp = storm.state.player.hp;
  storm.state = { ...storm.state, player: { ...storm.state.player, x: wave.trick.safe![0].x, y: wave.trick.safe![0].y } };
  storm.run(2000, (state) => ({ ...state, battle: { ...battleOf(state), foes: { b: { ...battleOf(state).foes.b, blow: Infinity } } } }));
  check(storm.state.player.hp >= hp, "and there it does not burn");
}

// ---- the rules
const ruled = (rule: string, templateId = "wolf"): GameState => { const state = stage(templateId, 1); return { ...state, player: { ...state.player, run: { crawl: "den", grade: 5, rules: [rule], enteredAt: 0, sealed: true, alive: ["b"], gold: 0, loot: {}, materials: {} } } } as unknown as GameState; };
let sky = ruled("stars"); let fell = 0;
for (let now = 2000; now < 18_000; now += 100) { const step = pulse(sky, now, env); sky = step.state; fell += battleOf(sky).coming.filter((coming) => coming.kind === "ember" && coming.at === now + 1100).length; }
check(fell === 2, "stars fall now and then", fell);
let ember = ruled("embers");
ember = { ...ember, monsters: [{ ...ember.monsters[0], hp: 1 }] };
ember = press(ember, 2000);
for (let now = 2100; now < 3000; now += 100) ember = pulse(ember, now, env).state;
check(ember.monsters.length === 0 && battleOf(ember).coming.some(({ kind }) => kind === "ember"), "the fallen leave an ember");

// ---- the wall is somewhere
const wins = (grade: number) => [3, 11, 19].filter((seed) => duel("elemental", [2], 30, ["blind_astronomer"], seed, { potions: 4, limit: 200, grade }).won).length;
check(wins(0) === 3 && wins(40) === 0, "the first is won, and a far one is not", [wins(0), wins(40)]);

if (failed > 0) { console.error(`${failed} failed`); process.exit(1); }
console.log("PASS grades, moments of the bosses and the beat");
