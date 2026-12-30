import { hero, shieldFor } from "./balance-sim.ts";
import { dressedFor } from "./battle-sim.ts";
import { petLife } from "../src/game/battle/breeds.ts";
import { armOf, beastUnit, blowOn, bulwark, handOf, healForce, spellForce, swingForce, unitOf, usualBlow } from "../src/game/battle/might.ts";
import { holdOf } from "../src/game/battle/ways.ts";
import { BRANCHES, ITEMS } from "../src/game/content/data.ts";
import { STYLES } from "../src/game/battle/arts.ts";
import { nextLevel } from "../src/game/player/nextLevel.ts";
import type { BranchId, PlayerState } from "../src/game/types.ts";

/** Going up a level never makes anybody worse at anything, whatever they wear and however long they have worn it. */
let failed = 0;
const check = (ok: boolean, name: string, got?: unknown) => { if (!ok) failed += 1; console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : ` (${JSON.stringify(got)?.slice(0, 500)})`}`); };
const GEAR = [1, 4, 7, 10, 14, 20, 25, 30, 40, 60, 80];
const near = (a: number, b: number) => b >= a * 0.999999;
for (const branch of Object.keys(BRANCHES) as BranchId[]) for (const trail of [0, 1, 2]) {
  const worse: string[] = [];
  for (const worn of GEAR) {
    let before: Record<string, number> | null = null;
    for (let level = worn; level <= Math.min(100, worn + 14); level += 1) {
      const p = hero(branch, level, ...dressedFor(branch, worn));
      const player = { ...p, progress: { ...p.progress, arts: [trail] } } as PlayerState;
      const now: Record<string, number> = {
        spell: unitOf(player) * spellForce(player), low: handOf(player, 0) * swingForce(player), high: handOf(player, 1) * swingForce(player), heal: healForce(player), beast: beastUnit(player), pet: petLife(player, "wolf", 3),
        bears: player.maxHp / blowOn(player, usualBlow(worn)), later: player.maxHp / blowOn(player, usualBlow(Math.min(100, worn + 14))), hp: player.maxHp, mp: player.maxMana,
      };
      if (before) for (const id in now) if (!near(before[id], now[id])) worse.push(`${id} gear ${worn} at ${level}: ${before[id].toFixed(2)} > ${now[id].toFixed(2)}`);
      before = now;
      // And what the panel promises, also to somebody whose hand is behind.
      if (level < 100) for (const callings of [undefined, { [`${branch}:${trail}`]: 500 }]) for (const { id, now: a, then: b } of nextLevel({ ...player, xp: 0, progress: { ...player.progress, ...(callings ? { callings } : {}) } } as PlayerState, "level", "en")) if (parseFloat(b.replace(/,/g, "")) < parseFloat(a.replace(/,/g, ""))) worse.push(`panel ${id} gear ${worn} at ${level}${callings ? " green" : ""}: ${a} > ${b}`);
    }
  }
  check(worse.length === 0, `${branch}, ${STYLES[branch].en[trail]}: every level is a step up`, [worse.length, ...worse.slice(0, 6)]);
}
const plain = hero("guardian", 20, ...dressedFor("guardian", 7));
const fresh = hero("guardian", 20, ...dressedFor("guardian", 20));
check(Boolean(armOf(plain)) && unitOf(fresh) > unitOf(plain) * 1.15 && blowOn(plain, usualBlow(20)) > blowOn(fresh, usualBlow(20)) * 1.15, "and gear of the level is still well worth it", [unitOf(plain), unitOf(fresh)]);
// ---- the weight behind the shield
const wall = { ...fresh, equipment: { ...fresh.equipment, weapon: null, shield: shieldFor(20) }, equippedWeapon: null, progress: { ...fresh.progress, arts: [0] } } as PlayerState;
const thin = { ...wall, equipment: { ...wall.equipment, head: null, legs: null } } as PlayerState;
const gritty = { ...wall, progress: { ...wall.progress, traits: { grit: 15 } } } as PlayerState;
const sword = { ...gritty, equipment: { ...gritty.equipment, weapon: fresh.equipment.weapon }, progress: { ...gritty.progress, arts: [2] } } as PlayerState;
check(bulwark(wall) > bulwark(thin) && bulwark(wall) > 2 && bulwark(wall) < 8, "with the shield, defence is worth a little damage", [bulwark(thin), bulwark(wall)]);
check(Math.abs(bulwark(gritty) - bulwark(wall) - 4.5) < 0.01 && bulwark(sword) === 0 && bulwark(hero("berserker", 20, ...dressedFor("berserker", 20))) === 0, "so is Grit, and only there", [bulwark(gritty), bulwark(sword)]);
// ---- training is felt, each in its own way
const skilled = (branch: BranchId, trail: number, arm: number, word: number, level = 30): PlayerState => { const p = hero(branch, level, ...dressedFor(branch, level)); const at = (n: number) => ({ level: n, tries: 0 }); return { ...p, progress: { ...p.progress, arts: [trail] }, skills: { ...p.skills, magic: at(word), sword: at(arm), axe: at(arm), club: at(arm), distance: at(arm), shielding: at(arm) } } as PlayerState; };
const blow = (p: PlayerState) => handOf(p, 0.5) * swingForce(p), cast = (p: PlayerState) => unitOf(p) * spellForce(p);
const gain = (branch: BranchId, trail: number, of: (p: PlayerState) => number, caster = false) => of(skilled(branch, trail, caster ? 31 : 55, caster ? 45 : 9)) / of(skilled(branch, trail, caster ? 31 : 20, caster ? 12 : 9));
const all = { guardian: gain("guardian", 2, blow), berserker: gain("berserker", 1, blow), assassin: gain("assassin", 0, blow), hunter: gain("hunter", 0, blow) };
check(Object.values(all).every((much) => much > 1.3) && all.berserker === Math.max(...Object.values(all)), "the arm makes a great difference to who fights with it, and most of all to the Berserker", all);
check(gain("berserker", 1, cast) > 1.2 && gain("hunter", 0, cast) > 1.15 && gain("elemental", 0, cast, true) > 1.25 && gain("classic", 0, healForce, true) > 1.2, "it is in the spells as well, and magic makes the mage", [gain("berserker", 1, cast), gain("elemental", 0, cast, true)]);
const great = holdOf(skilled("berserker", 1, 31, 9), { ...ITEMS.dawn_sword }), knife = holdOf(skilled("assassin", 0, 31, 9), ITEMS.dawn_dagger ?? ITEMS.wolf_dagger);
check(great.wait === 1.85 && great.blow > 2.1 && great.wait > knife.wait * 1.8, "the greatsword is the slowest hand and the heaviest", [great, knife]);
if (failed > 0) { console.error(`\n${failed} level-up tests failed`); process.exit(1); }
console.log("\nAll level-up tests passed");
