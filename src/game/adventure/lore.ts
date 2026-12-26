import { CHRONICLES, ORIGINS, TALES, type Chronicle, type Tale, type When } from "../content/lore";
import { fatesMade } from "./story";
import type { Lang, PlayerState } from "../types";

/** When each piece of the story is told. The words are in content/lore.ts. */
export function holds(player: PlayerState, when: When): boolean {
  const { story, secrets, kills } = player.progress;
  return (!when.quest || story[when.quest] === "done") && (!when.secret || (secrets ?? []).includes(when.secret)) && (!when.killed || (kills[when.killed] ?? 0) > 0);
}
export const isTold = (player: PlayerState, tale: Tale): boolean => (player.progress.tales ?? []).includes(tale.id);
/** The next moment to tell, or nothing. Whoever said the king's name never needs the other ending. */
export function taleDue(player: PlayerState): Tale | null {
  return TALES.find((tale) => !isTold(player, tale) && (tale.when === "start" || holds(player, tale.when)) && !(tale.id === "false_end" && holds(player, { secret: "name:spoken" }))) ?? null;
}
export const tellTale = (player: PlayerState, id: string): PlayerState => (TALES.some((tale) => tale.id === id) ? { ...player, progress: { ...player.progress, tales: [...new Set([...(player.progress.tales ?? []), id])] } } : player);
export const sanitizeTales = (raw: unknown[]): string[] => TALES.filter(({ id }) => raw.includes(id)).map(({ id }) => id);
export function taleText(player: PlayerState, tale: Tale, lang: Lang): string[] {
  const origin = ORIGINS[player.branch];
  return [...tale.text.map((part) => part[lang]), ...(tale.epilogue ? fatesMade(player).map(({ option }) => option.later[lang]) : []), ...(tale.own ? [origin[tale.own][lang]] : [])];
}
export const chronicleOpen = (player: PlayerState, entry: Chronicle): boolean => !entry.when || holds(player, entry.when);
export const chronicleSecret = (player: PlayerState, entry: Chronicle): boolean => entry.secret !== undefined && holds(player, entry.secret.when);
export const chroniclesOpen = (player: PlayerState): number => CHRONICLES.filter((entry) => chronicleOpen(player, entry)).length;
