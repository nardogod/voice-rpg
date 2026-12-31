import { ARTS, HEAL_SLOT, grown, trailArts } from "../src/game/battle/arts.ts";
import { DEGREE, ascended, ascends, askOf, byColor, degreeText, elementFor, mixOf, stemOf } from "../src/game/battle/ascend.ts";
import { artFor, artOfZone } from "../src/game/battle/state.ts";
import { anvilArts, ascend, isTwo, shortFor } from "../src/game/player/anvil.ts";
import { elementFactor } from "../src/game/combat/elements.ts";
import { sanitizeProgress } from "../src/game/player/progress.ts";
import { addGoldValue } from "../src/game/player/coins.ts";
import { MONSTERS } from "../src/game/content/data.ts";
import { hearArt } from "../src/game/voice/hearArt.ts";
import { toShow, readShared } from "../src/game/online/sharedWorld.ts";
import { hero } from "./balance-sim.ts";
import type { BranchId, PlayerState } from "../src/game/types.ts";

/** Spells of the second degree: another colour, two elements, and an anvil that asks for seals. */
let failed = 0;
const check = (ok: boolean, name: string, got?: unknown) => { if (!ok) failed += 1; console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : ` (${JSON.stringify(got)?.slice(0, 500)})`}`); };
const all = Object.values(ARTS).filter((art) => art.slot !== HEAL_SLOT && art.id !== "beast_human" && !art.id.startsWith("wear_"));
check(all.every((art) => { const two = ascended(art); return two.second !== undefined && two.second !== art.element && two.color !== art.color && two.name === `${art.name} II`; }), "every spell has a second colour and a second element", all.filter((art) => ascended(art).color === art.color).map(({ id }) => id));
check(all.filter((art) => art.power > 0).every((art) => Math.abs(ascended(art).power / art.power - DEGREE.power) < 1e-9), "and hits a third harder");
const still = all.filter((art) => art.power === 0 && !art.id.startsWith("beast_"));
check(still.every((art) => { const two = ascended(art); return Object.entries(two.fx).some(([key, much]) => (art.fx as Record<string, unknown>)[key] === undefined || (much as number) > ((art.fx as Record<string, number>)[key] ?? 0)); }), "those that do not strike gain something", still.filter((art) => JSON.stringify(ascended(art).fx) === JSON.stringify(art.fx)).map(({ id }) => id));
check(still.every((art) => degreeText(art, "pt", (element) => element) !== "Os efeitos ficam 20% mais fortes."), "and each says what", still.filter((art) => degreeText(art, "pt", (element) => element) === "Os efeitos ficam 20% mais fortes.").map(({ id }) => id));
check(ascended(ARTS.vita) === ARTS.vita && !ascends("vita"), "Vita is not among them");

const beasts = Object.values(MONSTERS);
const pairs = [...new Set(all.map((art) => `${art.element} ${mixOf(art)[0]}`))].map((pair) => pair.split(" "));
const stubborn = pairs.map(([a, b]) => [a, b, Math.round((100 * beasts.filter(({ resist }) => resist?.includes(a as never) && resist.includes(b as never)).length) / beasts.length)] as const);
check(stubborn.every(([, , share]) => share <= 5), "hardly any monster resists both halves", stubborn);
check(beasts.every((beast) => { const art = ascended(ARTS.elemental_00); return elementFactor(elementFor(art, beast.id, () => 0.9), beast.id) === Math.max(elementFactor("fire", beast.id), elementFactor("energy", beast.id)); }), "each feels the half it bears worse");
check(elementFor(ARTS.elemental_00, "magma_crab", () => 0) === "fire", "and the first degree is what it was");

const BRANCHES: BranchId[] = ["guardian", "berserker", "assassin", "hunter", "elemental", "curse", "classic", "naturalist"];
const base = hero("elemental", 30, 2, true);
const ready = (player: PlayerState): PlayerState => ({ ...(addGoldValue({ ...player, inventory: player.inventory.slice(0, 2) }, 400_000) as PlayerState), level: 30, progress: { ...player.progress, spells: undefined, ranks: Object.fromEntries(trailArts(player.branch, 0).map(({ id }) => [id, 4])), materials: { ...player.progress.materials, dust: 900, crest: 90 }, marks: { spent: 0, seals: 20 } } });
const smith = ready(base);
check(!ascend(base, "elemental_10", true, false, "pt").ok && shortFor(base, "elemental_10", "pt").some((line) => line.includes("Lacre")), "without a seal the anvil stays cold", shortFor(base, "elemental_10", "pt"));
check(!ascend(smith, "elemental_10", false, false, "pt").ok && !ascend(smith, "elemental_10", true, true, "pt").ok, "nor far from Bento, nor in a fight");
const done = ascend(smith, "elemental_10", true, false, "pt");
check(done.ok && isTwo(done.player, "elemental_10") && done.player.progress.marks!.seals === 20 - askOf("elemental_10").seals && !ascend(done.player, "elemental_10", true, false, "pt").ok, "with one it is done, once", done.message);
check(artFor(done.player, "elemental_10").name === "Labareda II" && artFor(done.player, "elemental_10").second === "energy" && artFor(done.player, "elemental_00").second === undefined, "only that spell changes");
check(!ascend(smith, "vita", true, false, "pt").ok, "Vita is turned away");
for (const branch of BRANCHES) { let who = ready(hero(branch, 30, 2, true)); const list = anvilArts(who); for (const { id } of list) who = ascend(who, id, true, false, "pt").player; check(list.length >= 6 && list.every(({ id }) => isTwo(who, id)), `${branch}: the whole trail can be done`, list.filter(({ id }) => !isTwo(who, id)).map(({ id }) => [id, shortFor(who, id, "pt")])); }
check(isTwo({ progress: { two: ["naturalist_71"] } } as never, "beast_chimera_1") && stemOf("sold_nova_hunter") === "sold_nova", "a body brings its spells along, and the word its variants");
const kept = sanitizeProgress(JSON.parse(JSON.stringify({ ...done.player.progress, two: ["elemental_10", "vita", "nonsense", "elemental_10"] })));
check(kept.two?.join() === "elemental_10", "a save keeps it, and nothing else gets in", kept.two);
check(hearArt("labareda dois", "elemental")?.id === "elemental_10" && hearArt("labareda", "elemental")?.id === "elemental_10", "it is still called by its name");

// What a friend sees.
const cast = { kind: "cast", art: ascended(grown(ARTS.elemental_00, 3)), x: 40, y: 40, to: null, angle: 0 } as never;
const heard = readShared(JSON.parse(JSON.stringify({ type: "show", events: toShow([cast], { x: 40, y: 40 }) })), "p", "friend", 1) as { events: { art: { second?: string } }[] };
check(heard.events[0].art.second === "energy", "a friend sees the new colour", heard);
check(byColor("elemental_00", ascended(ARTS.elemental_00).color)?.id === "elemental_00" && byColor("elemental_00", ARTS.elemental_00.color) === null && artOfZone({ art: "elemental_10", two: true }).second === "energy", "and what flies and what stays is known by it");
console.log(failed ? `\n${failed} test(s) of the second degree failed` : "\nThe second degree tests passed");
process.exit(failed ? 1 : 0);
