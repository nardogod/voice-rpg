import { FAR, hero } from "./balance-sim.ts";
import { ITEMS } from "../src/game/content/data.ts";
import { swingForce, unitOf } from "../src/game/battle/might.ts";
import { incomingDamage } from "../src/game/combat/stats.ts";
import { RECIPES, craftSkill } from "../src/game/player/crafting.ts";
import { GROW_IDS, gains, levelRoad, levelsOf, nextStep, roadOf, skillWorth } from "../src/game/player/growth.ts";
import { MAX_TRADE_SKILL, tradeSkillXp } from "../src/game/player/gathering.ts";
import { MASTERIES, edgeOf, masteryXpFor, perkSum } from "../src/game/player/mastery.ts";
import { SKILL_IDS } from "../src/game/player/skills.ts";
import type { BranchId, PlayerState } from "../src/game/types.ts";

let failed = 0;
const check = (ok: boolean, name: string, got?: unknown) => { if (!ok) failed += 1; console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : ` (${JSON.stringify(got)})`}`); };
const BRANCHES: BranchId[] = ["guardian", "berserker", "elemental", "curse", "classic", "naturalist", "assassin", "hunter"];
const upTo = (level: number, each: (n: number) => number) => { let sum = 0; for (let i = 1; i < level; i += 1) sum += each(i); return sum; };
const bare = (branch: BranchId, level = 20): PlayerState => { const player = hero(branch, level, 0, FAR[branch]); return { ...player, progress: { ...player.progress, mastery: {}, perks: {}, trades: {}, crafts: {}, craftXp: 0 } }; };

for (const branch of BRANCHES) for (const lang of ["pt", "en"] as const) {
  const player = bare(branch);
  const roads = GROW_IDS.map((id) => roadOf(player, id, lang));
  check(roads.every((road) => road.now && road.each && road.steps.length > 0 && road.steps.at(-1)!.level <= road.max && road.steps.every((step) => step.opens.every((opening) => opening.text && !/undefined|NaN/.test(opening.text)))), `${branch} ${lang}: every circle has a road, and every level says what it gives`);
  check(levelRoad(player, lang).steps.length > 4 && SKILL_IDS.every((id) => /\d/.test(skillWorth(player, id, lang).now)), `${branch} ${lang}: the level and the fighting skills say what they are worth`);
}
const smith = roadOf(bare("guardian"), "smithing", "pt");
check(RECIPES.every((recipe) => { const step = smith.steps.find(({ level }) => level === recipe.needs); const listed = smith.steps.some((entry) => entry.opens.some(({ icon }) => icon && "item" in icon && icon.item === recipe.itemId)); return !listed || Boolean(step?.opens.some(({ text }) => text === ITEMS[recipe.itemId].namePt)); }), "a recipe stands at the level it asks for");
check(nextStep(roadOf(bare("guardian"), "mining", "pt"))?.level === 5, "from level 1 of Mining the next thing is at 5");

// What the road promises is what the rules give.
const plain = bare("guardian");
const kind = plain.equipment.weapon!.weaponFamily as "sword";
const trained = (id: string, level: number): PlayerState => ({ ...plain, progress: { ...plain.progress, mastery: { ...plain.progress.mastery, [id]: upTo(level, masteryXpFor) } } });
check(perkSum(plain, "basic") === 0 && perkSum(trained(kind, 11), "basic") === 4 && perkSum(trained(kind, 11), "spell") === 4 && unitOf(trained(kind, 30)) > unitOf(plain) && swingForce(plain) >= 1, "each level with a weapon adds to blows and spells", [perkSum(trained(kind, 11), "basic")]);
check(perkSum(trained("plate", 21), "guard") - perkSum(plain, "guard") === 3 && incomingDamage(trained("plate", 30), 400) < incomingDamage(plain, 400), "each level of armour holds back a little");
check(perkSum(trained("wand", 30), "spell") === 0, "a weapon that is not in the hand gives nothing");
check(MASTERIES.every(({ id }) => edgeOf(id).each * 29 <= 12), "no mastery is worth more than an eighth by its levels alone");

// Trades and the character grow apart.
import { GATHER_NODES, NODE_UNITS, gatherOnce, startGathering } from "../src/game/player/gathering.ts";
import { lookAround } from "../src/game/adventure/explore.ts";
const tree = GATHER_NODES.find((node) => node.trade === "woodcutting" && node.needs === 1)!;
let cutter = startGathering({ ...plain, x: tree.x + 1, y: tree.y }, false, "pt").player;
for (let i = 0; i < NODE_UNITS[2] && cutter.dig; i += 1) cutter = gatherOnce(cutter, false, "pt", () => 0.9).player;
check((cutter.progress.trades?.woodcutting ?? 0) > 100 && cutter.level === plain.level && cutter.xp === plain.xp, "cutting wood trains Woodcutting and nothing else", [cutter.progress.trades, cutter.xp]);
const walked = lookAround({ ...lookAround({ ...plain, x: 95, y: 20 }, "pt")!.player, x: 110, y: 24 }, "pt");
check(walked !== null && (walked.player.progress.chartXp ?? 0) > 0 && (walked.lines.length > 0 || walked.player.xp === plain.xp), "opening the map trains Cartography", [walked?.player.xp, walked?.lines]);

// The notice
const before = levelsOf(plain);
check(gains(before, plain, "pt").length === 0, "nothing went up, nothing is said");
const digger: PlayerState = { ...plain, progress: { ...plain.progress, trades: { mining: upTo(8, tradeSkillXp) } } };
const [told] = gains(before, digger, "pt");
check(told?.id === "mining" && told.level === 8 && told.opens.some(({ text }) => /Prata/.test(text)) && /nível 12/.test(told.next), "a level that opens something says what, and what comes next", told);
const done: PlayerState = { ...plain, progress: { ...plain.progress, crafts: { smithing: upTo(MAX_TRADE_SKILL, tradeSkillXp) } } };
check(craftSkill(done, "smithing").next === 0 && nextStep(roadOf(done, "smithing", "pt")) === null, "at the end of the road there is nothing left to promise");
console.log(failed ? `\n${failed} failed` : "\nAll growth tests passed");
process.exit(failed ? 1 : 0);
