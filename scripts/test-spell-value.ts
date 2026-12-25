import { BRANCHES } from "../src/game/content/data.ts";
import { trainerCatalogFor } from "../src/game/player/spells.ts";
import type { BranchId, PlayerState } from "../src/game/types.ts";
import { autoFight } from "../src/game/combat/autoFight.ts";
import { ANCIENT, hero, strength } from "./balance-sim.ts";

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

function seeded(seed: number): () => number {
  let state = (seed * 2654435761) >>> 0;
  return () => { state = (Math.imul(state, 1664525) + 1013904223) >>> 0; return state / 0x100000000; };
}
const knowing = (player: PlayerState, learnedSpells: string[]) => strength({ ...player, learnedSpells });

for (const branch of asked.length > 0 ? asked : (Object.keys(BRANCHES) as BranchId[])) {
  for (const path of branch === "elemental" ? (["fire", "lightning", "ice"] as const) : (["fire"] as const)) {
  const full = hero(branch, 12, 4, true, true, path);
  for (const { spell, requiredLevel: level } of trainerCatalogFor(full).filter((offer) => BRANCHES[branch].spells.includes(offer.spell) && offer.spell.effect !== "prism")) {
    // No path opens before level 5.
    const player = hero(branch, branch === "elemental" ? Math.max(5, level) : level, level >= 10 ? 3 : level >= 7 ? 1 : 0, level >= 7, true, path);
    // The spells of levels 16 and 22 are measured by the blow itself: no orc lasts long enough by then.
    // Spells that give mana show in what is left after a fight.
    if (spell.effect === "meditate" || spell.effect === "tap") {
      const left = (ids: string[]) => { let sum = 0; for (let i = 0; i < 200; i += 1) sum += autoFight({ ...full, learnedSpells: ids }, "orc", { random: seeded(i), healBelow: 0.5, healthPotions: 1, scale: 2.2 }).player.mana; return sum / 200 / full.maxMana; };
      const [without, withIt] = [left(full.learnedSpells.filter((id) => id !== spell.id)), left(full.learnedSpells)];
      const ok = withIt > without + 0.08;
      if (!ok) failed += 1;
      console.log(`${ok ? "PASS" : "FAIL"}  ${branch}: ${spell.id} leaves ${Math.round(withIt * 100)}% of the mana after a fight instead of ${Math.round(without * 100)}%`);
      continue;
    }
    // Late help for oneself is measured against the great beasts of the far lands, in the full kit.
    if (level > 12 && spell.kind === "buff") {
      const kit = hero(branch, level + 1, 5, ANCIENT[branch]);
      const reach = (ids: string[]) => { let wins = 0; for (let scale = 0.6; scale < 5; scale *= 1.08) for (const beast of ["slag_giant", "frost_hydra", "quarry_golem"]) for (let i = 0; i < 50; i += 1) if (autoFight({ ...kit, learnedSpells: ids }, beast, { random: seeded(i * 7 + 1), healBelow: 0.5, healthPotions: 2, scale }).won) wins += 1; return 1.08 ** (wins / 150); };
      const gain = Math.round((reach(kit.learnedSpells) / reach(kit.learnedSpells.filter((id) => id !== spell.id)) - 1) * 100);
      const ok = gain >= 2 && gain <= 30;
      if (!ok) failed += 1;
      console.log(`${ok ? "PASS" : "FAIL"}  ${branch}: ${spell.id} beats the great beasts ${gain}% stronger`);
      continue;
    }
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
}
if (failed > 0) process.exit(1);
