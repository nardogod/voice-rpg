import { useSyncExternalStore } from "react";

const ask = (text: string) => (typeof matchMedia === "function" ? matchMedia(text) : null);
/** The computer screen starts here; the same words open the desktop rules in desktop.css. */
const query = ask("(min-width: 1000px) and (pointer: fine), (min-width: 1000px) and (hover: hover)");
/** A phone or a tablet, whichever way it is held: the rules of hand.css. */
const finger = ask("(pointer: coarse)");

const watch = (list: MediaQueryList | null) => (onChange: () => void) => {
  list?.addEventListener("change", onChange);
  return () => list?.removeEventListener("change", onChange);
};
const [onWide, onFinger] = [query, finger].map(watch);

export const isWide = (): boolean => query?.matches ?? false;
/** Played with fingers. */
export const isHand = (): boolean => !isWide() && (finger?.matches ?? false);
export const isTouch = isHand;
/** A window that leaves nothing of the world in sight; the talk and the menu let it show. */
export const covered = (): boolean => document.querySelector(".map-overlay:not(.talk-overlay):not(.hand-menu)") !== null;
/** On a phone a window covers the game. On a computer it opens at the side and one keeps playing, unless it is in the centre. */
export const windowInTheWay = (): boolean => document.querySelector(isWide() ? ".map-overlay.is-center" : ".map-overlay") !== null;
export const useWide = (): boolean => useSyncExternalStore(onWide, isWide, () => false);
export const useHand = (): boolean => useSyncExternalStore(onFinger, isHand, () => false);
