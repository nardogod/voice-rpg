/**
 * One tab at a time. Every tab of a browser shares the same save, so two of them open would write over
 * each other. The newest tab takes the game, and the one before stops writing at that instant.
 */
export const TAB_KEY = "voice-rpg-tab";
let mine = "";

const holder = (): string => {
  try {
    return localStorage.getItem(TAB_KEY) ?? "";
  } catch {
    return "";
  }
};

export function claimTab(): void {
  mine = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
  try {
    localStorage.setItem(TAB_KEY, mine);
  } catch {
    // Without storage nothing is shared, so there is nothing to protect.
    mine = "";
  }
}

/** Asked right before each write. Whoever never claimed anything, as in the tests, may always write. */
export const ownsTab = (): boolean => mine === "" || holder() === mine || holder() === "";

export function watchTab(listener: () => void): () => void {
  const heard = (event: StorageEvent) => { if (event.key === TAB_KEY || event.key === null) listener(); };
  window.addEventListener("storage", heard);
  // A tab that was asleep may have missed the news.
  document.addEventListener("visibilitychange", listener);
  window.addEventListener("pageshow", listener);
  return () => {
    window.removeEventListener("storage", heard);
    document.removeEventListener("visibilitychange", listener);
    window.removeEventListener("pageshow", listener);
  };
}
