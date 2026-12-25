import { ITEMS } from "../src/game/content/data.ts";
import { CRAWL, enterCrawl } from "../src/game/adventure/crawl.ts";
import { PORTAL_MS, openPortal, portalOpen, takePortal } from "../src/game/adventure/portal.ts";
import { createInitialState, getZoneAt } from "../src/game/helpers.ts";
import { GROUND_MS, dropFromBag, groundHere, leaveGround, putOnGround, takeGround } from "../src/game/player/ground.ts";
import { sanitizeProgress } from "../src/game/player/progress.ts";
import { parseCommand } from "../src/game/voice/parser.ts";
import type { PlayerState } from "../src/game/types.ts";

let failed = 0;
const check = (ok: boolean, name: string, got?: unknown) => {
  if (!ok) failed += 1;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : ` (${JSON.stringify(got)})`}`);
};
const now = Date.now();
const base = createInitialState("knight", true, "pt", "guardian");
const hero: PlayerState = { ...base.player, x: 24, y: 8, inventory: [] };
const has = (player: PlayerState, id: string) => player.inventory.find((entry) => entry.item.id === id)?.qty ?? 0;

let field = putOnGround(putOnGround(putOnGround(hero, "orc_helmet", 1, { x: 25, y: 8 }, now), "health_potion", 2, { x: 26, y: 8 }, now), "health_potion", 1, { x: 27, y: 9 }, now);
check(groundHere(field, now).length === 2 && groundHere(field, now)[1].qty === 3, "the same item from two monsters is one row");
const one = takeGround(field, "health_potion", "pt", now);
check(one.ok && has(one.player, "health_potion") === 3 && has(one.player, "orc_helmet") === 0 && groundHere(one.player, now).length === 1, "one kind at a time", one.message);
const all = takeGround(field, null, "pt", now);
check(has(all.player, "orc_helmet") === 1 && groundHere(all.player, now).length === 0 && all.player.progress.ground === undefined, "or everything at once");
check(!takeGround({ ...field, x: 5 }, null, "pt", now).ok && groundHere({ ...field, x: 5 }, now).length === 0, "not from another screen");
check(groundHere(field, now + GROUND_MS + 1).length === 0 && !takeGround(field, null, "pt", now + GROUND_MS + 1).ok, "gone after ten minutes");
check(groundHere(leaveGround(field, "orc_helmet", "pt", now).player, now).length === 1 && groundHere(leaveGround(field, null, "pt", now).player, now).length === 0, "leaving one or all");
const many = putOnGround(hero, "orc_armor", 40, hero, now);
const heavy = takeGround(many, null, "pt", now);
check(has(heavy.player, "orc_armor") > 0 && has(heavy.player, "orc_armor") + groundHere(heavy.player, now)[0].qty === 40 && heavy.message.includes("Cap"), "what is too heavy stays on the ground", heavy.message);

const stocked: PlayerState = { ...hero, inventory: [{ item: ITEMS.health_potion, qty: 5 }, { item: ITEMS.gold_coin, qty: 9 }] };
const thrown = dropFromBag(stocked, "poção de vida", 2, "pt", now);
check(thrown.ok && has(thrown.player, "health_potion") === 3 && groundHere(thrown.player, now)[0].qty === 2 && has(takeGround(thrown.player, null, "pt", now).player, "health_potion") === 5, "what is thrown away can be taken back", thrown.message);
check(!dropFromBag(stocked, ITEMS.gold_coin.namePt, null, "pt", now).ok && !dropFromBag(stocked, "dragão", null, "pt", now).ok, "no gold and nothing that is not there");
check(sanitizeProgress(field.progress).ground?.length === 3 && sanitizeProgress({ ground: [{ itemId: "nope", qty: 1, x: 1, y: 1, until: now + 9e9 }, null, { itemId: "orc_helmet", qty: -3 }], autoLoot: "x" }).ground === undefined, "it is saved, and damaged saves are cleaned");

// The portal
const inWild = { ...base, player: hero };
const away = openPortal(inWild, false, now);
const home = { ...away, player: { ...away.player, x: 4, y: 8 } };
const back = takePortal(home, "pt", now);
check(portalOpen(home, now) && back.ok && Math.abs(back.state.player.x - hero.x) + Math.abs(back.state.player.y - hero.y) <= 4 && !portalOpen(back.state, now), "there and back, once");
check(!takePortal(home, "pt", now + PORTAL_MS + 1).ok && !takePortal({ ...home, player: { ...home.player, x: 24 } }, "pt", now).ok, "only in time and only from the village");
check(!portalOpen(openPortal({ ...base, player: { ...hero, x: 5 } }, false, now), now), "from the village it leads nowhere");
const door = { ...base, player: { ...hero, level: 8, ...CRAWL.outside, inventory: [{ item: ITEMS.ringer_key, qty: 1 }] } };
const inside = enterCrawl(door, "pt", now).state;
const fought = { ...inside, monsters: inside.monsters.filter((m) => m.uid !== "crawl_1a"), player: { ...inside.player, run: { ...inside.player.run!, alive: inside.player.run!.alive.filter((uid) => uid !== "crawl_1a"), gold: 70 } } };
const resting = openPortal(fought, false, now);
const village = { ...resting, player: { ...resting.player, x: 4, y: 8 } };
check(village.player.run === undefined && !village.monsters.some((m) => m.uid.startsWith("crawl_")), "the dungeon is out of the way meanwhile");
const again = takePortal(village, "pt", now);
check(again.state.player.run?.gold === 70 && getZoneAt(again.state.player.x, again.state.player.y) === "belfry" && again.state.monsters.filter((m) => m.uid.startsWith("crawl_")).length === CRAWL.spawns.length - 1 && again.state.player.paused === undefined, "a dungeon alone waits as it was", again.message);
const group = openPortal(fought, true, now);
check(group.player.paused === undefined && getZoneAt(group.player.progress.portal!.x, group.player.progress.portal!.y) === "crypt", "with friends inside it leads to the door");

const say = (text: string, loot: boolean) => parseCommand(text, { lang: "pt", vocation: "knight", branch: "guardian", inventory: [], inVillage: true, loot } as unknown as Parameters<typeof parseCommand>[1]);
for (const [text, loot, want] of [
  ["pegar tudo", true, { type: "loot_take" }], ["pegar capacete orc", true, { type: "loot_take", itemQuery: "capacete orc" }], ["deixar tudo", true, { type: "loot_leave" }], ["jogar fora a poção de vida", false, { type: "drop_item", itemQuery: "pocao de vida" }],
  ["loot automático", false, { type: "loot_auto", on: true }], ["escolher loot", false, { type: "loot_auto", on: false }], ["voltar para a masmorra", false, { type: "portal" }], ["portal", false, { type: "portal" }],
] as const) check(JSON.stringify(say(text, loot)) === JSON.stringify(want), `"${text}" is understood`, say(text, loot));
check(say("pegar espada", false)?.type === "depot_withdraw", "with nothing on the ground, taking is about the Depot");
if (failed) process.exit(1);
