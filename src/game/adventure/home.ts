import { spendGoldValue } from "../player/coins";
import { at } from "../content/world";
import { getZoneAt } from "../helpers";
import type { Lang, PlayerState } from "../types";

/**
 * The city a character belongs to is the last one they walked into. That is where they wake up after
 * death, where the spell home takes them and where its portal opens.
 */
export type CityId = "village" | "mirage";
interface City { names: Record<Lang, string>; /** As in "back to". */ into: Record<Lang, string>; /** Where a character begins the day. */ start: Spot; wake: Spot; portal: Spot }
type Spot = { x: number; y: number };
export const CITIES: Record<CityId, City> = {
  village: { names: { pt: "Vila Segura", en: "Safe Village" }, into: { pt: "a Vila Segura", en: "the Safe Village" }, start: at("vale", 5, 8), wake: at("vale", 4, 8), portal: at("vale", 2, 8) },
  mirage: { names: { pt: "Miragem", en: "Mirage" }, into: { pt: "Miragem", en: "Mirage" }, start: at("mirage", 13, 7), wake: at("mirage", 12, 7), portal: at("mirage", 8, 8) },
};
const isCity = (zone: string | undefined): zone is CityId => zone !== undefined && zone in CITIES;
export const homeId = (player: Pick<PlayerState, "progress">): CityId => (isCity(player.progress.home) ? player.progress.home : "village");
export const homeOf = (player: Pick<PlayerState, "progress">): City => CITIES[homeId(player)];

/** Remembers the city one is in now. */
export function settle(player: PlayerState): PlayerState {
  const zone = getZoneAt(player.x, player.y);
  if (!isCity(zone) || (zone === homeId(player) && knowsCity(player, zone))) return player;
  const secrets = player.progress.secrets ?? [];
  return { ...player, progress: { ...player.progress, home: zone, ...(knowsCity(player, zone) ? {} : { secrets: [...secrets, `seen:${zone}`] }) } };
}
export const knowsCity = (player: PlayerState, city: CityId): boolean => city === "village" || (player.progress.secrets ?? []).includes(`seen:${city}`);

export const FARE = 40;
/** The caravan takes to any city one has already walked to. */
export function caravan(player: PlayerState, fighting: boolean, to: CityId, lang: Lang): { ok: boolean; player: PlayerState; message: string } {
  const pt = lang === "pt";
  const no = (ptText: string, enText: string) => ({ ok: false, player, message: pt ? `REGRA BLOQUEADA: ${ptText}` : `RULE BLOCKED: ${enText}` });
  const here = getZoneAt(player.x, player.y);
  if (fighting || !isCity(here)) return no("A caravana sai de dentro de uma cidade.", "The caravan leaves from inside a city.");
  const name = CITIES[to].names[lang];
  if (here === to) return no(`Você já está aqui: ${name}.`, `You are already here: ${name}.`);
  if (!knowsCity(player, to)) return no(`A caravana só leva a cidades que você já visitou. ${name} fica a leste do Deserto dos Minotauros.`, `The caravan only goes to cities you have been to. ${name} lies east of the Minotaur Desert.`);
  const paid = spendGoldValue(player, FARE);
  if (!paid) return no(`A viagem custa ${FARE} de ouro.`, `The ride costs ${FARE} gold.`);
  return { ok: true, player: settle({ ...paid, ...CITIES[to].wake }), message: pt ? `A caravana chegou: ${name}. Custou ${FARE} de ouro.` : `The caravan has arrived: ${name}. It cost ${FARE} gold.` };
}
