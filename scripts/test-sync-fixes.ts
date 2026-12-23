import { EventEmitter } from "node:events";
import type { MqttClient } from "mqtt";
import { createInitialState } from "../src/game/helpers.ts";
import {
  createMqttTransport,
  parseMessage,
  reconnectDelayMs,
  type ConnectionStatus,
} from "../src/game/online/multiplayer.ts";
import { createCharacterProfile, switchCharacterProfile } from "../src/game/player/profiles.ts";
import { applyProfileById, deserializeQuests, saveGameProgress } from "../src/game/player/storage.ts";
import {
  bothConfirmed,
  confirmLocal,
  confirmRemote,
  openTrade,
  setLocalOffer,
  setRemoteOffer,
  type TradeOffer,
  type TradeSession,
} from "../src/game/online/trade.ts";
import type { GameState } from "../src/game/types.ts";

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

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// --- Trade: whatever order edits, confirms and cancels cross in, both sides complete or neither does.

type Wire =
  | { type: "offer"; offer: TradeOffer; rev: number }
  | { type: "confirm"; senderRev: number; receiverRev: number }
  | { type: "cancel" };

interface Side {
  session: TradeSession | null;
  done: string | null;
  inbox: Wire[];
}

function seededRandom(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function runTrade(seed: number): { ok: boolean; completed: boolean; aborted: boolean } {
  const random = seededRandom(seed);
  const sides: [Side, Side] = [
    { session: openTrade("t", "b", "B"), done: null, inbox: [] },
    { session: openTrade("t", "a", "A"), done: null, inbox: [] },
  ];
  const finish = (index: 0 | 1) => {
    const side = sides[index];
    if (!side.session || !bothConfirmed(side.session)) return;
    const { myOffer, theirOffer } = side.session;
    side.done = JSON.stringify(index === 0 ? [myOffer, theirOffer] : [theirOffer, myOffer]);
    side.session = null;
  };
  const deliver = (index: 0 | 1) => {
    const side = sides[index];
    const message = side.inbox.shift();
    if (!message || !side.session) return;
    if (message.type === "offer") {
      side.session = setRemoteOffer(side.session, message.offer, message.rev);
    } else if (message.type === "confirm") {
      side.session = confirmRemote(side.session, message.senderRev, message.receiverRev);
      finish(index);
    } else {
      if (!side.session.cancelling) sides[index === 0 ? 1 : 0].inbox.push({ type: "cancel" });
      side.session = null;
    }
  };
  for (let step = 0; step < 40; step += 1) {
    const index = random() < 0.5 ? 0 : 1;
    const side = sides[index];
    const other = sides[index === 0 ? 1 : 0];
    const roll = random();
    if (roll < 0.45 || !side.session) {
      deliver(index);
    } else if (roll < 0.65) {
      const offer = { stacks: [{ itemId: "gold_coin", qty: 1 + Math.floor(random() * 2) }] };
      const next = setLocalOffer(side.session, offer);
      if (next !== side.session) {
        side.session = next;
        other.inbox.push({ type: "offer", offer: next.myOffer, rev: next.myRev });
      }
    } else if (roll < 0.95) {
      if (side.session.myConfirmed || side.session.cancelling) continue;
      other.inbox.push({ type: "confirm", senderRev: side.session.myRev, receiverRev: side.session.theirRev });
      side.session = confirmLocal(side.session);
      finish(index);
    } else if (!side.session.cancelling) {
      other.inbox.push({ type: "cancel" });
      side.session = side.session.myConfirmed ? { ...side.session, cancelling: true } : null;
    }
  }
  while (sides[0].inbox.length + sides[1].inbox.length > 0) {
    deliver(0);
    deliver(1);
  }
  return {
    ok: sides[0].done === sides[1].done,
    completed: sides[0].done !== null,
    aborted: sides[0].done === null,
  };
}

let mismatches = 0;
let completed = 0;
let aborted = 0;
for (let seed = 1; seed <= 20000; seed += 1) {
  const result = runTrade(seed);
  if (!result.ok) mismatches += 1;
  if (result.completed) completed += 1;
  if (result.aborted) aborted += 1;
}
assert(mismatches === 0, "20000 random message orders never complete a trade on one side only", mismatches);
assert(completed > 1000 && aborted > 1000, "the simulation covers completed and aborted trades", { completed, aborted });

assert(
  parseMessage(JSON.stringify({ type: "trade_confirm", id: "p_b", tradeId: "t" })) === null,
  "a confirm that does not name the offers is rejected",
);
assert(
  parseMessage(JSON.stringify({ type: "trade_accept", id: "p_b", toId: "p_a", tradeId: "t" })) === null,
  "a trade with an older client never opens",
);

// --- Quests

const store = new Map<string, string>();
Object.defineProperty(globalThis, "localStorage", {
  value: {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => void store.set(key, String(value)),
    removeItem: (key: string) => void store.delete(key),
  },
  configurable: true,
});

const first = createCharacterProfile(createInitialState("knight", false, "pt", "guardian"), {
  name: "Um",
  vocation: "knight",
  branch: "guardian",
  lang: "pt",
});
const played: GameState = {
  ...first.state,
  quests: first.state.quests.map((quest, index) =>
    index === 0 ? { ...quest, progress: 2 } : index === 1 ? { ...quest, progress: quest.required, completed: true } : quest,
  ),
};
saveGameProgress(played);
const reloaded = applyProfileById(createInitialState("knight", true, "pt", "guardian"), played.profileId);
assert(reloaded?.quests[0].progress === 2, "quest progress survives a reload");
assert(reloaded?.quests[1].completed === true, "a completed quest stays completed after a reload");

const second = createCharacterProfile(played, { name: "Dois", vocation: "mage", branch: "elemental", lang: "pt" });
assert(second.state.quests.every((quest) => quest.progress === 0 && !quest.completed), "a new character starts with fresh quests");
const back = switchCharacterProfile(second.state, played.profileId, "pt");
assert(back.state.quests[1].completed && back.state.quests[0].progress === 2, "switching characters restores each one's quests");
assert(deserializeQuests(undefined).every((quest) => !quest.completed), "saves from before this change load fresh quests");
const tampered = deserializeQuests([{ id: "q_caves", progress: 99, completed: false }]);
assert(tampered[1].progress < tampered[1].required, "an unfinished quest never loads at its goal");

// --- Reconnection

class FakeClient extends EventEmitter {
  connected = true;
  subscribe(_topic: string, _options: unknown, done: (error?: Error) => void) {
    queueMicrotask(() => done());
  }
  publish() {}
  end() {
    this.connected = false;
  }
  drop() {
    this.connected = false;
    this.emit("close");
  }
}

const clients: FakeClient[] = [];
let failures = 0;
let attempts = 0;
const statuses: ConnectionStatus[] = [];
const transport = createMqttTransport("p_test", {
  connectBroker: async () => {
    attempts += 1;
    if (failures > 0) {
      failures -= 1;
      throw new Error("broker down");
    }
    const client = new FakeClient();
    clients.push(client);
    return client as unknown as MqttClient;
  },
  retryDelayMs: () => 5,
});
transport.onStatus((status) => statuses.push(status));
const chat = { type: "chat", packetId: "c", id: "a", name: "A", text: "oi", x: 1, y: 1, updatedAt: 1 } as const;

await transport.connect("sala");
assert(statuses.at(-1) === "online" && transport.publish(chat), "the room connects and publishes");
failures = 4;
clients[0].drop();
assert(statuses.at(-1) === "offline" && !transport.publish(chat), "a dropped room reports that it could not publish");
await sleep(80);
assert(statuses.at(-1) === "online" && clients.length === 2, "the room comes back by itself after failed retries", statuses);
clients[1].drop();
transport.disconnect();
const attemptsAtDisconnect = attempts;
await sleep(40);
assert(attempts === attemptsAtDisconnect, "going offline on purpose stops the retries");

failures = 3;
await transport.connect("sala").catch(() => {});
await sleep(40);
assert(statuses.at(-1) === "online", "a failed first connection is retried too");
transport.disconnect();
assert(reconnectDelayMs(0) === 1000 && reconnectDelayMs(20) === 30000, "retry delay grows up to 30s");

if (failed > 0) {
  console.error(`\n${failed} sync tests failed`);
  process.exit(1);
}
console.log("\nAll sync tests passed");
