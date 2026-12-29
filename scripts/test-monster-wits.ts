import { fromOldMap as old } from "./old-map.ts";
import { chebyshev } from "../src/game/combat/combat.ts";
import { BRANCHES, ITEMS, MONSTERS } from "../src/game/content/data.ts";
import { elementFactor, elementTips, spellElement } from "../src/game/combat/elements.ts";
import { WALK_STEP_MS, createHeldWalk } from "../src/game/ui/heldWalk.ts";
import { chooseWit, foeIntent, simulateMonsterTurn } from "../src/game/combat/monsterTurn.ts";
import { MONSTER_LEVEL, threatColor } from "../src/game/player/progress.ts";
import type { CombatEffects, GameState, MapMonster, PlayerState } from "../src/game/types.ts";
import { EMPTY_EFFECTS, basicHit, dazeAfterHit, decayControlEffects, foeFactor, spellHit, stunChance, tickCombatEffects } from "../src/game/combat/vocations.ts";
import { MONSTER_REST, restMonsters } from "../src/game/combat/wander.ts";
import { hero } from "./balance-sim.ts";

let failed = 0;
function assert(ok: boolean, describe: string, got?: unknown) {
  if (ok) return console.log(`PASS  ${describe}`);
  failed += 1;
  console.error(`FAIL  ${describe}`, got ?? "");
}

const monster = (templateId: string, health = 1, x = 6, uid = "m"): MapMonster => {
  const { maxHp } = MONSTERS[templateId];
  return { uid, templateId, ...old(x, 5), hp: Math.round(maxHp * health), maxHp };
};
const tough = (branch: Parameters<typeof hero>[0] = "guardian"): PlayerState => ({ ...hero(branch, 9, 0, true), hp: 900, maxHp: 900 });
const turn = (foe: MapMonster, effects: Partial<CombatEffects> = {}, player = tough(), others: MapMonster[] = []) =>
  simulateMonsterTurn({ player, monster: foe, monsters: [foe, ...others], effects: { ...EMPTY_EFFECTS, ...effects } });
const kinds = (result: ReturnType<typeof turn>) => result.actions.map((action) => action.kind).join();
const lost = (result: ReturnType<typeof turn>, player = tough()) => player.hp - result.player.hp;

// Heavy blow: announced, stronger, and there is an answer to it.
const windup = turn(monster("orc"), { foeTurns: 1 });
assert(kinds(windup) === "attack,charge" && windup.effects.foeCharge === 1 && foeIntent(windup.effects, "pt").includes("golpe pesado"), "an orc winds up a heavy blow and says so", kinds(windup));
const blow = turn(monster("orc"), windup.effects);
assert(blow.actions[0].dmg > turn(monster("orc")).actions[0].dmg * 1.5 && blow.effects.foeCharge === 0, "the next hit is a heavy one");
assert(lost(turn(monster("orc"), windup.effects, { ...tough(), shieldTurns: 4 })) < lost(blow) * 0.6, "a shield takes the edge off it");
const stunned = turn(monster("orc_warlord"), { ...windup.effects, blindTicks: 1 });
assert(stunned.actions[0].kind === "miss" && stunned.effects.foeCharge === 0, "a stun makes even the boss lose it");
assert(turn(monster("orc"), { foeTurns: 1 }, { ...tough(), shieldTurns: 6 }).effects.foeCharge === 0, "it does not waste the blow on a raised shield");
assert(chooseWit({ ...tough(), hp: 5 }, monster("orc"), { ...EMPTY_EFFECTS, foeTurns: 2 }) === null, "it finishes off a dying player instead");

// Guard, rage, pack, range
const guard = turn(monster("dwarf_soldier", 0.4), { foeTurns: 2 });
assert(kinds(guard) === "attack,guard" && guard.effects.foeGuard === 1, "a wounded soldier raises its guard", kinds(guard));
assert(turn(monster("dwarf_soldier"), { foeTurns: 2, rageTicks: 3 }).effects.foeGuard === 1, "it also hides from a raging player");
assert(basicHit(guard.effects, 40) === 20 && foeFactor(guard.effects, "energy") === 1, "a guard halves hits, but not energy");
assert(turn(monster("dwarf_soldier", 0.4), guard.effects).actions[0].effects.foeGuard === 0, "the guard drops on its next turn");
const fury = turn(monster("orc", 0.3));
assert(fury.actions[1].kind === "rage" && turn(monster("orc", 0.3), fury.effects).actions[0].dmg > turn(monster("orc")).actions[0].dmg, "a wounded orc fights harder");
const thin = tough("berserker");
const alone = lost(turn(monster("wolf"), {}, thin), thin);
assert(lost(turn(monster("wolf"), {}, thin, [monster("wolf", 1, 7, "w2")]), thin) > alone && lost(turn(monster("wolf"), {}, thin, [monster("wolf", 1, 12, "w2")]), thin) === alone, "wolves bite harder next to their pack");
const far = turn(monster("dwarf_soldier", 1, 8));
assert(far.actions[0].kind === "special" && far.actions[0].dmg > 0 && chebyshev(far.monster.x, far.monster.y, old(5, 5).x, old(5, 5).y) === 3, "a soldier throws hatchets at whoever keeps away");
const web = turn(monster("giant_spider", 1, 8), {}, tough("hunter"));
assert(web.actions[0].kind === "web" && web.effects.webTicks > 0, "a spider catches a player who keeps away");
const bitten = turn(monster("giant_spider"));
const sick = { player: { ...tough(), hp: 3 }, monsters: [monster("giant_spider")], activeMonsterUid: "m", effects: bitten.effects } as unknown as GameState;
assert(bitten.effects.venomTicks > 0 && tickCombatEffects(sick, "pt").state.player.hp === 1, "venom hurts over time but never kills");

// Clubs
const clubber = (id: string, forged = 0) => {
  const base = tough("guardian");
  return { ...base, equippedWeapon: ITEMS[id], progress: { ...base.progress, forge: { [id]: forged } } };
};
const clubs = ["wooden_club", "club", "studded_club", "mace", "wolf_mace", "orc_mace", "lord_mace"].map((id) => stunChance(clubber(id)));
assert(clubs.every((chance, i) => chance > (clubs[i - 1] ?? 0)) && stunChance(clubber("mace", 3)) === stunChance(clubber("mace")) + 3, "a better or forged club stuns more often", clubs);
assert(stunChance(clubber("steel_sword")) === 0, "only clubs stun");
const rolls = (...values: number[]) => () => values.shift()!;
const one = dazeAfterHit(EMPTY_EFFECTS, clubber("mace"), "orc", rolls(0, 0.9));
const both = dazeAfterHit(one, clubber("mace"), "orc", rolls(0, 0.1));
assert(one.dazeActions === 1 && kinds(turn(monster("orc"), one)) === "miss,special", "a stun costs the monster one action", kinds(turn(monster("orc"), one)));
assert(both.dazeActions === 2 && kinds(turn(monster("orc"), both)) === "miss,miss", "a strong one costs it both");
assert(dazeAfterHit(EMPTY_EFFECTS, clubber("mace"), "orc", rolls(0.99)) === EMPTY_EFFECTS && dazeAfterHit(EMPTY_EFFECTS, clubber("mace"), "orc_warlord", rolls(0.1)) === EMPTY_EFFECTS, "most hits do not stun, and a boss resists more");
assert(dazeAfterHit(EMPTY_EFFECTS, clubber("mace"), "orc_warlord", rolls(0, 0)).dazeActions === 1, "a boss never loses both actions");
assert(turn(monster("orc"), { ...one, foeCharge: 1 }).effects.foeCharge === 0, "a stun breaks the heavy blow");
assert(decayControlEffects(both).dazeActions === 0, "a stun does not outlast the turn");

// Elements
const fireball = BRANCHES.elemental.spells.find((spell) => spell.id === "fireball")!;
assert(spellElement(fireball) === "fire" && elementFactor("fire", "wolf") > 1 && elementFactor("fire", "orc_warlord") < 1 && elementFactor("fire", "orc") === 1, "elements meet weak and resistant monsters");
assert(spellHit(EMPTY_EFFECTS, fireball, monster("wolf"), 20, 5) > spellHit(EMPTY_EFFECTS, fireball, monster("orc"), 20, 5), "fire hurts a wolf more than an orc");
assert(elementTips("wolf", "pt") === "Fraco: Fogo · Resiste: Gelo", "the game says what a monster is weak to", elementTips("wolf", "pt"));

// Levels and rest
const levels = Object.values(MONSTER_LEVEL);
assert(levels.every((level, i) => level >= 1 && (i === 0 || level >= levels[i - 1])) && threatColor(9, 5) !== threatColor(5, 5) && threatColor(1, 5) !== threatColor(5, 5), "every monster has a level, coloured by danger");
const hurt = [monster("orc", 0.5), monster("wolf", 0.5, 9, "w"), monster("rat", 1, 12, "r")];
const rested = restMonsters(hurt, new Set(["w"]));
assert(rested[0].hp === hurt[0].hp + Math.round(MONSTERS.orc.maxHp * MONSTER_REST) && rested[1] === hurt[1] && rested[2] === hurt[2], "free monsters heal, those in a fight do not");
let healing = hurt;
for (let i = 0; i < 40; i += 1) healing = restMonsters(healing, new Set());
assert(healing.every((entry) => entry.hp === entry.maxHp) && restMonsters(healing, new Set()) === healing, "they stop at full health");

// Holding a direction
const steps: { dir: string; repeat: boolean; at: number }[] = [];
let fighting = false;
const walk = createHeldWalk((dir, repeat) => {
  steps.push({ dir, repeat, at: Date.now() });
  return !fighting;
});
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
walk.press("east");
assert(steps.length === 1 && !steps[0].repeat, "the first step is immediate");
for (let i = 0; i < 20; i += 1) walk.press("east");
assert(steps.length === 1, "key repeat adds no steps");
await wait(WALK_STEP_MS * 4.5);
const pace = (steps[steps.length - 1].at - steps[0].at) / (steps.length - 1);
assert(steps.length === 5 && Math.abs(pace - WALK_STEP_MS) < 40, "a held key walks at an even pace", { steps: steps.length, pace });
walk.press("north");
await wait(WALK_STEP_MS);
assert(steps[steps.length - 1].dir === "north", "a second key turns the walk");
walk.release("north");
await wait(WALK_STEP_MS);
assert(steps[steps.length - 1].dir === "east", "letting it go returns to the first");
fighting = true;
await wait(WALK_STEP_MS * 1.5);
const atFight = steps.length;
await wait(WALK_STEP_MS * 2);
assert(steps.length === atFight, "a fight stops the walk");
fighting = false;
walk.press("south");
walk.release("south");
await wait(WALK_STEP_MS * 1.5);
assert(steps.length === atFight + 1, "a tap is one step");

assert(ITEMS.steel_armor.power === undefined && ITEMS.arcane_robe.power === undefined && ITEMS.silk_robe.power! > 0, "only crafted gear gives magic");

if (failed > 0) process.exit(1);
