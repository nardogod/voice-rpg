import { chebyshev } from "../combat/combat";
import type { BranchId, PlayerState, VocationId } from "../types";

export const PARTY_XP_BONUS = 0.15;
export const PARTY_NEAR_RADIUS = 6;
export const PARTY_MAX_MEMBERS = 4;

export interface PartyMemberView {
  id: string;
  name: string;
  vocation: VocationId;
  branch: BranchId;
  hp: number;
  maxHp: number;
  x: number;
  y: number;
}

export interface PartyInvite {
  /** Who was already in the group. */
  memberIds?: string[];
  fromId: string;
  fromName: string;
  toId: string;
}

export interface PartyState {
  memberIds: string[];
  pendingInvite: PartyInvite | null;
}

export function emptyPartyState(): PartyState {
  return { memberIds: [], pendingInvite: null };
}

export function isInParty(party: PartyState, playerId: string): boolean {
  return party.memberIds.includes(playerId);
}

export function findMemberByName<T extends { id: string; name: string }>(
  members: T[],
  rawName: string,
): T | null {
  const plain = (name: string) => name.trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const needle = plain(rawName);
  if (!needle) return null;
  // The list comes with the nearest first, so of two with one name it is the one beside the player.
  const exact = members.find((member) => plain(member.name) === needle);
  if (exact) return exact;
  const partial = members.filter((member) => plain(member.name).includes(needle));
  return partial.length === 1 ? partial[0] : null;
}

export function inviteToParty(
  party: PartyState,
  invite: PartyInvite,
  onlineIds: string[],
): { party: PartyState; ok: boolean; reason?: "offline" | "self" | "full" } {
  if (invite.fromId === invite.toId) return { party, ok: false, reason: "self" };
  if (!onlineIds.includes(invite.toId)) return { party, ok: false, reason: "offline" };
  // Whoever reloads the page forgets the group while the others still count on them, so asking again is allowed.
  if (party.memberIds.length >= PARTY_MAX_MEMBERS && !party.memberIds.includes(invite.toId)) return { party, ok: false, reason: "full" };
  return { party: { ...party, pendingInvite: invite }, ok: true };
}

export function receivePartyInvite(party: PartyState, invite: PartyInvite, localId: string): PartyState {
  if (invite.toId !== localId) return party;
  // Known to each other already, unless the other one lost the group on the way.
  if (party.memberIds.includes(invite.fromId) && invite.memberIds?.includes(localId)) return party;
  return { ...party, pendingInvite: invite };
}

export function acceptPartyInvite(party: PartyState, localId: string): { party: PartyState; memberIds: string[] } {
  const invite = party.pendingInvite;
  if (!invite || invite.toId !== localId) {
    return { party, memberIds: party.memberIds };
  }
  const memberIds = [...new Set([invite.fromId, localId, ...(invite.memberIds ?? [])])].slice(0, PARTY_MAX_MEMBERS);
  return {
    party: { memberIds, pendingInvite: null },
    memberIds,
  };
}

export function applyPartyRoster(memberIds: string[], localId: string): PartyState {
  const unique = [...new Set(memberIds.filter(Boolean))];
  if (!unique.includes(localId) || unique.length < 2) {
    return emptyPartyState();
  }
  return { memberIds: unique.slice(0, PARTY_MAX_MEMBERS), pendingInvite: null };
}

export function declinePartyInvite(party: PartyState): PartyState {
  return { ...party, pendingInvite: null };
}

export function leaveParty(party: PartyState, leaverId: string, localId: string): PartyState {
  if (!party.memberIds.includes(leaverId) && party.pendingInvite?.fromId !== leaverId) {
    return { ...party, pendingInvite: party.pendingInvite };
  }
  const memberIds = party.memberIds.filter((id) => id !== leaverId);
  if (!memberIds.includes(localId) || memberIds.length < 2) {
    return emptyPartyState();
  }
  return { memberIds, pendingInvite: null };
}

export function nearbyPartyCount(
  local: { id: string; x: number; y: number },
  members: Array<{ id: string; x: number; y: number }>,
  monster: { x: number; y: number },
  radius = PARTY_NEAR_RADIUS,
): number {
  const ids = new Set<string>();
  if (chebyshev(local.x, local.y, monster.x, monster.y) <= radius) ids.add(local.id);
  for (const member of members) {
    if (chebyshev(member.x, member.y, monster.x, monster.y) <= radius) ids.add(member.id);
  }
  return ids.size;
}

export function partyXpWithBonus(baseXp: number, nearbyOrContributingPartyMembers: number): number {
  const xp = Math.max(0, Math.floor(baseXp));
  if (nearbyOrContributingPartyMembers >= 2) {
    return Math.round(xp * (1 + PARTY_XP_BONUS));
  }
  return xp;
}

export function partyViewsFromWorld(
  localId: string,
  local: PlayerState,
  localName: string,
  party: PartyState,
  peers: Record<string, PartyMemberView>,
): PartyMemberView[] {
  if (party.memberIds.length < 2) return [];
  const views: PartyMemberView[] = [];
  for (const id of party.memberIds) {
    if (id === localId) {
      views.push({
        id,
        name: localName,
        vocation: local.vocation,
        branch: local.branch,
        hp: local.hp,
        maxHp: local.maxHp,
        x: local.x,
        y: local.y,
      });
      continue;
    }
    const peer = peers[id];
    if (peer) views.push(peer);
  }
  return views;
}
