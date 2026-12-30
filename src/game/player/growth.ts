import { knowsArt } from "../battle/state";
import { opensAt, trailArts, VITA } from "../battle/arts";
import { BLOCK_MOST, BLOCK_STEP, TAUGHT } from "../battle/might";
import { trailOf } from "../battle/state";
import { BRANCH_GROWTH } from "../combat/stats";
import { ITEMS } from "../content/data";
import { LINES, LINE_IDS, TIER_NEEDS, TOOL_HIDE, TOOL_SPEED } from "../content/tiers";
import type { CraftId, Lang, MasteryId, MaterialId, PlayerState, SkillId, TradeId } from "../types";
import { CRAFTS, CRAFT_IDS, craftSkill, recipesFor, toolName } from "./crafting";
import { MAX_TRADE_SKILL, TRADES, TRADE_IDS, tradeSkill } from "./gathering";
import { MASTERIES, MAX_MASTERY, BOTH, FULL_EDGE, MILESTONES, armOfTrail, edgeOf, edgeSum, isArm, masteryById, masteryName, masteryOf, perkText, perksOf } from "./mastery";
import { forceOf, trailIn } from "./calling";
import { WINGS, wingName } from "./wings";
import { trailBlock } from "../combat/weapons";
import { ELITE_HUNTING } from "./progress";
import { SKILL_IDS, SKILL_LABELS, armSkill, skillCounted } from "./skills";

/**
 * The road of everything that grows: what one more level gives, and what each level opens. The windows and the
 * notice of a level gained read it from here, and it reads the rules themselves, so it never promises
 * what the game does not give.
 */
export type GrowId = MasteryId | TradeId | CraftId;
export interface Opening { icon?: { item: string } | { material: MaterialId } | { art: string }; text: string }
export interface Milestone { level: number; opens: Opening[] }
export interface Road { name: string; level: number; max: number; xp: number; next: number; /** What the levels gained so far add up to. */ now: string; /** What each level brings. */ each: string; steps: Milestone[] }

const isCraft = (id: string): id is CraftId => (CRAFT_IDS as string[]).includes(id);
const isMastery = (id: string): id is MasteryId => MASTERIES.some((entry) => entry.id === id);
const pct = (value: number, lang: Lang): string => `${(Math.round(value * 10) / 10).toLocaleString(lang === "pt" ? "pt-BR" : "en")}%`;
export const GROW_IDS: GrowId[] = [...MASTERIES.map((entry) => entry.id), ...CRAFT_IDS, ...TRADE_IDS];

function gather(list: [number, Opening][]): Milestone[] {
  const byLevel = new Map<number, Opening[]>();
  for (const [level, opening] of list) byLevel.set(level, [...(byLevel.get(level) ?? []), opening]);
  return [...byLevel].sort((a, b) => a[0] - b[0]).map(([level, opens]) => ({ level, opens }));
}

function masteryRoad(player: PlayerState, id: MasteryId, lang: Lang): Road {
  const pt = lang === "pt";
  const def = masteryById(id);
  const state = masteryOf(player, id);
  const edge = edgeOf(id);
  const arm = isArm(id) && player.progress?.callings !== undefined;
  const force = forceOf(player);
  const say = (value: number) => edge.kind === "guard" ? (pt ? `recebe ${pct(value, lang)} menos dano` : `takes ${pct(value, lang)} less damage`) : pt ? `ataques e magias +${pct(value, lang)}` : `attacks and spells +${pct(value, lang)}`;
  return {
    ...state, name: arm ? `${pt ? "Maestria em" : "Mastery in"} ${masteryName(player, id, lang)}` : def[lang], max: MAX_MASTERY, now: `${say(edgeSum(id, state.level))}${arm && force.hurt > 0 ? (pt ? ` · força ${force.damage}%, apanha ${force.hurt}% a mais, até alcançar o seu nível` : ` · strength ${force.damage}%, takes ${force.hurt}% more, until it catches up with your level`) : ""}`, each: say(state.level < FULL_EDGE ? edge.each : edge.each / 2),
    steps: gather([...(arm ? [
      ...recipesFor(player).map(({ itemId }) => ITEMS[itemId]).filter((item) => (item.kind === "weapon" || item.kind === "shield") && (item.minLevel ?? 1) > 1 && !trailBlock(player, item, lang)).map((item): [number, Opening] => [item.minLevel!, { icon: { item: item.id }, text: `${pt ? "Usar" : "Wield"} ${item[pt ? "namePt" : "name"]}` }]),
      ...trailArts(player.branch, trailOf(player)).filter((art) => opensAt(art) > 1).map((art): [number, Opening] => [opensAt(art), { icon: { art: art.id }, text: `${pt ? "Magia" : "Spell"} ${art.name}` }]),
      ...WINGS.map((wing): [number, Opening] => [wing.needs, { text: wingName(player.branch, wing.tier, lang) }]),
    ] : []), ...MILESTONES.map((level, tier) => [level, { icon: { item: def.item }, text: `${pt ? "Escolha" : "Choose"}: ${perksOf(player, id)[tier].map((entry) => perkText(entry, lang)).join(pt ? " ou " : " or ")}` }] as [number, Opening]),
      ...BOTH.map((level, tier): [number, Opening] => [level, { icon: { item: def.item }, text: pt ? `Os dois bônus do nível ${MILESTONES[tier]} valem juntos` : `Both gifts of level ${MILESTONES[tier]} work together` }]),
      [MAX_MASTERY, { icon: { item: def.item }, text: pt ? "Lenda: o bônus do nível 50 vale metade a mais" : "Legend: the gift of level 50 is worth half as much again" }]]),
  };
}

function craftRoad(player: PlayerState, id: CraftId, lang: Lang): Road {
  const pt = lang === "pt";
  const state = craftSkill(player, id);
  const list: [number, Opening][] = [];
  for (const line of LINE_IDS) if (LINES[line].craft === id) LINES[line].made.forEach((entry, tier) => list.push([TIER_NEEDS[tier], { icon: { material: entry.id }, text: `${pt ? "Refinar" : "Refine"} ${entry[lang]}` }]));
  for (const recipe of recipesFor(player)) if (recipe.craft === id) list.push([recipe.needs, { icon: { item: recipe.itemId }, text: ITEMS[recipe.itemId][pt ? "namePt" : "name"] }]);
  list.push([MAX_TRADE_SKILL, { text: pt ? "Oficina dominada: conta para a Capa da Maestria" : "Workshop mastered: counts for the Cape of Mastery" }]);
  return {
    ...state, name: CRAFTS[id][lang], max: MAX_TRADE_SKILL, steps: gather(list),
    now: pt ? "quanto mais acima do nível da receita, melhor a peça sai" : "the further above the level of a recipe, the finer the piece",
    each: pt ? "+3,3% de chance de sair uma peça com ★ (até 18 níveis acima da receita)" : "+3.3% chance of a piece with ★ (up to 18 levels above the recipe)",
  };
}

function tradeRoad(player: PlayerState, id: TradeId, lang: Lang): Road {
  const pt = lang === "pt";
  const state = tradeSkill(player, id);
  const list: [number, Opening][] = [];
  for (const line of LINE_IDS) if (LINES[line].trade === id) LINES[line].raw.forEach((entry, tier) => {
    list.push([TIER_NEEDS[tier], { icon: { material: entry.id }, text: `${pt ? (id === "skinning" ? "Tirar" : "Coletar") : id === "skinning" ? "Take" : "Gather"} ${entry[lang]}` }]);
    list.push([TIER_NEEDS[tier], { text: `${pt ? "Fazer" : "Make"} ${toolName(id, tier + 1, lang)}: ${id === "skinning" ? (pt ? `+${TOOL_HIDE * 100}% de chance de mais pele` : `+${TOOL_HIDE * 100}% chance of more hide`) : pt ? `coleta +${TOOL_SPEED * 100}% rápida` : `gathers ${TOOL_SPEED * 100}% faster`}` }]);
  });
  if (id === "skinning") for (const level of [20, 40]) list.push([level, { text: pt ? "Mais 1 pele quando a sorte ajuda" : "1 more hide when luck helps" }]);
  if (id === "hunting") {
    list.push([ELITE_HUNTING, { text: pt ? "Quarta tarefa do Mestre de Caça: elite, com prêmio dobrado" : "A fourth task from the Hunt Master: elite, with double the prize" }]);
    for (const level of [20, 30, 40, 50]) list.push([level, { text: pt ? `Tarefas de elite contra presas até ${1 + level / 10} níveis acima do seu` : `Elite tasks against prey up to ${1 + level / 10} levels above yours` }]);
  }
  list.push([MAX_TRADE_SKILL, { text: pt ? "Capa da Maestria" : "Cape of Mastery" }]);
  const best = [...TIER_NEEDS].reverse().find((needs) => needs <= state.level) ?? 1;
  return {
    ...state, name: TRADES[id][lang], max: MAX_TRADE_SKILL, steps: gather(list),
    now: id === "hunting" ? (pt ? `${player.progress.contractsDone} tarefas cumpridas` : `${player.progress.contractsDone} tasks done`)
      : id === "skinning" ? (pt ? `${pct(20 + state.level * 2, lang)} de chance de mais pele` : `${pct(20 + state.level * 2, lang)} chance of more hide`)
      : (pt ? "mais rápido: " : "faster: ") + [...new Set([0, TIER_NEEDS.indexOf(best)])].map((tier) => `${LINES[LINE_IDS.find((line) => LINES[line].trade === id)!].raw[tier][lang]} +${pct((state.level - TIER_NEEDS[tier]) * 2, lang)}`).join(", "),
    each: id === "hunting" ? (pt ? "mais perto da próxima faixa de presas de elite" : "closer to the next band of elite prey")
      : id === "skinning" ? (pt ? "+2% de chance de mais pele" : "+2% chance of more hide")
      : pt ? "coleta +2% rápida e +1% de chance de vir em dobro" : "gathers 2% faster, +1% chance of double",
  };
}

export const roadOf = (player: PlayerState, id: GrowId, lang: Lang): Road => (isMastery(id) ? masteryRoad(player, id, lang) : isCraft(id) ? craftRoad(player, id, lang) : tradeRoad(player, id, lang));
export const nextStep = (road: Road): Milestone | null => road.steps.find((step) => step.level > road.level) ?? null;

/** The character itself: what a level adds, and the spells it opens. */
export function levelRoad(player: PlayerState, lang: Lang): { each: string; steps: Milestone[] } {
  const pt = lang === "pt";
  const g = BRANCH_GROWTH[player.branch];
  return {
    each: `+${g.hp} HP, +${g.mp} MP, +${g.atk} ATK, +${g.def} DEF, +${g.mag} MAG, +${g.arq} ARQ, +${g.cap} ${pt ? "de peso" : "capacity"}`,
    steps: gather([...trailArts(player.branch, trailOf(player)), VITA].map((art) => [opensAt(art), { icon: { art: art.id }, text: knowsArt(player, art) ? art.name : `${art.name} (${pt ? "crie em Magias" : "make it in Spells"})` }])),
  };
}

/** What a level of a fighting skill is worth, now and with one more. */
export function skillWorth(player: PlayerState, id: SkillId, lang: Lang): { now: string; each: string } {
  const pt = lang === "pt";
  const gives = TAUGHT[player.branch];
  const from = id === "magic" ? 0 : 10;
  const above = skillCounted(player.skills[id].level, player.level, from);
  const more = skillCounted(player.skills[id].level + 1, player.level, from) - above;
  if (id === "magic") return { now: pt ? `Magias +${pct(above * gives.magic * 100, lang)}, curas +${pct(above * gives.heal * 100, lang)}` : `Spells +${pct(above * gives.magic * 100, lang)}, heals +${pct(above * gives.heal * 100, lang)}`, each: `+${pct(more * gives.magic * 100, lang)}` };
  const most = BLOCK_MOST - 5;
  const own = armSkill(player) === id;
  // For who fights with this very thing, the skill is in the spells as well.
  const blows = (levels: number) => `${pt ? "Golpe" : "Blow"} +${pct(levels * gives.swing * 100, lang)}${own && gives.arm > 0 ? `, ${pt ? "magias" : "spells"} +${pct(levels * gives.arm * 100, lang)}` : ""}${own && gives.keen ? `, ${pt ? "crítico" : "critical"} +${pct(levels * gives.keen, lang)}` : ""}`;
  if (id === "shielding") return { now: `${pt ? "Bloqueio" : "Block"} +${pct(Math.min(most, above * BLOCK_STEP), lang)}${own ? `, ${blows(above).toLowerCase()}` : ""}`, each: above * BLOCK_STEP >= most ? (own ? `+${pct(more * gives.swing * 100, lang)}` : pt ? "no máximo" : "at its most") : `+${pct(BLOCK_STEP * more, lang)}` };
  return { now: blows(above), each: `+${pct(more * gives.swing * 100, lang)}` };
}

/** Every level a character has, in one row, to tell which one has just gone up. */
export function levelsOf(player: PlayerState): Record<string, number> {
  return Object.fromEntries([...(player.progress?.callings ? [[`calling:${trailIn(player)}`, masteryOf(player, armOfTrail(player)).level]] : []), ...GROW_IDS.filter((id) => !player.progress?.callings || !isMastery(id) || !isArm(id)).map((id) => [id, isMastery(id) ? masteryOf(player, id).level : isCraft(id) ? craftSkill(player, id).level : tradeSkill(player, id).level]), ...SKILL_IDS.map((id) => [`skill:${id}`, player.skills?.[id]?.level ?? 0])]) as Record<string, number>;
}
export interface Gain { id: string; name: string; level: number; each: string; opens: Opening[]; next: string }
/** What there is to tell about the levels gained between two looks at the character, the ones that open something first. */
export function gains(before: Record<string, number>, player: PlayerState, lang: Lang): Gain[] {
  const pt = lang === "pt";
  return Object.entries(levelsOf(player)).filter(([id, level]) => before[id] !== undefined && level > before[id]).map(([id, level]) => {
    if (id.startsWith("skill:")) { const skill = id.slice(6) as SkillId; return { id, name: SKILL_LABELS[skill][lang], level, each: skillWorth(player, skill, lang).now, opens: [], next: "" }; }
    const road = roadOf(player, id.startsWith("calling:") ? armOfTrail(player) : (id as GrowId), lang);
    const ahead = nextStep(road);
    return { id, name: road.name, level, each: road.each, opens: road.steps.filter((step) => step.level > before[id] && step.level <= level).flatMap((step) => step.opens), next: ahead ? `${pt ? "Próximo no nível" : "Next at level"} ${ahead.level}: ${ahead.opens[0].text}` : "" };
  }).sort((a, b) => b.opens.length - a.opens.length);
}
