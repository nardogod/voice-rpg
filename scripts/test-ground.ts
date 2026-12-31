import { CALM } from "../src/game/battle/state.ts";
import { fromOldMap as old } from "./old-map.ts";
import { buffsOf, foeBuffsOf } from "../src/game/ui/BuffStrip.tsx";
import { ITEMS, MONSTERS } from "../src/game/content/data.ts";
import { rollDrops } from "../src/game/content/drops.ts";
import { PRODUCTS } from "../src/game/content/products.ts";
import { CRAWL, enterCrawl } from "../src/game/adventure/crawl.ts";
import { PORTAL_MS, openPortal, portalOpen, takePortal } from "../src/game/adventure/portal.ts";
import { createInitialState } from "./kitted.ts";
import { getZoneAt } from "../src/game/helpers.ts";
import { GROUND_MS, dropFromBag, groundHere, leaveGround, putOnGround, takeAt, takeGround } from "../src/game/player/ground.ts";
import { sanitizeProgress, sellPrice } from "../src/game/player/progress.ts";
import { parseCommand } from "../src/game/voice/parser.ts";
import type { PlayerState } from "../src/game/types.ts";

let failed = 0;
const check = (ok: boolean, name: string, got?: unknown) => {
  if (!ok) failed += 1;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : ` (${JSON.stringify(got)})`}`);
};
const now = Date.now();
const base = createInitialState("knight", true, "pt", "guardian");
const hero: PlayerState = { ...base.player, ...old(24, 8), inventory: [] };
const has = (player: PlayerState, id: string) => player.inventory.find((entry) => entry.item.id === id)?.qty ?? 0;

let field = putOnGround(putOnGround(putOnGround(hero, "orc_helmet", 1, { ...old(25, 8) }, now), "health_potion", 2, { ...old(26, 8) }, now), "health_potion", 1, { ...old(27, 9) }, now);
check(groundHere(field, now).length === 2 && groundHere(field, now)[1].qty === 3, "the same item from two monsters is one row");
const one = takeGround(field, "health_potion", "pt", now);
check(one.ok && has(one.player, "health_potion") === 3 && has(one.player, "orc_helmet") === 0 && groundHere(one.player, now).length === 1, "one kind at a time", one.message);
const all = takeGround(field, null, "pt", now);
check(has(all.player, "orc_helmet") === 1 && groundHere(all.player, now).length === 0 && all.player.progress.ground === undefined, "or everything at once");
check(!takeGround({ ...field, x: field.x + 20 }, null, "pt", now).ok && groundHere({ ...field, x: field.x + 20 }, now).length === 0, "not from out of sight");
check(groundHere(field, now + GROUND_MS + 1).length === 0 && !takeGround(field, null, "pt", now + GROUND_MS + 1).ok, "gone after ten minutes");
check(groundHere(leaveGround(field, "orc_helmet", "pt", now).player, now).length === 1 && groundHere(leaveGround(field, null, "pt", now).player, now).length === 0, "leaving one or all");
const many = putOnGround(hero, "orc_armor", 40, hero, now);
const heavy = takeGround(many, null, "pt", now);
check(has(heavy.player, "orc_armor") > 0 && has(heavy.player, "orc_armor") + groundHere(heavy.player, now)[0].qty === 40 && heavy.message.includes("Cap"), "what is too heavy stays on the ground", heavy.message);

const stocked: PlayerState = { ...hero, inventory: [{ item: ITEMS.health_potion, qty: 5 }, { item: ITEMS.gold_coin, qty: 9 }] };
const thrown = dropFromBag(stocked, "poção de vida", 2, "pt", now);
check(thrown.ok && has(thrown.player, "health_potion") === 3 && groundHere(thrown.player, now)[0].qty === 2 && has(takeGround(thrown.player, null, "pt", now).player, "health_potion") === 5, "what is thrown away can be taken back", thrown.message);
check(!dropFromBag(stocked, ITEMS.gold_coin.namePt, null, "pt", now).ok && !dropFromBag(stocked, "dragão", null, "pt", now).ok, "no gold and nothing that is not there");
check(sanitizeProgress(field.progress).ground?.length === 3 && sanitizeProgress({ ground: [{ itemId: "nope", qty: 1, ...old(1, 1), until: now + 9e9 }, null, { itemId: "orc_helmet", qty: -3 }], autoLoot: "x" }).ground === undefined, "it is saved, and damaged saves are cleaned");

check(takeAt(field, { ...old(25, 8) }, "pt", true, now)!.player.inventory.length === 1 && groundHere(takeAt(field, { ...old(25, 8) }, "pt", true, now)!.player, now).length === 1 && takeAt(field, { ...old(24, 8) }, "pt", true, now) === null, "walking over loot takes what is on that tile");
check(takeAt(thrown.player, thrown.player, "pt", true, now) === null && has(takeAt(thrown.player, thrown.player, "pt", false, now)!.player, "health_potion") === 5, "what was thrown away comes back with a tap, not by walking over it");

// Effects on screen
const calm = { ...base, player: { ...hero, light: { radius: 3, until: now + 1, kind: "torch" as const } } };
const lit = (list: { id: string }[]) => list.filter(({ id }) => id !== "light" && id !== "night");
check(lit(buffsOf(calm, now)).length === 0 && foeBuffsOf(calm).length === 0, "nothing working, nothing shown");
const busy = { ...calm, activeMonsterUid: "x", battle: { ...CALM, buffs: { shield: now + 3500, rage: now - 1 }, curses: { mute: now + 900 }, foes: { x: { mad: now + 1, step: 0, blow: 0, trick: 0, stun: now + 1500 } } } };
check(buffsOf(busy, now).filter(({ id }) => id !== "light" && id !== "night").map((b) => b.id + b.left).join() === "shield4,mute1" && foeBuffsOf(busy, now).map((b) => b.id).join() === "stun", "what works on each side is shown with its seconds", buffsOf(busy, now));

// Drops with sense
const beasts = ["rat", "wolf", "bear", "snake", "giant_spider", "ditch_crab", "walking_cap", "quarry_golem", "void_hound", "star_eater", "rust_moth", "frost_hydra"];
const drinks = (id: string) => MONSTERS[id].drops.filter((drop) => ITEMS[drop.itemId].healHp || ITEMS[drop.itemId].healMana);
check(beasts.every((id) => drinks(id).length === 0), "beasts, insects, plants and stone carry no potions", beasts.filter((id) => drinks(id).length > 0));
check(Object.values(MONSTERS).filter((tpl) => !tpl.boss).every((tpl) => drinks(tpl.id).every((drop) => drop.chance <= 0.15)), "and nobody but a boss leaves them often");
check(Object.values(MONSTERS).every((tpl) => tpl.drops?.length > 0 && tpl.drops.every((drop) => ITEMS[drop.itemId])), "everybody leaves something real", Object.values(MONSTERS).filter((tpl) => !tpl.drops?.every((drop) => ITEMS[drop.itemId])).map((tpl) => tpl.id));
check(Object.values(MONSTERS).filter((tpl) => !tpl.boss).every((tpl) => tpl.drops.every((drop) => ITEMS[drop.itemId].kind === "product" || drop.itemId === "torch" || drop.chance <= 0.15)), "gear is never common");
check(Object.keys(PRODUCTS).every((id) => sellPrice(ITEMS[id]) > 0 && Object.values(MONSTERS).some((tpl) => tpl.drops.some((drop) => drop.itemId === id))), "all goods fall from somebody and sell");
const always = rollDrops("bear", 1, () => 0);
check(always.length === MONSTERS.bear.drops.length && rollDrops("bear", 1, () => 0.99).length === 0 && rollDrops("bear", 2, () => MONSTERS.bear.drops[1].chance * 1.5).length > rollDrops("bear", 1, () => MONSTERS.bear.drops[1].chance * 1.5).length, "luck decides, and nothing else is ever sure");
check(parseCommand("pegar carne crua", { lang: "pt", vocation: "knight", branch: "guardian", inventory: [], loot: true } as unknown as Parameters<typeof parseCommand>[1])?.type === "loot_take", "goods can be taken by voice");

// The portal
const inWild = { ...base, player: hero };
const away = openPortal(inWild, false, now);
const home = { ...away, player: { ...away.player, ...old(4, 8) } };
const back = takePortal(home, "pt", now);
check(portalOpen(home, now) && back.ok && Math.abs(back.state.player.x - hero.x) + Math.abs(back.state.player.y - hero.y) <= 4 && !portalOpen(back.state, now), "there and back, once");
check(!takePortal(home, "pt", now + PORTAL_MS + 1).ok && !takePortal({ ...home, player: { ...home.player, ...old(24, 8) } }, "pt", now).ok, "only in time and only from the village");
check(!portalOpen(openPortal({ ...base, player: { ...hero, ...old(5, 8) } }, false, now), now), "from the village it leads nowhere");
const door = { ...base, player: { ...hero, level: 8, ...CRAWL.outside, inventory: [{ item: ITEMS.ringer_key, qty: 1 }] } };
const inside = enterCrawl(door, "pt", now).state;
const fought = { ...inside, monsters: inside.monsters.filter((m) => m.uid !== "crawl_2a"), player: { ...inside.player, run: { ...inside.player.run!, alive: inside.player.run!.alive.filter((uid) => uid !== "crawl_2a"), gold: 70 } } };
const resting = openPortal(fought, false, now);
const village = { ...resting, player: { ...resting.player, ...old(4, 8) } };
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
