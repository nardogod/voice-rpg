import type { Art, ArtEffects, FormId, Shape } from "./arts";
import type { DamageElement, Lang } from "../types";

/**
 * Another body has spells of its own: they take the place of the bar while it lasts, all of them open at once. Each
 * body answers one question. One strong enemy: the Werewolf. One that must die now, or that stands far: the Panther. A
 * crowd that bites: the Bear. A crowd to be held: the Ent. The Stag leaves and heals, the Chimera is for the great moment.
 */
type Line = [name: string, shape: Shape, reach: number, power: number, wait: number, slot: number, fx: ArtEffects, color: string, element: DamageElement, icon: string, pt: string, en: string];
const WOLF: Line[] = [
  ["Rasgo", "one", 2, 1.45, 3, 0, { dot: 1.2 }, "#ff5a4e", "physical", "berserker_40", "Garras fundas em um alvo, que continua sangrando.", "Deep claws in one target, which goes on bleeding."],
  ["Encalço", "rush", 7, 1.1, 8, 4, { mark: 1, haste: 2 }, "#ffb85a", "physical", "naturalist_51", "Salta no alvo e o marca: ele sofre 25% mais dano.", "Leaps at the target and marks it: it takes 25% more damage."],
  ["Mordida", "one", 2, 2, 9, 1, { drain: 1, burst: 1 }, "#ff3a4e", "physical", "assassin_71", "Morde fundo, bebe vida e cobra de uma vez o sangramento.", "Bites deep, drinks health and calls in the bleeding at once."],
  ["Uivo", "self", 0, 0, 18, 2, { rage: 5, regen: 4 }, "#b8d0ff", "earth", "naturalist_41", "Uiva: bate 50% mais e recupera vida por alguns segundos.", "Howls: hits 50% harder and recovers health for a few seconds."],
  ["Lua Rubra", "one", 2, 4.4, 30, 3, { exec: 1, drain: 1 }, "#ff2a5a", "physical", "naturalist_42", "O golpe da caçada. Vale por dois em quem tem menos de 35% da vida.", "The blow of the hunt. Worth two on whoever is below 35% health."],
];
const TABLE: Partial<Record<FormId, Line[]>> = {
  wolf: WOLF, werewolf: WOLF,
  bear: [
    ["Patarra", "cone", 2.8, 1, 3, 0, { weak: 1 }, "#d89a5a", "physical", "naturalist_01", "Uma patada varre a frente. Quem ela acerta bate mais fraco.", "A paw sweeps the front. Whoever it hits strikes softer."],
    ["Estrondo", "around", 3.4, 1.3, 9, 1, { stun: 1 }, "#c98a4a", "earth", "naturalist_31", "Cai de pé e o chão treme: atordoa todos em volta.", "Drops on all fours and the ground shakes: stuns everybody around."],
    ["Muralha Parda", "self", 0, 0, 17, 2, { shield: 5, reflect: 5 }, "#a87446", "earth", "naturalist_22", "Por 5 segundos sofre metade e devolve o que leva.", "For 5 seconds takes half and gives back what it takes."],
    ["Bramir", "around", 5, 0.6, 13, 5, { pull: 1, slow: 1, weak: 1 }, "#e0a050", "earth", "naturalist_11", "Um urro que puxa todos para perto, lentos e fracos.", "A roar that pulls everybody close, slow and weak."],
    ["Derrocada", "around", 4.6, 3.3, 30, 3, { stun: 1.6 }, "#ffb066", "earth", "naturalist_71", "O peso inteiro do urso no meio deles.", "The whole weight of the bear in their midst."],
  ],
  panther: [
    ["Unha Negra", "one", 2, 1, 2, 0, {}, "#c8a0ff", "physical", "assassin_01", "Rápida como um piscar.", "Quick as a blink."],
    ["Vulto", "rush", 9, 1.7, 7, 4, { behind: 1, stun: 0.6 }, "#8a6af0", "physical", "assassin_41", "Some e aparece nas costas do alvo, mesmo longe.", "Vanishes and appears behind the target, even far away."],
    ["Breu", "self", 0, 0, 16, 2, { hide: 3, next: 1 }, "#4a3f6a", "death", "assassin_22", "Some por 3 segundos, e a próxima magia de ataque vale por duas.", "Vanishes for 3 seconds, and the next attack spell is worth two."],
    ["Recuo", "back", 6, 0, 10, 6, { haste: 3, heal: 0.08 }, "#b0a0e8", "physical", "assassin_61", "Salta para longe, cura um pouco e acelera.", "Leaps away, heals a little and speeds up."],
    ["Degola", "one", 2, 3.6, 22, 3, { exec: 1, reap: 1 }, "#ff4af0", "physical", "assassin_31", "Dobro em quem está ferido. Se ele cair logo, fica pronta de novo.", "Double on the wounded. If it falls soon, it is ready again."],
  ],
  ent: [
    ["Galho", "line", 6.5, 1, 3, 0, { slow: 1 }, "#8ad05a", "earth", "naturalist_40", "Um galho varre em linha e deixa lento.", "A branch sweeps in a line and slows."],
    ["Teia Verde", "rain", 3.4, 1, 9, 1, { root: 2.6 }, "#5aa83a", "earth", "naturalist_10", "Raízes sobem e prendem todo o grupo.", "Roots rise and hold the whole group."],
    ["Seiva Mãe", "self", 0, 0, 17, 2, { regen: 5, heal: 0.07 }, "#b0f07a", "earth", "naturalist_60", "A terra devolve a sua vida.", "The earth gives your health back."],
    ["Bosque", "zone", 3.6, 0.34, 14, 5, { hold: 8, aim: 1, slow: 1, dot: 1 }, "#6ab84a", "earth", "naturalist_50", "Um bosque cresce por 8 segundos: fere e atrasa quem fica dentro.", "A grove grows for 8 seconds: wounds and slows whoever stays inside."],
    ["Mata Viva", "around", 5.4, 2.8, 32, 3, { root: 3, heal: 0.12 }, "#a0f06a", "earth", "naturalist_70", "A mata inteira acorda: prende todos e cura você.", "The whole wood wakes: holds everybody and heals you."],
  ],
  stag: [
    ["Galhada", "cone", 2.6, 1, 3, 0, { push: 1 }, "#a8f0ff", "earth", "naturalist_61", "Empurra quem estiver na frente.", "Pushes whoever is ahead."],
    ["Galope", "back", 7, 0, 7, 6, { haste: 4 }, "#d8f8ff", "earth", "hunter_62", "Sai do cerco num salto e corre.", "Leaves the ring in one leap and runs."],
    ["Orvalho", "zone", 3.6, 0, 14, 5, { hold: 7, follow: 1, bless: 2 }, "#8fe0ff", "holy", "naturalist_62", "Orvalho anda com você por 7 segundos e cura quem está dentro.", "Dew walks with you for 7 seconds and heals whoever is inside."],
  ],
  chimera: [
    ["Três Bocas", "chain", 6, 1.3, 3, 0, { n: 3, drain: 0.5 }, "#c88aff", "death", "naturalist_02", "Cada cabeça morde um.", "Each head bites one."],
    ["Bafo", "cone", 5.5, 1.8, 7, 1, { dot: 1.6 }, "#ff7a2c", "fire", "elemental_10", "Fogo e veneno em leque.", "Fire and poison in a cone."],
    ["Pavor", "around", 5, 1, 13, 5, { weak: 1, stun: 1 }, "#7a4ae0", "death", "naturalist_12", "Ninguém fica de pé diante dela.", "Nobody stands before it."],
    ["Fartar", "one", 2.2, 2.8, 10, 4, { exec: 1, drain: 1.5 }, "#ff4a7a", "physical", "curse_71", "Come o que está quase caindo e cura muito.", "Eats what is about to fall and heals a lot."],
    ["Fim das Feras", "around", 6, 4.2, 34, 3, { stun: 1.2, dot: 1 }, "#b06aff", "death", "naturalist_72", "Todas as feras de uma vez.", "All the beasts at once."],
  ],
  colossus: [
    ["Punho", "cone", 2.8, 1.2, 3, 0, { slow: 1 }, "#c8b8a0", "earth", "guardian_02", "Um soco de pedra que pega quem está na frente.", "A fist of stone that catches whoever is ahead."],
    ["Pisão", "around", 3.4, 1.2, 9, 1, { stun: 1.2 }, "#a89878", "earth", "guardian_32", "Pisa e atordoa todos em volta.", "Stamps and stuns everybody around."],
    ["Pedregulho", "line", 8, 1.8, 8, 4, { push: 1 }, "#d8c8b0", "earth", "guardian_52", "Arremessa um pedaço do morro em linha.", "Hurls a piece of the hill in a line."],
  ],
};
export const beastId = (form: FormId, at: number): string => `beast_${form === "wolf" ? "werewolf" : form}_${at}`;
const make = (form: FormId, lines: Line[]): Art[] => lines.map(([name, shape, reach, power, wait, slot, fx, color, element, , pt, en], i) => ({ id: beastId(form, i), branch: null, slot, pick: i, name, shape, reach, power, wait, fx, color, element, text: { pt, en } }));
/** Back to one's own body before the time is over. */
export const HUMAN = "beast_human";
const LEAVE: Art = { id: HUMAN, branch: null, slot: 2, pick: 0, name: "Humano", shape: "self", reach: 0, power: 0, wait: 1, fx: { human: 1 }, color: "#e8d8c0", element: "earth", text: { pt: "Volta ao seu corpo. Dá para trocar de cajado e virar outra fera quando Lupus estiver pronta.", en: "Back to your own body. Change staves and turn into another beast when Lupus is ready." } };
export const BEAST_ARTS: Art[] = [...(Object.entries(TABLE) as [FormId, Line[]][]).filter(([form]) => form !== "wolf").flatMap(([form, lines]) => make(form, lines)), LEAVE];
/** The picture that stands for each. */
export const BEAST_ICONS: Record<string, string> = { [HUMAN]: "naturalist_21", ...Object.fromEntries((Object.entries(TABLE) as [FormId, Line[]][]).flatMap(([form, lines]) => lines.map((line, i) => [beastId(form, i), line[9]]))) };
/** The bar of a body: its spells from the first key on, and the way back on the eighth. */
export const beastBar = (form: FormId): (string | null)[] => { const own = (TABLE[form] ?? []).map((_, i) => beastId(form, i)); return [...own, ...Array.from({ length: 7 - own.length }, () => null), HUMAN]; };
/** The spells of a body grow with the one that brings it. */
export const parentOf = (id: string): string | null => (!id.startsWith("beast_") || id === HUMAN ? null : id.startsWith("beast_stag") ? "naturalist_61" : id.startsWith("beast_chimera") ? "naturalist_71" : id.startsWith("beast_colossus") ? null : "naturalist_41");
/** When to take each one, in a few words. */
export const BEST_FOR: Partial<Record<FormId, Record<Lang, string>>> = {
  wolf: { pt: "melhor contra um inimigo forte", en: "best against one strong enemy" }, werewolf: { pt: "melhor contra um inimigo forte ou chefe", en: "best against one strong enemy or a boss" },
  bear: { pt: "melhor cercado por vários que batem", en: "best when surrounded by many that hit" }, panther: { pt: "melhor para matar rápido quem está longe ou ferido", en: "best to kill quickly who is far or wounded" },
  ent: { pt: "melhor para prender um grupo e aguentar", en: "best to hold a group and endure" },
};
