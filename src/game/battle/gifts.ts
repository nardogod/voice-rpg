import type { BranchId, Lang } from "../types";

/**
 * The gift of each calling: every spell lights a dot, and the last one sets the gift off by itself. There is no beat to
 * keep and no order to follow. What it does is in engine.ts (bestow); Vita, which is there to be pressed in need, does not count.
 */
export interface Gift { /** Spells it takes. */ need: number; color: string; names: Record<Lang, string>; rule: Record<Lang, string> }
/** The dots go out when no spell is cast for this long. */
export const GIFT_MS = 15_000;
/** A spell that is spoken lights two. */
export const SPOKEN_DOTS = 2;
const t = (pt: string, en: string): Record<Lang, string> => ({ pt, en });
export const GIFTS_OF: Record<BranchId, Gift> = {
  guardian: { need: 4, color: "#8fd0ff", names: t("Muralha", "Rampart"), rule: t("Ganha uma camada cinza de vida de 15% e quem está colado em você fica atordoado por um instante.", "Gives a grey layer of 15% health, and whoever is beside you is stunned for a moment.") },
  berserker: { need: 4, color: "#ff5a4a", names: t("Banquete", "Feast"), rule: t("Um giro de machado em volta de você. Cura 6% da vida, e até 18% quanto mais ferido você estiver.", "A sweeping blow all around you. Heals 6% of your health, and up to 18% the more wounded you are.") },
  elemental: { need: 5, color: "#ffb24a", names: t("Sobrecarga", "Overload"), rule: t("A energia que sobrou explode no alvo e fere todos em volta dele.", "The energy left over blows up on the target and wounds everybody around it.") },
  curse: { need: 5, color: "#b46aff", names: t("Colheita", "Reaping"), rule: t("Arranca vida de até 5 inimigos na luta. Cada um devolve 3% da sua.", "Tears life out of up to 5 enemies in the fight. Each gives back 3% of yours.") },
  classic: { need: 5, color: "#ffe08a", names: t("Milagre", "Miracle"), rule: t("Cura você e o grupo em 10% e limpa venenos e maldições. Fere quem está em volta com luz.", "Heals you and the party for 10% and washes poison and curses away. The light wounds whoever is around.") },
  naturalist: { need: 5, color: "#8ae05a", names: t("Primavera Interior", "Inner Spring"), rule: t("Recupera vida por 4 segundos. Suas feras curam 30% e a próxima mordida delas vale por duas.", "Health comes back for 4 seconds. Your beasts heal 30% and their next bite counts twice.") },
  assassin: { need: 4, color: "#c8a0ff", names: t("Golpe Fantasma", "Phantom Blow"), rule: t("Sua sombra golpeia o alvo por você. Se ele tem menos de 35% da vida, o golpe vale por dois.", "Your shadow strikes the target for you. If it is below 35% health, the blow counts twice.") },
  hunter: { need: 4, color: "#ffd84a", names: t("Flecha Mestra", "Master Arrow"), rule: t("Uma flecha enorme atravessa o alvo e todos atrás dele, e você fica mais rápido por 2 segundos.", "A huge arrow goes through the target and everybody behind it, and you are faster for 2 seconds.") },
};
export interface GiftDots { n: number; until: number; /** When it last went off, for the screen. */ at?: number }
export const dotsOf = (dots: GiftDots | undefined, now: number): number => (dots && dots.until > now ? dots.n : 0);
