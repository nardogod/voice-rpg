import { MONSTERS } from "../src/game/content/data.ts";
import { bossThick, foeArm, foeHide } from "../src/game/battle/might.ts";
import { measure } from "./grown-sim.ts";

/** Bosses are a fight for whoever has the masteries of the level: not a moment, and not a wall. */
let failed = 0;
const check = (ok: boolean, text: string, seen?: unknown) => { console.log(`${ok ? "PASS" : "FAIL"}  ${text}${ok ? "" : ` (${JSON.stringify(seen)})`}`); if (!ok) failed += 1; };
for (const id of ["eclipse_lord", "blind_astronomer", "nameless_king", "hunger", "the_hostess", "smudged_king", "chief_engineer", "deaf_judge"]) {
  const { level } = MONSTERS[id];
  const r = measure(level, () => [id], "worn", true, [0]);
  check(r.won >= 75 && r.seconds >= 50 && r.seconds <= 230, `${id} (${level}) takes ${r.seconds} s, and ${r.won}% win`, r);
}
check(Object.values(MONSTERS).every(({ id }) => bossThick(id) <= 1), "nobody is softer than before");
for (let level = 11; level < 100; level += 1) if (!(foeHide(level + 1) <= foeHide(level) * 1.03) || !(foeArm(level) > 0)) check(false, `level ${level + 1} is no easier than ${level}`, [foeHide(level), foeHide(level + 1)]);
console.log(failed ? `${failed} failed` : "All good");
process.exit(failed ? 1 : 0);
