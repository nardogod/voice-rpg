import { fromOldMap as old } from "../src/game/content/world.ts";
import { ITEMS } from "../src/game/content/data.ts";
import {
  canReach,
  canSpendAction,
  findKiteStep,
  spendAction,
  startCombatTurn,
  weaponRange,
} from "../src/game/combat/combat.ts";
import { createInitialState } from "../src/game/helpers.ts";
import type { MapMonster } from "../src/game/types.ts";

let failed = 0;

function assert(ok: boolean, describe: string, detail?: unknown) {
  if (ok) {
    console.log(`PASS  ${describe}`);
    return;
  }
  failed += 1;
  console.error(`FAIL  ${describe}`);
  if (detail !== undefined) console.error("      got:", JSON.stringify(detail));
}

const mage = createInitialState("mage", true, "pt");
assert(mage.player.equippedWeapon?.id === "apprentice_wand", "mage starts with Apprentice Wand");
assert(weaponRange(ITEMS.apprentice_wand) === 3, "Apprentice Wand has range 3");
assert(weaponRange(ITEMS.sniper_bow) === 6, "Sniper Bow has range 6");
assert(weaponRange(ITEMS.club) === 1, "Club is melee range 1");
assert(ITEMS.wand_of_dragonbreath.element === "fire", "Dragonbreath is fire");
assert(ITEMS.moonlight_rod.element === "ice", "Moonlight Rod is ice");
assert(ITEMS.hand_axe.attack === 10 && ITEMS.hand_axe.defense === 5, "Hand Axe keeps Tibia Atk/Def");
assert(ITEMS.mace.attack === 6 && ITEMS.mace.defense === 11, "Mace stays a low-damage club with high defense");
assert((ITEMS.mace.maxDmg ?? 0) < (ITEMS.iron_sword.maxDmg ?? 0), "Mace hits softer than Iron Sword");
assert(Boolean(ITEMS.wand_of_vortex.visual.palette.glow), "wands carry glow metadata for the weapon layer");
assert(ITEMS.leather_armor.visual.shape === "armor", "armor visual stays on the armor slot");
assert(ITEMS.mage_hat.visual.shape === "hat", "hat visual stays on the head slot");

const monster: MapMonster = {
  uid: "t1",
  templateId: "rat",
  x: mage.player.x + 1,
  y: mage.player.y,
  hp: 12,
  maxHp: 12,
};
assert(canReach(mage.player, monster), "wand can hit an adjacent monster");

const turn = startCombatTurn();
assert(turn.actionsLeft === 2, "a combat turn starts with 2 actions");
const afterAttack = spendAction(turn, "attack");
assert(afterAttack.actionsLeft === 1 && !afterAttack.waitingCounter, "first attack leaves 1 action");
const afterSpell = spendAction(afterAttack, "spell");
assert(afterSpell.actionsLeft === 0 && afterSpell.waitingCounter, "second action ends the turn");
assert(!canSpendAction(afterSpell, "attack").ok, "no third action is allowed");

const kitePlayer = { ...mage.player, ...old(5, 8) };
const kiteMonster = { ...monster, ...old(6, 8) };
const kite = findKiteStep(kitePlayer, kiteMonster, [kiteMonster]);
assert(Boolean(kite), "kaitar finds a walkable tile away from the monster", kite);

if (failed > 0) {
  console.error(`\n${failed} combat/item test(s) failed`);
  process.exit(1);
}

console.log("\nAll combat/item tests passed");
