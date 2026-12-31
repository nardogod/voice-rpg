import { portSpot } from "./world";
import { REALMS } from "./realms";
import type { IsleId, Lang, MaterialId } from "../types";
import { at, turnSpot, type PlaceId } from "./atlas";
import { DELVE_MAPS, DELVES } from "./delves";
import { DEVICES, TOMBS, TOMB_FLOORS, TOMB_IDS, TOMB_MOUTHS, TOMB_WRITINGS, writingSpot, type DeviceDef, type TombDoor } from "./tombs";
import { caveLordOf } from "./caveLords";

/**
 * Mysteries: places that open to whoever reads and thinks. Every piece of an answer is written
 * somewhere in the world, and what has been done is kept for each character (`progress.secrets`).
 *
 * Pyramid: four levers pulled in the order told by a book in Mirage. One is rusted until the player
 * has lamp oil, which is thanks for a quest.
 * Ruins: four altars, each waiting for what a dead person loved. The graves above tell what that was.
 */
type Text = Record<Lang, string>;
export type MysteryId = "pyramid" | "ruins" | "sanctum" | "reef" | TombDoor;
interface Spot { id: string; x: number; y: number; name: Text }
export interface Lever extends Spot { kind: "lever"; rusty?: boolean }
export interface Altar extends Spot { kind: "altar"; wants: MaterialId }
export interface Writing extends Spot { kind: "writing"; text: Text }
export interface Hoard extends Spot { kind: "hoard"; mystery: MysteryId }
/** Touching one turns it and both its neighbours in the ring. */
export interface Brazier extends Spot { kind: "brazier"; n: number }
export interface Bell extends Spot { kind: "bell"; tone: number }
/** A piece of the king's name. It shows once something else is done. */
export interface Slab extends Spot { kind: "slab"; piece: string; needs?: { mystery?: MysteryId; quest?: string }; shut: Text; text: Text }
export interface Waystone extends Spot { kind: "stone"; isle: IsleId }
export interface Rift extends Spot { kind: "rift" }
/** A chest at the bottom of a cave: the plain ones fill up again by themselves, the great one when its owner falls again (adventure/coffers.ts). */
export interface Coffer extends Spot { kind: "coffer"; cave: string; great: boolean }
/** Something far from the Necropolis that opens one of its doors: a mirror, a sluice, a nest, the scales (tombs.ts). */
export interface Device extends Spot { kind: "device"; what: DeviceDef["what"]; verb: Text }
export type Thing = Device | Lever | Altar | Writing | Hoard | Brazier | Bell | Slab | Waystone | Rift | Coffer;

const text = (pt: string, en: string): Text => ({ pt, en });
const lever = (id: string, spot: [PlaceId, number, number], pt: string, en: string, rusty = false): Lever => ({ kind: "lever", id, ...at(...spot), name: text(pt, en), ...(rusty ? { rusty } : {}) });
const altar = (id: string, spot: [PlaceId, number, number], name: string, wants: MaterialId): Altar => ({ kind: "altar", id, ...at(...spot), name: text(`Altar de ${name}`, `Altar of ${name}`), wants });
const writing = (id: string, spot: [PlaceId, number, number], name: Text, words: Text): Writing => ({ kind: "writing", id, ...at(...spot), name, text: words });

/** What each altar takes. */
export const OFFERING = 3;
/** The quest whose thanks is a flask of lamp oil. */
export const OIL_QUEST = "lamp_oil";

export const LEVERS: Lever[] = [
  lever("bull", ["pyramid2", 3, 2], "Alavanca do Touro", "Lever of the Bull"),
  lever("moon", ["pyramid2", 22, 2], "Alavanca da Lua", "Lever of the Moon", true),
  lever("river", ["pyramid2", 3, 13], "Alavanca do Rio", "Lever of the River"),
  lever("sun", ["pyramid2", 22, 13], "Alavanca do Sol", "Lever of the Sun"),
];
/** The book says: the sun came first, the bull rose once the river was full, and the moon saw him asleep. */
export const LEVER_ORDER = ["sun", "river", "bull", "moon"];

export const ALTARS: Altar[] = [
  altar("anselmo", ["ruins1", 3, 2], "Anselmo", "ore"),
  altar("betina", ["ruins1", 22, 2], "Betina", "silk"),
  altar("caio", ["ruins1", 3, 13], "Caio", "claw"),
  altar("dora", ["ruins1", 22, 13], "Dora", "fiber"),
];

const WRITINGS: Writing[] = [
  writing("statue_vale", ["vale", 32, 20], text("Estátua da Praça", "Statue in the Square"), text(
    "\"Ao rei que ergueu estes muros.\" O nome foi raspado a cinzel, e o rosto também, com cuidado, por alguém que sabia cinzelar. Embaixo, a carvão, outra mão escreveu: \"éramos doze à mesa\".",
    "\"To the king who raised these walls.\" The name was chiselled off, and the face too, carefully, by somebody who knew the trade. Below, in charcoal, another hand wrote: \"we were twelve at the table\".",
  )),
  writing("grave_lake", ["lake", 12, 9], text("Pedra da Ilha", "Stone on the Island"), text(
    "\"Aqui descansa quem não quis esquecer. As garças vêm todo ano. Ninguém lhes contou que acabou.\" A terra em volta foi mexida há pouco.",
    "\"Here rests one who would not forget. The herons come every year. Nobody told them it is over.\" The earth around it was turned not long ago.",
  )),
  writing("grave_wreck", ["wreck", 14, 3], text("Diário de Bordo em Pedra", "Log Cut in Stone"), text(
    "\"Décimo dia. A água foi embora de noite, sem barulho. Mandei esperar a maré. Quadragésimo dia. Ainda me obedecem. Eu preferia que não.\"",
    "\"Tenth day. The water left at night, without a sound. I told them to wait for the tide. Fortieth day. They still obey me. I wish they would not.\"",
  )),
  writing("book_bull", ["mirage", 14, 2], text("O Dia do Touro", "The Day of the Bull"), text(
    "\"Quando a lua chegou, o touro já dormia. Ele só tinha se levantado depois que o rio encheu, e o rio só encheu porque alguém, antes de todos, derreteu a serra.\" Na margem, outra letra: decorei isto para abrir uma porta, não para rezar.",
    "\"When the moon arrived the bull was already asleep. He had only got up after the river filled, and the river only filled because somebody, before everyone, had melted the hills.\" In the margin, another hand: I learned this by heart to open a door, not to pray.",
  )),
  writing("book_ruins", ["mirage", 16, 2], text("Os Quatro de Antes", "The Four from Before"), text(
    "\"Antes de Miragem houve outra cidade, e quatro pessoas a ergueram sobre o que não contaram a ninguém. Os túmulos estão nas ruínas, ao sul. Cada altar da cripta só aceita, três vezes, aquilo que o dono amou. O que ele fez não interessa ao altar.\"",
    "\"Before Mirage there was another city, and four people raised it upon what they told nobody. Their graves are in the ruins, to the south. Each altar of the crypt only takes, three times over, what its owner loved. What its owner did is no concern of the altar.\"",
  )),
  writing("log_bells", ["lastport", 15, 6], text("O Diário do Sineiro", "The Bell-ringer's Log"), text(
    "\"São quatro toques. Começa e termina no mesmo sino, o que caiu em cima do meu pai: o maior. Os outros dois tocam uma vez cada. E o médio não responde ao grave desde o enterro. Só entra depois do agudo.\"",
    "\"There are four strokes. It begins and ends on the same bell, the one that fell on my father: the biggest. The other two ring once each. And the middle one has not answered the low one since the funeral. It only comes in after the high one.\"",
  )),
  writing("book_temple", ["greyport", 15, 6], text("Regra do Templo", "Rule of the Temple"), text(
    "\"O acólito que mexe num fogo mexe também nos dois ao lado. Vésper dizia que era para lembrar que ninguém reza sozinho. Também ninguém tranca uma porta sozinho. A laje atrás do poço só se lê com os cinco acesos.\"",
    "\"The acolyte who stirs one fire stirs the two beside it as well. Vesper said it was to remind us that nobody prays alone. Nor does anybody bar a door alone. The slab behind the pit can only be read with all five burning.\"",
  )),
  writing("wall_pyramid", ["pyramid1", 3, 11], text("Inscrição", "Inscription"), text(
    "\"Quatro alavancas, uma ordem. Quem erra recomeça. Os construtores também recomeçaram, muitas vezes, com outros construtores.\" A cidade guarda a história nas estantes.",
    "\"Four levers, one order. Whoever fails begins again. The builders began again too, many times, with other builders.\" The city keeps the story on its shelves.",
  )),
  writing("grave_anselmo", ["ruins", 3, 2], text("Túmulo de Anselmo, o ferreiro", "Grave of Anselmo, the smith"), text(
    "\"Fez as correntes e depois fez as chaves, e nunca disse para quem foram as correntes. Pediu para ficar com o que sai da mina antes de virar qualquer coisa: minério, ainda inocente.\"",
    "\"He made the chains and then he made the keys, and never said who the chains were for. He asked to be left with what comes out of a mine before it becomes anything: ore, still innocent.\"",
  )),
  writing("grave_betina", ["ruins", 13, 2], text("Túmulo de Betina, a costureira", "Grave of Betina, the seamstress"), text(
    "\"Costurou três mortalhas de rainha antes de elas adoecerem. Sabia demais e cobrava pouco. O fio dela não vinha de planta nenhuma: vinha de quem tem oito patas.\"",
    "\"She sewed three queens' shrouds before they fell ill. She knew too much and charged too little. Her thread came from no plant: it came from whoever has eight legs.\"",
  )),
  writing("grave_caio", ["ruins", 3, 8], text("Túmulo de Caio, o caçador", "Grave of Caio, the hunter"), text(
    "\"De cada fera guardava uma lembrança só, a que arranha. Quando faltaram feras, a coleção continuou crescendo.\"",
    "\"From each beast he kept a single keepsake, the one that scratches. When the beasts ran out, the collection went on growing.\"",
  )),
  writing("grave_dora", ["ruins", 13, 8], text("Túmulo de Dora, a plantadora", "Grave of Dora, the planter"), text(
    "\"No ano da fome deu o pão aos filhos dos outros e disse aos seus que já tinha comido. Os seus não a perdoaram. Só queria colher a fibra do linho mais uma vez.\"",
    "\"In the year of the famine she gave the bread to other people's children, and told her own that she had eaten. Hers did not forgive her. She only wished to harvest the fiber of the flax once more.\"",
  )),
];

/** The five braziers around the pit of the temple. Only one went out since the last mass, and lighting it alone puts out its neighbours. */
export const BRAZIERS: Brazier[] = ([[8, 4], [11, 5], [11, 8], [6, 8], [6, 5]] as const).map(([x, y], n) => ({ kind: "brazier", id: `brazier_${n}`, n, ...at("sanctum", x, y), name: text("Braseiro", "Brazier") }));
export const LIT_AT_FIRST = [0, 1, 2, 4];

/** The bells of the reef: low, middle, high. A log at Last Port tells the call that brings the tide. */
export const BELLS: Bell[] = [
  { kind: "bell", id: "bell_low", tone: 0, ...at("reef", 7, 3), name: text("Sino Grave", "Low Bell") },
  { kind: "bell", id: "bell_mid", tone: 1, ...at("reef", 9, 3), name: text("Sino Médio", "Middle Bell") },
  { kind: "bell", id: "bell_high", tone: 2, ...at("reef", 11, 3), name: text("Sino Agudo", "High Bell") },
];
export const BELL_CALL = [0, 2, 1, 0];

/** The king's name in four pieces, in the order they are said. */
export const NAME_PIECES = ["AU", "RÉ", "LI", "O"];
export const KING = "nameless_king";
/** He listens once he has this share of his health left. */
export const KING_LISTENS = 0.65;
export const SLABS: Slab[] = [
  { kind: "slab", id: "slab_vale", piece: "AU", ...at("crypt", 2, 1), name: text("Laje Riscada", "Scratched Slab"), needs: { quest: "crown" },
    shut: text("O Rei Aldemar põe a mão sobre a pedra. \"Primeiro a minha coroa. Depois eu conto o que fiz para ficar com ela.\"", "King Aldemar lays his hand on the stone. \"My crown first. Then I will tell you what I did to keep it.\""),
    text: text("O cinzel arrancou quase tudo. Sobraram as duas primeiras letras: AU.", "The chisel tore off almost everything. The first two letters are left: AU.") },
  { kind: "slab", id: "slab_mirage", piece: "RÉ", ...at("pyramid3", 16, 4), name: text("Laje Riscada", "Scratched Slab"),
    shut: text("", ""),
    text: text("\"Guardo isto até que alguém pergunte por ela.\" Embaixo do juramento, duas letras: RÉ.", "\"I keep this until somebody asks after her.\" Below the oath, two letters: RÉ.") },
  { kind: "slab", id: "slab_eclipse", piece: "LI", ...at("sanctum", 8, 10), name: text("Laje Riscada", "Scratched Slab"), needs: { mystery: "sanctum" },
    shut: text("Está escuro demais para ler. \"Cinco fogos em volta do poço, e nenhum acende sozinho: cada um mexe com os dois vizinhos. Com os cinco acesos, o que foi escrito volta.\"", "It is too dark to read. \"Five fires around the pit, and none lights alone: each one stirs its two neighbours. With all five burning, what was written returns.\""),
    text: text("Com os cinco fogos acesos, a sombra desenha duas letras na pedra: LI.", "With the five fires burning, the shadow draws two letters on the stone: LI.") },
  { kind: "slab", id: "slab_broken", piece: "O", ...at("reef", 9, 10), name: text("Laje Riscada", "Scratched Slab"), needs: { mystery: "reef" },
    shut: text("A areia cobre quase tudo. \"Quando os três sinos chamarem do jeito certo, a maré descobre o resto.\"", "Sand covers almost all of it. \"When the three bells call the right way, the tide uncovers the rest.\""),
    text: text("Uma onda que ninguém vê limpa a pedra. Sobrou uma letra só, redonda como a boca de um sino: O.", "A wave nobody sees wipes the stone. A single letter is left, round as the mouth of a bell: O.") },
];
export const WAYSTONES: Waystone[] = [
  { kind: "stone", id: "way_vale", isle: "vale", ...at("vale", 38, 21), name: text("Pedra do Vale", "Stone of the Vale") },
  { kind: "stone", id: "way_mirage", isle: "mirage", ...at("mirage", 9, 5), name: text("Pedra de Miragem", "Stone of Mirage") },
  { kind: "stone", id: "way_eclipse", isle: "eclipse", ...at("greyport", 9, 7), name: text("Pedra do Eclipse", "Stone of the Eclipse") },
  { kind: "stone", id: "way_broken", isle: "broken", ...at("lastport", 9, 7), name: text("Pedra da Ilha Partida", "Stone of the Broken Isle") },
  { kind: "stone", id: "way_fifth", isle: "fifth", ...at("homeport", 9, 7), name: text("Pedra da Quinta Ilha", "Stone of the Fifth Isle") },
  ...REALMS.map(({ id, names }): Waystone => ({ kind: "stone", id: `way_${id}`, isle: id, ...portSpot(id, 9, 7), name: text(`Pedra: ${names[0]}`, `Stone: ${names[1]}`) })),
];
/** The throne, on both sides of the world. */
const throne = at("citadel", 16, 5);
export const RIFTS: Rift[] = [throne, turnSpot(throne.x, throne.y)].map((spot, i) => ({ kind: "rift", id: `rift_${i}`, ...spot, name: text("Trono Virado", "Turned Throne") }));

const chestOf = (id: "queens" | "scarabs"): [number, number] => { const [x, y] = TOMB_FLOORS[id].great!; return [x + 4, y]; };
export const TOMB_HOARDS = { queens: chestOf("queens"), scarabs: chestOf("scarabs") };
const HOARDS: Hoard[] = [
  { kind: "hoard", id: "hoard_queens", mystery: "queens", ...at("queens", ...TOMB_HOARDS.queens), name: text("Dote das Rainhas", "The Queens' Dowry") },
  { kind: "hoard", id: "hoard_scarabs", mystery: "scarabs", ...at("scarabs", ...TOMB_HOARDS.scarabs), name: text("Ninho da Noite", "Nest of the Night") },
  { kind: "hoard", id: "hoard_pyramid", mystery: "pyramid", ...at("pyramid3", 16, 5), name: text("Tesouro do Touro", "The Bull's Hoard") },
  { kind: "hoard", id: "hoard_ruins", mystery: "ruins", ...at("ruins2", 16, 5), name: text("Herança dos Quatro", "Legacy of the Four") },
];

/** Once for each character. The bull has to be beaten before anybody touches his gold. */
export const REWARDS: Partial<Record<MysteryId, { gold: number; xp: number; items: Record<string, number>; guard?: string }>> = {
  pyramid: { gold: 1500, xp: 1800, items: { bull_amulet: 1, strong_health_potion: 3 }, guard: "bull_king" },
  queens: { gold: 9000, xp: 12000, items: { three_queens: 1, great_health_potion: 5 }, guard: "first_queen" },
  scarabs: { gold: 9000, xp: 12000, items: { night_scarab: 1, great_mana_potion: 5 }, guard: "night_pusher" },
  ruins: { gold: 1200, xp: 1500, items: { four_ring: 1, strong_mana_potion: 3 } },
};

export const COFFERS: Coffer[] = DELVES.flatMap(({ id }) => ([2, 3] as const).flatMap((floor) => {
  const place = `${id}${floor}` as const;
  return DELVE_MAPS[place].flatMap((row, y) => [...row].flatMap((ch, x) => (ch === "R" ? [{ x, y }] : []))).map((spot, i): Coffer => ({ kind: "coffer", id: `coffer_${place}_${i + 1}`, cave: id, great: floor === 3, ...at(place, spot.x, spot.y), name: floor === 3 ? text(`Baú Lendário: ${caveLordOf(id).names[0]}`, `Legendary Chest: ${caveLordOf(id).names[1]}`) : text("Baú da Caverna", "Cave Chest") }));
}));

// The Necropolis is full of them: whoever built it expected to need the money. The great ones lie by the four thrones.
COFFERS.push(...TOMB_IDS.flatMap((place) => {
  const { chests, great } = TOMB_FLOORS[place];
  return [...chests.map((spot, i): Coffer => ({ kind: "coffer", id: `coffer_${place}_${i + 1}`, cave: TOMBS[place].zone, great: false, ...at(place, ...spot), name: text("Baú Funerário", "Burial Chest") })),
    ...(great ? [{ kind: "coffer", id: `coffer_${place}_9`, cave: TOMBS[place].zone, great: true, ...at(place, ...great), name: text("Baú Lendário", "Legendary Chest") } satisfies Coffer] : [])];
}));
const sluiceAt = (() => { const y = DELVE_MAPS.cistern3.findIndex((row) => row.includes("l")); return at("cistern3", DELVE_MAPS.cistern3[y].indexOf("l"), y); })();
export const FAR_THINGS: Device[] = DEVICES.map(({ id, what, place, x, y, name, verb }) => ({ kind: "device", id, what, verb, name, ...(what === "sluice" ? sluiceAt : at(place, x, y)) }));
const TOMB_WALLS: Writing[] = TOMB_WRITINGS.map(({ id, place, name, text: words }) => writing(id, [place, ...writingSpot(place)], name, words));

/** Stone doors, and the mystery that opens each. */
export const STONE_DOORS: { x: number; y: number; mystery: MysteryId }[] = [
  { ...at("pyramid2", 13, 11), mystery: "pyramid" },
  { ...at("ruins1", 12, 11), mystery: "ruins" },
  { ...at("tomb", ...TOMB_FLOORS.tomb.doors[0]), mystery: "light" },
  { ...at("tombdn1", ...TOMB_FLOORS.tombdn1.doors[0]), mystery: "water" },
  { ...at("tombdn2", ...TOMB_FLOORS.tombdn2.doors[0]), mystery: "scale" },
  ...TOMB_MOUTHS.filter(({ door }) => door).map(({ to, x, y }) => ({ ...at("necropolis", x, y + 2), mystery: to as "queens" | "scarabs" })),
];

export const THINGS: Thing[] = [...LEVERS, ...ALTARS, ...WRITINGS, ...HOARDS, ...BRAZIERS, ...BELLS, ...SLABS, ...WAYSTONES, ...RIFTS, ...COFFERS, ...FAR_THINGS, ...TOMB_WALLS];
