import { GROUND_GRID, isDeep, isTurned } from "../content/data";
import { getZoneAt, isCityZone } from "../helpers";
import { activeLight, daylight, isUnderground } from "./light";
import type { PlayerState } from "../types";

/** What the night and the dark do to a fight. Cities and dungeons, with fires of their own, are spared. */
export const NIGHT = { /** What monsters hit harder, and shrug off. */ atk: 1.2, hide: 1.2, /** And what they are worth. */ xp: 1.35 };
export const DARK = { /** Blows given and taken by whoever fights without a light. */ gives: 0.7, takes: 1.25 };
type Who = Pick<PlayerState, "x" | "y" | "run" | "light">;
/** It is night from the last of the dusk to the first of the dawn. */
export const isNight = (now: number): boolean => daylight(now) < 0.3;
/** Monsters are at their strongest. */
export const nightHunt = (player: Pick<Who, "x" | "y" | "run">, now: number): boolean => isNight(now) && !player.run && !isCityZone(player.x, player.y);
/** No sun, no lamp and no light in hand. */
export function inTheDark(player: Who, now: number): boolean {
  if (player.run || isTurned(player.y) || isCityZone(player.x, player.y) || getZoneAt(player.x, player.y) === "yard" || activeLight(player, now)) return false;
  return isDeep(player.y) || isUnderground(GROUND_GRID[player.y]?.[player.x] ?? "grass") || isNight(now);
}
export const nightPay = (player: Pick<Who, "x" | "y" | "run">, now: number): number => (nightHunt(player, now) ? NIGHT.xp : 1);
