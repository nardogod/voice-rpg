import { MONSTERS } from "../content/data";
import { getZoneAt } from "../helpers";
import type { Lang, MaterialId, PlayerState, TradeId } from "../types";
import { at } from "../content/world";
import { tradeLevel, MAX_TRADE } from "./crafting";
import { MATERIALS } from "./progress";

/**
 * Work for whoever would rather not fight. One word starts it and the character goes on alone until
 * the load is full. The load only counts once it reaches the village, and dying loses it.
 */
export const TRADES: Record<TradeId, { pt: string; en: string; verb: Record<Lang, string> }> = {
  mining: { pt: "Mineração", en: "Mining", verb: { pt: "Minerar", en: "Mine" } },
  woodcutting: { pt: "Lenha", en: "Woodcutting", verb: { pt: "Cortar lenha", en: "Chop wood" } },
  harvesting: { pt: "Colheita", en: "Harvesting", verb: { pt: "Colher", en: "Harvest" } },
  skinning: { pt: "Esfola", en: "Skinning", verb: { pt: "Esfolar", en: "Skin" } },
  hunting: { pt: "Caça", en: "Hunting", verb: { pt: "Caçar", en: "Hunt" } },
};
export const TRADE_IDS = Object.keys(TRADES) as TradeId[];

export interface GatherNode { id: string; trade: TradeId; material: MaterialId; needs: number; x: number; y: number }
const nodes = (trade: TradeId, material: MaterialId, needs: number, spots: { x: number; y: number }[]): GatherNode[] => spots.map((spot, i) => ({ id: `${material}_${i + 1}`, trade, material, needs, ...spot }));
export const GATHER_NODES: GatherNode[] = [
  ...nodes("mining", "ore", 1, [at("vale", 5, 5), at("mine", 12, 9), at("mine", 3, 5), at("desert", 3, 5), at("lair", 9, 8)]),
  ...nodes("woodcutting", "wood", 1, [at("forest", 1, 2), at("forest", 1, 4), at("forest", 9, 1), at("warroad", 1, 9), at("warroad", 15, 4)]),
  ...nodes("harvesting", "fiber", 1, [at("vale", 13, 6), at("vale", 15, 6), at("swamp", 6, 1), at("swamp", 1, 7), at("forest", 11, 5)]),
  ...nodes("mining", "blackore", 15, [at("ashlands", 15, 2), at("ashlands", 3, 6), at("sanctum", 4, 9)]),
  ...nodes("woodcutting", "ironwood", 15, [at("ashlands", 1, 10), at("glacier", 13, 9), at("glacier", 5, 2)]),
  ...nodes("harvesting", "moonfiber", 15, [at("glacier", 10, 10), at("glacier", 15, 3), at("glacier", 2, 6)]),
];

export const MAX_TRADE_SKILL = 50;
const NODE_UNITS = 45;
const NODE_REST_MS = 120_000;
export const HAUL = 40;
export const HAUL_PER_CAPE = 12;
const UNIT_XP: Partial<Record<MaterialId, number>> = { ore: 5, wood: 5, fiber: 5, blackore: 18, ironwood: 18, moonfiber: 18 };

/** Experience for the next level. The last ones take hours, or the cape would mean nothing. */
export const tradeSkillXp = (level: number): number => Math.round(40 * 1.165 ** (level - 1));

export function tradeSkill(player: PlayerState, trade: TradeId): { level: number; xp: number; next: number } {
  let xp = player.progress.trades?.[trade] ?? 0;
  let level = 1;
  while (level < MAX_TRADE_SKILL && xp >= tradeSkillXp(level)) xp -= tradeSkillXp(level++);
  return level === MAX_TRADE_SKILL ? { level, xp: 0, next: 0 } : { level, xp, next: tradeSkillXp(level) };
}

export function trainTrade(player: PlayerState, trade: TradeId, xp: number, lang: Lang): { player: PlayerState; line: string | null } {
  const before = tradeSkill(player, trade).level;
  const trades = { ...player.progress.trades, [trade]: (player.progress.trades?.[trade] ?? 0) + Math.max(0, Math.round(xp)) };
  const next = { ...player, progress: { ...player.progress, trades } };
  const { level } = tradeSkill(next, trade);
  if (level === before) return { player: next, line: null };
  const name = TRADES[trade][lang];
  if (level === MAX_TRADE_SKILL) return { player: next, line: lang === "pt" ? `${name} no nível máximo! A capa da maestria é sua.` : `${name} at its highest! The cape of mastery is yours.` };
  return { player: next, line: lang === "pt" ? `${name} subiu para ${level}!` : `${name} is now ${level}!` };
}

// ---------------------------------------------------------------- capes

/** How many crafts are mastered, the workshop included. All of them make the Max Cape. */
export const MASTERIES = TRADE_IDS.length + 1;
export function capeTier(player: PlayerState): number {
  const gathered = TRADE_IDS.filter((trade) => tradeSkill(player, trade).level >= MAX_TRADE_SKILL).length;
  return gathered + (tradeLevel(player).level >= MAX_TRADE ? 1 : 0);
}
export const capeName = (tier: number, lang: Lang): string =>
  tier >= MASTERIES ? (lang === "pt" ? "Capa Máxima" : "Max Cape") : lang === "pt" ? `Capa da Maestria ${tier}` : `Cape of Mastery ${tier}`;

export const haulSize = (player: PlayerState): number => HAUL + capeTier(player) * HAUL_PER_CAPE;
export const haulCount = (player: PlayerState): number => Object.values(player.progress.haul ?? {}).reduce((sum, qty) => sum + qty, 0);

// ---------------------------------------------------------------- gathering

/** Milliseconds for one unit: a trained hand is up to twice as fast, and capes help a little. */
export function unitMs(player: PlayerState, node: GatherNode): number {
  const { level } = tradeSkill(player, node.trade);
  return Math.round(2600 / (1 + (level - node.needs) / 50 + capeTier(player) * 0.04));
}

export const nodeReady = (player: PlayerState, node: GatherNode, now: number): boolean => (player.spent?.[node.id] ?? 0) <= now;
export const nodeNear = (player: PlayerState): GatherNode | null =>
  GATHER_NODES.find((node) => Math.max(Math.abs(node.x - player.x), Math.abs(node.y - player.y)) <= 1) ?? null;
export const nodeOf = (id: string): GatherNode => GATHER_NODES.find((node) => node.id === id)!;

type Result = { ok: boolean; player: PlayerState; message: string };

export function startGathering(player: PlayerState, inFight: boolean, lang: Lang, now = Date.now()): Result {
  const pt = lang === "pt";
  const no = (ptText: string, enText: string): Result => ({ ok: false, player, message: pt ? ptText : enText });
  const node = nodeNear(player);
  if (inFight) return no("Termine a luta antes de coletar.", "Finish the fight before gathering.");
  if (!node) return no("Não há nada para coletar aqui. Procure veios, troncos e linho no mapa.", "There is nothing to gather here. Look for veins, logs and flax on the map.");
  const trade = TRADES[node.trade];
  if (tradeSkill(player, node.trade).level < node.needs) return no(`${MATERIALS[node.material].namePt} exige ${trade.pt} ${node.needs}. A sua é ${tradeSkill(player, node.trade).level}.`, `${MATERIALS[node.material].name} needs ${trade.en} ${node.needs}. Yours is ${tradeSkill(player, node.trade).level}.`);
  if (haulCount(player) >= haulSize(player)) return no("A carga está cheia. Leve para a vila.", "The load is full. Take it to the village.");
  if (!nodeReady(player, node, now)) return no("Este ponto acabou. Ele volta em até dois minutos.", "This spot is spent. It comes back within two minutes.");
  return {
    ok: true,
    player: { ...player, dig: { node: node.id, left: NODE_UNITS, x: player.x, y: player.y } },
    message: pt ? `${trade.verb.pt}: ${MATERIALS[node.material].namePt}. Eu continuo sozinho até encher a carga.` : `${trade.verb.en}: ${MATERIALS[node.material].name}. I go on alone until the load is full.`,
  };
}

/** One unit of work. `done` says why it stopped, when it did. */
export function gatherOnce(player: PlayerState, inFight: boolean, lang: Lang, random: () => number = Math.random, now = Date.now()): { player: PlayerState; got: number; lines: string[]; done: string | null } {
  const pt = lang === "pt";
  const { dig } = player;
  const { dig: _dig, ...still } = player;
  if (!dig) return { player, got: 0, lines: [], done: null };
  if (inFight || player.dead || player.x !== dig.x || player.y !== dig.y) return { player: still, got: 0, lines: [], done: pt ? "Você parou de coletar." : "You stopped gathering." };
  const node = nodeOf(dig.node);
  const { level } = tradeSkill(player, node.trade);
  const room = haulSize(player) - haulCount(player);
  const got = Math.min(room, dig.left, random() < (level - node.needs) * 0.01 ? 2 : 1);
  const trained = trainTrade(player, node.trade, (UNIT_XP[node.material] ?? 5) * got, lang);
  const haul = { ...player.progress.haul, [node.material]: (player.progress.haul?.[node.material] ?? 0) + got };
  let next: PlayerState = { ...trained.player, progress: { ...trained.player.progress, haul }, dig: { ...dig, left: dig.left - got } };
  const lines = trained.line ? [trained.line] : [];
  const full = haulCount(next) >= haulSize(next);
  const empty = dig.left - got <= 0;
  if (!full && !empty) return { player: next, got, lines, done: null };
  const { dig: _over, ...resting } = next;
  next = empty ? { ...resting, spent: { ...next.spent, [node.id]: now + NODE_REST_MS } } : resting;
  const done = full ? (pt ? `Carga cheia: ${haulSize(next)}. Leve para a vila.` : `The load is full: ${haulSize(next)}. Take it to the village.`) : pt ? "Este ponto acabou." : "This spot is spent.";
  return { player: next, got, lines, done };
}

/** In the village the load becomes material for the workshop. */
export function unload(player: PlayerState, lang: Lang): { player: PlayerState; line: string } | null {
  if (haulCount(player) === 0 || getZoneAt(player.x, player.y) !== "village") return null;
  const materials = { ...player.progress.materials };
  const parts: string[] = [];
  for (const [id, qty] of Object.entries(player.progress.haul ?? {}) as [MaterialId, number][]) {
    if (qty <= 0) continue;
    materials[id] = (materials[id] ?? 0) + qty;
    parts.push(`${lang === "pt" ? MATERIALS[id].namePt : MATERIALS[id].name} x${qty}`);
  }
  return { player: { ...player, progress: { ...player.progress, materials, haul: {} } }, line: lang === "pt" ? `Carga entregue: ${parts.join(", ")}.` : `Load delivered: ${parts.join(", ")}.` };
}

// ---------------------------------------------------------------- skinning

const HIDES = new Set(["wolf", "bear", "snake", "rat", "mire_toad", "reed_stalker", "vault_bat", "dune_harpy", "ember_newt", "ash_hound", "frost_hydra", "minotaur", "dragon"]);
/** From this level on a beast gives the thick hide, to whoever knows how to take it. */
const GREAT_BEAST = 13;

/** Every beast that falls teaches a little, and a trained hand wastes less of the hide. */
export function skin(player: PlayerState, templateId: string, lang: Lang, random: () => number = Math.random): { player: PlayerState; lines: string[]; got: [MaterialId, number] | null } {
  if (!HIDES.has(templateId)) return { player, lines: [], got: null };
  const monster = MONSTERS[templateId];
  const { level } = tradeSkill(player, "skinning");
  const trained = trainTrade(player, "skinning", 6 + monster.level * 3, lang);
  const great = monster.level >= GREAT_BEAST && level >= 15;
  const extra = great ? 3 + Math.floor((level - 15) / 12) : random() < 0.2 + level * 0.02 ? 1 + Math.floor(level / 20) : 0;
  return { player: trained.player, lines: trained.line ? [trained.line] : [], got: extra > 0 ? [great ? "thickhide" : "hide", extra] : null };
}

// ---------------------------------------------------------------- bundles

/** Ten of a material tied together: an item like any other, to trade with a friend or to sell. */
export const BUNDLE = 10;
export const BUNDLED: MaterialId[] = ["hide", "ore", "wood", "fiber", "silk", "tusk", "blackore", "ironwood", "moonfiber", "thickhide"];
export const bundleId = (material: MaterialId): string => `bundle_${material}`;

