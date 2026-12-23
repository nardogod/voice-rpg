import { BRANCHES } from "../src/game/data.ts";
import { trainerCatalogFor } from "../src/game/spells.ts";
import type { BranchId, PlayerState } from "../src/game/types.ts";
import { hero, winShare } from "./balance-sim.ts";

/**
 * Every spell has to matter. The yardstick is how strong an orc the character beats half of the
 * time: with only Exura against Exura plus the spell, at the level the spell is learned. A spell
 * that shines next to others may prove itself in the full kit of level 12 instead.
 * Pass branch ids to check only those: `tsx scripts/test-spell-value.ts hunter curse`.
 */
const WORTH = 7;
const asked = process.argv.slice(2) as BranchId[];
let failed = 0;

function strength(player: PlayerState): number {
  let low = 0.2;
  let high = 3;
  for (let i = 0; i < 7; i += 1) {
    const middle = (low + high) / 2;
    if (winShare(player, middle) >= 0.5) low = middle;
    else high = middle;
  }
  return (low + high) / 2;
}
const knowing = (player: PlayerState, learnedSpells: string[]) => strength({ ...player, learnedSpells });

for (const branch of asked.length > 0 ? asked : (Object.keys(BRANCHES) as BranchId[])) {
  const full = hero(branch, 12, 4, true);
  for (const { spell, requiredLevel: level } of trainerCatalogFor(full).filter((offer) => BRANCHES[branch].spells.includes(offer.spell))) {
    const player = hero(branch, level, level >= 10 ? 3 : level >= 7 ? 1 : 0, level >= 7);
    const alone = Math.round((knowing(player, ["exura", spell.id]) / knowing(player, ["exura"]) - 1) * 100);
    const kit = alone >= WORTH ? 0 : Math.round((1 - knowing(full, full.learnedSpells.filter((id) => id !== spell.id)) / strength(full)) * 100);
    const ok = Math.max(alone, kit) >= WORTH;
    if (!ok) failed += 1;
    console.log(`${ok ? "PASS" : "FAIL"}  ${branch}: ${spell.id} beats a monster ${alone}% stronger${alone < WORTH ? ` (${kit}% in the full kit)` : ""}`);
  }
}
if (failed > 0) process.exit(1);
