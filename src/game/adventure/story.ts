import { crawlBarrier, gateIsOpen } from "./crawl";
import { MAX_LEVEL } from "../content/config";
import { addGoldValue } from "../player/coins";
import { canCarry, overweightMessage } from "../player/capacity";
import { GATHER_SPOTS, ITEMS, NPCS, TILE_GRID, npcAt, type GatherSpot, type NpcDef, type NpcId } from "../content/data";
import { statsForLevel } from "../player/death";
import { addInventoryItem, isWalkable, normalizeText } from "../helpers";
import { formatLevelUpSummary, levelUpDelta } from "../combat/stats";
import type { ItemVisual, Lang, MaterialId, PlayerState, ProgressState, QuestAction } from "../types";

/**
 * The story of the War Horn and the errands around it. Quests are told by people on the map and
 * mostly ask to bring things: some fall from monsters, some lie on the ground. Adding a quest is
 * adding an entry to QUESTS and, if needed, its items here and its spots in world.ts.
 */
type Text = Record<Lang, string>;

export interface QuestItemDef {
  name: string;
  namePt: string;
  visual: ItemVisual;
  /** Monsters that carry it, and the chance of each one doing so. */
  from?: { monsters: string[]; chance: number };
}

const look = (shape: ItemVisual["shape"], primary: string, secondary: string, accent: string): ItemVisual => ({ shape, palette: { primary, secondary, accent } });

export const QUEST_ITEMS: Record<string, QuestItemDef> = {
  rat_tail: { name: "Rat Tail", namePt: "Rabo de Rato", visual: look("tail", "#d99a92", "#8c7566", "#f0c0b8"), from: { monsters: ["rat"], chance: 0.8 } },
  torn_note: { name: "Torn Note", namePt: "Bilhete Rasgado", visual: look("scroll", "#ecdcb6", "#b98a52", "#8e2a2a"), from: { monsters: ["goblin"], chance: 0.7 } },
  snake_fang: { name: "Snake Fang", namePt: "Presa de Cobra", visual: look("tusk", "#f3ecd4", "#b8d060", "#6f9f3a"), from: { monsters: ["snake"], chance: 0.75 } },
  swamp_lily: { name: "Swamp Lily", namePt: "Lírio do Pântano", visual: look("flower", "#efe6ff", "#4f8a4a", "#ffd84a") },
  toll_pouch: { name: "Stolen Pouch", namePt: "Bolsa Roubada", visual: look("pouch", "#8a5a38", "#5c3a28", "#f2c84b"), from: { monsters: ["troll"], chance: 0.75 } },
  mushroom: { name: "Forest Mushroom", namePt: "Cogumelo da Floresta", visual: look("mushroom", "#d9483f", "#efe0c4", "#fff0e0") },
  bear_ham: { name: "Bear Ham", namePt: "Pernil de Urso", visual: look("meat", "#c4584a", "#e8a08a", "#f3ecd4"), from: { monsters: ["bear"], chance: 0.85 } },
  pickaxe: { name: "Lost Pickaxe", namePt: "Picareta Perdida", visual: look("pickaxe", "#a9b4c0", "#8a5a36", "#e0a83a") },
  worm_slime: { name: "Worm Slime", namePt: "Gosma de Verme", visual: look("potion", "#a8d04a", "#6f9f3a", "#e6f7a0"), from: { monsters: ["rotworm"], chance: 0.8 } },
  stolen_gear: { name: "Stolen Gear", namePt: "Engrenagem Roubada", visual: look("gear", "#c98a4a", "#7a4f33", "#ffe08a"), from: { monsters: ["dwarf_soldier"], chance: 0.8 } },
  old_bone: { name: "Royal Bone", namePt: "Osso da Guarda Real", visual: look("bone", "#eae3cf", "#a89a7a", "#ffffff"), from: { monsters: ["skeleton"], chance: 0.8 } },
  black_seal: { name: "Black Seal", namePt: "Selo Negro", visual: look("seal", "#3a2a52", "#6e1f2c", "#b8ff5a"), from: { monsters: ["necromancer"], chance: 1 } },
  crown_shard: { name: "Crown Shard", namePt: "Pedaço de Coroa", visual: look("crest", "#e8c25a", "#a86a1c", "#6fd0ff"), from: { monsters: ["ghoul"], chance: 0.75 } },
  grave_flower: { name: "Grave Flower", namePt: "Flor de Túmulo", visual: look("flower", "#8fb8ff", "#3f6f58", "#ffffff") },
  iron_band: { name: "Iron Band", namePt: "Argola de Ferro", visual: look("ring", "#8d95a3", "#565d6e", "#dfe6ec"), from: { monsters: ["orc_berserker"], chance: 0.85 } },
  orc_rune: { name: "Orc Rune", namePt: "Runa Orc", visual: look("ore", "#5a5668", "#7cd0ff", "#eaffff"), from: { monsters: ["orc_shaman"], chance: 0.85 } },
  war_plan: { name: "War Plan", namePt: "Plano de Guerra", visual: look("scroll", "#d8b98a", "#6e1f2c", "#3a2a2a") },
  war_horn: { name: "War Horn", namePt: "Chifre de Guerra", visual: look("horn", "#e6d3a4", "#e0a83a", "#a8323a"), from: { monsters: ["orc_warlord"], chance: 1 } },
  minotaur_horn: { name: "Minotaur Horn", namePt: "Chifre de Minotauro", visual: look("tusk", "#d8c08a", "#7a4f33", "#5c3a28"), from: { monsters: ["minotaur"], chance: 0.75 } },
  cyclops_eye: { name: "Cyclops Eye", namePt: "Olho de Ciclope", visual: look("eye", "#f7f0e6", "#3a86c8", "#1b1424"), from: { monsters: ["cyclops"], chance: 0.8 } },
  dragon_heart: { name: "Dragon Heart", namePt: "Coração de Dragão", visual: look("heart", "#d9302a", "#8e2436", "#ffb04a"), from: { monsters: ["dragon"], chance: 1 } },
};

export interface QuestDef {
  id: string;
  /** Number of the chapter; side quests have none. */
  chapter?: number;
  title: Text;
  giver: NpcId;
  /** Who takes the delivery, when it is not the giver. */
  receiver?: NpcId;
  level: number;
  after?: string;
  items: Record<string, number>;
  /** Kinds of creature with at least five kills in the bestiary. */
  study?: number;
  /** Where to go, for the goal card. */
  hint: Text;
  offer: Text;
  waiting: Text;
  thanks: Text;
  reward: { gold: number; xp: number; items?: Record<string, number>; materials?: Partial<Record<MaterialId, number>> };
}

export const STORY_TITLE: Text = { pt: "O Chifre de Guerra", en: "The War Horn" };
export const GATE_QUEST = "gate_key";
export const STUDY_KILLS = 5;

export const QUESTS: QuestDef[] = [
  {
    id: "smoke", chapter: 1, giver: "maren", level: 1,
    title: { pt: "Fumaça no Leste", en: "Smoke in the East" },
    items: { torn_note: 3 },
    hint: { pt: "Goblins, na Floresta dos Lobos, ao sul", en: "Goblins, in the Wolf Forest, to the south" },
    offer: {
      pt: "Há três noites vejo fumaça no leste, e os goblins da floresta apareceram com moedas novas no bolso. Alguém está pagando por eles. Traga três bilhetes que eles carregam. Quero saber quem escreve.",
      en: "For three nights I have seen smoke in the east, and the forest goblins have new coins in their pockets. Somebody is paying them. Bring me three of the notes they carry. I want to know who writes them.",
    },
    waiting: { pt: "Os goblins ficam na floresta, descendo a estrada. Junte os bilhetes; um só não conta a história toda.", en: "The goblins are in the forest, down the road. Gather the notes; one alone does not tell the whole story." },
    thanks: {
      pt: "\"Vigiem a vila até o chifre tocar.\" É letra de orc, e a tinta é cara. Eles estão se juntando numa fortaleza no fim da Estrada da Guerra. Precisamos entrar lá antes que esse chifre toque.",
      en: "\"Watch the village until the horn sounds.\" That is an orc's hand, and expensive ink. They are gathering in a fortress at the end of the War Road. We have to get in before that horn sounds.",
    },
    reward: { gold: 60, xp: 40, items: { health_potion: 2 } },
  },
  {
    id: "smith", chapter: 2, giver: "maren", receiver: "borin", level: 5, after: "smoke",
    title: { pt: "O Ferreiro da Mina", en: "The Smith in the Mine" },
    items: { stolen_gear: 3 },
    hint: { pt: "Soldados Anões na Mina, a leste. Entregue a Borin", en: "Dwarf Soldiers in the Mine, to the east. Deliver to Borin" },
    offer: {
      pt: "O portão da fortaleza foi feito por um anão: Borin. Ele se escondeu no norte da Mina Abandonada quando os próprios soldados o roubaram. Recupere três engrenagens dele e leve direto a ele. Assim ele escuta você.",
      en: "The gate of the fortress was made by a dwarf: Borin. He hid in the north of the Abandoned Mine when his own soldiers robbed him. Recover three of his gears and take them straight to him. Then he will listen.",
    },
    waiting: { pt: "Minhas engrenagens! Os soldados da mina venderam metade, mas ainda andam com algumas. Volte com três.", en: "My gears! The soldiers in the mine sold half, but they still carry some. Come back with three." },
    thanks: {
      pt: "Então a velha Maren ainda manda gente no meu esconderijo. Sim, eu fiz o portão, e me arrependo todo dia. Ele só abre com uma chave de duas metades. A minha está aqui. A outra eu confiei aos mortos.",
      en: "So old Maren still sends people to my hideout. Yes, I made that gate, and I regret it every day. It only opens with a key in two halves. Mine is here. The other I trusted to the dead.",
    },
    reward: { gold: 140, xp: 100, materials: { ore: 6 } },
  },
  {
    id: "dead", chapter: 3, giver: "borin", receiver: "sela", level: 9, after: "smith",
    title: { pt: "Os Mortos Não Dormem", en: "The Dead Do Not Sleep" },
    items: { old_bone: 4, black_seal: 1 },
    hint: { pt: "Esqueletos e o Necromante, na Cripta. Entregue a Irmã Sela, no Pântano", en: "Skeletons and the Necromancer, in the Crypt. Deliver to Sister Sela, in the Swamp" },
    offer: {
      pt: "Escondi a outra metade na cripta do Rei Aldemar, ao sul da Estrada da Guerra. Agora um necromante acordou a guarda inteira. Traga quatro ossos da guarda e o selo negro que ele usa. Leve à Irmã Sela, no pântano. Ela sabe devolver o sono a eles.",
      en: "I hid the other half in King Aldemar's crypt, south of the War Road. Now a necromancer has woken the whole guard. Bring four bones of the guard and the black seal he wears. Take them to Sister Sela, in the swamp. She knows how to give them back their sleep.",
    },
    waiting: { pt: "Ouço os mortos daqui. Preciso de quatro ossos da guarda e do selo negro do necromante. Leve luz: a cripta é escura.", en: "I can hear the dead from here. I need four bones of the guard and the necromancer's black seal. Take a light: the crypt is dark." },
    thanks: {
      pt: "Durmam, guardas de Aldemar. O selo tem duas marcas: a do necromante e a do Senhor da Guerra. Ele prometeu aos orcs um exército que não cansa. E aqui, presa ao osso, estava a metade da chave.",
      en: "Sleep, guards of Aldemar. The seal bears two marks: the necromancer's and the Warlord's. He promised the orcs an army that never tires. And here, tied to the bone, was the other half of the key.",
    },
    reward: { gold: 260, xp: 220, items: { strong_health_potion: 2 } },
  },
  {
    id: GATE_QUEST, chapter: 4, giver: "sela", receiver: "borin", level: 10, after: "dead",
    title: { pt: "A Chave de Duas Metades", en: "The Key in Two Halves" },
    items: { iron_band: 3, orc_rune: 1 },
    hint: { pt: "Berserkers e Xamãs, na Estrada da Guerra. Entregue a Borin, na Mina", en: "Berserkers and Shamans, on the War Road. Deliver to Borin, in the Mine" },
    offer: {
      pt: "Borin vai precisar de ferro orc para unir as metades: o portão reconhece o próprio metal. Três argolas dos berserkers e uma runa de xamã bastam. Eles acampam na Estrada da Guerra, a leste da floresta.",
      en: "Borin will need orc iron to join the halves: the gate knows its own metal. Three bands from the berserkers and one shaman's rune will do. They camp on the War Road, east of the forest.",
    },
    waiting: { pt: "Três argolas de berserker e uma runa de xamã. Com menos que isso, a chave quebra na fechadura.", en: "Three berserker bands and a shaman's rune. With any less, the key breaks in the lock." },
    thanks: {
      pt: "Pronto. Feia, pesada e minha melhor obra. O portão no fim da Estrada da Guerra vai abrir para você, e só para você. Eu espero nunca mais precisar fazer outra.",
      en: "Done. Ugly, heavy and my finest work. The gate at the end of the War Road will open for you, and only for you. I hope I never have to make another.",
    },
    reward: { gold: 240, xp: 180, materials: { tusk: 6 } },
  },
  {
    id: "horn", chapter: 5, giver: "borin", receiver: "maren", level: 11, after: GATE_QUEST,
    title: { pt: "Fortaleza Orc", en: "Orc Fortress" },
    items: { war_plan: 3, war_horn: 1 },
    hint: { pt: "Planos e o Senhor da Guerra, na Fortaleza Orc. Volte a Maren", en: "Plans and the Warlord, in the Orc Fortress. Return to Maren" },
    offer: {
      pt: "Lá dentro você vai achar os planos de ataque espalhados pelas tendas: pegue três. Depois, o Senhor da Guerra, na sala do trono. Ele não larga o chifre nem para dormir. Leve tudo a Maren.",
      en: "Inside you will find the plans of attack lying around the tents: take three. Then the Warlord, in the throne room. He does not let go of the horn even to sleep. Take everything to Maren.",
    },
    waiting: { pt: "Ainda ouço os tambores. Três planos de guerra e o chifre: é isso que acaba com o cerco.", en: "I can still hear the drums. Three war plans and the horn: that is what ends the siege." },
    thanks: {
      pt: "O ataque era amanhã. Amanhã! O Vale inteiro deve a vida a você. Mas olhe o chifre: isto não é osso de boi. É de dragão. E ele já foi tocado uma vez.",
      en: "The attack was tomorrow. Tomorrow! The whole Vale owes you its life. But look at the horn: this is not the bone of an ox. It is a dragon's. And it has already been blown once.",
    },
    reward: { gold: 900, xp: 500, items: { warlord_ring: 1 } },
  },
  {
    id: "ember", chapter: 6, giver: "maren", level: 13, after: "horn",
    title: { pt: "A Última Brasa", en: "The Last Ember" },
    items: { dragon_heart: 1 },
    hint: { pt: "O Dragão, no covil ao norte da Fortaleza", en: "The Dragon, in the lair north of the Fortress" },
    offer: {
      pt: "O chifre acordou o dono. A montanha ao norte da fortaleza está quente outra vez. Vá quando estiver pronto, com gelo se puder, e traga o coração dele. Só assim o Vale volta a dormir.",
      en: "The horn woke its owner. The mountain north of the fortress is warm again. Go when you are ready, with ice if you can, and bring me its heart. Only then will the Vale sleep again.",
    },
    waiting: { pt: "A montanha ainda solta fumaça. O dragão resiste ao fogo, mas odeia gelo.", en: "The mountain still smokes. The dragon shrugs off fire, but hates ice." },
    thanks: {
      pt: "Ainda está quente. Vou guardá-lo sob a fonte, e por cem anos a água desta vila vai curar quem beber dela. Quando perguntarem quem foi, direi o seu nome.",
      en: "It is still warm. I will keep it under the fountain, and for a hundred years the water of this village will heal whoever drinks it. When they ask who did it, I will say your name.",
    },
    reward: { gold: 2000, xp: 900, items: { strong_health_potion: 5, strong_mana_potion: 5 } },
  },

  {
    id: "barn", giver: "rurik", level: 1,
    title: { pt: "Ratos no Celeiro", en: "Rats in the Barn" },
    items: { rat_tail: 4 },
    hint: { pt: "Ratos, nos Campos Verdes", en: "Rats, in the Green Meadows" },
    offer: { pt: "Primeira vez fora do muro? Comece pelos ratos do lago: comem mais trigo do que a vila inteira. Quatro rabos e eu pago, sem perguntas.", en: "First time outside the wall? Start with the rats by the pond: they eat more wheat than the whole village. Four tails and I pay, no questions asked." },
    waiting: { pt: "Quatro rabos. Eu conto.", en: "Four tails. I do count." },
    thanks: { pt: "Um, dois, três, quatro. Bom trabalho. Leve estas tochas: as cavernas ao norte da vila são um breu.", en: "One, two, three, four. Good work. Take these torches: the caves north of the village are pitch dark." },
    reward: { gold: 35, xp: 30, items: { torch: 2 } },
  },
  {
    id: "toll", giver: "rurik", level: 3, after: "barn",
    title: { pt: "Pedágio de Troll", en: "Troll Toll" },
    items: { toll_pouch: 4 },
    hint: { pt: "Trolls, no Pântano, ao sul da floresta", en: "Trolls, in the Swamp, south of the forest" },
    offer: { pt: "Os trolls do pântano inventaram um pedágio. O preço é tudo o que você tiver. Recupere quatro bolsas dos viajantes e eu devolvo aos donos.", en: "The swamp trolls invented a toll. The price is everything you have. Recover four travellers' pouches and I will return them to their owners." },
    waiting: { pt: "Siga a estrada da floresta até o fim. Se o chão ficou mole, você chegou.", en: "Follow the forest road to its end. If the ground turned soft, you are there." },
    thanks: { pt: "Uma delas era minha. Não conte a ninguém.", en: "One of them was mine. Tell nobody." },
    reward: { gold: 110, xp: 70, materials: { hide: 6 } },
  },
  {
    id: "pie", giver: "tilda", level: 3,
    title: { pt: "Torta de Caçador", en: "Hunter's Pie" },
    items: { mushroom: 3, bear_ham: 2 },
    hint: { pt: "Cogumelos no chão e ursos, na Floresta", en: "Mushrooms on the ground and bears, in the Forest" },
    offer: { pt: "Minha torta leva três cogumelos vermelhos, que crescem nos cantos da floresta, e dois pernis de urso. Os ursos discordam da receita.", en: "My pie takes three red mushrooms, which grow in the corners of the forest, and two bear hams. The bears disagree with the recipe." },
    waiting: { pt: "O forno está aceso! Três cogumelos e dois pernis.", en: "The oven is hot! Three mushrooms and two hams." },
    thanks: { pt: "Que cheiro! Deixei uns pedaços em frasco para você. Não pergunte como se engarrafa uma torta.", en: "What a smell! I put some of it in bottles for you. Do not ask how one bottles a pie." },
    reward: { gold: 80, xp: 70, items: { health_potion: 4 } },
  },
  {
    id: "antidote", giver: "sela", level: 3,
    title: { pt: "O Antídoto", en: "The Antidote" },
    items: { snake_fang: 4, swamp_lily: 3 },
    hint: { pt: "Cobras e lírios no chão, no Pântano", en: "Snakes and lilies on the ground, in the Swamp" },
    offer: { pt: "Três crianças da vila foram mordidas. O antídoto leva quatro presas de cobra e três lírios do pântano. Os lírios crescem na beira d'água, um em cada canto.", en: "Three village children were bitten. The antidote takes four snake fangs and three swamp lilies. The lilies grow by the water, one in each corner." },
    waiting: { pt: "Depressa, mas olhe onde pisa. Quatro presas, três lírios.", en: "Hurry, but watch your step. Four fangs, three lilies." },
    thanks: { pt: "Vai dar para as três e ainda sobra. O que sobra é seu.", en: "Enough for all three, and some to spare. What is left is yours." },
    reward: { gold: 80, xp: 80, items: { strong_health_potion: 2 } },
  },
  {
    id: "tools", giver: "borin", level: 4,
    title: { pt: "Ferramentas Perdidas", en: "Lost Tools" },
    items: { pickaxe: 3, worm_slime: 3 },
    hint: { pt: "Picaretas no chão da Mina e Vermes da Terra nas cavernas", en: "Pickaxes on the floor of the Mine and Rotworms in the caves" },
    offer: { pt: "Larguei três picaretas pela mina quando fugi. E, já que vai andar, traga três gosmas de verme: não existe graxa melhor.", en: "I dropped three pickaxes around the mine when I ran. And since you will be walking, bring three worm slimes: there is no better grease." },
    waiting: { pt: "Três picaretas, três gosmas. E não misture na bolsa.", en: "Three pickaxes, three slimes. And do not mix them in the bag." },
    thanks: { pt: "Afiadas e engraxadas. Leve este minério; eu já não tenho braço para tanto.", en: "Sharp and greased. Take this ore; I no longer have the arm for so much." },
    reward: { gold: 110, xp: 100, materials: { ore: 10 } },
  },
  {
    id: "field_notes", giver: "ines", level: 4,
    title: { pt: "Caderno de Campo", en: "Field Notes" },
    items: {}, study: 6,
    hint: { pt: "Derrote 5 de cada uma de 6 criaturas diferentes", en: "Defeat 5 each of 6 different creatures" },
    offer: { pt: "Estou escrevendo o bestiário definitivo do Vale, e você tem o que me falta: coragem. Estude seis criaturas diferentes, derrotando cinco de cada, e me conte tudo.", en: "I am writing the definitive bestiary of the Vale, and you have what I lack: courage. Study six different creatures, defeating five of each, and tell me everything." },
    waiting: { pt: "Seis criaturas, cinco de cada. O Bestiário mostra quanto falta.", en: "Six creatures, five of each. The Bestiary shows how much is left." },
    thanks: { pt: "Fascinante! O troll faz mesmo esse barulho? Seu nome vai na dedicatória.", en: "Fascinating! Does the troll really make that noise? Your name goes in the dedication." },
    reward: { gold: 260, xp: 160, items: { mana_potion: 4 } },
  },
  {
    id: "crown", giver: "aldemar", level: 7,
    title: { pt: "A Coroa Partida", en: "The Broken Crown" },
    items: { crown_shard: 3, grave_flower: 3 },
    hint: { pt: "Carniçais e flores no chão, na Cripta", en: "Ghouls and flowers on the ground, in the Crypt" },
    offer: { pt: "Um vivo, enfim. Os carniçais roeram minha coroa: traga três pedaços. E três flores de túmulo, que ninguém me deixa há duzentos anos.", en: "A living soul, at last. The ghouls gnawed my crown: bring me three shards. And three grave flowers, which nobody has left me for two hundred years." },
    waiting: { pt: "Tenho todo o tempo do mundo. Três pedaços, três flores.", en: "I have all the time in the world. Three shards, three flowers." },
    thanks: { pt: "Pesa menos do que eu lembrava. Leve a seda da minha mortalha. Eu insisto: não sinto frio.", en: "It weighs less than I remember. Take the silk of my shroud. I insist: I do not feel the cold." },
    reward: { gold: 200, xp: 200, materials: { silk: 10 } },
  },
  {
    id: "maze", giver: "salim", level: 9,
    title: { pt: "O Labirinto sem Saída", en: "The Maze with No Way Out" },
    items: { minotaur_horn: 4, cyclops_eye: 1 },
    hint: { pt: "Minotauros e Ciclopes, no Deserto", en: "Minotaurs and Cyclopes, in the Desert" },
    offer: { pt: "Amigo! Entrei neste deserto para vender tapetes e estou aqui há um mês. Quatro chifres de minotauro e um olho de ciclope pagam minha caravana de volta, e sobra para você.", en: "Friend! I came into this desert to sell rugs and I have been here a month. Four minotaur horns and one cyclops eye will pay for my caravan home, with some left for you." },
    waiting: { pt: "Quatro chifres e um olho. Cuidado quando o minotauro abaixar a cabeça.", en: "Four horns and one eye. Beware when the minotaur lowers its head." },
    thanks: { pt: "Que beleza de olho! Tome, este brasão veio parar nas minhas mãos. Não pergunte como.", en: "What a beautiful eye! Here, this crest came into my hands. Do not ask how." },
    reward: { gold: 420, xp: 260, materials: { crest: 1 } },
  },
];

/** What people say when they have no work to offer. */
const SMALL_TALK: Record<NpcId, Text> = {
  maren: { pt: "Descanse na fonte antes de sair. O Vale precisa de você inteiro.", en: "Rest at the fountain before you leave. The Vale needs you whole." },
  tilda: { pt: "Quem luta de barriga vazia perde em dobro.", en: "Whoever fights on an empty stomach loses twice." },
  ines: { pt: "Cada criatura tem um elemento que a machuca mais. Está tudo no Bestiário.", en: "Every creature has an element that hurts it more. It is all in the Bestiary." },
  rurik: { pt: "Sul, floresta. Leste, mina. Norte, orcs. Se ficar em dúvida, corra.", en: "South, forest. East, mine. North, orcs. If in doubt, run." },
  borin: { pt: "Bom aço não tem pressa.", en: "Good steel is never in a hurry." },
  sela: { pt: "O pântano só engole quem tem pressa.", en: "The swamp only swallows those in a hurry." },
  aldemar: { pt: "Reinei por quarenta anos. Morto, já faz duzentos. Este cargo é mais calmo.", en: "I reigned for forty years. I have been dead for two hundred. This post is quieter." },
  salim: { pt: "Tapetes! Quase sem areia!", en: "Rugs! Almost free of sand!" },
};

export const questById = (id: string): QuestDef | undefined => QUESTS.find((quest) => quest.id === id);
export const receiverOf = (quest: QuestDef): NpcId => quest.receiver ?? quest.giver;
const npcById = (id: NpcId): NpcDef => NPCS.find((npc) => npc.id === id)!;
export const npcName = (id: NpcId, lang: Lang): string => (lang === "pt" ? npcById(id).namePt : npcById(id).name);

export type QuestStatus = "locked" | "offer" | "active" | "ready" | "done";

export const studied = (player: PlayerState): number => Object.values(player.progress.kills).filter((kills) => kills >= STUDY_KILLS).length;

export function questStatus(player: PlayerState, quest: QuestDef): QuestStatus {
  const { story, questItems } = player.progress;
  if (story[quest.id] === "done") return "done";
  if (story[quest.id] === "active") {
    const complete = Object.entries(quest.items).every(([id, qty]) => (questItems[id] ?? 0) >= qty) && studied(player) >= (quest.study ?? 0);
    return complete ? "ready" : "active";
  }
  return player.level < quest.level || (quest.after && story[quest.after] !== "done") ? "locked" : "offer";
}

/** Everything a quest counts, with how much of it is done. */
export function questParts(player: PlayerState, quest: QuestDef, lang: Lang): { id: string; label: string; have: number; need: number }[] {
  const parts = Object.entries(quest.items).map(([id, need]) => ({
    id,
    label: lang === "pt" ? QUEST_ITEMS[id].namePt : QUEST_ITEMS[id].name,
    have: Math.min(need, player.progress.questItems[id] ?? 0),
    need,
  }));
  if (quest.study) parts.push({ id: "study", label: lang === "pt" ? "Criaturas estudadas" : "Creatures studied", have: Math.min(quest.study, studied(player)), need: quest.study });
  return parts;
}

/** Items still missing for the running quests. */
export function wantedItems(player: PlayerState): Set<string> {
  const wanted = new Set<string>();
  for (const quest of QUESTS) {
    if (player.progress.story[quest.id] !== "active") continue;
    for (const [id, need] of Object.entries(quest.items)) if ((player.progress.questItems[id] ?? 0) < need) wanted.add(id);
  }
  return wanted;
}

const needOf = (player: PlayerState, itemId: string) =>
  QUESTS.reduce((most, quest) => (player.progress.story[quest.id] === "active" ? Math.max(most, quest.items[itemId] ?? 0) : most), 0);

function collect(player: PlayerState, itemId: string, lang: Lang): { player: PlayerState; line: string } {
  const have = (player.progress.questItems[itemId] ?? 0) + 1;
  const def = QUEST_ITEMS[itemId];
  const quest = QUESTS.find((entry) => player.progress.story[entry.id] === "active" && entry.items[itemId]);
  const next = { ...player, progress: { ...player.progress, questItems: { ...player.progress.questItems, [itemId]: have } } };
  let line = `${lang === "pt" ? def.namePt : def.name} ${have}/${needOf(player, itemId)} (${lang === "pt" ? "missão" : "quest"})`;
  if (quest && questStatus(next, quest) === "ready") {
    line += lang === "pt" ? `. Tudo pronto: fale com ${npcName(receiverOf(quest), lang)}!` : `. All set: talk to ${npcName(receiverOf(quest), lang)}!`;
  }
  return { player: next, line };
}

/** Quest items a defeated monster leaves, only while somebody asked for them. */
export function questDrops(player: PlayerState, templateId: string, lang: Lang, random: () => number = Math.random): { player: PlayerState; lines: string[] } {
  const lines: string[] = [];
  for (const itemId of wantedItems(player)) {
    const from = QUEST_ITEMS[itemId].from;
    if (!from?.monsters.includes(templateId) || random() >= from.chance) continue;
    const got = collect(player, itemId, lang);
    player = got.player;
    lines.push(`+1 ${got.line}`);
  }
  return { player, lines };
}

/** Spots this character can see and pick up right now. */
export function visibleSpots(player: PlayerState): GatherSpot[] {
  const wanted = wantedItems(player);
  return wanted.size === 0 ? [] : GATHER_SPOTS.filter((spot) => wanted.has(spot.itemId) && !player.progress.gathered.includes(spot.id));
}

export function pickUpAt(player: PlayerState, x: number, y: number, lang: Lang): { player: PlayerState; line: string } | null {
  const spot = visibleSpots(player).find((entry) => entry.x === x && entry.y === y);
  if (!spot) return null;
  const got = collect(player, spot.itemId, lang);
  return { line: `+1 ${got.line}`, player: { ...got.player, progress: { ...got.player.progress, gathered: [...got.player.progress.gathered, spot.id] } } };
}

// ---------------------------------------------------------------- the gate

export const hasGateKey = (player: PlayerState): boolean => player.progress.story[GATE_QUEST] === "done";

/** Where this character may step: like everybody else, plus the gate once they own its key. */
export function canStepOn(player: PlayerState, x: number, y: number): boolean {
  const tile = TILE_GRID[y]?.[x];
  if (tile === undefined) return false;
  if (tile === "crawl_gate") return gateIsOpen(player, x);
  return isWalkable(tile) || (tile === "gate" && hasGateKey(player));
}

export function blockedBy(player: PlayerState, x: number, y: number, lang: Lang): string | null {
  const crawl = crawlBarrier(player, x, y, lang);
  if (crawl) return crawl;
  if (TILE_GRID[y]?.[x] === "gate") {
    return lang === "pt"
      ? "O portão da Fortaleza Orc está trancado. A chave faz parte da história: siga os capítulos no diário."
      : "The gate of the Orc Fortress is locked. The key is part of the story: follow the chapters in the journal.";
  }
  return null;
}

/** Bosses behind the gate or a dungeon key are no use as contracts for somebody who cannot get in. */
export const canMeet = (player: PlayerState, templateId: string): boolean => !["bell_ringer", "architect"].includes(templateId) && (!["orc_warlord", "dragon"].includes(templateId) || hasGateKey(player));

// ---------------------------------------------------------------- talking

export function npcNear(x: number, y: number): NpcDef | null {
  for (const [dx, dy] of [[0, -1], [1, 0], [-1, 0], [0, 1], [1, -1], [-1, -1], [1, 1], [-1, 1]]) {
    const npc = npcAt(x + dx, y + dy);
    if (npc) return npc;
  }
  return null;
}

export function findNpc(query: string): NpcDef | null {
  const said = normalizeText(query);
  return NPCS.find((npc) => npc.aliases.some((alias) => said.split(" ").includes(alias))) ?? null;
}

export interface TalkEntry {
  quest: QuestDef;
  status: QuestStatus;
  text: string;
}

/** What a person has to say, most pressing first: deliveries, then new work, then reminders. */
export function talkEntries(player: PlayerState, npcId: NpcId, lang: Lang): TalkEntry[] {
  const order: QuestStatus[] = ["ready", "offer", "active"];
  return QUESTS.flatMap((quest): TalkEntry[] => {
    const status = questStatus(player, quest);
    if (status === "offer") return quest.giver === npcId ? [{ quest, status, text: quest.offer[lang] }] : [];
    if (status === "ready") {
      if (receiverOf(quest) === npcId) return [{ quest, status, text: lang === "pt" ? "Você conseguiu tudo! Deixe-me ver." : "You got everything! Let me see." }];
      return quest.giver === npcId ? [{ quest, status: "active", text: lang === "pt" ? `Leve tudo a ${npcName(receiverOf(quest), lang)}.` : `Take everything to ${npcName(receiverOf(quest), lang)}.` }] : [];
    }
    if (status === "active" && (receiverOf(quest) === npcId || quest.giver === npcId)) return [{ quest, status, text: quest.waiting[lang] }];
    return [];
  }).sort((a, b) => order.indexOf(a.status) - order.indexOf(b.status) || (a.quest.chapter ?? 99) - (b.quest.chapter ?? 99));
}

export const smallTalk = (npcId: NpcId, lang: Lang): string => SMALL_TALK[npcId][lang];

/** The mark over a person's head: ready to deliver, or with work to offer. */
export function npcMark(player: PlayerState, npcId: NpcId): "?" | "!" | null {
  let mark: "?" | "!" | null = null;
  for (const quest of QUESTS) {
    const status = questStatus(player, quest);
    if (status === "ready" && receiverOf(quest) === npcId) return "?";
    if (status === "offer" && quest.giver === npcId) mark = "!";
  }
  return mark;
}

// ---------------------------------------------------------------- taking and delivering

/** Experience from anything that is not a fight, with the same level-ups as a victory. */
export function gainXp(player: PlayerState, amount: number, lang: Lang): { player: PlayerState; lines: string[] } {
  let next = { ...player, xp: player.xp + amount };
  const lines: string[] = [];
  while (next.xp >= next.nextXp && next.level < MAX_LEVEL) {
    const level = next.level + 1;
    const pools = statsForLevel({ ...next, level }, level);
    lines.push(formatLevelUpSummary(levelUpDelta(player, level - 1, level), lang));
    next = {
      ...next,
      level,
      xp: next.xp - next.nextXp,
      nextXp: pools.nextXp,
      maxHp: pools.maxHp,
      maxMana: pools.maxMana,
      hp: Math.min(pools.maxHp, next.hp + Math.ceil(pools.maxHp * 0.5)),
      mana: Math.min(pools.maxMana, next.mana + Math.ceil(pools.maxMana * 0.5)),
    };
  }
  if (next.level >= MAX_LEVEL) next = { ...next, xp: Math.min(next.xp, next.nextXp) };
  return { player: next, lines };
}

export function rewardText(quest: QuestDef, lang: Lang): string {
  const pt = lang === "pt";
  const items = Object.entries(quest.reward.items ?? {}).map(([id, qty]) => `${qty}x ${pt ? ITEMS[id].namePt : ITEMS[id].name}`);
  return [`${quest.reward.gold}g`, `${quest.reward.xp} XP`, ...items].join(" · ");
}

export function applyQuestAction(player: PlayerState, action: QuestAction, lang: Lang): { ok: boolean; player: PlayerState; message: string } {
  const pt = lang === "pt";
  const fail = (ptText: string, enText: string) => ({ ok: false, player, message: pt ? ptText : enText });
  const quest = questById(action.questId);
  if (!quest) return fail("Missão desconhecida.", "Unknown quest.");
  const status = questStatus(player, quest);
  const who = action.type === "quest_accept" ? quest.giver : receiverOf(quest);
  const npc = npcById(who);
  if (Math.max(Math.abs(npc.x - player.x), Math.abs(npc.y - player.y)) > 1) {
    return fail(`Chegue perto de ${npc.namePt} primeiro.`, `Walk up to ${npc.name} first.`);
  }
  const { progress } = player;
  if (action.type === "quest_accept") {
    if (status !== "offer") return fail("Essa missão não está disponível.", "That quest is not available.");
    return {
      ok: true,
      player: { ...player, progress: { ...progress, story: { ...progress.story, [quest.id]: "active" } } },
      message: pt ? `Missão aceita: ${quest.title.pt}. ${quest.hint.pt}.` : `Quest accepted: ${quest.title.en}. ${quest.hint.en}.`,
    };
  }
  if (status !== "ready") return fail("Ainda falta alguma coisa para essa missão.", "Something is still missing for that quest.");
  for (const [id, qty] of Object.entries(quest.reward.items ?? {})) {
    if (!canCarry(player, ITEMS[id], qty)) return { ok: false, player, message: overweightMessage(ITEMS[id], qty, player, lang) };
  }
  const questItems = { ...progress.questItems };
  for (const id of Object.keys(quest.items)) delete questItems[id];
  const materials = { ...progress.materials };
  for (const [id, qty] of Object.entries(quest.reward.materials ?? {})) materials[id as MaterialId] = (materials[id as MaterialId] ?? 0) + qty;
  let next: PlayerState = {
    ...player,
    inventory: Object.entries(quest.reward.items ?? {}).reduce((bag, [id, qty]) => addInventoryItem(bag, ITEMS[id], qty), player.inventory),
    progress: {
      ...progress,
      materials,
      questItems,
      gathered: progress.gathered.filter((spotId) => !Object.keys(quest.items).some((id) => spotId.startsWith(`${id}_`))),
      story: { ...progress.story, [quest.id]: "done" },
    },
  };
  next = addGoldValue(next, quest.reward.gold);
  const grown = gainXp(next, quest.reward.xp, lang);
  const done = pt ? `Missão concluída: ${quest.title.pt}! +${rewardText(quest, lang)}.` : `Quest complete: ${quest.title.en}! +${rewardText(quest, lang)}.`;
  return { ok: true, player: grown.player, message: [done, ...grown.lines].join(" ") };
}

// ---------------------------------------------------------------- saves and goals

export function sanitizeStory(source: Partial<ProgressState>): Pick<ProgressState, "story" | "questItems" | "gathered"> {
  const story: ProgressState["story"] = {};
  const saved = source.story && typeof source.story === "object" ? source.story : {};
  for (const quest of QUESTS) if (saved[quest.id] === "active" || saved[quest.id] === "done") story[quest.id] = saved[quest.id];
  const questItems: Record<string, number> = {};
  const wanted = new Set(QUESTS.flatMap((quest) => (story[quest.id] === "active" ? Object.keys(quest.items) : [])));
  for (const [id, qty] of Object.entries(source.questItems && typeof source.questItems === "object" ? source.questItems : {})) {
    const amount = Math.max(0, Math.min(99, Math.floor(Number(qty) || 0)));
    if (wanted.has(id) && amount > 0) questItems[id] = amount;
  }
  const gathered = Array.isArray(source.gathered) ? GATHER_SPOTS.filter((spot) => source.gathered!.includes(spot.id) && wanted.has(spot.itemId)).map((spot) => spot.id) : [];
  return { story, questItems, gathered };
}

/** Where the main story stands, in one line. */
export function storyGoal(player: PlayerState, lang: Lang): { title: string; detail: string; value: number; max: number; ready: boolean } | null {
  const pt = lang === "pt";
  const ready = QUESTS.find((quest) => questStatus(player, quest) === "ready");
  if (ready) return { title: pt ? `Fale com ${npcName(receiverOf(ready), lang)}` : `Talk to ${npcName(receiverOf(ready), lang)}`, detail: `${ready.title[lang]}: ${pt ? "tudo pronto para entregar" : "everything is ready to deliver"}`, value: 0, max: 0, ready: true };
  const active = QUESTS.filter((quest) => questStatus(player, quest) === "active").sort((a, b) => (b.level <= player.level ? 1 : 0) - (a.level <= player.level ? 1 : 0) || (a.chapter ?? 99) - (b.chapter ?? 99))[0];
  if (active) {
    const parts = questParts(player, active, lang);
    return {
      title: `${active.title[lang]}: ${parts.filter((part) => part.have < part.need).map((part) => `${part.label} ${part.have}/${part.need}`).join(", ")}`,
      detail: active.hint[lang],
      value: parts.reduce((sum, part) => sum + part.have, 0),
      max: parts.reduce((sum, part) => sum + part.need, 0),
      ready: false,
    };
  }
  const offer = QUESTS.find((quest) => questStatus(player, quest) === "offer");
  if (offer) return { title: pt ? `Fale com ${npcName(offer.giver, lang)}` : `Talk to ${npcName(offer.giver, lang)}`, detail: `${offer.chapter ? `${pt ? "Capítulo" : "Chapter"} ${offer.chapter}: ` : ""}${offer.title[lang]}`, value: 0, max: 0, ready: true };
  const next = QUESTS.find((quest) => quest.chapter && player.progress.story[quest.id] === undefined);
  if (next) return { title: pt ? `Chegue ao nível ${next.level}` : `Reach level ${next.level}`, detail: `${pt ? "Capítulo" : "Chapter"} ${next.chapter}: ${next.title[lang]}`, value: player.level, max: next.level, ready: false };
  return null;
}
