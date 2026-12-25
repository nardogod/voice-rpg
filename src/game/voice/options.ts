import type { Art } from "../battle/arts";
import type { Lang } from "../types";

export interface VoiceOptionView {
  n: number;
  label: string;
  say: string;
}

export interface OptionUiContext {
  lang: Lang;
  /** What is on the bar. */
  arts: (Art | null)[];
  inCombat: boolean;
  mapOpen: boolean;
  nearFountain: boolean;
  nearMerchant: boolean;
  inVillage: boolean;
  bagOpen?: boolean;
  hudMinimized?: boolean;
}

export function getVoiceOptions(ctx: OptionUiContext): VoiceOptionView[] {
  const pt = ctx.lang === "pt";

  // The numbers are the keys: 1 to 9 the bar, 10 the weapon.
  if (ctx.inCombat) return [...ctx.arts.flatMap((art, i) => (art ? [{ n: i + 1, label: art.name, say: String(i + 1) }] : [])), { n: 10, label: pt ? "Atacar" : "Attack", say: "10" }];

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
