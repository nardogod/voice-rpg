import { FORMS } from "../src/game/battle/arts.ts";
import { aimAt, cast, pulse, reachOfWeapon, type Env, type Happening } from "../src/game/battle/engine.ts";
import { battleOf, wayMarks } from "../src/game/battle/state.ts";
import { gripOf, wayOf } from "../src/game/battle/ways.ts";
import { weaponAllowedFor } from "../src/game/combat/weapons.ts";
import { DROPS } from "../src/game/content/drops.ts";
import { ITEMS } from "../src/game/content/data.ts";
import { BEAST_IDS } from "../src/game/content/twins.ts";
import { RECIPES } from "../src/game/player/crafting.ts";
import type { BranchId, GameState } from "../src/game/types.ts";
import { twinned } from "../src/game/player/retailor.ts";
import { BEAST_ARTS, BEAST_ICONS, HUMAN } from "../src/game/battle/beastArts.ts";
import { canCast, fresh, kit, petGrowth, petStage } from "../src/game/battle/state.ts";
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
  check(marks >= 3 && form?.id === beast && form.until - 10_000 >= 29_000 && (form.more ?? 0) >= 0.15 && wayMarks(turned.state, 10_050)?.n === 0, `${beast}: the marks are spent on its body`, [marks, form]);
  const bit = run(turned.state, 8000, 10_050);
  const mind = battleOf(bit.s).foes.f0;
  if (FORMS[beast].third === "maul") check((mind?.stun ?? 0) > 10_050, "the bear stuns");
  if (FORMS[beast].third === "bind") check((mind?.root ?? 0) > 10_050, "the ent holds");
  if (FORMS[beast].third === "rend") check([2000, 3000, 4000, 5000, 6000].some((ms) => Boolean(battleOf(run(turned.state, ms, 10_050).s).foes.f0?.dot)), "the werewolf draws blood");
}
check(battleOf(cast(run(scene("naturalist", 1, "ancient_rod"), 3000).s, "naturalist_41", 4100, env).state).form?.id === "wolf", "a common rod gives the old wolf");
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
  const over = pulse(turned, 1000 + 60_000, env).state;
  check(!over.player.shape && kit(over.player).map((art) => art?.id ?? "").join() === human, `${form}: or when the time is over`);
}
check(BEAST_ARTS.every((art) => PAINTED.includes(BEAST_ICONS[art.id])) && new Set(BEAST_ARTS.map(({ name }) => soundKey(name))).size === BEAST_ARTS.length && BEAST_ARTS.every((art) => hearArt(art.name, "naturalist")?.id === art.id), "each has a picture, and can be said", BEAST_ARTS.filter((art) => !PAINTED.includes(BEAST_ICONS[art.id]) || hearArt(art.name, "naturalist")?.id !== art.id).map((art) => art.name));
{
  const p = scene("naturalist", 1, "ancient_bear_staff").player;
  const many = { ...p, inventory: ["ancient_ent_staff", "wolf_ent_staff", "ancient_panther_staff"].map((id) => ({ item: ITEMS[id], qty: 1 })) };
  check(stavesAtHand(many).map(({ id }) => id).join() === "ancient_ent_staff,ancient_panther_staff" && barOf(many).slots.includes("staff:ent") && barOf(p).slots.every((entry) => !entry?.startsWith("staff:")), "the other staves wait on the bar", barOf(many).slots);
}

// Beasts that grow with their master
{
  const packAt = (level: number) => { const base = scene("naturalist", 2, "ancient_rod"); const player = { ...base.player, level }; let w = aimAt({ ...base, player }, "f1", 0, env).state; for (let now = 0; now < 900; now += 100) w = pulse(w, now, env).state; w = { ...w, battle: { ...battleOf(w), foes: { ...battleOf(w).foes, f1: battleOf(w).foes.f1 ?? fresh(900) } }, monsters: w.monsters.map((m) => ({ ...m, hp: 9e6 })) }; let s = cast(aimAt(w, "f0", 900, env).state, "naturalist_32", 1000, env).state; const { maxHp } = battleOf(s).pets[0]; for (let now = 1100; now < 6000; now += 100) s = pulse(s, now, env).state; return { maxHp, bled: Boolean(battleOf(s).foes.f0?.dot), beside: 9e6 - s.monsters[1].hp, stage: petStage(player) }; };
  const [young, grown, alpha, old] = [12, 20, 35, 60].map(packAt);
  check(young.maxHp < grown.maxHp && grown.maxHp < alpha.maxHp && alpha.maxHp < old.maxHp && [young, grown, alpha, old].map(({ stage }) => stage).join() === "0,1,2,3", "health and habits come with the levels", [young, grown, alpha, old]);
  check(!young.bled && grown.bled && alpha.beside > grown.beside, "at fifteen the bite bleeds, at thirty it catches those around", [young, grown, alpha]);
  check(petGrowth({ branch: "naturalist", level: 40 }).bite > 1.25 && petGrowth({ branch: "curse", level: 40 }).bite === 1, "only the Naturalist raises them");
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

// The curse and the assassin
const souls = run({ ...scene("curse", 2, "ancient_wand"), monsters: scene("curse", 2, "ancient_wand").monsters.map((m) => ({ ...m, hp: 1 })) }, 6000);
check((wayMarks(souls.s, 7000)?.n ?? 0) >= 1, "a death leaves a soul");
const dosed = run(scene("assassin", 0, "ancient_dagger"), 12_000);
check((battleOf(dosed.s).foes.f0?.slow ?? 0) > 1000, "five doses leave it slow");
console.log(failed ? `\n${failed} failed` : "\nAll good");
if (failed) process.exit(1);
