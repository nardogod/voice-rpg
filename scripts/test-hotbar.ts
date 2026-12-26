import { createInitialState } from "./kitted.ts";
import { hero } from "./balance-sim.ts";
import { sanitizeProgress } from "../src/game/player/progress.ts";
import { DEFAULT_KEYS, SLOTS, sanitizeBar } from "../src/game/player/barPlan.ts";
import { artOf, barEntries, barOf, bindKey, flipRows, keyLabel, keyName, moveTo, spokenKit, takeOff } from "../src/game/player/hotbar.ts";
import { kit } from "../src/game/battle/state.ts";
import { ITEMS } from "../src/game/content/data.ts";
import { DUNGEONS, claimHunt, dungeonById, dungeonOdds, startHunt, tripForecast } from "../src/game/adventure/dungeons.ts";
import { addInventoryItem } from "../src/game/helpers.ts";
import type { BarPlan, BranchId, GameState, PlayerState } from "../src/game/types.ts";

let failed = 0;
const check = (ok: boolean, name: string, got?: unknown) => { if (!ok) failed += 1; console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : ` (${JSON.stringify(got)})`}`); };
const mage = hero("elemental", 20, 0, true);
const using = (player: PlayerState, bar: BarPlan): PlayerState => ({ ...player, progress: { ...player.progress, bar } });
const ids = (player: PlayerState) => spokenKit(player).map((art) => art?.id ?? null).join();

for (const branch of ["guardian", "berserker", "elemental", "curse", "classic", "naturalist", "hunter", "assassin"] as BranchId[]) {
  const player = hero(branch, 30, 0, true);
  const { slots, out } = barOf(player);
  check(slots.length === SLOTS && [...slots.filter(Boolean), ...out].sort().join() === barEntries(player).sort().join(), `${branch}: everything it has is on the bar or beside it`, { slots, out });
  check(out.length === 0 || (!slots.includes(null) && out.every((entry) => entry.startsWith("cast:"))), `${branch}: nothing is left outside while there is room`, out);
}
check(ids(mage) === kit(mage).map((art) => art?.id ?? null).join() && barOf(mage).keys.join() === DEFAULT_KEYS.join(), "untouched, the numbers are the ones of before");
const moved = using(mage, moveTo(mage, 13, 10));
check(barOf(moved).slots[10] === "art:3" && barOf(moved).slots[13] === "art:0" && spokenKit(moved)[0]?.id === kit(mage)[3]?.id, "two spells change places, and the spoken numbers follow");
check([...spokenKit(moved)].map((art) => art?.id).sort().join() === kit(mage).map((art) => art?.id).sort().join(), "no spell is lost on the way");
const other = { ...moved, progress: { ...moved.progress, arts: [2] } };
check(artOf(other, "art:3")?.id !== artOf(moved, "art:3")?.id && barOf(other).slots.join() === barOf(moved).slots.join(), "another trail keeps the order of its places");
const off = using(moved, takeOff(moved, 10));
check(barOf(off).slots[10] === null && barOf(off).out.includes("art:3") && spokenKit(off).length === 9, "what is taken off stays off and can still be said");
check(barOf(using(off, moveTo(off, "art:3", 0))).slots[0] === "art:3" && barOf(using(off, moveTo(off, "art:3", 0))).out.join() === "tool:hp", "it goes back on, and pushes out what was there");
const flipped = using(mage, flipRows(mage));
check(barOf(flipped).slots[0] === "art:0" && barOf(flipped).slots[10] === "tool:hp" && barOf(flipped).keys[0] === "f1" && ids(flipped) === ids(mage), "the rows swap and the keys stay");
const bound = using(mage, bindKey(mage, 0, "shift+q")!);
check(barOf(bound).keys[0] === "shift+q" && new Set(barOf(using(bound, bindKey(bound, 1, "shift+q")!)).keys).size === SLOTS, "a key belongs to one slot");
check(["w", "arrowup", "enter", "escape", "tab", "m", "shift+w"].every((key) => bindKey(mage, 0, key) === null), "walking and windows keep their keys");
check(keyName({ key: "!", code: "Digit1", shiftKey: true }) === "shift+1" && keyName({ key: "&", code: "Digit1" }) === "1" && keyName({ key: "Shift" }) === null && keyLabel("shift+f2") === "\u21e7F2", "keys are named by their place");
check(JSON.stringify(sanitizeProgress(JSON.parse(JSON.stringify(bound.progress))).bar) === JSON.stringify(bound.progress.bar), "the bar survives a reload");
const odd = sanitizeBar({ slots: Array(SLOTS).fill("art:1"), keys: Array(SLOTS).fill("w"), off: ["<b>"] })!;
check(odd.slots.filter(Boolean).length === 1 && odd.keys.join() === DEFAULT_KEYS.join() && odd.off.length === 0 && sanitizeBar({ slots: [] }) === undefined, "a spoiled save falls back to the usual bar", odd);

// The forecast of the AFK hunt against many journeys played out
const base = createInitialState("knight", true, "pt", "guardian");
for (const potions of [0, 400]) {
  const inventory = potions ? addInventoryItem(addInventoryItem(base.player.inventory, ITEMS.health_potion, potions), ITEMS.mana_potion, potions) : base.player.inventory.filter(({ item }) => item.kind !== "consumable");
  const home: GameState = { ...base, player: { ...hero("guardian", 6, 1, false), x: base.player.x, y: base.player.y, inventory } };
  const den = dungeonById(DUNGEONS[0].id);
  const plan = tripForecast(home.player, den, 6, "normal", 4, dungeonOdds(home.player, den.id, "balanced", undefined, { level: 6 }));
  const sums = [0, 0, 0];
  for (let i = 0; i < 150; i += 1) {
    const { report } = claimHunt(startHunt(home, den.id, "balanced", "pt", 1000 + i * 7919, { level: 6, hours: 4 }).state, "pt", 1000 + i * 7919 + 4 * 3_600_000);
    sums[0] += report!.wins / 150; sums[1] += (report!.gold + report!.goldLeft) / 150; sums[2] += report!.common / 150;
    if (i === 0) check(report!.trail?.length === report!.runs && report!.asked === 4 && [...report!.trail].filter((mark) => mark !== "l").length === report!.wins, "one mark for each dungeon, and the hours to send it again");
  }
  const near = (a: number, b: number) => Math.abs(a - b) <= Math.max(0.8, b * 0.12);
  check(near(plan.wins, sums[0]) && near(plan.gold, sums[1]) && near(plan.common, sums[2]), `the forecast tells the truth with ${potions} potions`, [plan, sums]);
}
if (failed > 0) { console.error(`${failed} hotbar test(s) failed`); process.exit(1); }
console.log("All hotbar tests passed");
