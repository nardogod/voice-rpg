import { KIN_LOOK } from "./creatures5";
import { REALM_LOOK, strengthAt } from "./creatures6";
import { LORD_AT } from "./realmLand";
import { REALMS } from "./realms";
import { CAVE_LORDS } from "./caveLords";
import type { DamageElement, Lang, MaterialId, MonsterWit } from "../types";

/**
 * The dungeons beyond the first two. Everything about each one is told here once: its key, who
 * lives in it, its lord and its prize. keeps.ts digs its halls, and
 * adventure/crawl.ts runs them like the others.
 */
type Text = Record<Lang, string>;
const t = (pt: string, en: string): Text => ({ pt, en });
export type DepthId = "den" | "foundry" | "chapel" | "hold" | "hothouse" | "clocks" | "observatory" | "belly" | "caravan" | "supper";
type Element = DamageElement;
export interface Lord {
  id: string; of: string; /** The body it has where bodies are carved, when it is another one. */ as?: string; names: [pt: string, en: string]; level: number; hp: number; atk: [number, number]; xp: number; gold: [number, number];
  wits: MonsterWit[]; weak: Element[]; resist?: Element[]; magic: [pt: string, en: string, element: Element]; colors: [string, string]; lore: [pt: string, en: string]; size: number;
}
export interface Depth {
  id: DepthId; names: Text; level: number; people: 1 | 4;
  /** The door in the open world: a tile of a place, as it lies in the land. People stand to the north of it. */
  door: { place: string; x: number; y: number };
  /** Three kinds of guard: three of the first, three of the second and two of the third. */
  foes: [string, string, string];
  lord: Lord;
  key: { names: [pt: string, en: string]; palette: [string, string, string]; from: string[]; value: number };
  chest: { gold: [number, number]; materials: Partial<Record<MaterialId, number>>; loot: Record<string, number>; levels: [number, number] };
  treasure: { id: string; names: [pt: string, en: string]; power: number; resist: Partial<Record<Element, number>>; gifts: [string, number][]; palette: [string, string, string] };
  tells: Text;
}

export const DEPTHS: Depth[] = [
  {
    id: "den", names: t("Toca da Matilha", "The Pack's Den"), level: 6, people: 1, door: { place: "forest", x: 30, y: 17 },
    foes: ["wolf", "goblin", "bear"],
    lord: { id: "pack_mother", of: "wolf", names: ["Mãe da Matilha", "Mother of the Pack"], level: 7, hp: 230, atk: [17, 22], xp: 380, gold: [60, 100], wits: ["pack", "swift", "summon"], weak: ["fire"], resist: ["ice"], magic: ["Uivo de Fome", "Howl of Hunger", "physical"], colors: ["#e8e4dc", "#ff5a4a"], lore: ["Teve onze filhotes e sabe o nome de todos. É a única mãe do Vale que pode dizer isso.", "She had eleven cubs and knows every name. She is the only mother in the Vale who can say so."], size: 1.7 },
    key: { names: ["Osso Marcado", "Marked Bone"], palette: ["#e8dcc0", "#8a7a5a", "#ff9a6a"], from: ["wolf", "goblin", "bear"], value: 160 },
    chest: { gold: [140, 200], materials: { hide: 6, wood: 6 }, loot: { strong_health_potion: 1 }, levels: [3, 7] },
    treasure: { id: "cub_tooth", names: ["Dente de Filhote", "Cub's Tooth"], power: 6, resist: { ice: 8 }, gifts: [["pace", 4], ["hunt", 6]], palette: ["#fff6e0", "#8a5a3a", "#ff8a5a"] },
    tells: t("As ossadas estão arrumadas por tamanho. Alguma coisa aqui dentro sabe contar.", "The bones are laid out by size. Something in here knows how to count."),
  },
  {
    id: "foundry", names: t("Forno Enterrado", "The Buried Foundry"), level: 15, people: 4, door: { place: "crater", x: 11, y: 13 },
    foes: ["cinder_bones", "ash_hound", "slag_giant"],
    lord: { id: "smelter", of: "slag_giant", names: ["O Fundidor", "The Smelter"], level: 16, hp: 3000, atk: [43, 52], xp: 3000, gold: [400, 600], wits: ["breath", "charge", "volatile"], weak: ["ice"], resist: ["fire", "physical"], magic: ["Metal Derramado", "Spilt Metal", "fire"], colors: ["#ff6a2c", "#fff0a0"], lore: ["Derrete tudo o que lhe trazem para refazer o sol. Já tentou com panelas, espadas e gente.", "He melts whatever is brought to him to make the sun again. He has tried pots, swords and people."], size: 1.35 },
    key: { names: ["Chave de Escória", "Slag Key"], palette: ["#ff7a3a", "#3a2a2c", "#ffe08a"], from: ["cinder_bones", "ash_hound", "ember_newt", "slag_giant"], value: 1200 },
    chest: { gold: [1900, 2500], materials: { blackore: 8, crest: 2, dust: 4 }, loot: { strong_health_potion: 4, strong_mana_potion: 4 }, levels: [12, 16] },
    treasure: { id: "molten_heart", names: ["Coração Fundido", "Molten Heart"], power: 18, resist: { fire: 18 }, gifts: [["dot", 14], ["single", 6]], palette: ["#ff5a1c", "#4a2418", "#ffe27a"] },
    tells: t("Um forno do tamanho de uma catedral. Ninguém o acendeu: ele nunca apagou.", "A furnace the size of a cathedral. Nobody lit it: it never went out."),
  },
  {
    id: "chapel", names: t("Capela Gelada", "The Frozen Chapel"), level: 17, people: 1, door: { place: "glacier", x: 11, y: 20 },
    foes: ["rime_weaver", "mute_wraith", "frost_hydra"],
    lord: { id: "ice_bride", of: "mute_wraith", names: ["A Noiva do Gelo", "The Bride of Ice"], level: 18, hp: 1850, atk: [44, 54], xp: 2800, gold: [450, 700], wits: ["caster", "freeze", "mute"], weak: ["fire"], resist: ["ice", "death"], magic: ["O Sim que Faltou", "The Missing Vow", "ice"], colors: ["#e8f8ff", "#7ab8ff"], lore: ["O noivo foi esquecido entre a pergunta e a resposta. Ela ainda está de pé, com o buquê na mão.", "The groom was forgotten between the question and the answer. She is still standing, with the flowers in her hand."], size: 1.3 },
    key: { names: ["Aliança Congelada", "Frozen Wedding Band"], palette: ["#c8f0ff", "#5a8ab0", "#ffffff"], from: ["rime_weaver", "mute_wraith", "frost_hydra"], value: 1100 },
    chest: { gold: [1500, 2000], materials: { silk: 10, crest: 1, dust: 4 }, loot: { strong_health_potion: 3, strong_mana_potion: 3 }, levels: [14, 18] },
    treasure: { id: "frozen_vow", names: ["Voto Congelado", "Frozen Vow"], power: 20, resist: { ice: 18 }, gifts: [["hold", 16], ["guard", 3]], palette: ["#d8f4ff", "#4a7aa8", "#ffffff"] },
    tells: t("Os convidados estão nos bancos, cobertos de geada, virados para a porta.", "The guests are in the pews, covered in frost, turned towards the door."),
  },
  {
    id: "hold", names: t("Porão Sem Mar", "The Dry Hold"), level: 20, people: 4, door: { place: "wreck", x: 13, y: 9 },
    foes: ["coral_knight", "drowned_bell", "tide_serpent"],
    lord: { id: "dry_captain", of: "coral_knight", names: ["Capitã Sem Maré", "The Tideless Captain"], level: 21, hp: 4800, atk: [46, 56], xp: 5000, gold: [900, 1300], wits: ["guard", "summon", "charge"], weak: ["energy"], resist: ["ice", "death"], magic: ["Ordem de Remar", "Order to Row", "ice"], colors: ["#3aa8a0", "#ffd0c0"], lore: ["Mandou esperar a maré. A tripulação obedece há duzentos e quarenta anos, e ela tem vergonha de mudar a ordem.", "She ordered them to wait for the tide. The crew has obeyed for two hundred and forty years, and she is ashamed to change the order."], size: 1.3 },
    key: { names: ["Chave de Bordo", "Ship's Key"], palette: ["#4ab8b0", "#6a4a2c", "#ffe8d8"], from: ["coral_knight", "drowned_bell", "tide_serpent", "pearl_widow"], value: 1900 },
    chest: { gold: [3000, 3900], materials: { crest: 3, dust: 6 }, loot: { strong_health_potion: 5, strong_mana_potion: 5 }, levels: [18, 21] },
    treasure: { id: "last_order", names: ["Última Ordem", "The Last Order"], power: 23, resist: { ice: 14, energy: 8 }, gifts: [["area", 10], ["block", 4]], palette: ["#3a9a90", "#8a5a30", "#fff0d8"] },
    tells: t("O navio está em terra firme, e por dentro ainda balança.", "The ship lies on dry land, and inside it still rocks."),
  },
  {
    id: "hothouse", names: t("Estufa dos Rostos", "The Hothouse of Faces"), level: 23, people: 1, door: { place: "garden", x: 6, y: 14 },
    foes: ["glass_stag", "sun_moth", "thorn_gardener"],
    lord: { id: "head_gardener", of: "thorn_gardener", names: ["Jardineira-Mor", "The Head Gardener"], level: 24, hp: 3100, atk: [50, 61], xp: 5400, gold: [900, 1300], wits: ["web", "tend", "venom"], weak: ["fire"], resist: ["earth"], magic: ["Poda", "Pruning", "earth"], colors: ["#d04a7a", "#e0ff9a"], lore: ["Planta uma árvore para cada pessoa esquecida. Rega todas. Não gosta quando alguém é lembrado: fica um buraco no canteiro.", "She plants a tree for each forgotten person. She waters them all. She dislikes it when somebody is remembered: it leaves a hole in the bed."], size: 1.35 },
    key: { names: ["Semente de Vidro", "Glass Seed"], palette: ["#ff8ab8", "#3a5a2c", "#e8ffd8"], from: ["glass_stag", "thorn_gardener", "sun_moth", "mirror_twin"], value: 1700 },
    chest: { gold: [2600, 3300], materials: { crest: 2, dust: 6 }, loot: { great_health_potion: 2, great_mana_potion: 2 }, levels: [20, 24] },
    treasure: { id: "green_name", names: ["Nome Verde", "Green Name"], power: 26, resist: { earth: 18 }, gifts: [["pet", 14], ["thorns", 5]], palette: ["#7ad05a", "#7a2c4c", "#fff0ff"] },
    tells: t("Cada tronco tem um rosto. Alguns abrem os olhos quando você passa.", "Every trunk has a face. Some open their eyes as you go by."),
  },
  {
    id: "clocks", names: t("Salão dos Relógios", "The Hall of Clocks"), level: 26, people: 4, door: { place: "garden", x: 18, y: 14 },
    foes: ["hourglass", "mirror_twin", "broken_sentinel"],
    lord: { id: "clockmaker", of: "hourglass", names: ["O Relojoeiro", "The Clockmaker"], level: 27, hp: 7000, atk: [54, 64], xp: 8600, gold: [1500, 2100], wits: ["freeze", "summon", "dispel"], weak: ["physical", "earth"], resist: ["energy"], magic: ["Cinco Minutos Atrás", "Five Minutes Ago", "energy"], colors: ["#ffd070", "#80e0ff"], lore: ["Parou o tempo da ilha para terminar um conserto. Falta um parafuso. Ele jura que está quase.", "He stopped the isle's time to finish a repair. One screw is missing. He swears he is almost done."], size: 1.4 },
    key: { names: ["Chave de Corda", "Winding Key"], palette: ["#ffd070", "#8a6a2c", "#c8f4ff"], from: ["hourglass", "mirror_twin", "broken_sentinel", "sun_moth"], value: 2600 },
    chest: { gold: [4200, 5400], materials: { crest: 4, dust: 8 }, loot: { great_health_potion: 3, great_mana_potion: 3 }, levels: [21, 25] },
    treasure: { id: "stopped_watch", names: ["Relógio Parado", "Stopped Watch"], power: 29, resist: { energy: 18, death: 6 }, gifts: [["quick", 5], ["speed", 6]], palette: ["#ffe08a", "#6a4a1c", "#a0f0ff"] },
    tells: t("Todos marcam a mesma hora: a de um jantar que não terminou.", "They all show the same hour: that of a dinner that never ended."),
  },
  {
    id: "observatory", names: t("Observatório Cego", "The Blind Observatory"), level: 28, people: 1, door: { place: "citadel", x: 3, y: 8 },
    foes: ["void_hound", "last_confessor", "star_eater"],
    lord: { id: "blind_astronomer", of: "last_confessor", names: ["A Astrônoma Cega", "The Blind Astronomer"], level: 29, hp: 4000, atk: [57, 68], xp: 9000, gold: [1600, 2200], wits: ["caster", "mute", "blink"], weak: ["holy", "energy"], resist: ["death"], magic: ["Estrela que Falta", "The Missing Star", "death"], colors: ["#6a5ad0", "#ffffff"], lore: ["Contou as estrelas na noite em que riscaram o rei. Faltava uma. Olhou para o lugar vazio até não ver mais nada.", "She counted the stars on the night the king was struck out. One was missing. She looked at the empty place until she saw nothing else."], size: 1.3 },
    key: { names: ["Lente Rachada", "Cracked Lens"], palette: ["#a0a8ff", "#3a3060", "#ffffff"], from: ["void_hound", "star_eater", "last_confessor", "broken_sentinel"], value: 2300 },
    chest: { gold: [3600, 4600], materials: { crest: 3, dust: 8 }, loot: { great_health_potion: 3, great_mana_potion: 3 }, levels: [22, 27] },
    treasure: { id: "missing_star", names: ["Estrela que Falta", "The Missing Star"], power: 32, resist: { death: 16, holy: 8 }, gifts: [["spell", 5], ["crit", 6]], palette: ["#ffffff", "#3a2f7a", "#fff0a8"] },
    tells: t("O telescópio aponta para um pedaço vazio do céu, e a lente está gasta de tanto olhar.", "The telescope points at an empty patch of sky, and the lens is worn from so much looking."),
  },
  {
    id: "belly", names: t("Barriga do Silêncio", "The Belly of the Silence"), level: 30, people: 4, door: { place: "citadel", x: 25, y: 22 },
    foes: ["echo_coral_knight", "echo_mirror_twin", "echo_slag_giant"],
    lord: { id: "hunger", of: "star_eater", names: ["A Fome", "The Hunger"], level: 30, hp: 8600, atk: [58, 69], xp: 13000, gold: [2600, 3600], wits: ["mute", "leech", "summon"], weak: ["holy"], resist: ["death", "physical"], magic: ["Mastigar um Nome", "Chewing a Name", "death"], colors: ["#1c1230", "#ff4ad0"], lore: ["O Silêncio não tinha boca até alguém lhe dar de comer. Quatrocentos e doze nomes depois, ele aprendeu a pedir.", "The Silence had no mouth until somebody fed it. Four hundred and twelve names later, it learned to ask."], size: 1.35 },
    key: { names: ["Língua de Pedra", "Tongue of Stone"], palette: ["#ff6ad8", "#2a1838", "#ffffff"], from: ["star_eater", "last_confessor", "echo_coral_knight", "echo_mirror_twin", "echo_slag_giant", "echo_glass_stag"], value: 3200 },
    chest: { gold: [6000, 7600], materials: { crest: 6, dust: 12 }, loot: { great_health_potion: 4, great_mana_potion: 4 }, levels: [26, 30] },
    treasure: { id: "first_word", names: ["Primeira Palavra", "The First Word"], power: 37, resist: { fire: 10, ice: 10, energy: 10, earth: 10, death: 16 }, gifts: [["spell", 5], ["basic", 6], ["guard", 3]], palette: ["#ffffff", "#ff6ad8", "#ffe08a"] },
    tells: t("Aqui dentro a sua voz sai baixa. Alguma coisa está engolindo o resto.", "In here your voice comes out low. Something is swallowing the rest of it."),
  },
  {
    id: "caravan", names: t("Caravana Perdida", "The Lost Caravan"), level: 10, people: 1, door: { place: "oasis", x: 21, y: 6 },
    foes: ["dune_harpy", "bronze_scarab", "minotaur"],
    lord: { id: "last_driver", of: "bandaged_king", names: ["O Último Cameleiro", "The Last Camel Driver"], level: 11, hp: 620, atk: [30, 38], xp: 980, gold: [180, 280], wits: ["sap", "summon", "throw"], weak: ["fire"], resist: ["earth"], magic: ["Miragem de Água", "Mirage of Water", "ice"], colors: ["#e0c890", "#5affe0"], lore: ["Prometeu que o poço estava depois da próxima duna. Ainda não desistiu de ter razão.", "He promised that the well was past the next dune. He has not given up on being right."], size: 1.3 },
    key: { names: ["Sininho de Camelo", "Camel Bell"], palette: ["#e8b84a", "#7a4a1c", "#5affe0"], from: ["dune_harpy", "bronze_scarab", "minotaur", "sand_ray"], value: 420 },
    chest: { gold: [520, 720], materials: { silk: 5, crest: 1, dust: 2 }, loot: { strong_health_potion: 2, strong_mana_potion: 1 }, levels: [7, 11] },
    treasure: { id: "dry_canteen", names: ["Cantil Seco", "Dry Canteen"], power: 11, resist: { fire: 10 }, gifts: [["mana", 3], ["pace", 4]], palette: ["#d8a85a", "#5a3a1c", "#5affe0"] },
    tells: t("As marcas de roda entram aqui e não saem. A areia cobriu o resto, menos a carga.", "The wheel tracks come in here and do not go out. The sand covered the rest, except the cargo."),
  },
  {
    id: "supper", names: t("O Grande Jantar", "The Long Supper"), level: 29, people: 4, door: { place: "homestead", x: 20, y: 8 },
    foes: ["empty_villager", "hungry_house", "marrow_hound"],
    lord: { id: "the_hostess", of: "thorn_gardener", names: ["A Dona da Casa", "The Hostess"], level: 30, hp: 8200, atk: [57, 68], xp: 12000, gold: [2400, 3300], wits: ["summon", "leech", "mute"], weak: ["holy", "fire"], resist: ["death"], magic: ["Sirva-se", "Help Yourself", "death"], colors: ["#c83a4a", "#fff0d8"], lore: ["Pôs a mesa para quatrocentos e doze. Não vai deixar ninguém levantar antes da sobremesa.", "She laid the table for four hundred and twelve. She will let nobody leave before dessert."], size: 1.4 },
    key: { names: ["Convite de Jantar", "Supper Invitation"], palette: ["#f4ecd8", "#c83a4a", "#ffd45a"], from: ["empty_villager", "hungry_house", "marrow_hound", "sap_golem"], value: 3200 },
    chest: { gold: [5600, 7200], materials: { crest: 5, dust: 10 }, loot: { great_health_potion: 4, great_mana_potion: 4 }, levels: [25, 30] },
    treasure: { id: "place_card", names: ["Lugar Marcado", "Place Card"], power: 34, resist: { death: 16, fire: 8 }, gifts: [["leech", 3], ["guard", 4]], palette: ["#fff6e8", "#a82a3a", "#ffd45a"] },
    tells: t("A sopa ainda está quente. Há um prato com o seu nome.", "The soup is still warm. There is a plate with your name on it."),
  },
];
export const depthById = (id: string): Depth | undefined => DEPTHS.find((depth) => depth.id === id);

/** The great ones of the open world, one on each isle. They come back hours after they fall. */
export interface WorldLord extends Lord { uid: string; place: string; at: [number, number]; hours: number; /** What only this one leaves. */ treasure: Depth["treasure"] }
export const WORLD_LORDS: WorldLord[] = [
  { uid: "lord_vale", place: "hills", at: [18, 16], hours: 2, treasure: { id: "hill_eye", names: ["Olho da Serra", "Eye of the Hills"], power: 14, resist: { earth: 14 }, gifts: [["guard", 3], ["basic", 5]], palette: ["#ffd84a", "#5a6a4a", "#ffffff"] },
    id: "old_hill", of: "cyclops", names: ["Velho da Serra", "The Old Man of the Hills"], level: 11, hp: 1500, atk: [35, 44], xp: 2600, gold: [500, 800], wits: ["throw", "charge", "mend"], weak: ["energy"], resist: ["earth"], magic: ["Pedra de Moinho", "Millstone", "earth"], colors: ["#8a9a7a", "#ffd84a"], lore: ["As colinas cresceram em volta dele enquanto dormia. Levantou-se, e meia aldeia desceu a ladeira.", "The hills grew around him while he slept. He got up, and half a village went down the slope."], size: 1.5 },
  { uid: "lord_mirage", place: "oasis", at: [3, 9], hours: 3, treasure: { id: "sun_ball", names: ["Sol de Areia", "Sun of Sand"], power: 18, resist: { fire: 12, earth: 8 }, gifts: [["area", 8], ["basic", 5]], palette: ["#ffc04a", "#7a4a1c", "#5affc8"] },
    id: "scarab_queen", of: "bronze_scarab", names: ["Rainha dos Escaravelhos", "Queen of Scarabs"], level: 15, hp: 2600, atk: [42, 51], xp: 4600, gold: [800, 1200], wits: ["guard", "summon", "charge"], weak: ["ice", "earth"], resist: ["physical"], magic: ["Rolar o Sol", "Rolling the Sun", "fire"], colors: ["#d89a3a", "#5affc8"], lore: ["Empurra uma bola de areia do tamanho de uma casa. Dentro, dizem os nômades, há uma cidade.", "She pushes a ball of sand the size of a house. Inside it, the nomads say, there is a city."], size: 2.2 },
  { uid: "lord_eclipse", place: "icelake", at: [10, 9], hours: 4, treasure: { id: "feast_song", names: ["Canção da Festa", "Song of the Feast"], power: 22, resist: { ice: 18 }, gifts: [["mana", 4], ["regen", 3]], palette: ["#ffb0d0", "#3a6a9a", "#ffffff"] },
    id: "dead_sun", of: "frost_hydra", names: ["A Hidra da Festa", "The Feast Hydra"], level: 19, hp: 4200, atk: [45, 55], xp: 7600, gold: [1300, 1900], wits: ["breath", "freeze", "summon"], weak: ["fire"], resist: ["ice"], magic: ["Brinde Gelado", "Frozen Toast", "ice"], colors: ["#6ac4f0", "#ffb0d0"], lore: ["Quando o lago congelou, comeu a festa inteira. Cada cabeça ainda cantarola uma música diferente.", "When the lake froze, it ate the whole feast. Each head still hums a different song."], size: 1.5 },
  { uid: "lord_broken", place: "reef", at: [30, 15], hours: 5, treasure: { id: "last_water", names: ["Última Água", "The Last Water"], power: 28, resist: { ice: 14, death: 12 }, gifts: [["crit", 6], ["heal", 6]], palette: ["#6affe0", "#4a5a60", "#ffffff"] },
    id: "bone_leviathan", of: "tide_serpent", names: ["Leviatã de Osso", "The Bone Leviathan"], level: 25, hp: 8800, atk: [52, 63], xp: 13000, gold: [2400, 3400], wits: ["swift", "charge", "sap"], weak: ["energy", "holy"], resist: ["ice", "death"], magic: ["Maré que Volta", "The Returning Tide", "ice"], colors: ["#e8e0d0", "#6affe0"], lore: ["Morreu quando o mar foi embora. O corpo não ficou sabendo, e continua procurando água.", "It died when the sea left. The body was never told, and goes on looking for water."], size: 1.7 },
  { uid: "lord_fifth", place: "brink", at: [14, 9], hours: 6, treasure: { id: "own_name", names: ["O Seu Nome", "Your Own Name"], power: 40, resist: { fire: 10, ice: 10, energy: 10, earth: 10, death: 20 }, gifts: [["spell", 6], ["crit", 6], ["guard", 4]], palette: ["#ffffff", "#c83a5a", "#ffe9b0"] },
    id: "missing_name", of: "last_confessor", names: ["O Nome que Falta", "The Missing Name"], level: 30, hp: 11500, atk: [58, 70], xp: 19000, gold: [3600, 5000], wits: ["mute", "dispel", "summon"], weak: ["holy", "physical"], resist: ["death", "energy"], magic: ["Riscar", "Strike Out", "death"], colors: ["#f4f0ff", "#ff2a4a"], lore: ["A lista tinha quatrocentos e doze nomes. Ele é o quatrocentos e treze, e ninguém quis escrevê-lo.", "The list had four hundred and twelve names. He is the four hundred and thirteenth, and nobody would write him down."], size: 1.7 },
  // One at the far end of each realm.
  ...REALMS.map(({ id, element, lord }): WorldLord => ({
    uid: `lord_${id}`, place: `${id}_land`, at: [LORD_AT.x, LORD_AT.y], hours: 6, id: lord.id, of: lord.of, ...(lord.as ? { as: lord.as } : {}), names: [...lord.names], level: lord.level, ...strengthAt(lord.level, "lord"), wits: lord.wits, weak: lord.weak, resist: lord.resist, magic: [...lord.magic], colors: lord.colors, lore: [...lord.lore], size: lord.size,
    treasure: { id: `${id}_treasure`, names: [...lord.charm], power: Math.round(42 * (lord.level / 30) ** 0.8), resist: { [element]: 20, death: 14, fire: 12, ice: 12 }, gifts: lord.gifts, palette: [lord.colors[0], "#3a2a4a", lord.colors[1]] },
  })),
];
/** Every treasure there is, and the level it asks for. */
export const TREASURES = [...DEPTHS.map(({ treasure, level }) => ({ ...treasure, level })), ...WORLD_LORDS.map(({ treasure, level }) => ({ ...treasure, level }))];
export const LORDS: Lord[] = [...DEPTHS.map(({ lord }) => lord), ...WORLD_LORDS, ...CAVE_LORDS];
/** Whose shape each of them has. */
export const KIN_OF: Record<string, string> = { ...Object.fromEntries(LORDS.map(({ id, of }) => [id, of])), ...Object.fromEntries(Object.entries({ ...KIN_LOOK, ...REALM_LOOK }).map(([id, { of }]) => [id, of])) };
/** The size and the colours it puts on that shape. */
export const lookById = (id: string): Pick<Lord, "of" | "as" | "size" | "colors"> | undefined => lordById(id) ?? KIN_LOOK[id] ?? REALM_LOOK[id];
export const lordById = (id: string): Lord | undefined => LORDS.find((lord) => lord.id === id);
