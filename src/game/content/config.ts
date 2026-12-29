import { payAt } from "./realms";
/**
 * Temporary playtest toggle. Set to `false` to restore the permanent-vocation
 * lock for a production release: in-town class switching is rejected and the
 * player must create another character in Conta to try another branch.
 */
export const TEST_ALLOW_VOCATION_SWITCH = false;

export const MAX_LEVEL = 100;
/** Where the old world ends and the realms begin. */
export const OLD_END = 30;

/**
 * Experience from each level to the next, up to the end of the first land. It is worth so many beasts of that level: three
 * for the first, ten by the fifth and fourteen from the ninth on, so that there is time to make things.
 */
const ROAD = [0, 50, 170, 310, 520, 830, 1250, 1870, 2620, 3100, 3960, 4800, 5600, 6150, 6600, 7500, 8800, 10100, 11900, 13300, 14900, 17000, 19300, 21700, 24200, 27000, 30000, 33000, 36200, 39600, 43000];
/** How the road compares with the old, shorter one: what the quests were written for grows by as much. */
export function xpPace(level: number): number {
  return level > OLD_END ? 6 : ROAD[Math.max(1, level)] / (Math.max(1, level) * 50 * (1 + Math.max(0, level - 12) * 0.2));
}

/** Experience from this level to the next. */
export function xpForLevel(level: number): number {
  // In the realms a level is worth so many beasts of that level: fourteen at first, some forty at the end.
  return level > OLD_END ? Math.round((payAt(level) * (14 + (level - OLD_END) * 0.4)) / 100) * 100 : ROAD[Math.max(1, level)];
}
