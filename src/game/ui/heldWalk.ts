import type { Direction } from "../types";

/** One tile takes this long, both for the drawing and for walking with a key held down. */
export const WALK_STEP_MS = 200;

/**
 * Walking while a direction is held. The operating system repeats a key after a long pause and then
 * about thirty times a second, which made the character stall and then race ahead of the drawing.
 * Here the first press steps at once and the next steps follow the pace of the walk.
 * `step` answers whether the walk may go on.
 */
export function createHeldWalk(step: (dir: Direction, repeat: boolean) => boolean) {
  let held: Direction[] = [];
  let timer: ReturnType<typeof setTimeout> | null = null;
  let nextAt = 0;

  const stop = () => {
    held = [];
    if (timer !== null) clearTimeout(timer);
    timer = null;
  };
  const walk = () => {
    timer = null;
    const dir = held[held.length - 1];
    if (!dir) return;
    if (!step(dir, true)) return stop();
    // Late timers catch up instead of slowing the walk down.
    nextAt = Math.max(nextAt + WALK_STEP_MS, Date.now() + WALK_STEP_MS / 2);
    timer = setTimeout(walk, nextAt - Date.now());
  };
  return {
    press(dir: Direction) {
      if (held.includes(dir)) return;
      held.push(dir);
      // Turning while already walking: the new direction takes over on the next step.
      if (timer !== null) return;
      if (!step(dir, false)) return stop();
      nextAt = Date.now() + WALK_STEP_MS;
      timer = setTimeout(walk, WALK_STEP_MS);
    },
    release(dir: Direction) {
      held = held.filter((entry) => entry !== dir);
      if (held.length === 0) stop();
    },
    stop,
  };
}
