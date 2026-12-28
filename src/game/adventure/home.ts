import { spendGoldValue } from "../player/coins";
import { at, isleAt, portSpot } from "../content/world";
import { REALMS } from "../content/realms";
import { spendMaterials, ownedMaterial } from "../player/materials";
import { getZoneAt } from "../helpers";
import type { RealmId, IsleId, Lang, PlayerState } from "../types";

/**
 * The city a character belongs to is the last one they walked into. That is where they wake up after
 * death, where the spell home takes them and where its portal opens. Ships join the isles, and whoever
 * has laid a hand on the stone of an isle can speak their way back to it.
 */
export type CityId = "village" | "mirage" | "greyport" | "lastport" | "homeport" | `${RealmId}_port`;
/** A name as the ear gets it: small letters, no accents and no article. */
const plainWords = (name: string): string => name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/^(o|a|os|as|the) /, "");
type Spot = { x: number; y: number };
interface City { names: Record<Lang, string>; /** As in "back to". */ into: Record<Lang, string>; /** Where a character begins the day. */ start: Spot; wake: Spot; portal: Spot }
const named = (pt: string, en: string) => ({ names: { pt, en }, into: { pt, en } });
export const CITIES: Record<CityId, City> = {
  village: { names: { pt: "Vila Segura", en: "Safe Village" }, into: { pt: "a Vila Segura", en: "the Safe Village" }, start: at("vale", 32, 27), wake: at("vale", 33, 26), portal: at("vale", 27, 24) },
  mirage: { ...named("Miragem", "Mirage"), start: at("mirage", 13, 7), wake: at("mirage", 12, 7), portal: at("mirage", 8, 8) },
  greyport: { ...named("Porto Cinza", "Greyport"), start: at("greyport", 12, 5), wake: at("greyport", 11, 5), portal: at("greyport", 8, 5) },
  homeport: { ...named("Porto Lembrado", "Remembered Port"), start: at("homeport", 12, 5), wake: at("homeport", 11, 5), portal: at("homeport", 8, 5) },
  ...(Object.fromEntries(REALMS.map(({ id, port }) => [`${id}_port`, { ...named(...port), start: portSpot(id, 12, 5), wake: portSpot(id, 11, 5), portal: portSpot(id, 8, 5) }])) as Record<`${RealmId}_port`, City>),
  lastport: { ...named("Último Porto", "Last Port"), start: at("lastport", 12, 5), wake: at("lastport", 11, 5), portal: at("lastport", 8, 5) },
};
const isCity = (zone: string | undefined): zone is CityId => zone !== undefined && zone in CITIES;
export const homeId = (player: Pick<PlayerState, "progress">): CityId => (isCity(player.progress.home) ? player.progress.home : "village");
export const homeOf = (player: Pick<PlayerState, "progress">): City => CITIES[homeId(player)];
export const knowsCity = (player: PlayerState, city: CityId): boolean => city === "village" || (player.progress.secrets ?? []).includes(`seen:${city}`);

/** Remembers the city one is in now. */
export function settle(player: PlayerState): PlayerState {
  const zone = getZoneAt(player.x, player.y);
  if (!isCity(zone) || (zone === homeId(player) && knowsCity(player, zone))) return player;
  const secrets = player.progress.secrets ?? [];
  return { ...player, progress: { ...player.progress, home: zone, ...(knowsCity(player, zone) ? {} : { secrets: [...secrets, `seen:${zone}`] }) } };
}

// ---------------------------------------------------------------- ships

export interface Isle { id: IsleId; names: Record<Lang, string>; level: string; /** Where one steps ashore, beside the captain. */ pier: Spot; /** Beside the stone. */ stone: Spot; /** What to say to get there. */ said: RegExp }
export const ISLES: Isle[] = [
  { id: "vale", names: { pt: "Vale", en: "Vale" }, level: "1–13", pier: at("dock_vale", 4, 3), stone: at("vale", 38, 22), said: /vale|vila|village/ },
  { id: "mirage", names: { pt: "Miragem", en: "Mirage" }, level: "8–14", pier: at("dock_mirage", 4, 3), stone: at("mirage", 9, 6), said: /mirag|deserto|desert/ },
  { id: "eclipse", names: { pt: "Eclipse", en: "Eclipse" }, level: "13–20", pier: at("greyport", 4, 4), stone: at("greyport", 9, 5), said: /eclipse|cinza|grey/ },
  { id: "broken", names: { pt: "Ilha Partida", en: "Broken Isle" }, level: "19–30", pier: at("lastport", 4, 4), stone: at("lastport", 9, 5), said: /partida|ultimo|broken|last/ },
  { id: "fifth", names: { pt: "Quinta Ilha", en: "The Fifth Isle" }, level: "25–30", pier: at("homeport", 4, 4), stone: at("homeport", 9, 5), said: /quinta|lembrado|fifth|remembered/ },
  ...REALMS.map(({ id, from, names, port }): Isle => ({ id, names: { pt: names[0], en: names[1] }, level: `${from}–${from + 9}`, pier: portSpot(id, 4, 4), stone: portSpot(id, 9, 5), said: new RegExp([...names, ...port].map((name) => plainWords(name)).join("|")) })),
];
export const isle = (id: IsleId): Isle => ISLES.find((entry) => entry.id === id)!;
export const hearIsle = (text: string): IsleId | null => ISLES.find(({ said }) => said.test(text))?.id ?? null;
/** The pier one stands on, near enough to the captain to talk. */
export const pierNear = (player: Spot): Isle | null => ISLES.find(({ pier }) => Math.abs(pier.x - player.x) + Math.abs(pier.y - player.y) <= 1) ?? null;
export const fare = (from: IsleId, to: IsleId): number => 20 + 25 * Math.abs(ISLES.findIndex(({ id }) => id === from) - ISLES.findIndex(({ id }) => id === to));

type Result = { ok: boolean; player: PlayerState; message: string };
const refusal = (player: PlayerState, lang: Lang, pt: string, en: string): Result => ({ ok: false, player, message: lang === "pt" ? `REGRA BLOQUEADA: ${pt}` : `RULE BLOCKED: ${en}` });

export function sail(player: PlayerState, fighting: boolean, to: IsleId, lang: Lang): Result {
  const here = pierNear(player);
  const goal = isle(to);
  if (fighting || !here) return refusal(player, lang, "O barco sai do píer. Fale com o capitão na ponta dele.", "The boat leaves from the pier. Talk to the captain at the end of it.");
  if (here.id === to) return refusal(player, lang, `Você já está aqui: ${goal.names.pt}.`, `You are already here: ${goal.names.en}.`);
  const price = fare(here.id, to);
  const paid = spendGoldValue(player, price);
  if (!paid) return refusal(player, lang, `A passagem custa ${price} de ouro.`, `The passage costs ${price} gold.`);
  return { ok: true, player: { ...paid, ...goal.pier, facing: "east" }, message: lang === "pt" ? `Terra à vista: ${goal.names.pt}. Nível sugerido: ${goal.level}. A passagem custou ${price} de ouro.` : `Land ahead: ${goal.names.en}. Suggested level: ${goal.level}. The passage cost ${price} gold.` };
}

// ---------------------------------------------------------------- the way spoken

export const VIA_DUST = 2;
export const VIA_MS = 3 * 60_000;
export const knowsWay = (player: PlayerState, to: IsleId): boolean => (player.progress.secrets ?? []).includes(`way:${to}`);
export const viaWait = (player: PlayerState, now: number): number => Math.max(0, Math.ceil(((player.progress.viaAt ?? 0) + VIA_MS - now) / 60_000));

/** "Via Miragem": from anywhere out of a fight to the stone of an isle, for half the mana and a little dust. */
export function via(player: PlayerState, fighting: boolean, to: IsleId, lang: Lang, now: number): Result {
  const { names, stone } = isle(to);
  if (fighting || player.run) return refusal(player, lang, "Via não funciona em batalha nem dentro de masmorra com chave.", "Via does not work in a fight, nor inside a locked dungeon.");
  if (!knowsWay(player, to)) return refusal(player, lang, `Você ainda não tocou a pedra de ${names.pt}. Ela fica na cidade da ilha.`, `You have not touched the stone of ${names.en} yet. It stands in the city of the isle.`);
  const wait = viaWait(player, now);
  if (wait > 0) return refusal(player, lang, `Via recarrega em ${wait} min.`, `Via is ready in ${wait} min.`);
  const mana = Math.ceil(player.maxMana / 2);
  if (player.mana < mana) return refusal(player, lang, `Via precisa de ${mana} de mana.`, `Via needs ${mana} mana.`);
  if (ownedMaterial(player, "dust") < VIA_DUST) return refusal(player, lang, `Via gasta ${VIA_DUST} Poeiras Elementais. Monstros de nível 5 ou mais deixam.`, `Via takes ${VIA_DUST} Elemental Dust. Monsters of level 5 and up leave it.`);
  const paid = spendMaterials(player, { dust: VIA_DUST })!;
  return { ok: true, player: { ...paid, ...stone, mana: player.mana - mana, progress: { ...paid.progress, viaAt: now } }, message: lang === "pt" ? `Via ${names.pt}. A pedra lembrou de você.` : `Via ${names.en}. The stone remembered you.` };
}
export const isleOf = (spot: Spot): IsleId => isleAt(spot.x, spot.y);
