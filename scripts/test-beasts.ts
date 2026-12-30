import { createContext } from "../src/app/actions/context.ts";
import { castArt } from "../src/app/actions/battle.ts";
import { ARTS, FORMS } from "../src/game/battle/arts.ts";
import { aimAt, cast, pulse, reachOfWeapon, type Env, type Happening } from "../src/game/battle/engine.ts";
import { battleOf, wayMarks } from "../src/game/battle/state.ts";
import { gripOf, wayOf } from "../src/game/battle/ways.ts";
import { equipBlock, fitHands, lendArm, weaponAllowedFor } from "../src/game/combat/weapons.ts";
import { DROPS } from "../src/game/content/drops.ts";
import { ITEMS, MONSTERS } from "../src/game/content/data.ts";
import { BEAST_IDS } from "../src/game/content/twins.ts";
import { RECIPES } from "../src/game/player/crafting.ts";
import type { BranchId, GameState, PlayerState } from "../src/game/types.ts";
import { missingArm } from "../src/game/battle/ways.ts";
import { rearmed, shielded, twinned } from "../src/game/player/retailor.ts";
import { BEAST_ARTS, BEAST_ICONS, HUMAN } from "../src/game/battle/beastArts.ts";
import { BREEDS } from "../src/game/battle/breeds.ts";
import { evolve } from "../src/game/player/evolve.ts";
import { addGoldValue } from "../src/game/player/coins.ts";
import { sanitizeProgress } from "../src/game/player/progress.ts";
import { monsterPlan } from "../src/game/art3d/plans.ts";
import { canCast, fresh, kit } from "../src/game/battle/state.ts";
import { barOf, stavesAtHand } from "../src/game/player/hotbar.ts";
import { PAINTED } from "../src/game/art/artIcons.ts";
import { hearArt } from "../src/game/voice/hearArt.ts";
import { soundKey } from "../src/game/voice/powerWords.ts";
import { hero } from "./balance-sim.ts";
import { FIELD } from "./battle-sim.ts";

/** Beast staves, long and short bows, and the ways of the last three callings. */
let failed = 0;
const check = (ok: boolean, text: string, seen?: unknown) => { console.log(`${ok ? "PASS" : "FAIL"}  ${text}${ok ? "" : ` (${JSON.stringify(seen)})`}`); if (!ok) failed += 1; };
const env: Env = { lang: "pt", random: () => 0.5, fell: (s, m) => ({ ...s, monsters: s.monsters.filter((o) => o.uid !== m.uid) }) };
const scene = (branch: BranchId, trail: number, weapon: string, hp = 9e6): GameState => {
  const p = hero(branch, 30, 0, true);
  const item = ITEMS[weapon];
  const player = { ...p, ...{ x: FIELD.x, y: FIELD.y }, hp: 99999, maxHp: 99999, mana: 9999, maxMana: 9999, equippedWeapon: item, equipment: { ...p.equipment, weapon: item }, progress: { ...p.progress, arts: [trail] } };
  return { player, monsters: [[1, 0], [1, 1]].map(([dx, dy], i) => ({ uid: `f${i}`, templateId: "orc", x: FIELD.x + dx, y: FIELD.y + dy, hp, maxHp: 9e6 })), activeMonsterUid: "f0", quests: [], logs: [], nextLogId: 1, hunt: null } as unknown as GameState;
};
const run = (state: GameState, ms: number, from = 1000) => { let s = aimAt(state, "f0", from, env).state; const out: Happening[] = []; for (let now = from; now < from + ms; now += 100) { const step = pulse(s, now, env); s = step.state; out.push(...step.out); } return { s, out }; };

// The staves
const staves = Object.values(ITEMS).filter((item) => item.beast), bows = Object.values(ITEMS).filter((item) => item.short);
check(staves.length > 60 && bows.length > 15, "there are staves and short bows for the whole road", [staves.length, bows.length]);
check([...staves, ...bows].every((item) => ["short_bow", "wild_staff"].includes(item.id) || RECIPES.some((r) => r.itemId === item.id) || Object.values(DROPS).some((rows) => rows.some((row) => row.itemId === item.id))), "each one is made or falls somewhere", [...staves, ...bows].filter((item) => !["short_bow", "wild_staff"].includes(item.id) && !RECIPES.some((r) => r.itemId === item.id) && !Object.values(DROPS).some((rows) => rows.some((row) => row.itemId === item.id))).map((item) => item.id));
check(staves.every((item) => weaponAllowedFor(hero("naturalist", 1, 0, true), item) && !weaponAllowedFor(hero("classic", 1, 0, true), item)), "only a Naturalist holds them");
for (const beast of BEAST_IDS) {
  const id = `ancient_${beast}_staff`;
  const { s } = run(scene("naturalist", 1, id), 9000);
  const marks = wayMarks(s, 10_000)?.n ?? 0;
  const turned = cast(s, "naturalist_41", 10_000, env);
  const form = battleOf(turned.state).form;
  check(marks >= 3 && form?.id === beast && (form.keep ?? 0) > 0 && form.keep! < 0.036 && (form.more ?? 0) >= 0.15 && wayMarks(turned.state, 10_050)?.n === 0, `${beast}: the marks are spent on its body`, [marks, form]);
  const bit = run(turned.state, 8000, 10_050);
  const mind = battleOf(bit.s).foes.f0;
  if (FORMS[beast].third === "maul") check((mind?.stun ?? 0) > 10_050, "the bear stuns");
  if (FORMS[beast].third === "bind") check((mind?.root ?? 0) > 10_050, "the ent holds");
  if (FORMS[beast].third === "rend") check([2000, 3000, 4000, 5000, 6000].some((ms) => Boolean(battleOf(run(turned.state, ms, 10_050).s).foes.f0?.dot)), "the werewolf draws blood");
}
check(!cast(scene("naturalist", 1, "ancient_rod"), "naturalist_41", 4100, env).ok && cast(scene("naturalist", 1, "ancient_rod"), "vita", 4100, env).ok, "without the staff there is no spell of the trail, and Vita asks for nothing");
const pack = cast(aimAt(scene("naturalist", 2, "ancient_rod"), "f0", 1000, env).state, "naturalist_32", 1000, env).state;
check(battleOf(pack).pets.length === 3 && wayMarks(pack, 1100)?.way.id === "pack", "a pack is counted as marks", battleOf(pack).pets.length);
const woken = aimAt(scene("naturalist", 0, "ancient_rod"), "f1", 1000, env).state;
const seeds = run(run(woken, 2500).s.monsters.length ? aimAt((() => { let s = woken; for (let now = 1000; now < 3000; now += 100) s = pulse(s, now, env).state; return s; })(), "f0", 3000, env).state : woken, 9000, 3000);
const before = 8_999_990;
check((battleOf(seeds.s).foes.f0?.root ?? 0) > 1000 && seeds.s.monsters[1].hp < before - 60, "three seeds bloom, and hurt whoever stands near");

// Another body, another bar
for (const [form, spell] of [["werewolf", "naturalist_41"], ["bear", "naturalist_41"], ["panther", "naturalist_41"], ["ent", "naturalist_41"], ["stag", "naturalist_61"], ["chimera", "naturalist_71"]] as const) {
  const base = scene("naturalist", 1, `ancient_${form === "stag" || form === "chimera" ? "bear" : form}_staff`);
  const human = kit(base.player).map((art) => art?.id ?? "").join();
  const turned = cast(aimAt(base, "f0", 1000, env).state, spell, 1000, env).state;
  const bar = kit(turned.player);
  const own = bar.filter((art) => art?.id.startsWith("beast_") && art.id !== HUMAN);
  check(own.length >= 3 && own.every((art) => art!.id.includes(form)) && bar[7]?.id === HUMAN && bar[8]?.id === "vita" && !canCast(turned.player, "naturalist_01"), `${form}: its spells take the bar`, bar.map((art) => art?.id));
  const idle = own.filter((art) => { const out = cast({ ...turned, battle: { ...battleOf(turned), breath: 0 } }, art!.id, 1500, env); return !out.ok; });
  check(idle.length === 0, `${form}: all of them open and ready`, idle.map((art) => art?.id));
  const back = cast(turned, HUMAN, 2000, env).state;
  check(!back.player.shape && kit(back.player).map((art) => art?.id ?? "").join() === human && battleOf(back).form === undefined, `${form}: and back by one's own will`);
  let over = { ...turned, player: { ...turned.player, mana: 9, progress: { ...turned.player.progress, autoMana: false } }, monsters: [] } as typeof turned; for (let now = 1100; now < 60_000; now += 100) over = pulse(over, now, env).state;
  check(!over.player.shape && kit(over.player).map((art) => art?.id ?? "").join() === human, `${form}: or when the mana is over`);
}
check(BEAST_ARTS.every((art) => PAINTED.includes(BEAST_ICONS[art.id])) && new Set(BEAST_ARTS.map(({ name }) => soundKey(name))).size === BEAST_ARTS.length && BEAST_ARTS.every((art) => hearArt(art.name, "naturalist")?.id === art.id), "each has a picture, and can be said", BEAST_ARTS.filter((art) => !PAINTED.includes(BEAST_ICONS[art.id]) || hearArt(art.name, "naturalist")?.id !== art.id).map((art) => art.name));
{
  const p = scene("naturalist", 1, "ancient_bear_staff").player;
  const many = { ...p, inventory: ["ancient_ent_staff", "wolf_ent_staff", "ancient_panther_staff"].map((id) => ({ item: ITEMS[id], qty: 1 })) };
  check(stavesAtHand(many).map(({ id }) => id).join() === "ancient_ent_staff,ancient_panther_staff" && barOf(many).slots.includes("staff:ent") && barOf(p).slots.every((entry) => !entry?.startsWith("staff:")), "the other staves wait on the bar", barOf(many).slots);
}

// Beasts that evolve
{
  const at = (level: number, wolf: number, rank = 5): GameState => { const base = scene("naturalist", 2, "ancient_rod"); return { ...base, player: { ...base.player, level, progress: { ...base.player.progress, breeds: { wolf }, ranks: { naturalist_42: rank, naturalist_32: rank } } } }; };
  const fight = (state: GameState) => {
    let w = aimAt(state, "f1", 0, env).state;
    w = { ...w, battle: { ...battleOf(w), foes: { ...battleOf(w).foes, f1: battleOf(w).foes.f1 ?? fresh(900) } }, monsters: w.monsters.map((m) => ({ ...m, hp: 9e6 })) };
    let s = cast(aimAt(w, "f0", 900, env).state, "naturalist_32", 1000, env).state;
    const { maxHp } = battleOf(s).pets[0];
    s = { ...s, player: { ...s.player, progress: { ...s.player.progress, stand: true } } };
    const seen = { bleed: false, slow: false };
    for (let now = 1100; now < 9000; now += 100) { s = pulse(s, now, env).state; const mind = battleOf(s).foes.f0; seen.bleed ||= Boolean(mind?.dot); seen.slow ||= (mind?.slow ?? 0) > now; }
    return { maxHp, ...seen, given: 9e6 - s.monsters[0].hp, beside: 9e6 - s.monsters[1].hp };
  };
  const forms = BREEDS.wolf.map((_, i) => fight(at(80, i)));
  check(forms.every(({ maxHp, given }, i) => i === 0 || (maxHp > forms[i - 1].maxHp && given > forms[i - 1].given)), "each form has more health and bites harder than the last", forms);
  check(!forms[0].bleed && forms[1].bleed && !forms[1].slow && forms[2].slow && forms[4].beside > forms[3].beside, "and brings a habit of its own, keeping the others", forms);
  const [low, full] = [fight(at(20, 0, 1)), fight(at(20, 0, 5))];
  check(full.maxHp > low.maxHp * 1.35 && full.given > low.given * 1.4, "points in the spell are felt", [low, full]);
  const rich = (level: number, rank: number): PlayerState => { const p = at(level, 0, rank).player; return { ...p, inventory: addGoldValue(p, 9999).inventory, progress: { ...p.progress, materials: { hide: 40, claw: 40 } } }; };
  check(!evolve(rich(20, 1), "wolf", "pt").ok && !evolve(rich(7, 5), "wolf", "pt").ok && !evolve({ ...rich(20, 5), progress: { ...rich(20, 5).progress, materials: {} } }, "wolf", "pt").ok, "it asks for the rank, the level and the price");
  const done = evolve(rich(20, 5), "wolf", "pt");
  check(done.ok && done.player.progress.breeds?.wolf === 1 && done.player.progress.materials.hide === 30 && done.player.progress.ranks?.naturalist_42 === 5 && done.message.includes("Lobo Atroz") && sanitizeProgress(JSON.parse(JSON.stringify(done.player.progress))).breeds?.wolf === 1, "it is paid once, saved, and the points stay", done.message);
  check((["wolf", "bear"] as const).every((kind) => BREEDS[kind].every((_, i) => i === 0 || monsterPlan(`pet_${kind}_${i}`))) && new Set(BREEDS.wolf.map(({ color }) => color)).size === 7, "every form has a coat of its own");
}
// The case of a player: level seven, a poor rod, no armour, three wolves and a mushroom of level four
{
  const base = scene("naturalist", 2, "snakebite_rod");
  const plain = hero("naturalist", 7, 0, false);
  const player = { ...base.player, ...plain, x: FIELD.x, y: FIELD.y, equippedWeapon: ITEMS.snakebite_rod, equipment: { ...plain.equipment, head: null, armor: null, legs: null, boots: null, weapon: ITEMS.snakebite_rod }, progress: { ...plain.progress, arts: [2], known: [], stand: true } };
  const { maxHp } = MONSTERS.walking_cap;
  let s = { ...base, player, monsters: [{ uid: "f0", templateId: "walking_cap", x: FIELD.x + 3, y: FIELD.y, hp: maxHp, maxHp }] } as GameState;
  for (let i = 0; i < 2; i += 1) s = cast({ ...s, battle: { ...battleOf(s), ready: {}, breath: 0 } }, "naturalist_42", 1000 + i * 100, env).state;
  s = cast({ ...s, battle: { ...battleOf(s), ready: {}, breath: 0 } }, "naturalist_02", 1300, env).state;
  const allies = battleOf(s).pets.length;
  let now = 1400;
  for (; now < 60_000 && s.monsters.length > 0 && !s.player.dead; now += 100) s = pulse(s, now, env).state;
  check(allies >= 2 && s.monsters.length === 0 && now < 26_000 && battleOf(s).pets.length === allies, "the wolves alone bring it down, and all come back", [allies, now, s.monsters[0]?.hp, battleOf(s).pets.length]);
}

// The bows
const long = scene("hunter", 0, "ancient_bow").player, short = scene("hunter", 2, "ancient_shortbow").player;
check(wayOf(long)?.id === "focus" && wayOf(short)?.id === "wind" && wayOf(scene("hunter", 0, "ancient_shortbow").player) === null && wayOf(scene("hunter", 2, "ancient_bow").player) === null, "each bow has its trail");
check(reachOfWeapon(long) >= reachOfWeapon(short) + 2 && gripOf(short.equippedWeapon).wait < gripOf(long.equippedWeapon).wait, "one goes far, the other goes fast", [reachOfWeapon(long), reachOfWeapon(short)]);

// Whoever was already on these trails
const old = (branch: BranchId, trail: number, weapon: string) => { const p = scene(branch, trail, weapon).player; return twinned({ ...p, progress: { ...p.progress, forge: { [weapon]: 4 } } }); };
const archer = old("hunter", 2, "ancient_bow"), druid = old("naturalist", 1, "ancient_rod");
check(archer.equippedWeapon?.id === "ancient_shortbow" && archer.equipment.weapon?.id === "ancient_shortbow" && archer.progress.forge.ancient_shortbow === 4 && druid.equippedWeapon?.beast === "werewolf" && wayOf(druid)?.id === "beast", "older characters get the twin of what they held", [archer.equippedWeapon?.id, druid.equippedWeapon?.id]);
check(old("hunter", 0, "ancient_bow").equippedWeapon?.id === "ancient_bow" && twinned({ ...archer, equippedWeapon: ITEMS.ancient_bow, equipment: { ...archer.equipment, weapon: ITEMS.ancient_bow } }).equippedWeapon?.id === "ancient_bow", "only once, and nobody else");

// What the keys of the bar do, by the same door the hand uses: every spell of the body answers, whatever the level.
{
  const s0 = scene("naturalist", 1, "ancient_werewolf_staff");
  const low = { ...s0, player: { ...s0.player, level: 5, shape: "werewolf", progress: { ...s0.player.progress, known: [] } } } as GameState;
  const app = new Proxy({} as Record<string, unknown>, { get: (_all, key) => (key === "partyRef" ? { current: { memberIds: [] } } : key === "peersRef" ? { current: {} } : key === "playerIdRef" ? { current: "me" } : key === "battleEnv" ? () => env : key === "settleBattle" ? (state: GameState) => state : () => undefined) }) as never;
  const shut = kit(low.player).filter((art) => { if (!art || !art.id.startsWith("beast_")) return false; const ctx = createContext(app, low, "pt", () => undefined); castArt(ctx, art.id); return /abre no nível|ainda não tem/.test(ctx.spoken); }).map((art) => art!.name);
  check(kit(low.player).some((art) => art?.id.startsWith("beast_")) && shut.length === 0, "a beast of level five has all its spells", shut);
}

// Every trail and its weapon
{
  const with_ = (branch: BranchId, trail: number, weapon: string, shield?: string) => { const p = hero(branch, 30, 0, true); return { ...p, inventory: [], equippedWeapon: ITEMS[weapon], equipment: { ...p.equipment, weapon: ITEMS[weapon], shield: shield ? ITEMS[shield] : null }, progress: { ...p.progress, arts: [trail] } } as PlayerState; };
  const takes = (branch: BranchId, trail: number, id: string) => equipBlock(with_(branch, trail, id), ITEMS[id], "pt") === null;
  const table: [BranchId, number, string, string[]][] = [["guardian", 1, "dawn_sword", ["dawn_mace"]], ["guardian", 2, "dawn_mace", ["dawn_sword"]], ["berserker", 0, "dawn_axe", ["dawn_sword", "dawn_mace"]], ["berserker", 1, "dawn_sword", ["dawn_axe", "dawn_mace"]], ["berserker", 2, "dawn_axe", ["dawn_mace"]], ["hunter", 0, "dawn_bow", ["dawn_shortbow", "dawn_dagger"]], ["hunter", 2, "dawn_shortbow", ["dawn_bow"]], ["naturalist", 1, "dawn_bear_staff", ["dawn_rod"]], ["naturalist", 2, "dawn_rod", ["dawn_bear_staff"]], ["assassin", 0, "dawn_dagger", ["dawn_bow", "dawn_spear"]], ["curse", 0, "dawn_wand", ["dawn_rod"]], ["classic", 0, "dawn_rod", ["dawn_wand", "dawn_bear_staff"]]];
  const off = table.filter(([branch, trail, yes, no]) => !takes(branch, trail, yes) || no.some((id) => takes(branch, trail, id))).map(([branch, trail]) => `${branch}${trail}`);
  check(off.length === 0, "each trail takes its weapon and no other", off);
  const thorny = Object.values(ITEMS).find((item) => item.kind === "shield" && item.thorns && (item.minLevel ?? 1) <= 30)!;
  check(equipBlock(with_("guardian", 0, "dawn_mace"), thorny, "pt") === null && equipBlock(with_("guardian", 1, "dawn_sword"), thorny, "pt") !== null && equipBlock(with_("guardian", 1, "dawn_sword"), ITEMS.tower_shield, "pt") === null, "thorns are for the trail of the shield");
  const old = { ...with_("guardian", 1, "dawn_mace", thorny.id), inventory: [{ item: ITEMS.dawn_sword, qty: 1 }, { item: ITEMS.tower_shield, qty: 1 }] };
  const turned = fitHands(old);
  check(turned.player.equipment.weapon?.id === "dawn_sword" && turned.player.equipment.shield?.id === "tower_shield" && turned.player.inventory.some(({ item }) => item.id === "dawn_mace") && turned.player.inventory.some(({ item }) => item.id === thorny.id) && turned.missing === null, "changing trails changes hands, and nothing is lost", turned.player.inventory.map(({ item }) => item.id));
  const bare = fitHands(with_("berserker", 0, "dawn_sword"));
  check(bare.player.equipment.weapon === null && bare.missing !== null && !cast({ ...scene("berserker", 0, "dawn_axe"), player: { ...scene("berserker", 0, "dawn_axe").player, ...bare.player } }, "berserker_00", 1000, env).ok, "and without the right one the spells stay silent", bare.missing);
  const shield = with_("guardian", 0, "dawn_mace");
  check(shielded(shield).equipment.shield?.kind === "shield" && shielded(shielded(shield)) .equipment.shield?.kind === "shield" && missingArm(shield, ARTS.guardian_00) !== null && missingArm(shield, ARTS.vita) === null, "a Guardian of the shield without one finds one on");
  check(rearmed(with_("berserker", 0, "dawn_sword")).equipment.weapon?.weaponFamily === "axe" && rearmed(with_("guardian", 1, "dawn_mace")).equipment.weapon?.weaponFamily === "sword", "older characters get the weapon of their trail");
}

// The first weapon of a trail
{
  const bare = (branch: BranchId, trail: number) => { const p = hero(branch, 2, 0, true); return { ...p, inventory: [], equippedWeapon: null, equipment: { ...p.equipment, weapon: null }, progress: { ...p.progress, arts: [trail], lent: undefined } } as unknown as PlayerState; };
  const four: [BranchId, number][] = [["guardian", 1], ["berserker", 1], ["hunter", 2], ["naturalist", 1]];
  const off = four.filter(([branch, trail]) => fitHands(lendArm(bare(branch, trail))).missing !== null);
  check(off.length === 0, "a trail hands its first weapon to empty hands", off);
  const once = lendArm(bare("hunter", 2));
  check(once.inventory.length === 1 && lendArm({ ...once, inventory: [] }).inventory.length === 0, "and only once");
}

// The curse and the assassin
const souls = run({ ...scene("curse", 2, "ancient_wand"), monsters: scene("curse", 2, "ancient_wand").monsters.map((m) => ({ ...m, hp: 1 })) }, 6000);
check((wayMarks(souls.s, 7000)?.n ?? 0) >= 1, "a death leaves a soul");
const dosed = run(scene("assassin", 0, "ancient_dagger"), 12_000);
check((battleOf(dosed.s).foes.f0?.slow ?? 0) > 1000, "five doses leave it slow");
console.log(failed ? `\n${failed} failed` : "\nAll good");
if (failed) process.exit(1);
