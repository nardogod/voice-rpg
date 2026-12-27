import { ARTS } from "../src/game/battle/arts.ts";
import type { Happening } from "../src/game/battle/engine.ts";
import { parseMessage, serializeMessage } from "../src/game/online/multiplayer.ts";
import { friendsScene, goneList, learnGone, setScene, setWorldClock, toShow, worldNow, yieldsTo, type Rest, type ScenePacket, type ShowPacket } from "../src/game/online/sharedWorld.ts";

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
const cast = heard.events[0] as Extract<Happening, { kind: "cast" }>;
const swing = heard.events[1] as Extract<Happening, { kind: "swing" }>;
check(cast.art === art && cast.by === "friend" && swing.from?.x === 50 && swing.by === "friend", "each knows whose it is and where it starts", swing);
check(JSON.stringify(packet).length < 1200, "and the post stays small", JSON.stringify(packet).length);
const bad = parseMessage(JSON.stringify({ ...packet, events: [{ kind: "cast", art: "__proto__", x: 1, y: 1, angle: 0 }, { kind: "burst", x: 1e9, y: 1, size: 1 }, { kind: "ground", x: 1, y: 1, reach: 900, angle: 0, ms: 1 }, null, 7] })) as ShowPacket;
check(bad.events.length === 0, "nonsense from the public room is left out", bad.events);

// The dead are the same for everybody, also for who arrives later
const now = 1_000_000;
const mine = new Map<string, Rest>([["a", { at: now + 60_000, rare: false }], ["old", { at: now - 5, rare: false }]]);
const late = new Map<string, Rest>();
const skew = 7 * 60_000;
const off = learnGone(late, goneList(mine, now), now + skew, () => false);
check(off.join() === "a" && late.get("a")!.at - (now + skew) === 60_000, "who arrives learns who is dead and how long is left, even with a wrong clock", [...late]);
check(learnGone(late, [["a", 60_000, 0]], now + skew, () => false).length === 0, "hearing it twice changes nothing");
check(learnGone(new Map(), [["b", 60_000, 0]], now, () => true).length === 0, "a monster in a fight here is not taken away");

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
