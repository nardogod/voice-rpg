import { rightHands } from "./right-hands.ts";
import { ARTS } from "../src/game/battle/arts.ts";
import { aimAt, cast, pulse, type Env, type Happening } from "../src/game/battle/engine.ts";
import { GIFTS_OF, GIFT_MS, dotsOf } from "../src/game/battle/gifts.ts";
import { battleOf, kit } from "../src/game/battle/state.ts";
import { armourOf, blowOn } from "../src/game/battle/might.ts";
import { BRANCHES, ITEMS, MONSTERS } from "../src/game/content/data.ts";
import { DROPS } from "../src/game/content/drops.ts";
import type { BranchId, GameState, PlayerState } from "../src/game/types.ts";
import { hero } from "./balance-sim.ts";
import { FIELD, dressedFor } from "./battle-sim.ts";

/** The dots, the gift of each calling, what armour is worth and how scarce good gear is. */
let failed = 0;
const check = (ok: boolean, text: string, seen?: unknown) => { console.log(`${ok ? "PASS" : "FAIL"}  ${text}${ok ? "" : ` (${JSON.stringify(seen)})`}`); if (!ok) failed += 1; };
const CLASSES = Object.keys(BRANCHES) as BranchId[];
const env: Env = { lang: "pt", random: () => 0.5, fell: (s, m) => ({ ...s, monsters: s.monsters.filter((o) => o.uid !== m.uid) }) };
const scene = (branch: BranchId): GameState => {
  const player = { ...rightHands(hero(branch, 24, ...dressedFor(branch, 24))), x: FIELD.x, y: FIELD.y, maxHp: 90_000, hp: 45_000, mana: 9e5, maxMana: 9e5 };
  return { player, monsters: [[1, 0], [1, 1]].map(([dx, dy], i) => ({ uid: `f${i}`, templateId: "orc", x: FIELD.x + dx, y: FIELD.y + dy, hp: 9e6, maxHp: 9e6 })), activeMonsterUid: "f0", quests: [], logs: [], nextLogId: 1, hunt: null } as unknown as GameState;
};
const names = new Set<string>();
for (const branch of CLASSES) {
  const { need, names: name } = GIFTS_OF[branch];
  names.add(name.pt);
  let s = aimAt(aimAt(scene(branch), "f1", 900, env).state, "f0", 900, env).state;
  const spells = kit(s.player).filter((art) => art && art.power > 0 && art.slot < 8);
  const vita = cast(s, "vita", 950, env).state;
  check(dotsOf(battleOf(vita).dots, 960) === 0, `${branch}: Vita lights nothing`);
  let now = 1000; const out: Happening[] = []; const seen: number[] = [];
  let before = s;
  for (let i = 0; i < need; i += 1) {
    before = s;
    const step = cast({ ...s, battle: { ...battleOf(s), ready: {}, breath: 0 } }, spells[0]!.id, now, env);
    s = step.state; out.push(...step.out); seen.push(dotsOf(battleOf(s).dots, now)); now += 100;
  }
  const said = (list: Happening[]) => list.some((e) => (e as { text?: unknown }).text === `${name.pt}!`);
  check(seen.slice(0, -1).every((n, i) => n === i + 1) && seen[need - 1] === 0 && said(out) && battleOf(s).dots?.at === now - 100, `${branch}: ${need} spells, and ${name.pt} goes off`, seen);
  const lost = before.monsters.reduce((sum, m) => sum + m.hp, 0) - s.monsters.reduce((sum, m) => sum + m.hp, 0);
  check((s.player.hp > before.player.hp || (s.player.overheal ?? 0) > 0 || (battleOf(s).buffs.regen ?? 0) > now || lost > 0) , `${branch}: it does something`, lost);
}
check(names.size === 8, "eight callings, eight gifts");
{
  const s = aimAt(scene("hunter"), "f0", 900, env).state;
  const id = kit(s.player)[0]!.id;
  const loud = cast(s, id, 1000, env, undefined, undefined, true).state;
  check(dotsOf(battleOf(loud).dots, 1100) === 2 && dotsOf(battleOf(loud).dots, 1000 + GIFT_MS + 1) === 0, "a spoken spell lights two, and they go out when left alone");
  let alone = { ...scene("elemental"), monsters: [], activeMonsterUid: null } as GameState;
  const shield = kit(alone.player).find((art) => art?.shape === "self");
  if (shield) { for (let i = 0; i < 8; i += 1) alone = cast({ ...alone, battle: { ...battleOf(alone), ready: {}, breath: 0 } }, shield.id, 1000 + i * 100, env).state; check(dotsOf(battleOf(alone).dots, 1800) === GIFTS_OF.elemental.need, "with nobody to receive it, it waits full"); }
  void pulse; void ARTS;
}
const naked = (p: PlayerState): PlayerState => ({ ...p, equipment: { ...p.equipment, head: null, armor: null, legs: null, boots: null, shield: null }, equippedRing: null });
for (const branch of CLASSES) for (const level of [8, 20, 30, 60]) {
  const p = hero(branch, level, ...dressedFor(branch, level));
  const [on, off] = [armourOf(p), armourOf(naked(p))];
  check(on < 1.25 && off / on > 1.35, `${branch} ${level}: clothes matter`, [on, off]);
}
const share = (branch: BranchId, level: number) => { const p = hero(branch, level, ...dressedFor(branch, level)); return blowOn(p, 60) / p.maxHp; };
check(CLASSES.filter((b) => b !== "guardian").every((b) => [12, 20, 30].every((level) => share(b, level) > share("guardian", level) * 0.95)) && [12, 20, 30].every((level) => CLASSES.reduce((sum, b) => sum + share(b, level), 0) / 8 > share("guardian", level) * 1.4), "nobody is harder to bring down than the Guardian, and most are far easier", CLASSES.map((b) => [b, share(b, 20)]));
check(["elemental", "curse", "classic"].every((b) => share(b as BranchId, 20) > share("berserker", 20)), "and cloth stops the least");
const GEAR = ["weapon", "helmet", "armor", "legs", "boots", "shield", "ring", "amulet"];
const often = Object.entries(DROPS).flatMap(([id, rows]) => rows.filter((row) => GEAR.includes(ITEMS[row.itemId].kind) && !MONSTERS[id]?.boss && row.chance > 0.051 && row.chance < 0.1).map((row) => `${id}:${row.itemId}`));
check(often.length === 0, "good gear is a find", often);
console.log(failed ? `\n${failed} failed` : "\nAll good");
if (failed) process.exit(1);
