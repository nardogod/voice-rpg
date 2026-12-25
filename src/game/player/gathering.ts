import { MONSTERS } from "../content/data";
import type { Lang, MaterialId, PlayerState, TradeId } from "../types";
import { at } from "../content/world";
import { masteredWorkshop, toolTier } from "./crafting";
import { HIDE_LEVELS, LINES, LINE_IDS, TIER_NEEDS, TOOL_HIDE, TOOL_SPEED } from "../content/tiers";
import { MATERIALS } from "./progress";

/**
 * Work for whoever would rather not fight. One word starts it and the character goes on alone until
 * the spot is spent. Each unit goes straight to the crafting bag, which weighs nothing and is lost on death.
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
  ...nodes("mining", "ore", 1, [at("vale", 15, 5), at("mine", 12, 9), at("mine", 2, 7), at("desert", 3, 5), at("lair", 9, 8)]),
  ...nodes("woodcutting", "wood", 1, [at("forest", 1, 2), at("forest", 1, 4), at("forest", 9, 1), at("warroad", 1, 9), at("warroad", 15, 4)]),
  ...nodes("harvesting", "fiber", 1, [at("vale", 23, 6), at("vale", 25, 6), at("swamp", 6, 1), at("swamp", 1, 7), at("forest", 11, 5)]),
  ...nodes("mining", "silverore", 8, [at("mine", 5, 1), at("mine", 16, 3), at("mine", 10, 4), at("crypt", 15, 7)]),
  ...nodes("woodcutting", "oak", 8, [at("warroad", 6, 1), at("warroad", 11, 1), at("warroad", 5, 10), at("swamp", 16, 8)]),
  ...nodes("harvesting", "cotton", 8, [at("swamp", 16, 3), at("desert", 13, 1), at("desert", 1, 9), at("desert", 16, 9)]),
  ...nodes("mining", "blackore", 15, [at("ashlands", 15, 2), at("ashlands", 3, 6), at("sanctum", 4, 9)]),
  ...nodes("woodcutting", "ironwood", 15, [at("ashlands", 1, 10), at("glacier", 13, 9), at("glacier", 5, 2)]),
  ...nodes("harvesting", "moonfiber", 15, [at("glacier", 10, 10), at("glacier", 15, 3), at("glacier", 2, 6)]),
  ...nodes("mining", "starore", 25, [at("reef", 16, 1), at("reef", 7, 10), at("lair", 16, 6)]),
  ...nodes("woodcutting", "amberwood", 25, [at("reef", 4, 1), at("reef", 1, 7), at("garden", 1, 9)]),
  ...nodes("harvesting", "sunfiber", 25, [at("garden", 14, 3), at("garden", 5, 1), at("reef", 14, 8)]),
  ...nodes("mining", "voidore", 35, [at("citadel", 2, 1), at("citadel", 12, 10), at("citadel", 16, 6)]),
  ...nodes("woodcutting", "glasswood", 35, [at("garden", 16, 9), at("garden", 9, 10), at("citadel", 7, 1)]),
  ...nodes("harvesting", "voidfiber", 35, [at("citadel", 1, 7), at("citadel", 12, 2), at("garden", 1, 2)]),
];

export const MAX_TRADE_SKILL = 50;
const NODE_UNITS = 45;
const NODE_REST_MS = 120_000;
/** Extra Cap that each cape of mastery lends. */
export const CAP_PER_CAPE = 12;
/** Experience for each unit, by step of the ladder. */
export const UNIT_XP = [5, 8, 16, 24, 26];

/** Experience for the next level. The last ones take hours, or the cape would mean nothing. */
export const tradeSkillXp = (level: number): number => Math.round(40 * 1.165 ** (level - 1));

export function tradeSkill(player: PlayerState, trade: TradeId): { level: number; xp: number; next: number } {
  return levelAt(player.progress.trades?.[trade] ?? 0);
}

/** Level of a trade or craft with this much experience in all. */
export function levelAt(total: number): { level: number; xp: number; next: number } {
  let xp = total;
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
  return gathered + (masteredWorkshop(player) ? 1 : 0);
}
export const capeName = (tier: number, lang: Lang): string =>
  tier >= MASTERIES ? (lang === "pt" ? "Capa Máxima" : "Max Cape") : lang === "pt" ? `Capa da Maestria ${tier}` : `Cape of Mastery ${tier}`;


// ---------------------------------------------------------------- gathering

/** Milliseconds for one unit: a trained hand is up to twice as fast, a good tool half as fast again, and capes help a little. */
export function unitMs(player: PlayerState, node: GatherNode): number {
  const { level } = tradeSkill(player, node.trade);
  return Math.round(2600 / (1 + (level - node.needs) / 50 + toolTier(player, node.trade) * TOOL_SPEED + capeTier(player) * 0.04));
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
  if (!nodeReady(player, node, now)) return no("Este ponto acabou. Ele volta em até dois minutos.", "This spot is spent. It comes back within two minutes.");
  return {
    ok: true,
    player: { ...player, dig: { node: node.id, left: NODE_UNITS, x: player.x, y: player.y } },
    message: pt ? `${trade.verb.pt}: ${MATERIALS[node.material].namePt}. Eu continuo sozinho até este ponto acabar.` : `${trade.verb.en}: ${MATERIALS[node.material].name}. I go on alone until this spot is spent.`,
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
  const got = Math.min(dig.left, random() < (level - node.needs) * 0.01 ? 2 : 1);
  const trained = trainTrade(player, node.trade, UNIT_XP[TIER_NEEDS.indexOf(node.needs)] * got, lang);
  const materials = { ...player.progress.materials, [node.material]: (player.progress.materials[node.material] ?? 0) + got };
  const next: PlayerState = { ...trained.player, progress: { ...trained.player.progress, materials }, dig: { ...dig, left: dig.left - got } };
  const lines = trained.line ? [trained.line] : [];
  if (dig.left - got > 0) return { player: next, got, lines, done: null };
  const { dig: _over, ...resting } = next;
  const taken = `${MATERIALS[node.material][pt ? "namePt" : "name"]}: ${materials[node.material]}`;
  const done = pt ? `Este ponto acabou e volta em dois minutos. ${taken} na bolsa de criação.` : `This spot is spent and comes back in two minutes. ${taken} in the crafting bag.`;
  return { player: { ...resting, spent: { ...next.spent, [node.id]: now + NODE_REST_MS } }, got, lines, done };
}

// ---------------------------------------------------------------- skinning

const HIDES = new Set(["wolf", "bear", "snake", "rat", "gravel_mole", "mire_toad", "reed_stalker", "vault_bat", "dune_harpy", "sand_ray", "ember_newt", "ash_hound", "frost_hydra", "minotaur", "dragon", "tide_serpent", "glass_stag", "void_hound"]);

/** Every beast that falls teaches a little. The stronger it was, the better the hide, for a hand that knows how to take it. */
export function skin(player: PlayerState, templateId: string, lang: Lang, random: () => number = Math.random): { player: PlayerState; lines: string[]; got: [MaterialId, number] | null } {
  if (!HIDES.has(templateId)) return { player, lines: [], got: null };
  const monster = MONSTERS[templateId];
  const { level } = tradeSkill(player, "skinning");
  const trained = trainTrade(player, "skinning", 6 + monster.level * 3, lang);
  const tier = HIDE_LEVELS.filter((from, i) => monster.level >= from && level >= TIER_NEEDS[i]).length - 1;
  const sure = tier === 0 ? 0 : 2 + Math.floor((level - TIER_NEEDS[tier]) / 10);
  const luck = random() < 0.2 + level * 0.02 + toolTier(player, "skinning") * TOOL_HIDE ? 1 + Math.floor(level / 20) : 0;
  const got = sure + luck;
  return { player: trained.player, lines: trained.line ? [trained.line] : [], got: got > 0 ? [LINES.leather.raw[tier].id, got] : null };
}

// ---------------------------------------------------------------- bundles

/** Ten of a material tied together: an item like any other, to trade with a friend or to sell. */
export const BUNDLE = 10;
export const BUNDLED: MaterialId[] = [...LINE_IDS.flatMap((line) => [...LINES[line].raw, ...LINES[line].made].map((entry) => entry.id)), "silk", "tusk"];
export const bundleId = (material: MaterialId): string => `bundle_${material}`;

