import { BRANCHES, MONSTERS } from "../src/game/data.ts";
import { parseCommand } from "../src/game/parser.ts";
import { simulateMonsterTurn } from "../src/game/monsterTurn.ts";
import type { BranchId, MapMonster } from "../src/game/types.ts";
import { EMPTY_EFFECTS } from "../src/game/vocations.ts";
import { type Gear, hero, outcome } from "./balance-sim.ts";

const LADDER: [name: string, monsterId: string, level: number, forge: number, geared: Gear][] = [
  ["rat1", "rat", 1, 0, false],
  ["wolf2", "wolf", 2, 0, false],
  ["dwarf4", "dwarf", 4, 0, false],
  ["soldier6", "dwarf_soldier", 6, 1, false],
  ["orc7", "orc", 7, 1, true],
  ["spider9", "giant_spider", 9, 2, true],
  ["boss9", "orc_warlord", 9, 3, true],
  ["boss12", "orc_warlord", 12, 3, "crafted"],
];
const branches = Object.keys(BRANCHES) as BranchId[];
const table = (spells: boolean) =>
  branches.map((branch) => ({
    branch,
    win: Object.fromEntries(LADDER.map(([name, monsterId, level, forge, geared]) => [name, outcome(branch, monsterId, level, forge, geared, spells).win])),
  }));
const trained = table(true);
const untrained = table(false);
console.log("Wins with spells, %");
console.table(trained.map(({ branch, win }) => ({ branch, ...win })));
console.log("Wins with Exura only, %");
console.table(untrained.map(({ branch, win }) => ({ branch, ...win })));

let failed = 0;
function assert(ok: boolean, describe: string) {
  if (ok) return console.log(`PASS  ${describe}`);
  failed += 1;
  console.error(`FAIL  ${describe}`);
}
for (const { branch, win } of trained) {
  assert(win.rat1 >= 95 && win.wolf2 >= 90, `${branch} can start out`);
  assert(Math.min(win.dwarf4, win.soldier6, win.orc7, win.spider9) >= 45, `${branch} can hunt with the spells of its level`);
  assert(win.boss12 >= 70, `${branch} beats the boss at level 12`);
}
// Everything else in the world, met at its own level with the gear of that stage.
const stage = (level: number): [number, Gear] => [level < 6 ? 0 : level < 9 ? 1 : level < 11 ? 2 : level < 13 ? 3 : 4, level < 7 ? false : level < 10 ? true : "crafted"];
for (const { id, level } of Object.values(MONSTERS)) {
  if (LADDER.some(([, monsterId]) => monsterId === id)) continue;
  const wins = branches.map((branch) => outcome(branch, id, level, ...stage(level)).win);
  assert(Math.min(...wins) >= 45, `every branch can face a ${id} at level ${level} (${wins.join(" ")})`);
}
for (const id of ["necromancer", "dragon"]) {
  const wins = branches.map((branch) => outcome(branch, id, MONSTERS[id].level - 3, 2, true).win);
  assert(wins.reduce((sum, win) => sum + win, 0) / wins.length <= 45, `the ${id} is no walk three levels early (${wins.join(" ")})`);
}
const average = (rows: typeof trained, name: string) => rows.reduce((sum, row) => sum + row.win[name], 0) / rows.length;
for (const name of ["soldier6", "orc7", "spider9"]) {
  assert(average(untrained, name) <= 25 && average(trained, name) - average(untrained, name) >= 60, `spells decide the fight at ${name}`);
}
assert(average(trained, "boss9") <= 20, "the boss is out of reach at level 9");

for (const branch of branches) {
  const { spells, vocation } = BRANCHES[branch];
  assert(spells.length === 8 && new Set(spells.map((spell) => spell.id)).size === 8, `${branch} has eight spells`);
  const misheard = spells.filter((spell) =>
    [spell.namePt, spell.name].some((said, i) => {
      const heard = parseCommand(said, { lang: i === 0 ? "pt" : "en", vocation, branch, inCombat: true } as Parameters<typeof parseCommand>[1]);
      return heard?.type !== "spell" || heard.spell.id !== spell.id;
    }),
  );
  assert(misheard.length === 0, `${branch} can say every spell in both languages ${misheard.map((spell) => spell.id).join()}`);
}

const boss: MapMonster = { uid: "b", templateId: "orc_warlord", x: 6, y: 5, hp: MONSTERS.orc_warlord.maxHp, maxHp: MONSTERS.orc_warlord.maxHp };
const target = hero("curse", 9, 4, true);
const kinds = (monster: MapMonster) => simulateMonsterTurn({ player: target, monster, monsters: [monster], effects: { ...EMPTY_EFFECTS, blindTicks: 1 } }).actions.map((action) => action.kind).join();
assert(kinds(boss) === "attack,miss", "blind stops one of the boss's two actions");
assert(kinds({ ...boss, templateId: "wolf" }) === "miss,miss", "blind stops a common monster completely");

if (failed > 0) {
  console.error(`\n${failed} balance test(s) failed`);
  process.exit(1);
}
console.log("\nAll balance tests passed");
