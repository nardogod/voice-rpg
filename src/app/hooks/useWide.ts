import { useSyncExternalStore } from "react";

const ask = (text: string) => (typeof matchMedia === "function" ? matchMedia(text) : null);
/** The computer screen starts here; the same words open the desktop rules in desktop.css. */
const query = ask("(min-width: 1000px) and (pointer: fine), (min-width: 1000px) and (hover: hover)");
/** A phone or a tablet lying on its side, held in two hands: the rules of hand.css. */
const lying = ask("(pointer: coarse) and (orientation: landscape)");
const upright = ask("(pointer: coarse) and (orientation: portrait)");

const watch = (list: MediaQueryList | null) => (onChange: () => void) => {
  list?.addEventListener("change", onChange);
  return () => list?.removeEventListener("change", onChange);
};
const [onWide, onLying, onUpright] = [query, lying, upright].map(watch);

export const isWide = (): boolean => query?.matches ?? false;
export const isHand = (): boolean => !isWide() && (lying?.matches ?? false);
/** Played with fingers, whichever way it is held. */
export const isTouch = (): boolean => !isWide() && Boolean(lying?.matches || upright?.matches);
/** On a phone a window covers the game. On a computer it opens at the side and one keeps playing, unless it is in the centre. */
export const windowInTheWay = (): boolean => document.querySelector(isWide() ? ".map-overlay.is-center" : ".map-overlay") !== null;
export const useWide = (): boolean => useSyncExternalStore(onWide, isWide, () => false);
export const useHand = (): boolean => useSyncExternalStore(onLying, isHand, () => false);
export const useUpright = (): boolean => useSyncExternalStore(onUpright, () => !isWide() && (upright?.matches ?? false), () => false);
