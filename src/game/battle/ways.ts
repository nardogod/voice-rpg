import type { BranchId, ItemDef, Lang, PlayerState, WeaponFamily } from "../types";

/**
 * How a trail is played, not only what it casts: each one of these has a rule of its own, and a row of
 * marks over the head of the character that shows how far it has come.
 */
export type WayId = "focus" | "ground" | "wind" | "doses" | "shade" | "rhythm";
export interface Way { id: WayId; most: number; color: string; names: Record<Lang, string>; rule: Record<Lang, string> }
const t = (pt: string, en: string): Record<Lang, string> => ({ pt, en });
export const WAYS: Partial<Record<BranchId, [Way, Way, Way]>> = {
  hunter: [
    { id: "focus", most: 5, color: "#ffd84a", names: t("Olho Firme", "Steady Eye"), rule: t("Fique parado para mirar: cada marca dá 7% de dano, e cada passo de distância do alvo dá mais 3%. Com 5 marcas, a próxima magia sai 50% mais forte e gasta todas. Andar perde a mira.", "Stand still to aim: each mark gives 7% damage, and each step away from the target 3% more. With 5 marks the next spell is 50% stronger and spends them all. Walking loses the aim.") },
    { id: "ground", most: 5, color: "#ff9a5a", names: t("Terreno Preparado", "Prepared Ground"), rule: t("Quem está preso, lento ou atordoado sofre 35% mais, e as flechas nele sangram. Suas armadilhas duram o dobro. Uma presa que morre presa devolve a Armadilha na hora.", "Whoever is caught, slowed or stunned takes 35% more, and arrows make them bleed. Your traps last twice as long. Prey that dies caught gives the Trap back at once.") },
    { id: "wind", most: 6, color: "#8fe0ff", names: t("Vento a Favor", "Tailwind"), rule: t("Cada flecha que acerta acelera as próximas em 6%, até 6 vezes. A partir de 4, cada tiro acerta mais dois inimigos que estejam na luta. O vento passa se você parar de atirar por 3 segundos.", "Every arrow that lands makes the next ones 6% faster, up to 6 times. From 4 on, each shot hits two more enemies already in the fight. The wind dies if you stop shooting for 3 seconds.") },
  ],
  assassin: [
    { id: "doses", most: 5, color: "#9fe04a", names: t("Doses", "Doses"), rule: t("Cada golpe põe uma dose de veneno no alvo, até 5, e o veneno fica mais forte a cada uma. Quem morre envenenado passa o veneno para dois ao lado.", "Each blow puts a dose of poison in the target, up to 5, and every dose makes the poison stronger. Whoever dies poisoned passes it on to two others nearby.") },
    { id: "shade", most: 1, color: "#b48aff", names: t("Emboscada", "Ambush"), rule: t("A cada 6 segundos o próximo golpe vem das sombras e dá 65% mais dano. Sumir ou surgir pelas costas arma a emboscada na hora. Matar com ela arma outra e devolve a Sombra.", "Every 6 seconds the next blow comes from the shadows and deals 65% more. Vanishing or appearing behind somebody readies it at once. A kill with it readies another and gives Sombra back.") },
    { id: "rhythm", most: 5, color: "#ff8ad8", names: t("Ritmo", "Rhythm"), rule: t("Cada golpe e cada magia sobe o ritmo: 5% mais rápido por marca. Com 5, a próxima magia não gasta mana, bate 30% mais e volta na metade do tempo. O ritmo se perde em 4 segundos parado.", "Each blow and each spell raises the rhythm: 5% faster for each mark. With 5, the next spell costs no mana, hits 30% harder and comes back in half the time. The rhythm is lost after 4 idle seconds.") },
  ],
};
export const wayFor = (branch: BranchId, trail: number): Way | null => WAYS[branch]?.[trail] ?? null;
export const wayOf = (player: PlayerState): Way | null => wayFor(player.branch, player.progress?.arts?.[0] ?? 0);

/** The hand of each kind of weapon: how long between blows, how much each one weighs, and what it does besides. */
export interface Grip { wait: number; blow: number; crit?: number; /** Goes on through the target, or beside it. */ pierce?: number; sweep?: number; /** Weaker with somebody at arm's length. */ shy?: number; tells: Record<Lang, string> }
export const GRIPS: Record<WeaponFamily, Grip> = {
  sword: { wait: 0.92, blow: 0.92, crit: 6, tells: t("Equilibrada, com alguns críticos", "Balanced, with some criticals") },
  axe: { wait: 1.25, blow: 1.18, sweep: 0.4, tells: t("Lento e pesado, pega quem está ao lado", "Slow and heavy, catches whoever is beside") },
  club: { wait: 1.12, blow: 1.12, tells: t("Pesada, pode atordoar", "Heavy, may stun") },
  dagger: { wait: 0.68, blow: 0.66, crit: 12, tells: t("Muito rápida, com muitos críticos", "Very quick, with many criticals") },
  bow: { wait: 1, blow: 1.04, shy: 0.75, tells: t("De muito longe, fraco à queima-roupa", "From far away, weak at arm's length") },
  spear: { wait: 1.4, blow: 1.32, pierce: 0.5, tells: t("Lenta e pesada, atravessa e pega quem está atrás", "Slow and heavy, goes through and hits whoever is behind") },
  wand: { wait: 1, blow: 1, tells: t("Tiros firmes, gasta mana", "Steady shots, drinks mana") },
  rod: { wait: 1, blow: 1, tells: t("Tiros firmes, gasta mana", "Steady shots, drinks mana") },
};
const FISTS: Grip = { wait: 1, blow: 1, tells: t("", "") };
export const gripOf = (weapon: ItemDef | null | undefined): Grip => (weapon?.weaponFamily ? GRIPS[weapon.weaponFamily] : FISTS);
/** A critical hit is worth this much more. */
export const CRIT = 1.7;
