import { readFileSync } from "node:fs";
import { CELL, POSES, sheetName } from "../src/game/art/skinSheet";
import { createInitialState } from "./kitted.ts";
import { TONES, fleshOf, toneOf } from "../src/game/art/figures/tones.ts";
import { peerToPlayerState, presenceFromPlayer } from "../src/game/online/multiplayer.ts";
import { ITEMS, MONSTERS, NPCS } from "../src/game/content/data.ts";
import { LOOKS_SHUT, MOUNTS, SKINS } from "../src/game/content/looks.ts";
import { SHOPS } from "../src/game/content/shops.ts";
import { RECIPES } from "../src/game/player/crafting.ts";
import { sellPrice } from "../src/game/player/progress.ts";

/** Jacinto and what he will not sell; how little falls, and what the Merchant pays for it. */
let failed = 0;
const check = (ok: boolean, name: string, got?: unknown) => { if (!ok) failed += 1; console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : ` (${JSON.stringify(got)?.slice(0, 400)})`}`); };
check(NPCS.filter((npc) => npc.id === "jacinto").length === 1 && SHOPS.jacinto?.service === "looks", "Jacinto is in the city, with his sign");
check(SKINS.length === 14 && MOUNTS.length === 10 && new Set([...SKINS, ...MOUNTS].map(({ id }) => id)).size === 24, "fourteen skins and ten mounts to look at");
check(SKINS.every(({ head, armor, weapon, shield }) => (!head || ITEMS[head]?.kind === "helmet") && ITEMS[armor]?.kind === "armor" && (!weapon || ITEMS[weapon]?.kind === "weapon") && (!shield || ITEMS[shield]?.kind === "shield")) && MOUNTS.every(({ beast }) => Boolean(MONSTERS[beast])), "each of them can be drawn", SKINS.map(({ id }) => id));
check(LOOKS_SHUT.pt === "Quest Segredo do Poder incompleta" && [...SKINS, ...MOUNTS].every(({ id }) => !ITEMS[id]), "none of them can be had, and only one thing is said about it");

// ---- the colour of the skin
const TOLD = { ...createInitialState("knight", true, "pt", "guardian").player, tone: 5 };
check(TONES.length === 7 && TONES.every((ramp) => ramp.length === 5) && toneOf(5) === 5 && [7, -1, 1.5, "2", null].every((bad) => toneOf(bad) === undefined), "seven colours of skin, and nonsense is none of them");
check(fleshOf(TOLD).skin === TONES[5] && fleshOf({ ...TOLD, tone: undefined }).skin === undefined, "the one chosen is the one drawn");
const heard = presenceFromPlayer(TOLD, { id: "p1", name: "Ana" });
check(heard.tone === 5 && peerToPlayerState(heard).tone === 5, "and friends see it", heard);

const GEAR = new Set(["weapon", "helmet", "armor", "legs", "boots", "shield", "ring", "amulet"]);
const wild = Object.values(MONSTERS).filter((m) => !m.boss && m.level >= 6 && !m.id.startsWith("echo_"));
const gear = wild.map((m) => 1 - m.drops.filter((d) => GEAR.has(ITEMS[d.itemId].kind)).reduce((none, d) => none * (1 - d.chance), 1));
const mean = gear.reduce((sum, n) => sum + n, 0) / gear.length;
check(mean > 0.006 && mean < 0.02 && Math.max(...gear) < 0.04, "past the first beasts a piece of gear falls about once in a hundred", [mean, Math.max(...gear)]);
check(Object.values(MONSTERS).filter((m) => m.boss).every((m) => m.drops.some((d) => d.chance >= 0.05)), "bosses still leave something worth the fight");
const fees = new Map(RECIPES.map((row) => [row.itemId, row.gold / row.qty]));
const found = Object.values(ITEMS).filter((item) => GEAR.has(item.kind) && item.value > 50 && !fees.has(item.id) && !["wand_of_decay", "necrotic_rod"].includes(item.id) && !/^(steel|tanned|arcane)_/.test(item.id));
check(found.length > 20 && found.every((item) => sellPrice(item) === Math.floor(item.value * 0.6)), "what is found and cannot be made sells for more", found.filter((item) => sellPrice(item) !== Math.floor(item.value * 0.6)).map(({ id }) => id));
check([...fees].every(([id, fee]) => sellPrice(ITEMS[id]) <= Math.max(1, fee)), "and nobody makes gold out of the workshop", [...fees].filter(([id, fee]) => sellPrice(ITEMS[id]) > fee).map(([id]) => id));
const sheet = (file: string) => { try { const png = readFileSync(new URL(`../public/skins/${file}.png`, import.meta.url)); return [png.readUInt32BE(16), png.readUInt32BE(20)].join("x"); } catch { return "none"; } };
const drawn = SKINS.flatMap(({ id }) => [true, false].map((girl) => sheetName(id, girl))).flatMap((name) => [name, `${name}_skin`]);
check(drawn.every((name) => sheet(name) === `${CELL * POSES.length}x${CELL * 4}`), "every skin has its sheets for the drawn world", drawn.filter((name) => sheet(name) !== `${CELL * POSES.length}x${CELL * 4}`));
if (failed > 0) { console.error(`\n${failed} look tests failed`); process.exit(1); }
console.log("\nAll look tests passed");
