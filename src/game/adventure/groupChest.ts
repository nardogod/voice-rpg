import { ITEMS } from "../content/data";
import type { GameState, Lang, MapMonster, PlayerState } from "../types";
import { carryOut, groupDrops, isCleared, recordCrawlKill } from "./crawl";
import { ROLL_MS, groupPrize, shareOf, type GroupPrize } from "./groupLoot";

/** The chest of a group: nobody takes anything until everybody has said what they want. */
export function openGroupChest(state: GameState, lang: Lang, now = Date.now()): { ok: boolean; state: GameState; message: string } {
  const { run } = state.player;
  if (!run?.group || !isCleared(state.player)) return { ok: false, state, message: "" };
  if (run.rolls) return { ok: true, state, message: lang === "pt" ? "O baú já está aberto. Diga quero ou passo." : "The chest is already open. Say want or pass." };
  return { ok: true, state: showPrize(state, groupPrize(state.player), now), message: lang === "pt" ? "Baú aberto! Para cada item, diga quero ou passo." : "The chest is open! For each item, say want or pass." };
}

export function showPrize(state: GameState, prize: GroupPrize, now = Date.now()): GameState {
  const { run } = state.player;
  if (!run || run.rolls) return state;
  return { ...state, player: { ...state.player, run: { ...run, rolls: { prize, mine: prize.items.map(() => null), until: now + ROLL_MS } } } };
}

export function answerRoll(player: PlayerState, want: boolean, lang: Lang, index?: number, all = false): { player: PlayerState; message: string } {
  const pt = lang === "pt";
  const rolls = player.run?.rolls;
  if (!rolls) return { player, message: pt ? "Não há nada para dividir agora." : "There is nothing to share now." };
  const at = index ?? rolls.mine.indexOf(null);
  if (at < 0 || at >= rolls.mine.length) return { player, message: pt ? "Você já respondeu tudo. Esperando os outros." : "You have answered them all. Waiting for the others." };
  const mine = rolls.mine.map((entry, i) => (all ? (entry ?? want) : i === at ? want : entry));
  const item = ITEMS[rolls.prize.items[at].id];
  const next = mine.indexOf(null);
  const name = (id: string) => (pt ? ITEMS[id].namePt : ITEMS[id].name);
  const said = all ? (want ? (pt ? "Você quer tudo." : "You want everything.") : pt ? "Você passou tudo." : "You passed on everything.") : `${pt ? item.namePt : item.name}: ${want ? (pt ? "quero" : "want") : pt ? "passo" : "pass"}.`;
  const then = next < 0 ? (pt ? " Esperando os outros." : " Waiting for the others.") : ` ${pt ? "Próximo" : "Next"}: ${name(rolls.prize.items[next].id)}.`;
  return { player: { ...player, run: { ...player.run!, rolls: { ...rolls, mine } } }, message: said + then };
}

/** The result is in: takes this player's share and leaves the dungeon. */
export function settleRolls(state: GameState, id: string, winners: string[], people: number, lang: Lang): { ok: boolean; state: GameState; message: string } {
  const rolls = state.player.run?.rolls;
  if (!rolls) return { ok: false, state, message: "" };
  return carryOut(state, shareOf(id, rolls.prize, winners, people), lang);
}

/** A friend struck the last blow: the monster goes, and the chest gets the same as it does for them. */
export function fallenFor(player: PlayerState, monster: MapMonster, lang: Lang): { player: PlayerState; lines: string[] } {
  const { gold, items } = groupDrops(monster);
  return recordCrawlKill(player, monster, gold, items, lang);
}
