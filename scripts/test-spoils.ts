import { agree, divide, honest, readShares, readTurns, type Pool, type Turns } from "../src/game/online/spoils.ts";
import { ARTS, MAX_RANK, giftOf, grown, lengthText, textOf } from "../src/game/battle/arts.ts";
import { headwearOf } from "../src/game/art3d/plans.ts";
import { ITEMS } from "../src/game/content/data.ts";
import { withAid, CALM } from "../src/game/battle/state.ts";

let failed = 0;
const check = (ok: boolean, name: string, got?: unknown) => { if (!ok) failed += 1; console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : ` (${JSON.stringify(got)})`}`); };

// The loot of a party
const pool = (gold: number, items: [string, number][] = [], materials: [string, number][] = []): Pool => ({ gold, items: items.map(([itemId, qty]) => ({ itemId, qty, chance: 0.1 })), materials: materials as never });
const one = divide(pool(8, [["health_potion", 4]]), ["a", "b"], {});
check(one.shares.a.gold === 4 && one.shares.b.gold === 4 && one.shares.a.items[0].qty === 2 && one.shares.b.items[0].qty === 2, "coins and potions are split evenly", one.shares);
let turns: Turns = {};
const got: string[] = [];
for (let i = 0; i < 6; i += 1) { const cut = divide(pool(0, [["steel_helmet", 1]]), ["a", "b"], turns); turns = cut.turns; got.push(Object.keys(cut.shares).filter((id) => cut.shares[id].items.length > 0).join()); }
check(got.join("") === "ababab", "of a single sword each gets one in turn", got);
const cheap = divide(pool(0, [["health_potion", 1]]), ["a", "b"], {});
check(divide(pool(0, [["steel_helmet", 1]]), ["a", "b"], cheap.turns).shares.a.items.length === 1, "a potion does not cost the turn for gear");
let total = 0; let state: Turns = {};
const sums: Record<string, number> = { a: 0, b: 0, c: 0 };
for (let i = 0; i < 100; i += 1) { const cut = divide(pool(7), ["a", "b", "c"], state); state = cut.turns; for (const id of ["a", "b", "c"]) { sums[id] += cut.shares[id].gold; total += cut.shares[id].gold; } }
check(total === 700 && Math.max(...Object.values(sums)) - Math.min(...Object.values(sums)) <= 1, "nothing is lost or doubled, and odd coins even out", sums);
check(divide(pool(5, [["steel_helmet", 1]]), ["b", "a"], {}).shares.a.items.length === divide(pool(5, [["steel_helmet", 1]]), ["a", "b"], {}).shares.a.items.length, "both players work it out alike");
check(agree({ a: { gear: 2 } }, { a: { gear: 1 }, b: { gear: 3 } }).a.gear === 2, "two who counted apart agree");
const read = readShares(JSON.parse(JSON.stringify({ a: { gold: 1e9, items: [{ itemId: "steel_helmet", qty: 1, chance: 0.1 }, { itemId: "nothing", qty: 1 }], materials: [["x", 3]] } })))!;
check(read.a.items.length === 1 && read.a.materials.length === 0 && read.a.gold === 100_000 && readTurns(null).a === undefined, "nonsense from the room is left out", read);
check(honest(read.a, "rat").items.length === 0 && honest(read.a, "rat").gold < 50, "and a rat never leaves a helmet of steel");

// Blessings and their length
const seal = ARTS.classic_41;
check(seal.fx.might === 60 && grown(seal, MAX_RANK).fx.might === 180, "points make a blessing last: one minute, and three at the top", grown(seal, MAX_RANK).fx);
check(textOf(grown(seal, 2), "pt").includes("1 min 30 s") && !/\{/.test(Object.values(ARTS).map((art) => textOf(art, "pt") + textOf(art, "en")).join()), "and the window tells the time it has now", textOf(grown(seal, 2), "pt"));
check(giftOf(ARTS.classic_02, "classic", 5)?.might === 135 && lengthText(45, "pt") === "45 s", "on a friend as well");
check((withAid(CALM, "might", 1000, 60).buffs.might ?? 0) === 61_000 && (withAid({ ...CALM, buffs: { might: 900_000 } }, "might", 1000, 60).buffs.might ?? 0) === 900_000, "a shorter blessing never cuts a longer one");

// What is on the head is what one sees
check(headwearOf(ITEMS.leather_helmet) === "cap" && headwearOf(ITEMS.mage_hat) === "hat" && headwearOf(ITEMS.steel_helmet) === "helmet" && headwearOf(ITEMS.ratcatcher_hood) === "hood" && headwearOf(null) === null, "a leather helmet is no wizard's hat");

console.log(failed === 0 ? "\nAll spoils checks passed." : `\n${failed} failed.`);
process.exit(failed === 0 ? 0 : 1);
