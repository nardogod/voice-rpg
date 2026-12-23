/**
 * Temporary playtest toggle. Set to `false` to restore the permanent-vocation
 * lock for a production release: in-town class switching is rejected and the
 * player must create another character in Conta to try another branch.
 */
export const TEST_ALLOW_VOCATION_SWITCH = true;

export const MAX_LEVEL = 30;

/** Experience from this level to the next. The first dozen go by quickly, and after that each one is a longer road. */
export function xpForLevel(level: number): number {
  return Math.round((level * 50 * (1 + Math.max(0, level - 12) * 0.2)) / 10) * 10;
}
