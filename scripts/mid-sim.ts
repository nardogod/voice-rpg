import { dressedFor, duel, usual } from "./battle-sim.ts";
import { BRANCHES, MONSTERS } from "../src/game/content/data.ts";
import { STYLES } from "../src/game/battle/arts.ts";
import type { BranchId } from "../src/game/types.ts";

/** Every trail from level 11 to 25, on the wild side of the sea: `npx tsx scripts/mid-sim.ts bosses|packs [branch,branch]`. */
const [what = "packs", only] = process.argv.slice(2);
const LEVELS = [11, 14, 17, 20, 23, 25];
const kite = (branch: BranchId, trail: number) => branch === "hunter" || branch === "elemental" || branch === "curse" || (branch === "classic" && trail !== 1);
const near = (level: number) => (usual(level).length ? usual(level) : usual(level - 1));
const boss = (level: number) => Object.values(MONSTERS).filter((m) => m.boss && m.level <= level && !m.id.startsWith("echo")).sort((a, b) => b.level - a.level)[0].id;
const run = (branch: BranchId, trail: number, level: number, foes: (seed: number) => string[], potions: number, limit: number, times = 4) => {
  let won = 0, left = 0, seconds = 0;
  for (let seed = 1; seed <= times; seed += 1) { const r = duel(branch, [trail], level, foes(seed), seed, { past: true, potions, limit, dress: dressedFor(branch, level), clever: true, kite: kite(branch, trail) }); won += Number(r.won); left += r.left; seconds += r.seconds; }
  return { won: Math.round((won / times) * 100), left: Math.round((left / times) * 100), seconds: Math.round(seconds / times) };
};
const many = (size: number, level: number) => (seed: number) => Array.from({ length: size }, (_, i) => near(level)[(seed + i) % near(level).length]);
for (const branch of Object.keys(BRANCHES) as BranchId[]) {
  if (only && !only.split(",").includes(branch)) continue;
  for (const trail of [0, 1, 2]) {
    const cells = LEVELS.map((level) => {
      if (what === "packs") return [1, 2, 3].map((size) => { const r = run(branch, trail, level, many(size, level), size === 1 ? 0 : 3, 120); return size === 1 ? `${String(r.left).padStart(3)}/${String(r.seconds).padStart(2)}s` : String(r.won).padStart(3); }).join(" ");
      const own = run(branch, trail, level, () => [boss(level)], 8, 400, 3), far = run(branch, trail, level, () => ["nameless_king"], 25, 600, 2);
      return `${String(own.won).padStart(3)}/${String(own.seconds).padStart(3)}s ${String(far.won).padStart(3)}`;
    });
    console.log(`${STYLES[branch].pt[trail].padEnd(14)} ${cells.join(" | ")}`);
  }
}
