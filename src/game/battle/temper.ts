import { MONSTERS } from "../content/data";
import type { Trick } from "./state";
import type { Lang, MonsterWit } from "../types";

/**
 * How each kind of monster fights. The wits it always had decide its temper: who keeps away and shoots,
 * who comes in a pack, who strikes and runs. Its tricks show on the ground before they fall.
 */
export type Temper =
  /** Walks up and hits. */ | "brute"
  /** Stays four tiles away and shoots. */ | "archer"
  /** Hits, jumps back, comes again; runs when it bleeds. */ | "raider"
  /** Goes round to the other side, and calls its own. */ | "hunter"
  /** Waits in place until somebody is near, then leaps. */ | "ambush"
  /** Behind a shield: opens only to strike. */ | "wall"
  /** Never stands still. */ | "flitter";
export interface Nature {
  temper: Temper;
  /** Milliseconds for one tile and between two blows. */
  pace: number;
  every: number;
  /** How near one has to come. */
  sight: number;
  tricks: Trick[];
  has: (wit: MonsterWit) => boolean;
}

const natures = new Map<string, Nature>();
export function natureOf(templateId: string): Nature {
  const known = natures.get(templateId);
  if (known) return known;
  const tpl = MONSTERS[templateId];
  const wits = new Set(tpl.wits ?? []);
  const has = (wit: MonsterWit) => wits.has(wit);
  const boss = tpl.boss === true;
  const flies = /bat|moth|harpy|lantern|wraith|candle/.test(templateId);
  const temper: Temper = has("pack") ? "hunter" : (has("throw") || has("caster")) && !boss ? "archer" : has("skittish") ? "raider" : has("web") || (has("blink") && !flies) ? "ambush" : has("guard") && !boss ? "wall" : flies ? "flitter" : "brute";
  const tricks: Trick[] = [];
  if (has("charge")) tricks.push({ shape: "line", reach: 5, power: 1.9, dash: true });
  if (has("throw")) tricks.push({ shape: "line", reach: 7, power: 1.5 });
  if (has("breath")) tricks.push({ shape: "cone", reach: 4.5, power: 1.8, magic: true, ...(has("venom") ? { does: "poison" as const } : has("ignite") ? { does: "burn" as const } : {}) });
  if (has("web")) tricks.push({ shape: "rain", reach: 1.5, power: 0.6, does: "root" });
  if (has("freeze")) tricks.push({ shape: "rain", reach: 1.6, power: 1.2, does: "root", magic: true });
  if (has("caster") || has("manaburn")) tricks.push({ shape: "rain", reach: 1.6, power: 1.7, magic: true, ...(has("ignite") ? { does: "burn" as const } : has("manaburn") ? { does: "drain" as const } : {}) });
  if (has("mute")) tricks.push({ shape: "rain", reach: 1.8, power: 1, does: "mute", magic: true });
  if (has("sap")) tricks.push({ shape: "rain", reach: 1.6, power: 1, does: "sap", magic: true });
  if (has("dispel")) tricks.push({ shape: "around", reach: 2.2, power: 1, does: "dispel" });
  if (has("frenzy") || boss) tricks.push({ shape: "around", reach: boss ? 2.8 : 2, power: 2 });
  if (has("rage") && tricks.length === 0) tricks.push({ shape: "around", reach: 1.6, power: 1.8 });
  const nature: Nature = {
    temper, has, tricks,
    pace: (boss ? 480 : temper === "hunter" || temper === "raider" ? 330 : temper === "wall" ? 540 : 440) * (has("swift") ? 0.78 : 1),
    every: (temper === "raider" ? 1700 : temper === "wall" ? 2500 : 2100) * (has("swift") ? 0.85 : 1),
    sight: boss ? 6 : temper === "ambush" ? 2.5 : tpl.level <= 3 ? 3 : tpl.level <= 8 ? 4 : 5,
  };
  natures.set(templateId, nature);
  return nature;
}

/** Short things they say or do, shown above their heads: when they see somebody, when they are losing, and at the end. */
type Lines = Record<Lang, [seen: string, losing: string]>;
const LINES: [RegExp, Lines][] = [
  [/goblin|imp/, { pt: ["Moeda! Moeda!", "Não vale! Não vale!"], en: ["Coin! Coin!", "No fair! No fair!"] }],
  [/orc_warlord/, { pt: ["De joelhos.", "MEU CHIFRE! AQUI!"], en: ["Kneel.", "MY HORN! HERE!"] }],
  [/orc/, { pt: ["Pela horda!", "Ainda de pé!"], en: ["For the horde!", "Still standing!"] }],
  [/wolf|hound/, { pt: ["*uiva*", "*mostra os dentes*"], en: ["*howls*", "*bares its teeth*"] }],
  [/troll|ogre/, { pt: ["Pedágio.", "Dói, mas pago não!"], en: ["Toll.", "Hurts, but no refund!"] }],
  [/dwarf/, { pt: ["Fora da minha mina!", "Barba nenhuma recua!"], en: ["Out of my mine!", "No beard steps back!"] }],
  [/rat/, { pt: ["*guincha*", "*procura um buraco*"], en: ["*squeaks*", "*looks for a hole*"] }],
  [/bear/, { pt: ["*fica de pé*", "*ruge*"], en: ["*stands up*", "*roars*"] }],
  [/spider|widow|weaver/, { pt: ["*estica um fio*", "*recolhe as patas*"], en: ["*pulls a thread*", "*folds its legs*"] }],
  [/snake|serpent|hydra|worm/, { pt: ["*sibila*", "*se enrola*"], en: ["*hisses*", "*coils up*"] }],
  [/skeleton|bones|ghoul|king$|mummy/, { pt: ["Quem me acordou?", "De novo, não..."], en: ["Who woke me?", "Not again..."] }],
  [/minotaur|bull/, { pt: ["*raspa o casco*", "NINGUÉM SAI!"], en: ["*scrapes a hoof*", "NOBODY LEAVES!"] }],
  [/cyclops/, { pt: ["Te vi.", "Meu olho não!"], en: ["I see you.", "Not my eye!"] }],
  [/dragon|newt/, { pt: ["*solta fumaça*", "*o peito acende*"], en: ["*breathes smoke*", "*its chest lights up*"] }],
  [/necromancer|priest|confessor|shaman/, { pt: ["Mais um para a lista.", "Eles virão por mim."], en: ["One more for the list.", "They will come for me."] }],
  [/golem|giant|sentinel/, { pt: ["*a pedra range*", "*racha ao meio*"], en: ["*the stone grinds*", "*cracks open*"] }],
  [/vampire|bat/, { pt: ["Boa noite.", "*some no escuro*"], en: ["Good evening.", "*melts into the dark*"] }],
  [/wraith|lantern|candle|echo/, { pt: ["Você ainda tem nome...", "Me empresta o seu?"], en: ["You still have a name...", "Lend me yours?"] }],
  [/drummer|ringer|bell|choir/, { pt: ["*marca o compasso*", "*perde o ritmo*"], en: ["*keeps the beat*", "*loses the beat*"] }],
];
export function lineOf(templateId: string, when: 0 | 1, lang: Lang): string | null {
  return LINES.find(([kind]) => kind.test(templateId))?.[1][lang][when] ?? null;
}

const HABITS: Record<Temper, Record<Lang, string>> = {
  brute: { pt: "Vem para cima", en: "Comes at you" }, archer: { pt: "Atira de longe", en: "Shoots from afar" }, raider: { pt: "Bate e recua", en: "Hits and backs off" },
  hunter: { pt: "Caça em bando", en: "Hunts in a pack" }, ambush: { pt: "Espera e salta", en: "Waits and leaps" }, wall: { pt: "Atrás do escudo: ataque quando ele abrir", en: "Behind a shield: strike when it opens" }, flitter: { pt: "Nunca para quieto", en: "Never stands still" },
};
/** One line about how to fight it. */
export const temperLine = (templateId: string, lang: Lang): string => HABITS[natureOf(templateId).temper][lang];
