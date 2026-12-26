/**
 * Temporary playtest toggle. Set to `false` to restore the permanent-vocation
 * lock for a production release: in-town class switching is rejected and the
 * player must create another character in Conta to try another branch.
 */
export const TEST_ALLOW_VOCATION_SWITCH = false;

export const MAX_LEVEL = 30;

/** The first seven levels teach the game. From the eighth on each one takes four to six times as many monsters. */
export function xpPace(level: number): number {
  return level < 8 ? 1 : level < 12 ? 1 + (level - 7) * 0.6 : Math.min(6, 4 + (level - 12) * 0.112);
}

/** Experience from this level to the next. */
export function xpForLevel(level: number): number {
  return Math.round((level * 50 * (1 + Math.max(0, level - 12) * 0.2) * xpPace(level)) / 10) * 10;
}
