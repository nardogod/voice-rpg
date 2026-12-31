import { goalsOf } from "../src/game/player/progress.ts";
import { at } from "../src/game/content/atlas.ts";
import { FIRST_ISLE, INITIAL_SPAWNS, ITEMS, MONSTERS } from "../src/game/content/data.ts";
import { createInitialState, getZoneAt, potionGives } from "../src/game/helpers.ts";
import { DEPTH, KIN_FORCE, floorOf, kinOf, luckOf, gapOf, disband, fullHealth, grow, growthOf, levelFor, landOf, levelOf, payOf, rally } from "../src/game/combat/might.ts";
import { battleOf } from "../src/game/battle/state.ts";
import { pulse, type Env } from "../src/game/battle/engine.ts";
import { applyRemoteMonsterHit, newsOf } from "../src/game/online/multiplayer.ts";
import { readShared, takeScene } from "../src/game/online/sharedWorld.ts";
import { wayToQuest } from "../src/game/adventure/guide.ts";
import { QUEST_ITEMS, questChance, storyGoals } from "../src/game/adventure/story.ts";
import { isSolved, leversDown, touch } from "../src/game/adventure/mysteries.ts";
import { LEVERS } from "../src/game/content/mysteries.ts";
import type { GameState, MapMonster, PlayerState } from "../src/game/types.ts";

let failed = 0;
const check = (ok: boolean, name: string, extra?: unknown) => { if (!ok) { failed += 1; console.error(`FAIL ${name}`, extra ?? ""); } };
const base = createInitialState("mage", true, "pt", "elemental") as GameState;
const born = (templateId: string, zone: string): MapMonster => { const spawn = INITIAL_SPAWNS.find((s) => s.templateId === templateId && getZoneAt(s.x, s.y) === zone)!; const { maxHp } = MONSTERS[templateId]; return { ...spawn, hp: maxHp, maxHp }; };

// ---- the land past the first isle grows with the traveller
const minotaur = born("minotaur", "desert");
check(growthOf(9, minotaur) === 0 && growthOf(15, minotaur) === 6 && growthOf(22, minotaur) === 12 && growthOf(30, minotaur) === 12, "a minotaur grows, up to a limit", growthOf(22, minotaur));
check(growthOf(30, born("wolf", "forest")) === 0 && growthOf(30, { ...minotaur, uid: "crawl_1a" }) === 0 && growthOf(30, { ...minotaur, uid: "lord_mirage" }) === 0, "not on the first isle, in a dungeon, nor a world boss");
const strong = grow(minotaur, 8);
check(strong.maxHp === fullHealth(strong) && strong.maxHp > minotaur.maxHp * 2 && levelOf(strong) === 16 && levelFor(22, minotaur) === 20 && payOf(strong) > 1.9, "more health, more pay, and the level it shows", strong.maxHp);
check(grow(strong, 3) === strong && JSON.stringify(disband(strong)) === JSON.stringify(minotaur) && disband(minotaur) === minotaur, "never smaller in a fight, and itself again afterwards");
check(rally(strong, 2).grown === 8 && rally(strong, 2).maxHp > strong.maxHp, "a party adds to it");

// ---- and outside the first isle it means it
const [bear, deep] = [born("bear", "forest"), { ...born("minotaur", "desert"), grown: 12 }];
check(landOf(bear).atk === 1 && landOf(bear).hide === 1 && landOf(bear).pay === 1, "the first isle forgives", landOf(bear));
check(landOf(minotaur).atk > 1.4 && landOf(deep).atk > landOf(minotaur).atk && landOf(deep).hide > 1.3 && landOf(deep).pay > 1.3, "past it blows weigh more, hides are thicker and it pays", [landOf(minotaur), landOf(deep)]);
check(landOf({ ...deep, uid: "crawl_1a" }).atk === 1 && INITIAL_SPAWNS.filter((s) => MONSTERS[s.templateId].level >= 60 && !kinOf(s) && floorOf(s) < 2).every((s) => landOf(s).atk === 1), "dungeons and the last realms keep their own measure");
{
  const plain = Object.values(MONSTERS).filter((tpl) => !tpl.boss && INITIAL_SPAWNS.some((s) => s.templateId === tpl.id));
  const some = plain.reduce((sum, tpl) => sum + 1 - tpl.drops.reduce((none, drop) => none * (1 - drop.chance), 1), 0) / plain.length;
  check(some > 0.12 && some < 0.35, "most of those that fall leave nothing in the bag", some);
  const quest = Object.entries(QUEST_ITEMS).flatMap(([id, def]) => (def.from?.monsters ?? []).filter((m) => def.from!.chance < 0.9 && MONSTERS[m].level >= 6).map((m) => questChance(id, m)));
  check(quest.every((chance) => chance >= 0.2 && chance <= 0.4), "and a quest item takes some three kills", [Math.min(...quest), Math.max(...quest)]);
}
{
  // ---- bands and floors
  const home = INITIAL_SPAWNS.filter((s) => FIRST_ISLE.has(getZoneAt(s.x, s.y)));
  const past = INITIAL_SPAWNS.filter((s) => !FIRST_ISLE.has(getZoneAt(s.x, s.y)) && !MONSTERS[s.templateId].boss);
  check(home.length > 200 && home.every((s) => !kinOf(s)), "the first isle has no bands");
  check(past.filter(kinOf).length > past.length * 0.6 && past.filter(kinOf).length < past.length * 0.9, "past it most live among their own, and some do not", past.filter(kinOf).length / past.length);
  const [one, alone] = [past.find((s) => kinOf(s) && floorOf(s) === 0 && MONSTERS[s.templateId].level >= 60)!, past.find((s) => !kinOf(s) && floorOf(s) === 0 && MONSTERS[s.templateId].level >= 60)!];
  check(Math.abs(landOf(one).atk - landOf(alone).atk * (1 + KIN_FORCE)) < 1e-9 && landOf(one).pay === landOf(alone).pay && luckOf(one) === luckOf(alone) && fullHealth(one) === MONSTERS[one.templateId].maxHp, "a band hits harder and pays nothing for it");
  check(past.filter(kinOf).every((s) => past.some((other) => other !== s && other.templateId === s.templateId && Math.max(Math.abs(other.x - s.x), Math.abs(other.y - s.y)) <= 12)), "and its kin is really there");
  const caves = ["quarry", "furnace", "greenhouse", "roots", "hive", "cistern", "icecave", "veins", "trench", "pyramid", "draft_hall", "hush_hall"];
  check(caves.every((zone) => [1, 2, 3].every((floor) => past.some((s) => getZoneAt(s.x, s.y) === zone && floorOf(s) === floor))), "the caves go three floors down");
  check([1, 2].every((d) => (["atk", "hide", "pay", "luck"] as const).every((k) => DEPTH[d + 1][k] > DEPTH[d][k])), "and the deeper, the harder and the richer");
}
check(gapOf(17, { uid: "a", templateId: "nameless_king" }) > 2 && gapOf(28, { uid: "a", templateId: "nameless_king" }) === 1 && gapOf(17, { uid: "crawl_a", templateId: "nameless_king" }) === 1, "whoever is far above is out of reach");
check(potionGives({ maxHp: 82, maxMana: 132 }, ITEMS.strong_health_potion, "healHp") === 31 && potionGives({ maxHp: 1000, maxMana: 10 }, ITEMS.strong_health_potion, "healHp") === 130 && potionGives({ maxHp: 18, maxMana: 36 }, ITEMS.health_potion, "healHp") === 30, "a bottle gives a share, never a whole new life");
const outgrown = (level: number, zone: string) => goalsOf({ ...base.player, level, x: born(zone === "forest" ? "wolf" : "minotaur", zone).x, y: born(zone === "forest" ? "wolf" : "minotaur", zone).y }, [], "pt").some((goal) => goal.id === "sail");
check(outgrown(17, "forest") && !outgrown(9, "forest") && !outgrown(17, "desert"), "whoever outgrows the first isle is told where to go");

// ---- and it comes at whoever is near
const env = (mates: number[] = []): Env => ({ lang: "pt", random: () => 0.5, fell: (s) => s, mates: () => mates });
const near = (level: number): GameState => ({ ...base, player: { ...base.player, level, hp: 300, maxHp: 300, x: minotaur.x + 2, y: minotaur.y }, monsters: [{ ...minotaur }], activeMonsterUid: null });
const woken = pulse(near(22), 1000, env()).state;
check(Boolean(battleOf(woken).foes[minotaur.uid]) && woken.monsters[0].grown === 12, "at level 22 the desert still attacks", woken.monsters[0]);
check(pulse(near(22), 1000, env([9])).state.monsters[0].grown === undefined, "with a weaker friend beside, it stays within reach of both");
check(!battleOf(pulse({ ...near(30) }, 1000, env()).state).foes[minotaur.uid], "at level 30 it leaves one alone at last");

// ---- friends see the same creature
const [news] = newsOf([minotaur], [{ ...strong, hp: strong.maxHp - 40 }]);
check(news.damage === 40, "growing is not taken for a wound", news.damage);
const packet = { type: "monster_hit" as const, packetId: "p", id: "a", attackerId: "a", uid: minotaur.uid, damage: 40, hp: strong.maxHp - 40, pack: 1, grown: 8, x: minotaur.x, y: minotaur.y, updatedAt: 0 };
const [told] = applyRemoteMonsterHit([minotaur], packet);
check(told.grown === 8 && told.hp === strong.maxHp - 40, "a blow from a friend brings its size along", told);
const scene = readShared({ type: "scene", foes: [[minotaur.uid, "minotaur", minotaur.x, minotaur.y, 300, strong.maxHp, 0, 1, 8]], pets: [], zones: [] }, "p", "a", 0);
check(scene?.type === "scene" && takeScene([minotaur], scene.foes, () => false)[0].grown === 8, "and so does their fight");

// ---- the oath of the bull: the way leads through the oil
const pilgrim = (story: Record<string, "active" | "done">, wax = 0): PlayerState => ({ ...base.player, level: 22, ...at("mirage", 10, 8), progress: { ...base.player.progress, follow: "bull_oath", story: { torn_page: "done", bull_oath: "active", ...story }, questItems: wax ? { scarab_wax: wax } : {}, secrets: ["seen:mirage", "read:book_bull"] } });
const goal = (player: PlayerState) => { const target = wayToQuest(player, base.monsters)?.target; return target ? base.monsters.find((m) => m.x === target.x && m.y === target.y)?.templateId ?? getZoneAt(target.x, target.y) : null; };
check(goal(pilgrim({})) === "mirage", "without oil: to Zara", goal(pilgrim({})));
check(goal(pilgrim({ lamp_oil: "active" }, 2)) === "bronze_scarab", "with her errand: to the scarabs", goal(pilgrim({ lamp_oil: "active" }, 2)));
check(goal(pilgrim({ lamp_oil: "active" }, 3)) === "mirage", "with the wax: back to her", goal(pilgrim({ lamp_oil: "active" }, 3)));
check(goal(pilgrim({ lamp_oil: "done" })) === "pyramid", "with the oil: into the pyramid", goal(pilgrim({ lamp_oil: "done" })));
const said = (player: PlayerState) => storyGoals(player, "pt").find(({ quest }) => quest === "bull_oath")!.detail;
check(said(pilgrim({ lamp_oil: "active" })).includes("Zara") && !said(pilgrim({ lamp_oil: "done" })).includes("Zara"), "and the card says so");
const pull = (player: PlayerState, id: string) => { const lever = LEVERS.find((entry) => entry.id === id)!; return touch({ ...player, x: lever.x, y: lever.y + (lever.y < 362 ? 1 : -1) }, "pt", { at: lever }); };
let hand: PlayerState = { ...pilgrim({ lamp_oil: "done" }), progress: { ...pilgrim({ lamp_oil: "done" }).progress, secrets: ["read:book_bull", "pull:bull", "pull:river", "pull:sun"] } };
check(leversDown(hand).length === 0 && !pull(hand, "moon").ok, "what was down in a wrong order counts for nothing");
for (const [id, n] of [["sun", 1], ["sun", 1], ["moon", 1], ["river", 2], ["bull", 3], ["bull", 3]] as const) { hand = pull(hand, id).player; check(leversDown(hand).length === n, `after ${id}: ${n} down`, leversDown(hand)); }
check(said(hand).includes("3/4") && said(hand).includes("rio encheu"), "the card counts them and gives the clue", said(hand));
hand = pull(hand, "moon").player;
check(isSolved(hand, "pyramid") && goal(hand) === "bull_king", "sun, river, bull, moon: the door is open");

if (failed > 0) { console.error(`${failed} failed`); process.exit(1); }
console.log("wilds: ok");
