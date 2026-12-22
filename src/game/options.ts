import { BRANCHES, VOCATIONS } from "./data";
import type { BranchId, Lang, VocationId } from "./types";

export interface VoiceOptionView {
  n: number;
  label: string;
  say: string;
}

export interface OptionUiContext {
  lang: Lang;
  vocation: VocationId;
  branch?: BranchId;
  inCombat: boolean;
  mapOpen: boolean;
  nearFountain: boolean;
  nearMerchant: boolean;
  inVillage: boolean;
  bagOpen?: boolean;
  hudMinimized?: boolean;
}

export function getVoiceOptions(ctx: OptionUiContext): VoiceOptionView[] {
  const voc = VOCATIONS[ctx.vocation];
  const spells = ctx.branch && BRANCHES[ctx.branch] ? BRANCHES[ctx.branch].spells : voc.spells;
  const pt = ctx.lang === "pt";

  if (ctx.inCombat) {
    const spell1 = pt ? spells[0].namePt : spells[0].name;
    const spell2 = pt ? spells[1].namePt : spells[1].name;
    return [
      { n: 1, label: pt ? "Atacar" : "Attack", say: "1" },
      { n: 2, label: `${spell1} (${spells[0].manaCost} MP)`, say: "2" },
      { n: 3, label: `${spell2} (${spells[1].manaCost} MP)`, say: "3" },
      { n: 4, label: pt ? "Kaitar" : "Kite", say: "4" },
      { n: 5, label: pt ? "Auto Atacar" : "Auto Attack", say: "5" },
      { n: 6, label: pt ? "Fugir" : "Flee", say: "6" },
    ];
  }

  let option5 = pt ? "Atacar" : "Attack";
  if (ctx.nearFountain) option5 = pt ? "Curar na Fonte" : "Heal at Fountain";
  else if (ctx.nearMerchant || ctx.inVillage) option5 = pt ? "Comprar Poção" : "Buy Potion";

  return [
    {
      n: 1,
      label: ctx.mapOpen ? (pt ? "Fechar Mapa" : "Close Map") : pt ? "Abrir Mapa" : "Open Map",
      say: "1",
    },
    {
      n: 2,
      label: ctx.hudMinimized ? (pt ? "Expandir" : "Expand") : pt ? "Minimizar" : "Minimize",
      say: "2",
    },
    { n: 3, label: pt ? "Poção HP" : "HP Potion", say: "3" },
    { n: 4, label: pt ? "Poção MP" : "MP Potion", say: "4" },
    { n: 5, label: option5, say: "5" },
    {
      n: 6,
      label: ctx.inVillage ? "Depot" : pt ? "Depot (vila)" : "Depot (city)",
      say: "6",
    },
  ];
}

export function describeParsedOutcome(
  raw: string,
  outcome: string,
  lang: Lang,
): string {
  const heard = raw.trim();
  return lang === "pt" ? `Ouvi: "${heard}" → ${outcome}` : `Heard: "${heard}" → ${outcome}`;
}
