import { useSyncExternalStore } from "react";

/** The computer screen starts here; the same number opens the desktop rules in desktop.css. */
const query = typeof matchMedia === "function" ? matchMedia("(min-width: 1000px)") : null;

const listen = (onChange: () => void) => {
  query?.addEventListener("change", onChange);
  return () => query?.removeEventListener("change", onChange);
};

export const isWide = (): boolean => query?.matches ?? false;
/** On a phone a window covers the game. On a computer it opens at the side and one keeps playing, unless it is in the centre. */
export const windowInTheWay = (): boolean => document.querySelector(isWide() ? ".map-overlay.is-center" : ".map-overlay") !== null;
export const useWide = (): boolean => useSyncExternalStore(listen, isWide, () => false);
