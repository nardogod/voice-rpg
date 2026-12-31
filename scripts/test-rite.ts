import { QUESTS, QUEST_ITEMS, RITE, RITE_AT, atRite, questStatus, riteStep } from "../src/game/adventure/story.ts";
import { artFor, hasSecondLife } from "../src/game/battle/state.ts";
import { vitaShare } from "../src/game/battle/might.ts";
import { MONSTERS, TILE_GRID, INITIAL_SPAWNS } from "../src/game/content/data.ts";
import { sanitizeProgress } from "../src/game/player/progress.ts";
import { isWalkable } from "../src/game/helpers.ts";
import { hero } from "./balance-sim.ts";
import type { BranchId, PlayerState } from "../src/game/types.ts";

/** The rite of the second life: three offerings, three words at a stone, and a stronger Vita. */
let failed = 0;
const check = (ok: boolean, name: string, got?: unknown) => { if (!ok) failed += 1; console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : ` (${JSON.stringify(got)?.slice(0, 400)})`}`); };
const quest = QUESTS.find(({ id }) => id === RITE)!;
const at = (branch: BranchId, level: number, more: Partial<PlayerState["progress"]> = {}): PlayerState => { const p = hero(branch, level, 2, true); return { ...p, progress: { ...p.progress, ...more } }; };
check(questStatus(at("curse", 11), quest) === "locked" && questStatus(at("curse", 12), quest) === "offer" && questStatus(at("guardian", 12), quest) === "offer", "open to every calling from level twelve");
check(Object.keys(quest.items).filter((id) => id !== "rite_flame").every((id) => QUEST_ITEMS[id].from!.monsters.every((m) => MONSTERS[m].level <= 12 && INITIAL_SPAWNS.some((s) => s.templateId === m))), "the offerings are within reach of whoever may do it");
check([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([i, j]) => isWalkable(TILE_GRID[RITE_AT.y + j][RITE_AT.x + i])), "one can stand beside the stone");
const doing = at("elemental", 14, { story: { [RITE]: "active" }, questItems: { rite_wax: 3, rite_light: 3, rite_linen: 2 } });
const near = { x: RITE_AT.x + 1, y: RITE_AT.y };
check(!atRite(doing) && riteStep({ ...doing, ...near }, "pt") === null, "with an offering missing the stone says nothing");
let p: PlayerState = { ...doing, ...near, progress: { ...doing.progress, questItems: { rite_wax: 3, rite_light: 3, rite_linen: 3 } } };
check(riteStep({ ...p, x: p.x + 5 }, "pt") === null, "nor to whoever is far from it");
const said: string[] = [];
for (let i = 0; i < 4; i += 1) { const step = riteStep(p, "pt"); if (!step) break; said.push(step.line); p = step.player; }
check(said.length === 3 && new Set(said).size === 3 && questStatus(p, quest) === "ready", "three times, and then it is done", said);
const [before, after] = [at("elemental", 20), at("elemental", 20, { story: { [RITE]: "done" } })];
check(!hasSecondLife(before) && hasSecondLife(after) && artFor(after, "vita").name === "Vita II" && Math.abs(artFor(after, "vita").fx.heal! / artFor(before, "vita").fx.heal! - 1.25) < 0.01, "Vita II heals a quarter more", [artFor(before, "vita").fx, artFor(after, "vita").fx]);
check(["elemental", "curse"].every((b) => artFor(at(b as BranchId, 1), "vita").wait === 8) && artFor(at("classic", 1), "vita").wait === 6 && artFor(at("guardian", 1), "vita").wait === 10, "a mage waits eight seconds, a healer six, the others ten");
const [knight, sworn] = [at("guardian", 60), at("guardian", 60, { story: { [RITE]: "done" } })];
check(vitaShare(sworn, artFor(sworn, "vita")) >= 0.08 && vitaShare(knight, artFor(knight, "vita")) < 0.05, "and even a fighter gets something out of it", [vitaShare(knight, artFor(knight, "vita")), vitaShare(sworn, artFor(sworn, "vita"))]);
check(sanitizeProgress(JSON.parse(JSON.stringify(p.progress))).questItems.rite_flame === 3 && sanitizeProgress(JSON.parse(JSON.stringify(after.progress))).story[RITE] === "done", "a save keeps it");
if (failed > 0) { console.error(`${failed} rite test(s) failed`); process.exit(1); }
console.log("All rite tests passed");
