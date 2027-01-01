import type { PlayerState } from "../types";

/**
 * Nobody should lose their friends for having a job and a family. Whoever has been in a party with the character is a
 * friend, and the game remembers the level they were last seen at. Who is behind the best of them learns more while
 * away, until they are close again. Strangers met on the road do not count. Beside the friend, or past them, it adds nothing.
 */
const MONTH = 30 * 86_400_000, HOUR = 3_600_000;
export const MOST_FRIENDS = 12;
/** Each level behind adds this much, from the second on, and never more than the double. */
export const BEHIND_ADDS = 0.15, BEHIND_MOST = 1;
export interface Seen { name: string; level: number; /** In the party of this character right now. */ party: boolean }
export function seeFriends(player: PlayerState, seen: Seen[], now = Date.now()): PlayerState {
  const old = player.progress.friends ?? [];
  let list = old;
  for (const { name, level, party } of seen) {
    const known = list.find((friend) => friend.name === name);
    if (!name || !(level > 0) || (!known && !party) || (known && known.level === level && now - known.at < HOUR)) continue;
    list = [{ name, level: Math.min(100, Math.floor(level)), at: now }, ...list.filter((friend) => friend !== known)].slice(0, MOST_FRIENDS);
  }
  return list === old ? player : { ...player, progress: { ...player.progress, friends: list } };
}
/** The friend who has gone furthest, of those seen in the last month. */
export const bestFriend = (player: PlayerState, now = Date.now()) => (player.progress.friends ?? []).filter(({ at }) => now - at < MONTH).sort((a, b) => b.level - a.level)[0] ?? null;
/** How many levels the best of the friends is ahead. */
export const behind = (player: PlayerState, now = Date.now()): number => Math.max(0, (bestFriend(player, now)?.level ?? 0) - player.level);
export const catchUp = (player: PlayerState, now = Date.now()): number => 1 + Math.min(BEHIND_MOST, Math.max(0, behind(player, now) - 1) * BEHIND_ADDS);
export function sanitizeFriends(raw: unknown): { friends?: NonNullable<PlayerState["progress"]["friends"]> } {
  const friends = (Array.isArray(raw) ? raw : []).flatMap((row: { name?: unknown; level?: unknown; at?: unknown } | null) => (row && typeof row.name === "string" && row.name && Number(row.level) > 0 && Number(row.at) > 0 ? [{ name: row.name.slice(0, 40), level: Math.min(100, Math.floor(Number(row.level))), at: Math.floor(Number(row.at)) }] : [])).slice(0, MOST_FRIENDS);
  return friends.length > 0 ? { friends } : {};
}
