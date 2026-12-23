import type { PlayerState } from "../types";

/**
 * Healing above full health is not lost: it turns into grey life, which takes the blows first and
 * drains away by itself. Only healing spells make it. Potions and stolen life stop at full health.
 */
export const OVERHEAL_CAP = 0.3;
/** Share of the cap that drains each round of a fight, and each second outside one. */
export const OVERHEAL_FADE = 0.25;
export const OVERHEAL_FADE_IDLE = 0.1;

export const overhealCap = (player: PlayerState): number => Math.floor(player.maxHp * OVERHEAL_CAP);

export function healOver(player: PlayerState, amount: number): { player: PlayerState; healed: number; grey: number } {
  const whole = Math.max(0, Math.floor(amount));
  const healed = Math.min(whole, Math.max(0, player.maxHp - player.hp));
  const before = player.overheal ?? 0;
  const overheal = Math.max(before, Math.min(overhealCap(player), before + whole - healed));
  return { player: { ...player, hp: player.hp + healed, overheal }, healed, grey: overheal - before };
}

export function fadeOverheal(player: PlayerState, share = OVERHEAL_FADE): PlayerState {
  if (!player.overheal) return player;
  return { ...player, overheal: Math.max(0, player.overheal - Math.max(1, Math.ceil(overhealCap(player) * share))) };
}

/** The grey life takes what it can of a blow; the rest reaches the health. */
export function absorb(player: PlayerState, damage: number): { overheal: number; through: number } {
  const taken = Math.min(player.overheal ?? 0, damage);
  return { overheal: (player.overheal ?? 0) - taken, through: damage - taken };
}
