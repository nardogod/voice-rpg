import { fromOldMap as old } from "../src/game/content/world.ts";
import { actionsPerTurn, canSpendAction, chebyshev, clearShot, findKiteStep, spendAction, startCombatTurn, stepMonsterToward, targetFromAfar } from "../src/game/combat/combat.ts";
import { ITEMS, MONSTERS, TILE_GRID } from "../src/game/content/data.ts";
import { isWalkable } from "../src/game/helpers.ts";
import { simulateMonsterTurn } from "../src/game/combat/monsterTurn.ts";
import type { MapMonster, PlayerState } from "../src/game/types.ts";
import { EMPTY_EFFECTS } from "../src/game/combat/vocations.ts";
import { hero } from "./balance-sim.ts";

let failed = 0;
function assert(ok: boolean, describe: string, got?: unknown) {
  if (ok) return console.log(`PASS  ${describe}`);
  failed += 1;
  console.error(`FAIL  ${describe}`, got === undefined ? "" : JSON.stringify(got));
}
const foe = (id: string, x: number, y: number, uid = id): MapMonster => ({ uid, templateId: id, ...old(x, y), hp: MONSTERS[id].maxHp, maxHp: MONSTERS[id].maxHp });
const stand = (player: PlayerState, x: number, y: number): PlayerState => ({ ...player, ...old(x, y) });
const hunter = stand(hero("hunter", 7, 1, true), 2, 1);

// Turns
const turn = startCombatTurn(false, hunter);
assert(actionsPerTurn(hunter) === 3 && turn.actionsLeft === 3 && startCombatTurn(false, hero("assassin", 7, 1, true)).actionsLeft === 2, "only the Hunter has a third action");
const twoSteps = spendAction(spendAction(turn, "walk"), "walk");
assert(canSpendAction(spendAction(turn, "walk"), "walk").ok && !canSpendAction(twoSteps, "walk").ok && canSpendAction(twoSteps, "attack").ok, "it may walk twice and shoot once");
const busy = spendAction(spendAction(turn, "spell"), "other");
assert(!canSpendAction(busy, "other").ok && canSpendAction(busy, "other").reason === "basic" && canSpendAction(busy, "attack").ok && canSpendAction(busy, "walk").ok, "after a spell and a potion, the third action only walks or shoots");
assert(!canSpendAction(spendAction(turn, "spell"), "spell").ok, "still one spell a turn");
assert(canSpendAction(spendAction(spendAction(turn, "attack"), "attack"), "spell").ok, "two shots leave room for a spell");
const spent = spendAction(spendAction(spendAction(turn, "attack"), "attack"), "attack");
assert(spent.waitingCounter && !canSpendAction(spent, "attack").ok, "the third action ends the turn");

// Opening from afar
const orc = foe("orc", 6, 1);
assert(targetFromAfar(hunter, [foe("orc", 7, 1, "far"), orc])?.uid === "orc", "the bow aims at the nearest monster");
assert(targetFromAfar({ ...hunter, equippedWeapon: ITEMS.assassin_dagger }, [orc]) === null && targetFromAfar(stand(hero("assassin", 7, 1, true), 2, 1), [orc]) === null && targetFromAfar(stand(hero("elemental", 7, 1, true), 2, 1), [orc]) === null, "only a Hunter with a bow does it");
assert(targetFromAfar(hunter, [foe("orc", 17, 1)]) === null && targetFromAfar(hunter, [{ ...orc, hp: 0 }]) === null, "not beyond the reach of the bow, nor at the dead");
assert(!clearShot(old(2, 3).x, old(2, 3).y, old(5, 3).x, old(5, 3).y) && targetFromAfar(stand(hunter, 2, 3), [foe("orc", 5, 3)]) === null, "not through walls");

// Monsters answer
const reach = (id: string, foeTurns: number, x = 7) => simulateMonsterTurn({ player: hunter, monster: foe(id, x, 1), monsters: [], effects: { ...EMPTY_EFFECTS, foeTurns } }).monster.x - old(0, 1).x;
assert(reach("orc", 0) === 3 && reach("orc", 1) === 5, "a common monster charges when the fight opens and then walks", [reach("orc", 0), reach("orc", 1)]);
assert(reach("wolf", 1) === 3, "a swift one always runs");
const spear = simulateMonsterTurn({ player: hunter, monster: foe("orc_spearman", 6, 1), monsters: [], effects: { ...EMPTY_EFFECTS, foeTurns: 1 } });
assert(spear.actions[0].dmg > 0 && spear.monster.x < old(6, 1).x, "a spearman throws and comes closer");
let stuck = 0;
for (let y = 0; y < 36; y += 1) for (let x = 0; x < 54; x += 5) {
  const { x: tx, y: ty } = old(Math.floor(x / 18) * 18 + 9, Math.floor(y / 12) * 12 + 5);
  const from = old(x, y);
  if (!isWalkable(TILE_GRID[from.y][from.x]) || !isWalkable(TILE_GRID[ty][tx])) continue;
  let monster = foe("orc", x, y);
  for (let i = 0; i < 60; i += 1) monster = stepMonsterToward(monster, { x: tx, y: ty }, []);
  if (chebyshev(monster.x, monster.y, tx, ty) > 1) stuck += 1;
}
assert(stuck === 0, "monsters find their way around walls, trees and water", stuck);

// Running away is a choice, not a win
for (const id of ["ghoul", "minotaur", "cyclops", "orc_warlord", "dragon"]) {
  let player = stand(hero("hunter", MONSTERS[id].level, 2, true), 11, 8);
  let monster = foe(id, 11, 11);
  let effects = EMPTY_EFFECTS;
  let turns = 0;
  while (!player.dead && turns < 60) {
    turns += 1;
    for (let i = 0; i < 2; i += 1) {
      const step = findKiteStep(player, monster, [monster]);
      if (step && effects.webTicks === 0) player = { ...player, x: step.x, y: step.y };
    }
    ({ player, monster, effects } = simulateMonsterTurn({ player, monster, monsters: [monster], effects }));
  }
  assert(player.dead, `nobody runs from a ${id} forever (${turns} turns)`);
}

if (failed > 0) {
  console.error(`\n${failed} hunter test(s) failed`);
  process.exit(1);
}
