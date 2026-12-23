import { BRANCHES } from "../src/game/content/data.ts";
import { applyHealToPlayer } from "../src/game/combat/coop.ts";
import { createInitialState } from "../src/game/helpers.ts";
import { absorb, fadeOverheal, healOver, overhealCap } from "../src/game/combat/overheal.ts";
import { detonation, EMPTY_EFFECTS, effectsAfterCast, lacksCurses, layCurse } from "../src/game/combat/vocations.ts";

let failed = 0;
function check(ok: boolean, name: string, got?: unknown) {
  if (!ok) failed += 1;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : ` (${JSON.stringify(got)})`}`);
}
const base = createInitialState("mage", true, "pt", "classic").player;
const p = { ...base, maxHp: 100, hp: 90 };
const over = healOver(p, 30);
check(over.player.hp === 100 && over.player.overheal === 20 && over.healed === 10, "healing past full health turns into grey life", over);
check(healOver(p, 500).player.overheal === 30 && overhealCap(p) === 30, "grey life stops at 30% of the health");
check((healOver({ ...p, hp: 10 }, 30).player.overheal ?? 0) === 0, "a wounded player gets health first");
check(applyHealToPlayer(p, 30).player.overheal === 20, "a friend's healing makes grey life too");
check(JSON.stringify(absorb(over.player, 12)) === JSON.stringify({ overheal: 8, through: 0 }), "a blow comes out of the grey life first");
check(JSON.stringify(absorb(over.player, 50)) === JSON.stringify({ overheal: 0, through: 30 }), "what is left of the blow reaches the health");
let fading = healOver(p, 500).player;
let rounds = 0;
while (fading.overheal && rounds < 20) { fading = fadeOverheal(fading); rounds += 1; }
check(rounds === 4 && fading.hp === 100, "grey life drains in four rounds and leaves the health alone", rounds);

const curse = { ...createInitialState("mage", true, "pt", "curse").player, level: 24 };
const plague = BRANCHES.curse.spells.find((spell) => spell.id === "plague")!;
const one = layCurse({ ...EMPTY_EFFECTS }, curse);
const two = layCurse(one, curse);
check(lacksCurses(curse, one, plague) && !lacksCurses(curse, two, plague), "the burst needs two curses");
check(detonation(curse, layCurse(two, curse), plague) > detonation(curse, two, plague) && detonation(curse, one, plague) === 0, "more curses burst harder");
const after = effectsAfterCast(two, plague, curse);
check(after.curseStacks <= 1, "the burst uses the curses up", after.curseStacks);
if (failed) process.exit(1);
