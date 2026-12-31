import { WEAR_ARTS } from "../src/game/battle/pieces.ts";
import { TIER_NEEDS } from "../src/game/content/tiers.ts";
import { rightHands } from "./right-hands.ts";
import { BEAST_ARTS, HUMAN } from "../src/game/battle/beastArts.ts";
import { wayOf } from "../src/game/battle/ways.ts";
import { armOf } from "../src/game/battle/might.ts";
import { ARTS, FORMS, MAX_RANK, SPECIALS, variantOf, PLACES, STYLES, VITA, artsOf, grown, trailArts } from "../src/game/battle/arts.ts";
import { GRIPS } from "../src/game/battle/ways.ts";
import { TURN, aimAt, cast, pulse, type Env, type Happening } from "../src/game/battle/engine.ts";
import { PAINTED } from "../src/game/art/artIcons.ts";
import { QUESTS } from "../src/game/adventure/story.ts";
import { artFor, wallOf, battleOf, fighting, formOf, kit, lasts, specials, withSpecial } from "../src/game/battle/state.ts";
import { blockChance, handOf } from "../src/game/battle/might.ts";
import { lineOf, natureOf, temperLine } from "../src/game/battle/temper.ts";
import { AREAS_OF_MAP, BURIED, LOOKOUTS, LOST_PAGES, PIECES, addPiece, buyMap, chartSkill, chestNear, digUp, drawMap, inkFor, isDrawn, isSeen, lookAround, mapPrice, riddleOf, riddleText, shareSeen } from "../src/game/adventure/explore.ts";
import { BRANCHES, ITEMS, MONSTERS, NPCS, TILE_GRID, at } from "../src/game/content/data.ts";
import { PAGES } from "../src/game/content/pages.ts";
import { createInitialState } from "./kitted.ts";
import { isWalkable } from "../src/game/helpers.ts";
import { addGoldValue, goldFromStacks } from "../src/game/player/coins.ts";
import { GATHER_NODES, MARK_MS, TOIL_MAX_MS, canToil, endToil, gatherOnce, startGathering, startToil, strikeWell, toilRate, toilUnits, unitMs } from "../src/game/player/gathering.ts";
import { speedOf, stepMs, stepOn } from "../src/game/player/pace.ts";
import { REST_EVERY, REST_EVERY_TOWN, restPlayer } from "../src/game/player/rest.ts";
import { applyJourneyAction, sanitizeProgress, spoilsOf } from "../src/game/player/progress.ts";
import { createHeldWalk } from "../src/game/ui/heldWalk.ts";
import { FIELD, dressedFor, duel, usual } from "./battle-sim.ts";
import { hero } from "./balance-sim.ts";
import type { BranchId, GameState, MapMonster, PlayerState } from "../src/game/types.ts";

let failed = 0;
const check = (ok: boolean, name: string, got?: unknown) => { if (!ok) failed += 1; console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : ` (${JSON.stringify(got)?.slice(0, 600)})`}`); };
const CLASSES = Object.keys(BRANCHES) as BranchId[];

// The book
check(Object.keys(ARTS).length === 200 + 28 + 24 + BEAST_ARTS.length + WEAR_ARTS.length && SPECIALS.length === 7 + 24 && CLASSES.every((id) => artsOf(id).length === 24 && [0, 1, 2].every((trail) => trailArts(id, trail).every(Boolean))), "eight callings, three trails, eight spells in each");
check(CLASSES.every((id) => STYLES[id].pt.length === 3 && artsOf(id).every((art) => PAINTED.includes(art.id))) && [...SPECIALS.map(({ art }) => art.id), "vita"].every((id) => PAINTED.includes(id)), "every spell has a painted picture of its own", CLASSES.flatMap((id) => artsOf(id)).filter((art) => !PAINTED.includes(art.id)).map((art) => art.id));
const at1 = hero("elemental", 1, 0, false);
check(kit(at1).map((art) => art?.name ?? "").join() === "Flama,,,,,,,,Vita" && kit({ ...at1, level: 16 }).every(Boolean) && kit({ ...at1, level: 2 }).filter(Boolean).length === 3, "the places open with the levels, the bar in order", kit(at1).map((art) => art?.name));
check(sanitizeProgress({ path: "ice" } as never).arts?.join() === "2" && sanitizeProgress({ arts: [1, 2, 1, 0] } as never).arts?.join() === "1", "an old mixed bar becomes the trail it leaned to", sanitizeProgress({ arts: [1, 2, 1, 0] } as never).arts);
const icy = { ...at1, level: 20, progress: { ...at1.progress, arts: [2], ranks: { elemental_02: 3, elemental_00: 5 } } };
check(kit(icy).slice(0, 8).every((art, i) => art?.id === `elemental_${PLACES[i]}2`), "only the spells of the trail are on the bar");
check(sanitizeProgress({ ranks: { elemental_00: 19, nothing: 3, vita: 2 } } as never).ranks?.elemental_00 === MAX_RANK && !("nothing" in (sanitizeProgress({ ranks: { nothing: 3, vita: 2 } } as never).ranks ?? {})), "points are saved, and nonsense is not");
check(artsOf("curse").every((art) => { const best = grown(art, MAX_RANK); return best.wait < art.wait && (art.power === 0 || best.power > art.power * 1.4); }), "points make a spell stronger and quicker");

// A fight
const env: Env = { lang: "pt", random: () => 0.5, fell: (state, monster) => ({ ...state, monsters: state.monsters.filter((other) => other.uid !== monster.uid) }) };
const scene = (branch: BranchId, foes: [string, number, number][], level = 12, more: Partial<PlayerState> = {}): GameState => ({ ...createInitialState(BRANCHES[branch].vocation, true, "pt", branch), started: true, player: { ...hero(branch, level, 2, true), ...FIELD, ...more }, monsters: foes.map(([templateId, i, j], n): MapMonster => ({ uid: `f${n}`, templateId, x: FIELD.x + i, y: FIELD.y + j, hp: MONSTERS[templateId].maxHp * 20, maxHp: MONSTERS[templateId].maxHp * 20 })), activeMonsterUid: null });
const run = (state: GameState, from: number, ms: number) => { let s = state; const out: Happening[] = []; for (let now = from; now <= from + ms; now += 100) { const step = pulse(s, now, env); s = step.state; out.push(...step.out); } return { s, out }; };
const calm = scene("guardian", [["orc", 6, 0]]);
const seen = run(calm, 1000, 6000);
check(fighting(seen.s) || Math.hypot(seen.s.monsters[0].x - FIELD.x, seen.s.monsters[0].y - FIELD.y) >= 5, "a monster sees who comes near by itself");
const met = run(aimAt(scene("guardian", [["orc", 3, 0]]), "f0", 1000, env).state, 1000, 6000);
check(met.s.monsters[0].hp < met.s.monsters[0].maxHp && met.out.some((e) => e.kind === "swing") && met.s.player.hp < calm.player.maxHp, "one click is enough: the fighter walks up and strikes, and is struck");
check(!run({ ...scene("guardian", [["orc", 3, 0]]), hunt: {} as never }, 1000, 3000).out.length && !run(scene("guardian", [["orc", 1, 0]], 12, { progress: { ...calm.player.progress, toil: { material: "ore", since: 1 } } }), 1000, 3000).out.length, "who is away in an AFK dungeon or gathering alone is left in peace");
const town = at("vale", 9, 14);
check(!fighting(run({ ...calm, player: { ...calm.player, ...town }, monsters: [{ ...calm.monsters[0], x: town.x + 1, y: town.y }] }, 1000, 3000).s), "nobody is attacked in the city");
for (const branch of CLASSES) {
  const wrong: string[] = [];
  for (const art of [...artsOf(branch), VITA]) {
    const base = scene(branch, [["orc", 1, 0], ["wolf", 2, 1], ["wolf", 1, 1]], 20);
    const ready = { ...base, player: rightHands({ ...base.player, hp: Math.round(base.player.maxHp / 2), mana: 999, maxMana: 999, progress: { ...base.player.progress, arts: [art.pick] } }) };
    const aimed = aimAt(ready, "f0", 1000, env).state;
    const shot = cast(aimed, art.id, 1000, env);
    if (!shot.ok) { wrong.push(`${art.id}: ${shot.why}`); continue; }
    const later = run(shot.state, 1100, 3500);
    const b = battleOf(shot.state);
    const hurt = later.s.monsters.some((m, i) => m.hp < aimed.monsters[i].hp);
    const helped = later.s.player.hp > ready.player.hp || Object.values(b.buffs).some((until) => lasts(until, 1000)) || b.pets.length > 0 || shot.state.player.x !== ready.player.x || shot.state.player.y !== ready.player.y;
    if (!hurt && !helped) wrong.push(`${art.id} does nothing`);
    if (cast(shot.state, art.id, 1500, env).ok) wrong.push(`${art.id} has no wait`);
    if (shot.state.player.mana >= 999 && !art.fx.tap) wrong.push(`${art.id} is free`);
  }
  check(wrong.length === 0, `${branch}: all twenty-four spells and the heal work, cost and wait`, wrong);
}
// Rare and legendary: only for who has them, on two keys of their own
{
  const wrong: string[] = [];
  let count = 0;
  for (const branch of CLASSES) {
  const base = scene(branch, [["orc", 1, 0], ["wolf", 2, 1]], 30);
  for (const { art: word } of SPECIALS) {
    if (word.branch && word.branch !== branch) continue;
    count += 1;
    const art = ARTS[variantOf(word.id, branch)];
    const bare = { ...base, player: { ...base.player, hp: Math.round(base.player.maxHp / 2), mana: 999, maxMana: 999 } };
    if (cast(bare, art.id, 1000, env).ok) wrong.push(`${art.id} without having it`);
    const player = withSpecial(bare.player, word.id);
    if (specials(player).filter(Boolean).length !== 1 || specials({ ...player, level: 1 }).some(Boolean)) wrong.push(`${art.id} is not on its key`);
    const first = `${branch}_00`;
    const shot = cast(aimAt({ ...bare, player, battle: { ...battleOf(bare), past: [bare.player.maxHp], ready: { [first]: 99999 } } }, "f0", 1000, env).state, art.id, 1000, env);
    if (!shot.ok) { wrong.push(`${art.id}: ${shot.why}`); continue; }
    const later = run(shot.state, 1100, 6500);
    const { buffs, form } = battleOf(shot.state);
    const works = art.fx.renew ? !(first in battleOf(shot.state).ready) : art.power > 0 ? [...shot.out, ...later.out].some((e) => e.kind === "burst" && e.art === art.id) : art.fx.form ? form !== undefined : art.fx.vow ? later.out.some((e) => e.kind === "burst" && e.size === 3) : art.fx.rage ? (buffs.rage ?? 0) > 1000 : later.s.player.hp > bare.player.hp;
    if (!works) wrong.push(`${art.id} does nothing`);
    if (!battleOf(shot.state).ready[art.id] && !art.fx.reap) wrong.push(`${art.id} has no wait`);
  }
  }
  check(count === 8 * 10, "ten spells of no trail for each calling", count);
  check(wrong.length === 0, "four to buy, three to earn and three to write, and all of them work", wrong);
  const base = scene("guardian", [["orc", 1, 0]], 26);
  const two = withSpecial(withSpecial(withSpecial(base.player, "sold_twin"), "sold_nova"), "legend_draco");
  check(two.progress.owned?.length === 3 && specials(two).map((art) => art?.id).join() === "sold_nova_guardian,legend_draco," && sanitizeProgress(JSON.parse(JSON.stringify(two.progress))).worn?.join() === two.progress.worn?.join(), "one of each kind at a time, and it is saved", two.progress.worn);
  check(SPECIALS.every(({ gold, quest, forged }) => (forged ? true : gold ? gold >= 8000 : QUESTS.some((entry) => entry.id === quest && entry.reward.art))), "dear, or from a quest");
}
// The Naturalist: other bodies, and beasts at his side
{
  const wild = (trail: number) => { const s = scene("naturalist", [["orc", 2, 0]], 20); return { ...s, player: rightHands({ ...s.player, mana: 999, maxMana: 999, hp: 9999, maxHp: 9999, progress: { ...s.player.progress, arts: [trail] } }) }; };
  const wolf = cast(wild(1), "naturalist_41", 1000, env).state;
  check(formOf(battleOf(wolf), 1500)?.look === "shape_werewolf" && formOf(battleOf(run({ ...wolf, player: { ...wolf.player, mana: 60, progress: { ...wolf.player.progress, autoMana: false } } }, 1100, 60_000).s), 61_100) === null && stepMs(wolf, 1500) < stepMs(wild(1), 1500), "a wolf while there is mana, and quicker");
  const bitten = run(aimAt(wolf, "f0", 1000, env).state, 1000, 3000);
  check(Math.max(Math.abs(bitten.s.player.x - bitten.s.monsters[0].x), Math.abs(bitten.s.player.y - bitten.s.monsters[0].y)) <= 1, "a beast goes up to its prey");
  check(!cast(wolf, "naturalist_61", 1200, env).ok && battleOf(cast(cast(wolf, HUMAN, 1200, env).state, "naturalist_61", 1300, env).state).form?.id === "stag" && Object.keys(FORMS).length === 8, "one body at a time");
  let pack = cast(wild(2), "naturalist_42", 1000, env).state;
  pack = cast(pack, "naturalist_32", 3000, env).state;
  check(battleOf(pack).pets.length === 4 && battleOf(cast(cast({ ...pack, player: { ...pack.player } }, "naturalist_72", 5000, env).state, "naturalist_62", 7000, env).state).pets.length === 4, "the pack grows, up to four", battleOf(pack).pets.length);
  const near = run(aimAt(pack, "f0", 3000, env).state, 3100, 3000);
  check(near.out.some((e) => e.kind === "burst" && e.art === "naturalist_42"), "and fights");
  check(near.out.some((e) => e.kind === "number" && e.splat === "pet"), "their damage has a colour of its own");
  // An ally stays until it dies, whatever it is.
  const alone = (state: GameState): GameState => ({ ...state, monsters: [], activeMonsterUid: null });
  const long = run(alone(pack), 3100, 240_000);
  check(battleOf(long.s).pets.length === 4, "after four minutes they are all still there", battleOf(long.s).pets.length);
  check(pulse(long.s, 400_000, env).state === long.s, "at rest they cost nothing");
  const away = run({ ...long.s, player: { ...long.s.player, ...town } }, 400_000, 2000);
  check(battleOf(away.s).pets.every((pet) => Math.abs(pet.x - town.x) <= 3 && Math.abs(pet.y - town.y) <= 3), "they are never left behind, not even in a city");
  const war = run(aimAt({ ...cast(wild(2), "naturalist_22", 1000, env).state, monsters: pack.monsters.map((m) => ({ ...m, hp: 999_999, maxHp: 999_999 })) }, "f0", 3000, env).state, 3100, 240_000);
  check(war.out.some((e) => e.kind === "number" && e.text === "caiu") && battleOf(war.s).pets.length === 0, "blows bring them down", battleOf(war.s).pets.length);
  // What a master of level 50 has: a spell that comes back at once, and a breath for the worst moment.
  const master = (who: GameState, perks: Record<string, 0 | 1>): GameState => ({ ...who, player: { ...who.player, level: 30, progress: { ...who.player.progress, arts: [0], mastery: { wand: 5_000_000, cloth: 5_000_000 }, perks } } });
  const mage = scene("elemental", [["orc", 2, 0]], 20);
  const sure: Env = { ...env, random: () => 0.01 };
  const plain = cast(aimAt(master(mage, { "0w:3": 1 }), "f0", 1000, sure).state, "elemental_00", 1000, sure).state;
  const echoed = cast(aimAt(master(mage, { "0w:3": 0 }), "f0", 1000, sure).state, "elemental_00", 1000, sure).state;
  check((battleOf(plain).ready.elemental_00 ?? 0) > 1000 && battleOf(echoed).ready.elemental_00 === 1000 && echoed.player.mana > plain.player.mana, "an echo gives back the wait and the mana", [battleOf(plain).ready, battleOf(echoed).ready]);
  // The reflection of Gêmeo is the exception: three minutes, in a fight or at rest.
  const mirror = alone(wild(2));
  const twin = cast({ ...mirror, player: { ...mirror.player, progress: { ...mirror.player.progress, owned: ["sold_twin"], worn: ["sold_twin"] } } }, "sold_twin_naturalist", 1000, env).state;
  check(battleOf(twin).pets.length === 1 && battleOf(run(twin, 1100, 178_000).s).pets.length === 1 && battleOf(run(twin, 1100, 182_000).s).pets.length === 0, "a reflection stays three minutes", battleOf(twin).pets);
  const pup = run(cast(aimAt(wild(2), "f0", 1000, env).state, "naturalist_02", 1000, env).state, 1100, 1500);
  check(battleOf(pup.s).pets.length === 1 && battleOf(pup.s).pets[0].young === true, "Presa calls a young wolf for whoever has no beast");
}
// The ways of the guardian, the berserker and the elementalist: each one has a rule, and most ask for a weapon.
{
  const arm = (branch: BranchId, trail: number, weapon: string | null, level = 30) => {
    const s = scene(branch, [["orc", 1, 0], ["orc", 1, 1], ["orc", 0, 1]], level);
    const item = weapon ? ITEMS[weapon] : s.player.equippedWeapon;
    return { ...s, monsters: s.monsters.map((m) => ({ ...m, hp: 9e6, maxHp: 9e6 })), player: { ...s.player, hp: 99999, maxHp: 99999, mana: 9999, maxMana: 9999, equippedWeapon: item, equipment: { ...s.player.equipment, weapon: item }, progress: { ...s.player.progress, arts: [trail] } } };
  };
  const plain = (state: GameState, ms = 8000) => { let s = aimAt(state, "f0", 1000, env).state; const out = []; for (let now = 1000; now < 1000 + ms; now += 100) { const step = pulse(s, now, env); s = step.state; out.push(...step.out); } return { s, out }; };
  check(wayOf(arm("guardian", 1, "mace").player) === null && wayOf(arm("guardian", 1, "steel_sword").player)?.id === "arcane" && wayOf(arm("guardian", 2, "mace").player)?.id === "stagger" && wayOf(arm("berserker", 0, "steel_sword").player) === null, "a way needs its weapon");
  check(armOf(arm("guardian", 0, null).player)?.kind === "weapon" && wayOf(arm("guardian", 0, null).player)?.id === "counter", "a shield is a weapon for who fights with it");
  const said = (r: { out: { kind: string }[] }, text: string) => r.out.some((e) => (e as { text?: string }).text === text);
  check(said(plain(arm("guardian", 2, "mace")), "Abalado!"), "three blows of a club stagger");
  check(said(plain(arm("berserker", 2, "steel_sword"), 16000), "Fúria!"), "two weapons build fury");
  const hits = (r: { out: { kind: string }[] }) => r.out.filter((e) => e.kind === "number" && (e as { color?: string }).color === "#ffd9a0").length;
  const swings = (r: { out: { kind: string }[] }) => r.out.filter((e) => e.kind === "swing").length;
  const [two, one] = [plain(arm("berserker", 2, "steel_sword"), 24000), plain(arm("berserker", 0, "steel_sword"), 24000)];
  check(hits(two) / swings(two) > (hits(one) / swings(one)) * 1.7, "and each blow lands twice", [hits(two), swings(two), hits(one), swings(one)]);
  const great = swings(plain(arm("berserker", 1, "steel_sword"), 37000)), axe = swings(plain(arm("berserker", 0, "iron_axe" in ITEMS ? "iron_axe" : "dwarven_axe"), 36000));
  check(great >= 9 && great <= 12 && axe >= 9 && axe <= 12, "a berserker strikes about once for every two blows of a beast", [great, axe]);
  const chain = (ids: string[]) => { let s = arm("berserker", 1, "steel_sword"); const out = []; let now = 1000; for (const id of ids) { const c = cast(aimAt(s, "f0", now, env).state, id, now, env); s = c.state as typeof s; out.push(...c.out); now += 2000; } return { out }; };
  check(said(chain(["berserker_01", "berserker_11", "berserker_41", "berserker_31"]), "Remate!") && !said(chain(["berserker_01", "berserker_11", "berserker_41", "berserker_41"]), "Remate!"), "four different spells end in a finisher");
  const spark = (() => { let s = arm("elemental", 1, null) as GameState; const out: Happening[] = []; for (let now = 1000; now < 16000; now += 100) { if (now % 4000 === 1000) s = cast(aimAt(s, "f0", now, env).state, "elemental_01", now, env).state; const step = pulse(s, now, env); s = step.state; out.push(...step.out); } return { s, out }; })();
  check(spark.out.filter((e) => e.kind === "bolt" && (e as { color?: string }).color === "#d8c0ff").length >= 3 && spark.s.monsters.slice(1).every((m) => m.hp < m.maxHp), "charges go off and leap to the others", spark.s.monsters.map((m) => m.maxHp - m.hp));
  const low = { ...arm("curse", 1, null), } as GameState;
  let sip = { ...low, player: { ...low.player, hp: 100, maxHp: 1000 } };
  sip = cast(aimAt(sip, "f0", 1000, env).state, "curse_11", 1000, env).state;
  check(sip.player.hp - 100 <= 80, "stolen health has a limit in each turn", sip.player.hp);
}
// The weapon counts from the first day.
for (const branch of CLASSES) {
  const at = (level: number, armed: boolean) => { const base = hero(branch, level, ...dressedFor(branch, level)); const club = base.equippedWeapon ?? ITEMS.club; const who = branch === "guardian" ? { ...base, equippedWeapon: club, equipment: { ...base.equipment, weapon: club }, progress: { ...base.progress, arts: [2] } } : base; const p = armed ? who : { ...who, equippedWeapon: null, equipment: { ...who.equipment, weapon: null } }; return handOf(p, 0.5); };
  const least = Math.min(...[1, 3, 5, 10, 20].map((level) => at(level, true) / at(level, false)));
  check(least >= 2, `${branch}: an armed hand strikes at least twice as hard as a bare one`, least);
}
// A shot drinks mana and teaches magic; without mana a spark is left.
{
  const base = scene("elemental", [["orc", 3, 0]]);
  const shoot = (mana: number) => { const s = { ...base, player: { ...base.player, mana, maxMana: 0 }, monsters: base.monsters.map((m) => ({ ...m, hp: 9999, maxHp: 9999 })) }; return run(aimAt(s, "f0", 1000, env).state, 1000, 4500); };
  const [full, empty] = [shoot(500), shoot(0)];
  const learned = (s: GameState) => s.player.skills.magic.level * 1e6 + s.player.skills.magic.tries;
  check(full.s.player.mana < 500 && learned(full.s) > learned(base), "a wand drinks mana and teaches magic", full.s.player.mana);
  check(empty.s.monsters[0].hp < 9999 && empty.s.monsters[0].hp > full.s.monsters[0].hp && learned(empty.s) === learned(base), "without mana only a spark is left, and nothing is learned");
}
// The mouse: a spell goes where it points, and in reach of the arm.
{
  const s = scene("elemental", [["orc", 5, 0], ["wolf", -4, 0]], 20);
  const west = cast(s, "elemental_00", 1000, env, { x: FIELD.x - 4, y: FIELD.y });
  check(west.ok && west.state.activeMonsterUid === "f1", "a shot takes the monster under the mouse, not the old target");
  const zone = cast(s, "elemental_20", 1000, env, { x: FIELD.x + 3, y: FIELD.y + 1 });
  const lies = battleOf(zone.state).zones[0];
  check(zone.ok && lies.x === FIELD.x + 3 && lies.y === FIELD.y + 1, "ground is set where the mouse is", lies);
  const wide = cast({ ...s, monsters: [] }, "elemental_10", 1000, env, { x: FIELD.x, y: FIELD.y - 3 });
  check(wide.ok && wide.state.player.facing === "north", "a wall rises there with nobody near it");
  check(battleOf(wide.state).zones[0].wide === artFor(s.player, "elemental_10").fx.wall && wallOf(battleOf(wide.state).zones[0], 3).map((t) => `${t.x - FIELD.x},${t.y - FIELD.y}`).join(" ") === "1,-3 0,-3 -1,-3", "three tiles across the way", wallOf(battleOf(wide.state).zones[0], 3));
  check([1, 2, 5, 10].map((rank) => grown(ARTS.elemental_10, rank).fx.wall).join() === "3,4,7,9", "and longer with each rank", [1, 2, 5, 10].map((rank) => grown(ARTS.elemental_10, rank).fx.wall));
  check(!cast({ ...s, monsters: [] }, "elemental_10", 1000, env).ok, "and without a mouse it wants a monster");
  const far = cast(s, "elemental_30", 1000, env, { x: FIELD.x + 30, y: FIELD.y });
  check(far.ok || Boolean(far.why), "out of the picture the mouse says nothing");
}
// The wall of fire
{
  const walk = (foe: string, wall: boolean, seconds = 6): { trail: string[]; first: number; hp: number } => {
    let s = scene("elemental", [[foe, 5, 0]], 20);
    s = { ...s, player: { ...s.player, hp: 99999, maxHp: 99999 } };
    let now = 1000;
    s = cast(s, wall ? "elemental_10" : "elemental_00", now, env).state;
    s = { ...s, battle: { ...battleOf(s), chase: undefined } };
    const trail: string[] = []; let first = Infinity;
    for (; now < 1000 + seconds * 1000; now += 100) { s = pulse(s, now, env).state; const m = s.monsters[0]; if (!m) break; const step = `${m.x - FIELD.x},${m.y - FIELD.y}`; if (trail[trail.length - 1] !== step) trail.push(step); if (first === Infinity && s.player.hp < 99999) first = now - 1000; }
    return { trail, first, hp: (s.monsters[0]?.hp ?? 0) / (s.monsters[0]?.maxHp ?? 1) };
  };
  const stands = new Set(["2,-1", "2,0", "2,1"]);
  const [free, held] = [walk("orc", false), walk("orc", true)];
  check(free.trail.includes("2,0") && !held.trail.some((t) => stands.has(t)) && held.first > free.first + 700, "nobody walks through a wall of fire: it goes around, and comes later", [free, held]);
  check(held.hp < 1, "and burns on its way", held);
  const newt = Object.values(MONSTERS).find((tpl) => !tpl.boss && tpl.resist?.includes("fire") && !tpl.wits?.some((wit) => ["blink", "caster", "charge", "skittish", "ambush"].includes(wit)))!;
  check(walk(newt.id, true).trail.some((t) => stands.has(t)), "whoever resists fire walks straight through", [newt.id, walk(newt.id, true)]);
  check(walk("bull_king", true).trail.some((t) => stands.has(t)), "and so does a boss", walk("bull_king", true));
  const close = cast(scene("elemental", [["orc", 1, 0]], 20), "elemental_10", 1000, env).state;
  const [gone, stuck] = [cast(scene("elemental", [["orc", 1, 0]], 20, { progress: { ...hero("elemental", 20, 2, true).progress, arts: [1] } }), "elemental_21", 1000, env).state, run(cast(scene("elemental", [["orc", 1, 0]], 20, { progress: { ...hero("elemental", 20, 2, true).progress, arts: [2] } }), "elemental_22", 1000, env).state, 1100, 600).s];
  check(Math.hypot(gone.player.x - gone.monsters[0].x, gone.player.y - gone.monsters[0].y) > 3 && battleOf(gone).foes.f0.stun! > 2000, "the leap of lightning leaves whoever was near stunned", battleOf(gone).foes.f0);
  check(battleOf(stuck).foes.f0.root! > 1700 && battleOf(stuck).zones.length === 1, "and the frozen ground holds their feet", battleOf(stuck).foes.f0);
  check(close.monsters[0].x === FIELD.x + 2, "whoever stands where it rises is thrown to the far side", close.monsters[0]);
}
// Magic level, and following
{
  const wise = (level: number) => { const s = scene("elemental", [["orc", 2, 0]], 15); const skilled = { ...s, player: { ...s.player, skills: { ...s.player.skills, magic: { level, tries: 0 } } } }; const shot = cast(aimAt(skilled, "f0", 1000, env).state, "elemental_00", 1000, env); const after = run(shot.state, 1100, 900).s; return s.monsters[0].hp - after.monsters[0].hp; };
  check(wise(40) > wise(0) * 1.15, "a higher magic level strikes harder", [wise(0), wise(40)]);
  const near = scene("guardian", [["orc", 4, 0]]);
  const still = run(aimAt({ ...near, player: { ...near.player, progress: { ...near.player.progress, stand: true } } }, "f0", 1000, env).state, 1000, 400).s.player;
  check(still.x === near.player.x && still.y === near.player.y && run(aimAt(near, "f0", 1000, env).state, 1000, 900).s.player.x > near.player.x, "standing still is a choice, following another");
}

// The shield, and what walks by itself
{
  const shielded = scene("guardian", [["orc", 1, 0]], 12);
  const up = { ...shielded, player: { ...shielded.player, hp: 9999, maxHp: 9999, progress: { ...shielded.player.progress, arts: [2], guard: true } } };
  const low = { ...up, player: { ...up.player, progress: { ...up.player.progress, guard: undefined } } };
  let seed = 7;
  const dice: Env = { ...env, random: () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; } };
  const fight = (s0: GameState) => { let s = s0; let blocks = 0; let taken = 0; for (let now = 1000; now < 41000; now += 100) { const step = pulse({ ...s, monsters: s.monsters.map((m) => ({ ...m, hp: m.maxHp })), player: { ...s.player, hp: 9999 } }, now, dice); s = step.state; blocks += step.out.filter((e) => e.kind === "sound" && e.what === "block").length; taken += 9999 - s.player.hp; } const { level, tries } = s.player.skills.shielding; return { blocks, taken, learned: level * 1000 + tries, dealt: 0 }; };
  const [a, b] = [fight(up), fight(low)];
  check(Boolean(up.player.equipment.shield) && a.blocks > 0 && a.taken < b.taken && a.learned > b.learned, "on guard more is stopped, less is felt and the shield is learned faster", [a, b]);
  check(blockChance({ ...up.player, equipment: { ...up.player.equipment, shield: null } } as never, true) === 0 && blockChance({ ...up.player, level: 90, skills: { ...up.player.skills, shielding: { level: 90, tries: 0 } } }, true) === 0.55, "no shield stops nothing, and no shield stops everything");
  check(sanitizeProgress({ guard: true } as never).guard === true, "the guard is saved");
  for (const [branch, id, trail] of [["elemental", "elemental_31", 1], ["berserker", "berserker_42", 2], ["hunter", "hunter_52", 2]] as const) {
    const s0 = scene(branch, [["orc", 1, 0], ["orc", 6, 0]], 20);
    const on = { ...s0, player: rightHands({ ...s0.player, hp: 9999, maxHp: 9999, mana: 999, maxMana: 999, progress: { ...s0.player.progress, arts: [trail] } }) };
    const thrown = cast(on, id, 1000, env, { x: on.player.x - 3, y: on.player.y });
    const from = battleOf(thrown.state).zones[0]?.x;
    const later = run({ ...thrown.state, battle: { ...battleOf(thrown.state), foes: { f0: { mad: 90000, step: 90000, blow: 90000, trick: 90000 } } } }, 1000, 1500);
    check(thrown.ok && battleOf(later.s).zones[0]?.x > from + 1 && later.s.monsters.some((m) => m.uid === "f0" ? m.hp < m.maxHp : false) || !later.s.monsters.some((m) => m.uid === "f0"), `${ARTS[id].name} walks after the monster`, [from, battleOf(later.s).zones, later.s.monsters]);
  }
}
const poor = scene("elemental", [["orc", 2, 0]], 12, { mana: 0 });
check(!cast(poor, "elemental_00", 1000, env).ok && Boolean(cast(poor, "elemental_00", 1000, env).why) && !cast(poor, "curse_00", 1000, env).ok, "not without mana, and not the spell of another calling");
check(new Set(Object.keys(MONSTERS).map((id) => natureOf(id).temper)).size >= 6 && Object.keys(MONSTERS).every((id) => temperLine(id, "pt").length > 4) && lineOf("orc", 0, "pt") !== null, "monsters have tempers and something to say", [...new Set(Object.keys(MONSTERS).map((id) => natureOf(id).temper))]);

// Fair fights: one of the same level is won by any style; the weakest and the strongest are not worlds apart.
const LEVELS = [3, 9, 15, 22];
for (const branch of CLASSES) {
  const rates = [0, 1, 2].map((pick) => { let won = 0; let all = 0; for (const level of LEVELS) usual(level).slice(0, 3).forEach((id, i) => { all += 1; if (duel(branch, [pick], level, [id], 7 + i + level * 13).won) won += 1; }); return won / all; });
  // Without a potion, and monsters are meant to be hard.
  check(Math.min(...rates) >= 0.7, `${branch}: each style wins a fight of its own level`, rates);
}

// Spoils
{
  const p = { ...calm.player, inventory: [{ item: ITEMS.cheese, qty: 4 }, { item: ITEMS.torch, qty: 1 }] };
  const sold = applyJourneyAction(p, { type: "sell_spoils" }, "pt");
  check(sold.ok && spoilsOf(p).gold > 0 && goldFromStacks(sold.player.inventory) === spoilsOf(p).gold && sold.player.inventory.some(({ item }) => item.id === "torch") && !applyJourneyAction(sold.player, { type: "sell_spoils" }, "pt").ok, "spoils are sold in one go, and nothing else is", sold.message);
}
// Walking
check(stepOn("cobble", speedOf(1)) < stepOn("grass", speedOf(1)) && stepOn("grass", speedOf(1)) < stepOn("mud", speedOf(1)) && stepOn("grass", speedOf(30)) < stepOn("grass", speedOf(1)), "roads are quick, mud is slow, and levels make one faster");
check(speedOf(30) > speedOf(1) && stepOn("cobble", speedOf(30)) < stepOn("cobble", speedOf(1)) * 0.5 && Array.from({ length: 29 }, (_, i) => stepOn("grass", speedOf(i + 2)) < stepOn("grass", speedOf(i + 1))).every(Boolean), "every single level makes one faster, and the last walks at twice the pace of the first");
{
  const worn = { ...calm.player, hp: 1, mana: 0, maxHp: 200, maxMana: 100 };
  let [p, seconds] = [worn, 0];
  while (p.hp < p.maxHp && seconds < 999) { p = restPlayer(p); seconds += REST_EVERY / 1000; }
  check(seconds >= 500 && seconds <= 900 && REST_EVERY_TOWN * 3 < REST_EVERY && restPlayer(worn, true).hp > restPlayer(worn).hp, "health comes back by itself in some twelve minutes, and sooner in town", seconds);
  check(restPlayer({ ...worn, dead: true }).hp === 1, "and the dead do not rest");
}
{
  const s0 = scene("guardian", [["orc", 1, 0]], 12);
  const strong = { ...s0, player: { ...s0.player, hp: 9999, maxHp: 9999, progress: { ...s0.player.progress, arts: [2] } } };
  const blows: number[] = [];
  let s = aimAt(strong, "f0", 1000, env).state;
  for (let now = 1000; now < 13000; now += 100) { const step = pulse({ ...s, monsters: s.monsters.map((m) => ({ ...m, hp: m.maxHp })) }, now, env); s = step.state; if (step.out.some((e) => e.kind === "swing")) blows.push(now); }
  const pace = TURN * GRIPS.club.wait;
  check(blows.length >= 5 && blows.slice(1).every((at, i) => at - blows[i] >= pace && at - blows[i] < pace + 100), "one blow each turn, as long as a club takes", blows);
}
const walker = { ...calm.player, level: 10 };
check(stepMs({ player: walker, battle: { ...battleOf(calm), buffs: { haste: 9e15 } } }, 1) < stepMs({ player: walker }, 1) && stepMs({ player: walker, battle: { ...battleOf(calm), curses: { slow: 9e15 } } }, 1) > stepMs({ player: walker }, 1), "haste and slowness change the pace");
{
  let steps = 0;
  const legs = createHeldWalk(() => { steps += 1; return true; }, () => 80);
  for (let i = 0; i < 5; i += 1) { legs.press("north"); legs.release("north"); }
  await new Promise((done) => setTimeout(done, 300));
  legs.stop();
  check(steps === 2, "tapping fast is not faster than walking, and the last tap still counts", steps);
}

{
  // The stick of the phone: straight, askew, and let go.
  const walked: string[] = [];
  const thumb = createHeldWalk((dir) => { walked.push(dir); return true; }, () => 40);
  thumb.steer(["east"]);
  await new Promise((done) => setTimeout(done, 100));
  const straight = [...walked];
  thumb.steer(["east", "south"]);
  await new Promise((done) => setTimeout(done, 260));
  thumb.steer([]);
  const ended = walked.length;
  await new Promise((done) => setTimeout(done, 120));
  const askew = walked.slice(straight.length);
  check(straight.length >= 2 && straight.every((dir) => dir === "east"), "the stick walks where it points", straight);
  check(askew.length >= 4 && askew.every((dir, i) => i === 0 || dir !== askew[i - 1]), "held askew, the steps take turns", askew);
  check(walked.length === ended, "and it stops when the thumb lets go", walked.length - ended);
}

// Gathering
const tree = GATHER_NODES.find((node) => node.wild && node.trade === "woodcutting" && node.needs === 1)!;
const beside = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([i, j]) => ({ x: tree.x + i, y: tree.y + j })).find((spot) => isWalkable(TILE_GRID[spot.y][spot.x]))!;
const lumber: PlayerState = { ...createInitialState("knight", true, "pt", "guardian").player, ...beside };
let work = { player: startGathering(lumber, false, "pt", 0).player, got: 0 };
let marks = 0;
for (let i = 0, now = 0; i < 40 && work.player.dig; i += 1, now += 2600) { work = gatherOnce(work.player, false, "pt", () => 0.3, now); if (work.player.dig?.mark && work.player.dig.mark > now) { marks += 1; const blow = strikeWell(work.player, "pt", now + 200); check(blow.hit && blow.got === Math.min(1 + blow.combo, work.player.dig.left) , `blow ${marks} at the right moment gives ${blow.got}`); work = blow; if (marks > 2) break; } }
check(marks === 3 && (work.player.dig?.combo ?? 0) === 3, "the right moment comes again, and a run of them pays more", [marks, work.player.dig]);
check(!strikeWell({ ...work.player, dig: { ...work.player.dig!, mark: 100 } }, "pt", 100 + MARK_MS).hit, "too late is too late");
check(GATHER_NODES.filter((node) => node.wild).length >= 110 && TIER_NEEDS.slice(0, 5).every((needs) => GATHER_NODES.some((node) => node.wild && node.needs === needs)) && GATHER_NODES.some((node) => node.grade === 2), "the open land has trees, veins and plants of every step", GATHER_NODES.length);

// Alone
const home = { ...lumber, ...town };
check(!startToil(lumber, "wood", false, "pt", 0).ok && !startToil(home, "oak", true, "pt", 0).ok && canToil(home, "wood"), "it starts in a city, with a trade one knows");
const away = startToil(home, "wood", true, "pt", 1000).player;
const hour = toilUnits(away, 1000 + 3_600_000);
check(hour === toilRate(home, "wood") && toilUnits(away, 9e12) === Math.floor((TOIL_MAX_MS / 3_600_000) * hour) && hour * 5 < 3_600_000 / unitMs(home, tree), "alone it is much slower than by hand, and a night is the most", [hour, 3_600_000 / unitMs(home, tree)]);
const back = endToil(away, "pt", 1000 + 3_600_000 * 2);
check(back.ok && back.player.progress.stored.wood === hour * 2 && !back.player.progress.toil && sanitizeProgress(away.progress).toil?.material === "wood", "it all waits in the Depot, and the game may be closed meanwhile");

// Exploring
const first = lookAround(home, "pt")!.player;
check(isSeen(first, town.x, town.y) && !isSeen(first, 100, 90) && lookAround(first, "pt") === null, "the map opens where one stands and nowhere else");
check(sanitizeProgress(JSON.parse(JSON.stringify(first.progress))).charted === first.progress.charted, "what was seen is saved");
check(LOOKOUTS.length === 31 && LOST_PAGES.length === PAGES.length && BURIED.length >= 40 && [...LOOKOUTS, ...LOST_PAGES, ...BURIED].every((spot) => isWalkable(TILE_GRID[spot.y][spot.x]) && NPCS.every((npc) => npc.x !== spot.x || npc.y !== spot.y)), "lookouts, pages and chests lie where one can stand", [LOOKOUTS.length, LOST_PAGES.length, BURIED.length]);
const high = lookAround({ ...first, ...LOOKOUTS[0] }, "pt")!;
check(high.big && high.player.progress.found?.includes(LOOKOUTS[0].id) === true && lookAround(high.player, "pt") === null, "a lookout is climbed once", high.lines);
const lastPage = LOST_PAGES[LOST_PAGES.length - 1];
const reader = { ...first, ...lastPage, progress: { ...first.progress, found: LOST_PAGES.slice(0, -1).map((spot) => spot.id) } } as PlayerState;
const whole = lookAround(reader, "pt")!;
check(goldFromStacks(whole.player.inventory) > goldFromStacks(reader.inventory) + 2900 && riddleOf(whole.player) !== null, "the whole diary pays, and holds a map", whole.lines);
const vale = AREAS_OF_MAP[0];
const rich = addGoldValue(first, 5000) as PlayerState;
check(!buyMap(rich, "vale", false, "pt").ok && !buyMap(first, "vale", true, "pt").ok && !buyMap(rich, "glacier", true, "pt").ok, "maps cost gold, are sold in cities, and only of isles one has seen");
const bought = buyMap(rich, "vale", true, "pt");
check(bought.ok && shareSeen(bought.player, vale) === 1 && !isDrawn(bought.player, "vale") && goldFromStacks(bought.player.inventory) === goldFromStacks(rich.inventory) - mapPrice(vale) && riddleOf(bought.player) === null, "a bought map shows the land, and nothing that is hidden");
const inked: PlayerState = { ...bought.player, progress: { ...bought.player.progress, stored: { ...inkFor(vale) } } };
const drawn = drawMap(inked, "vale", "pt");
check(!drawMap(first, "vale", "pt").ok && drawn.ok && isDrawn(drawn.player, "vale") && (drawn.player.progress.chartXp ?? 0) > (inked.progress.chartXp ?? 0) && !drawMap(drawn.player, "vale", "pt").ok, "drawing takes having walked there, and ink", drawn.message);
check(chartSkill(drawn.player).level >= 1, "and teaches the Cartographer");
let hunter = first;
for (let i = 0; i < PIECES; i += 1) hunter = addPiece(hunter, () => 0.4, "pt").player;
const chest = riddleOf(hunter)!;
check(Boolean(chest) && /\d/.test(riddleText(chest, "pt")) && !digUp(hunter, () => 0.5, "pt").ok && chestNear({ ...hunter, x: chest.x, y: chest.y }) !== null, "three pieces make a riddle", chest && riddleText(chest, "pt"));
const dug = digUp({ ...hunter, x: chest.x, y: chest.y }, () => 0.5, "pt");
check(dug.ok && goldFromStacks(dug.player.inventory) > goldFromStacks(hunter.inventory) && riddleOf(dug.player) === null && dug.player.progress.chests === 1, "and the riddle a chest", dug.message);
if (failed) { console.error(`\n${failed} battle test(s) failed`); process.exit(1); }
