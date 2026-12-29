import { recipesFor } from "../src/game/player/crafting.ts";
import { BRANCHES, ITEMS } from "../src/game/content/data.ts";
import { makesOf } from "../src/game/combat/weapons.ts";
import type { BranchId, PlayerState } from "../src/game/types.ts";
import { BUILDS, hero, strength } from "./balance-sim.ts";

/**
 * Crafted gear costs a lot of hunting, so every piece has to be felt. Each one replaces the best
 * thing the merchant or a drop offers for its place, and must let the character beat a stronger orc.
 * Pass branch ids to check only those.
 */
const WORTH = 4;
const asked = process.argv.slice(2) as BranchId[];
let failed = 0;

for (const branch of asked.length > 0 ? asked : (Object.keys(BRANCHES) as BranchId[])) {
  const start = hero(branch, 7, 0, true);
  const before = strength(start);
  const slotOf = { helmet: "head", armor: "armor", legs: "legs", boots: "boots", shield: "shield", weapon: "weapon" } as const;
  const wear = (player: PlayerState, id: string): PlayerState => {
    const item = ITEMS[id];
    const equipment = { ...player.equipment, [slotOf[item.kind as keyof typeof slotOf]]: item };
    return { ...player, equipment, equippedWeapon: equipment.weapon };
  };
  const pieces = recipesFor(start).filter(({ itemId }) => !(branch === "guardian" && ITEMS[itemId].kind === "weapon") && ITEMS[itemId].minLevel === 7 && !["axe", "spear"].includes(ITEMS[itemId].weaponFamily ?? "") && (!ITEMS[itemId].make || ITEMS[itemId].make === makesOf(start)[0])).map((row) => row.itemId);
  for (const id of pieces) {
    const gain = Math.round((strength(wear(start, id)) / before - 1) * 100);
    const ok = gain >= WORTH;
    if (!ok) failed += 1;
    console.log(`${ok ? "PASS" : "FAIL"}  ${branch}: ${id} beats a monster ${gain}% stronger`);
  }
  const all = Math.round((strength(pieces.filter((id) => ITEMS[id].weaponFamily !== "spear").reduce(wear, start)) / before - 1) * 100);
  const ok = all >= 25;
  if (!ok) failed += 1;
  console.log(`${ok ? "PASS" : "FAIL"}  ${branch}: the whole set beats a monster ${all}% stronger than with ${BUILDS[branch].weapon} and bought armour`);
}
if (failed > 0) process.exit(1);
