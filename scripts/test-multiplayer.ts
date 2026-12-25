import { parseCommand, type ParseContext } from "../src/game/voice/parser.ts";
import { createInitialState } from "../src/game/helpers.ts";
import {
  applyRemoteMonsterHit,
  applySharedXp,
  inviteUrlForWorld,
  normalizeWorldSlug,
  parseMessage,
  peerToPlayerState,
  presenceFromPlayer,
  pruneStalePeers,
  serializeMessage,
  shouldAwardSharedXp,
  worldTopic,
} from "../src/game/online/multiplayer.ts";
import { decodeSaveCode, encodeSaveCode } from "../src/game/player/saveCode.ts";
import type { AccountSave } from "../src/game/player/storage.ts";

let failed = 0;

function assert(ok: boolean, describe: string, detail?: unknown) {
  if (ok) {
    console.log(`PASS  ${describe}`);
    return;
  }
  failed += 1;
  console.error(`FAIL  ${describe}`);
  if (detail !== undefined) console.error("      got:", JSON.stringify(detail));
}

assert(normalizeWorldSlug("Amigos Nardo!") === "amigos-nardo", "room slug strips punctuation and spaces");
assert(normalizeWorldSlug("Mundo 1") === "mundo-1", "room slug keeps default-style names");
assert(normalizeWorldSlug("???") === "mundo-1", "empty room slug falls back to mundo-1");
assert(worldTopic("Amigos Nardo") === "nardogod-voice-rpg/v4/amigos-nardo/events", "world topic uses the namespace prefix");
assert(
  inviteUrlForWorld("amigos-nardo", {
    hostname: "nardogod.github.io",
    origin: "https://nardogod.github.io",
    pathname: "/voice-rpg/",
  }) === "https://nardogod.github.io/voice-rpg/?mundo=amigos-nardo",
  "invite URL uses the GitHub Pages world link",
);

const knight = createInitialState("knight", true, "pt", "guardian");
const presence = presenceFromPlayer(knight.player, { id: "p_a", name: "Nardo" }, 1000);
const roundTrip = parseMessage(serializeMessage(presence));
assert(roundTrip?.type === "presence" && roundTrip.x === knight.player.x && roundTrip.name === "Nardo", "presence packets round-trip");
const laterPresence = presenceFromPlayer({ ...knight.player, x: knight.player.x + 1 }, { id: "p_a", name: "Nardo" }, 1400);
assert(laterPresence.packetId !== presence.packetId, "later presence packets get a fresh packet id");
const heroine = parseMessage(serializeMessage(presenceFromPlayer({ ...knight.player, girl: true }, { id: "p_b", name: "Bia" }, 1000)));
assert(heroine?.type === "presence" && heroine.girl === true && roundTrip?.type === "presence" && !roundTrip.girl, "friends see who chose a girl");
const absent = parseMessage(serializeMessage(presenceFromPlayer(knight.player, { id: "p_b", name: "Bia", afk: true }, 1000)));
assert(absent?.type === "presence" && absent.afk === true && peerToPlayerState(absent).afk === true && roundTrip?.type === "presence" && !roundTrip.afk, "friends see who is away in an AFK dungeon");
const spark = { type: "fx" as const, packetId: "f1", id: "f1", attackerId: "p_b", fromX: 40, fromY: 54, toX: 41, toY: 54, kind: "fire_burst" as const, damage: 0, power: 3, updatedAt: 1000 };
const seenFx = parseMessage(serializeMessage(spark));
assert(seenFx?.type === "fx" && seenFx.toX === 41 && seenFx.toY === 54 && seenFx.power === 3, "a friend's spell shows in every region, at its own size", seenFx);
const oldFx = parseMessage(JSON.stringify({ ...spark, power: undefined }));
assert(oldFx?.type === "fx" && oldFx.power === 0, "effects from an older version still work");
assert(parseMessage("{nope") === null, "invalid JSON is rejected");
assert(parseMessage(JSON.stringify({ type: "presence", id: "x" })) === null, "incomplete presence packets are rejected");

const chat = parseMessage(
  serializeMessage({
    type: "chat",
    packetId: "chat-1",
    id: "p_a",
    name: "Nardo",
    text: "ola amigos",
    x: 5,
    y: 8,
    updatedAt: 2000,
  }),
);
assert(chat?.type === "chat" && chat.text === "ola amigos" && chat.id === "p_a", "chat packets round-trip with the speaker id");

const peers = pruneStalePeers(
  {
    fresh: { ...presence, id: "fresh", updatedAt: 10_000 },
    stale: { ...presence, id: "stale", updatedAt: 1_000 },
  },
  16_000,
  15_000,
);
assert(Boolean(peers.fresh) && !peers.stale, "stale peers are pruned after 15s");

assert(
  shouldAwardSharedXp({
    localId: "p_b",
    localX: 10,
    localY: 7,
    monsterX: 10,
    monsterY: 7,
    killerId: "p_a",
    contributors: ["p_a", "p_b"],
  }),
  "damage contributors earn shared XP",
);
assert(
  shouldAwardSharedXp({
    localId: "p_c",
    localX: 11,
    localY: 7,
    monsterX: 10,
    monsterY: 7,
    killerId: "p_a",
    contributors: ["p_a"],
  }),
  "nearby friends earn shared XP",
);
assert(
  !shouldAwardSharedXp({
    localId: "p_a",
    localX: 10,
    localY: 7,
    monsterX: 10,
    monsterY: 7,
    killerId: "p_a",
    contributors: ["p_a"],
  }),
  "the killer does not receive a second shared XP grant",
);
assert(
  !shouldAwardSharedXp({
    localId: "p_far",
    localX: 1,
    localY: 1,
    monsterX: 16,
    monsterY: 8,
    killerId: "p_a",
    contributors: ["p_a"],
  }),
  "distant players without damage credit get no shared XP",
);

const leveled = applySharedXp({ ...knight.player, xp: 40, nextXp: 50 }, 20);
assert(leveled.player.level === 2 && leveled.leveledUp, "shared XP can level a nearby friend");

const hit = applyRemoteMonsterHit(knight.monsters, {
  type: "monster_hit",
  id: "h1",
  attackerId: "p_a",
  uid: "m1",
  packetId: "hit-1",
  damage: 4,
  hp: knight.monsters[0].hp - 4,
  x: knight.monsters[0].x,
  y: knight.monsters[0].y,
  updatedAt: 3000,
});
assert(hit[0].hp === knight.monsters[0].hp - 4, "remote monster hits lower shared HP");

const ctx: ParseContext = {
  lang: "pt",
  vocation: "knight",
  branch: "guardian",
  inventory: knight.player.inventory,
};
const chatCmd = parseCommand("chat ola amigos", ctx);
assert(chatCmd?.type === "world_chat" && chatCmd.message === "ola amigos", "chat command keeps the spoken message");
const falarCmd = parseCommand("falar vamos caçar", ctx);
assert(falarCmd?.type === "world_chat" && falarCmd.message === "vamos caçar", "falar command starts world chat");
const dizerCmd = parseCommand("dizer bom dia", ctx);
assert(dizerCmd?.type === "world_chat" && dizerCmd.message === "bom dia", "dizer command starts world chat");

const account: AccountSave = {
  version: 2,
  accountName: "Conta Local",
  activeProfileId: "default",
  profiles: [
    {
      id: "default",
      name: "Nardo",
      vocation: "knight",
      branch: "guardian",
      level: 3,
      xp: 10,
      hp: 40,
      mana: 12,
      inventory: [{ id: "gold_coin", qty: 20 }],
      equipment: {
        head: "leather_helmet",
        armor: "leather_armor",
        legs: "leather_legs",
        boots: "leather_boots",
        weapon: "club",
        shield: "wooden_shield",
        ring: null,
      },
      gold: 20,
      depot: [],
      hunt: null,
      huntReport: null,
      gravestones: [],
    },
  ],
};
const decoded = decodeSaveCode(encodeSaveCode(account));
assert(decoded?.profiles[0]?.name === "Nardo" && decoded.profiles[0]?.level === 3, "save codes round-trip through base64");
assert(decodeSaveCode("not-a-save") === null, "invalid save codes are rejected");

if (failed > 0) {
  console.error(`\n${failed} multiplayer tests failed`);
  process.exit(1);
}
console.log("\nAll multiplayer tests passed");
