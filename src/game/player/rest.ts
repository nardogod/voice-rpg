import type { PlayerState } from "../types";

/**
 * Health and mana that come back by themselves, as slow as in Tibia: some four minutes from nothing to full
 * out in the wild, one minute inside a city, and nothing at all in a fight. Potions, spells and the fountain
 * are what heals somebody in a hurry.
 */
export const REST_EVERY = 6000;
export const REST_EVERY_TOWN = 1500;
export const REST_HP = 0.025;
export const REST_MANA = 0.035;
export const needsRest = (player: PlayerState): boolean => !player.dead && (player.hp < player.maxHp || player.mana < player.maxMana);
export function restPlayer(player: PlayerState): PlayerState {
  if (!needsRest(player)) return player;
  return { ...player, hp: Math.min(player.maxHp, player.hp + Math.max(1, Math.round(player.maxHp * REST_HP))), mana: Math.min(player.maxMana, player.mana + Math.max(1, Math.round(player.maxMana * REST_MANA))) };
}
