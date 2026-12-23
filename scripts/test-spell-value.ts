import { BRANCHES } from "../src/game/content/data.ts";
import { trainerCatalogFor } from "../src/game/player/spells.ts";
import type { BranchId, PlayerState } from "../src/game/types.ts";
import { hero, strength } from "./balance-sim.ts";

/**
 * Every spell has to matter. The yardstick is how strong an orc the character beats half of the
 * time: with only Exura against Exura plus the spell, at the level the spell is learned. A spell
 * that shines next to others may prove itself in the full kit of level 12 instead.
 * The Prism does nothing against an orc: test-wild.ts looks after it.
 * Pass branch ids to check only those: `tsx scripts/test-spell-value.ts hunter curse`.
 */
const WORTH = 7;
const asked = process.argv.slice(2) as BranchId[];
let failed = 0;

const knowing = (player: PlayerState, learnedSpells: string[]) => strength({ ...player, learnedSpells });

for (const branch of asked.length > 0 ? asked : (Object.keys(BRANCHES) as BranchId[])) {
  const full = hero(branch, 12, 4, true);
  for (const { spell, requiredLevel: level } of trainerCatalogFor(full).filter((offer) => BRANCHES[branch].spells.includes(offer.spell) && offer.spell.effect !== "prism")) {
    const player = hero(branch, level, level >= 10 ? 3 : level >= 7 ? 1 : 0, level >= 7);
    // The spells of levels 16 and 22 are measured by the blow itself: no orc lasts long enough by then.
    if (level > 12) {
      const before = BRANCHES[branch].spells.filter((other) => other.kind === spell.kind && (other.level ?? 1) <= 12);
      const better = (spell.turns ?? 0) + spell.maxVal * (spell.effect === "double_shot" ? 2 : 1) > Math.max(...before.map((other) => (other.turns ?? 0) + other.maxVal * (other.effect === "double_shot" ? 2 : 1)));
      if (!better) failed += 1;
      console.log(`${better ? "PASS" : "FAIL"}  ${branch}: ${spell.id} is stronger than anything learned before`);
      continue;
    }
    const alone = Math.round((knowing(player, ["exura", spell.id]) / knowing(player, ["exura"]) - 1) * 100);
    const kit = alone >= WORTH ? 0 : Math.round((1 - knowing(full, full.learnedSpells.filter((id) => id !== spell.id)) / strength(full)) * 100);
    const ok = Math.max(alone, kit) >= WORTH;
    if (!ok) failed += 1;
    console.log(`${ok ? "PASS" : "FAIL"}  ${branch}: ${spell.id} beats a monster ${alone}% stronger${alone < WORTH ? ` (${kit}% in the full kit)` : ""}`);
  }
}
if (failed > 0) process.exit(1);
