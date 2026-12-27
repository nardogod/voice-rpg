import type { BranchId, Perk, PerkKind } from "../types";

/**
 * What gear says to each trail of spells. Every trail has a ring of its own, kept by a creature that lives the
 * same way, and the great weapons from level 14 on listen to their owner: they give half of the same gifts.
 */
export interface Signature { ring: string; names: [en: string, pt: string]; from: string; level: number; palette: [string, string, string]; gifts: Perk[]; echo: Perk[] }
const of = (ring: string, names: [string, string], from: string, level: number, palette: [string, string, string], ...gifts: [PerkKind, number][]): Signature =>
  ({ ring, names, from, level, palette, gifts: gifts.map(([kind, value]) => ({ kind, value })), echo: gifts.map(([kind, value]) => ({ kind, value: Math.max(1, Math.round(value / 2)) })) });
export const SIGNATURES: Record<BranchId, [Signature, Signature, Signature]> = {
  guardian: [
    of("rampart_ring", ["Rampart Ring", "Anel da Muralha"], "quarry_golem", 11, ["#9aa4b4", "#3e4654", "#d8f0ff"], ["block", 4], ["guard", 3]),
    of("verdict_ring", ["Verdict Ring", "Anel da Sentença"], "coral_knight", 20, ["#f0d060", "#7a5a1c", "#fff8d8"], ["single", 8], ["leech", 2]),
    of("banner_ring", ["Banner Ring", "Anel do Estandarte"], "war_drummer", 9, ["#b84a3a", "#5a1c18", "#ffd88a"], ["area", 8], ["hold", 15]),
  ],
  berserker: [
    of("gash_ring", ["Gash Ring", "Anel da Ferida Aberta"], "orc_berserker", 10, ["#a82038", "#4a0c18", "#ff9a8a"], ["dot", 18], ["leech", 2]),
    of("headsman_ring", ["Headsman's Ring", "Anel do Carrasco"], "minotaur", 10, ["#4a4048", "#1c161c", "#ff5a4a"], ["hunt", 12], ["single", 6]),
    of("gale_band", ["Gale Band", "Argola da Tormenta"], "bridge_ogre", 13, ["#8a9ab0", "#3a4658", "#f0f8ff"], ["area", 10], ["pace", 5]),
  ],
  elemental: [
    of("kindling_ring", ["Kindling Ring", "Anel da Brasa Viva"], "ember_newt", 13, ["#ff7a2c", "#7a2410", "#ffe08a"], ["dot", 18], ["area", 6]),
    of("spark_ring", ["Spark Ring", "Anel da Faísca"], "living_lantern", 9, ["#ffe04a", "#5a4a9a", "#ffffff"], ["single", 7], ["quick", 4]),
    of("rime_ring", ["Rime Ring", "Anel da Geada"], "rime_weaver", 15, ["#a8e4ff", "#3a6a9a", "#ffffff"], ["hold", 20], ["area", 6]),
  ],
  curse: [
    of("plague_ring", ["Plague Ring", "Anel da Praga"], "mire_toad", 5, ["#8ab83a", "#34501c", "#f0ff9a"], ["dot", 18], ["hold", 10]),
    of("pact_ring", ["Pact Ring", "Anel do Pacto"], "velvet_vampire", 12, ["#8a1c4a", "#38081c", "#ff8ab0"], ["leech", 3], ["fury", 8]),
    of("specter_ring", ["Specter Ring", "Anel do Espectro"], "mute_wraith", 16, ["#8fa8e8", "#2c3468", "#f0f4ff"], ["pet", 14], ["stay", 20]),
  ],
  classic: [
    of("dawnlight_ring", ["Morning Ring", "Anel da Manhã"], "bog_candle", 5, ["#ffe8a0", "#a87a2c", "#ffffff"], ["aid", 10], ["heal", 5]),
    of("shelter_ring", ["Shelter Ring", "Anel do Abrigo"], "bandaged_king", 8, ["#d8dcf0", "#6a7ab0", "#ffe89a"], ["bless", 25], ["guard", 3]),
    of("gavel_ring", ["Gavel Ring", "Anel do Julgamento"], "hollow_priest", 18, ["#f8f0d0", "#8a2c2c", "#ffd23f"], ["area", 7], ["single", 7]),
  ],
  naturalist: [
    of("briar_ring", ["Briar Ring", "Anel da Roseira"], "thistle_imp", 3, ["#6a9a3a", "#5a2438", "#ff8ab8"], ["dot", 15], ["thorns", 3]),
    of("pelt_ring", ["Pelt Ring", "Anel da Pele"], "bear", 6, ["#8a5a34", "#3a2214", "#ffcf8a"], ["form", 8], ["bless", 20]),
    of("whistle_ring", ["Beast Whistle", "Apito das Feras"], "wolf", 4, ["#e8d8b0", "#6a5a3a", "#b8ffa0"], ["pet", 14], ["stay", 20]),
  ],
  assassin: [
    of("fang_ring", ["Venom Fang Ring", "Anel da Presa Peçonhenta"], "giant_spider", 9, ["#5ab84a", "#1c3a1c", "#e8ff5a"], ["dot", 18], ["quick", 4]),
    of("shadow_ring", ["Shadow Ring", "Anel da Sombra"], "ghoul", 7, ["#2c2438", "#0e0a14", "#b08aff"], ["single", 7], ["hunt", 10]),
    of("edge_ring", ["Edge Ring", "Anel das Lâminas"], "dune_harpy", 10, ["#c8d0dc", "#5a3a34", "#fff0b0"], ["area", 7], ["basic", 5]),
  ],
  hunter: [
    of("eye_ring", ["Hawkeye Ring", "Anel do Olho Firme"], "orc_spearman", 6, ["#c89a4a", "#4a3018", "#8affd8"], ["single", 7], ["hunt", 10]),
    of("snare_ring", ["Snare Ring", "Anel da Armadilha"], "reed_stalker", 6, ["#7a8a5a", "#33402a", "#ffb84a"], ["hold", 18], ["dot", 14]),
    of("feather_ring", ["Feather Ring", "Anel da Tempestade"], "sand_ray", 11, ["#a8c0d8", "#4a6a8a", "#ffe8b0"], ["area", 7], ["pet", 14]),
  ],
};
/** Whom a ring speaks to. */
export const RING_OF: Record<string, { branch: BranchId; trail: number }> = Object.fromEntries((Object.keys(SIGNATURES) as BranchId[]).flatMap((branch) => SIGNATURES[branch].map(({ ring }, trail) => [ring, { branch, trail }])));
