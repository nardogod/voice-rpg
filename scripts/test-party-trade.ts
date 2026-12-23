import { partySpell } from "../src/game/content/partySpells.ts";
import { createInitialState } from "../src/game/helpers.ts";
import { parseCommand, type ParseContext } from "../src/game/voice/parser.ts";
import {
  acceptPartyInvite,
  emptyPartyState,
  inviteToParty,
  leaveParty,
  nearbyPartyCount,
  partyXpWithBonus,
  receivePartyInvite,
} from "../src/game/online/party.ts";
import {
  applyHealToPlayer,
  canCastExetaRes,
  canCastExuraSio,
  exuraSioHealAmount,
  selectSioTarget,
  shouldSkipCounterattack,
  tryCastExetaRes,
  planAid,
} from "../src/game/combat/coop.ts";
import {
  addOfferStack,
  bothConfirmed,
  cancelTrade,
  canReceiveOffer,
  confirmLocal,
  confirmRemote,
  executeTradeSwap,
  openTrade,
  setLocalOffer,
  setRemoteOffer,
} from "../src/game/online/trade.ts";
import { parseMessage, serializeMessage } from "../src/game/online/multiplayer.ts";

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

const healer = createInitialState("healer", true, "pt", "classic");
const naturalist = createInitialState("healer", true, "pt", "naturalist");
const guardian = createInitialState("knight", true, "pt", "guardian");
const mage = createInitialState("mage", true, "pt", "elemental");

let party = emptyPartyState();
const invited = inviteToParty(
  party,
  { fromId: "p_a", fromName: "Lia", toId: "p_b" },
  ["p_b"],
);
assert(invited.ok, "party invite succeeds for an online friend");
party = receivePartyInvite(emptyPartyState(), { fromId: "p_a", fromName: "Lia", toId: "p_b" }, "p_b");
assert(party.pendingInvite?.fromId === "p_a", "recipient stores the pending party invite");
const accepted = acceptPartyInvite(party, "p_b");
assert(accepted.memberIds.includes("p_a") && accepted.memberIds.includes("p_b"), "accepting a party invite joins both players");
const left = leaveParty(accepted.party, "p_b", "p_a");
assert(left.memberIds.length === 0, "leaving a two-player party dissolves the group");

assert(partyXpWithBonus(100, 2) === 115, "party XP bonus adds 15% when two members fight together");
assert(partyXpWithBonus(100, 1) === 100, "solo party credit keeps the base XP");
assert(
  nearbyPartyCount({ id: "p_a", x: 5, y: 8 }, [{ id: "p_b", x: 6, y: 8 }], { x: 7, y: 8 }) === 2,
  "nearby party count includes both fighters",
);

assert(canCastExuraSio(healer.player) && canCastExuraSio(naturalist.player), "classic and naturalist healers can cast Exura Sio");
assert(!canCastExuraSio(guardian.player), "guardian cannot cast Exura Sio");
assert(exuraSioHealAmount(healer.player, 1) > exuraSioHealAmount(naturalist.player, 1), "classic Exura Sio heals more than naturalist");
const wounded = { ...guardian.player, hp: 10 };
const nardo = { id: "p_b", name: "Nardo", vocation: "knight" as const, branch: "guardian" as const, hp: 10, maxHp: wounded.maxHp, x: healer.player.x, y: healer.player.y };
const sio = planAid(healer.player, "p_a", "Lia", [nardo], partySpell("exura_sio")!, 0, 0, "Nardo");
assert(sio.ok && sio.player.mana === healer.player.mana - 10, "Exura Sio spends 10 MP");
assert(sio.ok && sio.targets[0].id === "p_b", "Exura Sio can target a named party member");
const autoTarget = selectSioTarget(
  { id: "p_a", x: 5, y: 8 },
  [
    { id: "p_b", name: "Nardo", vocation: "knight", branch: "guardian", hp: 8, maxHp: 36, x: 5, y: 8 },
    { id: "p_c", name: "Mira", vocation: "mage", branch: "elemental", hp: 18, maxHp: 20, x: 6, y: 8 },
  ],
);
assert(autoTarget?.id === "p_b", "Exura Sio auto-targets the lowest-HP nearby party member");
const healed = applyHealToPlayer(wounded, 12);
assert(healed.player.hp === 22 && healed.healed === 12, "party heal raises the target HP");
const noMana = planAid({ ...healer.player, mana: 3 }, "p_a", "Lia", [nardo], partySpell("exura_sio")!, 0, 0);
assert(!noMana.ok && noMana.reason === "mana", "Exura Sio fails without enough MP");

assert(canCastExetaRes(guardian.player), "guardian can cast Exeta Res");
assert(!canCastExetaRes(mage.player), "mage cannot cast Exeta Res");
const tauntCast = tryCastExetaRes(guardian.player, 10_000, 0);
assert(tauntCast.ok && tauntCast.player.mana === guardian.player.mana - 8, "Exeta Res spends 8 MP");
const cooldown = tryCastExetaRes(guardian.player, 11_000, 10_000);
assert(!cooldown.ok && cooldown.reason === "cooldown", "Exeta Res respects the short cooldown");
assert(
  shouldSkipCounterattack("p_mage", guardian.monsters[0], [
    { guardianId: "p_guard", x: guardian.monsters[0].x, y: guardian.monsters[0].y, turnsLeft: 3, radius: 5 },
  ]),
  "taunted monsters skip counterattacks against non-guardian party members",
);
assert(
  !shouldSkipCounterattack("p_guard", guardian.monsters[0], [
    { guardianId: "p_guard", x: guardian.monsters[0].x, y: guardian.monsters[0].y, turnsLeft: 3, radius: 5 },
  ]),
  "the taunting guardian still tanks the counterattack",
);

let trade = openTrade("t1", "p_b", "Nardo");
trade = setLocalOffer(trade, { stacks: [{ itemId: "gold_coin", qty: 5 }] });
trade = confirmLocal(trade);
trade = confirmRemote(trade, trade.theirRev, trade.myRev);
assert(bothConfirmed(trade), "both confirms arm the trade");
assert(
  setLocalOffer(trade, addOfferStack(trade.myOffer, "gold_coin", 1, 20)) === trade,
  "a confirmed offer is locked against local edits",
);
trade = setRemoteOffer(trade, { stacks: [{ itemId: "health_potion", qty: 1 }] }, trade.theirRev + 1);
assert(!trade.myConfirmed && !trade.theirConfirmed, "a new offer from the partner resets both confirmations");
const swapped = executeTradeSwap(healer.player, { stacks: [{ itemId: "gold_coin", qty: 5 }] }, { stacks: [{ itemId: "health_potion", qty: 1 }] });
assert(swapped.ok && swapped.player.gold === healer.player.gold - 5, "atomic swap removes offered gold");
assert(swapped.ok && swapped.player.inventory.some((entry) => entry.item.id === "health_potion" && entry.qty >= 2), "atomic swap adds the received potion");
const cancelled = cancelTrade(trade);
assert(cancelled.status === "cancelled" && healer.player.gold === 20, "cancel leaves inventory untouched");
const overweight = {
  ...mage.player,
  inventory: mage.player.inventory,
};
assert(
  canReceiveOffer(overweight, { stacks: [] }, { stacks: [{ itemId: "health_potion", qty: 1 }] }),
  "a light incoming offer fits starting Cap",
);

const healPacket = parseMessage(
  serializeMessage({
    type: "party_heal",
    packetId: "h1",
    id: "p_a",
    healerName: "Lia",
    targetId: "p_b",
    amount: 18,
    x: 5,
    y: 8,
    updatedAt: 1,
  }),
);
assert(healPacket?.type === "party_heal" && healPacket.amount === 18, "party heal packets round-trip");

const healerCtx: ParseContext = {
  lang: "pt",
  vocation: "healer",
  branch: "classic",
  inventory: healer.player.inventory,
};
const guardianCtx: ParseContext = {
  lang: "pt",
  vocation: "knight",
  branch: "guardian",
  inventory: guardian.player.inventory,
};
assert(parseCommand("exura sio", healerCtx)?.type === "exura_sio", "exura sio parses as party heal");
assert(parseCommand("exura sio Nardo", healerCtx)?.type === "exura_sio" && (parseCommand("exura sio Nardo", healerCtx) as { name?: string }).name === "Nardo", "exura sio keeps the target name");
assert(parseCommand("curar amigo", healerCtx)?.type === "exura_sio", "curar amigo parses as party heal");
assert(parseCommand("curar Nardo", healerCtx)?.type === "exura_sio", "curar nome parses as party heal");
assert(parseCommand("exeta res", guardianCtx)?.type === "exeta_res", "exeta res parses as taunt");
assert(parseCommand("provocar", guardianCtx)?.type === "exeta_res", "provocar parses as taunt");
assert(parseCommand("convidar grupo Nardo", healerCtx)?.type === "party_invite", "convidar grupo parses the invite");
assert(parseCommand("party Nardo", healerCtx)?.type === "party_invite", "party name parses the invite");
assert(parseCommand("aceitar grupo", healerCtx)?.type === "party_accept", "aceitar grupo accepts the invite");
assert(parseCommand("trocar com Nardo", healerCtx)?.type === "trade_request", "trocar com parses a trade request");
assert(parseCommand("curar", healerCtx)?.type === "spell", "plain curar still casts the self heal");

if (failed > 0) {
  console.error(`\n${failed} party/trade tests failed`);
  process.exit(1);
}
console.log("\nAll party/trade tests passed");
