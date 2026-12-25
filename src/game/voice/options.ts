import { sameSpell } from "../combat/paths";
import { BRANCHES, VOCATIONS } from "../content/data";
import { wordsFor } from "./powerWords";
import type { BranchId, Lang, VocationId } from "../types";

export interface VoiceOptionView {
  n: number;
  label: string;
  say: string;
}

export interface OptionUiContext {
  lang: Lang;
  vocation: VocationId;
  branch?: BranchId;
  learnedSpells: string[];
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
    return [
      { n: 1, label: pt ? "Atacar" : "Attack", say: "1" },
      // Numbers stay put, so "4" always means the same thing whatever has been learned.
      ...spells
        .slice(0, 2)
        .map((spell, index) => ({ spell, n: index + 2 }))
        .map(({ spell, n }) => ({ spell: spells.find((entry) => ctx.learnedSpells.includes(entry.id) && sameSpell(entry.id, spell.id)) ?? null, n }))
        .flatMap(({ spell, n }) => (spell ? [{ spell, n }] : []))
        .map(({ spell, n }) => ({ n, label: `${wordsFor(spell, pt)} (${spell.manaCost} MP)`, say: String(n) })),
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
      label: ctx.inVillage ? "Depot" : pt ? "Depot (cidade)" : "Depot (city)",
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
