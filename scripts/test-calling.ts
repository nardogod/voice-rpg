import { createInitialState, applyEquip, isCityZone } from "../src/game/helpers.ts";
import { ITEMS, BRANCHES } from "../src/game/content/data.ts";
import { MAX_LEVEL, xpForLevel } from "../src/game/content/config.ts";
import { STYLES, trailArts } from "../src/game/battle/arts.ts";
import { kit } from "../src/game/battle/state.ts";
import { blowOn, healForce, unitOf } from "../src/game/battle/might.ts";
import { fitHands, equipBlock, lendArm } from "../src/game/combat/weapons.ts";
import { TRAIL_NAMES, callingLevel, familiesOf, forceOf, keepCallings, masteryStep, sanitizeCallings, seasoned, trainCalling } from "../src/game/player/calling.ts";
import { armOfTrail, masteriesFor, masteryOf, openPerks, perkSum, roadsOf } from "../src/game/player/mastery.ts";
import { levelsOf, roadOf, gains } from "../src/game/player/growth.ts";
import { WINGS, openWings } from "../src/game/player/wings.ts";
import { lacking, wingsFor } from "../src/game/player/scribe.ts";
import { addGoldValue } from "../src/game/player/coins.ts";
import { applyJourneyAction, sanitizeProgress } from "../src/game/player/progress.ts";
import { gainXp } from "../src/game/adventure/story.ts";
import { TITLES } from "../src/game/player/titles.ts";
import { applyProfileToState, profileFromState } from "../src/game/player/storage.ts";
import { backOf } from "../src/game/player/gathering.ts";
import { homeOf } from "../src/game/adventure/home.ts";
import { fighting } from "../src/game/battle/state.ts";
import { at } from "../src/game/content/world.ts";
import type { BranchId, PlayerState } from "../src/game/types.ts";
import { hero } from "./balance-sim.ts";

/** The mastery of a calling: whoever stays is strong, whoever hops begins again, and nothing is lost on the way. */
let failed = 0;
const check = (ok: boolean, text: string, seen?: unknown) => { console.log(`${ok ? "PASS" : "FAIL"}  ${text}${ok ? "" : ` (${JSON.stringify(seen)})`}`); if (!ok) failed += 1; };
const CLASSES = Object.keys(BRANCHES) as BranchId[];
const on = (player: PlayerState, trail: number): PlayerState => ({ ...player, progress: { ...player.progress, arts: [trail] } });
const loyal = (branch: BranchId, level: number, trail = 0): PlayerState => keepCallings(on(hero(branch, level, 0, true), trail));

check(CLASSES.every((branch) => (["pt", "en"] as const).every((lang) => TRAIL_NAMES[branch][lang].join() === STYLES[branch][lang].join())), "the trails have the same names everywhere");
{
  let player = { ...hero("guardian", 1, 0, true), xp: 0, nextXp: xpForLevel(1) } as PlayerState;
  player = { ...player, progress: { ...player.progress, callings: {} } };
  let behind = 0;
  while (player.level < 60) { player = gainXp(player, Math.ceil(player.nextXp / 5), "pt").player; if (callingLevel(player) < player.level) behind += 1; }
  check(behind === 0 && callingLevel(player) <= player.level + 4, "who never leaves the trail is never behind", [behind, callingLevel(player), player.level]);
  const other = on(player, 2);
  check(callingLevel(other) === 1 && callingLevel(on(other, 0)) === callingLevel(player), "the other trails know nothing of it, and the old one waits");
  const taught = gainXp(other, masteryStep(1) + 1, "pt").player;
  check(callingLevel(taught) === 2 && callingLevel(on(taught, 0)) === callingLevel(player), "and only the one in use learns");
}
for (const branch of CLASSES) {
  const old = loyal(branch, 30);
  const green = on(old, 1);
  const [a, b] = [seasoned(green), green];
  const [strike, hurt, heal] = [unitOf(b) / unitOf(a), blowOn(b, 60) / blowOn(a, 60), healForce(b) / healForce(a)];
  check(callingLevel(old) === 30 && forceOf(old).damage === 100 && strike < 0.72 && strike > 0.4 && hurt > 1.2 && hurt < 1.7 && heal < 0.85, `${branch}: a newcomer at level 30 hits for ${Math.round(strike * 100)}% and takes ${Math.round(hurt * 100)}%`, [strike, hurt, heal]);
  const before = { ...old.equipment.weapon };
  const turned = fitHands(lendArm(fitHands(green).player)).player;
  const { weapon } = turned.equipment;
  check(Boolean(weapon) && (weapon!.minLevel ?? 1) <= 1 && before.id !== undefined, `${branch}: the hands of a newcomer hold a weapon of a newcomer`, [weapon?.id, turned.inventory.map(({ item }) => item.id)]);
  check(kit(turned).filter(Boolean).length <= 2 && kit(old).filter(Boolean).length > 6, `${branch}: and the spells open again with the mastery`, kit(turned).map((art) => art?.id));
  check([0, 1, 2].every((trail) => { const p = on(old, trail); return familiesOf(branch, trail as 0 | 1 | 2).includes(armOfTrail(p)) && masteryOf(p, armOfTrail(p)).level === callingLevel(p) && roadsOf(p).length >= 2 && roadOf(p, armOfTrail(p), "pt").steps.length > 10; }), `${branch}: every trail has its road on the board`);
}
const club = loyal("guardian", 30, 2);
const heavy = Object.values(ITEMS).filter((item) => item.weaponFamily === "club" && (item.minLevel ?? 0) >= 20 && (item.minLevel ?? 0) <= 30 && !item.gifts)[0];
check(equipBlock(club, heavy, "pt") === null && equipBlock({ ...club, progress: { ...club.progress, callings: { "guardian:2": 5000 } } }, heavy, "pt")?.includes("maestria") === true, "a heavy club asks for the mastery of the club", heavy?.id);
check(applyEquip(on(club, 0), heavy).equipment.weapon?.id !== heavy.id, "and nobody slips it on");
{ const early = { ...seasoned(loyal("elemental", 3)), progress: { ...loyal("elemental", 3).progress, callings: {} } } as PlayerState; check(forceOf(early).damage >= 90, "in the first levels trying another trail costs little", forceOf(early)); }

// What one looks at
check(TITLES.filter((title) => /^(sword|axe|club|bow|spear|dagger|wand|rod)50$/.test(title.id) && title.won(loyal("guardian", 60, 1))).map(({ id }) => id).join() === "sword50", "the title of a master is for the weapon of the trail alone");
const levels = levelsOf(club);
check(gains(levels, on(club, 0), "pt").length === 0 && gains(levelsOf(on(club, 0)), club, "pt").length === 0, "changing trails is no news of a level");
{ const up = trainCalling(club, masteryStep(30)); const told = gains(levels, up, "pt"); check(told.length === 1 && told[0].name.includes("Clava"), "a level of mastery is", told); }
check(openPerks(club) <= masteriesFor("guardian").length * 4 && perkSum(club, "spell") > 0, "the gifts still count");

// Old characters
const veteran = { ...hero("berserker", 24, 0, true) } as PlayerState;
const kept = keepCallings({ ...veteran, progress: { ...veteran.progress, mastery: { sword: 90_000, leather: 4000 }, arts: [1] } });
check(callingLevel(kept) === 24 && kept.progress.mastery?.leather === 4000 && kept.progress.mastery.sword === undefined && callingLevel(on(kept, 0)) === 1 && keepCallings(kept) === kept, "whoever comes from before is at home on the trail in use", kept.progress);
check(sanitizeCallings({ "guardian:2": 50.7, "guardian:9": 5, "nobody:1": 4, "hunter:1": -3 })!["guardian:2"] === 50 && Object.keys(sanitizeCallings({ "guardian:2": 50, "guardian:9": 5, "nobody:1": 4, "hunter:1": -3 })!).length === 1 && sanitizeProgress({ callings: {} }).callings !== undefined && sanitizeProgress({}).callings === undefined, "only real trails are read back");
check(callingLevel({ ...club, progress: { ...club.progress, callings: { "guardian:2": 9e12 } } }) === MAX_LEVEL, "a hundred levels");

// Wings
for (const branch of CLASSES) {
  let player: PlayerState = { ...loyal(branch, 75), ...homeOf({ progress: {} as never }).start };
  const poor = applyJourneyAction(player, { type: "wings" }, "pt");
  let ok = !poor.ok && isCityZone(player.x, player.y) && openWings(player) === 0;
  for (const { tier } of WINGS) {
    const next = wingsFor(player)!;
    ok = ok && next.tier === tier && Object.keys(next.reagents).every((id) => lacking(player).has(id as never));
    player = addGoldValue(player, next.gold);
    player = { ...player, progress: { ...player.progress, materials: { ...player.progress.materials, ...Object.fromEntries(Object.entries(next.materials).map(([id, n]) => [id, n! + 200])) }, reagents: { ...next.reagents } } };
    ok = ok && !applyJourneyAction({ ...player, x: 1, y: 1 }, { type: "wings" }, "pt").ok;
    const made = applyJourneyAction(player, { type: "wings" }, "pt");
    ok = ok && made.ok; player = made.player;
  }
  check(ok && openWings(player) === 4 && wingsFor(player) === null && backOf(player) === 40 && openWings(on(player, 1)) === 0 && sanitizeProgress(player.progress).wings === 4, `${branch}: four pairs of wings, and a trail one does not know keeps them folded`, [ok, openWings(player)]);
}

// Where one was
{
  const born = createInitialState("knight", true, "pt", "guardian");
  const account = { version: 2 as const, accountName: "a", activeProfileId: "p", profiles: [] };
  const away = at("forest", 20, 20);
  const spot = [0, 1, 2, 3, 4, 5].map((i) => ({ x: away.x + i, y: away.y }));
  const back = spot.map((place) => { const state = { ...born, profileId: "p", player: { ...keepCallings(born.player), ...place, hp: 30 } }; const profile = profileFromState(state); return profile.place ? applyProfileToState(born, profile, account) : null; }).filter(Boolean);
  check(back.length > 0 && back.every((state) => spot.some(({ x, y }) => state!.player.x === x && state!.player.y === y) && !isCityZone(state!.player.x, state!.player.y) && !fighting(state!) && (state!.battle?.buffs.hide ?? 0) > Date.now()), "one comes back to where one was, with a moment unseen", back.length);
  const dead = profileFromState({ ...born, player: { ...born.player, ...back[0]!.player, dead: true } });
  const home = applyProfileToState(born, dead, account).player;
  check(dead.place === undefined && isCityZone(home.x, home.y), "the dead wake up at home");
  const lost = applyProfileToState(born, { ...profileFromState(back[0]!), place: undefined }, account).player;
  check(isCityZone(lost.x, lost.y), "and so does whoever comes from before");
}
void trailArts;
console.log(failed ? `\n${failed} failed` : "\nAll good");
if (failed) process.exit(1);
