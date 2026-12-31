import { TILE_GRID } from "../content/data";
import { battleOf, formOf, lasts } from "../battle/state";
import { perkSum } from "./mastery";
import type { GameState, TileType } from "../types";

/**
 * How long one tile takes, worked out the way Tibia does it: everybody gets faster with each level, and
 * every floor has a weight. Roads are quick, sand and snow hold the feet, mud holds them most.
 */
const WEIGHT: Partial<Record<TileType, number>> = { cobble: 100, planks: 100, dirt: 115, crypt_floor: 125, cave_floor: 140, grass: 145, dark_grass: 145, basalt: 145, sand: 165, snow: 175, mud: 195 };
/** The same curve, closer together: this land is larger than its towns, and its thirty levels stand for some three hundred there. */
const SCALE = 0.6;
const PER_LEVEL = 13;
export const FLOOR_NAMES: Partial<Record<TileType, { pt: string; en: string }>> = { cobble: { pt: "estrada", en: "road" }, sand: { pt: "areia", en: "sand" }, snow: { pt: "neve", en: "snow" }, mud: { pt: "lama", en: "mud" } };

export const speedOf = (level: number, share = 1): number => (220 + PER_LEVEL * (level - 1)) * share;
export function stepOn(tile: TileType | undefined, speed: number): number {
  const weight = WEIGHT[tile ?? "grass"] ?? 150;
  const stride = Math.max(1, Math.floor(857.36 * Math.log(speed / 2 + 261.29) - 4795.01));
  return Math.round(((1000 * weight) / stride) * SCALE);
}
/** Milliseconds for the next step of the player, from the tile he stands on. */
export function stepMs(state: Pick<GameState, "player" | "battle">, now = Date.now()): number {
  const { player } = state;
  const { buffs, curses } = battleOf(state);
  const share = (lasts(buffs.haste, now) ? 1.7 : 1) * (lasts(curses.slow, now) ? 0.6 : 1) * (formOf(battleOf(state), now)?.pace ?? 1);
  return stepOn(TILE_GRID[player.y]?.[player.x], speedOf(player.level, share * (1 + (perkSum(player, "pace") + ((battleOf(state).spur ?? 0) > now ? perkSum(player, "spur") : 0) + (player.hp < player.maxHp * 0.4 ? perkSum(player, "flee") : 0)) / 100)));
}
