import { MASTERS } from "../src/game/player/talents.ts";
import { titleOf } from "../src/game/player/titles.ts";
import { fromOldMap as old } from "./old-map.ts";
import { ITEMS, MONSTERS } from "../src/game/content/data.ts";
import { slotForItem } from "../src/game/helpers.ts";
import { rarityOf, sourcesOf } from "../src/game/player/itemSources.ts";
import { DROPS } from "../src/game/content/drops.ts";
import { SIGNATURES } from "../src/game/content/signatures.ts";
import { EDGE, MASTERIES, giftsOf, masteriesFor, perksOf, MILESTONES, MAX_MASTERY, choosePerk, chosenPerk, lessons, masteryOf, masteryXpFor, openPerks, perkSum, trainMastery, wornMasteries } from "../src/game/player/mastery.ts";
import { recordKill, sanitizeProgress } from "../src/game/player/progress.ts";
import { gearResist, MAX_RESIST } from "../src/game/combat/stats.ts";
import { simulateMonsterTurn } from "../src/game/combat/monsterTurn.ts";
import { EMPTY_EFFECTS, effectsAfterCast, tickCombatEffects } from "../src/game/combat/vocations.ts";
import { startCombatTurn } from "../src/game/combat/combat.ts";
import { compareGear } from "../src/game/combat/compareGear.ts";
import { BRANCHES } from "../src/game/content/data.ts";
import { NEWS } from "../src/game/content/news.ts";
import { parseCommand } from "../src/game/voice/parser.ts";
import type { BranchId, CombatEffects, GameState, MapMonster, PlayerState } from "../src/game/types.ts";
import { autoFight } from "../src/game/combat/autoFight.ts";
import { ANCIENT, FAR, hero } from "./balance-sim.ts";

let failed = 0;
const check = (ok: boolean, name: string, got?: unknown) => { if (!ok) failed += 1; console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : ` (${JSON.stringify(got)})`}`); };

// Items
const wearable = Object.values(ITEMS).filter((item) => slotForItem(item));
check(wearable.length > 220 && wearable.every((item) => sourcesOf(item.id).length > 0), "every piece of gear can be had somewhere", wearable.filter((item) => sourcesOf(item.id).length === 0).map((item) => item.id));
check(new Set(Object.values(ITEMS).map((item) => item.namePt)).size === Object.keys(ITEMS).length && new Set(Object.values(ITEMS).map((item) => item.name)).size === Object.keys(ITEMS).length, "no two items share a name");
check(rarityOf("dawn_sword") === "legendary" && rarityOf("steel_helmet") === "common" && rarityOf("antler_bow") === "rare", "rarity follows how hard it is to get");
const looks = new Map<string, string>();
const twins = wearable.filter((item) => { const look = JSON.stringify(item.visual); const same = looks.has(look); looks.set(look, item.id); return same; });
check(twins.every((item) => item.id.startsWith("ancient_")), "every piece has a look of its own", twins.map((item) => item.id));

// Resistance and amulets
const guard = { ...hero("guardian", 28, 0, FAR.guardian), hp: 9000, maxHp: 9000 };
const dressed: PlayerState = { ...guard, equipment: { ...guard.equipment, amulet: ITEMS.nameless_seal, armor: ITEMS.meteor_armor, legs: ITEMS.meteor_legs, boots: ITEMS.meteor_boots, head: ITEMS.meteor_helmet, shield: ITEMS.meteor_shield } };
check(gearResist(dressed, "death") === 34 && gearResist(dressed, "physical") === 0 && MAX_RESIST < 50, "resistances add up, and never to half", gearResist(dressed, "death"));
const foe = (id: string, share = 1): MapMonster => ({ uid: id, templateId: id, ...old(6, 5), hp: Math.round(MONSTERS[id].maxHp * share), maxHp: MONSTERS[id].maxHp });
const turn = (id: string, player: PlayerState, effects: Partial<CombatEffects> = {}, share = 1) => simulateMonsterTurn({ player, monster: foe(id, share), monsters: [foe(id, share)], effects: { ...EMPTY_EFFECTS, ...effects } });
const spellOf = (player: PlayerState) => { const far = { ...foe("star_eater"), ...old(6, 17) }; return simulateMonsterTurn({ player: { ...player, ...old(9, 17) }, monster: far, monsters: [far], effects: { ...EMPTY_EFFECTS } }).actions[0].dmg; };
const caped = { ...guard, equipment: { ...guard.equipment, amulet: ITEMS.nameless_seal } };
check(spellOf(caped) < spellOf(guard), "an amulet softens the spells of monsters", [spellOf(caped), spellOf(guard)]);
check(compareGear(guard, ITEMS.nameless_seal, "pt")?.verdict === "better", "the card compares amulets");

// The new tricks of monsters
const seen = (id: string, test: (result: ReturnType<typeof turn>) => boolean, share = 1) => [0, 1, 2, 3, 4, 5].some((foeTurns) => test(turn(id, guard, { foeTurns }, share)));
check(seen("bog_candle", (r) => r.effects.sapTicks > 0) && seen("choir_of_teeth", (r) => r.effects.muteTicks > 0), "they sap strength and steal the voice");
const undone = turn("rust_moth", { ...guard, shieldTurns: 6 }, { mirrorTicks: 3, rageTicks: 3 });
check(undone.player.shieldTurns === 0 && undone.effects.mirrorTicks === 0 && undone.effects.rageTicks === 0, "a moth undoes shield, mirror and song");
const lit = turn("powder_keg", guard, {}, 0.3);
const blown = turn("powder_keg", guard, lit.effects, 0.3);
check(lit.effects.foeFuse === 1 && blown.monster.hp === 0 && blown.actions[0].dmg > lit.actions[0].dmg, "a keg warns, and then goes with a bang");

// The new spells
const cast = (branch: BranchId, id: string, effects: CombatEffects = EMPTY_EFFECTS) => effectsAfterCast(effects, BRANCHES[branch].spells.find((spell) => spell.id === id)!, hero(branch, 20, 0, true), "orc");
const mirrored = turn("orc", guard, { ...cast("guardian", "mirror_wall") });
check(mirrored.monster.hp < MONSTERS.orc.maxHp, "a mirror sends the blow back");
const oath = turn("orc", { ...guard, hp: 2 }, cast("guardian", "final_oath"));
check(oath.player.hp === 1 && !oath.player.dead, "under the vow nobody falls", oath.player.hp);
check(startCombatTurn(false, guard, false, cast("berserker", "frenzy").hasteTicks > 0).actionsLeft === 3, "frenzy gives one more attack");
const orc = foe("orc");
const helped = tickCombatEffects({ player: hero("hunter", 12, 0, true), monsters: [orc], activeMonsterUid: "orc", effects: cast("hunter", "hunting_hawk") } as unknown as GameState, "pt");
check(helped.state.monsters[0].hp < orc.hp && helped.state.effects.allyTicks === 3, "the hawk strikes by itself");
const ill = { ...EMPTY_EFFECTS, venomTicks: 3, webTicks: 2, slowTicks: 1, sapTicks: 2 };
const clean = cast("classic", "absolution", ill);
check(clean.venomTicks + clean.webTicks + clean.slowTicks + clean.sapTicks === 0, "absolution washes it all away");

// Masteries
let fighter = hero("berserker", 10, 0, true);
check(wornMasteries(fighter).join() === "sword,leather" && !choosePerk(fighter, "sword", 0, 0, false, "pt").ok, "a gift waits for its level", wornMasteries(fighter));
const beaten = recordKill(fighter, "orc", "pt").player;
check(beaten.progress.mastery?.sword === MONSTERS.orc.xp && beaten.progress.mastery?.leather === Math.round(MONSTERS.orc.xp / 2), "a victory teaches the weapon in full and the clothes by half");
const dressedIn = (head: string | null, armor: string | null, legs: string | null, boots: string | null): PlayerState => ({ ...fighter, equipment: { ...fighter.equipment, head: head ? ITEMS[head] : null, armor: armor ? ITEMS[armor] : null, legs: legs ? ITEMS[legs] : null, boots: boots ? ITEMS[boots] : null } as PlayerState["equipment"] });
const plateOf = (player: PlayerState) => recordKill(player, "orc", "pt").player.progress.mastery?.leather ?? 0;
check(plateOf(dressedIn(null, "tanned_coat", null, null)) === Math.round(MONSTERS.orc.xp / 6) && plateOf(dressedIn("tanned_hood", "tanned_coat", "tanned_legs", null)) === plateOf(fighter), "one piece already teaches, three teach in full");
check(!wornMasteries(dressedIn(null, "steel_armor", null, null)).includes("plate") && wornMasteries(dressedIn("nameless_crown", "steel_armor", "steel_legs", null)).includes("plate"), "gifts still ask for three pieces, and a crown goes with the chest");
check((recordKill(dressedIn("leather_helmet", "leather_armor", "leather_legs", "leather_boots"), "orc", "pt").player.progress.mastery?.leather ?? 0) > 0, "the first leather teaches too");
const grown = trainMastery(fighter, 500, "pt");
fighter = grown.player;
check(masteryOf(fighter, "sword").level >= 5 && grown.lines.some((line) => line.includes("Escolha")) && openPerks(fighter) >= 1, "level five opens a choice", grown.lines);
check(!choosePerk(fighter, "sword", 0, 0, true, "pt").ok, "not in the middle of a fight");
fighter = choosePerk(fighter, "sword", 0, 0, false, "pt").player;
const levels = Math.round((masteryOf(fighter, "sword").level - 1) * EDGE.strike * 100) / 100;
check(perkSum(fighter, "dot") === 15 && perkSum({ ...fighter, equipment: { ...fighter.equipment, weapon: null } } as PlayerState, "dot") === 0, "the gift works only with that gear on");
fighter = choosePerk(fighter, "sword", 0, 1, false, "pt").player;
check(perkSum(fighter, "basic") === levels && perkSum(fighter, "dot") === 0 && perkSum(fighter, "leech") === 2, "the choice can change");
const saved = sanitizeProgress(JSON.parse(JSON.stringify(fighter.progress)));
check(chosenPerk({ ...fighter, progress: saved }, "sword", 0) === 1 && saved.mastery?.sword === fighter.progress.mastery?.sword, "masteries are saved");
const bad = sanitizeProgress({ mastery: { sword: -4, spoon: 9 }, perks: { "sword:0": 7, "spoon:1": 1 } } as never);
check(!bad.mastery && !bad.perks, "damaged masteries are cleaned", [bad.mastery, bad.perks]);
const hours = [MILESTONES[0], MILESTONES[1], MILESTONES[2]].map((level) => { let sum = 0; for (let i = 1; i < level; i += 1) sum += Math.round(60 * 1.24 ** (i - 1)); return sum; });
check(hours[0] < 500 && hours[1] > 3000 && hours[2] > 30000, "the first gift comes soon, the last one is a long road", hours);

// The tree belongs to the trail
const on = (branch: BranchId, trail: number, ring?: string): PlayerState => { const who = hero(branch, 20, 0, ANCIENT[branch]); return { ...who, equippedRing: ring ? ITEMS[ring] : null, progress: { ...who.progress, arts: [trail] } }; };
const roads = (Object.keys(BRANCHES) as BranchId[]).flatMap((branch) => [0, 1, 2].map((trail) => JSON.stringify([masteriesFor(branch)[0], branch === "guardian" ? "plate" : masteriesFor(branch).at(-1)!].map((id) => perksOf(on(branch, trail), id)))));
check(new Set(roads).size === 24, "every trail has a tree of its own");
check((Object.keys(BRANCHES) as BranchId[]).every((branch) => [0, 1, 2].every((trail) => masteriesFor(branch).every((id) => perksOf(on(branch, trail), id).every(([a, b]) => a.kind !== b.kind)))), "each choice is between two different things");
const caller = on("naturalist", 2);
const chose = { ...caller, progress: { ...caller.progress, mastery: { rod: 9_999_999 }, perks: { "2w:0": 0 as const } } };
check(perkSum(chose, "pet") > perkSum({ ...chose, progress: { ...chose.progress, arts: [0] } }, "pet"), "a choice stays with its trail");
check(perkSum(on("naturalist", 2, "whistle_ring"), "pet") > perkSum(caller, "pet") && perkSum(caller, "pet") > 0 && giftsOf(on("naturalist", 0), ITEMS.ancient_rod)[0].kind === "dot", "rings and great weapons speak to the trail");
check(Object.values(SIGNATURES).flat().every(({ ring, from }) => ITEMS[ring] && DROPS[from].some((drop) => drop.itemId === ring)), "every trail has its ring somewhere");

// The long road past level 30
const upTo = (level: number) => { let sum = 0; for (let i = 1; i < level; i += 1) sum += masteryXpFor(i); return sum; };
const mage = (level: number, perks: Record<string, 0 | 1> = {}): PlayerState => { const who = on("elemental", 2); return { ...who, progress: { ...who.progress, mastery: { wand: upTo(level) }, perks } }; };
check([1, 29, 30, 31, 50, 99, 100].every((level) => masteryOf(mage(level), "wand").level === level) && MAX_MASTERY === 100 && masteryOf(mage(100), "wand").next === 0, "a hundred levels");
const pair = perksOf(mage(1), "wand");
const worth = (level: number, tier: number, side: 0 | 1, perks: Record<string, 0 | 1>) => perkSum(mage(level, perks), pair[tier][side].kind) - perkSum(mage(level), pair[tier][side].kind);
check(worth(39, 0, 1, { "2w:0": 0 }) === 0 && perkSum(mage(40), pair[0][0].kind) >= pair[0][0].value && perkSum(mage(40), pair[0][1].kind) >= pair[0][1].value, "at level 40 both gifts of level 5 work", pair[0]);
check(!choosePerk(mage(40), "wand", 0, 1, false, "pt").ok && openPerks(mage(40)) === 2, "and there is nothing left to choose there", openPerks(mage(40)));
check(perkSum(mage(50, { "2w:3": 0 }), "echo") === 12 && perkSum(mage(100, { "2w:3": 0 }), "echo") === 18 && perkSum(mage(49, { "2w:3": 0 }), "echo") === 0, "the echo comes at 50, and grows at 100");
check((Object.keys(BRANCHES) as BranchId[]).every((branch) => { const side = (id: "wand" | "cloth") => MASTERS[branch](0)[id === "wand" ? "weapon" : "body"].map(({ kind }) => kind); return side("wand").includes("echo") && side("cloth").includes("ward"); }), "every calling has its echo and its breath");
const second = { ...mage(60), equipment: { ...mage(60).equipment } };
check(lessons(second, 600).find(({ id }) => id === "cloth")!.gained === 600 && lessons(mage(1), 600).find(({ id }) => id === "cloth")!.gained === 300, "a master learns the next one twice as fast", lessons(second, 600));
check(titleOf(mage(100))?.id === "wand100" && titleOf(mage(50))?.id === "wand50", "and carries the title", titleOf(mage(50)));

// Balance: everything mastered is felt, and does not turn the game over.
for (const branch of Object.keys(BRANCHES) as BranchId[]) {
  const plain = hero(branch, 19, 5, ANCIENT[branch]);
  const reach = (player: PlayerState) => { let wins = 0; for (let scale = 0.6; scale < 6; scale *= 1.06) for (let i = 0; i < 60; i += 1) { let state = ((i * 7 + 1) * 2654435761) >>> 0; if (autoFight(player, "cinder_bones", { random: () => { state = (Math.imul(state, 1664525) + 1013904223) >>> 0; return state / 0x100000000; }, healBelow: 0.5, healthPotions: 2, scale }).won) wins += 1; } return 1.06 ** (wins / 60); };
  const gains = ([0, 1] as const).map((pick) => {
    const mastery = Object.fromEntries(MASTERIES.map(({ id }) => [id, 9_999_999]));
    const perks = Object.fromEntries(["0w", "0b", "shield"].flatMap((side) => MILESTONES.map((_, tier) => [`${side}:${tier}`, pick])));
    return Math.round((reach({ ...plain, progress: { ...plain.progress, mastery, perks } }) / reach(plain) - 1) * 100);
  });
  check(Math.max(...gains) >= 3 && Math.max(...gains) <= 60 && Math.min(...gains) >= 0, `${branch}: full masteries beat a monster ${gains.join("% or ")}% stronger`, gains);
}

const say = (text: string) => parseCommand(text, { lang: "pt", vocation: "knight", branch: "guardian", inventory: [], inCombat: false });
const board = say("quadro de maestrias");
check(board?.type === "skills_open" && board.tab === "mastery", "the board opens by voice", board);
const news = say("novidades");
const list = say("catálogo de itens");
check(news?.type === "journey_open" && news.tab === "news" && list?.type === "journey_open" && list.tab === "items", "so do the news and the catalogue");
check(new Set(NEWS.map((entry) => entry.id)).size === NEWS.length && NEWS.every((entry) => entry.groups.every((group) => group.lines.pt.length === group.lines.en.length)), "the news are told in both languages");
if (failed > 0) process.exit(1);
