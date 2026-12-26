import { CASES, caseById, type Case } from "../content/cases";
import { xpPace } from "../content/config";
import { addGoldValue } from "../player/coins";
import { LOST_PAGES, hasFound } from "./explore";
import { rememberSecret } from "./mysteries";
import { gainXp } from "./story";
import type { Lang, PlayerState } from "../types";

/** The rules of the cases in content/cases.ts. */
export const caseSolved = (player: PlayerState, id: string): boolean => (player.progress.secrets ?? []).includes(`case:${id}`);
export const pagesFound = (player: PlayerState): number => LOST_PAGES.filter((page) => hasFound(player, page.id)).length;
export const caseOpen = (player: PlayerState, entry: Case): boolean => caseSolved(player, entry.id) || ((!entry.quest || player.progress.story[entry.quest] === "done") && pagesFound(player) >= (entry.pages ?? 0));
export const openCases = (player: PlayerState): Case[] => CASES.filter((entry) => caseOpen(player, entry));

/** One never learns which answer is wrong, only whether it is close: otherwise it would be a matter of trying. */
export function solveCase(player: PlayerState, id: string, answers: Record<string, string>, lang: Lang): { ok: boolean; player: PlayerState; message: string } {
  const pt = lang === "pt";
  const entry = caseById(id);
  const no = (ptText: string, enText: string) => ({ ok: false, player, message: pt ? ptText : enText });
  if (!entry || !caseOpen(player, entry)) return no("Ainda falta saber muita coisa para pensar nisso.", "There is still too much to learn before thinking about this.");
  if (caseSolved(player, id)) return no("Este caso já está fechado.", "This case is closed already.");
  const blanks = Object.entries(entry.blanks);
  if (blanks.some(([key]) => !answers[key])) return no("Ainda há lacunas em branco.", "There are still blanks to fill in.");
  const wrong = blanks.filter(([key, blank]) => answers[key] !== blank.answer).length;
  if (wrong > 0) return wrong === 1 ? no("Quase tudo se encaixa. Alguma coisa ainda não.", "Almost everything fits. Something still does not.") : no("Não fecha. Há mais de uma coisa errada nesta história.", "It does not add up. More than one thing in this story is wrong.");
  const xp = Math.round((entry.xp * xpPace(entry.level)) / 10) * 10;
  const grown = gainXp(addGoldValue(rememberSecret(player, `case:${id}`), entry.gold) as PlayerState, xp, lang);
  return { ok: true, player: grown.player, message: [entry.solved[lang], [pt ? `Caso fechado: ${entry.title.pt}. +${entry.gold}g · ${xp} XP.` : `Case closed: ${entry.title.en}. +${entry.gold}g · ${xp} XP.`, ...grown.lines].join(" ")].join("\n\n") };
}
