import { ARTS, trailArts } from "../src/game/battle/arts.ts";
import { kit, knowsArt } from "../src/game/battle/state.ts";
import { addGoldValue, goldFromStacks } from "../src/game/player/coins.ts";
import { MATERIALS, sanitizeProgress } from "../src/game/player/progress.ts";
import { retailor } from "../src/game/player/retailor.ts";
import { bookId } from "../src/game/content/books.ts";
import { buyArt, hasBook, keepArts, readBook, lacking, toMake, trailRecipe, writeSpell } from "../src/game/player/scribe.ts";
import { ITEMS } from "../src/game/content/data.ts";
import { equipBlock } from "../src/game/combat/weapons.ts";
import type { BranchId, PlayerState } from "../src/game/types.ts";
import { hero } from "./balance-sim.ts";

/** The spells of the trails are made or bought, and nobody loses what was already theirs. */
let failed = 0;
const check = (ok: boolean, text: string, seen?: unknown) => { console.log(`${ok ? "PASS" : "FAIL"}  ${text}${ok ? "" : ` (${JSON.stringify(seen)})`}`); if (!ok) failed += 1; };
const CLASSES: BranchId[] = ["guardian", "berserker", "elemental", "curse", "classic", "naturalist", "hunter", "assassin"];
const born = (branch: BranchId, level: number): PlayerState => { const p = hero(branch, level, 0, true); return { ...p, progress: { ...p.progress, known: [] } }; };

check(CLASSES.every((branch) => kit(born(branch, 30)).filter(Boolean).length === 4), "whoever is born now has three spells and the heal");
check(CLASSES.every((branch) => toMake(born(branch, 30)).length === 5 && [0, 1, 2].every((trail) => trailArts(branch, trail).every((art) => trailRecipe(art.id) === null || Object.keys(trailRecipe(art.id)!.materials).every((id) => id in MATERIALS)))), "the other five have a recipe of real things");
check(CLASSES.every((branch) => { const list = toMake(born(branch, 30)).sort((a, b) => a.level - b.level); return list.every((entry, i) => i === 0 || (entry.gold > list[i - 1].gold && entry.price > list[i - 1].price && entry.price > entry.gold * 5)); }), "the higher the spell the dearer, and bought is dearer than made");
const poor = born("hunter", 30);
check(!writeSpell(poor, "hunter_50", true, "pt").ok && !buyArt({ ...poor, inventory: [] }, "hunter_50", true, "pt").ok, "nothing for free");
const recipe = trailRecipe("hunter_30")!;
const rich: PlayerState = { ...addGoldValue(poor, 50_000), progress: { ...poor.progress, materials: Object.fromEntries(Object.keys(MATERIALS).map((id) => [id, 99])), reagents: Object.fromEntries(Object.entries(recipe.reagents)) } };
check(!writeSpell(rich, "hunter_30", false, "pt").ok, "only in a city");
const bound = writeSpell(rich, "hunter_30", true, "pt");
check(bound.ok && hasBook(bound.player, "hunter_30") && !knowsArt(bound.player, ARTS.hunter_30) && !writeSpell(bound.player, "hunter_30", true, "pt").ok, "it comes as a book, and one is enough", bound.message);
const made = readBook(bound.player, ITEMS[bookId("hunter_30")], false, "pt");
check(!hasBook(made.player, "hunter_30") && !readBook(bound.player, ITEMS[bookId("hunter_30")], true, "pt").ok, "read, it is gone, and nobody reads in a fight");
check(made.ok && knowsArt(made.player, ARTS.hunter_30) && kit(made.player).some((art) => art?.id === "hunter_30") && goldFromStacks(rich.inventory) - goldFromStacks(made.player.inventory) === recipe.gold && Object.keys(made.player.progress.reagents ?? {}).length === 0, "made, paid for and on the bar", made.message);
check(!writeSpell(made.player, "hunter_30", true, "pt").ok && !buyArt(made.player, "hunter_30", true, "pt").ok, "and only once");
check(buyArt(rich, "hunter_50", true, "pt").ok && !buyArt(rich, "guardian_50", true, "pt").ok && !buyArt({ ...rich, level: 4 }, "hunter_50", true, "pt").ok, "or bought, by the right calling at the right level");
check([...lacking(poor).keys()].length > 0 && Object.keys(recipe.reagents).every((id) => lacking(poor).has(id as never)), "the ingredients fall while they are wanted");
check(sanitizeProgress(JSON.parse(JSON.stringify(made.player.progress))).known?.join() === "hunter_30", "it is saved");
const other = { ...made.player, branch: "assassin" as BranchId, vocation: "archer" as const };
check(kit(other).filter(Boolean).length === 4 && kit({ ...other, branch: "hunter" }).some((art) => art?.id === "hunter_30"), "another calling starts over, and the old one keeps its own");
const veteran = { ...hero("elemental", 20, 0, true) };
const { known: _none, ...before } = { ...veteran.progress, ranks: { elemental_71: 3 } };
const kept = keepArts({ ...veteran, progress: before });
check(kit(kept).filter(Boolean).length === 9 && Boolean(kept.progress.known?.includes("elemental_71")) && keepArts(kept) === kept, "characters from before keep their spells", kept.progress.known);

// The Berserker wears leather
const plated = { ...hero("berserker", 60, 0, true) };
const steel = Object.values(ITEMS).filter((item) => item.make === "plate" && (item.minLevel ?? 1) <= 60);
check(steel.every((item) => equipBlock(plated, item, "pt") !== null) && equipBlock(plated, ITEMS.tanned_coat, "pt") === null, "no plate for the Berserker");
check(steel.every((item) => { const slot = item.kind === "helmet" ? "head" : (item.kind as "armor" | "legs" | "boots"); const now = retailor({ ...plated, equipment: { ...plated.equipment, [slot]: item } }).equipment[slot]; return now?.make === "leather" && (now.minLevel ?? 1) <= Math.max(7, item.minLevel ?? 1); }), "whoever wore it gets leather of the same worth");
console.log(failed ? `\n${failed} failed` : "\nAll good");
if (failed) process.exit(1);
