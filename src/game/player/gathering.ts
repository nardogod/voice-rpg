import { openWings } from "./wings";
import { REALMS, REALM_BEASTS } from "../content/realms";
import { FAR_DEEP_Y, FAR_Y } from "../content/atlas";
import { advanceDaily } from "./daily";
import { MONSTERS } from "../content/data";
import type { Lang, MaterialId, PlayerState, TradeId, ZoneId } from "../types";
import { GROUND_GRID, INITIAL_SPAWNS, MAP_W, NPCS, TILE_GRID, WORLD_H, at, dice, isWild, stairsAt, zoneAt } from "../content/world";
import { masteredWorkshop, toolName, toolTier } from "./crafting";
import type { LineId } from "../types";
import { MAX_TRADE_SKILL, HIDE_LEVELS, LINES, LINE_IDS, TIER_NEEDS, TOOL_HIDE, TOOL_SPEED } from "../content/tiers";
export { MAX_TRADE_SKILL };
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

export interface GatherNode { id: string; trade: TradeId; material: MaterialId; needs: number; x: number; y: number; /** 0 common, 1 rich, 2 ancient: more to take, and better finds. */ grade: number; /** Grew by itself: nobody walks through it. */ wild?: boolean }
const nodes = (trade: TradeId, material: MaterialId, needs: number, spots: { x: number; y: number }[]): GatherNode[] => spots.map((spot, i) => ({ id: `${material}_${i + 1}`, trade, material, needs, ...spot, grade: 0 }));
const PLANTED: GatherNode[] = [
  ...nodes("mining", "ore", TIER_NEEDS[0], [at("caves", 17, 12), at("mine", 12, 9), at("mine", 2, 7), at("desert", 3, 5), at("lair", 9, 8)]),
  ...nodes("woodcutting", "wood", TIER_NEEDS[0], [at("forest", 1, 2), at("forest", 1, 4), at("forest", 9, 1), at("warroad", 1, 9), at("warroad", 15, 4)]),
  ...nodes("harvesting", "fiber", TIER_NEEDS[0], [at("farms", 10, 8), at("farms", 22, 8), at("swamp", 6, 1), at("swamp", 1, 7), at("forest", 11, 5)]),
  ...nodes("mining", "silverore", TIER_NEEDS[1], [at("mine", 5, 1), at("mine", 16, 3), at("mine", 10, 4), at("crypt", 15, 7)]),
  ...nodes("woodcutting", "oak", TIER_NEEDS[1], [at("warroad", 6, 1), at("warroad", 11, 1), at("warroad", 5, 10), at("swamp", 16, 8)]),
  ...nodes("harvesting", "cotton", TIER_NEEDS[1], [at("swamp", 16, 3), at("desert", 13, 1), at("desert", 1, 9), at("desert", 16, 9)]),
  ...nodes("mining", "blackore", TIER_NEEDS[2], [at("ashlands", 15, 2), at("ashlands", 3, 6), at("sanctum", 4, 9)]),
  ...nodes("woodcutting", "ironwood", TIER_NEEDS[2], [at("ashlands", 1, 10), at("glacier", 13, 9), at("glacier", 5, 2)]),
  ...nodes("harvesting", "moonfiber", TIER_NEEDS[2], [at("glacier", 10, 10), at("glacier", 15, 3), at("glacier", 2, 6)]),
  ...nodes("mining", "starore", TIER_NEEDS[3], [at("reef", 16, 1), at("reef", 7, 10), at("lair", 16, 6)]),
  ...nodes("woodcutting", "amberwood", TIER_NEEDS[3], [at("reef", 4, 1), at("reef", 1, 7), at("garden", 1, 9)]),
  ...nodes("harvesting", "sunfiber", TIER_NEEDS[3], [at("garden", 14, 3), at("garden", 5, 1), at("reef", 14, 8)]),
  ...nodes("mining", "voidore", TIER_NEEDS[4], [at("citadel", 2, 1), at("citadel", 12, 10), at("citadel", 16, 6)]),
  ...nodes("woodcutting", "glasswood", TIER_NEEDS[4], [at("garden", 16, 9), at("garden", 9, 10), at("citadel", 7, 1)]),
  ...nodes("harvesting", "voidfiber", TIER_NEEDS[4], [at("citadel", 1, 7), at("citadel", 12, 2), at("garden", 1, 2)]),
];

/** What grows and lies in the open land of each place, by step of the ladder, and how many spots there are. */
const GROWS: Partial<Record<ZoneId, [count: number, ...kinds: [LineId, number][]]>> = {
  meadows: [44, ["wood", 0], ["cloth", 0], ["metal", 0]], farms: [14, ["cloth", 0], ["wood", 0]], lake: [14, ["cloth", 0], ["wood", 0], ["cloth", 1]], forest: [26, ["wood", 0], ["wood", 1], ["wood", 0], ["cloth", 0]], hills: [22, ["metal", 0], ["metal", 1], ["wood", 1]],
  havoc: [10, ["metal", 0], ["wood", 1]], swamp: [28, ["cloth", 0], ["cloth", 1], ["wood", 1]], warroad: [22, ["metal", 0], ["wood", 1], ["metal", 1]], fortress: [18, ["metal", 1], ["wood", 1]],
  desert: [28, ["metal", 1], ["cloth", 1]], oasis: [16, ["cloth", 1], ["wood", 1]], canyon: [20, ["metal", 1], ["metal", 2]], pyramid: [16, ["metal", 1], ["metal", 2]], ruins: [18, ["cloth", 1], ["metal", 2]],
  glacier: [24, ["wood", 2], ["cloth", 2], ["metal", 2]], icelake: [16, ["cloth", 2], ["wood", 2]], ashlands: [24, ["metal", 2], ["wood", 2]], crater: [16, ["metal", 2]],
  reef: [24, ["wood", 3], ["cloth", 3], ["metal", 3]], wreck: [16, ["wood", 3], ["metal", 3]], ...Object.fromEntries(REALMS.flatMap(({ id, from }) => (["one", "two", "three"] as const).map((part, i) => [`${id}_${part}`, [12, ["metal", from < 66 ? 5 : 6], ["wood", from < 66 ? 5 : 6], ["cloth", from < 66 ? 5 : 6]].filter((_, k) => k === 0 || k - 1 !== i)]))),
  thunder: [16, ["metal", 4], ["wood", 4]], amber: [16, ["wood", 4], ["wood", 3]], homestead: [16, ["cloth", 4]], ribs: [14, ["metal", 4]], brink: [10, ["cloth", 4], ["metal", 4]], garden: [26, ["cloth", 3], ["wood", 4], ["cloth", 4], ["metal", 4]],
};
function wildNodes(): GatherNode[] {
  const spots = new Map<ZoneId, { x: number; y: number }[]>();
  const born = new Set(INITIAL_SPAWNS.flatMap((beast) => [-1, 0, 1].flatMap((j) => [-1, 0, 1].map((i) => (beast.y + j) * MAP_W + beast.x + i))));
  const open = (x: number, y: number) => ["grass", "dark_grass", "mud", "sand", "snow", "basalt"].includes(TILE_GRID[y]?.[x]) || (y >= FAR_Y && TILE_GRID[y]?.[x] === "crypt_floor");
  for (let y = 4; y < FAR_DEEP_Y - 4; y += 1) for (let x = 4; x < MAP_W - 4; x += 1) {
    if (y >= WORLD_H - 4 && y < FAR_Y + 4) continue;
    if (!(zoneAt(x, y) in GROWS) || !isWild(x, y) || ![-1, 0, 1].every((j) => [-1, 0, 1].every((i) => open(x + i, y + j)))) continue;
    if (stairsAt(x, y) || NPCS.some((npc) => Math.hypot(npc.x - x, npc.y - y) < 3) || PLANTED.some((node) => Math.hypot(node.x - x, node.y - y) < 4) || born.has(y * MAP_W + x)) continue;
    spots.set(zoneAt(x, y), [...(spots.get(zoneAt(x, y)) ?? []), { x, y }]);
  }
  const out: GatherNode[] = [];
  for (const [zone, [count, ...kinds]] of Object.entries(GROWS) as [ZoneId, [number, ...[LineId, number][]]][]) {
    const chosen: { x: number; y: number }[] = [];
    for (const spot of (spots.get(zone) ?? []).sort((a, b) => dice(a.x, a.y, 91) - dice(b.x, b.y, 91))) { if (chosen.length >= count) break; if (chosen.every((other) => Math.hypot(other.x - spot.x, other.y - spot.y) >= 7)) chosen.push(spot); }
    chosen.forEach((spot, i) => {
      const [line, step] = kinds[i % kinds.length];
      const luck = dice(spot.x, spot.y, 92);
      out.push({ id: `wild_${spot.x}_${spot.y}`, trade: LINES[line].trade, material: LINES[line].raw[step].id, needs: TIER_NEEDS[step], ...spot, grade: luck > 0.9 ? 2 : luck > 0.64 ? 1 : 0, wild: true });
    });
  }
  return out;
}
export const GATHER_NODES: GatherNode[] = [...PLANTED, ...wildNodes()];
// The body of a tree or a rock: solid, over whatever ground it stands on.
for (const node of GATHER_NODES) if (node.wild) TILE_GRID[node.y][node.x] = "npc";
export const GRADES: Record<Lang, string>[] = [{ pt: "", en: "" }, { pt: "rico", en: "rich" }, { pt: "ancestral", en: "ancient" }];
export const groundUnder = (node: GatherNode) => GROUND_GRID[node.y][node.x];

export const NODE_UNITS = [45, 70, 110];
export const NODE_REST_MS = 120_000;
/** Extra Cap that each cape of mastery lends. */
export const CAP_PER_CAPE = 12;
/** Experience for each unit, by step of the ladder. */
export const UNIT_XP = [5, 8, 16, 24, 26, 34, 44];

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
/** What hangs on the back, in one number: the cape, and ten for each pair of wings that is open. */
export const backOf = (player: PlayerState): number => capeTier(player) + openWings(player) * 10;
export const capeName = (tier: number, lang: Lang): string =>
  tier >= MASTERIES ? (lang === "pt" ? "Capa Máxima" : "Max Cape") : lang === "pt" ? `Capa da Maestria ${tier}` : `Cape of Mastery ${tier}`;


// ---------------------------------------------------------------- gathering

/**
 * Each step of a trade asks for the tool of that step, besides the skill: iron for the second, silver for the third, and
 * so on. The first is done with what one is born with, and what the first step gives is enough for the first tool.
 */
export const lacksTool = (player: PlayerState, trade: TradeId, step: number): string | null => (toolTier(player, trade) >= step ? null : trade);
export function toolNote(player: PlayerState, trade: TradeId, step: number, lang: Lang): string | null {
  if (!lacksTool(player, trade, step)) return null;
  const name = toolName(trade, step, lang);
  return lang === "pt" ? `Precisa de ${name}. Faça em Jornada (J) > Criar, na cidade.` : `Needs a ${name}. Make it in Journey (J) > Craft, in a city.`;
}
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
  const note = toolNote(player, node.trade, TIER_NEEDS.indexOf(node.needs), lang);
  if (note) return no(note, note);
  if (!nodeReady(player, node, now)) return no("Este ponto acabou. Ele volta em até dois minutos.", "This spot is spent. It comes back within two minutes.");
  return {
    ok: true,
    player: { ...player, dig: { node: node.id, left: NODE_UNITS[node.grade], x: player.x, y: player.y } },
    message: pt ? `${trade.verb.pt}: ${MATERIALS[node.material].namePt}. Eu continuo sozinho até este ponto acabar.` : `${trade.verb.en}: ${MATERIALS[node.material].name}. I go on alone until this spot is spent.`,
  };
}

/** How long the right moment lasts. Enough for a key, and for a word. */
export const MARK_MS = 2100;
export const COMBO = 5;
export interface Work { player: PlayerState; got: number; lines: string[]; done: string | null; /** Something else came out: a gem, dust, a piece of map. */ find?: "piece" | "gem" | "dust" }
/** Takes `amount` units out of the spot, with the experience they are worth. */
function take(player: PlayerState, node: GatherNode, amount: number, lang: Lang, now: number): Work {
  const pt = lang === "pt";
  const dig = player.dig!;
  const got = Math.min(dig.left, amount);
  const trained = trainTrade(player, node.trade, UNIT_XP[TIER_NEEDS.indexOf(node.needs)] * got * (1 + node.grade * 0.2), lang);
  const materials = { ...player.progress.materials, [node.material]: (player.progress.materials[node.material] ?? 0) + got };
  let next: PlayerState = { ...trained.player, progress: { ...trained.player.progress, materials }, dig: { ...dig, left: dig.left - got } };
  const lines = trained.line ? [trained.line] : [];
  // Work of the hands pays its share of the day as rest: experience for the next fights.
  const day = advanceDaily(next, { kind: "gather", much: got }, lang);
  next = day.xp > 0 ? { ...day.player, progress: { ...day.player.progress, rested: (day.player.progress.rested ?? 0) + day.xp * 2 } } : day.player;
  lines.push(...day.lines);
  if (dig.left - got > 0) return { player: next, got, lines, done: null };
  const { dig: _over, ...resting } = next;
  const taken = `${MATERIALS[node.material][pt ? "namePt" : "name"]}: ${materials[node.material]}`;
  const done = pt ? `Este ponto acabou e volta em dois minutos. ${taken} na bolsa de criação.` : `This spot is spent and comes back in two minutes. ${taken} in the crafting bag.`;
  return { player: { ...resting, spent: { ...next.spent, [node.id]: now + NODE_REST_MS } }, got, lines, done };
}
/** One unit of work. `done` says why it stopped, when it did. */
export function gatherOnce(player: PlayerState, inFight: boolean, lang: Lang, random: () => number = Math.random, now = Date.now()): Work {
  const pt = lang === "pt";
  const { dig } = player;
  const { dig: _dig, ...still } = player;
  if (!dig) return { player, got: 0, lines: [], done: null };
  if (inFight || player.dead || player.x !== dig.x || player.y !== dig.y) return { player: still, got: 0, lines: [], done: pt ? "Você parou de coletar." : "You stopped gathering." };
  const node = nodeOf(dig.node);
  const { level } = tradeSkill(player, node.trade);
  // The right moment comes every few blows. One left to pass breaks the run.
  const missed = dig.mark !== undefined && dig.mark <= now;
  const calls = (dig.mark === undefined || missed) && (dig.rest ?? 2) <= 0 && random() < 0.4;
  const beat: PlayerState = { ...player, dig: { ...dig, combo: missed ? 0 : dig.combo, rest: calls ? 3 : Math.max(0, (dig.rest ?? 2) - 1), mark: calls ? now + MARK_MS : missed ? undefined : dig.mark } };
  const work = take(beat, node, random() < (level - node.needs) * 0.01 ? 2 : 1, lang, now);
  const luck = random();
  const rate = 1 + node.grade;
  const find = luck < 0.004 * rate ? "piece" : luck < 0.009 * rate ? "gem" : luck < 0.013 * rate ? "dust" : undefined;
  return find ? { ...work, find } : work;
}
/** The blow at the right moment: more material, and more still for each one in a row. */
export function strikeWell(player: PlayerState, lang: Lang, now = Date.now()): Work & { hit: boolean; combo: number } {
  const { dig } = player;
  if (!dig) return { player, got: 0, lines: [], done: null, hit: false, combo: 0 };
  if (dig.mark === undefined || dig.mark <= now) return { player: { ...player, dig: { ...dig, combo: 0 } }, got: 0, lines: [], done: null, hit: false, combo: 0 };
  const combo = Math.min(COMBO, (dig.combo ?? 0) + 1);
  return { ...take({ ...player, dig: { ...dig, combo, mark: undefined, rest: 3 } }, nodeOf(dig.node), 1 + combo, lang, now), hit: true, combo };
}

// ---------------------------------------------------------------- working alone

/** Gathering while the player is away: a fifth of what the hands would do, for as long as a night. */
export const TOIL_SHARE = 0.2;
export const TOIL_MAX_MS = 10 * 3_600_000;
const stepOf = (material: MaterialId): { trade: TradeId; step: number } | null => { for (const line of LINE_IDS) { const step = LINES[line].raw.findIndex((entry) => entry.id === material); if (step >= 0 && line !== "leather") return { trade: LINES[line].trade, step }; } return null; };
export const TOILS: MaterialId[] = LINE_IDS.filter((line) => line !== "leather").flatMap((line) => LINES[line].raw.map((entry) => entry.id));
export const canToil = (player: PlayerState, material: MaterialId): boolean => { const kind = stepOf(material); return kind !== null && tradeSkill(player, kind.trade).level >= TIER_NEEDS[kind.step] && !lacksTool(player, kind.trade, kind.step); };
/** What keeps somebody from sending the character for this: the skill, or the tool that the workshop makes. Null when nothing does. */
export function toilLack(player: PlayerState, material: MaterialId, lang: Lang): string | null {
  const kind = stepOf(material);
  if (!kind || canToil(player, material)) return null;
  const { level } = tradeSkill(player, kind.trade);
  if (level < TIER_NEEDS[kind.step]) return `${TRADES[kind.trade][lang]} ${level}/${TIER_NEEDS[kind.step]}`;
  return lang === "pt" ? `Falta ${toolName(kind.trade, kind.step, "pt")}: crie na Oficina` : `Needs ${toolName(kind.trade, kind.step, "en")}: make it at the Workshop`;
}
/** Everything that can be asked for, and the next step of each craft, to have something to aim at. */
export const toilList = (player: PlayerState): MaterialId[] => TOILS.filter((id) => { const { trade, step } = stepOf(id)!; return step === 0 || tradeSkill(player, trade).level >= TIER_NEEDS[step - 1]; });
/** Units in an hour of working alone. */
export function toilRate(player: PlayerState, material: MaterialId): number {
  const node = GATHER_NODES.find((entry) => entry.material === material);
  // Walking from spot to spot takes the other half of the time.
  return node ? Math.max(1, Math.round((3_600_000 / unitMs(player, node)) * TOIL_SHARE * 0.5)) : 0;
}
export const toilUnits = (player: PlayerState, now = Date.now()): number => { const { toil } = player.progress; return toil ? Math.floor((Math.min(TOIL_MAX_MS, Math.max(0, now - toil.since)) / 3_600_000) * toilRate(player, toil.material)) : 0; };
export function startToil(player: PlayerState, material: MaterialId, inTown: boolean, lang: Lang, now = Date.now()): Result {
  const pt = lang === "pt";
  const no = (ptText: string, enText: string): Result => ({ ok: false, player, message: pt ? ptText : enText });
  if (player.progress.toil) return no("Você já está coletando sozinho.", "You are already working alone.");
  if (!inTown) return no("Comece a coleta AFK na cidade: é de lá que o personagem sai e para lá que ele volta.", "Start AFK gathering in a city: that is where the character leaves from and comes back to.");
  if (!canToil(player, material)) { const kind = stepOf(material); const note = kind && tradeSkill(player, kind.trade).level >= TIER_NEEDS[kind.step] ? toolNote(player, kind.trade, kind.step, lang) : null; if (note) return no(note, note); return no(kind ? `Exige ${TRADES[kind.trade].pt} ${TIER_NEEDS[kind.step]}.` : "Isso não se coleta assim.", kind ? `Needs ${TRADES[kind.trade].en} ${TIER_NEEDS[kind.step]}.` : "That is not gathered this way."); }
  const { dig: _dig, ...still } = player;
  const name = MATERIALS[material][pt ? "namePt" : "name"];
  return { ok: true, player: { ...still, progress: { ...still.progress, toil: { material, since: now } } }, message: pt ? `Seu personagem saiu para coletar ${name}: cerca de ${toilRate(player, material)} por hora, até ${TOIL_MAX_MS / 3_600_000} horas. Pode fechar o jogo.` : `Your character went out for ${name}: about ${toilRate(player, material)} an hour, up to ${TOIL_MAX_MS / 3_600_000} hours. You can close the game.` };
}
/** Comes home. What was gathered goes straight to the Depot. */
export function endToil(player: PlayerState, lang: Lang, now = Date.now()): Result {
  const pt = lang === "pt";
  const { toil } = player.progress;
  if (!toil) return { ok: false, player, message: pt ? "Você não está em coleta AFK." : "You are not gathering AFK." };
  const kind = stepOf(toil.material)!;
  const units = toilUnits(player, now);
  const { toil: _over, ...rest } = player.progress;
  const home: PlayerState = { ...player, progress: { ...rest, stored: { ...rest.stored, ...(units > 0 ? { [toil.material]: (rest.stored[toil.material] ?? 0) + units } : {}) } } };
  const trained = trainTrade(home, kind.trade, UNIT_XP[kind.step] * units * 0.5, lang);
  const name = MATERIALS[toil.material][pt ? "namePt" : "name"];
  return { ok: true, player: trained.player, message: `${pt ? `De volta! ${units} ${name} guardados no Depot.` : `Back home! ${units} ${name} stored in the Depot.`}${trained.line ? ` ${trained.line}` : ""}` };
}

// ---------------------------------------------------------------- skinning

const HIDES = new Set(["wolf", "bear", "snake", "rat", "gravel_mole", "mire_toad", "reed_stalker", "vault_bat", "dune_harpy", "sand_ray", "ember_newt", "ash_hound", "frost_hydra", "minotaur", "dragon", "tide_serpent", "jade_frog", "mirror_eel", "angler", "abyss_ray", "storm_ram", "bolt_raptor", "amber_bear", "marrow_hound", "unfinished_dragon", "glass_stag", "void_hound", ...REALM_BEASTS.filter(({ type }) => type === "beast" || type === "reptile" || type === "dragon").map(({ id }) => id)]);

export const hasHide = (templateId: string): boolean => HIDES.has(templateId);
/** The step of the hide this hand would take from this beast: as good as the beast and the skill allow. */
export const hideStep = (player: PlayerState, templateId: string): number => { const { level } = tradeSkill(player, "skinning"); return HIDE_LEVELS.filter((from, i) => MONSTERS[templateId].level >= from && level >= TIER_NEEDS[i]).length - 1; };
/** Every beast that is skinned teaches a little. The stronger it was, the better the hide, for a hand that knows how to take it. */
export function skin(player: PlayerState, templateId: string, lang: Lang, random: () => number = Math.random): { player: PlayerState; lines: string[]; got: [MaterialId, number] | null } {
  if (!HIDES.has(templateId)) return { player, lines: [], got: null };
  const monster = MONSTERS[templateId];
  const { level } = tradeSkill(player, "skinning");
  const trained = trainTrade(player, "skinning", 8 + monster.level * 4, lang);
  const tier = hideStep(player, templateId);
  const sure = tier === 0 ? 0 : 2 + Math.floor((level - TIER_NEEDS[tier]) / 10);
  const luck = random() < 0.2 + level * 0.02 + toolTier(player, "skinning") * TOOL_HIDE ? 1 + Math.floor(level / 20) : 0;
  // The knife never comes back empty: the work was done by hand.
  const got = Math.max(1, sure + luck);
  return { player: trained.player, lines: trained.line ? [trained.line] : [], got: [LINES.leather.raw[tier].id, got] };
}

// ---------------------------------------------------------------- bundles

/** Ten of a material tied together: an item like any other, to trade with a friend or to sell. */
export const BUNDLE = 10;
export const BUNDLED: MaterialId[] = [...LINE_IDS.flatMap((line) => [...LINES[line].raw, ...LINES[line].made].map((entry) => entry.id)), "silk", "tusk"];
export const bundleId = (material: MaterialId): string => `bundle_${material}`;

