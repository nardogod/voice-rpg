import { MONSTERS } from "../content/data";
import { MATERIALS } from "../player/progress";
import { REAGENTS, lacking, reagentsOf, stuffFor, toMake, type ReagentId } from "../player/scribe";
import { plainNear } from "./coffers";
import type { HuntRoute, Lang, MaterialId, PlayerState } from "../types";

/**
 * What a character alone goes out for. Nobody is asked to choose between hordes and elites any more, but between what
 * they need: to learn, the ingredients of the next spell, marks, or treasure. Each one meets its own kind of foe.
 */
/** Ingredients: so many of the cleared dungeons bring a material the next spells ask for, or one of the rare things. */
export const STUFF_CHANCE = 0.7, STUFF_EACH = 2, REAGENT_CHANCE = 0.15;
/** Treasure: how often a cleared dungeon has a piece of armour that fits. */
export const PIECE_CHANCE = 0.08;

/** What the spells still to be made ask for, and how much is missing. Crests are won from bosses, and nowhere else. */
export function wantedStuff(player: PlayerState): [MaterialId, number][] {
  const need = new Map<MaterialId, number>();
  for (const { materials } of toMake(player)) for (const [id, much] of Object.entries(materials) as [MaterialId, number][]) if (id !== "crest") need.set(id, (need.get(id) ?? 0) + much);
  return [...need].map(([id, much]): [MaterialId, number] => [id, much - stuffFor(player, id)]).filter(([, short]) => short > 0);
}
/** The rare ones that somebody at this level of dungeon could have met. */
export const wantedReagents = (player: PlayerState, level: number): [ReagentId, number][] => [...lacking(player)].filter(([id]) => REAGENTS[id].from.some((from) => MONSTERS[from] && !MONSTERS[from].boss && MONSTERS[from].level <= level));

export interface Finds { materials: Partial<Record<MaterialId, number>>; reagents: Partial<Record<ReagentId, number>>; pieces: string[] }
/** What the errand brings besides what every dungeon pays. */
export function errand(player: PlayerState, route: HuntRoute, level: number, wins: number, random: () => number): Finds {
  const out: Finds = { materials: {}, reagents: {}, pieces: [] };
  if (route === "horde") {
    const stuff = new Map(wantedStuff(player)), rare = new Map(wantedReagents(player, level));
    const one = <K extends string>(left: Map<K, number>, much: number, into: Partial<Record<K, number>>): void => {
      const ids = [...left.keys()];
      if (ids.length === 0) return;
      const id = ids[Math.floor(random() * ids.length)];
      const got = Math.min(much, left.get(id)!);
      into[id] = (into[id] ?? 0) + got;
      if (left.get(id)! - got > 0) left.set(id, left.get(id)! - got); else left.delete(id);
    };
    for (let i = 0; i < wins; i += 1) { if (random() < STUFF_CHANCE) one(stuff, STUFF_EACH, out.materials); if (random() < REAGENT_CHANCE) one(rare, 1, out.reagents); }
  }
  if (route === "treasure") { const list = plainNear(player, Math.min(level, player.level)); for (let i = 0; i < wins; i += 1) if (random() < PIECE_CHANCE && list.length > 0) out.pieces.push(list[Math.floor(random() * list.length)]); }
  return out;
}
export const giveReagents = (player: PlayerState, got: Finds["reagents"]): PlayerState => (Object.keys(got).length === 0 ? player : { ...player, progress: { ...player.progress, reagents: { ...player.progress.reagents, ...Object.fromEntries(Object.entries(got).map(([id, n]) => [id, (reagentsOf(player)[id] ?? 0) + (n ?? 0)])) } } });
export const namesOf = (finds: Finds, lang: Lang): string[] => [
  ...(Object.entries(finds.materials) as [MaterialId, number][]).map(([id, n]) => `${n} ${MATERIALS[id][lang === "pt" ? "namePt" : "name"]}`),
  ...(Object.entries(finds.reagents) as [ReagentId, number][]).map(([id, n]) => `${n} ${REAGENTS[id].name[lang]}`),
];

/** A few words about the nights out there. {who} is one of those met. */
const WON: Record<Lang, string>[] = [
  { pt: "Dormi encostado na parede, com um olho em {who}. Nenhum de nós dormiu bem.", en: "I slept against the wall, with one eye on {who}. Neither of us slept well." },
  { pt: "{who} tinha uma carta no bolso. Era para a mãe. Deixei no lugar.", en: "{who} had a letter in the pocket. It was for a mother. I left it there." },
  { pt: "Perdi a conta das portas. Comecei a dar nome a elas: a terceira se chama Arrependimento.", en: "I lost count of the doors. I began to name them: the third is called Regret." },
  { pt: "Dividi o pão com um rato. Ele me avisou de {who} antes de eu ouvir os passos.", en: "I shared my bread with a rat. It warned me of {who} before I heard the steps." },
  { pt: "Aqui embaixo ninguém pergunta quanto falta para o fim do mês. É quase um descanso.", en: "Nobody down here asks how long until payday. It is almost a rest." },
  { pt: "{who} pediu desculpas antes de atacar. Eu também.", en: "{who} apologised before striking. So did I." },
  { pt: "Achei meu próprio nome riscado numa parede. A letra é minha. A data é do ano que vem.", en: "I found my own name scratched on a wall. The hand is mine. The date is next year's." },
  { pt: "Cantei baixo para não pensar. Do escuro, alguém fez a segunda voz.", en: "I sang softly so as not to think. From the dark, somebody took the second voice." },
];
const LOST: Record<Lang, string>[] = [
  { pt: "{who} me venceu, me olhou e foi embora. Ainda não sei se foi pena.", en: "{who} beat me, looked at me and walked away. I still do not know whether it was pity." },
  { pt: "Voltei mais vezes do que entrei de cabeça erguida. Da próxima, mais poções.", en: "I came back more often than I went in with my head up. Next time, more potions." },
  { pt: "Aprendi que coragem e pressa usam a mesma porta. {who} estava atrás dela.", en: "I learned that courage and haste use the same door. {who} was behind it." },
];
export function diaryOf(seed: number, foes: string[], share: number, lang: Lang): string {
  const list = share >= 0.5 ? WON : LOST;
  const foe = MONSTERS[foes[seed % foes.length]];
  return list[Math.floor(seed / 7) % list.length][lang].replace("{who}", foe[lang === "pt" ? "namePt" : "name"]);
}
