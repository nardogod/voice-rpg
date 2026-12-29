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
  check(marks >= 3 && form?.id === beast && form.until - 10_000 > 11_000 && (form.more ?? 0) >= 0.15 && wayMarks(turned.state, 10_050)?.n === 0, `${beast}: the marks are spent on its body`, [marks, form]);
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
