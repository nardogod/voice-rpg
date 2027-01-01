import { fromOldMap as old } from "./old-map.ts";
import { BRANCHES, ITEMS, MONSTERS } from "../src/game/content/data.ts";
import { DUNGEONS, HUNT_STYLES, RARE_CHANCE, SHARDS_PER_RARE, TOP_LEVEL, WINS_PER_MARK, tripPrize, claimHunt, dungeonOdds, dungeonUnlocked, huntRuns, startHunt } from "../src/game/adventure/dungeons.ts";
import { errand, wantedReagents, wantedStuff } from "../src/game/adventure/errands.ts";
import { xpForLevel } from "../src/game/content/config.ts";
import { marksOf } from "../src/game/adventure/coffers.ts";
import { bestFriend, catchUp, seeFriends } from "../src/game/player/catchUp.ts";
import { RECIPES } from "../src/game/player/crafting.ts";
import { createInitialState } from "./kitted.ts";
import { addInventoryItem } from "../src/game/helpers.ts";
import { parseCommand } from "../src/game/voice/parser.ts";
import { reviewOf } from "../src/game/adventure/review.ts";
import { MATERIALS, sanitizeProgress } from "../src/game/player/progress.ts";
import { combatStats } from "../src/game/combat/stats.ts";
import type { BranchId, GameState, HuntStyle } from "../src/game/types.ts";
import { type Gear, hero } from "./balance-sim.ts";

let failed = 0;
function assert(ok: boolean, describe: string, got?: unknown) {
  if (ok) return console.log(`PASS  ${describe}`);
  failed += 1;
  console.error(`FAIL  ${describe}`, got === undefined ? "" : JSON.stringify(got));
}
const branches = Object.keys(BRANCHES) as BranchId[];
const styles = Object.keys(HUNT_STYLES) as HuntStyle[];
const HOUR = 3_600_000;
const mean = (list: number[]) => list.reduce((sum, value) => sum + value, 0) / list.length;
const stage = (level: number): [number, Gear] => (level < 5 ? [0, false] : level < 7 ? [1, false] : level < 9 ? [1, true] : level < 11 ? [2, true] : level < 14 ? [2, "crafted"] : [4, "crafted"]);
const at = (branch: BranchId, level: number) => hero(branch, level, ...stage(level));

for (const dungeon of DUNGEONS) {
  assert(dungeon.foes.every((id) => MONSTERS[id]) && RECIPES.some((row) => row.materials[dungeon.rare]), `${dungeon.id}: real monsters, and a use for its rare piece`);
  const chance = (level: number, style: HuntStyle) => mean(branches.map((branch) => dungeonOdds(at(branch, level), dungeon.id, style, 40).success));
  const [bold, even, safe] = styles.map((style) => chance(dungeon.level, style));
  assert(bold < even && even <= safe && even >= 60 && safe >= 80 || (dungeon.level >= 11 && even >= 85), `${dungeon.id}: at its level the style decides (${[bold, even, safe].map(Math.round).join(" ")})`);
  assert(chance(dungeon.level + 3, "balanced") > 95, `${dungeon.id}: a stronger character masters it`);
  if (dungeon.level > 3) assert(chance(Math.max(1, dungeon.level - 4), "balanced") < 35, `${dungeon.id}: a weak one is gambling`);
}
const early = dungeonOdds(at("guardian", 5), "mine", "balanced");
const later = dungeonOdds(at("guardian", 9), "mine", "balanced");
assert(later.runMs < early.runMs && dungeonOdds(at("guardian", 9), "mine", "aggressive").runMs < later.runMs, "strength and boldness make more dungeons fit in an hour", [early.runMs, later.runMs]);
assert(JSON.stringify(dungeonOdds(at("curse", 7), "tomb", "balanced")) === JSON.stringify(dungeonOdds(at("curse", 7), "tomb", "balanced")), "the promised odds do not change by looking again");

const home = (branch: BranchId, level: number, potions = 0): GameState => {
  const base = createInitialState(BRANCHES[branch].vocation, true, "pt", branch);
  let { inventory } = base.player;
  for (const id of ["health_potion", "mana_potion"]) if (potions > 0) inventory = addInventoryItem(inventory, ITEMS[id], potions);
  return { ...base, profileName: "Lia", player: { ...at(branch, level), x: base.player.x, y: base.player.y, inventory } };
};
const knight = home("guardian", 5, 40);
assert(!startHunt(knight, "mine", "balanced", "pt", 0).ok && dungeonUnlocked(knight.player, "den"), "the next dungeon opens after the one before");
assert(!startHunt({ ...knight, player: { ...knight.player, dead: true } }, "den", "balanced", "pt", 0).ok && !startHunt({ ...knight, player: { ...knight.player, ...old(14, 5) } }, "den", "balanced", "pt", 0).ok, "nobody leaves fallen or from outside the village");
const gone = startHunt(knight, "den", "balanced", "pt", 1000);
assert(gone.ok && !startHunt(gone.state, "den", "balanced", "pt", 2000).ok, "one journey at a time");
const { hunt } = gone.state;
const soon = claimHunt(gone.state, "pt", 1000 + 60_000);
assert(soon.ok && soon.report!.runs === 0 && soon.state.player.xp === knight.player.xp && soon.state.hunt === null, "coming back early costs and gives nothing");
assert(claimHunt(gone.state, "pt", 0).report!.runs === 0, "a clock turned back gives nothing");
assert(huntRuns(hunt!, 1000 + 72 * HOUR) === huntRuns(hunt!, 1000 + 8 * HOUR), "three days away are worth one night");
const night = claimHunt(gone.state, "pt", 1000 + 8 * HOUR);
assert(JSON.stringify(night.state) === JSON.stringify(claimHunt(gone.state, "pt", 1000 + 8 * HOUR).state), "claiming again cannot change the luck");
assert(night.report!.wins > 0 && night.state.player.progress.dungeons.den === night.report!.wins && dungeonUnlocked(night.state.player, "mine"), "clearing it opens the next one");
assert(night.report!.skills.length > 0 && night.report!.gold > 0 && (night.state.player.progress.materials.hide ?? 0) === night.report!.common, "it trains skills and brings common loot", night.report);
assert(night.state.player.level - knight.player.level <= 3, "a night is worth few levels", night.report!.levels);

const lost = claimHunt({ ...gone.state, hunt: { ...hunt!, odds: { ...hunt!.odds, success: 2, successDry: 2 } } }, "pt", 1000 + 8 * HOUR, () => 0.9);
assert(lost.report!.wins === 0 && lost.report!.gold > 0 && lost.report!.gold < night.report!.gold * 0.4 && lost.report!.rareDropped + lost.report!.common === 0, "defeats pay a fifth of the gold and no pieces", lost.report);
const worn = (state: GameState) => JSON.stringify([state.player.equipment, state.gravestones, state.player.dead]);
assert(worn(lost.state) === worn(knight) && lost.state.player.level >= knight.player.level, "defeats never take gear or levels");

const steady = { ...hunt!, odds: { success: 98, successDry: 40, health: 2, mana: 0, runMs: 20 * 60_000 } };
const short = claimHunt({ ...home("guardian", 5, 10), hunt: steady }, "pt", 1000 + 8 * HOUR, () => 0.5);
const potions = home("guardian", 5, 10).player.inventory.find((row) => row.item.id === "health_potion")!.qty;
assert(short.report!.healthPotions === Math.floor(potions / 2) * 2 && short.report!.dryRuns === 24 - Math.floor(potions / 2) && short.report!.wins === Math.floor(potions / 2), "without potions the chance falls", short.report);

let state: GameState = { ...home("classic", 14), hunt: null };
state = { ...state, player: { ...state.player, progress: { ...state.player.progress, dungeons: { den: 1, mine: 1, tomb: 1, warcamp: 1, nest: 1 } } } };
let [wins, rares, dropped] = [0, 0, 0];
for (let i = 0; i < 60; i += 1) {
  const trip = startHunt(state, "nest", "defensive", "pt", 1_700_000_000_000 + i * 9 * HOUR + i * 7919);
  const done = claimHunt(trip.state, "pt", trip.state.hunt!.endsAt);
  wins += done.report!.wins;
  dropped += done.report!.rareDropped;
  rares += done.report!.rareDropped + done.report!.rareJoined;
  state = { ...done.state, player: { ...done.state.player, level: 14 } };
}
assert(Math.abs(dropped / wins - RARE_CHANCE) < 0.012, "rare pieces drop as often as promised", [dropped, wins]);
assert(rares - dropped === Math.floor(wins / SHARDS_PER_RARE) && state.player.progress.materials.eye === rares, "shards join into whole pieces, whatever the luck", [rares, dropped, wins]);
const nightly = rares / 60;
assert(nightly >= 1 && nightly <= 3, `a night brings one to three rare pieces (${nightly.toFixed(1)})`);

const far = home("guardian", 18, 60);
far.player.progress.dungeons = { den: 3 };
const trip = (level: number, route: "normal" | "horde" | "elite", hours = 8, from = far) => startHunt(from, "den", "defensive", "pt", 1000, { level, route, hours });
assert(trip(18, "horde", 2).state.hunt!.endsAt === 1000 + 2 * HOUR && huntRuns(trip(18, "normal", 1).state.hunt!, 1000 + 9 * HOUR) <= 5, "the journey ends when the player chose");
assert(!startHunt(knight, "den", "balanced", "pt", 0, { route: "elite" }).ok, "Horde and Elite open after the first victory");
for (const dungeon of DUNGEONS) {
  const pay = Array.from({ length: TOP_LEVEL - dungeon.level + 1 }, (_, i) => tripPrize(dungeon, dungeon.level + i, "normal"));
  assert(pay.every((row, i) => i === 0 || (row.gold > pay[i - 1].gold && row.xp > pay[i - 1].xp && row.common >= pay[i - 1].common && row.shards >= pay[i - 1].shards)), `${dungeon.id}: every level up pays more`);
}
// What a night is worth, and to whom.
for (const level of [8, 14, 20, 29, 45, 70]) {
  const dungeon = [...DUNGEONS].reverse().find((entry) => entry.level <= level)!;
  const from = home("elemental", level, 400);
  from.player = { ...from.player, nextXp: xpForLevel(level) };
  const go = (player: typeof from.player) => { const left = startHunt({ ...from, player }, dungeon.id, "defensive", "pt", 1000, { level }); return claimHunt({ ...left.state, hunt: { ...left.state.hunt!, odds: { ...left.state.hunt!.odds, success: 98, successDry: 98, runMs: 24 * 60_000 } } }, "pt", 1000 + 8 * HOUR); };
  assert(dungeonUnlocked(from.player, dungeon.id) || level < dungeon.level + 5, `level ${level}: nobody goes back to the den first`);
  from.player.progress.dungeons = Object.fromEntries(DUNGEONS.map(({ id }) => [id, 1]));
  const alone = go(from.player);
  const levels = alone.report!.xp / xpForLevel(level);
  assert(levels >= 1.2 && levels <= 3, `level ${level}: a night is worth some two levels (${levels.toFixed(1)})`);
  const masteries = (p: typeof from.player) => Object.values(p.progress.mastery ?? {}).reduce((sum, xp) => sum + (xp ?? 0), 0);
  assert(masteries(alone.state.player) > masteries(from.player) && (alone.state.player.progress.wear?.head?.xp ?? 0) > 0 && alone.report!.rested! > 0, "and the masteries grow, and the rest with them");
  assert((alone.state.player.progress.afkWins ?? 0) + (alone.report!.marks ?? 0) * WINS_PER_MARK === (level >= 20 ? alone.report!.wins : 0), "the wins of the high dungeons are counted towards a mark", alone.report);
  const friend = seeFriends(from.player, [{ name: "Ana", level: level + 5, party: true }], 1000);
  const late = go(friend);
  assert(late.report!.helped === 60 && late.report!.xp > alone.report!.xp * 1.5 && catchUp({ ...friend, level: level + 4 }, 1000) === 1 && catchUp(seeFriends(from.player, [{ name: "Ana", level: 100, party: true }], 1000), 1000) === Math.min(2, 1 + (99 - level) * 0.15), "whoever is behind a friend learns more, until they are close");
}
// What one goes out for.
const needy = home("assassin", 15, 400);
needy.player = { ...needy.player, nextXp: xpForLevel(15), progress: { ...needy.player.progress, arts: [0], owned: [], known: [], materials: {}, stored: {}, reagents: {} } };
const on = (route: "normal" | "horde" | "elite" | "treasure") => { const left = startHunt(needy, "warcamp", "defensive", "pt", 1000, { level: 15, route }); return claimHunt({ ...left.state, hunt: { ...left.state.hunt!, odds: { ...left.state.hunt!.odds, success: 98, successDry: 98, runMs: 20 * 60_000 } } }, "pt", 1000 + 8 * HOUR); };
const [training, stuff, , treasure] = (["normal", "horde", "elite", "treasure"] as const).map(on);
const missing = (p: typeof needy.player) => wantedStuff(p).reduce((sum, [, n]) => sum + n, 0);
assert(missing(needy.player) > 0 && missing(stuff.state.player) < missing(needy.player) - 15 && Object.keys(stuff.state.player.progress.reagents ?? {}).length > 0 && stuff.report!.finds!.length > 0, "going for ingredients brings what the next spells ask for", stuff.report!.finds);
assert(wantedStuff(stuff.state.player).every(([, n]) => n > 0) && wantedReagents(needy.player, 15).every(([id]) => (stuff.state.player.progress.reagents?.[id] ?? 0) <= new Map(wantedReagents(needy.player, 15)).get(id)!), "and never more of the rare ones than they need");
assert(training.report!.xp > stuff.report!.xp * 1.4 && treasure.report!.gold + treasure.report!.goldLeft > (training.report!.gold + training.report!.goldLeft) * 1.8 && DUNGEONS.every(() => treasure.report!.diary!.length > 10 && !treasure.report!.diary!.includes("{")), "training teaches more, treasure pays more, and there is a story", [training.report!.xp, stuff.report!.xp]);
assert(errand(needy.player, "treasure", 15, 200, () => 0.05).pieces.length === 200 && errand(needy.player, "normal", 15, 200, () => 0.05).pieces.length === 0, "pieces of armour only for who goes for treasure");
assert(marksOf({ progress: { ...far.player.progress, kills: {}, marks: { spent: 1, seals: 0, found: 4 } } }) === 3, "the marks brought can be traded");
const ana = seeFriends(far.player, [{ name: "Ana", level: 30, party: true }, { name: "Stranger", level: 90, party: false }], 1000);
assert(bestFriend(ana, 1000)!.level === 30 && seeFriends(far.player, [{ name: "Stranger", level: 90, party: false }], 1000) === far.player, "only who has been in the party counts as a friend");
assert(bestFriend(seeFriends(ana, [{ name: "Ana", level: 33, party: false }], 2000), 2000)!.level === 33 && bestFriend(ana, 1000 + 40 * 24 * HOUR) === null, "a friend is followed wherever they are seen, and forgotten after a month");
assert(JSON.stringify(sanitizeProgress(JSON.parse(JSON.stringify(ana.progress))).friends) === JSON.stringify(ana.progress.friends) && sanitizeProgress({ friends: [null, { name: 3 }] }).friends === undefined, "friends are saved");
const perfect = reviewOf(claimHunt({ ...gone.state, hunt: { ...hunt!, odds: { ...hunt!.odds, success: 98, successDry: 98 } } }, "pt", 1000 + 2 * HOUR, () => 0.5).report!, "pt");
assert(perfect.mood === "great" && perfect.bad.every((line) => !/Perdeu/.test(line)) && perfect.good.length >= 2, "a clean journey is told as such", perfect);
const parched = claimHunt({ ...home("guardian", 5, 2), hunt: { ...hunt!, odds: { ...hunt!.odds, health: 1, mana: 0, success: 98, successDry: 2 } } }, "pt", 1000 + 8 * HOUR, () => 0.5).report!;
const thirst = reviewOf(parched, "pt");
assert(parched.dryTrail!.length === parched.runs && parched.trail!.length === parched.runs && thirst.mood === "bad" && thirst.bad.some((line) => line.includes("poções acabaram na 4ª")) && thirst.tip.includes(`${parched.needs!.health} poções de vida`), "running dry is named, with how many to take", thirst);
assert(reviewOf(soon.report!, "pt").mood === "none" && reviewOf({ ...parched, chance: undefined, chanceDry: undefined, expected: undefined, dryTrail: undefined, needs: undefined, own: undefined, xpShare: undefined }, "pt").tip !== "", "an older report can still be read");
const [low, peak] = [10, 40].map((level) => dungeonOdds(at("guardian", 14), "den", "balanced", 40, { level }).success);
assert(low > peak + 40, "raising the level lowers the chance", [low, peak]);
const greedy = startHunt(far, "den", "defensive", "pt", 1000, { level: 40 }).state;
const beaten = (state: GameState) => claimHunt({ ...state, hunt: { ...state.hunt!, odds: { ...state.hunt!.odds, success: 2, successDry: 2 } } }, "pt", 1000 + 8 * HOUR, () => 0.9).report!;
assert(beaten(greedy).gold / beaten(greedy).runs <= beaten(trip(18, "normal").state).gold / beaten(trip(18, "normal").state).runs + 1, "losing far above one's level is no shortcut");
for (const level of [18, 26, 30]) {
  const strong: GameState = { ...far, player: { ...far.player, level } };
  const gone30 = trip(level, "normal", 8, strong).state;
  const got = claimHunt({ ...gone30, hunt: { ...gone30.hunt!, odds: { ...gone30.hunt!.odds, success: 98, successDry: 98 } } }, "pt", 1000 + 8 * HOUR).report!;
  assert(got.levels <= 2, `a night at level ${level} is worth two levels at most`, got.levels);
}

const ringed = hero("elemental", 9, 1, true);
assert(combatStats({ ...ringed, equippedRing: ITEMS.ash_ring }).mag === combatStats(ringed).mag + 24, "the new rings feed the attribute of the class");
assert(Object.keys(MATERIALS).length === 71, "every material has its card");
const say = (text: string) => parseCommand(text, { lang: "pt", vocation: "knight", branch: "guardian", inventory: [] } as Parameters<typeof parseCommand>[1])?.type;
assert(say("masmorras") === "crawls_open" && say("abrir masmorras") === "crawls_open" && say("entrar na masmorra") === "crawl_enter" && say("caçar afk") === "hunt_open" && say("voltar da masmorra") === "hunt_claim", "voice opens the map and calls the character back", [say("masmorras"), say("voltar da masmorra")]);

if (failed > 0) {
  console.error(`\n${failed} dungeon test(s) failed`);
  process.exit(1);
}
