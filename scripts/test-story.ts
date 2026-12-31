import { FATES } from "../src/game/content/fates.ts";
import { CASES, caseById } from "../src/game/content/cases.ts";
import { caseSolved, openCases, solveCase } from "../src/game/adventure/cases.ts";
import { LOST_PAGES } from "../src/game/adventure/explore.ts";
import { rememberSecret } from "../src/game/adventure/mysteries.ts";
import { inSight } from "../src/game/content/world.ts";
import { fromOldMap as was } from "./old-map.ts";
import { followed, questPrey, setFollow, wayToQuest } from "../src/game/adventure/guide.ts";
import { goldFromStacks } from "../src/game/player/coins.ts";
import { CRAWL_LIST } from "../src/game/adventure/crawl.ts";
import { GATHER_SPOTS, INITIAL_SPAWNS, ITEMS, MONSTERS, NPCS, TILE_GRID } from "../src/game/content/data.ts";
import { LORE } from "../src/game/content/creatures.ts";
import { createInitialState } from "./kitted.ts";
import { getZoneAt } from "../src/game/helpers.ts";
import { parseCommand } from "../src/game/voice/parser.ts";
import { contractOffers, goalsOf, nextGoal, recordKill, sanitizeProgress } from "../src/game/player/progress.ts";
import { RITE, RITE_AT, riteStep,
  fateOptions, fatesMade, isGone, smallTalk, GATE_QUEST, QUESTS, QUEST_ITEMS, applyQuestAction, blockedBy, canStepOn, hasGateKey, npcMark, pickUpAt, questById, questDrops, questStatus, receiverOf, storyGoals, talkEntries, visibleSpots,
  echoDrop,
} from "../src/game/adventure/story.ts";
import type { PlayerState } from "../src/game/types.ts";

let failed = 0;
function assert(ok: boolean, describe: string, got?: unknown) {
  if (ok) return console.log(`PASS  ${describe}`);
  failed += 1;
  console.error(`FAIL  ${describe}`, got === undefined ? "" : JSON.stringify(got));
}

const fresh = (level = 1): PlayerState => ({ ...createInitialState("knight", true, "pt", "guardian").player, level });
const beside = (player: PlayerState, id: string): PlayerState => {
  const npc = NPCS.find((entry) => entry.id === id)!;
  return { ...player, x: npc.x + 1, y: npc.y };
};

// The data holds together
const ids = new Set(QUESTS.map((quest) => quest.id));
assert(ids.size === QUESTS.length && QUESTS.every((quest) => !quest.after || ids.has(quest.after)), "quests have their own ids and known predecessors");
assert(QUESTS.filter((quest) => quest.chapter).every((quest, i) => quest.chapter === i + 1), "the chapters come in order");
const asked = new Set(QUESTS.flatMap((quest) => Object.keys(quest.items)));
assert(asked.size === Object.keys(QUEST_ITEMS).length && [...asked].every((id) => QUEST_ITEMS[id]), "every quest item is asked for by some quest", [...asked].filter((id) => !QUEST_ITEMS[id]));
for (const quest of QUESTS) {
  for (const [id, need] of Object.entries(quest.items)) {
    const { from, echo } = QUEST_ITEMS[id];
    if (echo) continue;
    const spots = GATHER_SPOTS.filter((spot) => spot.itemId === id).length;
    assert(from ? from.monsters.every((monster) => INITIAL_SPAWNS.some((spawn) => spawn.templateId === monster)) : spots >= need, `${quest.id}: ${need}x ${id} can be found`, spots);
  }
}
assert(QUESTS.every((quest) => Object.keys(quest.reward.items ?? {}).every((id) => ITEMS[id])), "every reward exists");
assert(Object.keys(MONSTERS).every((id) => LORE[id] && [...INITIAL_SPAWNS, ...CRAWL_LIST.flatMap((entry) => entry.spawns)].some((spawn) => spawn.templateId === id)), "every creature has a page and a place in the world");
assert(QUESTS.every((quest) => Object.keys(quest.items).every((id) => (QUEST_ITEMS[id].from?.monsters ?? []).every((monster) => MONSTERS[monster].level <= quest.level + 1))), "no quest asks for a monster far above its level");

// One errand from start to finish
let player = beside(fresh(), "rurik");
assert(npcMark(player, "rurik") === "!" && npcMark(player, "maren") === "!" && npcMark(player, "salim") === null, "a beginner sees who has work");
assert(!applyQuestAction(fresh(), { type: "quest_accept", questId: "barn" }, "pt").ok, "quests are taken in person");
assert(questDrops(player, "rat", "pt", () => 0).lines.length === 0, "nothing drops before the quest is taken");
player = applyQuestAction(player, { type: "quest_accept", questId: "barn" }, "pt").player;
assert(questStatus(player, questById("barn")!) === "active" && !applyQuestAction(player, { type: "quest_accept", questId: "barn" }, "pt").ok, "a quest is taken once");
assert(questDrops(player, "wolf", "pt", () => 0).lines.length === 0 && questDrops(player, "rat", "pt", () => 0.99).lines.length === 0, "only the right monster carries it, and not always");
for (let i = 0; i < 6; i += 1) player = questDrops(player, "rat", "pt", () => 0).player;
assert(player.progress.questItems.rat_tail === 4 && npcMark(player, "rurik") === "?", "collecting stops at what was asked", player.progress.questItems);
const paid = applyQuestAction(player, { type: "quest_deliver", questId: "barn" }, "pt");
assert(paid.ok && goldFromStacks(paid.player.inventory) === goldFromStacks(player.inventory) + 50 && paid.player.progress.questItems.rat_tail === undefined, "delivering pays and takes the items");
assert(!applyQuestAction(paid.player, { type: "quest_deliver", questId: "barn" }, "pt").ok, "it pays only once");
assert(paid.player.inventory.some((entry) => entry.item.id === "torch" && entry.qty === 2), "the reward is in the bag");

// Things on the ground
let cook = beside(fresh(3), "tilda");
assert(visibleSpots(cook).length === 0, "the ground is empty until a quest asks");
cook = applyQuestAction(cook, { type: "quest_accept", questId: "pie" }, "pt").player;
const spots = visibleSpots(cook);
assert(spots.length === 4 && spots.every((spot) => getZoneAt(spot.x, spot.y) === "forest"), "mushrooms show up in the forest");
cook = pickUpAt(cook, spots[0].x, spots[0].y, "pt")!.player;
assert(pickUpAt(cook, spots[0].x, spots[0].y, "pt") === null && visibleSpots(cook).length === 3, "each one is picked once");
cook = pickUpAt(pickUpAt(cook, spots[1].x, spots[1].y, "pt")!.player, spots[2].x, spots[2].y, "pt")!.player;
assert(visibleSpots(cook).length === 0, "with enough of them, the rest is left alone");

// The whole story, played through
const gate = { ...was(0, 0) };
TILE_GRID.forEach((row, y) => row.forEach((tile, x) => tile === "gate" && Object.assign(gate, { x, y })));
let hero = fresh(14);
assert(!canStepOn(hero, gate.x, gate.y) && Boolean(blockedBy(hero, gate.x, gate.y, "pt")) && !contractOffers(hero).some((offer) => ["orc_warlord", "dragon"].includes(offer.templateId)), "the gate is shut, and nobody hires you for what lies behind it");
for (const quest of QUESTS) {
  // The great state is asked for by each calling in its turn (test-surge.ts has the rest).
  hero = { ...hero, branch: quest.branch ?? hero.branch, level: Math.max(hero.level, quest.level) };
  assert(questStatus(hero, quest) === "offer", `${quest.id} is on offer when its turn comes`, questStatus(hero, quest));
  assert(talkEntries(hero, quest.giver, "pt").some((entry) => entry.quest.id === quest.id && entry.status === "offer"), `${quest.id}: the giver tells it`);
  hero = applyQuestAction(beside(hero, quest.giver), { type: "quest_accept", questId: quest.id }, "pt").player;
  assert(storyGoals(hero, "pt").length > 0 && !applyQuestAction(beside(hero, receiverOf(quest)), { type: "quest_deliver", questId: quest.id }, "pt").ok, `${quest.id} cannot be delivered empty-handed`);
  for (let round = 0; round < 40; round += 1) {
    for (const id of Object.keys(quest.items)) for (const monster of QUEST_ITEMS[id].from?.monsters ?? []) hero = questDrops(hero, monster, "pt", () => 0).player;
    hero = echoDrop(hero, "pt")?.player ?? hero;
    const spot = visibleSpots(hero)[0];
    if (spot) hero = pickUpAt(hero, spot.x, spot.y, "pt")!.player;
  }
  if (quest.study) for (const monster of Object.keys(MONSTERS).slice(0, quest.study)) for (let i = 0; i < 5; i += 1) hero = recordKill(hero, monster, "pt").player;
  assert(hasGateKey(hero) === (hero.progress.story[GATE_QUEST] === "done"), "the key comes only from its quest");
  hero = { ...hero, inventory: hero.inventory.filter((entry) => entry.item.kind === "coin") };
  if (quest.secret) hero = rememberSecret(hero, quest.secret);
  // The rite asks for the word itself, said at the stone.
  if (quest.id === RITE) for (let i = 0; i < 3; i += 1) hero = { ...riteStep({ ...hero, x: RITE_AT.x + 1, y: RITE_AT.y }, "pt")!.player, x: hero.x, y: hero.y };
  const ways = fateOptions(hero, quest.id);
  if (ways.length > 0) {
    assert(!applyQuestAction(beside(hero, receiverOf(quest)), { type: "quest_deliver", questId: quest.id }, "pt").ok, `${quest.id} waits for a decision`);
    for (const way of ways) {
      const tried = applyQuestAction(beside(hero, receiverOf(quest)), { type: "quest_deliver", questId: quest.id, pick: way.id }, "pt");
      assert(tried.ok && tried.message.startsWith(way.after.pt) && fatesMade(tried.player).some(({ option }) => option === way) && sanitizeProgress(JSON.parse(JSON.stringify(tried.player.progress))).fates?.[quest.id] === way.id, `${quest.id}: "${way.id}" is told, kept and saved`, tried.message);
    }
  }
  const done = applyQuestAction(beside(hero, receiverOf(quest)), { type: "quest_deliver", questId: quest.id, pick: ways[0]?.id }, "pt");
  assert(done.message.includes(quest.thanks.pt), `${quest.id}: the end is told`);
  assert(done.ok, `${quest.id} is completed`, done.message);
  hero = done.player;
}
assert(canStepOn(hero, gate.x, gate.y) && [0, 1, 2, 3, 4].some((contractsDone) => contractOffers({ ...hero, level: 14, progress: { ...hero.progress, contractsDone } }).some((offer) => offer.templateId === "dragon" && offer.required === 1)), "the key opens the gate and its contracts");
assert(storyGoals(hero, "pt").length === 0 && nextGoal(hero, [], "pt").title.length > 0, "after the story there is still something to do");

// Decisions and cases
assert(Object.keys(FATES).every((id) => questById(id) && FATES[id].options.length >= 2) && Object.keys(FATES).length === 7, "every decision belongs to a quest");
assert(isGone(hero, "maren") && smallTalk("maren", "pt", hero) !== smallTalk("maren", "pt") && !isGone(cook, "maren"), "whoever was called is no longer there");
assert(fateOptions(rememberSecret(hero, "case:diary"), "truth").length === 3 && fateOptions(hero, "truth").length === 2, "the third way is only for whoever read the diary");
const right = (id: string) => Object.fromEntries(Object.entries(caseById(id)!.blanks).map(([key, blank]) => [key, blank.answer]));
assert(openCases(fresh()).length === 0 && !solveCase(fresh(), "witnesses", right("witnesses"), "pt").ok, "a case opens only when there is something to go on");
const reader = { ...hero, progress: { ...hero.progress, found: LOST_PAGES.map((page) => page.id) } };
for (const entry of CASES) {
  const [key] = Object.keys(entry.blanks);
  const other = Object.keys(entry.blanks[key].options).find((id) => id !== entry.blanks[key].answer)!;
  assert(Object.values(entry.blanks).every((blank) => blank.options[blank.answer]) && [...entry.text.pt.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join() === Object.keys(entry.blanks).sort().join() && [...entry.text.en.matchAll(/\{(\w+)\}/g)].length === Object.keys(entry.blanks).length, `${entry.id}: every hole has an answer`);
  assert(!solveCase(reader, entry.id, { ...right(entry.id), [key]: other }, "pt").ok, `${entry.id}: one wrong answer is not enough`);
  const closed = solveCase(reader, entry.id, right(entry.id), "pt");
  assert(closed.ok && caseSolved({ ...closed.player, progress: sanitizeProgress(JSON.parse(JSON.stringify(closed.player.progress))) }, entry.id) && !solveCase(closed.player, entry.id, right(entry.id), "pt").ok, `${entry.id}: closed once, and it stays closed`);
}

// Saves and voice
const midway = cook.progress;
assert(JSON.stringify(sanitizeProgress(JSON.parse(JSON.stringify(midway)))) === JSON.stringify(midway), "a running quest survives a reload");
const dirty = sanitizeProgress({ story: { barn: "won", pie: "active", nope: "done" }, questItems: { mushroom: "2", war_horn: 1, x: 3 }, gathered: ["mushroom_1", "bad"] });
assert(JSON.stringify([dirty.story, dirty.questItems, dirty.gathered]) === JSON.stringify([{ pie: "active" }, { mushroom: 2 }, ["mushroom_1"]]), "damaged saves are cleaned", dirty);
const old = sanitizeProgress({ kills: { rat: 3 } });
assert(Object.keys(old.story).length === 0 && old.gathered.length === 0, "saves from before the story still load");
const say = (text: string, lang: "pt" | "en" = "pt") => parseCommand(text, { lang, vocation: "knight", branch: "guardian", inventory: [], inCombat: false });
assert(say("falar com Borin")?.type === "npc_talk" && say("conversar com a anciã")?.type === "npc_talk" && say("talk to the cook", "en")?.type === "npc_talk", "talking by voice finds the person");
assert(say("falar oi pessoal")?.type === "world_chat" && say("falar com vocês é bom")?.type === "world_chat", "chat still works");
assert(say("aceitar missão")?.type === "quest_next" && say("entregar")?.type === "quest_next" && say("aceitar grupo")?.type === "party_accept" && say("aceitar troca")?.type === "trade_accept", "accepting a quest does not clash with groups and trades");
assert([["escolher um", 0], ["escolho a segunda", 1], ["escolher três", 2]].every(([text, way]) => { const said = say(text as string); return said?.type === "fate_pick" && said.way === way; }), "decisions by voice");
const story = say("diário");
assert(story?.type === "journey_open" && story.tab === "story", "the journal opens by voice");
const music = say("desligar música");
assert(music?.type === "music_set" && !music.on, "music can be turned off by voice");

// The arrow
const spawned = INITIAL_SPAWNS.map((spawn, i) => ({ ...spawn, uid: `m${i}`, hp: 9, maxHp: 9 }));
const novice = { ...fresh(), ...was(5, 8) };
assert(wayToQuest(novice, spawned) !== null && followed(novice) === QUESTS.find((quest) => questStatus(novice, quest) === "offer")!.id, "from the start the arrow leads to whoever has a quest");
const lost = QUESTS.filter((quest) => {
  const doing: PlayerState = { ...novice, level: 30, progress: { ...novice.progress, follow: quest.id, story: { [GATE_QUEST]: "done", [quest.id]: "active" } } };
  return !wayToQuest(doing, spawned);
});
assert(lost.length === 0, "every quest has a way from the village", lost.map((quest) => quest.id));
const tasked: PlayerState = { ...novice, progress: { ...novice.progress, contract: { templateId: "wolf", required: 3, progress: 0 } } };
const track = wayToQuest(tasked, spawned)!;
assert(spawned.some((m) => m.templateId === "wolf" && m.x === track.target.x && m.y === track.target.y) && questPrey(tasked, []).has("wolf") && !questPrey(novice, []).has("wolf"), "a hunt task marks its prey and leads to the nearest");
const beyond = wayToQuest({ ...tasked, progress: { ...tasked.progress, contract: { templateId: "minotaur", required: 3, progress: 0 } } }, spawned)!;
assert(beyond.path.every((spot) => inSight(spot.x, spot.y, novice.x, novice.y)) && beyond.exit !== undefined && beyond.steps > beyond.path.length, "the way shown ends where one can see no farther");
const silent = setFollow(tasked, "off", "pt").player;
assert(wayToQuest(silent, spawned) === null && questPrey(silent, []).has("wolf") && wayToQuest(setFollow(silent, null, "pt").player, spawned) !== null && sanitizeProgress(silent.progress).follow === "off", "it can be turned off and on, and is saved");
for (const [text, quest] of [["desligar seta", "off"], ["ligar seta", null], ["seta da missão", null]] as const) { const said = parseCommand(text, { lang: "pt", vocation: "knight", branch: "guardian", inventory: [], inVillage: true } as unknown as Parameters<typeof parseCommand>[1]); assert(said?.type === "follow" && said.quest === quest, `"${text}" is understood`, said); }

// More than one goal at a time, and the arrow goes with the one that is picked.
{
  const begin = createInitialState("knight", "guardian", "pt");
  const list = goalsOf(begin.player, begin.quests, "pt");
  assert(list.length > 2 && new Set(list.map((goal) => goal.id)).size === list.length && list[0].title === nextGoal(begin.player, begin.quests, "pt").title, "there are several goals, each one once");
  const walkable = list.filter((goal) => goal.follow);
  assert(walkable.length > 0 && walkable.every((goal) => followed({ ...begin.player, progress: { ...begin.player.progress, follow: goal.follow } }) === goal.follow), "the arrow follows every goal that has a place");
}

if (failed > 0) {
  console.error(`\n${failed} story test(s) failed`);
  process.exit(1);
}
console.log("\nAll story tests passed");
