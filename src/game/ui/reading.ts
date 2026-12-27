import { useSyncExternalStore } from "react";

/** What the character is reading now: the page stays until it is closed, or until the reader walks away. */
export interface Page { id: string; title: string; text: string; sense?: string; foot: string }
let now: Page | null = null;
const ears = new Set<() => void>();
export const reading = (): Page | null => now;
export function openPage(page: Page | null): void { if (page === now) return; now = page; for (const ear of ears) ear(); }
export const useReading = (): Page | null => useSyncExternalStore((ear) => { ears.add(ear); return () => ears.delete(ear); }, reading);
