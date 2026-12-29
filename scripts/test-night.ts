import { ARTS, MAX_RANK, trailArts } from "../src/game/battle/arts.ts";
import { aimAt, cast, pulse, type Env } from "../src/game/battle/engine.ts";
import { kit } from "../src/game/battle/state.ts";
import { DAY_MS, lightUp } from "../src/game/player/light.ts";
import { BRANCHES, ITEMS } from "../src/game/content/data.ts";
import { at } from "../src/game/content/atlas.ts";
import { DARK, NIGHT, inTheDark, isNight, nightHunt, nightPay } from "../src/game/player/night.ts";
import { changesOf } from "../src/game/ui/ArtBook.tsx";
import type { BranchId, GameState, PlayerState } from "../src/game/types.ts";
import { hero } from "./balance-sim.ts";
import { FIELD } from "./battle-sim.ts";

/** The night, the dark, and what a point in a spell says it changes. */
let failed = 0;
const check = (ok: boolean, text: string, seen?: unknown) => { console.log(`${ok ? "PASS" : "FAIL"}  ${text}${ok ? "" : ` (${JSON.stringify(seen)})`}`); if (!ok) failed += 1; };
const [noon, midnight] = [DAY_MS * 5 + 60_000, DAY_MS * 5.75];
const env: Env = { lang: "pt", random: () => 0.5, fell: (s) => s };
const who: PlayerState = { ...hero("elemental", 24, 0, true), x: FIELD.x, y: FIELD.y, hp: 90_000, maxHp: 90_000, mana: 9e4, maxMana: 9e4 };
const lit = lightUp(who, ITEMS.torch.light!, "torch", midnight)!;
check(!isNight(noon) && isNight(midnight) && !inTheDark(who, noon) && inTheDark(who, midnight) && !inTheDark(lit, midnight), "a torch ends the dark");
check(nightHunt(lit, midnight) && nightPay(lit, midnight) === NIGHT.xp && nightPay(who, noon) === 1, "but not the night");
const town = { ...who, ...at("vale", 32, 27) };
check(!inTheDark(town, midnight) && !nightHunt(town, midnight) && !inTheDark({ ...who, run: {} } as never, midnight), "cities and dungeons are spared");
const fight = (player: PlayerState, start: number) => {
  let s = { player, monsters: [{ uid: "f", templateId: "orc", x: FIELD.x + 1, y: FIELD.y, hp: 9e6, maxHp: 9e6 }], activeMonsterUid: "f", quests: [], logs: [], nextLogId: 1, hunt: null } as unknown as GameState;
  s = aimAt(s, "f", start, env).state;
  s = cast(s, kit(player)[0]!.id, start, env).state;
  for (let now = start; now < start + 20_000; now += 100) s = pulse(s, now, env).state;
  return { given: 9e6 - s.monsters[0].hp, taken: 90_000 - s.player.hp };
};
const [day, dark, night] = [fight(who, noon), fight(who, midnight), fight(lit, midnight)];
const near = (a: number, b: number) => Math.abs(a / b - 1) < 0.12;
check(near(night.given, day.given / NIGHT.hide) && near(night.taken, day.taken * NIGHT.atk), "with a light, only the night weighs", [day, night]);
check(near(dark.given, night.given * DARK.gives) && near(dark.taken, night.taken * DARK.takes), "without one, the dark weighs as well", [night, dark]);

for (const branch of Object.keys(BRANCHES) as BranchId[]) {
  const p = hero(branch, 30, 0, true);
  const mute = [0, 1, 2].flatMap((trail) => trailArts(branch, trail)).concat(ARTS.vita ? [ARTS.vita] : []).filter((art) => Array.from({ length: MAX_RANK - 1 }, (_, i) => changesOf(p, art, i + 1, i + 2, "pt")).slice(0, 4).some((list) => list.length === 0 || list.some(({ now, then }) => now === then || /NaN|undefined/.test(now + then)))).map(({ id }) => id);
  check(mute.length === 0, `${branch}: every point says what it changes`, mute);
}
console.log(failed ? `\n${failed} failed` : "\nAll good");
if (failed) process.exit(1);
