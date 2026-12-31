import { ITEMS } from "../src/game/content/data.ts";
import { BOTH, MILESTONES, perkSum } from "../src/game/player/mastery.ts";
import { WEAR_SLOTS, chooseWear, makeOf, openWear, pairOf, pieceOf, trainPieces, type WearMake } from "../src/game/player/pieces.ts";
import { sanitizeProgress } from "../src/game/player/progress.ts";
import type { BranchId, PlayerState } from "../src/game/types.ts";
import { hero } from "./balance-sim.ts";

/** Helmet, legs and boots: levels of their own and a gift at each milestone, by make and by trail. */
let failed = 0;
const check = (ok: boolean, text: string, seen?: unknown) => { console.log(`${ok ? "PASS" : "FAIL"}  ${text}${ok ? "" : ` (${JSON.stringify(seen)})`}`); if (!ok) failed += 1; };
const CLASSES: BranchId[] = ["guardian", "berserker", "elemental", "curse", "classic", "naturalist", "hunter", "assassin"];
const with_ = (p: PlayerState, progress: Partial<PlayerState["progress"]>): PlayerState => ({ ...p, progress: { ...p.progress, ...progress } });
const at = (p: PlayerState, xp: number) => with_(p, { wear: Object.fromEntries(WEAR_SLOTS.map((slot) => [slot, { xp }])) });

const wrong: string[] = [];
for (const branch of CLASSES) for (const trail of [0, 1, 2]) for (const make of ["plate", "leather", "cloth"] as WearMake[]) for (const slot of WEAR_SLOTS) for (const tier of [0, 1, 2, 3]) {
  const pair = pairOf(hero(branch, 20, trail, true), slot, make, tier);
  if (pair[0].kind === pair[1].kind || pair.some(({ value }) => !(value > 0))) wrong.push(`${branch} ${trail} ${make} ${slot} ${tier}`);
}
for (const branch of CLASSES) for (const trail of [0, 1, 2]) for (const slot of WEAR_SLOTS) {
  const p = hero(branch, 20, trail, true);
  const [third, last] = [pairOf(p, slot, "cloth", 2)[1], pairOf(p, slot, "cloth", 3)[1]];
  if (third.kind === last.kind && last.value < third.value) wrong.push(`${branch} ${trail} ${slot}: ${third.kind} ${third.value} then ${last.value}`);
}
check(wrong.length === 0, "two different gifts at every milestone, for every calling, trail and make", wrong.slice(0, 8));

const raw = with_(hero("elemental", 20, 0, true), { wear: undefined, mastery: {} });
check(WEAR_SLOTS.every((slot) => makeOf(raw, slot) !== null && pieceOf(raw, slot).level === 1) && !chooseWear(raw, "head", 0, 0, false, "pt").ok, "a beginner has nothing to choose yet");
let grown = raw;
const told: string[] = [];
for (let i = 0; i < 4000 && pieceOf(grown, "head").level < 25; i += 1) { const step = trainPieces(grown, 1500, "pt"); grown = step.player; told.push(...step.lines); }
check(pieceOf(grown, "head").level >= 25 && told.length === 9 && openWear(grown) === 9, "each victory teaches, and each milestone asks for a choice", [told.length, openWear(grown)]);
const make = makeOf(grown, "head")!;
let ok = true;
for (const pick of [0, 1] as const) { const { kind, value } = pairOf(grown, "head", make, 1)[pick]; const done = chooseWear(grown, "head", 1, pick, false, "pt"); ok = ok && done.ok && Math.abs(perkSum(done.player, kind) - perkSum(grown, kind) - value) < 0.02; }
check(ok, "the gift picked is the one that counts");
const picked = chooseWear(grown, "head", 1, 1, false, "pt").player;
check(perkSum({ ...picked, equipment: { ...picked.equipment, head: null } } as PlayerState, pairOf(picked, "head", make, 1)[1].kind) < perkSum(picked, pairOf(picked, "head", make, 1)[1].kind), "and only with the piece on");
check(!chooseWear(grown, "head", 1, 1, true, "pt").ok && !chooseWear(grown, "head", 3, 1, false, "pt").ok, "not in a fight, and not before its level");
const master = at(raw, 9_900_000);
check(pieceOf(master, "legs").level >= BOTH[2] && openWear(master) === 3 && !chooseWear(master, "legs", 0, 0, false, "pt").ok && MILESTONES.length === 4, "high up, the pairs work together", [pieceOf(master, "legs").level, openWear(master)]);
const other = Object.values(ITEMS).find((item) => item.kind === "helmet" && item.make && item.make !== make)!;
check(JSON.stringify(pairOf(grown, "head", other.make as WearMake, 0)[0]) !== JSON.stringify(pairOf(grown, "head", make, 0)[0]) && JSON.stringify(pairOf(with_(grown, { arts: [2] }), "head", make, 0)[1]) !== JSON.stringify(pairOf(grown, "head", make, 0)[1]), "the make and the trail each change their side");
const kept = (p: unknown) => sanitizeProgress(JSON.parse(JSON.stringify(p))).wear;
check(JSON.stringify(kept(picked.progress)) === JSON.stringify(picked.progress.wear), "it is saved");
const old = kept({ ...grown.progress, wear: { head: { xp: 30000, picks: { cloth: 2 }, gift: 1 } } });
check(JSON.stringify(old) === JSON.stringify({ head: { xp: 30000 } }), "who had the powers of the pieces keeps the levels, and chooses again", old);
console.log(failed ? `${failed} failed` : "All good");
process.exit(failed ? 1 : 0);
