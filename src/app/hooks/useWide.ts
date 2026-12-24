import { useSyncExternalStore } from "react";

/** The computer screen starts here; the same number opens the desktop rules in desktop.css. */
const query = typeof matchMedia === "function" ? matchMedia("(min-width: 1000px)") : null;

const listen = (onChange: () => void) => {
  query?.addEventListener("change", onChange);
  return () => query?.removeEventListener("change", onChange);
};

export const isWide = (): boolean => query?.matches ?? false;
export const useWide = (): boolean => useSyncExternalStore(listen, isWide, () => false);
