import { touch, isNews, thingAt, sanitizeSecrets } from "../src/game/adventure/mysteries.ts";
import { PLACES, SENSES } from "../src/game/content/places.ts";
import { THINGS } from "../src/game/content/mysteries.ts";
import { carcassNear, dropCarcass, endFlay, flayMs, leaveCarcass, lyingOf, startFlay } from "../src/game/player/carcass.ts";
import { tradeSkill } from "../src/game/player/gathering.ts";
import { createInitialState } from "./kitted.ts";

let failed = 0;
const check = (ok: boolean, name: string, got?: unknown) => { if (!ok) failed += 1; console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : ` (${JSON.stringify(got)})`}`); };
const { player } = createInitialState("archer", "hunter", "pt");
const now = 1_000_000;

// The world tells about itself
check(Object.values(PLACES).every(({ pt, en }) => pt.length > 30 && pt.length < 150 && en.length > 30 && en.length < 150), "every place says in one breath what it is", Object.entries(PLACES).filter(([, { pt, en }]) => pt.length >= 150 || en.length >= 150).map(([id]) => id));
const writings = THINGS.filter((thing) => thing.kind === "writing");
check(writings.every((thing) => SENSES[thing.id]), "every writing says why it matters", writings.filter((thing) => !SENSES[thing.id]).map(({ id }) => id));
const stone = writings[0];
const reader = { ...player, x: stone.x, y: stone.y + 1 };
const read = touch(reader, "pt", { at: stone });
check(isNews(reader, thingAt(stone.x, stone.y)!) && read.ok && !isNews(read.player, stone) && read.player.xp > reader.xp, "a first reading teaches, and the sign goes away");
check(touch(read.player, "pt", { at: stone }).player.xp === read.player.xp, "reading again teaches nothing more");
check(sanitizeSecrets(["place:forest", "place:nowhere", "read:statue_vale"]).join() === "place:forest,read:statue_vale", "places seen are saved, and only real ones");

// Skinning by hand
const wolf = { uid: "w1", templateId: "wolf", x: player.x + 1, y: player.y };
check(leaveCarcass(player, { ...wolf, templateId: "skeleton" }, now).carcasses === undefined, "bones have no hide");
const field = leaveCarcass(player, wolf, now);
check(carcassNear(field, now)?.uid === "w1" && lyingOf(field, now + 61_000).length === 0, "a beast lies there for a minute");
check(!startFlay(field, "w1", true, "pt", now).ok && !startFlay({ ...field, x: player.x - 4 }, "w1", false, "pt", now).ok, "not in a fight, and not from afar");
const knife = startFlay(field, undefined, false, "pt", now);
const time = flayMs(player, "wolf");
check(knife.ok && time >= 800 && time < flayMs(player, "dragon"), "the knife starts, and a dragon takes longer", time);
check(endFlay({ ...knife.player, x: player.x - 1 }, false, "pt", now + time).player.flay === undefined && lyingOf(endFlay({ ...knife.player, x: player.x - 1 }, false, "pt", now + time).player, now).length === 1, "whoever walks away stops, and the body stays");
const done = endFlay(knife.player, false, "pt", now + time, () => 0.99);
check(done.ok && done.got![1] >= 1 && (done.player.progress.materials.hide ?? 0) >= (player.progress.materials.hide ?? 0) + 1 && lyingOf(done.player, now).length === 0 && done.player.progress.trades!.skinning! > 0, "the hide comes, always at least one, and the hand learns", done.message);
check(tradeSkill(done.player, "skinning").level >= 1 && dropCarcass(knife.player, "w1").flay === undefined, "a friend who was quicker takes it from under the knife");
if (failed > 0) process.exit(1);
