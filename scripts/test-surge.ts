import { hero } from "./balance-sim.ts";
import { FIELD, dressedFor } from "./battle-sim.ts";
import { aimAt, cast, pulse, raiseVeil, unleash, keepOf, FORM_KEEP, veilHits, type Env, type Happening } from "../src/game/battle/engine.ts";
import { battleOf, blessingsOf, fresh } from "../src/game/battle/state.ts";
import { armOf, unitOf } from "../src/game/battle/might.ts";
import { SURGES, SURGE_FORCE, SURGE_QUESTS, SURGE_SECONDS, echoFor, surgeDegree, surgeQuestId } from "../src/game/content/surges.ts";
import { BRANCHES, ITEMS, MONSTERS } from "../src/game/content/data.ts";
import { followed, wayToQuest } from "../src/game/adventure/guide.ts";
import { QUESTS, applyQuestAction, isFor, npcMark, questStatus, storyGoals } from "../src/game/adventure/story.ts";
import { NPCS } from "../src/game/content/data.ts";
import { sanitizeProgress } from "../src/game/player/progress.ts";
import { barEntries, barOf } from "../src/game/player/hotbar.ts";
import { equipBlock, ensureGuardianClub, fitHands } from "../src/game/combat/weapons.ts";
import { createInitialState as born, inventoryQty } from "../src/game/helpers.ts";
import { meleeSkillBonus, trainWeaponSkill } from "../src/game/player/skills.ts";
import type { BranchId, GameState, PlayerState } from "../src/game/types.ts";

/** The great state of each calling, the Mana Shield, what the forms and the beasts drink, and the shield as a weapon. */
let failed = 0;
const check = (ok: boolean, name: string, got?: unknown) => { if (!ok) failed += 1; console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : ` (${JSON.stringify(got)?.slice(0, 500)})`}`); };
let seed = 7;
const env: Env = { lang: "pt", random: () => (seed = (seed * 16807) % 2147483647) / 2147483647, fell: (s, m) => ({ ...s, monsters: s.monsters.filter((o) => o.uid !== m.uid) }) };
const ALL = Object.keys(BRANCHES) as BranchId[];
const story = (branch: BranchId, degree: number) => Object.fromEntries([1, 2, 3].slice(0, degree).map((step) => [surgeQuestId(branch, step), "done" as const]));
const scene = (branch: BranchId, trail: number, level: number, foes: [string, number, number][], degree = 0, more: Partial<PlayerState> = {}): GameState => {
  const p = hero(branch, level, ...dressedFor(branch, level));
  return { started: true, player: { ...p, ...FIELD, ...more, progress: { ...p.progress, arts: [trail], story: { ...p.progress.story, ...story(branch, degree) } } }, monsters: foes.map(([templateId, dx, dy], i) => ({ uid: `f${i}`, templateId, x: FIELD.x + dx, y: FIELD.y + dy, hp: 9e6, maxHp: 9e6 })), activeMonsterUid: "f0", quests: [], logs: [], nextLogId: 1, hunt: null } as unknown as GameState;
};
const run = (from: GameState, now: number, ms: number, each?: (s: GameState) => GameState) => { let s = from; const out: Happening[] = []; for (let t = now; t < now + ms; t += 100) { if (each) s = each(s); const r = pulse(s, t, env); s = r.state; out.push(...r.out); } return { s, out }; };
const awake = (s: GameState, now = 1000): GameState => { const b = battleOf(s); return { ...aimAt(s, "f0", now, env).state, battle: { ...b, chase: "f0", foes: Object.fromEntries(s.monsters.map((m) => [m.uid, fresh(now)])) } }; };
const ring: [string, number, number][] = [["orc", 1, 0], ["orc", 1, 1], ["orc", 0, 1], ["orc", -1, 0]];

// ---- the quests
check(SURGE_QUESTS.length === 24 && ALL.every((branch) => SURGE_QUESTS.filter((quest) => quest.branch === branch).length === 3), "three quests for each calling");
check(ALL.every((branch) => QUESTS.filter((quest) => quest.surge && isFor({ branch }, quest)).length === 3), "and nobody sees those of the others");
for (const branch of ALL) {
  let player = scene(branch, 0, 45, []).player;
  const seen: number[] = [];
  for (const quest of SURGE_QUESTS.filter((entry) => entry.branch === branch)) {
    const { x, y } = NPCS.find((npc) => npc.id === quest.giver)!;
    player = { ...player, x, y };
    player = applyQuestAction(player, { type: "quest_accept", questId: quest.id } as never, "pt").player;
    if (questStatus(player, quest) !== "active") check(false, `${quest.id} can be taken`, questStatus(player, quest));
    const echo = echoFor(branch, player.progress.story);
    if (Boolean(echo) !== quest.surge! > 1) check(false, `${quest.id}: victories in the great state count from the second on`, echo);
    player = { ...player, progress: { ...player.progress, questItems: { ...player.progress.questItems, ...quest.items } } };
    player = applyQuestAction(player, { type: "quest_turnin", questId: quest.id } as never, "pt").player;
    seen.push(surgeDegree(branch, player.progress.story));
  }
  check(seen.join() === "1,2,3", `${branch}: each quest is a degree`, seen);
}
check(Object.keys(sanitizeProgress({ ...scene("curse", 0, 30, [], 2).player.progress, autoMana: false }).story).length >= 2 && sanitizeProgress({ autoMana: false } as never).autoMana === false, "all of it is saved");

// ---- she is not to be missed
for (const branch of ALL) {
  const at10 = { ...scene(branch, 0, 10, []).player, ...(({ x, y }) => ({ x, y }))(born("knight", true, "pt", branch).player) };
  const busy = { ...at10, progress: { ...at10.progress, contract: { templateId: "wolf", required: 5, progress: 0 } } } as PlayerState;
  const ildra = NPCS.find((npc) => npc.id === "ildra")!;
  const way = wayToQuest(busy, []);
  check(npcMark(at10, "ildra") === "!" && npcMark({ ...at10, level: 9 }, "ildra") === null && storyGoals(at10, "pt")[0].quest === surgeQuestId(branch, 1) && followed(busy) === surgeQuestId(branch, 1) && way?.target.x === ildra.x && way.steps <= 6, `${branch}: at level 10 the first goal and the arrow lead to Ildra, a few steps from the start`, [followed(busy), way?.steps, storyGoals(at10, "pt")[0]]);
}

// ---- the great state
for (const branch of ALL) {
  const none = unleash(scene(branch, 0, 30, ring), 1000, env);
  const early = unleash(scene(branch, 0, 30, ring, 1), 1000, env);
  const full = { ...scene(branch, 0, 30, ring, 1), battle: { ...battleOf(scene(branch, 0, 30, ring)), sp: 100 } };
  const on = unleash(full, 1000, env);
  const b = battleOf(on.state);
  check(!none.ok && !early.ok && on.ok && b.sp === 0 && b.buffs.surge === 1000 + SURGE_SECONDS[1] * 1000 && blessingsOf(b, 1100).includes("surge") && !unleash(on.state, 1200, env).ok, `${SURGES[branch].name.pt}: only with the quest and a full gauge`, [none.ok, early.ok, on.ok, b.sp]);
}
{
  const hurt = (degree: number) => { seed = 7; let s = scene("berserker", 1, 45, ring, Math.max(1, degree), { hp: 99999, maxHp: 99999 }); if (degree) s = unleash({ ...s, battle: { ...battleOf(s), sp: 100 } }, 1000, env).state; const { s: after } = run(aimAt(s, "f0", 1000, env).state, 1100, 12_000); return 9e6 - after.monsters[0].hp; };
  const [off, one, three] = [hurt(0), hurt(1), hurt(3)];
  check(one > off * (1 + SURGE_FORCE[1]) * 0.95 && three > one * 1.05, "it hits harder, and harder still at the third degree", [off, one, three]);
  const fought = run(aimAt(scene("hunter", 0, 30, [["orc", 3, 0]], 1, { hp: 99999, maxHp: 99999 }), "f0", 1000, env).state, 1000, 60_000).s;
  check((battleOf(fought).sp ?? 0) > 20 && (battleOf(run(aimAt(scene("hunter", 0, 30, [["orc", 3, 0]], 0, { hp: 99999, maxHp: 99999 }), "f0", 1000, env).state, 1000, 20_000).s).sp ?? 0) === 0, "fighting fills the gauge, once the quest is done", battleOf(fought).sp);
  const quest = SURGE_QUESTS.find((entry) => entry.branch === "hunter" && entry.surge === 2)!;
  const base = scene("hunter", 0, 25, [["storm_ram", 3, 0]], 1, { hp: 99999, maxHp: 99999 });
  const asked = { ...base, player: { ...base.player, progress: { ...base.player.progress, story: { ...base.player.progress.story, [quest.id]: "active" as const } } }, monsters: base.monsters.map((m) => ({ ...m, hp: 1 })) };
  const echo = echoFor("hunter", asked.player.progress.story)!;
  const calm = run(aimAt(asked, "f0", 1000, env).state, 1000, 6000).s, wild = run(aimAt(unleash({ ...asked, battle: { ...battleOf(asked), sp: 100 } }, 1000, env).state, "f0", 1000, env).state, 1000, 6000).s;
  check(calm.monsters.length === 0 && !calm.player.progress.questItems[echo] && wild.player.progress.questItems[echo] === 1, "only victories in the great state count for the next quest", [calm.player.progress.questItems, wild.player.progress.questItems]);
}
check(barEntries(scene("curse", 0, 12, []).player).includes("tool:surge") && !barEntries(scene("curse", 0, 5, []).player).includes("tool:surge") && barOf(scene("curse", 0, 12, []).player).slots.includes("tool:veil") && !barEntries(scene("elemental", 0, 12, []).player).includes("tool:veil"), "the keys are on the bar of those who have them");

// ---- the Mana Shield
{
  const calm = awake(scene("curse", 0, 30, ring));
  const hardy = { ...calm, player: { ...calm.player, hp: 9e5, maxHp: 9e5, progress: { ...calm.player.progress, autoMana: false } } } as GameState;
  const up = raiseVeil(hardy, 1000, env);
  check(up.ok && battleOf(up.state).veil === veilHits(30) && !battleOf(run(hardy, 1000, 1200).s).veil && !raiseVeil(scene("elemental", 0, 30, []), 1000, env).ok, "the Curse mage alone has the shield, and raises it by hand");
  check(up.state.player.mana === hardy.player.mana, "it asks for no mana");
  let s = up.state, kept = true, spent = 0;
  for (let t = 1000; t < 19_000 && !spent; t += 100) { s = pulse(s, t, env).state; if (battleOf(s).veil) kept &&= s.player.hp === 9e5; else spent = t; }
  check([1, 32, 33, 66, 98, 99, 100].map(veilHits).join() === "5,5,6,7,7,8,8", "from five blows to eight at the last levels");
  check(kept && spent > 0, "what it holds does nothing", [spent, s.player.hp]);
  const later = run(s, spent + 100, 6000).s;
  check(later.player.hp < 9e5, "and the next ones hurt");
  check(!raiseVeil(later, 20_900, env).ok && battleOf(raiseVeil(later, 21_000, env).state).veil === veilHits(30), "it is ready 20 seconds after it was cast");
  const sick = { ...up.state, monsters: [], battle: { ...battleOf(up.state), foes: {}, dot: { until: 5000, next: 1500, each: 50, color: "#a8e05a" } } } as GameState;
  const after = pulse(sick, 1600, env).state;
  check(after.player.hp < 9e5 && battleOf(after).veil === veilHits(30), "poison goes through it, and takes no charge", [after.player.hp, battleOf(after).veil]);
}

// ---- what the errand of level 25 counts, and what it does not
{
  const quest = SURGE_QUESTS.find((entry) => entry.branch === "curse" && entry.surge === 2)!;
  const base = scene("curse", 0, 31, [["orc", 3, 0], ["orc", 3, 1]], 1, { hp: 99999, maxHp: 99999, mana: 9999, maxMana: 9999 });
  const asked = { ...base, monsters: base.monsters.map((m) => ({ ...m, hp: 90, maxHp: 90 })), player: { ...base.player, progress: { ...base.player.progress, story: { ...base.player.progress.story, [quest.id]: "active" as const } } } } as GameState;
  const echo = echoFor("curse", asked.player.progress.story)!;
  const keen = awake(asked);
  const wild = run(unleash({ ...keen, battle: { ...battleOf(keen), sp: 100 } }, 1000, env).state, 1000, 14_000).s;
  check(wild.monsters.length === 0 && wild.player.progress.questItems[echo] === 2, "any monster counts, however weak", wild.player.progress.questItems);
  const spell = run(cast(aimAt(asked, "f0", 1000, env).state, "curse_20", 1000, env).state, 1100, 9000);
  check(!spell.s.player.progress.questItems[echo] && spell.out.some((e) => e.kind === "log" && (e as { text: string }).text.includes("não contou")), "the spell Eclipse is not the super mode, and the game says so");
  const low = awake(scene("curse", 0, 31, ring));
  const drunk = run({ ...low, player: { ...low.player, maxHp: 9000, hp: 9000, maxMana: 186, mana: 74, inventory: [{ item: ITEMS.mana_potion, qty: 3 }] } }, 1000, 1500).s;
  check(inventoryQty(drunk.player.inventory, "mana_potion") === 2, "below half of the mana a bottle opens by itself", drunk.player.mana);
}

// ---- unseen
{
  const calm = awake(scene("curse", 0, 30, ring));
  const hardy = { ...calm, monsters: calm.monsters.map((m) => ({ ...m, hp: 9e6, maxHp: 9e6 })), player: { ...calm.player, hp: 9e5, maxHp: 9e5, mana: 9e5, maxMana: 9e5 } } as GameState;
  const gone = cast(aimAt(hardy, hardy.monsters[0].uid, 1000, env).state, "curse_20", 1000, env);
  const full = run(gone.state, 1100, 9500);
  const strikes = full.out.filter((e) => e.kind === "swing").length;
  check(gone.ok && full.s.player.hp === 9e5 && strikes >= 3, "unseen for ten seconds, and still striking", [full.s.player.hp, strikes, battleOf(full.s).buffs.unseen]);
  check(run(full.s, 10_600, 9000).s.player.hp < 9e5, "then they find the character again");
}

// ---- the plague
{
  const field = awake(scene("curse", 0, 30, [["orc", 3, 0], ["orc", 4, 0], ["orc", 4, 1], ["orc", 3, 1]], 0, { hp: 9e5, maxHp: 9e5, mana: 9e5, maxMana: 9e5 }));
  const laid = run(cast(aimAt(field, "f0", 1000, env).state, "curse_40", 1000, env).state, 1100, 900).s;
  check(battleOf(laid).foes.f0?.doses === 4 && ["f1", "f2", "f3"].filter((uid) => (battleOf(laid).foes[uid]?.doses ?? 0) > 0).length >= 2, "a full charge spills over to those beside it", Object.fromEntries(Object.entries(battleOf(laid).foes).map(([uid, mind]) => [uid, mind.doses])));
  const dying = { ...laid, monsters: laid.monsters.map((m) => (m.uid === "f0" ? { ...m, hp: 1 } : m)) };
  const passed = run(dying, 2000, 1500).s;
  check(!passed.monsters.some((m) => m.uid === "f0") && Object.values(battleOf(passed).foes).filter((mind) => mind.doses === 4).length >= 3, "and whoever dies passes it on", Object.values(battleOf(passed).foes).map((mind) => mind.doses));
  const thirsty = { ...laid, player: { ...laid.player, hp: 1000, maxHp: 10_000, mana: 1000, maxMana: 10_000 } };
  const drunk = cast(thirsty, "curse_60", 5000, env).state.player;
  check(drunk.hp > 1500 && drunk.mana > 1000, "Simbiose drinks health and mana from it", [drunk.hp, drunk.mana]);
}

// ---- forms and beasts drink mana, and the bottles open by themselves
{
  const s = scene("naturalist", 1, 30, [["orc", 1, 0]], 0, { hp: 9e5, maxHp: 9e5 });
  const staff = ITEMS.ancient_werewolf_staff;
  const wild = { ...s, player: { ...s.player, equippedWeapon: staff, equipment: { ...s.player.equipment, weapon: staff }, progress: { ...s.player.progress, autoMana: false } } };
  const beast = cast(wild, "naturalist_41", 1000, env).state;
  const later = run(aimAt(beast, "f0", 1000, env).state, 1100, 10_000).s;
  check(battleOf(later).form?.id === "werewolf" && later.player.mana < beast.player.mana * 0.85, "the form takes mana every second", [beast.player.mana, later.player.mana]);
  const spent = run(aimAt(beast, "f0", 1000, env).state, 1100, 90_000).s;
  check(battleOf(spent).form === undefined && spent.player.shape === undefined && (battleOf(spent).ready.naturalist_41 ?? 0) > 1000, "and ends with it", battleOf(spent).form);
  const old = { ...beast.player, level: 90 }, young = { ...beast.player, level: 10 };
  check(keepOf(old, FORM_KEEP.werewolf) > keepOf(young, FORM_KEEP.werewolf) * 1.7, "the stronger the character, the more it asks for");
  const pack = (mana: number) => { seed = 7; const a = scene("naturalist", 2, 30, [["orc", 2, 0]], 0, { hp: 9e5, maxHp: 9e5 }); const c = cast(aimAt(a, "f0", 1000, env).state, "naturalist_32", 1000, env).state; return run({ ...c, player: { ...c.player, mana, progress: { ...c.player.progress, autoMana: false } } }, 1100, 8000, mana === 0 ? (x) => ({ ...x, player: { ...x.player, mana: 0 } }) : undefined).s; };
  const [fed, dry] = [pack(400), pack(0)];
  check(9e6 - dry.monsters[0].hp < (9e6 - fed.monsters[0].hp) * 0.75, "beasts without mana bite softer", [9e6 - fed.monsters[0].hp, 9e6 - dry.monsters[0].hp]);
  const bag = (auto: boolean, hp = 1) => { const a = awake(scene("naturalist", 0, 10, ring)); const p = { ...a.player, maxHp: 9000, hp: 9000 * hp, mana: 5, inventory: [{ item: ITEMS.mana_potion, qty: 3 }], progress: { ...a.player.progress, ...(auto ? {} : { autoMana: false }) } }; return run({ ...a, player: p }, 1000, 3000).s; };
  check(inventoryQty(bag(true).player.inventory, "mana_potion") === 2 && inventoryQty(bag(false).player.inventory, "mana_potion") === 3 && inventoryQty(bag(true, 0.3).player.inventory, "mana_potion") === 3, "a bottle of mana opens by itself in a fight, unless one is badly hurt or does not want it", inventoryQty(bag(true).player.inventory, "mana_potion"));
  check(battleOf(bag(true)).sip === 0, "and it never keeps one from drinking for one's life");
}

// ---- the shield in both hands
{
  const fresh = born("knight", true, "pt", "guardian").player;
  check(fresh.equipment.weapon === null && fresh.equipment.shield?.id === "wooden_shield" && armOf(fresh)?.weaponFamily === "club", "a Guardian is born with a shield and nothing else");
  const p = scene("guardian", 0, 30, []).player;
  check(equipBlock(p, ITEMS.dawn_mace, "pt")!.includes("duas mãos") && equipBlock(p, ITEMS.dawn_sword, "pt") !== null, "on that trail no weapon can be held");
  const old = ensureGuardianClub({ ...p, equipment: { ...p.equipment, weapon: ITEMS.dawn_mace, shield: null }, equippedWeapon: ITEMS.dawn_mace, inventory: [] });
  check(old.equipment.weapon === null && old.equipment.shield !== null && inventoryQty(old.inventory, "dawn_mace") === 1, "an older character keeps the weapon in the bag", old.equipment.shield?.id);
  check(meleeSkillBonus({ ...p, skills: { ...p.skills, shielding: { level: 30, tries: 0 }, club: { level: 10, tries: 0 } } }) === 20 && trainWeaponSkill(p, "pt").player.skills.shielding.tries !== p.skills.shielding.tries, "and strikes with the skill of the shield");
  const bare = { ...p, equipment: { ...p.equipment, weapon: null }, equippedWeapon: null };
  const club = { ...bare, equippedWeapon: ITEMS.dawn_mace, equipment: { ...p.equipment, weapon: ITEMS.dawn_mace }, progress: { ...p.progress, arts: [2] } };
  check(unitOf(bare) > unitOf(club) * 0.95, "as heavy as a club of its level", [unitOf(bare), unitOf(club)]);
  const turned = fitHands({ ...bare, inventory: [{ item: ITEMS.dawn_mace, qty: 1 }], progress: { ...p.progress, arts: [2] } });
  check(turned.player.equipment.weapon?.id === "dawn_mace" && turned.missing === null, "another trail takes the club back up");
}

// ---- the arcane sword and the duelist
{
  const sword = scene("guardian", 1, 30, [["orc", 1, 0], ["orc", 1, 1]], 0, { hp: 9e5, maxHp: 9e5, mana: 9e5, maxMana: 9e5 });
  const armed = { ...sword, player: { ...sword.player, equippedWeapon: ITEMS.dawn_sword, equipment: { ...sword.player.equipment, weapon: ITEMS.dawn_sword } } };
  const lit = cast(aimAt(armed, "f0", 1000, env).state, "guardian_41", 1000, env).state;
  check(battleOf(lit).blade?.element === "ice" && battleOf(lit).blade?.n === 3, "a spell leaves its element on the blade", battleOf(lit).blade);
  const cut = run(lit, 1100, 8000).s;
  check(battleOf(cut).blade?.n === 0 && (battleOf(cut).foes.f0?.weak ?? 0) > 1000, "three blows spend it", battleOf(cut).blade);
  const duel = scene("assassin", 2, 30, ring, 0, { hp: 9e5, maxHp: 9e5, mana: 9e5, maxMana: 9e5 });
  const dance = run(cast(awake(duel), "assassin_22", 1000, env).state, 1100, 4000);
  const slips = dance.out.filter((e) => e.kind === "number" && e.text === "esquiva").length;
  check(slips >= 1, "the duelist is not there when the steel arrives", slips);
}
check(Object.values(MONSTERS).length > 0 && failed === 0, "all of it holds");
if (failed > 0) { console.error(`\n${failed} surge test(s) failed`); process.exit(1); }
