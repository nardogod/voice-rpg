import type { PlayerState } from "../types";

/**
 * Nobody should lose their friends for having a job and a family. The game remembers the highest level it has seen in
 * another player, and whoever is behind learns more while away, until they are close again. Beside the friend, or past them, it adds nothing.
 */
const MONTH = 30 * 86_400_000;
/** Each level behind adds this much, from the second on, and never more than the double. */
export const BEHIND_ADDS = 0.15, BEHIND_MOST = 1;
export function seeFriends(player: PlayerState, levels: number[], now = Date.now()): PlayerState {
  const { ahead } = player.progress;
  const top = Math.min(100, Math.max(0, ...levels));
  const old = ahead && now - ahead.at < MONTH ? ahead.level : 0;
  if (top === 0 || top < old || (top === old && now - ahead!.at < 3_600_000)) return player;
  return { ...player, progress: { ...player.progress, ahead: { level: top, at: now } } };
}
/** How many levels the best of the friends is ahead. */
export const behind = (player: PlayerState, now = Date.now()): number => { const { ahead } = player.progress; return ahead && now - ahead.at < MONTH ? Math.max(0, ahead.level - player.level) : 0; };
export const catchUp = (player: PlayerState, now = Date.now()): number => 1 + Math.min(BEHIND_MOST, Math.max(0, behind(player, now) - 1) * BEHIND_ADDS);
