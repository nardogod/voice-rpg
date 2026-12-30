import { hero } from "./balance-sim.ts";
import { FIELD, dressedFor } from "./battle-sim.ts";
import { ARTS, grown, trailArts } from "../src/game/battle/arts.ts";
import { aimAt, cast, pulse, type Env } from "../src/game/battle/engine.ts";
import { artFor, kit } from "../src/game/battle/state.ts";
import { LEVELS_A_RANK, MAX_SPELL, keepSpells, levelAt, practise, rankAt, spellReached, spellStanding, usesLeft } from "../src/game/battle/practice.ts";
import { BRANCHES } from "../src/game/content/data.ts";
import { keepCallings } from "../src/game/player/calling.ts";
import { sanitizeProgress } from "../src/game/player/progress.ts";
import type { BranchId, GameState, PlayerState } from "../src/game/types.ts";

/** Spells that rise with use: the scale, what teaches, and the passage from the days of points. */
let failed = 0;
const check = (ok: boolean, name: string, got?: unknown) => { if (!ok) failed += 1; console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : ` (${JSON.stringify(got)?.slice(0, 500)})`}`); };
const ALL = Object.keys(BRANCHES) as BranchId[];
const env: Env = { lang: "pt", random: () => 0.5, fell: (s) => s };
const make = (branch: BranchId, level: number, trail = 0, more: Partial<PlayerState["progress"]> = {}): PlayerState => { const p = hero(branch, level, ...dressedFor(branch, level)); return { ...p, ...FIELD, progress: { ...p.progress, arts: [trail], ...more } }; };
const scene = (player: PlayerState, foe = true): GameState => ({ started: true, player, monsters: foe ? [{ uid: "f0", templateId: "wolf", x: player.x + 1, y: player.y, hp: 9e6, maxHp: 9e6 }] : [], activeMonsterUid: null, quests: [], logs: [], nextLogId: 1, hunt: null }) as unknown as GameState;

check(rankAt(1) === 1 && rankAt(23) === 3 && rankAt(45) === 5 && rankAt(MAX_SPELL) === 10 && levelAt(4) === 34, "level 45 is the old fifth rank, and level 100 the tenth");
check(ALL.every((branch) => [0, 1, 2].every((trail) => [...trailArts(branch, trail), ARTS.vita].every((art) => { for (let level = 2; level <= MAX_SPELL; level += 1) { const [a, b] = [grown(art, rankAt(level - 1)), grown(art, rankAt(level))]; if (b.power < a.power || b.wait > a.wait || b.reach < a.reach || (b.fx.heal ?? 0) < (a.fx.heal ?? 0)) return false; } return true; }))), "no level ever makes a spell worse");

// ---- old characters
const { callings: _c, spells: _s, ...plain } = make("curse", 17).progress;
const base = make("curse", 17);
const old = keepCallings({ ...base, skills: { ...base.skills, magic: { level: 14, tries: 0 } }, progress: { ...plain, arts: [0], ranks: { curse_00: 4, curse_40: 3, curse_01: 2 } } } as PlayerState);
const kept = keepSpells(old);
const at = (player: PlayerState, id: string) => spellStanding(player, id).level;
check(at(kept, "curse_00") === 34 && at(kept, "curse_40") === 23 && at(kept, "curse_01") >= 12, "points become levels, and nothing starts lower", [at(kept, "curse_00"), at(kept, "curse_40"), at(kept, "curse_01")]);
check(ALL.every((branch) => [2, 8, 17, 30, 60, 100].every((level) => [1, 2, 3, 5, 10].every((rank) => { const { callings: _a, spells: _b, ...rest } = make(branch, level).progress; const was = keepCallings({ ...make(branch, level), progress: { ...rest, arts: [1], ranks: Object.fromEntries([...trailArts(branch, 1).map(({ id }) => id), "vita"].map((id) => [id, rank])) } } as PlayerState); const is = keepSpells(was); return [...trailArts(branch, 1).map(({ id }) => id), "vita"].every((id) => artFor(is, id).power >= artFor(was, id).power - 1e-9 && artFor(is, id).wait <= artFor(was, id).wait); }))), "whatever the class, the level and the points, no spell comes out weaker");
check(trailArts("curse", 0).slice(0, 8).every((art) => at(kept, art.id) >= 1) && at(kept, trailArts("curse", 0)[2].id) > 10 && at(kept, trailArts("curse", 0)[2].id) <= 17, "a spell without points gets the use it must have had", trailArts("curse", 0).map(({ id }) => at(kept, id)));
check(keepSpells(kept) === kept && Object.keys(keepSpells({ ...make("curse", 1), progress: { ...plain, arts: [0] } } as PlayerState).progress.spells!).length === 0, "it happens once, and a newcomer starts from nothing");
const poor = keepSpells({ ...old, skills: { ...old.skills, magic: { level: 0, tries: 0 } } });
check(at(poor, trailArts("curse", 0)[2].id) < at(kept, trailArts("curse", 0)[2].id), "who spent little mana is taken for somebody who cast little");
const saved = sanitizeProgress(JSON.parse(JSON.stringify({ ...kept.progress, spells: { ...kept.progress.spells, nothing: 40, curse_70: 1e12 } })));
check(saved.spells!.curse_00 === kept.progress.spells!.curse_00 && !("nothing" in saved.spells!) && saved.spells!.curse_70 === spellReached(100), "it is kept in the save, and nonsense is not");

// ---- use
const young = make("elemental", 17, 0, { spells: {} });
let s = aimAt(scene(young), "f0", 1000, env).state;
s = cast(s, "elemental_00", 1100, env).state;
check((s.player.progress.spells!.elemental_00 ?? 0) > 0 && !s.player.progress.spells!.elemental_40, "the spell that is cast learns, and no other", s.player.progress.spells);
let now = 1100; let casts = 1;
while (at(s.player, "elemental_00") < 2 && casts < 60) { now += 3000; s = { ...s, player: { ...s.player, mana: s.player.maxMana, hp: s.player.maxHp } }; s = pulse(s, now, env).state; s = cast(s, "elemental_00", now + 100, env).state; casts += 1; }
check(casts === usesLeft(young, ARTS.elemental_00), "the next level comes after as many uses as the window says", [casts, usesLeft(young, ARTS.elemental_00)]);
const alone = cast(scene({ ...young, hp: 5 }, false), "vita", 1000, env).state;
check(!alone.player.progress.spells!.vita, "with nobody around a spell teaches nothing");
const [below, above] = [practise({ ...young, progress: { ...young.progress, spells: { elemental_00: spellReached(16) } } }, "elemental_00", 10), practise({ ...young, progress: { ...young.progress, spells: { elemental_00: spellReached(17) } } }, "elemental_00", 10)];
check(below.player.progress.spells!.elemental_00 - spellReached(16) === 10 && above.player.progress.spells!.elemental_00 - spellReached(17) === 2.5, "past the level of the character a spell learns a quarter");
const pack = make("naturalist", 17, 2, { spells: {} });
let w = cast(aimAt(scene(pack), "f0", 1000, env).state, "naturalist_42", 1100, env).state;
const called = w.player.progress.spells!.naturalist_42 ?? 0;
for (let t = 1200; t < 12000; t += 100) w = pulse({ ...w, player: { ...w.player, hp: w.player.maxHp, mana: w.player.maxMana } }, t, env).state;
check(w.player.progress.spells!.naturalist_42 > called + 4, "every bite of a beast teaches the spell that called it", [called, w.player.progress.spells]);
const top = { ...young, level: 100, progress: { ...young.progress, spells: { elemental_00: spellReached(100) } } };
check(practise(top, "elemental_00", 50).player === top && kit(top)[0]!.power === grown(ARTS.elemental_00, 10).power && LEVELS_A_RANK === 11, "level 100 is the end of the road");

if (failed > 0) { console.log(`\n${failed} checks failed`); process.exit(1); }
