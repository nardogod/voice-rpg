import type { Direction } from "../types";

/** One tile takes about this long for whoever sends no speed of their own. */
export const WALK_STEP_MS = 200;

/**
 * Walking while a direction is held. The operating system repeats a key after a long pause and then
 * about thirty times a second, which made the character stall and then race ahead of the drawing.
 * Here the first press steps at once and the next steps follow the pace of the walk.
 * `step` answers whether the walk may go on; `pace` how long a step takes from where one stands.
 */
export function createHeldWalk(step: (dir: Direction, repeat: boolean) => boolean, pace: () => number = () => WALK_STEP_MS) {
  let held: Direction[] = [];
  let timer: ReturnType<typeof setTimeout> | null = null;
  /** Two directions at once, from a stick held askew: the steps take turns. */
  let askew = false;
  let nextAt = 0;
  /** A short tap that came before the last step was over still gets its one step. */
  let owed: Direction | null = null;

  const stop = () => {
    held = [];
    askew = false;
    owed = null;
    if (timer !== null) clearTimeout(timer);
    timer = null;
  };
  const walk = () => {
    timer = null;
    if (askew && held.length > 1) held.unshift(held.pop()!);
    const dir = held[held.length - 1] ?? owed;
    owed = null;
    if (!dir) return;
    const long = pace();
    if (!step(dir, true)) return stop();
    // Late timers catch up instead of slowing the walk down.
    nextAt = Math.max(nextAt + long, Date.now() + long / 2);
    timer = setTimeout(walk, nextAt - Date.now());
  };
  const hand = {
    /** Where a stick points: one direction, two when it is held askew, or none. */
    steer(dirs: Direction[]) {
      if (dirs.length === held.length && dirs.every((dir) => held.includes(dir))) return;
      if (dirs.length === 0) { held = []; askew = false; if (!owed) stop(); return; }
      askew = dirs.length > 1;
      if (timer !== null) { held = [...dirs]; return; }
      held = dirs.slice(0, -1);
      hand.press(dirs[dirs.length - 1]);
    },
    press(dir: Direction) {
      if (held.includes(dir)) return;
      held.push(dir);
      // Turning while already walking: the new direction takes over on the next step.
      if (timer !== null) return;
      // Tapping fast is not faster than walking.
      const wait = nextAt - Date.now();
      if (wait > 0) { owed = dir; timer = setTimeout(walk, wait); return; }
      const long = pace();
      if (!step(dir, false)) return stop();
      nextAt = Date.now() + long;
      timer = setTimeout(walk, long);
    },
    release(dir: Direction) {
      held = held.filter((entry) => entry !== dir);
      if (held.length === 0 && !owed) stop();
    },
    stop,
  };
  return hand;
}
