import { compareGear } from "../src/game/combat/compareGear.ts";
import { combatStats } from "../src/game/combat/stats.ts";
import { gearFits, trailBlock } from "../src/game/combat/weapons.ts";
import { BRANCHES, ITEMS } from "../src/game/content/data.ts";
import { createInitialState } from "./kitted.ts";
import { applyEquip, slotForItem } from "../src/game/helpers.ts";
import type { BranchId, PlayerState } from "../src/game/types.ts";

let failed = 0;
const check = (ok: boolean, name: string, got?: unknown) => {
  if (!ok) failed += 1;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : ` (${JSON.stringify(got)})`}`);
};
const hero = (branch: BranchId, level = 100): PlayerState => ({ ...createInitialState(BRANCHES[branch].vocation, true, "pt", branch).player, level });

// The card promises exactly what wearing the piece brings, for every item and class.
const wrong: string[] = [];
let compared = 0;
for (const branch of Object.keys(BRANCHES) as BranchId[]) {
  const player = hero(branch);
  for (const item of Object.values(ITEMS)) {
    const card = compareGear(player, item, "pt");
    if (!slotForItem(item)) { if (card) wrong.push(`${item.id} is not gear`); continue; }
    if (!card) { wrong.push(`${branch} ${item.id} has no card`); continue; }
    if (!gearFits(player, item)) { if (card.rows.length > 0 || !card.block) wrong.push(`${branch} ${item.id} compared`); continue; }
    if (trailBlock(player, item, "pt")) { if (!card.block) wrong.push(`${branch} ${item.id} is for another trail`); continue; }
    if (card.same) continue;
    compared += 1;
    const now = combatStats(player);
    const then = combatStats(applyEquip(player, item));
    for (const [label, key] of [["DEF", "def"], ["ATK", "atk"], ["ARQ", "arq"], ["MAG", "mag"]] as const) {
      const row = card.rows.find((entry) => entry.label === label);
      if ((row?.change ?? 0) !== then[key] - now[key]) wrong.push(`${branch} ${item.id} ${label}`);
    }
  }
}
check(wrong.length === 0 && compared > 200, `the card tells what wearing brings (${compared} pairs)`, wrong.slice(0, 5));

const guard = hero("guardian", 4);
const tower = compareGear(guard, ITEMS.tower_shield, "pt")!;
check(tower.verdict === "better" && tower.rows.some((row) => row.label === "DEF" && row.change > 0), "a better shield says so", tower);
const forged = { ...guard, progress: { ...guard.progress, forge: { [guard.equipment.shield!.id]: 5 } } };
const against = compareGear(forged, ITEMS.tower_shield, "pt")!;
check(against.rows.find((row) => row.label === "DEF")!.change < tower.rows.find((row) => row.label === "DEF")!.change, "the forge on the worn one counts", against);
const high = Object.values(ITEMS).find((item) => item.kind === "shield" && (item.minLevel ?? 0) > 4)!;
const locked = compareGear(guard, high, "pt")!;
check(Boolean(locked.block) && locked.rows.length > 0, "a level still missing is told, and the comparison stays", locked);
check(compareGear(hero("hunter"), ITEMS.tower_shield, "pt")!.rows.length === 0, "a shield is not compared for whoever cannot carry it");
const own = compareGear(guard, guard.equipment.shield!, "pt")!;
check(own.same && own.verdict === null && own.rows.length > 0, "the worn piece shows what it gives", own);
process.exit(failed ? 1 : 0);
