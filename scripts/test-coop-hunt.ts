import { applyRemoteMonsterHit, finishAfter, heardNow, newsOf, parseMessage, pruneStalePeers, serializeMessage, type MonsterHitPacket } from "../src/game/online/multiplayer.ts";
import { acceptPartyInvite, applyPartyRoster, emptyPartyState, findMemberByName, inviteToParty, receivePartyInvite } from "../src/game/online/party.ts";
import type { MapMonster } from "../src/game/types.ts";

let failed = 0;
const check = (ok: boolean, name: string, got?: unknown) => { if (!ok) failed += 1; console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : ` (${JSON.stringify(got)})`}`); };

// Two clients around one monster, with the post in between
const wolf = (hp = 100): MapMonster => ({ uid: "w", templateId: "wolf", x: 5, y: 5, hp, maxHp: 100, pack: 2 });
class Client {
  monsters = [wolf()];
  told = this.monsters;
  inbox: MonsterHitPacket[] = [];
  sent = 0;
  friend!: Client;
  constructor(readonly id: string) {}
  get hp() { return this.monsters[0].hp; }
  strike(much: number) { this.monsters = this.monsters.map((monster) => ({ ...monster, hp: Math.max(0, monster.hp - much) })); }
  tell() {
    for (const { after, damage } of newsOf(this.told, this.monsters)) {
      this.sent += 1;
      this.friend.inbox.push({ type: "monster_hit", packetId: `${this.id}${this.sent}`, id: "x", attackerId: this.id, uid: "w", damage, hp: after!.hp, pack: after!.pack, x: 5, y: 5, updatedAt: 0 });
    }
    this.told = this.monsters;
  }
  hear() {
    for (const hit of this.inbox.splice(0)) { this.monsters = applyRemoteMonsterHit(this.monsters, hit); this.told = applyRemoteMonsterHit(this.told, hit); }
  }
}
const pair = () => { const [a, b] = [new Client("a"), new Client("b")]; a.friend = b; b.friend = a; return [a, b]; };
{
  const [a, b] = pair();
  a.strike(10);
  for (let i = 0; i < 40; i += 1) { a.tell(); b.hear(); b.tell(); a.hear(); }
  check(a.hp === 90 && b.hp === 90 && a.sent === 1 && b.sent === 0, "one blow is told once and never comes back as an echo", [a.hp, b.hp, a.sent, b.sent]);
}
{
  const [a, b] = pair();
  for (const [mine, theirs] of [[7, 0], [5, 9], [0, 12], [11, 3]]) { a.strike(mine); b.strike(theirs); a.tell(); b.tell(); a.hear(); b.hear(); }
  for (let i = 0; i < 5; i += 1) { a.tell(); b.tell(); a.hear(); b.hear(); }
  check(a.hp === 100 - 47 && b.hp === a.hp, "blows that cross add up to the same health on both sides", [a.hp, b.hp]);
}
{
  const [a, b] = pair();
  a.monsters = a.told = b.monsters = b.told = [wolf(50)];
  a.strike(30); b.strike(35);
  a.tell(); b.tell(); a.hear(); b.hear();
  check(a.hp === 0 && b.hp === 0, "crossed blows can leave it at zero with nobody the last");
  const waits = ["a", "b"].map((id) => finishAfter(["b", "a"], id));
  check(waits[0] !== null && waits[1] !== null && waits[1]! - waits[0]! >= 1000 && finishAfter(["a", "b"], "c") === null, "then one of the two finishes it, the other only if that one is gone", waits);
}

// Asking somebody in particular
const people = [{ id: "near", name: "Cavaleiro" }, { id: "far", name: "cavaleiro" }, { id: "joao", name: "João" }];
check(findMemberByName(people, "Cavaleiro")?.id === "near" && findMemberByName(people, "joao")?.id === "joao", "of two with one name the nearest, and accents do not matter");
const online = ["a", "b", "c", "d", "e"];
const ask = (from: string, to: string, members: string[]) => ({ fromId: from, fromName: from, toId: to, memberIds: members });
const host = { memberIds: ["a", "c"], pendingInvite: null };
check(inviteToParty(host, ask("a", "b", host.memberIds), online).ok, "somebody in a group can bring a third");
const third = acceptPartyInvite(receivePartyInvite(emptyPartyState(), ask("a", "b", host.memberIds), "b"), "b");
check([...third.memberIds].sort().join() === "a,b,c", "and the third knows all of them", third);
const both = applyPartyRoster([...["a", "c"], ...["a", "b"]], "a");
check(both.memberIds.length === 3, "two who accept at once both stay");
check(inviteToParty({ memberIds: ["a", "b"], pendingInvite: null }, ask("a", "b", ["a", "b"]), online).ok, "whoever reloaded the page can be asked again");
check(receivePartyInvite({ memberIds: ["a", "b"], pendingInvite: null }, ask("a", "b", []), "b").pendingInvite !== null, "and can ask again");
check(!inviteToParty({ memberIds: ["a", "b", "c", "d"], pendingInvite: null }, ask("a", "e", []), online).ok, "four is still the limit");
const back = parseMessage(serializeMessage({ type: "party_invite", packetId: "p", id: "a", fromName: "Lia", toId: "b", memberIds: ["a", "c"], updatedAt: 1 }));
check(back?.type === "party_invite" && back.memberIds?.join() === "a,c", "the invitation carries the group", back);

// A computer whose clock is wrong
const hour = 3_600_000;
check(Object.keys(pruneStalePeers({ a: heardNow({ updatedAt: 0 }, 5 * hour), b: heardNow({ updatedAt: 9 * hour }, 5 * hour) }, 5 * hour + 4000)).length === 2, "a friend whose clock is hours off stays on the list");
check(Object.keys(pruneStalePeers({ a: heardNow({ updatedAt: 9 * hour }, 5 * hour) }, 5 * hour + 16_000)).length === 0, "and leaves it once nothing more is heard");

if (failed > 0) { console.error(`${failed} coop hunt test(s) failed`); process.exit(1); }
console.log("All coop hunt tests passed");
