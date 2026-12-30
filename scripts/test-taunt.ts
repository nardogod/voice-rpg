import { hero } from "./balance-sim.ts";
import { FIELD, dressedFor } from "./battle-sim.ts";
import { ARTS } from "../src/game/battle/arts.ts";
import { TAUNT, cast, farBetween, pulse, taunt, type Env } from "../src/game/battle/engine.ts";
import { battleOf, type Mind } from "../src/game/battle/state.ts";
import { natureOf } from "../src/game/battle/temper.ts";
import { ITEMS, MONSTERS } from "../src/game/content/data.ts";
import { readShared, toShow } from "../src/game/online/sharedWorld.ts";
import type { BranchId, GameState, MapMonster } from "../src/game/types.ts";

/** Exeta Res, and what the great look at the warriors put right. */
let failed = 0;
const check = (ok: boolean, name: string, got?: unknown) => { if (!ok) failed += 1; console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : ` (${JSON.stringify(got)?.slice(0, 400)})`}`); };
const env: Env = { lang: "pt", random: () => 0.5, fell: (s) => s };
const scene = (branch: BranchId, trail: number, foes: [string, number, number][], level = 30): GameState => {
  const p = hero(branch, level, ...dressedFor(branch, level));
  const arm = branch === "berserker" && trail === 0 ? ITEMS.dawn_axe : p.equippedWeapon;
  const player = { ...p, ...FIELD, equippedWeapon: arm, equipment: { ...p.equipment, weapon: arm }, hp: 9e5, maxHp: 9e5, mana: 5000, maxMana: 5000, progress: { ...p.progress, arts: [trail] } };
  return { started: true, player, monsters: foes.map(([templateId, dx, dy], i): MapMonster => ({ uid: `f${i}`, templateId, x: FIELD.x + dx, y: FIELD.y + dy, hp: 9e6, maxHp: 9e6 })), activeMonsterUid: null, quests: [], logs: [], nextLogId: 1, effects: [] } as unknown as GameState;
};
const run = (s: GameState, from: number, ms: number): GameState => { let at = s; for (let t = from; t <= from + ms; t += 100) at = pulse(at, t, env).state; return at; };
const apart = (s: GameState, i = 0) => farBetween(s.monsters[i], s.player);
const minds = (s: GameState) => battleOf(s).foes;
const with_ = (s: GameState, uid: string, mind: Partial<Mind>): GameState => ({ ...s, battle: { ...battleOf(s), foes: { ...minds(s), [uid]: { mad: 1e9, step: 0, blow: 0, trick: 1e9, ...mind } } } });
const kindOf = (temper: string) => Object.values(MONSTERS).find((m) => !m.boss && natureOf(m.id).temper === temper && !natureOf(m.id).has("blink"))!.id;

const NOW = 100_000;
const archer = kindOf("archer");
const calm = with_(scene("guardian", 0, [[archer, 4, 0]]), "f0", {});
const called = taunt(calm, NOW, env);
check(called.ok && minds(called.state).f0.taunt === NOW + TAUNT.hold, "whoever hears is called", minds(called.state));
check(called.state.player.mana === calm.player.mana - TAUNT.mana, "it costs its mana");
check(apart(run(calm, NOW, 3500)) > 2 && apart(run(called.state, NOW, 3500)) <= 1.5, "an archer gives up its distance, and only when called", [apart(run(calm, NOW, 3500)), apart(run(called.state, NOW, 3500))]);
check(apart(run(run(called.state, NOW, 3500), NOW + 3600, 9000)) > 1.5, "and takes it back when it is over");
for (const temper of ["raider", "flitter", "hunter"]) { const s = run(taunt(with_(scene("guardian", 0, [[kindOf(temper), 4, 0]]), "f0", {}), NOW, env).state, NOW, 3000); check(apart(s) <= 1.5, `a ${temper} comes and stays`, apart(s)); }
const asleep = taunt(scene("guardian", 0, [["wolf", 5, 0], ["cyclops", 0, 4], ["cyclops", 9, 0]]), NOW, env);
check(Object.keys(minds(asleep.state)).sort().join() === "f0,f1", "it wakes who sleeps within reach, and nobody else", Object.keys(minds(asleep.state)));
const afraid = taunt(with_(with_(scene("guardian", 0, [["wolf", 3, 0]]), "f0", {}), "f0", { fear: NOW + 5000, bait: { id: "pet1", until: NOW + 5000 } }), NOW, env);
check(!minds(afraid.state).f0.fear && !minds(afraid.state).f0.bait, "fear and the bait of a beast are forgotten");

const empty = taunt(scene("guardian", 0, []), NOW, env);
check(!empty.ok && Boolean(empty.why) && empty.state.player.mana === 5000, "with nobody around it says so and costs nothing");
check(!taunt(called.state, NOW + 3000, env).ok && taunt(called.state, NOW + TAUNT.rest, env).ok, "it rests between two calls");
check(!taunt({ ...calm, player: { ...calm.player, mana: 3 } }, NOW, env).ok, "and asks for mana");
check(!taunt(scene("berserker", 0, [["wolf", 2, 0]]), NOW, env).ok, "it is the guardian's alone");

const event = called.out.find((e) => e.kind === "taunt");
check(event?.kind === "taunt" && event.foes.length === 1 && called.out.some((e) => e.kind === "number" && e.text === "!"), "the screen is told who heard", called.out);
const told = readShared(JSON.parse(JSON.stringify({ type: "show", events: toShow(called.out, calm.player) })), "p1", "friend", NOW);
check(told?.type === "show" && told.events.some((e) => e.kind === "taunt" && e.by === "friend" && e.foes[0].uid === "f0"), "and friends see it as well", told);
const junk = readShared({ type: "show", events: [{ kind: "taunt", x: 5, y: 5, reach: 6, foes: [null, 4, { uid: 3 }] }, { kind: "taunt", x: 5, y: 5, reach: 900 }] }, "p1", "friend", NOW);
check(junk?.type === "show" && junk.events.length === 1, "nonsense from the room is not drawn");

// ---- what was put right in the warriors
const hurt = (s: GameState) => s.monsters.map((m) => 9e6 - m.hp);
const ring: [string, number, number][] = [["cyclops", 1, 0], ["cyclops", -1, 0], ["cyclops", 0, 1]];
const still = (s: GameState) => ({ ...s, battle: { ...battleOf(s), foes: Object.fromEntries(s.monsters.map((m) => [m.uid, { mad: 1e9, step: 1e9, blow: 1e9, trick: 1e9 }])) } });
const plain = hurt(cast(still(scene("berserker", 2, ring)), "berserker_12", NOW, env).state);
const set = still(scene("berserker", 2, ring));
const twice = hurt(cast({ ...set, battle: { ...battleOf(set), buffs: { next: NOW + 5000 } } }, "berserker_12", NOW, env).state);
check(twice.every((much, i) => Math.abs(much / plain[i] - 2) < 0.02), "a doubled spell is doubled for everybody it lands on", [plain, twice]);
const bled = cast(still(scene("berserker", 0, [["cyclops", 1, 0]])), "berserker_40", NOW, env).state;
check(minds(bled).f0.dot?.element === "physical", "a bleeding is of steel, whatever its red");
const deep = minds(bled).f0.dot!.each;
const again = cast({ ...bled, battle: { ...battleOf(bled), breath: 0 } }, "berserker_00", NOW + 2000, env).state;
check(minds(again).f0.dot!.each === deep && minds(again).f0.dot!.until > minds(bled).f0.dot!.until, "a light wound does not close a deep one, it keeps it open", [deep, minds(again).f0.dot]);
if (failed > 0) { console.error(`\n${failed} taunt tests failed`); process.exit(1); }
console.log("\nAll taunt tests passed");
