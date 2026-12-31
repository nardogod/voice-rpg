import { floorsWith } from "../src/game/content/tombs.ts";
import { createInitialState } from "../src/game/helpers.ts";
import { INITIAL_SPAWNS, MONSTERS } from "../src/game/content/data.ts";
import { followed, hauntsOf, questPrey, routeTo, setFollow, trackOf, trackedBeast, wayToQuest } from "../src/game/adventure/guide.ts";
import { guideWay } from "../src/game/adventure/guide.ts";
import { MONSTER_LEVEL } from "../src/game/player/progress.ts";
import { sanitizeProgress } from "../src/game/player/progress.ts";

/** A creature picked in the bestiary: the arrow leads to the nearest of its kind. */
let failed = 0;
const check = (ok: boolean, name: string, got?: unknown) => { if (!ok) failed += 1; console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : ` (${JSON.stringify(got)?.slice(0, 700)})`}`); };
const { player, monsters } = createInitialState("knight", true, "pt", "guardian");
const on = setFollow(player, trackOf("wolf"), "pt");
check(trackedBeast(on.player) === "wolf" && followed(on.player) === trackOf("wolf") && questPrey(on.player, []).get("wolf") === "quest", "it is followed, and marked on the map", on.message);
const way = wayToQuest(on.player, monsters)!;
const wolves = monsters.filter((m) => m.templateId === "wolf" && m.hp > 0);
check(wolves.some((m) => m.x === way.target.x && m.y === way.target.y) && way.steps === Math.min(...wolves.slice(0, 40).map((m) => routeTo(player, [m])?.length ?? 1e9), way.steps), "the way goes to the nearest one alive", way.target);
const none = wayToQuest(on.player, monsters.filter((m) => m.templateId !== "wolf"))!;
check(INITIAL_SPAWNS.some((s) => s.templateId === "wolf" && s.x === none.target.x && s.y === none.target.y), "with all of them down it goes to where they come back");
check(JSON.stringify(sanitizeProgress(on.player.progress).follow) === JSON.stringify(trackOf("wolf")) && Object.keys(MONSTERS).every((id) => trackOf(id).length < 40), "it is kept in the save");
check(trackedBeast(setFollow(on.player, null, "pt").player) === null && trackedBeast({ ...player, progress: { ...player.progress, follow: trackOf("nobody") } }) === null, "it can be let go, and nonsense is not followed");
const homeless = Object.keys(MONSTER_LEVEL).filter((id) => hauntsOf(id).length === 0);
console.log("      without a fixed place:", homeless.join(", ") || "none");
const lost = Object.keys(MONSTER_LEVEL).filter((id) => hauntsOf(id).length > 0 && !routeTo(player, hauntsOf(id)));
console.log("      no way there for a newcomer:", lost.join(", ") || "none");
check(homeless.length < 12 && lost.filter((id) => !id.startsWith("echo_") && floorsWith(id).length === 0).length < 8, "nearly every creature can be tracked", [homeless, lost]);
// ---- the way in pieces, frame by frame
for (const beast of ["wolf", "minotaur"]) {
  let who = setFollow(player, trackOf(beast), "pt").player;
  let [clock, slowest, frames, astray] = [0, 0, 0, 0];
  const first = wayToQuest(who, monsters)!;
  const step = () => { const from = performance.now(); const found = guideWay(who, monsters, beast, clock); slowest = Math.max(slowest, performance.now() - from); clock += 16; frames += 1; return found; };
  let now = step();
  while (!now && frames < 2000) now = step();
  const whole = now?.steps;
  let walked = 0;
  while (now && now.steps > 1 && walked < 400) { const next = now.path[0] ?? now.exit!; if (now.path[0] && Math.abs(next.x - who.x) + Math.abs(next.y - who.y) > 1) astray += 1; who = { ...who, x: next.x, y: next.y }; walked += 1; for (let i = 0; i < 12; i += 1) now = step() ?? now; }
  check(whole === first.steps && walked <= first.steps + 4 && astray === 0, `${beast}: worked out a little at a time, it is the same way, and one arrives by it`, [whole, first.steps, walked, astray]);
  console.log(`      ${beast}: ${whole} steps, the slowest frame took ${slowest.toFixed(1)} ms`);
}
{
  let who = setFollow(player, trackOf("wolf"), "pt").player;
  let now = null; for (let i = 0; i < 400 && !now; i += 1) now = guideWay(who, monsters, "side", i * 16);
  who = { ...who, x: who.x - 3 };
  const beside = guideWay(who, monsters, "side", 9000);
  check(Boolean(beside?.path[0]) && Math.abs(beside!.path[0].x - who.x) + Math.abs(beside!.path[0].y - who.y) === 1, "a few steps aside, the way still begins at one's feet", beside?.path.slice(0, 3));
}
if (failed > 0) { console.log(`\n${failed} checks failed`); process.exit(1); }
