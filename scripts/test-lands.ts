import { QUESTS, QUEST_ITEMS, applyQuestAction, questDrops, questStatus, receiverOf } from "../src/game/adventure/story.ts";
import { ARTS } from "../src/game/battle/arts.ts";
import { FORGED } from "../src/game/battle/forged.ts";
import { specials } from "../src/game/battle/state.ts";
import { NEW_ENTRIES } from "../src/game/content/creatures5.ts";
import { BRANCHES, INITIAL_SPAWNS, ITEMS, MONSTERS, NPCS, REGIONS, at, sizeOf } from "../src/game/content/data.ts";
import { GROWN } from "../src/game/content/grown.ts";
import { REAGENTS, RECIPES_OF_SPELLS, carriersText, lacking, reagentDrops, recipesFor, readBook, writeSpell, type ReagentId } from "../src/game/player/scribe.ts";
import { sourcesOf } from "../src/game/player/itemSources.ts";
import { sanitizeProgress } from "../src/game/player/progress.ts";
import { addGoldValue } from "../src/game/player/coins.ts";
import { hero } from "./balance-sim.ts";
import { REALMS, REALM_BEASTS, payAt } from "../src/game/content/realms.ts";
import { piecesOf } from "../src/game/content/realmGear.ts";
import { xpForLevel } from "../src/game/content/config.ts";
import { REWRITES } from "../src/game/player/scribe.ts";
import { rankOf } from "../src/game/battle/state.ts";
import { AWAKENINGS, awaken, sanitizeAwake } from "../src/game/player/awaken.ts";
import { perkSum } from "../src/game/player/mastery.ts";
import { buildTraits, buildsFor } from "../src/game/player/traits.ts";
import { duel } from "./battle-sim.ts";
import type { BranchId, PlayerState } from "../src/game/types.ts";

let failed = 0;
const check = (ok: boolean, name: string, got?: unknown) => { if (!ok) failed += 1; console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : ` (${JSON.stringify(got)?.slice(0, 700)})`}`); };
const CLASSES = Object.keys(BRANCHES) as BranchId[];
const lives = new Set(INITIAL_SPAWNS.map((spawn) => spawn.templateId));

// The lands
check(Object.values(GROWN).every((rows) => rows.every((row) => row.length === rows[0].length)), "every grown place is a full rectangle");
check(NEW_ENTRIES.length === 26 && NEW_ENTRIES.every(({ id }) => lives.has(id)) && lives.has("missing_name"), "every new creature lives somewhere", NEW_ENTRIES.filter(({ id }) => !lives.has(id)).map(({ id }) => id));
const strays = INITIAL_SPAWNS.filter(({ uid }) => /^(hive|cistern|veins|trench|thunder|amber|homestead|ribs|brink)_/.test(uid)).filter(({ uid, x, y }) => { const place = REGIONS.find(({ id }) => id === uid.split("_")[0]); if (!place) return false; const { w, h } = sizeOf(place.id); return x < place.x || y < place.y || x >= place.x + w || y >= place.y + h; });
check(strays.length === 0, "and stays in its own land", strays);

// Pieces
const orphans = Object.values(ITEMS).filter((item) => ["weapon", "helmet", "armor", "legs", "boots", "shield", "ring", "amulet"].includes(item.kind) && sourcesOf(item.id, "pt").length === 0).map(({ id }) => id);
check(orphans.length === 0, "every piece of gear comes from somewhere", orphans);
const early = NEW_ENTRIES.flatMap(({ id, level }) => MONSTERS[id].drops.filter(({ itemId }) => (ITEMS[itemId].minLevel ?? 1) > level + 5).map(({ itemId }) => `${id}:${itemId}`));
check(early.length === 0, "nobody leaves what whoever hunts it is far from wearing", early);
const FAMILIES = ["sword", "axe", "club", "bow", "spear", "dagger", "wand", "rod"];
const steps = FAMILIES.map((family) => { const levels = [...new Set(Object.values(ITEMS).filter((item) => item.weaponFamily === family).map((item) => item.minLevel ?? 1))].sort((a, b) => a - b); return { family, gap: Math.max(...levels.slice(1).map((level, i) => level - levels[i])), top: levels.at(-1) }; });
check(steps.every(({ gap, top }) => gap <= 5 && top! >= 99), "no family of weapon waits more than five levels for the next one", steps);
const wardrobe = (["plate", "leather", "cloth"] as const).flatMap((make) => ["helmet", "armor", "legs", "boots"].map((kind) => { const levels = [...new Set([1, ...Object.values(ITEMS).filter((item) => item.kind === kind && (item.make === make || !item.make)).map((item) => item.minLevel ?? 1)])].sort((a, b) => a - b); return { make, kind, gap: Math.max(...levels.slice(1).map((level, i) => level - levels[i])), top: levels.at(-1) }; }));
check(wardrobe.every(({ gap, top }) => gap <= 7 && top! >= 99), "and no piece of armour more than seven", wardrobe.filter(({ gap, top }) => gap > 7 || top! < 99));

// The spells that are written
const missing = Object.entries(REAGENTS).flatMap(([id, { from }]) => from.filter((beast) => !MONSTERS[beast]).map((beast) => `${id}:${beast}`));
check(missing.length === 0, "every ingredient is carried by somebody who exists", missing);
const late = RECIPES_OF_SPELLS.flatMap((recipe) => (Object.keys(recipe.reagents) as ReagentId[]).filter((id) => Math.min(...REAGENTS[id].from.map((beast) => MONSTERS[beast].level)) > recipe.level + 2).map((id) => `${recipe.id}:${id}`));
check(late.length === 0, "and by somebody that a character of that level can meet", late);
check(CLASSES.every((branch) => new Set(recipesFor(branch).map(({ reagents }) => Object.keys(reagents).slice(0, 2).join())).size === 3) && new Set(RECIPES_OF_SPELLS.map(({ reagents }) => Object.keys(reagents).sort().join())).size === 24, "no two spells ask for the same things");
for (const branch of CLASSES) {
  for (const recipe of recipesFor(branch)) {
    let player: PlayerState = { ...hero(branch, recipe.level, 0, true), ...at("vale", 30, 30) };
    player = addGoldValue(player, recipe.gold + 50); player = { ...player, progress: { ...player.progress, reagents: {}, materials: { ...recipe.materials }, stored: {} } as PlayerState["progress"] };
    const short = !writeSpell(player, recipe.id, true, "pt").ok;
    let kills = 0;
    for (const id of Object.keys(recipe.reagents) as ReagentId[]) while ((player.progress.reagents?.[id] ?? 0) < recipe.reagents[id]! && kills < 5000) { player = reagentDrops(player, REAGENTS[id].from[0], "pt").player; kills += 1; }
    const saved = { ...player, progress: { ...player.progress, reagents: sanitizeProgress(player.progress).reagents } };
    const away = !writeSpell(saved, recipe.id, false, "pt").ok;
    const bound = writeSpell(saved, recipe.id, true, "pt");
    const done = readBook(bound.player, ITEMS[`book_${recipe.id}`], false, "pt");
    check(short && away && done.ok && specials(done.player).some((art) => art?.id === recipe.id) , `${ARTS[recipe.id].name}: gathered in ${kills} kills, written once, and ready to cast`, done.message);
  }
  const all = { ...hero(branch, 30, 0, true) }; const full = { ...all, progress: { ...all.progress, wings: 4, owned: recipesFor(branch).map(({ id }) => id) } };
  check([...lacking(full).keys()].every((id) => REALMS.some(({ essence }) => essence.id === id)) && reagentDrops(full, "honey_drone", "pt", () => 0).found.length === 0, `${branch}: nothing falls for whoever needs nothing`);
}
check(FORGED.every(({ id }) => RECIPES_OF_SPELLS.some((recipe) => recipe.id === id)) && (Object.keys(REAGENTS) as ReagentId[]).every((id) => carriersText(id, 10, "pt").length > 0 && carriersText(id, 10, "en").length > 0), "every one of them can be written, and the book says where to look");

// Every quest can be done, the spells of the three legends among them
let player: PlayerState = { ...hero("elemental", 100, 0, true) };
player = { ...player, progress: { ...player.progress, story: { gate_key: "done" } } };
for (const id of [...REALMS.flatMap(({ quests }) => quests.map((quest) => quest.id)), "last_egg", "leviathan", "stopped_hour", "honey_debt", "deep_wishes", "second_sun", "cut_rope", "names_in_amber", "laid_tables", "last_line"]) {
  const quest = QUESTS.find((entry) => entry.id === id)!;
  const by = (npc: string) => { const { x, y } = NPCS.find((entry) => entry.id === npc)!; return { x, y: y + 1 }; };
  player = { ...player, ...by(quest.giver) };
  const offered = questStatus(player, quest) === "offer";
  const taken = applyQuestAction(player, { type: "quest_accept", questId: id }, "pt");
  player = taken.player;
  const homeless = Object.keys(quest.items).filter((item) => !QUEST_ITEMS[item].from?.monsters.some((beast) => lives.has(beast)));
  let kills = 0;
  for (const item of Object.keys(quest.items)) while ((player.progress.questItems[item] ?? 0) < quest.items[item] && kills < 500) { player = questDrops(player, QUEST_ITEMS[item].from!.monsters[0], "pt").player; kills += 1; }
  player = { ...player, ...by(receiverOf(quest)) };
  const paid = applyQuestAction(player, { type: "quest_deliver", questId: id }, "pt");
  player = paid.player;
  check(offered && taken.ok && homeless.length === 0 && paid.ok && questStatus(player, quest) === "done" && (!quest.reward.art || (player.progress.owned?.includes(quest.reward.art) === true)), `quest ${id}: taken, gathered in ${kills} kills and paid${quest.reward.art ? ", with its spell" : ""}`, { offered, taken: taken.message, homeless, paid: paid.message });
}
// The realms, from 31 to 100
const beasts = REALM_BEASTS;
check(REALMS.length === 8 && beasts.length === 88 && beasts.every(({ id }) => lives.has(id)), "eighty-eight creatures live in the realms and on the Isle of the Masters", beasts.filter(({ id }) => !lives.has(id)).map(({ id }) => id));
check(Array.from({ length: 70 }, (_, i) => 31 + i).every((level) => beasts.some((beast) => Math.abs(beast.level - level) <= 1)), "and there is prey for every level up to 100");
const gear = REALMS.flatMap((realm) => [...piecesOf(realm, "low"), ...piecesOf(realm, "high")]);
check(gear.length === 352 && gear.every((id) => ITEMS[id] && sourcesOf(id, "pt").length > 0), "every piece of the two wardrobes of each realm lies with somebody", gear.filter((id) => !sourcesOf(id, "pt").length));
check(gear.every((id) => Object.values(MONSTERS).filter((tpl) => !tpl.boss && tpl.drops.some((drop) => drop.itemId === id)).length === 1), "and with one kind of beast only");
check(Object.values(BRANCHES).every(({ id: branch }) => { let player = { ...hero(branch, 100, 0, true) } as PlayerState; player = { ...player, inventory: addGoldValue({ ...player }, 2_000_000).inventory, progress: { ...player.progress, owned: recipesFor(branch).map(({ id }) => id), ranks: {}, materials: { dust: 900, crest: 300 }, stored: {}, reagents: Object.fromEntries(REALMS.map(({ essence }) => [essence.id, 30])) } }; const [first] = recipesFor(branch); for (let i = 0; i < REWRITES; i += 1) { const next = writeSpell(player, first.id, true, "pt"); if (!next.ok) return false; player = next.player; } return !writeSpell(player, first.id, true, "pt").ok && rankOf(player, first.id) === REWRITES + 1; }), "a written spell can be written again seven times");
const low = { ...hero("elemental", 60, 0, true) };
check(awaken(low, 50, 1, false, "pt").ok && !awaken(low, 70, 1, false, "pt").ok && !awaken(low, 50, 1, true, "pt").ok && perkSum(awaken(low, 40, 1, false, "pt").player, "spell") === perkSum(low, "spell") + 5 && sanitizeAwake({ 40: 2, 50: 9, 41: 1 })?.[40] === 2 && Object.keys(sanitizeAwake({ 40: 2, 50: 9, 41: 1 })!).length === 1, "awakenings open every ten levels, count, and survive being saved");
const hours = Array.from({ length: 70 }, (_, i) => 30 + i).reduce((sum, level) => sum + xpForLevel(level) / payAt(level), 0) * 45 / 3600;
check(hours > 15 && hours < 45, `from 30 to 100 there are some ${Math.round(hours)} hours of hunting`, hours);
for (const { id, level } of beasts) {
  const boss = level % 10 === 0;
  const lord = id !== REALMS.find((realm) => realm.boss.id === id)?.boss.id && boss;
  const wins = CLASSES.map((branch) => [3, 11, 19].filter((seed) => duel(branch, [seed % 3], level, [id], seed, { clever: true, potions: boss ? 4 : 1, limit: 240, grown: { traits: buildTraits(buildsFor(branch)[0], (level - 1) * 3), awake: Object.fromEntries(AWAKENINGS.filter((entry) => entry.level <= level).map((entry) => [entry.level, seed % 3])) } }).won).length);
  const all = wins.reduce((sum, won) => sum + won, 0);
  check(lord ? all >= 3 : boss ? all >= 10 : all >= 18 && wins.every((won) => won > 0), `${id} (${level}): ${lord ? "a world lord can be beaten alone, by the best" : boss ? "a lord of a hall can be beaten" : "every calling can hunt it"} (${wins.join(" ")})`);
}

// How hard they are, met at their own level with the gear of that stage and one potion, or three for a lord
for (const { id, level, boss } of NEW_ENTRIES) {
  const wins = CLASSES.map((branch) => [3, 11, 19].filter((seed) => duel(branch, [seed % 3], level, [id], seed, { clever: !boss, potions: boss ? 3 : 1, limit: 240, past: true }).won).length);
  const all = wins.reduce((sum, won) => sum + won, 0);
  check(boss ? all >= 5 && all <= 21 : all >= 18 && wins.every((won) => won > 0), `${id}: ${boss ? "a lord is hard, and can be beaten" : "every calling can hunt it"} (${wins.join(" ")})`);
}
if (failed) process.exit(1);
