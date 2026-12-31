import { aimAt, cast, pulse, reachOfWeapon, type Env, type Happening } from "../src/game/battle/engine.ts";
import { battleOf, wayMarks } from "../src/game/battle/state.ts";
import { GRIPS, WAYS } from "../src/game/battle/ways.ts";
import { BUILDS, TRAITS, buildTraits, manaBase, sanitizeTraits, setTraits, traitPoints, traitsLeft, traitsOf } from "../src/game/player/traits.ts";
import { applyXpLoss } from "../src/game/player/death.ts";
import { blowOn } from "../src/game/battle/might.ts";
import { sanitizeProgress } from "../src/game/player/progress.ts";
import { perkSum } from "../src/game/player/mastery.ts";
import { ITEMS } from "../src/game/content/data.ts";
import { hero } from "./balance-sim.ts";
import { FIELD, dressedFor } from "./battle-sim.ts";
import type { BranchId, GameState, PlayerState } from "../src/game/types.ts";

let failed = 0;
const check = (ok: boolean, name: string, got?: unknown) => { if (!ok) failed += 1; console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : ` (${JSON.stringify(got)})`}`); };
let seed = 7;
const random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 0x100000000; };
const env: Env = { lang: "pt", random, fell: (s, m) => ({ ...s, monsters: s.monsters.filter((o) => o.uid !== m.uid) }) };
const field = (branch: BranchId, trail: number, foes: [number, number, number?][], more: Partial<PlayerState> = {}): GameState => {
  const who = hero(branch, 18, ...dressedFor(branch, 18));
  const player = { ...who, ...FIELD, hp: 99_999, maxHp: 99_999, mana: 9999, maxMana: 999, ...more, progress: { ...who.progress, arts: [trail] } } as PlayerState;
  return { player, monsters: foes.map(([x, y, hp = 999_999], i) => ({ uid: `f${i}`, templateId: "cyclops", x: FIELD.x + x, y: FIELD.y + y, hp, maxHp: 999_999 })), activeMonsterUid: "f0", quests: [], logs: [], nextLogId: 1, hunt: null } as unknown as GameState;
};
const run = (state: GameState, from: number, ms: number) => { let s = state; const out: Happening[] = []; for (let now = from; now <= from + ms; now += 100) { const step = pulse(s, now, env); s = step.state; out.push(...step.out); } return { s, out }; };
/** Everybody is in the fight, and the first one is the target. */
const start = (state: GameState) => aimAt(state.monsters.slice(1).reduce((s, m) => aimAt(s, m.uid, 1000, { ...env, tied: () => true }).state, state), "f0", 1000, env).state;
const marks = (state: GameState, now: number) => wayMarks(state, now)?.n ?? -1;

// Each trail of the archers is played in its own way
check(new Set(Object.values(WAYS).flatMap((ways) => ways!.map(({ id }) => id))).size === 24, "twenty-four trails, twenty-four rules");
const still = run(start(field("hunter", 0, [[6, 0]])), 1000, 4500);
check(marks(still.s, 5500) === 5, "standing still fills the aim", marks(still.s, 5500));
const shot = cast(still.s, "hunter_00", 5500, env);
check(shot.ok && marks(shot.state, 5600) === 0, "a spell with full aim spends it");
const stepped = pulse({ ...still.s, player: { ...still.s.player, x: still.s.player.x - 1 } }, 5600, env).state;
check(marks(stepped, 5600) === 0, "and walking loses it");
const wind = run(start(field("hunter", 2, [[5, 0], [5, 2], [4, -2]], { equippedWeapon: ITEMS.ancient_shortbow, equipment: { ...hero("hunter", 18, 0, true).equipment, weapon: ITEMS.ancient_shortbow } })), 1000, 12_000);
check(marks(wind.s, 13_000) >= 4 && wind.s.monsters.filter((m) => m.hp < m.maxHp).length === 3, "arrows call the wind, and the wind sends them to others", marks(wind.s, 13_000));
const caught = cast(start(field("hunter", 1, [[3, 0]])), "hunter_41", 1000, env).state;
check(marks(run(caught, 1100, 900).s, 2000) === 1, "who is in the net counts as caught");
const poison = run(start(field("assassin", 0, [[1, 0]])), 1000, 9000);
check(battleOf(poison.s).foes.f0.doses === 5 && marks(poison.s, 10_000) === 5, "every cut is a dose, up to five", battleOf(poison.s).foes.f0.doses);
const weak = field("assassin", 0, [[1, 0, 150], [2, 1], [2, -1]]);
const plague = run(start(weak), 1000, 15_000);
check(!plague.s.monsters.some((m) => m.uid === "f0") && ["f1", "f2"].some((uid) => plague.s.monsters.find((m) => m.uid === uid)!.hp < 999_999), "and the poison of the dead goes on to others");
const dark = field("assassin", 1, [[1, 0]]);
check(marks(dark, 1000) === 1, "the ambush is ready before the fight");
const struck = run(start(dark), 1000, 1500);
check(marks(struck.s, 2500) === 0 && marks(run(struck.s, 2600, 6500).s, 9200) >= 0, "one blow spends it");
const dance = run(start(field("assassin", 2, [[1, 0]])), 1000, 8000);
check(marks(dance.s, 9000) === 5, "blows raise the rhythm", marks(dance.s, 9000));
const free = cast(dance.s, "assassin_02", 9000, env);
check(free.ok && free.state.player.mana === dance.s.player.mana, "and with full rhythm a spell is free");

// The weapon changes the hand
const swings = (weapon: string) => run(start(field("assassin", 1, [[1, 0]], { equippedWeapon: ITEMS[weapon], equipment: { ...hero("assassin", 18, 0, true).equipment, weapon: ITEMS[weapon] } })), 1000, 20_000).out.filter((e) => e.kind === "swing").length;
const [knife, bow, spear] = [swings("ancient_dagger"), swings("ancient_bow"), swings("ancient_spear")];
check(knife > bow && bow > spear, "a dagger is quicker than a bow, and a bow than a spear", [knife, bow, spear]);
check(Object.values(GRIPS).every(({ tells }) => tells.pt && tells.en), "every weapon says what its hand is like");
const line = run(start(field("hunter", 0, [[3, 0], [5, 0]], { equippedWeapon: ITEMS.ancient_spear, equipment: { ...hero("hunter", 18, 0, true).equipment, weapon: ITEMS.ancient_spear } })), 1000, 8000);
check(line.s.monsters.every((m) => m.hp < m.maxHp), "a spear goes through to whoever is behind");

// Points of the character
const who = hero("hunter", 18, 0, true);
const built = setTraits(who, buildTraits(BUILDS[0], traitPoints(who)), false, "pt");
check(traitPoints(who) === 17 * 3 && built.ok && traitsLeft(built.player) === 0 && perkSum(built.player, "speed") > 10 && perkSum(built.player, "crit") > 5, "three points for each level, and a ready style spends them all");
check(!setTraits(who, { might: 50, speed: 5 }, false, "pt").ok && !setTraits(who, { might: 2 }, true, "pt").ok, "no more points than were earned, and not in a fight");
check(TRAITS.length === 8 && TRAITS.every(({ id }) => setTraits(who, { [id]: 51 }, false, "pt").ok), "all of them may go into any one");
check(sanitizeTraits({ might: 9999, spoon: 3, aim: -2 })?.might === 297 && sanitizeTraits({ spoon: 1 }) === undefined, "damaged points are cleaned");
const bulky = setTraits(who, { life: 20, mana: 31 }, false, "pt").player;
check(Math.abs(bulky.maxHp / who.maxHp - 1.16) < 0.02 && Math.abs(bulky.maxMana / who.maxMana - 1.31) < 0.02 && Math.abs(manaBase(bulky) - who.maxMana) < 1 && Math.abs(blowOn(bulky, 100) / blowOn(who, 100) - 1) < 0.01, "more health and mana, for the same blows and prices");
const tough = setTraits(who, { grit: 51 }, false, "pt").player;
check(blowOn(tough, 100) < blowOn(who, 100) * 0.76 && blowOn(tough, 100) > 0, "defence softens each blow");
let poor = bulky;
for (let i = 0; i < 6; i += 1) poor = applyXpLoss(poor, 0.4).player;
check(poor.level < 12 && JSON.stringify(traitsOf(poor)) === JSON.stringify(traitsOf(bulky)) && traitPoints(poor) === 51 && setTraits(poor, { mana: 51 }, false, "pt").ok, "whoever falls and loses levels keeps every point, and may still move them", poor.level);
const kept = sanitizeProgress(JSON.parse(JSON.stringify({ ...who.progress, traits: { might: 10, aim: 7 } })));
check(kept.traits?.might === 30 && kept.traits.aim === 21 && kept.peak === 18 && JSON.stringify(sanitizeProgress(JSON.parse(JSON.stringify(kept))).traits) === JSON.stringify(kept.traits), "each point of the old days is worth three, once", kept.traits);
check(reachOfWeapon(setTraits(who, { aim: 51 }, false, "pt").player) > reachOfWeapon(who) + 1, "a good aim reaches further");
if (failed > 0) process.exit(1);
