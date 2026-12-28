import type { PlayerState } from "../types";

/**
 * Health and mana that come back by themselves, as slow as in Tibia: some twelve minutes from nothing to full
 * out in the wild, one minute inside a city, and nothing at all in a fight. Potions, spells and the fountain
 * are what heals somebody in a hurry.
 */
export const REST_EVERY = 6000;
export const REST_EVERY_TOWN = 1500;
export const REST_HP = 0.008;
export const REST_MANA = 0.02;
/** In town each rest gives this much more. */
export const REST_TOWN = 3;
export const needsRest = (player: PlayerState): boolean => !player.dead && (player.hp < player.maxHp || player.mana < player.maxMana);
export function restPlayer(player: PlayerState, town = false): PlayerState {
  const more = town ? REST_TOWN : 1;
  if (!needsRest(player)) return player;
  return { ...player, hp: Math.min(player.maxHp, player.hp + Math.max(1, Math.round(player.maxHp * REST_HP * more))), mana: Math.min(player.maxMana, player.mana + Math.max(1, Math.round(player.maxMana * REST_MANA * more))) };
}
