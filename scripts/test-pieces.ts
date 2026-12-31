import { trailArts } from "../src/game/battle/arts.ts";
import { aimAt, cast, pulse, type Env } from "../src/game/battle/engine.ts";
import { battleOf } from "../src/game/battle/state.ts";
import { stepMs } from "../src/game/player/pace.ts";
import { FIELD } from "./battle-sim.ts";
import { createInitialState } from "./kitted.ts";
import { BRANCHES, ITEMS } from "../src/game/content/data.ts";
import { BOTH, MILESTONES, perkSum } from "../src/game/player/mastery.ts";
import { WEAR_SLOTS, chooseWear, makeOf, openWear, pairOf, pieceEdge, pieceOf, trainPieces } from "../src/game/player/pieces.ts";
import { sanitizeProgress } from "../src/game/player/progress.ts";
import type { BranchId, GameState, MapMonster, PerkKind, PlayerState } from "../src/game/types.ts";
import { hero } from "./balance-sim.ts";

/** Helmet, legs and boots: levels of their own and a gift at each milestone, by make and by trail. */
let failed = 0;
const check = (ok: boolean, text: string, seen?: unknown) => { console.log(`${ok ? "PASS" : "FAIL"}  ${text}${ok ? "" : ` (${JSON.stringify(seen)})`}`); if (!ok) failed += 1; };
const CLASSES: BranchId[] = ["guardian", "berserker", "elemental", "curse", "classic", "naturalist", "hunter", "assassin"];
const with_ = (p: PlayerState, progress: Partial<PlayerState["progress"]>): PlayerState => ({ ...p, progress: { ...p.progress, ...progress } });
const at = (p: PlayerState, xp: number) => with_(p, { wear: Object.fromEntries(WEAR_SLOTS.map((slot) => [slot, { xp }])) });

const wrong: string[] = [];
const ALIVE = ["scar", "stand", "feast", "gore", "verse", "seep", "soak", "leech", "regen", "guard", "block", "heal", "ward"];
const PACE = ["loose", "pace", "quick", "hold", "spur", "flow", "speed", "evade", "flee", "mana"];
const names = new Map<string, string>();
for (const branch of CLASSES) for (const trail of [0, 1, 2]) for (const slot of WEAR_SLOTS) for (const tier of [0, 1, 2, 3]) {
  const pair = pairOf(hero(branch, 20, trail, true), slot, tier);
  const at_ = `${branch} ${trail} ${slot} ${tier}`;
  if (pair[0].kind === pair[1].kind || pair.some(({ value, name }) => !(value > 0) || !name && slot !== "legs") || !pair[0].name) wrong.push(at_);
  if (slot === "head" && pair.some(({ kind }) => !ALIVE.includes(kind)) || slot === "boots" && pair.some(({ kind }) => !PACE.includes(kind)) || slot === "legs" && pair.some(({ kind }) => ALIVE.includes(kind))) wrong.push(`${at_}: out of place ${pair.map(({ kind }) => kind)}`);
  if (trail === 0) for (const entry of slot === "legs" ? [pair[0]] : pair) { if (names.has(entry.name!.pt)) wrong.push(`${entry.name!.pt} twice: ${at_}, ${names.get(entry.name!.pt)}`); names.set(entry.name!.pt, at_); }
}
check(wrong.length === 0, "the helmet keeps alive, the legs strike and the boots move, with two gifts at each milestone", wrong.slice(0, 8));
check(CLASSES.every((a) => CLASSES.every((b) => a === b || JSON.stringify([0, 1, 2, 3].map((t) => pairOf(hero(a, 20, 0, true), "head", t).map(({ kind }) => kind))) !== JSON.stringify([0, 1, 2, 3].map((t) => pairOf(hero(b, 20, 0, true), "head", t).map(({ kind }) => kind))))), "no two callings survive the same way");

// What each new gift does in a fight: the same fight with and without it.
let luck = 0.5;
const env: Env = { lang: "pt", random: () => luck, fell: (state, monster) => ({ ...state, monsters: state.monsters.filter((other) => other.uid !== monster.uid) }) };
const fight = (branch: BranchId, kind: PerkKind | null, value: number, foes: number, hp: number, share = 0.6): GameState => {
  const base = hero(branch, 20, 0, true);
  const ring = { ...ITEMS.leather_boots, id: "test_ring", kind: "ring", gifts: kind ? [{ kind, value }] : [] } as never;
  const player = { ...base, ...FIELD, equippedRing: ring, equipment: { ...base.equipment, ring }, hp: Math.round(base.maxHp * share) };
  return aimAt({ ...createInitialState(BRANCHES[branch].vocation, true, "pt", branch), started: true, player, activeMonsterUid: null, monsters: [[1, 0], [0, 1], [-1, 0]].slice(0, foes).map(([dx, dy], i): MapMonster => ({ uid: `f${i}`, templateId: "bear", x: FIELD.x + dx, y: FIELD.y + dy, hp, maxHp: 90_000 })) } as GameState, "f0", 1000, env).state;
};
const run = (state: GameState, ms: number, first?: string): GameState => { let s = state; if (first) { const c = cast(s, first, 1000, env); if (!c.ok) throw new Error(c.why); s = c.state; } for (let t = 1100; t <= 1000 + ms; t += 100) s = pulse(s, t, env).state; return s; };
/** The same, once everybody has joined in; the hand is kept still. */
const warm = (state: GameState): GameState => { let s = state; for (let t = 300; t <= 900; t += 100) s = pulse(s, t, env).state; return s; };
const strike = trailArts("elemental", 0)[0].id;
const [bare, fed] = [fight("elemental", null, 0, 1, 5), fight("elemental", "feast", 10, 1, 5)].map((s) => run(s, 900, strike));
check(bare.monsters.length === 0 && fed.player.hp - bare.player.hp >= Math.floor(fed.player.maxHp * 0.1) - 1, "a victory heals", [bare.player.hp, fed.player.hp]);
check((run(fight("elemental", "spur", 10, 1, 5), 900, strike).battle!.spur ?? 0) > 1000 && stepMs(run(fight("elemental", "spur", 30, 1, 5), 900, strike), 1950) < stepMs(bare, 1950), "and sends the feet running");
check(battleOf(run(fight("elemental", "flow", 1, 1, 5), 900, strike)).ready[strike] <= battleOf(bare).ready[strike] - 900, "and shortens the waits");
check(cast(warm(fight("elemental", "verse", 5, 1, 90_000)), strike, 1000, env).state.player.hp > cast(warm(fight("elemental", null, 0, 1, 90_000)), strike, 1000, env).state.player.hp, "a spell in a fight heals", Object.keys(battleOf(warm(fight("elemental", null, 0, 3, 90_000))).foes));
const hurt = (kind: PerkKind | null, value: number, share = 0.9, ms = 6000) => run(fight("guardian", kind, value, 3, 90_000, share), ms);
const plain = hurt(null, 0);
check(plain.player.hp < plain.player.maxHp * 0.9, "bears bite", plain.player.hp);
check(hurt("scar", 40).player.hp > plain.player.hp, "blows come back as health");
const soaked = hurt("soak", 30);
check(soaked.player.hp > plain.player.hp && soaked.player.mana < plain.player.mana, "or are paid in mana", [soaked.player.mana, plain.player.mana]);
check(hurt("stand", 30, 0.35, 3000).player.hp > hurt(null, 0, 0.35, 3000).player.hp, "firmer when badly hurt");
luck = 0.3;
check(hurt("evade", 35).player.hp > hurt(null, 0).player.hp, "a dodge is a blow less");
luck = 0.5;
const harmed = (kind: PerkKind | null, foes: number, hp: number) => { const s = warm(fight("elemental", kind, 50, foes, hp)); for (const m of s.monsters) s.battle!.foes[m.uid] ??= structuredClone(s.battle!.foes.f0); return s.monsters[0].hp - run(s, 700, strike).monsters[0].hp; };
check(harmed("open", 1, 90_000) > harmed(null, 1, 90_000) * 1.2 && harmed("open", 1, 60_000) === harmed(null, 1, 60_000), "harder on whoever is whole, and only on them");
check(harmed("mob", 3, 90_000) > harmed(null, 3, 90_000) * 1.2 && harmed("mob", 2, 90_000) === harmed(null, 2, 90_000), "harder among three, and only then", [harmed("mob", 3, 90_000), harmed(null, 3, 90_000), harmed("mob", 2, 90_000), harmed(null, 2, 90_000)]);
luck = 0.001;
const crit = (kind: PerkKind | null) => run(fight("hunter", kind, 3, 1, 90_000, 0.5), 1500).player.hp;
check(crit("gore") > crit(null), "a critical heals", [crit("gore"), crit(null)]);
luck = 0.5;
const ill = (kind: PerkKind | null) => { const s = warm(fight("assassin", kind, 60, 1, 90_000, 0.5)); s.battle!.foes.f0.dot = { until: 9000, next: 1100, each: 400, color: "#fff" }; return run(s, 3000).player.hp; };
check(ill("seep") > ill(null), "poison feeds", [ill("seep"), ill(null)]);
check(stepMs(fight("curse", "flee", 30, 1, 50, 0.3), 1000) < stepMs(fight("curse", null, 0, 1, 50, 0.3), 1000) && stepMs(fight("curse", "flee", 30, 1, 50, 0.9), 1000) === stepMs(fight("curse", null, 0, 1, 50, 0.9), 1000), "badly hurt, the legs run");

const raw = with_(hero("elemental", 20, 0, true), { wear: undefined, mastery: {} });
check(WEAR_SLOTS.every((slot) => makeOf(raw, slot) !== null && pieceOf(raw, slot).level === 1) && !chooseWear(raw, "head", 0, 0, false, "pt").ok, "a beginner has nothing to choose yet");
let grown = raw;
const told: string[] = [];
for (let i = 0; i < 4000 && pieceOf(grown, "head").level < 25; i += 1) { const step = trainPieces(grown, 1500, "pt"); grown = step.player; told.push(...step.lines); }
check(pieceOf(grown, "head").level >= 25 && told.length === 9 && openWear(grown) === 9, "each victory teaches, and each milestone asks for a choice", [told.length, openWear(grown)]);
let ok = true;
for (const pick of [0, 1] as const) { const { kind, value } = pairOf(grown, "head", 1)[pick]; const done = chooseWear(grown, "head", 1, pick, false, "pt"); ok = ok && done.ok && Math.abs(perkSum(done.player, kind) - perkSum(grown, kind) - value) < 0.02; }
check(ok, "the gift picked is the one that counts");
const picked = chooseWear(grown, "head", 1, 1, false, "pt").player;
check(perkSum({ ...picked, equipment: { ...picked.equipment, head: null } } as PlayerState, pairOf(picked, "head", 1)[1].kind) < perkSum(picked, pairOf(picked, "head", 1)[1].kind), "and only with the piece on");
check(!chooseWear(grown, "head", 1, 1, true, "pt").ok && !chooseWear(grown, "head", 3, 1, false, "pt").ok, "not in a fight, and not before its level");
const master = at(raw, 9_900_000);
check(pieceOf(master, "legs").level >= BOTH[2] && openWear(master) === 3 && !chooseWear(master, "legs", 0, 0, false, "pt").ok && MILESTONES.length === 4, "high up, the pairs work together", [pieceOf(master, "legs").level, openWear(master)]);
check(pieceEdge("plate", 20).kind === "guard" && pieceEdge("leather", 20).kind === "crit" && pieceEdge("cloth", 20).kind === "spell" && perkSum(at(raw, 900_000), "spell") > perkSum(raw, "spell"), "each level counts, by what the piece is made of");
check(JSON.stringify(pairOf(with_(grown, { arts: [2] }), "legs", 0)[1]) !== JSON.stringify(pairOf(grown, "legs", 0)[1]), "the trail changes the legs");
const kept = (p: unknown) => sanitizeProgress(JSON.parse(JSON.stringify(p))).wear;
check(JSON.stringify(kept(picked.progress)) === JSON.stringify(picked.progress.wear), "it is saved");
const old = kept({ ...grown.progress, wear: { head: { xp: 30000, picks: { cloth: 2, "0:1": 1 }, gift: 1 } } });
check(JSON.stringify(old) === JSON.stringify({ head: { xp: 30000 } }), "who had the powers of the pieces keeps the levels, and chooses again", old);
console.log(failed ? `${failed} failed` : "All good");
process.exit(failed ? 1 : 0);
