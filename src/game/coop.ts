import { chebyshev } from "./combat";
import { findMemberByName, PARTY_NEAR_RADIUS, type PartyMemberView } from "./party";
import { combatStats, healPowerBonus } from "./stats";
import type { MapMonster, PlayerState } from "./types";

export const SIO_MANA_COST = 10;
export const SIO_RANGE = PARTY_NEAR_RADIUS;
export const TAUNT_MANA_COST = 8;
export const TAUNT_RADIUS = 5;
export const TAUNT_TURNS = 4;
export const TAUNT_COOLDOWN_MS = 4000;

export interface ActiveTaunt {
  guardianId: string;
  x: number;
  y: number;
  turnsLeft: number;
  radius: number;
}

export function canCastExuraSio(player: PlayerState): boolean {
  return player.vocation === "healer" && (player.branch === "classic" || player.branch === "naturalist");
}

export function canCastExetaRes(player: PlayerState): boolean {
  return player.vocation === "knight" && player.branch === "guardian";
}

export function exuraSioHealAmount(player: PlayerState, roll = 0.5): number {
  const mag = combatStats(player).mag;
  const clamped = Math.max(0, Math.min(1, roll));
  if (player.branch === "classic") {
    const base = 18 + Math.round(clamped * 6);
    return base + healPowerBonus(player) + Math.floor(mag / 6);
  }
  const base = 12 + Math.round(clamped * 4);
  return base + healPowerBonus(player);
}

export function applyHealToPlayer(player: PlayerState, amount: number): { player: PlayerState; healed: number } {
  const healed = Math.max(0, Math.min(player.maxHp - player.hp, Math.floor(amount)));
  return {
    player: { ...player, hp: player.hp + healed },
    healed,
  };
}

export function selectSioTarget(
  caster: { id: string; x: number; y: number },
  members: PartyMemberView[],
  rawName?: string | null,
): PartyMemberView | null {
  const nearby = members.filter(
    (member) => member.id !== caster.id && chebyshev(caster.x, caster.y, member.x, member.y) <= SIO_RANGE,
  );
  if (nearby.length === 0) return null;
  const name = rawName?.trim() ?? "";
  if (!name || /^(amigo|amiga|friend|party|grupo)$/i.test(name)) {
    return [...nearby].sort((a, b) => a.hp / Math.max(1, a.maxHp) - b.hp / Math.max(1, b.maxHp) || a.hp - b.hp)[0] ?? null;
  }
  return findMemberByName(nearby, name);
}

export function tryCastExuraSio(
  player: PlayerState,
  casterId: string,
  members: PartyMemberView[],
  rawName?: string | null,
  roll = 0.5,
):
  | { ok: true; player: PlayerState; target: PartyMemberView; amount: number }
  | { ok: false; reason: "vocation" | "mana" | "target" } {
  if (!canCastExuraSio(player)) return { ok: false, reason: "vocation" };
  if (player.mana < SIO_MANA_COST) return { ok: false, reason: "mana" };
  const target = selectSioTarget({ id: casterId, x: player.x, y: player.y }, members, rawName);
  if (!target) return { ok: false, reason: "target" };
  return {
    ok: true,
    player: { ...player, mana: player.mana - SIO_MANA_COST },
    target,
    amount: exuraSioHealAmount(player, roll),
  };
}

export function tryCastExetaRes(
  player: PlayerState,
  now: number,
  lastTauntAt: number,
): { ok: true; player: PlayerState } | { ok: false; reason: "vocation" | "mana" | "cooldown" } {
  if (!canCastExetaRes(player)) return { ok: false, reason: "vocation" };
  if (now - lastTauntAt < TAUNT_COOLDOWN_MS) return { ok: false, reason: "cooldown" };
  if (player.mana < TAUNT_MANA_COST) return { ok: false, reason: "mana" };
  return { ok: true, player: { ...player, mana: player.mana - TAUNT_MANA_COST } };
}

export function monstersInTauntRange(monsters: MapMonster[], x: number, y: number, radius = TAUNT_RADIUS): MapMonster[] {
  return monsters.filter((monster) => chebyshev(monster.x, monster.y, x, y) <= radius);
}

export function applyTaunt(taunts: ActiveTaunt[], next: ActiveTaunt): ActiveTaunt[] {
  return [...taunts.filter((taunt) => taunt.guardianId !== next.guardianId), next];
}

export function tickTaunts(taunts: ActiveTaunt[]): ActiveTaunt[] {
  return taunts
    .map((taunt) => ({ ...taunt, turnsLeft: taunt.turnsLeft - 1 }))
    .filter((taunt) => taunt.turnsLeft > 0);
}

export function activeTauntForMonster(monster: MapMonster, taunts: ActiveTaunt[]): ActiveTaunt | null {
  const hits = taunts.filter((taunt) => chebyshev(monster.x, monster.y, taunt.x, taunt.y) <= taunt.radius);
  return hits.sort((a, b) => b.turnsLeft - a.turnsLeft)[0] ?? null;
}

export function shouldSkipCounterattack(
  localId: string,
  monster: MapMonster,
  taunts: ActiveTaunt[],
): boolean {
  const taunt = activeTauntForMonster(monster, taunts);
  return Boolean(taunt && taunt.guardianId !== localId);
}

export function tauntAggroPoint(
  local: PlayerState,
  localId: string,
  monster: MapMonster,
  taunts: ActiveTaunt[],
  guardianPeer?: { x: number; y: number } | null,
): { x: number; y: number } {
  const taunt = activeTauntForMonster(monster, taunts);
  if (!taunt) return { x: local.x, y: local.y };
  if (taunt.guardianId === localId) return { x: local.x, y: local.y };
  if (guardianPeer) return { x: guardianPeer.x, y: guardianPeer.y };
  return { x: taunt.x, y: taunt.y };
}
