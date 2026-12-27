import { ARTS, giftOf, trailArts } from "../src/game/battle/arts.ts";
import { BREATH, cast, pulse } from "../src/game/battle/engine.ts";
import { nextFriend } from "../src/game/online/chosen.ts";
import { createInitialState } from "../src/game/helpers.ts";
import { shareAid } from "../src/game/combat/coop.ts";
import type { PartyMemberView } from "../src/game/online/party.ts";
import type { Happening } from "../src/game/battle/engine.ts";
import { parseMessage, serializeMessage } from "../src/game/online/multiplayer.ts";
import { friendsScene, goneList, learnGone, isGhost, setScene, setWorldClock, takeScene, toShow, worldNow, yieldsTo, type Rest, type ScenePacket, type ShowPacket } from "../src/game/online/sharedWorld.ts";

let failed = 0;
const check = (ok: boolean, name: string, got?: unknown) => { if (!ok) failed += 1; console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : ` (${JSON.stringify(got)})`}`); };

// What a friend casts arrives whole, drawn from where the friend stands
const art = Object.values(ARTS)[0];
const out: Happening[] = [
  { kind: "cast", art, x: 50, y: 40, to: { x: 52, y: 40 }, angle: 1 },
  { kind: "swing", to: { x: 51, y: 40 } },
  { kind: "bolt", from: { x: 50, y: 40 }, to: { x: 52, y: 40 }, element: "fire", color: "#ffaa00", ms: 200, art: art.id },
  { kind: "burst", x: 52, y: 40, element: "fire", color: "#ffaa00", size: 2 },
  { kind: "number", x: 52, y: 40, text: "17", color: "#ffffff" } as Happening,
  { kind: "log", tone: "system", text: "private" } as Happening,
];
const packet: ShowPacket = { type: "show", packetId: "p", id: "friend", events: toShow(out, { x: 50, y: 40 }), updatedAt: 1 };
const heard = parseMessage(serializeMessage(packet)) as ShowPacket;
check(heard?.events.map((e) => e.kind).join() === "cast,swing,bolt,burst,number", "spells, blows, shots, hits and numbers reach the friend, the private log does not", heard);
const shown = heard.events[0] as Extract<Happening, { kind: "cast" }>;
const swing = heard.events[1] as Extract<Happening, { kind: "swing" }>;
check(shown.art === art && shown.by === "friend" && swing.from?.x === 50 && swing.by === "friend", "each knows whose it is and where it starts", swing);
check(JSON.stringify(packet).length < 1200, "and the post stays small", JSON.stringify(packet).length);
const bad = parseMessage(JSON.stringify({ ...packet, events: [{ kind: "cast", art: "__proto__", x: 1, y: 1, angle: 0 }, { kind: "burst", x: 1e9, y: 1, size: 1 }, { kind: "ground", x: 1, y: 1, reach: 900, angle: 0, ms: 1 }, null, 7] })) as ShowPacket;
check(bad.events.length === 0, "nonsense from the public room is left out", bad.events);

// The dead are the same for everybody, also for who arrives later
const now = 1_000_000;
const mine = new Map<string, Rest>([["a", { at: now + 60_000, rare: false }], ["old", { at: now - 5, rare: false }]]);
const late = new Map<string, Rest>();
const skew = 7 * 60_000;
const off = learnGone(late, goneList(mine, now), now + skew);
check(off.join() === "a" && late.get("a")!.at - (now + skew) === 60_000, "who arrives learns who is dead and how long is left, even with a wrong clock", [...late]);
check(learnGone(late, [["a", 60_000, 0]], now + skew).length === 0, "hearing it twice changes nothing");

// Killed here while the friend still says it stands: it stays dead, and only a true return brings it back
const dead = new Map<string, Rest>([["rat", { at: now + 90_000, rare: false }]]);
check(isGhost(dead, "rat", now + 200) && isGhost(dead, "rat", now + 60_000), "a late word from the friend does not raise the dead");
check(!isGhost(dead, "rat", now + 89_000) && !isGhost(dead, "other", now), "one that came back over there a moment earlier is alive here too");

// A monster in the hands of a friend
const rat = { uid: "rat", templateId: "rat", x: 5, y: 5, hp: 18, maxHp: 18 };
const grown = takeScene([rat], [["rat", "rat", 6, 5, 20, 32, 0, 2]], () => false)[0];
check(grown.x === 6 && grown.hp === 20 && grown.maxHp === 32 && grown.pack === 2, "it stands, bleeds and is as strong as over there", grown);
const mineFirst = takeScene([{ ...rat, hp: 9, maxHp: 32, pack: 2 }], [["rat", "rat", 6, 5, 20, 32, 0, 2]], () => true)[0];
check(mineFirst.hp === 9 && mineFirst.x === 6, "my own fresh blow is not undone by older news", mineFirst);
const same = [rat];
check(takeScene(same, [["rat", "rat", 5, 5, 18, 18, 0, 1]], () => false) === same, "nothing new, nothing drawn again");
check(takeScene([], [["rat", "rat", 5, 5, 18, 18, 0, 1]], () => false).length === 1, "one that is missing here is put on the map");

// The light of a healer
const healer = { x: 0, y: 0 };
const mate = (id: string, hp: number, x = 2) => ({ id, name: id, vocation: "knight", branch: "guardian", hp, maxHp: 100, x, y: 0 }) as PartyMemberView;
const mates = [mate("me", 10, 0), mate("kina", 40), mate("whole", 100), mate("far", 5, 30), mate("dead", 0)];
const all = shareAid({ kind: "aid", art, share: 0.2, reach: 8 }, "me", healer, mates);
check(all.map(({ friend, amount }) => `${friend.id}${amount}`).join() === "kina20", "a heal of the light reaches the wounded near, by their own health", all);
check(shareAid({ kind: "aid", art, share: 0, reach: 8, gifts: [["ward", 4]] }, "me", healer, mates).map(({ friend }) => friend.id).join() === "kina,whole", "a shield covers everybody near who stands");
check(shareAid({ kind: "aid", art, share: 0.1, reach: 8, worst: true }, "me", healer, [mate("a", 80), mate("b", 30)]).map(({ friend }) => friend.id).join() === "b", "Lumen finds the most wounded friend");

// A spell on the friend one has chosen
const priest = { ...createInitialState("healer", true, "pt", "classic") };
priest.player = { ...priest.player, level: 20, mana: 900, maxMana: 900, x: 108, y: 66 };
const env = { lang: "pt" as const, random: () => 0.5, fell: (state: typeof priest) => state };
const kina = { id: "kina", name: "kina", x: 110, y: 66 };
const helped = cast(priest, "classic_00", 1000, env, undefined, kina);
const aid = helped.out.find((event) => event.kind === "aid") as Extract<Happening, { kind: "aid" }>;
check(helped.ok && aid?.to === "kina" && aid.share >= 0.1, "Lumen on a friend heals the friend and needs no monster", helped);
check(!cast(priest, "classic_00", 1000, env, undefined, { ...kina, x: 125 }).ok, "not from too far away");
const early = cast(helped.state, "classic_40", 1100, env, undefined, kina);
check(!early.ok && early.state.battle?.wantedFor?.id === "kina", "asked for between two turns it waits, and still goes to the friend", early.state.battle?.wantedFor);
const later = pulse(early.state, 1000 + BREATH + 50, env);
check(later.out.some((event) => event.kind === "aid" && event.to === "kina"), "and comes out with the turn");
check(giftOf(ARTS.guardian_00, "guardian") === null && giftOf(ARTS.vita, "guardian") === null && giftOf(ARTS.vita, "classic")?.heal === 0.24, "only healers can do it");
check(shareAid({ kind: "aid", art, share: 0.2, reach: 8, focus: "kina" }, "me", healer, mates)[0].amount === 30, "the chosen friend gets half as much again of what heals all");
const guard = trailArts("classic", 1);
check(guard.filter(({ power }) => power <= 0.5).length === 8 && guard.filter(({ fx }) => fx.shield || fx.guard || fx.aegis).length >= 4, "the trail of Protection is about defence", guard.map(({ name, power }) => `${name} ${power}`));
check(nextFriend(["a", "b"], null) === "a" && nextFriend(["a", "b"], "a") === "b" && nextFriend(["a", "b"], "b") === null, "one key goes through the friends");

// One monster, one owner
check(yieldsTo("b", "a") && !yieldsTo("a", "b"), "two who woke the same monster agree on who keeps it");

// Allies, burning ground and called-up monsters of a friend are seen for as long as news of them comes
const scene = parseMessage(JSON.stringify({ type: "scene", packetId: "s", id: "friend", foes: [["w1", "wolf", 10, 11, 30, 40, 0], ["w1~1", "rat", 12, 11, 5, 5, 0], ["x", "nobody", 1, 1, 1, 1, 0]], pets: [["p1", "wolf", 9, 9, 1]], zones: [[3, art.id, 8, 8, 4000]], updatedAt: 1 })) as ScenePacket;
check(scene.foes.length === 2, "an unknown monster is left out", scene.foes);
setScene(scene, now);
const seen = friendsScene(now + 100);
check(seen?.pets.length === 1 && seen.zones.length === 1 && seen.guests.map((m) => m.uid).join() === "w1~1", "the friend's allies, ground and called-up monsters are on this screen", seen);
check(friendsScene(now + 5000) === null, "and are gone when the friend falls silent");

// The same walk on every screen
await setWorldClock("x", (async () => ({ headers: { get: () => new Date(Date.now() + 300_000).toUTCString() } })) as unknown as typeof fetch);
check(Math.abs(worldNow() - Date.now() - 300_000) < 1500, "a computer five minutes behind follows the clock of the world", worldNow() - Date.now());

console.log(failed === 0 ? "\nAll shared world checks passed." : `\n${failed} failed.`);
process.exit(failed === 0 ? 0 : 1);
