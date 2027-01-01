import { dressedFor, duel, grownAt, usual } from "./battle-sim.ts";
import { MONSTERS } from "../src/game/content/data.ts";
import type { BranchId } from "../src/game/types.ts";

/**
 * What the masteries, the pieces and the second degree make of a character, against every level of beasts and bosses:
 * `npx tsx scripts/grown-sim.ts [levels]`. "bare" has none of them, "worn" has them as high as its own level, "two" has
 * also raised its trail to the second degree.
 */
const CLASSES: BranchId[] = ["guardian", "berserker", "elemental", "curse", "classic", "naturalist", "hunter", "assassin"];
const kite = (branch: BranchId, trail: number) => ["hunter", "elemental", "curse"].includes(branch) || (branch === "classic" && trail !== 1);
export function measure(level: number, foes: (seed: number) => string[], how: "bare" | "worn" | "two", boss: boolean, trails = [0, 1, 2]) {
  let [won, left, seconds, n] = [0, 0, 0, 0];
  const lost: string[] = [];
  for (const branch of CLASSES) for (const trail of trails) for (const seed of boss ? [1] : [1, 2]) {
    const r = duel(branch, [trail], level, foes(seed), seed, { past: level > 10, potions: boss ? 8 : 2, limit: boss ? 400 : 120, dress: dressedFor(branch, level), clever: true, kite: kite(branch, trail), green: how === "bare", grown: how === "two" ? grownAt(branch, trail, level, true) : undefined });
    n += 1; won += Number(r.won); left += r.left; seconds += r.seconds; if (!r.won) lost.push(`${branch}${trail}`);
  }
  return { won: Math.round((won / n) * 100), left: Math.round((left / n) * 100), seconds: Math.round((seconds / n) * 10) / 10, lost };
}
if (process.argv[1]?.endsWith("grown-sim.ts")) {
  const levels = (process.argv[2] ?? "5,8,11,14,17,20,23,26,29,32,40,50,65,80,95").split(",").map(Number);
  const text = (r: ReturnType<typeof measure>) => `${String(r.won).padStart(3)}% ${String(r.left).padStart(3)}% ${String(r.seconds).padStart(5)}s`;
  for (const level of levels) {
    let near = level; while (usual(near).length === 0 && near > 1) near -= 1;
    const pack = (seed: number) => [0, 1].map((i) => usual(near)[(seed + i) % usual(near).length]);
    const lord = Object.values(MONSTERS).filter((m) => m.boss && m.level <= level && !m.id.startsWith("echo")).sort((a, b) => b.level - a.level)[0];
    const hows = level >= 20 ? (["bare", "worn", "two"] as const) : (["bare", "worn"] as const);
    console.log(`${String(level).padStart(3)} two beasts of ${near}: ${hows.map((how) => `${how} ${text(measure(level, pack, how, false))}`).join(" | ")}`);
    if (lord && lord.level >= level - 6) console.log(`    ${lord.id} (${lord.level}): ${hows.map((how) => `${how} ${text(measure(level, () => [lord.id], how, true))}`).join(" | ")}`);
  }
}
