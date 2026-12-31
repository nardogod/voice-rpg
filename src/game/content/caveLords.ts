import { KIN_LOOK } from "./creatures5";
import { strengthAt } from "./creatures6";
import { REALMS } from "./realms";
import { TOMB_LORDS } from "./tombs";
import type { DamageElement, MonsterWit, ZoneId } from "../types";

/**
 * Who really owns each cave. The one on the first floor is the one everybody talks about; this one sits at the bottom
 * of the third, beside a chest nobody else opens. Each victory over it is a mark for the Hunt Master (adventure/coffers.ts).
 */
type Element = DamageElement;
export interface CaveLord {
  id: string; cave: ZoneId; title: [pt: string, en: string];
  of: string; as?: string; names: [pt: string, en: string]; level: number; hp: number; atk: [number, number]; xp: number; gold: [number, number];
  wits: MonsterWit[]; weak: Element[]; resist?: Element[]; magic: [pt: string, en: string, element: Element]; colors: [string, string]; lore: [pt: string, en: string]; size: number;
}
const lord = (id: string, cave: ZoneId, of: string, names: [string, string], title: [string, string], level: number, hp: number, atk: [number, number], xp: number, gold: [number, number], wits: string, weak: string, resist: string, magic: CaveLord["magic"], colors: [string, string], size: number, lore: [string, string]): CaveLord =>
  ({ id, cave, of: KIN_LOOK[of]?.of ?? of, ...((KIN_LOOK[of] as { as?: string } | undefined)?.as ? { as: (KIN_LOOK[of] as { as?: string }).as } : {}), names, title, level, hp, atk, xp, gold, wits: wits.split(" ") as MonsterWit[], weak: weak.split(" ") as Element[], resist: resist.split(" ") as Element[], magic, colors, size, lore });
/** Past level thirty the land has no teeth of its own to lend them (combat/might.ts), so they bring more. */
const deepMight = (level: number) => { const { hp, atk, xp, gold } = strengthAt(level, "boss"); const late = level > 30; return { hp: Math.round(hp * (late ? 0.26 : 0.14)) * 10, atk: atk.map((blow) => Math.round(blow * (late ? 1.4 : 1))) as [number, number], xp: Math.round(xp * 0.18) * 10, gold: gold.map((sum) => Math.round(sum * 1.3)) as [number, number] }; };
/** Those of the realms wear the body of one of the beasts of their hall. */
const deep = (realm: string, beast: string, names: [string, string], title: [string, string], wits: string, magic: [string, string], colors: [string, string], lore: [string, string]): CaveLord => {
  const own = REALMS.find(({ id }) => id === realm)!;
  const kin = own.beasts.find(({ id }) => id === beast)!;
  const level = own.boss.level;
  return { id: `${realm}_deep`, cave: `${realm}_hall` as ZoneId, of: kin.of, ...(kin.as ? { as: kin.as } : {}), names, title, level, ...deepMight(level), wits: wits.split(" ") as MonsterWit[], weak: kin.weak, resist: kin.resist, magic: [...magic, own.element], colors, size: Math.max(1.5, kin.size * 1.35), lore };
};
export const CAVE_LORDS: CaveLord[] = [
  lord("first_bee", "hive", "honey_drone", ["A Primeira Abelha", "The First Bee"], ["Doce Demais", "Too Sweet"], 12, 1150, [32, 40], 1900, [340, 520], "swift venom summon", "fire ice", "earth", ["Enxame de Um", "Swarm of One", "earth"], ["#ffd23a", "#5a2a0c"], 1.9, ["Todas as outras são cópias. Ela lembra do gosto de cada viajante que passou.", "All the others are copies. She remembers the taste of every traveller who came by."]),
  lord("foreman", "quarry", "cyclops", ["O Contramestre", "The Foreman"], ["Fora do Expediente", "Off the Clock"], 14, 1500, [38, 46], 2500, [450, 700], "throw charge rage", "energy", "physical", ["Bloco Solto", "Loose Block", "earth"], ["#c8a878", "#ff8a3a"], 1.6, ["O último bloco saiu há séculos. Ele ainda confere a lista e ainda falta gente.", "The last block left centuries ago. He still goes through the list, and people are still missing."]),
  lord("the_thirst", "cistern", "mirror_eel", ["A Sede", "Thirst"], ["Copo Cheio", "Full Glass"], 15, 1650, [38, 47], 2900, [600, 900], "sap swift freeze", "energy", "ice", ["Gole", "Gulp", "ice"], ["#4affd8", "#0a3a4a"], 2, ["Bebeu a água de uma ilha inteira e olha para você como quem ainda não terminou.", "It drank the water of a whole isle, and looks at you like somebody who is not done."]),
  lord("the_stoker", "furnace", "slag_giant", ["O Foguista", "The Stoker"], ["Prova de Fogo", "Fireproof"], 18, 2700, [43, 52], 4100, [800, 1200], "breath rage volatile", "ice", "fire", ["Mais Carvão", "More Coal", "fire"], ["#ff5a1c", "#ffe27a"], 1.55, ["Joga na fornalha tudo o que cai aqui embaixo. Ele jura que ontem o sol quase pegou.", "He throws into the furnace whatever falls down here. He swears that yesterday the sun nearly caught."]),
  lord("the_hidden", "icecave", "mute_wraith", ["Quem se Escondeu", "Whoever Was Hiding"], ["Achou", "Found You"], 19, 2800, [44, 53], 4600, [900, 1300], "mute freeze blink", "fire", "ice death", ["Prenda a Respiração", "Hold Your Breath", "ice"], ["#d8f0ff", "#ff5a7a"], 1.8, ["Escondeu-se tão bem do Silêncio que nunca mais ninguém o achou. Nem ele.", "He hid from the Silence so well that nobody ever found him again. Not even himself."]),
  lord("spilt_sun", "veins", "lava_wisp", ["Sol Derramado", "The Spilt Sun"], ["Pôr do Sol", "Sunset"], 21, 3500, [46, 55], 5600, [1100, 1600], "caster breath sap", "ice", "fire", ["Meio-Dia", "Noon", "fire"], ["#fff0a0", "#ff3a0c"], 2.1, ["O que pingou das paredes por duzentos anos se juntou aqui, e quer voltar para o alto.", "What dripped from the walls for two hundred years gathered here, and wants to go back up."]),
  lord("the_undertow", "trench", "angler", ["A Luz de Baixo", "The Light Below"], ["Não Siga a Luz", "Do Not Follow the Light"], 26, 5400, [54, 64], 9000, [1900, 2700], "web swift sap", "energy", "ice", ["Venha Ver", "Come and See", "ice"], ["#7affea", "#0a1a3a"], 2, ["Os mergulhadores juram que é uma janela acesa. É a única parte dele que se vê.", "The divers swear it is a lit window. It is the only part of it one sees."]),
  lord("mother_root", "greenhouse", "thorn_gardener", ["A Raiz-Mãe", "The Mother Root"], ["Arranca-Raiz", "Uprooter"], 26, 5200, [53, 63], 8800, [1800, 2600], "web tend summon", "fire", "earth", ["Primavera Enterrada", "Buried Spring", "earth"], ["#a8ffd0", "#ff7ac0"], 1.7, ["Todas as árvores de vidro lá em cima são dedos dela.", "All the glass trees up there are her fingers."]),
  lord("old_sap", "roots", "sap_golem", ["Seiva Velha", "Old Sap"], ["Quebra-Âmbar", "Amber Breaker"], 29, 6600, [57, 67], 11500, [2400, 3300], "web guard charge", "fire", "earth physical", ["Mil Anos", "A Thousand Years", "earth"], ["#ffb03a", "#4a2408"], 1.6, ["Dentro dele há uma mão estendida. Ninguém sabe se pede ajuda ou se avisa.", "Inside it there is an outstretched hand. Nobody knows whether it asks for help or gives warning."]),
  deep("draft", "blot", ["A Última Vírgula", "The Last Comma"], ["Ponto Final", "Full Stop"], "web summon mute", ["Continua", "To Be Continued"], ["#2a2a3a", "#ffffff"], ["A história parou nela. Tudo o que viria depois ainda está esperando a sua vez.", "The story stopped at it. All that would come after is still waiting for its turn."]),
  deep("body", "fever", ["A Febre Antiga", "The Old Fever"], ["Quarenta Graus", "Forty Degrees"], "breath sap rage", ["Suor Frio", "Cold Sweat"], ["#ff4a3a", "#fff0c0"], ["Foi ela que começou tudo. O corpo se acostumou, e agora sente falta quando ela dorme.", "It was she who began it all. The body got used to her, and misses her when she sleeps."]),
  deep("works", "piston_golem", ["Turno da Noite", "The Night Shift"], ["Greve Geral", "General Strike"], "charge guard rage", ["Hora Extra", "Overtime"], ["#d8a83a", "#5affff"], ["Ninguém o ligou. Ele assume quando os outros param, e os outros nunca pararam.", "Nobody switched it on. It takes over when the others stop, and the others never stopped."]),
  deep("upper", "rain_knight", ["O Olho Fechado", "The Closed Eye"], ["Céu Limpo", "Clear Sky"], "caster swift freeze", ["Trégua do Vento", "Truce of the Wind"], ["#a8d8ff", "#ffffff"], ["No meio de toda tempestade há um lugar calmo. É ele, dormindo.", "In the middle of every storm there is a calm place. It is he, asleep."]),
  deep("spore", "blooming_dead", ["O Que Dorme no Musgo", "The Sleeper in the Moss"], ["Sono Leve", "Light Sleeper"], "venom tend summon", ["Sonho Dividido", "A Shared Dream"], ["#7affb0", "#c87aff"], ["A mata inteira é o sonho dele. Fale baixo.", "The whole wood is his dream. Keep your voice down."]),
  deep("court", "jailer", ["O Carcereiro-Mor", "The Head Jailer"], ["Pena Cumprida", "Time Served"], "guard web charge", ["Sem Visitas", "No Visitors"], ["#ff8a4a", "#1a1420"], ["Trancou-se por dentro há muito tempo. Diz que é para dar o exemplo.", "He locked himself in long ago. He says it is to set an example."]),
  deep("hush", "black_sun", ["O Segundo Silêncio", "The Second Hush"], ["Ainda Estou Aqui", "Still Here"], "mute dispel sap", ["Nada", "Nothing"], ["#1a1030", "#c8a8ff"], ["Quando o primeiro Silêncio terminar de comer tudo, este aqui vai comer o primeiro.", "When the first Hush is done eating everything, this one will eat the first."]),
  deep("school", "shelf_giant", ["O Índice", "The Index"], ["Leitura Completa", "Read It All"], "throw summon guard", ["Ver Também", "See Also"], ["#c89a5a", "#8affea"], ["Sabe onde está cada livro, menos o dele. Esse alguém pegou emprestado.", "It knows where every book is, except its own. Somebody borrowed that one."]),
  // The four of the Necropolis own a pyramid, or half of one.
  ...TOMB_LORDS.map(({ zone, wits, weak, resist, ...rest }): CaveLord => ({ ...rest, cave: zone, ...deepMight(rest.level), wits: wits.split(" ") as MonsterWit[], weak: weak.split(" ") as Element[], resist: resist.split(" ") as Element[] })),
];
export const caveLordOf = (cave: string): CaveLord => CAVE_LORDS.find((entry) => entry.cave === cave)!;
export const isCaveLord = (id: string): boolean => CAVE_LORDS.some((entry) => entry.id === id);
