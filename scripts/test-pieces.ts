import { ARTS } from "../src/game/battle/arts.ts";
import { ascends } from "../src/game/battle/ascend.ts";
import { aimAt, cast, pulse, type Env } from "../src/game/battle/engine.ts";
import { COMBOS, POWER_LEVELS, WEAR_ARTS, WEAR_ICONS, WEAR_SLOTS, comboOf, powerId, type WearMake } from "../src/game/battle/pieces.ts";
import { battleOf, canCast, wearArts } from "../src/game/battle/state.ts";
import { BRANCHES, ITEMS } from "../src/game/content/data.ts";
import { WEARS } from "../src/game/combat/weapons.ts";
import { perkSum } from "../src/game/player/mastery.ts";
import { chooseWear, giftsFor, makeOf, pieceOf, powerPick, trainPieces } from "../src/game/player/pieces.ts";
import { sanitizeProgress } from "../src/game/player/progress.ts";
import { hearArt } from "../src/game/voice/hearArt.ts";
import type { BranchId, GameState, MapMonster, PlayerState } from "../src/game/types.ts";
import { hero } from "./balance-sim.ts";
import { FIELD } from "./battle-sim.ts";
import { createInitialState } from "./kitted.ts";

/** Helmet, legs and boots: a power each, and a gift, that go with the calling, the trail and the make. */
let failed = 0;
const check = (ok: boolean, text: string, seen?: unknown) => { console.log(`${ok ? "PASS" : "FAIL"}  ${text}${ok ? "" : ` (${JSON.stringify(seen)})`}`); if (!ok) failed += 1; };
const CLASSES: BranchId[] = ["guardian", "berserker", "elemental", "curse", "classic", "naturalist", "hunter", "assassin"];
const xp = (n: number) => Object.fromEntries(WEAR_SLOTS.map((slot) => [slot, { xp: n }]));
const with_ = (p: PlayerState, progress: Partial<PlayerState["progress"]>): PlayerState => ({ ...p, progress: { ...p.progress, ...progress } });

check(WEAR_ARTS.length === 27 && new Set(WEAR_ARTS.map(({ id }) => id)).size === 27 && WEAR_ARTS.every(({ id }) => ARTS[WEAR_ICONS[id]] && !ascends(id)), "nine powers for each make, each with a picture");
const names = Object.values(ARTS).filter(({ id }) => !id.startsWith("wear_")).map(({ name }) => name);
check(WEAR_ARTS.every(({ name }) => !names.includes(name)) && new Set(WEAR_ARTS.map(({ name }) => name)).size === 27, "and a name of its own", WEAR_ARTS.filter(({ name }) => names.includes(name)).map(({ name }) => name));
const deaf = WEAR_ARTS.flatMap(({ id, name }) => CLASSES.filter((branch) => hearArt(name, branch)?.id !== id).map((branch) => `${branch} ${name}`));
check(deaf.length === 0, "the voice knows them all", deaf);

const env: Env = { lang: "pt", random: () => 0.5, fell: (state, monster) => ({ ...state, monsters: state.monsters.filter((other) => other.uid !== monster.uid) }) };
/** Two beasts that do not fall soon, close by. */
const arena = (player: PlayerState): GameState => aimAt({ ...createInitialState(BRANCHES[player.branch].vocation, true, "pt", player.branch), started: true, player: { ...player, ...FIELD }, activeMonsterUid: null, monsters: [[1, 0], [0, 1]].map(([dx, dy], i): MapMonster => ({ uid: `f${i}`, templateId: "bear", x: FIELD.x + dx, y: FIELD.y + dy, hp: 90_000, maxHp: 90_000 })) }, "f0", 1000, env).state;
const wrong: string[] = [];
for (const branch of CLASSES) for (const trail of [0, 1, 2]) for (const make of WEARS[branch] as WearMake[]) {
  const row = Object.values(ITEMS).filter((item) => item.make === make);
  const base = hero(branch, 20, trail, true);
  const wear = (kind: string) => row.find((item) => item.kind === kind)!;
  const dressed = with_({ ...base, equipment: { ...base.equipment, head: wear("helmet"), legs: wear("legs"), boots: wear("boots") } } as PlayerState, { wear: xp(9_000_000) });
  for (const slot of WEAR_SLOTS) for (const pick of [0, 1, 2]) {
    const chosen = chooseWear(dressed, slot, "power", pick, false, "pt");
    const id = powerId(make, slot, pick);
    if (!chosen.ok || !canCast(chosen.player, id) || wearArts(chosen.player).filter((art) => art?.id === id).length !== 1) { wrong.push(`${branch} ${trail} ${id} is not on its key`); continue; }
    const start = arena({ ...chosen.player, mana: Math.floor(chosen.player.maxMana / 2), hp: Math.floor(chosen.player.maxHp / 2) });
    const done = cast(start, id, 1000, env);
    if (!done.ok) { wrong.push(`${branch} ${trail} ${id}: ${done.why}`); continue; }
    if (cast(done.state, id, 1000 + 2000, env).ok) wrong.push(`${id} has no wait`);
    const other = make === "plate" ? "cloth" : "plate";
    if ((battleOf(done.state).ready[powerId(other, slot, 0)] ?? 0) <= 1000 + 2000) wrong.push(`${id}: another piece brings another power at once`);
    let state = done.state;
    for (let t = 100; t < 2500; t += 100) state = pulse(state, 1000 + t, env).state;
    const art = ARTS[id];
    if (art.power > 0 && !state.monsters.some((m, i) => m.hp < start.monsters[i].hp)) wrong.push(`${branch} ${trail} ${id} hurts nobody`);
    const combo = COMBOS[branch][trail][art.power > 0 ? "strike" : "own"];
    const mixed = comboOf(art, branch, trail);
    if (JSON.stringify(mixed.fx) === JSON.stringify(art.fx) || !mixed.text.pt.includes(COMBOS[branch][trail].text[art.power > 0 ? "strike" : "own"].pt) || Object.keys(combo).some((key) => !(key in mixed.fx))) wrong.push(`${branch} ${trail} ${id} does not go with its trail`);
  }
}
check(wrong.length === 0, "every power works for every calling and trail, waits, and carries something of the trail", wrong.slice(0, 12));

const raw = with_(hero("assassin", 12, 0, true), { wear: undefined, mastery: {} });
check(WEAR_SLOTS.every((slot) => makeOf(raw, slot) === "leather" && pieceOf(raw, slot).level === 1 && powerPick(raw, slot, "leather") === 0) && wearArts(raw).every(Boolean), "whoever begins has the first power of each piece");
check(!chooseWear(raw, "head", "power", 1, false, "pt").ok && !chooseWear(raw, "head", "gift", 0, false, "pt").ok, "the rest waits for its level");
let grown = raw;
const told: string[] = [];
for (let i = 0; i < 400 && pieceOf(grown, "head").level < POWER_LEVELS[2]; i += 1) { const step = trainPieces(grown, 400, "pt"); grown = step.player; told.push(...step.lines); }
check(pieceOf(grown, "head").level >= 16 && told.some((line) => line.includes("novo poder")) && told.some((line) => line.includes("escolha um bônus")), "each victory teaches, and the game says what opened", told.slice(0, 4));
const poison = giftsFor(grown, "legs", "leather").map(({ kind }) => kind).join();
const blade = giftsFor(with_(grown, { arts: [2] }), "legs", "leather").map(({ kind }) => kind).join();
check(poison !== blade && poison.startsWith("regen"), "the gifts follow the make and the trail", [poison, blade]);
const gifted = chooseWear(grown, "legs", "gift", 1, false, "pt");
check(gifted.ok && perkSum(gifted.player, "dot") > perkSum(grown, "dot"), "a gift counts");
check(perkSum({ ...gifted.player, equipment: { ...gifted.player.equipment, legs: null } } as PlayerState, "dot") === perkSum({ ...grown, equipment: { ...grown.equipment, legs: null } } as PlayerState, "dot"), "and only with the piece on");
check(!chooseWear(grown, "legs", "gift", 1, true, "pt").ok, "nobody changes it in a fight");
check(JSON.stringify(sanitizeProgress(JSON.parse(JSON.stringify(gifted.player.progress))).wear) === JSON.stringify(gifted.player.progress.wear), "it is saved");
check(sanitizeProgress({ ...JSON.parse(JSON.stringify(grown.progress)), wear: { head: { xp: "x", picks: { plate: 9 }, gift: 7 }, tail: { xp: 5 } } }).wear?.head?.gift === undefined, "and nonsense is not");
const old = with_(hero("guardian", 30, 0, true), { wear: undefined, mastery: { plate: 60_000 } });
check(pieceOf(old, "boots").level > 10, "who comes from before does not begin at one", pieceOf(old, "boots").level);
console.log(failed ? `${failed} failed` : "All good");
process.exit(failed ? 1 : 0);
