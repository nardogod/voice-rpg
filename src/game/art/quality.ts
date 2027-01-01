/** What the player asked for: the game finds out by itself, or stays on the light or the fine picture. */
export type Quality = "auto" | "light" | "high";
export const QUALITY_KEY = "voice-rpg-quality";
export const qualityNow = (): Quality => { try { const kept = localStorage.getItem(QUALITY_KEY); return kept === "high" ? "high" : kept === "light" ? "light" : "auto"; } catch { return "auto"; } };
