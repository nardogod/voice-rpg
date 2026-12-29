import { FIELD, dressedFor, duel, usual } from "./battle-sim.ts";
import { BRANCHES } from "../src/game/content/data.ts";
import { STYLES } from "../src/game/battle/arts.ts";
import type { BranchId } from "../src/game/types.ts";

/** How each trail does against one monster and against a crowd: `npx tsx scripts/horde-sim.ts 20 [branch]`. */
void FIELD;
const level = Number(process.argv[2] ?? 20);
const only = process.argv[3];
const crowd = Number(process.argv[4] ?? 6);
const kin = usual(level).length > 0 ? usual(level) : usual(level - 1);
const rows: string[] = [];
for (const branch of Object.keys(BRANCHES) as BranchId[]) {
  if (only && !only.split(",").includes(branch)) continue;
  for (const trail of [0, 1, 2]) {
    const tell = (size: number, lv: number) => {
      let won = 0, seconds = 0, felled = 0, left = 0;
      const times = 8;
      for (let seed = 1; seed <= times; seed += 1) {
        const foe = kin[seed % kin.length];
        const r = duel(branch, [trail], lv, Array.from({ length: size }, () => foe), seed, { potions: 6, limit: 150, dress: dressedFor(branch, lv), clever: true, kite: ["elemental", "hunter"].includes(branch) });
        won += Number(r.won); seconds += r.seconds; felled += r.felled; left += r.left;
      }
      return `${String(Math.round((won / times) * 100)).padStart(4)}% ${(seconds / Math.max(1, felled)).toFixed(1).padStart(5)}s/kill ${String(Math.round((left / times) * 100)).padStart(3)}hp`;
    };
    rows.push(`${STYLES[branch].pt[trail].padEnd(15)} 1:${tell(1, level)}  | ${crowd}:${tell(crowd, level)}`);
  }
}
console.log(rows.join("\n"));
