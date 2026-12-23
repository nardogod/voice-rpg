import { canCarry, carriedWeight, maxCap } from "../player/capacity";
import { addGoldValue, goldFromStacks, isCoinItem, spendGoldValue } from "../player/coins";
import { ITEMS } from "../content/data";
import { addInventoryItem, inventoryQty, removeInventoryItem } from "../helpers";
import type { ItemDef, PlayerState } from "../types";

export interface TradeStack {
  itemId: string;
  qty: number;
}

export interface TradeOffer {
  stacks: TradeStack[];
}

export interface TradeSession {
  tradeId: string;
  partnerId: string;
  partnerName: string;
  myOffer: TradeOffer;
  theirOffer: TradeOffer;
  myConfirmed: boolean;
  theirConfirmed: boolean;
  /** Bumped on every edit, so a confirm names the exact offers it agreed to. */
  myRev: number;
  theirRev: number;
  /** Cancel asked after confirming: wait for the partner, who may have completed already. */
  cancelling: boolean;
  status: "pending" | "open" | "cancelled" | "completed";
}

export function emptyOffer(): TradeOffer {
  return { stacks: [] };
}

export function normalizeOffer(offer: TradeOffer): TradeOffer {
  const merged = new Map<string, number>();
  for (const stack of offer.stacks) {
    const qty = Math.max(0, Math.floor(stack.qty));
    if (!stack.itemId || qty <= 0 || !ITEMS[stack.itemId]) continue;
    merged.set(stack.itemId, (merged.get(stack.itemId) ?? 0) + qty);
  }
  return {
    stacks: [...merged.entries()]
      .map(([itemId, qty]) => ({ itemId, qty }))
      .sort((a, b) => a.itemId.localeCompare(b.itemId)),
  };
}

export function offersEqual(a: TradeOffer, b: TradeOffer): boolean {
  const left = normalizeOffer(a).stacks;
  const right = normalizeOffer(b).stacks;
  if (left.length !== right.length) return false;
  return left.every((stack, index) => stack.itemId === right[index]?.itemId && stack.qty === right[index]?.qty);
}

export function openTrade(tradeId: string, partnerId: string, partnerName: string): TradeSession {
  return {
    tradeId,
    partnerId,
    partnerName,
    myOffer: emptyOffer(),
    theirOffer: emptyOffer(),
    myConfirmed: false,
    theirConfirmed: false,
    myRev: 0,
    theirRev: 0,
    cancelling: false,
    status: "open",
  };
}

export function pendingTrade(tradeId: string, partnerId: string, partnerName: string): TradeSession {
  return { ...openTrade(tradeId, partnerId, partnerName), status: "pending" };
}

/** A confirmed offer is locked: the partner may already be completing the trade with it. */
export function setLocalOffer(session: TradeSession, offer: TradeOffer): TradeSession {
  if (session.myConfirmed || session.cancelling) return session;
  const next = normalizeOffer(offer);
  if (offersEqual(session.myOffer, next)) return session;
  return {
    ...session,
    myOffer: next,
    myRev: session.myRev + 1,
    myConfirmed: false,
    theirConfirmed: false,
  };
}

export function setRemoteOffer(session: TradeSession, offer: TradeOffer, rev: number): TradeSession {
  if (rev <= session.theirRev) return session;
  return {
    ...session,
    theirOffer: normalizeOffer(offer),
    theirRev: rev,
    myConfirmed: false,
    theirConfirmed: false,
  };
}

/** After asking to cancel, a new confirm could cross the partner's exit and complete one side only. */
export function confirmLocal(session: TradeSession): TradeSession {
  if (session.cancelling) return session;
  return { ...session, myConfirmed: true };
}

/** `senderRev` / `receiverRev` are the offer revisions the partner saw when confirming. */
export function confirmRemote(session: TradeSession, senderRev: number, receiverRev: number): TradeSession {
  if (senderRev !== session.theirRev || receiverRev !== session.myRev) return session;
  return { ...session, theirConfirmed: true };
}

export function cancelTrade(session: TradeSession): TradeSession {
  return {
    ...session,
    myConfirmed: false,
    theirConfirmed: false,
    status: "cancelled",
  };
}

export function playerOwnsOffer(player: PlayerState, offer: TradeOffer): boolean {
  return normalizeOffer(offer).stacks.every((stack) => inventoryQty(player.inventory, stack.itemId) >= stack.qty);
}

export function canReceiveOffer(player: PlayerState, giving: TradeOffer, receiving: TradeOffer): boolean {
  if (!playerOwnsOffer(player, giving)) return false;
  const afterGive = applyOfferRemoval(player, giving);
  if (!afterGive) return false;
  let next = afterGive;
  for (const stack of normalizeOffer(receiving).stacks) {
    const item = ITEMS[stack.itemId];
    if (!item) return false;
    if (isCoinItem(item)) {
      next = addGoldValue(next, coinGoldValue(item, stack.qty));
      continue;
    }
    if (!canCarry(next, item, stack.qty)) return false;
    next = {
      ...next,
      inventory: addInventoryItem(next.inventory, item, stack.qty),
    };
  }
  return carriedWeight(next) <= maxCap(next) + 1e-9;
}

function coinGoldValue(item: ItemDef, qty: number): number {
  if (item.id === "crystal_coin") return qty * 10000;
  if (item.id === "platinum_coin") return qty * 100;
  return qty;
}

function applyOfferRemoval(player: PlayerState, offer: TradeOffer): PlayerState | null {
  let next = player;
  for (const stack of normalizeOffer(offer).stacks) {
    const item = ITEMS[stack.itemId];
    if (!item) return null;
    if (isCoinItem(item)) {
      const spent = spendGoldValue(next, coinGoldValue(item, stack.qty));
      if (!spent) return null;
      next = spent;
      continue;
    }
    if (inventoryQty(next.inventory, stack.itemId) < stack.qty) return null;
    next = {
      ...next,
      inventory: removeInventoryItem(next.inventory, stack.itemId, stack.qty),
      gold: goldFromStacks(removeInventoryItem(next.inventory, stack.itemId, stack.qty)),
    };
  }
  return next;
}

export function executeTradeSwap(
  player: PlayerState,
  giving: TradeOffer,
  receiving: TradeOffer,
): { ok: true; player: PlayerState } | { ok: false; reason: "missing" | "cap" } {
  if (!playerOwnsOffer(player, giving)) return { ok: false, reason: "missing" };
  if (!canReceiveOffer(player, giving, receiving)) return { ok: false, reason: "cap" };
  const removed = applyOfferRemoval(player, giving);
  if (!removed) return { ok: false, reason: "missing" };
  let next = removed;
  for (const stack of normalizeOffer(receiving).stacks) {
    const item = ITEMS[stack.itemId];
    if (!item) return { ok: false, reason: "missing" };
    if (isCoinItem(item)) {
      next = addGoldValue(next, coinGoldValue(item, stack.qty));
    } else {
      next = {
        ...next,
        inventory: addInventoryItem(next.inventory, item, stack.qty),
        gold: goldFromStacks(addInventoryItem(next.inventory, item, stack.qty)),
      };
    }
  }
  return { ok: true, player: next };
}

export function bothConfirmed(session: TradeSession): boolean {
  return session.status === "open" && session.myConfirmed && session.theirConfirmed;
}

export function addOfferStack(offer: TradeOffer, itemId: string, qty: number, ownedQty: number): TradeOffer {
  const current = normalizeOffer(offer).stacks.find((stack) => stack.itemId === itemId)?.qty ?? 0;
  const nextQty = Math.max(0, Math.min(ownedQty, current + qty));
  const stacks = normalizeOffer(offer).stacks.filter((stack) => stack.itemId !== itemId);
  if (nextQty > 0) stacks.push({ itemId, qty: nextQty });
  return normalizeOffer({ stacks });
}
