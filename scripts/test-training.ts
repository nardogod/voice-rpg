import { hero } from "./balance-sim.ts";
import { dressedFor } from "./battle-sim.ts";
import { ISLES } from "../src/game/adventure/home.ts";
import { at, TILE_GRID } from "../src/game/content/atlas.ts";
import { BRANCHES } from "../src/game/content/data.ts";
import { getZoneAt, isWalkable } from "../src/game/helpers.ts";
import { nextLevel } from "../src/game/player/nextLevel.ts";
import { sanitizeProgress } from "../src/game/player/progress.ts";
import { SKILL_IDS, skillCounted, triesForNextSkill, starterSkills } from "../src/game/player/skills.ts";
import { TRAIN_AWAY_MS, dummyNear, endTraining, fromYard, inYard, sanitizeTrain, settleTraining, startTraining, toYard, trainRate, trainLeft } from "../src/game/player/training.ts";
import { swingForce } from "../src/game/battle/might.ts";
import { parseCommand } from "../src/game/voice/parser.ts";
import type { BranchId, PlayerState, SkillId } from "../src/game/types.ts";

/** The training yard: the way there and back, the pace of Tibia three times as fast, and what one more level brings. */
let failed = 0;
const check = (ok: boolean, name: string, got?: unknown) => { if (!ok) failed += 1; console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : ` (${JSON.stringify(got)?.slice(0, 500)})`}`); };
const near = (a: number, b: number, part = 0.02) => Math.abs(a / b - 1) < part;
const ALL = Object.keys(BRANCHES) as BranchId[];
const make = (branch: BranchId, level: number): PlayerState => hero(branch, level, ...dressedFor(branch, level));
const HOUR = 3_600_000;
const T0 = 1_700_000_000_000;

// ---- there and back
for (const { id, pier } of ISLES) {
  const who = { ...make("berserker", 5), ...pier };
  const there = toYard(who, false, "pt");
  const back = fromYard(there.player, "pt");
  check(there.ok && inYard(there.player) && getZoneAt(there.player.x, there.player.y) === "yard" && isWalkable(TILE_GRID[there.player.y][there.player.x]) && back.ok && back.player.x === pier.x && back.player.y === pier.y, `the boat of ${id} goes to the yard and brings one back to the same pier`, [there, back.message]);
}
check(!toYard({ ...make("berserker", 5), ...ISLES[0].stone }, false, "pt").ok, "away from a pier there is no boat to the yard");
const dummies: { x: number; y: number }[] = [];
const corner = at("yard", 0, 0);
for (let y = 0; y < 17; y += 1) for (let x = 0; x < 30; x += 1) if (TILE_GRID[corner.y + y][corner.x + x] === "dummy") dummies.push({ x: corner.x + x, y: corner.y + y });
const reached = new Set<string>(); const start = toYard({ ...make("berserker", 5), ...ISLES[0].pier }, false, "pt").player;
for (const queue = [{ x: start.x, y: start.y }]; queue.length > 0;) { const { x, y } = queue.pop()!; const key = `${x},${y}`; if (reached.has(key) || !isWalkable(TILE_GRID[y][x])) continue; reached.add(key); queue.push({ x: x + 1, y }, { x: x - 1, y }, { x, y: y + 1 }, { x, y: y - 1 }); }
check(dummies.length === 6 && dummies.every(({ x, y }) => reached.has(`${x},${y + 1}`) || reached.has(`${x},${y - 1}`)), "six straw men, and one can walk up to each", dummies);

// ---- the pace: Tibia's own hours, divided by three
const post = { x: dummies[0].x, y: dummies[0].y + 1 };
const novice = (branch: BranchId, level = 17): PlayerState => ({ ...make(branch, level), ...post, skills: starterSkills() });
/** Hours from the first level of a skill to this one, before the straw man. */
const hours = (player: PlayerState, skill: SkillId, from: number, to: number) => { let sum = 0; for (let n = from; n < to; n += 1) sum += triesForNextSkill(player.vocation, skill, n); return sum / trainRate(player.vocation, skill); };
const tibia = (base: number, rate: number, each: number, from: number, to: number) => { let sum = 0; for (let n = 0; n < to - from; n += 1) sum += base * rate ** n; return sum / each; };
const [knight, mage, archer] = [novice("berserker"), novice("elemental"), novice("hunter")];
check(near(hours(knight, "axe", 10, 80) * 3, 216, 0.03), "axe 10 to 80 takes a third of the 216 hours it takes in Tibia", hours(knight, "axe", 10, 80) * 3);
check(near(hours(archer, "distance", 10, 60) * 3, tibia(30, 1.1, 1800, 10, 60)), "distance: a third of Tibia", hours(archer, "distance", 10, 60));
check(near(hours(knight, "shielding", 10, 60) * 3, tibia(100, 1.1, 3600, 10, 60)), "shielding: a third of Tibia", hours(knight, "shielding", 10, 60));
check(near(hours(mage, "magic", 0, 30) * 3, tibia(1600, 1.1, 2400, 0, 30)), "magic of a mage: a third of Tibia", hours(mage, "magic", 0, 30));
check(hours(knight, "magic", 0, 4) > 8 * hours(mage, "magic", 0, 4), "a knight learns magic as slowly as a knight does", [hours(knight, "magic", 0, 4), hours(mage, "magic", 0, 4)]);
for (const [who, name, skill, from, marks] of [[knight, "axe of a knight", "axe", 10, [20, 30, 40, 50, 60, 70, 80]], [mage, "magic of a mage", "magic", 0, [5, 10, 15, 20, 30, 40]], [archer, "distance of an archer", "distance", 10, [20, 40, 60, 80]], [knight, "shield of a knight", "shielding", 10, [20, 40, 60, 80]], [knight, "magic of a knight", "magic", 0, [1, 2, 3, 4]]] as [PlayerState, string, SkillId, number, number[]][]) console.log(`      ${name}: ${marks.map((to) => `${to} in ${hours(who, skill, from, to).toFixed(1)}h`).join(", ")}`);

// ---- counting, with the game open and closed
const begun = startTraining(knight, "axe", false, "pt", T0).player;
check(dummyNear(knight) !== null && begun.progress.train?.skill === "axe" && !startTraining({ ...knight, ...ISLES[0].pier }, "axe", false, "pt").ok, "one trains only beside a straw man");
const whole = settleTraining(begun, "pt", T0 + 2 * HOUR).player;
let bits = begun; for (let ms = 700; ms <= 2 * HOUR; ms += 1300) bits = settleTraining(bits, "pt", T0 + ms).player; bits = settleTraining(bits, "pt", T0 + 2 * HOUR).player;
check(whole.skills.axe.level === bits.skills.axe.level && Math.abs(whole.skills.axe.tries - bits.skills.axe.tries) <= 3, "two hours count the same looked at once or every second", [whole.skills.axe, bits.skills.axe]);
const away = settleTraining(begun, "pt", T0 + 100 * HOUR);
check(away.player.skills.axe.level === settleTraining(begun, "pt", T0 + TRAIN_AWAY_MS).player.skills.axe.level && away.player.progress.train!.at === T0 + 100 * HOUR, "a hundred hours away count as twelve", away.player.skills.axe);
check(settleTraining(begun, "pt", T0 - 5 * HOUR).player.skills.axe.level === 10, "a clock set back gives nothing");
const left = trainLeft(begun, "axe");
check(settleTraining(begun, "pt", T0 + left - 2000).to === 10 && settleTraining(begun, "pt", T0 + left + 1000).to === 11, "the next level comes when the window says", left);
const gone = settleTraining({ ...begun, x: begun.x + 2 }, "pt", T0 + HOUR);
check(gone.ended && !gone.player.progress.train && gone.to > 10, "whoever walks away stops, and keeps what was learnt");
check(!endTraining(begun, "pt", T0 + HOUR).player.progress.train, "one can stop");
const saved = sanitizeProgress(JSON.parse(JSON.stringify({ ...begun.progress, yardFrom: "mirage" })));
check(JSON.stringify(saved.train) === JSON.stringify(begun.progress.train) && saved.yardFrom === "mirage" && sanitizeTrain({ skill: "flying", x: 1, y: 1, at: 1 }) === undefined && sanitizeProgress({ ...begun.progress, yardFrom: "moon" as never }).yardFrom === undefined, "the training is kept in the save, and nonsense is not", saved.train);

// ---- a head start, and not a way around the monsters
const trained = settleTraining(begun, "pt", T0 + 12 * HOUR).player;
const usual = { ...knight, skills: { ...knight.skills, axe: { level: 27, tries: 0 } } };
const axe = (player: PlayerState) => swingForce({ ...player, equipment: { ...player.equipment, weapon: { ...player.equipment.weapon!, weaponFamily: "axe" } }, equippedWeapon: { ...player.equipment.weapon!, weaponFamily: "axe" } });
console.log(`      twelve hours of axe at level 17: ${trained.skills.axe.level}, blows x${(axe(trained) / axe(usual)).toFixed(2)} of who hunts`);
check(axe(trained) > axe(usual) * 1.15 && axe(trained) < axe(usual) * 1.4, "a night of training is felt, and does not break the game", axe(trained) / axe(usual));
check(skillCounted(40, 30, 10) === 30 && skillCounted(45, 30, 10) === 32 && skillCounted(10, 5, 10) === 0, "past the level of the character a skill counts two in five");

// ---- now, and one level on
const say = (text: string) => Number(text.replace(/[%]/g, "").replace(/\./g, "").replace(",", "."));
for (const branch of ALL) {
  const who = make(branch, 17);
  const level = nextLevel(who, "level", "pt");
  check(["hit", "spell", "heal", "bears", "hp", "mp", "def"].every((id) => level.some((step) => step.id === id && say(step.now) > 0)) && level.filter(({ now, then }) => say(then) > say(now)).length >= 5, `${branch}: the next level shows blow, spell, heal and defence`, level);
  for (const id of SKILL_IDS) { const steps = nextLevel(who, id, "pt"); check(steps.length > 0 && steps.every(({ now, then }) => say(then) >= say(now)) && steps.some(({ now, then }) => say(then) > say(now)), `${branch}: one more level of ${id} is worth something`, steps); }
}

// ---- said aloud
const ctx = make("berserker", 5);
for (const [text, want] of [["área de treino", { type: "yard_go" }], ["treinar machado", { type: "train", skill: "axe" }], ["treinar magia", { type: "train", skill: "magic" }], ["parar de treinar", { type: "train_end" }], ["voltar ao píer", { type: "yard_leave" }], ["treinar shielding", { type: "train", skill: "shielding" }]] as [string, object][]) {
  const heard = parseCommand(text, { lang: "pt", vocation: ctx.vocation, inventory: ctx.inventory });
  check(JSON.stringify(heard) === JSON.stringify(want), `"${text}" is understood`, heard);
}
if (failed > 0) { console.log(`\n${failed} checks failed`); process.exit(1); }
