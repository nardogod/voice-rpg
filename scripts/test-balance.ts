import { fromOldMap as old } from "../src/game/content/world.ts";
import { seededRandom } from "../src/game/player/death.ts";
import { autoFight } from "../src/game/combat/autoFight.ts";
import { BRANCHES, MONSTERS } from "../src/game/content/data.ts";
import { parseCommand } from "../src/game/voice/parser.ts";
import { simulateMonsterTurn } from "../src/game/combat/monsterTurn.ts";
import type { BranchId, MapMonster } from "../src/game/types.ts";
import { EMPTY_EFFECTS } from "../src/game/combat/vocations.ts";
import { ANCIENT, FAR, ZENITH, type Gear, hero, outcome } from "./balance-sim.ts";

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
  // Dungeon bosses have tests of their own: test-crawl and test-group.
  if (id === "bell_ringer" || id === "architect" || LADDER.some(([, monsterId]) => monsterId === id)) continue;
  const wins = branches.map((branch) => (level > 21 ? outcome(branch, id, level, 5, FAR[branch]) : level > 14 ? outcome(branch, id, level, 5, ANCIENT[branch]) : outcome(branch, id, level, ...stage(level))).win);
  if (id === "eclipse_lord" || id === "nameless_king") {
    assert(wins.reduce((sum, win) => sum + win, 0) / wins.length < 85, `the last boss is a fight, even for the best equipped (${wins.join(" ")})`);
    continue;
  }
  assert(Math.min(...wins) >= 40, `every branch can face a ${id} at level ${level} (${wins.join(" ")})`);
}
const king = branches.map((branch) => outcome(branch, "nameless_king", 30, 5, ZENITH[branch]).win);
assert(king.filter((win) => win > 0).length >= 4 && king.reduce((sum, win) => sum + win, 0) / king.length < 80, `the Nameless King can fall to the best equipped, and not easily (${king.join(" ")})`);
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
  assert(spells.length >= 8 && new Set(spells.map((spell) => spell.id)).size === spells.length, `${branch} has at least eight spells`);
  const misheard = spells.filter((spell) =>
    [spell.namePt, spell.name].some((said, i) => {
      const heard = parseCommand(said, { lang: i === 0 ? "pt" : "en", vocation, branch, inCombat: true } as Parameters<typeof parseCommand>[1]);
      return heard?.type !== "spell" || heard.spell.id !== spell.id;
    }),
  );
  assert(misheard.length === 0, `${branch} can say every spell in both languages ${misheard.map((spell) => spell.id).join()}`);
}

// The Berserker lives dangerously in his madness, and still the Guardian outlasts him.
for (const level of [9, 12, 14]) {
  const outlasts = (branch: BranchId) => {
    let wins = 0;
    for (let scale = 1; scale < 4.5; scale *= 1.12) for (let i = 0; i < 120; i += 1) if (autoFight(hero(branch, level, level < 12 ? 2 : 3, level < 12 ? true : "crafted"), "orc", { random: seededRandom(i * 7919 + level), healBelow: 0, healthPotions: 0, scale }).won) wins += 1;
    return wins / 120;
  };
  const [guardian, berserker] = [outlasts("guardian"), outlasts("berserker")];
  assert(guardian > berserker - 0.5, `the Guardian outlasts the Berserker at level ${level} (${guardian.toFixed(1)} and ${berserker.toFixed(1)})`);
}

const boss: MapMonster = { uid: "b", templateId: "orc_warlord", ...old(6, 5), hp: MONSTERS.orc_warlord.maxHp, maxHp: MONSTERS.orc_warlord.maxHp };
const target = hero("curse", 9, 4, true);
const kinds = (monster: MapMonster) => simulateMonsterTurn({ player: target, monster, monsters: [monster], effects: { ...EMPTY_EFFECTS, blindTicks: 1 } }).actions.map((action) => action.kind).join();
assert(kinds(boss) === "attack,miss", "blind stops one of the boss's two actions");
assert(kinds({ ...boss, templateId: "wolf" }) === "miss,miss", "blind stops a common monster completely");

if (failed > 0) {
  console.error(`\n${failed} balance test(s) failed`);
  process.exit(1);
}
console.log("\nAll balance tests passed");
