import type { Lang, Perk, PerkKind, PlayerState } from "../types";

/**
 * Awakenings: from level 40 on, each ten levels ask who the character wants to be. One of three, for good or until the
 * next thought: it can be changed at any time outside a fight.
 */
const t = (pt: string, en: string): Record<Lang, string> => ({ pt, en });
const g = (kind: PerkKind, value: number): Perk => ({ kind, value });
export interface Awakening { level: number; title: Record<Lang, string>; ways: { names: Record<Lang, string>; gives: Perk[] }[] }
export const AWAKENINGS: Awakening[] = [
  { level: 40, title: t("Quem não estava escrito", "Who was not written"), ways: [{ names: t("Mão Pesada", "Heavy Hand"), gives: [g("basic", 14)] }, { names: t("Voz Cheia", "Full Voice"), gives: [g("spell", 5)] }, { names: t("Pele Grossa", "Thick Skin"), gives: [g("guard", 4)] }] },
  { level: 50, title: t("O que o corpo aprende", "What the body learns"), ways: [{ names: t("Olho Vivo", "Quick Eye"), gives: [g("crit", 5)] }, { names: t("Fôlego Curto", "Short Breath"), gives: [g("quick", 5)] }, { names: t("Sangue Bom", "Good Blood"), gives: [g("regen", 2), g("heal", 6)] }] },
  { level: 60, title: t("Peças trocadas", "Swapped parts"), ways: [{ names: t("Sede", "Thirst"), gives: [g("leech", 2)] }, { names: t("Reserva", "Reserve"), gives: [g("mana", 6)] }, { names: t("Mola", "Spring"), gives: [g("speed", 5), g("pace", 4)] }] },
  { level: 70, title: t("Olhar de cima", "Seen from above"), ways: [{ names: t("Tempestade", "Tempest"), gives: [g("area", 10)] }, { names: t("Agulha", "Needle"), gives: [g("single", 10)] }, { names: t("Ferida Aberta", "Open Wound"), gives: [g("dot", 14)] }] },
  { level: 80, title: t("A mata aceita você", "The wood accepts you"), ways: [{ names: t("Encurralado", "Cornered"), gives: [g("fury", 18)] }, { names: t("Golpe Final", "Final Blow"), gives: [g("hunt", 14)] }, { names: t("Segunda Raiz", "Second Root"), gives: [g("ward", 20)] }] },
  { level: 90, title: t("Em sua defesa", "In your defence"), ways: [{ names: t("Matilha", "The Pack"), gives: [g("pet", 14), g("stay", 14)] }, { names: t("Ordem de Prisão", "Under Arrest"), gives: [g("hold", 16), g("stun", 8)] }, { names: t("Bênção Longa", "Long Blessing"), gives: [g("bless", 18), g("aid", 10)] }] },
  { level: 100, title: t("O nome inteiro", "The whole name"), ways: [{ names: t("Eco", "Echo"), gives: [g("echo", 8)] }, { names: t("Verbo", "Verb"), gives: [g("spell", 8), g("basic", 10)] }, { names: t("Muralha", "Rampart"), gives: [g("guard", 7), g("block", 5)] }] },
];
export const awakeOf = (player: PlayerState): Partial<Record<string, number>> => player.progress?.awake ?? {};
const chosen = (player: PlayerState) => AWAKENINGS.flatMap(({ level, ways }) => { const pick = awakeOf(player)[level]; return pick !== undefined && player.level >= level && ways[pick] ? [ways[pick]] : []; });
export const awakeSum = (player: PlayerState, kind: PerkKind): number => (player.level < 40 ? 0 : chosen(player).reduce((sum, { gives }) => sum + gives.reduce((all, gift) => all + (gift.kind === kind ? gift.value : 0), 0), 0));
export const awakeLeft = (player: PlayerState): number => AWAKENINGS.filter(({ level }) => player.level >= level && awakeOf(player)[level] === undefined).length;

export function awaken(player: PlayerState, level: number, pick: number, fighting: boolean, lang: Lang): { ok: boolean; player: PlayerState; message: string } {
  const pt = lang === "pt";
  const step = AWAKENINGS.find((entry) => entry.level === level);
  const way = step?.ways[pick];
  if (!step || !way) return { ok: false, player, message: pt ? "Não conheço esse despertar." : "I do not know that awakening." };
  if (fighting) return { ok: false, player, message: pt ? "Termine a luta antes." : "Finish the fight first." };
  if (player.level < level) return { ok: false, player, message: pt ? `Este despertar abre no nível ${level}.` : `This awakening opens at level ${level}.` };
  return { ok: true, player: { ...player, progress: { ...player.progress, awake: { ...awakeOf(player), [level]: pick } } }, message: pt ? `Despertar: ${way.names.pt}.` : `Awakening: ${way.names.en}.` };
}
export function sanitizeAwake(raw: unknown): Record<string, number> | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const kept = Object.fromEntries(AWAKENINGS.flatMap(({ level, ways }) => { const n = Number((raw as Record<string, unknown>)[level]); return (raw as Record<string, unknown>)[level] !== undefined && Number.isInteger(n) && n >= 0 && n < ways.length ? [[String(level), n]] : []; }));
  return Object.keys(kept).length > 0 ? kept : undefined;
}
