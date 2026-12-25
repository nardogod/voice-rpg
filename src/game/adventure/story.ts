import type { WeaponFamily, BranchId } from "../types";
import { WAYFARER, WAYFARER_ARMS } from "../content/realmItems";
import { makesOf } from "../combat/weapons";
import { ORIGINS } from "../content/lore";
import { isSolved, nameRead, stoneDoorOpen } from "./mysteries";
import { crawlBarrier, gateIsOpen } from "./crawl";
import { MAX_LEVEL, xpPace } from "../content/config";
import { addGoldValue } from "../player/coins";
import { canCarry, overweightMessage } from "../player/capacity";
import { ARTS } from "../battle/arts";
import { withSpecial } from "../battle/state";
import { SHOPS } from "../content/shops";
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
  thistle_cap: { name: "Thistle Cap", namePt: "Gorro de Cardo", visual: look("flower", "#a86ac0", "#4f7a3a", "#ffe27a"), from: { monsters: ["thistle_imp"], chance: 0.8 } },
  crab_pincer: { name: "Crab Pincer", namePt: "Pinça de Caranguejo", visual: look("tusk", "#d8734a", "#8a3a24", "#ffe0c0"), from: { monsters: ["ditch_crab"], chance: 0.8 } },
  mole_claw: { name: "Mole Claw", namePt: "Garra de Toupeira", visual: look("tusk", "#d8c8b8", "#6a5a50", "#ff9a8a"), from: { monsters: ["gravel_mole"], chance: 0.8 } },
  cold_wick: { name: "Cold Wick", namePt: "Pavio Frio", visual: look("torch", "#7fd8b0", "#5a4a3a", "#eaffff"), from: { monsters: ["bog_candle"], chance: 0.8 } },
  rust_dust: { name: "Rust Dust", namePt: "Pó de Ferrugem", visual: look("pouch", "#b8683a", "#5a3020", "#ffcf8a"), from: { monsters: ["rust_moth"], chance: 0.8 } },
  scarab_wax: { name: "Scarab Wax", namePt: "Cera de Escaravelho", visual: look("potion", "#e0a83a", "#8a5a1c", "#fff0a8"), from: { monsters: ["bronze_scarab"], chance: 0.8 } },
  harpy_plume: { name: "Harpy Plume", namePt: "Pluma de Harpia", visual: look("tusk", "#e8d0a8", "#a8643a", "#fff6e0"), from: { monsters: ["dune_harpy"], chance: 0.8 } },
  broken_note: { name: "Broken Note", namePt: "Nota Quebrada", visual: look("scroll", "#e8dcf0", "#8a4a7a", "#3a2a4a"), from: { monsters: ["choir_of_teeth"], chance: 0.8 } },
  living_coral: { name: "Living Coral", namePt: "Coral Vivo", visual: look("ore", "#e07a6a", "#ffd0c0", "#8ff0ff"), from: { monsters: ["coral_knight"], chance: 0.8 } },
  bell_clapper: { name: "Bell Clapper", namePt: "Badalo", visual: look("gear", "#4a9a8a", "#1f4a44", "#ffe27a"), from: { monsters: ["drowned_bell"], chance: 0.9 } },
  glass_tine: { name: "Glass Tine", namePt: "Ponta de Galhada", visual: look("horn", "#a8e8f0", "#4a8a9a", "#ff7ad8"), from: { monsters: ["glass_stag"], chance: 0.8 } },
  stopped_sand: { name: "Stopped Sand", namePt: "Areia Parada", visual: look("pouch", "#d8a858", "#6a4a28", "#8fe3ff"), from: { monsters: ["hourglass"], chance: 0.9 } },
  list_scrap: { name: "Scrap of a List", namePt: "Pedaço de Lista", visual: look("scroll", "#e8d8b0", "#8a6a3a", "#3a2a2a"), from: { monsters: ["bandaged_king"], chance: 0.75 } },
  bull_oath: { name: "The Bull's Oath", namePt: "Juramento do Touro", visual: look("seal", "#c98a3a", "#5a3018", "#ffd84a"), from: { monsters: ["bull_king"], chance: 1 } },
  swallowed_sun: { name: "Swallowed Sun", namePt: "Sol Engolido", visual: look("ore", "#ffb83a", "#d8572a", "#ffffd0"), from: { monsters: ["eclipse_lord"], chance: 1 } },
  log_leaf: { name: "Leaf of a Ship's Log", namePt: "Folha do Diário de Bordo", visual: look("scroll", "#b8d8e0", "#3a6a8a", "#1a2a3a"), from: { monsters: ["tide_serpent"], chance: 0.8 } },
  dragon_breath: { name: "Dragon's Breath", namePt: "Sopro de Dragão", visual: look("potion", "#ff7a2c", "#8e2436", "#ffe27a"), from: { monsters: ["dragon"], chance: 1 } },
  hound_ember: { name: "Hound Ember", namePt: "Brasa de Cão", visual: look("ore", "#ff8a3c", "#4a2a24", "#fff0a0"), from: { monsters: ["ash_hound"], chance: 0.7 } },
  leviathan_scale: { name: "Leviathan Scale", namePt: "Escama de Leviatã", visual: look("hide", "#3f9ac8", "#1f4a6a", "#c8f4ff"), from: { monsters: ["tide_serpent"], chance: 0.6 } },
  drowned_song: { name: "Drowned Song", namePt: "Canção Afogada", visual: look("scroll", "#8fd8e0", "#2a5a6a", "#ffffff"), from: { monsters: ["drowned_bell"], chance: 0.8 } },
  still_second: { name: "Still Second", namePt: "Segundo Parado", visual: look("ring", "#ffe08a", "#8a6a3a", "#ffffff"), from: { monsters: ["hourglass"], chance: 0.6 } },
  other_face: { name: "Other Face", namePt: "Outra Face", visual: look("seal", "#c8d8f0", "#4a5a7a", "#ff8ad8"), from: { monsters: ["mirror_twin"], chance: 0.7 } },
  struck_name: { name: "Struck Name", namePt: "Nome Riscado", visual: look("seal", "#3a2a52", "#e0a83a", "#ffd84a"), from: { monsters: ["nameless_king"], chance: 1 } },
};

export type GiftKind = "helmet" | "armor" | "legs" | "boots" | "weapon";
const ARM_OF: Record<BranchId, WeaponFamily> = { guardian: "club", berserker: "sword", elemental: "wand", curse: "wand", classic: "rod", naturalist: "rod", assassin: "dagger", hunter: "bow" };

/** What a quest hands to this character: its items, and gear cut for the class. */
export function rewardItems(player: PlayerState, quest: QuestDef): Record<string, number> {
  const gifts = (quest.reward.gear ?? []).map((kind) => (kind === "weapon" ? WAYFARER_ARMS[ARM_OF[player.branch]][0] : WAYFARER[makesOf(player)[0]][kind]));
  return { ...quest.reward.items, ...Object.fromEntries(gifts.map((id) => [id, 1])) };
}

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
  /** Something that has to be done in the world itself (`progress.secrets`). */
  secret?: string;
  /** Doing this counts as having brought everything. */
  or?: string;
  /** Where to go, for the goal card. */
  hint: Text;
  offer: Text;
  waiting: Text;
  thanks: Text;
  /** `gear` gives the piece of the Wayfarer set that suits the class of whoever did the work. */
  reward: { gold: number; xp: number; items?: Record<string, number>; gear?: GiftKind[]; materials?: Partial<Record<MaterialId, number>>; /** A spell nobody sells. */ art?: string };
}

export const STORY_TITLE: Text = { pt: "Ato I: O Nome Riscado", en: "Act I: The Struck Name" };
export const GATE_QUEST = "gate_key";
export const STUDY_KILLS = 5;

export const QUESTS: QuestDef[] = [
  {
    id: "smoke", chapter: 1, giver: "maren", level: 1,
    title: { pt: "Fumaça no Leste", en: "Smoke in the East" },
    items: { torn_note: 3 },
    hint: { pt: "Goblins, na Floresta dos Lobos, ao sul", en: "Goblins, in the Wolf Forest, to the south" },
    offer: {
      pt: "Ontem o vigia esqueceu o nome da filha por uma tarde inteira. É assim que o Silêncio começa. E ele nunca vem sozinho: há fumaça no leste, e os goblins da floresta têm moedas novas. Alguém paga para vigiarem a vila. Traga três bilhetes que eles carregam.",
      en: "Yesterday the watchman forgot his daughter's name for a whole afternoon. That is how the Hush begins. And it never comes alone: there is smoke in the east, and the forest goblins have new coins. Somebody pays them to watch the village. Bring me three of the notes they carry.",
    },
    waiting: { pt: "Os goblins ficam na floresta, descendo a estrada. Junte os bilhetes; um só não conta a história toda.", en: "The goblins are in the forest, down the road. Gather the notes; one alone does not tell the whole story." },
    thanks: {
      pt: "\"Vigiem a vila até o chifre tocar.\" É letra de orc. Eles se juntam numa fortaleza no fim da Estrada da Guerra. Se querem um chifre, querem chamar alguma coisa. Precisamos entrar lá antes.",
      en: "\"Watch the village until the horn sounds.\" That is an orc's hand. They are gathering in a fortress at the end of the War Road. If they want a horn, they want to call something. We have to get in first.",
    },
    reward: { gold: 60, xp: 40, items: { health_potion: 2 } },
  },
  {
    id: "smith", chapter: 2, giver: "maren", receiver: "borin", level: 5, after: "smoke",
    title: { pt: "O Ferreiro da Mina", en: "The Smith in the Mine" },
    items: { stolen_gear: 3 },
    hint: { pt: "Soldados Anões na Mina, a leste. Entregue a Borin", en: "Dwarf Soldiers in the Mine, to the east. Deliver to Borin" },
    offer: {
      pt: "O portão da fortaleza foi feito por um anão: Borin. Ele se escondeu no norte da Mina Abandonada quando os próprios soldados o roubaram. Recupere três engrenagens e leve direto a ele. Quem devolve o que é dos outros ganha o direito de fazer perguntas.",
      en: "The gate of the fortress was made by a dwarf: Borin. He hid in the north of the Abandoned Mine when his own soldiers robbed him. Recover three of his gears and take them straight to him. Whoever gives back what is not theirs earns the right to ask questions.",
    },
    waiting: { pt: "Minhas engrenagens! Os soldados da mina venderam metade, mas ainda andam com algumas. Volte com três.", en: "My gears! The soldiers in the mine sold half, but they still carry some. Come back with three." },
    thanks: {
      pt: "Então a velha Maren ainda manda gente no meu esconderijo. Meu avô já dizia isso dela. Sim, eu fiz o portão, e me arrependo todo dia. Ele só abre com uma chave de duas metades. A minha está aqui. A outra eu confiei aos mortos.",
      en: "So old Maren still sends people to my hideout. My grandfather used to say the same of her. Yes, I made that gate, and I regret it every day. It only opens with a key in two halves. Mine is here. The other I trusted to the dead.",
    },
    reward: { gold: 140, xp: 100, materials: { ore: 6 } },
  },
  {
    id: "dead", chapter: 3, giver: "borin", receiver: "sela", level: 9, after: "smith",
    title: { pt: "Os Mortos Não Dormem", en: "The Dead Do Not Sleep" },
    items: { old_bone: 4, black_seal: 1 },
    hint: { pt: "Esqueletos e o Necromante, na Cripta. Entregue a Irmã Sela, no Pântano", en: "Skeletons and the Necromancer, in the Crypt. Deliver to Sister Sela, in the Swamp" },
    offer: {
      pt: "Escondi a outra metade na cripta do Rei Aldemar, ao sul da Estrada da Guerra. Agora um necromante acordou a guarda inteira e faz a mesma pergunta a cada um, a noite toda. Traga quatro ossos da guarda e o selo negro que ele usa. Leve à Irmã Sela, no pântano. Ela sabe devolver o sono a eles.",
      en: "I hid the other half in King Aldemar's crypt, south of the War Road. Now a necromancer has woken the whole guard and asks each of them the same question, all night long. Bring four bones of the guard and the black seal he wears. Take them to Sister Sela, in the swamp. She knows how to give them back their sleep.",
    },
    waiting: { pt: "Ouço os mortos daqui. Preciso de quatro ossos da guarda e do selo negro do necromante. Leve luz: a cripta é escura.", en: "I can hear the dead from here. I need four bones of the guard and the necromancer's black seal. Take a light: the crypt is dark." },
    thanks: {
      pt: "Durmam, guardas de Aldemar. Sabe o que ele perguntava? \"Como se chamava o irmão do seu rei?\" E nenhum soube responder. Um rei com um irmão, e ninguém lembra. Aqui, presa ao osso, estava a metade da chave.",
      en: "Sleep, guards of Aldemar. Do you know what he was asking? \"What was your king's brother called?\" And none of them could answer. A king with a brother, and nobody remembers. Here, tied to the bone, was the other half of the key.",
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
      pt: "Pronto. Feia, pesada e minha melhor obra. A runa diz \"casa\", se quer saber. Estranho escrever isso numa arma. O portão no fim da Estrada da Guerra vai abrir para você, e só para você.",
      en: "Done. Ugly, heavy and my finest work. The rune says \"home\", if you want to know. An odd thing to write on a weapon. The gate at the end of the War Road will open for you, and only for you.",
    },
    reward: { gold: 240, xp: 180, materials: { tusk: 6 } },
  },
  {
    id: "horn", chapter: 5, giver: "borin", receiver: "maren", level: 11, after: GATE_QUEST,
    title: { pt: "Fortaleza Orc", en: "Orc Fortress" },
    items: { war_plan: 3, war_horn: 1 },
    hint: { pt: "Planos e o Senhor da Guerra, na Fortaleza Orc. Volte a Maren", en: "Plans and the Warlord, in the Orc Fortress. Return to Maren" },
    offer: {
      pt: "Lá dentro você vai achar planos espalhados pelas tendas: pegue três. Depois, o Senhor da Guerra, na sala do trono. Ele não larga o chifre nem para dormir. Leve tudo a Maren.",
      en: "Inside you will find plans lying around the tents: take three. Then the Warlord, in the throne room. He does not let go of the horn even to sleep. Take everything to Maren.",
    },
    waiting: { pt: "Ainda ouço os tambores. Três planos e o chifre: é isso que acaba com o cerco.", en: "I can still hear the drums. Three plans and the horn: that is what ends the siege." },
    thanks: {
      pt: "O Vale deve a vida a você. Mas olhe o chifre: isto não é osso de boi. É de dragão. E ele já foi tocado uma vez, há muito tempo. Eu lembro... lembro de ter lido.",
      en: "The Vale owes you its life. But look at the horn: this is not the bone of an ox. It is a dragon's. And it was blown once, long ago. I remember... I remember reading about it.",
    },
    reward: { gold: 900, xp: 500, items: { warlord_ring: 1 } },
  },
  {
    id: "ember", chapter: 6, giver: "maren", level: 13, after: "horn",
    title: { pt: "A Última Brasa", en: "The Last Ember" },
    items: { dragon_heart: 1 },
    hint: { pt: "O Dragão, no covil ao norte da Fortaleza", en: "The Dragon, in the lair north of the Fortress" },
    offer: {
      pt: "O chifre acordou o dono. A montanha ao norte da fortaleza está quente outra vez. Aquele dragão carregou alguém nas costas um dia, e o Silêncio nasceu na mesma noite. Vá quando estiver pronto, com gelo se puder, e traga o coração dele.",
      en: "The horn woke its owner. The mountain north of the fortress is warm again. That dragon once carried somebody on its back, and the Hush was born that same night. Go when you are ready, with ice if you can, and bring me its heart.",
    },
    waiting: { pt: "A montanha ainda solta fumaça. O dragão resiste ao fogo, mas odeia gelo.", en: "The mountain still smokes. The dragon shrugs off fire, but hates ice." },
    thanks: {
      pt: "Ainda está quente. E bate num ritmo de quem espera alguém. Vou guardá-lo sob a fonte. Agora ouça: o que você procura não está no Vale. Há um porto a sudoeste daqui, e uma cidade no deserto onde ainda guardam livros velhos.",
      en: "It is still warm. And it beats like something waiting for somebody. I will keep it under the fountain. Now listen: what you are looking for is not in the Vale. There is a pier south-west of here, and a city in the desert where they still keep old books.",
    },
    reward: { gold: 2000, xp: 900, items: { strong_health_potion: 5, strong_mana_potion: 5 } },
  },
  {
    id: "torn_page", chapter: 7, giver: "maren", receiver: "omar", level: 13, after: "ember",
    title: { pt: "A Página Arrancada", en: "The Torn Page" },
    items: { list_scrap: 3 },
    hint: { pt: "Barco no Píer do Vale. Vizires Enfaixados, na Ilha de Miragem. Entregue a Omar, em Miragem", en: "Boat at the Vale Pier. Bandaged Viziers, on the Isle of Mirage. Deliver to Omar, in Mirage" },
    offer: {
      pt: "Omar, o bibliotecário de Miragem, procura uma página há anos. Os vizires do deserto rasgaram-na em pedaços e usam como atadura. Junte três pedaços e entregue a ele. Se alguém souber de onde vem o Silêncio, está escrito ali. E... conte a mim primeiro o que estiver escrito. Está bem?",
      en: "Omar, the librarian of Mirage, has been after a page for years. The viziers of the desert tore it up and wear it as bandages. Gather three scraps and take them to him. If anyone knows where the Hush comes from, it is written there. And... tell me first what it says. Will you?",
    },
    waiting: { pt: "Três pedaços. Os vizires andam pelo deserto e dentro da pirâmide.", en: "Three scraps. The viziers walk the desert and the inside of the pyramid." },
    thanks: {
      pt: "É ela. Uma lista de reis, com um buraco no fim. Um rei inteiro riscado do mundo! E quatro que se recusaram a esquecer: um deles se fechou na pirâmide com um pedaço do nome. Procure lajes riscadas, uma em cada ilha.",
      en: "This is it. A list of kings, with a hole at the end. A whole king struck from the world! And four who refused to forget: one of them shut himself in the pyramid with a piece of the name. Look for scratched slabs, one on each isle.",
    },
    reward: { gold: 1100, xp: 700, items: { strong_health_potion: 3, strong_mana_potion: 3 } },
  },
  {
    id: "bull_oath", chapter: 8, giver: "omar", level: 14, after: "torn_page",
    title: { pt: "O Juramento do Touro", en: "The Bull's Oath" },
    items: { bull_oath: 1 },
    hint: { pt: "O Rei Touro, no fundo da Pirâmide do Touro. Leia as estantes de Miragem antes", en: "The Bull King, at the bottom of the Bull Pyramid. Read the shelves of Mirage first" },
    offer: {
      pt: "O guarda da pirâmide jurou ao rei que não deixaria ninguém passar sem ler. Por isso as alavancas. A resposta está nas estantes atrás de mim, e falta óleo numa delas: Zara tem. Traga o juramento dele. Quero saber a quem um touro jura.",
      en: "The guard of the pyramid swore to the king that he would let nobody through who had not read. Hence the levers. The answer is on the shelves behind me, and one of the levers wants oil: Zara has some. Bring me his oath. I want to know to whom a bull swears.",
    },
    waiting: { pt: "Sol, rio, touro, lua. A ordem está no livro, não na força.", en: "Sun, river, bull, moon. The order is in the book, not in the strength." },
    thanks: {
      pt: "\"Guardo isto até que alguém pergunte por ela.\" Por ela? O juramento não fala do rei. Fala de uma menina. Não há menina nenhuma nos livros... O templo que engoliu o sol talvez saiba. Procure Olavo, em Porto Cinza.",
      en: "\"I keep this until somebody asks after her.\" Her? The oath does not speak of the king. It speaks of a girl. There is no girl in any of the books... The temple that swallowed the sun may know. Look for Olavo, in Greyport.",
    },
    reward: { gold: 1500, xp: 900, items: { great_health_potion: 2, great_mana_potion: 2 } },
  },
  {
    id: "swallowed_sun", chapter: 9, giver: "omar", receiver: "olavo", level: 19, after: "bull_oath",
    title: { pt: "Quem Engoliu o Sol", en: "Who Swallowed the Sun" },
    items: { swallowed_sun: 1 },
    hint: { pt: "Barco até a Ilha do Eclipse. O Senhor do Eclipse, no templo. Entregue a Olavo, em Porto Cinza", en: "Boat to the Isle of the Eclipse. The Lord of the Eclipse, in the temple. Deliver to Olavo, in Greyport" },
    offer: {
      pt: "Havia um padre na corte, Vésper. Quando o rei sumiu, ele fechou o templo e o sol foi junto. Se ele viu o que aconteceu naquela noite, vai estar no que ele engoliu. É longe e é frio. Vá forte.",
      en: "There was a priest at court, Vesper. When the king vanished he shut the temple, and the sun went with it. If he saw what happened that night, it will be in what he swallowed. It is far and it is cold. Go strong.",
    },
    waiting: { pt: "Eu servi naquele templo. Não olhe para o poço no meio. Traga o que ele engoliu.", en: "I served in that temple. Do not look into the pit in the middle. Bring back what he swallowed." },
    thanks: {
      pt: "Quente... tinha esquecido como era. Olhe dentro: um pai com uma menina no colo e uma mulher com uma pena na mão. A mulher está chorando. Eu conheço esse rosto, mas não de onde. Fale com Íris, no Último Porto.",
      en: "Warm... I had forgotten what that was like. Look inside: a father with a girl in his arms, and a woman with a quill in her hand. The woman is crying. I know that face, but not from where. Speak to Iris, at Last Port.",
    },
    reward: { gold: 3200, xp: 1800, items: { great_health_potion: 4, great_mana_potion: 4 } },
  },
  {
    id: "ship_log", chapter: 10, giver: "olavo", receiver: "iris", level: 21, after: "swallowed_sun",
    title: { pt: "O Diário de Bordo", en: "The Ship's Log" },
    items: { log_leaf: 3 },
    hint: { pt: "Barco até a Ilha Partida. Serpentes da Maré, no Recife Seco. Entregue a Íris, no Último Porto", en: "Boat to the Broken Isle. Tide Serpents, on the Dry Reef. Deliver to Iris, at Last Port" },
    offer: {
      pt: "O último navio do palácio encalhou no Recife quando o mar foi embora. As serpentes da maré fizeram ninho com o diário de bordo. Três folhas bastam. Íris nasceu lá e lê aquela letra.",
      en: "The last ship from the palace ran aground on the Reef when the sea left. The tide serpents lined their nest with the ship's log. Three leaves will do. Iris was born there and reads that hand.",
    },
    waiting: { pt: "Três folhas. Se o papel estiver molhado, é ele: é a única coisa molhada no recife.", en: "Three leaves. If the paper is wet, that is it: it is the only wet thing on the reef." },
    thanks: {
      pt: "\"Embarcou a escrivã, sozinha, com as mãos sujas de tinta. Pediu para ir ao Vale. Perguntei o nome dela, e ela pensou muito.\" Uma escrivã. No Vale. Você conhece alguma velha no Vale?",
      en: "\"The scribe came aboard, alone, with ink on her hands. She asked to be taken to the Vale. I asked her name, and she had to think for a long time.\" A scribe. In the Vale. Do you know any old woman in the Vale?",
    },
    reward: { gold: 4600, xp: 2600, items: { great_health_potion: 5, great_mana_potion: 5 } },
  },
  {
    id: "nameless", chapter: 11, giver: "maren", level: 29, after: "ship_log", or: "name:spoken",
    title: { pt: "O Nome Riscado", en: "The Struck Name" },
    items: { struck_name: 1 },
    hint: { pt: "O Rei Sem Nome, na Cidadela Partida, além do Jardim de Vidro", en: "The Nameless King, in the Broken Citadel, past the Glass Garden" },
    offer: {
      pt: "Íris fala demais. Sim, eu estive lá. Aquele rei é a ferida por onde o Silêncio entra. Acabe com ele e isso termina: para o Vale, para mim. Traga o último nome riscado e não converse com ele. Prometa que não vai conversar com ele.",
      en: "Iris talks too much. Yes, I was there. That king is the wound the Hush comes in through. End him and this is over: for the Vale, for me. Bring me the last struck name, and do not talk to him. Promise me you will not talk to him.",
    },
    waiting: { pt: "Ele desfaz escudos com uma palavra e fica mais forte a cada turno. Não dê tempo a ele. E não escute.", en: "He undoes shields with a word and grows stronger every turn. Give him no time. And do not listen." },
    thanks: {
      pt: "Acabou, então. Acabou... Por que o sino continua mudo? Por que eu ainda estou aqui? Vá descansar. Se aquele morto da cripta mandar chamar você, não vá.",
      en: "It is over, then. Over... Why is the bell still silent? Why am I still here? Go and rest. If that dead man in the crypt sends for you, do not go.",
    },
    reward: { gold: 9000, xp: 6000, items: { nameless_seal: 1 } },
  },
  {
    id: "truth", chapter: 12, giver: "aldemar", receiver: "maren", level: 29, after: "nameless", secret: "name:spoken",
    title: { pt: "Dizer em Voz Alta", en: "Said Aloud" },
    items: {},
    hint: { pt: "Leia as quatro lajes riscadas, uma em cada ilha. Enfraqueça o Rei na Cidadela Partida e diga o nome dele em voz alta", en: "Read the four scratched slabs, one on each isle. Weaken the King in the Broken Citadel and say his name aloud" },
    offer: {
      pt: "Mataram meu irmão outra vez, ouvi dizer. Vai voltar: a Morte não acha quem não tem nome. Eu assinei a ordem. A escrivã jurou que era vontade dele, e eu era covarde demais para perguntar. Há quatro lajes, uma em cada ilha, cada uma com um pedaço. Quando ele estiver cansado de lutar, chame-o. Em voz alta. Pelo nome.",
      en: "They have killed my brother again, I hear. He will be back: Death cannot find someone with no name. I signed the order. The scribe swore it was his wish, and I was too much of a coward to ask. There are four slabs, one on each isle, each with a piece. When he is tired of fighting, call him. Aloud. By his name.",
    },
    waiting: { pt: "Quatro pedaços, nesta ordem: o meu, o do touro, o do templo e o do sino. Ele só escuta quando já está bem ferido.", en: "Four pieces, in this order: mine, the bull's, the temple's and the bell's. He only listens once he is badly hurt." },
    thanks: {
      pt: "Você falou com ele. Eu vejo pelo jeito que me olha. Sente. Desta vez sou eu que vou contar.",
      en: "You talked to him. I can tell from the way you look at me. Sit. This time I will do the telling.",
    },
    reward: { gold: 12000, xp: 8000, items: { turned_ring: 1 } },
  },

  {
    id: "barn", giver: "rurik", level: 1,
    title: { pt: "Ratos no Celeiro", en: "Rats in the Barn" },
    items: { rat_tail: 4 },
    hint: { pt: "Ratos, nos Campos Verdes", en: "Rats, in the Green Meadows" },
    offer: { pt: "Primeira vez fora do muro? Comece pelos ratos dos trigais, a leste: comem mais trigo do que a vila inteira. Quatro rabos e eu pago, sem perguntas.", en: "First time outside the wall? Start with the rats in the wheat fields, to the east: they eat more wheat than the whole village. Four tails and I pay, no questions asked." },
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
  {
    id: "thistles", giver: "rurik", level: 2, after: "barn",
    title: { pt: "Risadas na Mata", en: "Laughter in the Woods" },
    items: { thistle_cap: 3 },
    hint: { pt: "Diabretes do Cardo, na Floresta dos Lobos", en: "Thistle Imps, in the Wolf Forest" },
    offer: { pt: "Alguém ri na mata toda vez que um vigia tropeça. São os diabretes do cardo. Traga três gorros deles e eu paro de ouvir piada na guarita.", en: "Somebody laughs in the woods every time a watchman trips. It is the thistle imps. Bring me three of their caps and the jokes in the guardhouse will stop." },
    waiting: { pt: "Três gorros. Eles correm quando apanham: não deixe.", en: "Three caps. They run when beaten: do not let them." },
    thanks: { pt: "Agora quem ri sou eu. Estas botas eram do meu tempo de andarilho. Andam sozinhas, quase.", en: "Now I am the one laughing. These boots are from my wandering days. They nearly walk by themselves." },
    reward: { gold: 50, xp: 45, gear: ["boots"] },
  },
  {
    id: "pincers", giver: "tilda", level: 3, after: "pie",
    title: { pt: "Caldo de Fosso", en: "Ditch Broth" },
    items: { crab_pincer: 4 },
    hint: { pt: "Caranguejos do Fosso, no Pântano", en: "Ditch Crabs, in the Swamp" },
    offer: { pt: "O caldo da casa leva pinça de caranguejo, e o último cozinheiro que foi buscar voltou sem o chapéu. Quatro pinças, e pode ficar com um chapéu melhor que o dele.", en: "The broth of the house takes crab pincers, and the last cook who went for them came back without his hat. Four pincers, and you may have a better hat than his." },
    waiting: { pt: "Quatro pinças. Andam de lado, mas chegam na frente.", en: "Four pincers. They walk sideways, but they get there first." },
    thanks: { pt: "Isso é que é caldo! Tome: protege a cabeça e não cai na panela.", en: "Now that is a broth! Here: it guards your head and does not fall in the pot." },
    reward: { gold: 80, xp: 75, gear: ["helmet"] },
  },
  {
    id: "burrows", giver: "borin", level: 5, after: "tools",
    title: { pt: "Túneis que Eu Não Cavei", en: "Tunnels I Did Not Dig" },
    items: { mole_claw: 3 },
    hint: { pt: "Toupeiras de Cascalho, na Mina Abandonada", en: "Gravel Moles, in the Abandoned Mine" },
    offer: { pt: "Tem túnel novo na minha mina, e nenhum anão cava torto assim. São toupeiras de cascalho. Três garras, antes que o teto desça.", en: "There are new tunnels in my mine, and no dwarf digs that crooked. It is the gravel moles. Three claws, before the roof comes down." },
    waiting: { pt: "Três garras. Se o chão tremer, pule.", en: "Three claws. If the ground shakes, jump." },
    thanks: { pt: "Boas garras. Dão ótimos formões. Leve estas calças: joelho protegido é joelho velho.", en: "Good claws. They make fine chisels. Take these leggings: a guarded knee gets to be an old knee." },
    reward: { gold: 130, xp: 120, gear: ["legs"] },
  },
  {
    id: "candles", giver: "sela", level: 5, after: "antidote",
    title: { pt: "Luzes que Cansam", en: "Lights That Tire" },
    items: { cold_wick: 3 },
    hint: { pt: "Velas do Brejo, no Pântano", en: "Bog Candles, in the Swamp" },
    offer: { pt: "Os viajantes seguem uma luz no brejo e chegam aqui sem forças nem para falar. Apague três velas do brejo e me traga os pavios. Depois eu acendo uma que presta.", en: "Travellers follow a light in the bog and arrive here too weak to speak. Put out three bog candles and bring me their wicks. Then I will light one worth following." },
    waiting: { pt: "Três pavios. Não olhe muito tempo para a chama.", en: "Three wicks. Do not look at the flame too long." },
    thanks: { pt: "Frios como eu pensava. Um peregrino deixou esta arma comigo e não voltou. Ela merece andar.", en: "Cold, as I thought. A pilgrim left this weapon with me and never returned. It deserves to travel." },
    reward: { gold: 130, xp: 130, gear: ["weapon"] },
  },
  {
    id: "rust", giver: "borin", level: 7, after: "burrows",
    title: { pt: "Quem Come o Ferro", en: "Who Eats the Iron" },
    items: { rust_dust: 4 },
    hint: { pt: "Mariposas da Ferrugem, na Mina Abandonada", en: "Rust Moths, in the Abandoned Mine" },
    offer: { pt: "Minhas melhores peças viram pó durante a noite. São as mariposas. Quero quatro punhados desse pó, para descobrir o que elas não comem.", en: "My best pieces turn to dust overnight. It is the moths. I want four handfuls of that dust, to find out what they will not eat." },
    waiting: { pt: "Quatro punhados. Guarde o escudo para o fim: elas adoram um escudo erguido.", en: "Four handfuls. Save your shield for last: they love a raised one." },
    thanks: { pt: "Descobri: elas não comem trabalho bem-feito. Fiz esta para o seu tamanho.", en: "I found out: they do not eat good work. I made this one in your size." },
    reward: { gold: 200, xp: 190, gear: ["armor"] },
  },
  {
    id: "choir", giver: "aldemar", level: 11, after: "crown",
    title: { pt: "Silêncio no Coro", en: "Silence in the Choir" },
    items: { broken_note: 3 },
    hint: { pt: "Coros de Dentes, na Cripta Esquecida", en: "Choirs of Teeth, in the Forgotten Crypt" },
    offer: { pt: "Mandei cantar no meu enterro. Duzentos anos depois, ainda cantam, e desafinaram faz cento e noventa. Quebre três notas desse coro.", en: "I ordered singing at my burial. Two hundred years later they still sing, and they have been out of tune for a hundred and ninety. Break three notes of that choir." },
    waiting: { pt: "Três notas. Eles roubam a voz: tenha um golpe que não dependa dela.", en: "Three notes. They steal voices: have a blow that does not need one." },
    thanks: { pt: "Ouve? Nada. Que beleza. Esta lamparina ficava ao lado do trono. A morte pesa menos perto dela.", en: "Do you hear it? Nothing. How lovely. This lamp stood beside the throne. Death weighs less near it." },
    reward: { gold: 520, xp: 360, items: { lamp_amulet: 1 } },
  },
  {
    id: "dry_sea", giver: "salim", level: 19, after: "maze",
    title: { pt: "O Mar que Foi Embora", en: "The Sea That Left" },
    items: { living_coral: 3, bell_clapper: 1 },
    hint: { pt: "Cavaleiros de Coral e o Sino Afogado, no Recife Seco, na Ilha Partida", en: "Coral Knights and the Drowned Bell, in the Dry Reef, on the Broken Isle" },
    offer: { pt: "Amigo! Meu avô vendia barcos na Ilha Partida. Hoje lá só tem areia, e um sino que toca sozinho. Três corais vivos e o badalo desse sino: quero saber para onde foi o mar.", en: "Friend! My grandfather sold boats on the Broken Isle. Today there is only sand there, and a bell that rings by itself. Three living corals and that bell's clapper: I want to know where the sea went." },
    waiting: { pt: "Três corais e o badalo. Se ouvir ondas, não acredite.", en: "Three corals and the clapper. If you hear waves, do not believe them." },
    thanks: { pt: "Encoste no ouvido. Ouviu? O mar não foi embora: está escondido. Fique com a concha, ela gosta de você.", en: "Hold it to your ear. Hear that? The sea did not leave: it is hiding. Keep the shell, it likes you." },
    reward: { gold: 1800, xp: 1500, items: { tide_amulet: 1 } },
  },
  {
    id: "glass_notes", giver: "ines", level: 24, after: "field_notes",
    title: { pt: "Botânica Impossível", en: "Impossible Botany" },
    items: { glass_tine: 2, stopped_sand: 2 },
    hint: { pt: "Cervos de Vidro e Ampulhetas, no Jardim de Vidro", en: "Glass Stags and Hourglasses, in the Glass Garden" },
    offer: { pt: "Dizem que além do recife há um jardim onde nada cresce e nada morre. Isso não cabe no meu livro! Duas pontas de galhada e dois punhados de areia parada, por favor.", en: "They say that past the reef there is a garden where nothing grows and nothing dies. That does not fit in my book! Two antler tines and two handfuls of stopped sand, please." },
    waiting: { pt: "Duas pontas, dois punhados. E tome nota de tudo!", en: "Two tines, two handfuls. And take notes of everything!" },
    thanks: { pt: "A areia não cai! Vou precisar de um segundo volume. Estes frascos são os mais fortes que já destilei.", en: "The sand does not fall! I will need a second volume. These bottles are the strongest I ever distilled." },
    reward: { gold: 2600, xp: 2400, items: { great_health_potion: 5, great_mana_potion: 5 } },
  },
  {
    id: "lamp_oil", giver: "zara", level: 9,
    title: { pt: "Óleo de Lanterna", en: "Lamp Oil" },
    items: { scarab_wax: 3 },
    hint: { pt: "Escaravelhos de Bronze, no deserto e na Pirâmide do Touro", en: "Bronze Scarabs, in the desert and the Bull Pyramid" },
    offer: { pt: "Está vendo como a cidade brilha? Sou eu. O óleo que não falha leva cera de escaravelho de bronze. Traga três e encho um frasco para você também. Solta até ferrugem velha.", en: "See how the city shines? That is me. The oil that never fails takes wax from bronze scarabs. Bring me three and I will fill a flask for you too. It loosens even old rust." },
    waiting: { pt: "Três ceras. Bata neles com terra ou gelo: ferro só escorrega.", en: "Three lumps of wax. Hit them with earth or ice: iron just slides off." },
    thanks: { pt: "Perfeito. Este frasco é seu: qualquer coisa emperrada vai ceder.", en: "Perfect. This flask is yours: anything stuck will give way." },
    reward: { gold: 220, xp: 320, items: { strong_health_potion: 2 } },
  },
  {
    id: "quiet_road", giver: "nadir", level: 10,
    title: { pt: "Estrada sem Sustos", en: "A Road without Scares" },
    items: { harpy_plume: 3 },
    hint: { pt: "Harpias das Dunas, no deserto em volta de Miragem", en: "Dune Harpies, in the desert around Mirage" },
    offer: { pt: "As harpias aprenderam a cortar as cordas dos meus camelos. Traga três plumas para eu pendurar na frente: elas não chegam perto do cheiro das irmãs.", en: "The harpies have learned to cut the ropes of my camels. Bring me three plumes to hang at the front: they stay away from the smell of their sisters." },
    waiting: { pt: "Três plumas. Elas atiram de longe, então chegue rápido.", en: "Three plumes. They shoot from afar, so close in quickly." },
    thanks: { pt: "Agora sim. Se cansar de areia, meu barco sabe o caminho.", en: "That is better. If you get tired of sand, my boat knows the way." },
    reward: { gold: 260, xp: 360, items: { strong_mana_potion: 2 } },
  },
  // Three spells that gold does not buy.
  {
    id: "last_egg", giver: "greta", level: 14,
    title: { pt: "O Último Ovo", en: "The Last Egg" },
    items: { hound_ember: 6, dragon_breath: 1 },
    hint: { pt: "Cães de Cinza, nas Terras de Cinza, e o Dragão, no Covil", en: "Ash Hounds, in the Ashlands, and the Dragon, in the Lair" },
    offer: { pt: "Isto aqui não é pedra: é um ovo. Está frio faz trinta anos, e eu não tenho coragem de jogar fora. Se ele ainda ouvir, só vai ouvir fogo de verdade. Seis brasas de cão de cinza para o ninho, e um sopro de dragão para acordar. O sopro só se tira do dragão. Vá pronto.", en: "This is no stone: it is an egg. It has been cold for thirty years, and I have not the heart to throw it away. If it still listens, it only listens to true fire. Six embers of ash hounds for the nest, and one breath of a dragon to wake it. The breath only comes out of the dragon. Go prepared." },
    waiting: { pt: "Seis brasas e um sopro. Contra o dragão, gelo na arma e sangue frio: ande, não fique na frente dele.", en: "Six embers and one breath. Against the dragon, ice on the weapon and a cool head: move, do not stand before it." },
    thanks: { pt: "Rachou! Olhe para ele... já escolheu você. Quando estiver sem saída, chame pelo nome: Draco.", en: "It cracked! Look at it... it has already chosen you. When there is no way out, call it by its name: Draco." },
    reward: { gold: 1500, xp: 1200, art: "legend_draco" },
  },
  {
    id: "leviathan", giver: "brisa", level: 20,
    title: { pt: "A Mesa Posta", en: "The Laid Table" },
    items: { leviathan_scale: 5, drowned_song: 2 },
    hint: { pt: "Serpentes da Maré e Sinos Afogados, no Recife Seco, na Ilha Partida", en: "Tide Serpents and Drowned Bells, in the Dry Reef, on the Broken Isle" },
    offer: { pt: "O barco com a mesa posta era do meu pai. O que o levou não foi tempestade: foi o Leviatã. Dizem que ele atende a quem canta a canção dos afogados vestindo as escamas dos filhos dele. Cinco escamas, duas canções. Eu não quero vingança. Quero que ele me deva um favor.", en: "The boat with the laid table was my father's. What took him was no storm: it was the Leviathan. They say it answers whoever sings the song of the drowned wearing the scales of its children. Five scales, two songs. I do not want revenge. I want it to owe me a favour." },
    waiting: { pt: "Cinco escamas e duas canções. Os sinos roubam a voz: bata antes de falar.", en: "Five scales and two songs. The bells steal voices: strike before you speak." },
    thanks: { pt: "Ele veio. Olhou para mim, e abaixou a cabeça. Agora o favor é seu, você pagou por ele: chame Leviatã, e o mar passa.", en: "It came. It looked at me, and lowered its head. The favour is yours now, you paid for it: call Leviathan, and the sea will pass." },
    reward: { gold: 4000, xp: 3000, art: "legend_leviathan" },
  },
  {
    id: "stopped_hour", giver: "elias", level: 25,
    title: { pt: "A Hora Parada", en: "The Stopped Hour" },
    items: { still_second: 4, other_face: 4 },
    hint: { pt: "Ampulhetas Vivas e Gêmeos do Espelho, no Jardim de Vidro", en: "Living Hourglasses and Mirror Twins, in the Glass Garden" },
    offer: { pt: "Vendo magias caras, e mesmo assim guardo uma que não vendo. Ela para o tempo. Eu a usei uma vez e envelheci nove anos, porque não tinha onde guardar os segundos. Traga quatro segundos parados, e quatro faces de espelho para eles não saberem de quem são. Aí ela é sua, sem o preço que eu paguei.", en: "I sell dear spells, and still I keep one that I do not sell. It stops time. I used it once and grew nine years older, for I had nowhere to keep the seconds. Bring me four still seconds, and four faces from a mirror so that they do not know whose they are. Then it is yours, without the price I paid." },
    waiting: { pt: "Quatro segundos, quatro faces. No Jardim, não confie em nada que se mexa igual a você.", en: "Four seconds, four faces. In the Garden, trust nothing that moves just like you." },
    thanks: { pt: "Pronto. Diga Eternidade, e o mundo espera. Só não demore: ele se lembra de quem o fez esperar.", en: "There. Say Eternity, and the world waits. But do not linger: it remembers who made it wait." },
    reward: { gold: 9000, xp: 6000, art: "legend_eternity" },
  },
];

type ShopId = "duarte" | "livia" | "caio" | "dalva" | "tomas" | "greta" | "joana" | "elias" | "otto" | "aurora";
/** What people say when they have no work to offer. */
const SMALL_TALK: Record<NpcId, Text> = {
  maren: { pt: "Descanse na fonte antes de sair. O Vale precisa de você inteiro.", en: "Rest at the fountain before you leave. The Vale needs you whole." },
  tilda: { pt: "Quem luta de barriga vazia perde em dobro.", en: "Whoever fights on an empty stomach loses twice." },
  ines: { pt: "Cada criatura tem um elemento que a machuca mais. Está tudo no Bestiário.", en: "Every creature has an element that hurts it more. It is all in the Bestiary." },
  rurik: { pt: "Sul, floresta. Leste, mina. Norte, orcs. Se ficar em dúvida, corra.", en: "South, forest. East, mine. North, orcs. If in doubt, run." },
  borin: { pt: "Bom aço não tem pressa.", en: "Good steel is never in a hurry." },
  sela: { pt: "O pântano só engole quem tem pressa.", en: "The swamp only swallows those in a hurry." },
  aldemar: { pt: "Reinei por quarenta anos. Morto, já faz duzentos. Este cargo é mais calmo.", en: "I reigned for forty years. I have been dead for two hundred. This post is quieter." },
  nadir: { pt: "Meu barco liga Miragem ao resto do que sobrou. Diga \"navegar\" e para onde.", en: "My boat joins Mirage to the rest of what is left. Say \"sail\" and where to." },
  brisa: { pt: "O mar aqui ainda é mar. Diga \"navegar para Miragem\", se tiver com que pagar. E se vir um barco com a mesa posta, me avise.", en: "The sea here is still a sea. Say \"sail to Mirage\", if you can pay. And if you see a boat with its table set, tell me." },
  olavo: { pt: "Leste é gelo, depois templo, depois fogo. Volte antes de esquecer por que veio.", en: "East is ice, then temple, then fire. Come back before you forget why you came." },
  iris: { pt: "Dezenove. Por quê? Quantos anos você tem?", en: "Nineteen. Why? How old are you?" },
  menina: { pt: "Você é novo aqui! Quem esqueceu você? Eu sei o nome de todo mundo desta vila. O meu? ... Eu sabia. Se você achar, me conta?", en: "You are new here! Who forgot you? I know the name of everybody in this village. Mine? ... I used to know. If you find it, will you tell me?" },
  zara: { pt: "Cem lanternas, uma escada e nenhum ajudante. Óleo nunca é demais.", en: "A hundred lamps, one ladder and no helper. One can never have too much oil." },
  omar: { pt: "Pirâmide ao norte, ruínas ao sul. As duas têm uma porta que não se arromba: leia as estantes atrás de mim e depois me conte.", en: "A pyramid to the north, ruins to the south. Both have a door nobody can force: read the shelves behind me, and then tell me about it." },
  salim: { pt: "Tapetes! Quase sem areia!", en: "Rugs! Almost free of sand!" },
  ...(Object.fromEntries(Object.entries(SHOPS).map(([id, shop]) => [id, shop.says])) as Record<ShopId, Text>),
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
    const done = (secret: string | undefined) => secret !== undefined && (player.progress.secrets ?? []).includes(secret);
    const complete = done(quest.or) || (Object.entries(quest.items).every(([id, qty]) => (questItems[id] ?? 0) >= qty) && studied(player) >= (quest.study ?? 0) && (!quest.secret || done(quest.secret)));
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
  if (quest.secret) {
    const read = nameRead(player);
    parts.push({ id: "letters", label: lang === "pt" ? "Lajes lidas" : "Slabs read", have: read.length, need: 4 });
    parts.push({ id: "said", label: lang === "pt" ? "Nome dito ao rei" : "Name said to the king", have: (player.progress.secrets ?? []).includes(quest.secret) ? 1 : 0, need: 1 });
  }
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
  if (tile === "stone_door") return stoneDoorOpen(player, x, y);
  return isWalkable(tile) || (tile === "gate" && hasGateKey(player));
}

export function blockedBy(player: PlayerState, x: number, y: number, lang: Lang): string | null {
  const crawl = crawlBarrier(player, x, y, lang);
  if (crawl) return crawl;
  if (TILE_GRID[y]?.[x] === "stone_door") return lang === "pt" ? "Uma porta de pedra sem fechadura. Alguma coisa neste andar deve abri-la." : "A stone door without a lock. Something on this floor must open it.";
  if (TILE_GRID[y]?.[x] === "gate") {
    return lang === "pt"
      ? "O portão da Fortaleza Orc está trancado. A chave faz parte da história: siga os capítulos no diário."
      : "The gate of the Orc Fortress is locked. The key is part of the story: follow the chapters in the journal.";
  }
  return null;
}

/** Bosses behind the gate or a dungeon key are no use as contracts for somebody who cannot get in. */
export const canMeet = (player: PlayerState, templateId: string): boolean => !["bell_ringer", "architect"].includes(templateId) && (templateId !== "bull_king" || isSolved(player, "pyramid")) && (!["orc_warlord", "dragon"].includes(templateId) || hasGateKey(player));

// ---------------------------------------------------------------- talking

export function npcNear(x: number, y: number): NpcDef | null {
  for (const [dx, dy] of [[0, -1], [1, 0], [-1, 0], [0, 1], [1, -1], [-1, -1], [1, 1], [-1, 1]]) {
    const npc = npcAt(x + dx, y + dy);
    if (npc) return npc;
  }
  return null;
}

/** Two people may answer to the same trade: whoever is close by goes first. */
export function findNpc(query: string, near: NpcDef | null = null): NpcDef | null {
  const said = normalizeText(query);
  return [...(near ? [near] : []), ...NPCS].find((npc) => npc.aliases.some((alias) => said.split(" ").includes(alias))) ?? null;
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
    if (status === "offer") return quest.giver === npcId ? [{ quest, status, text: quest.id === "smoke" ? `${ORIGINS[player.branch].maren[lang]} ${quest.offer[lang]}` : quest.offer[lang] }] : [];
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

/** Written for the old, shorter road: grows with the level the quest is for. */
export const questXp = (quest: QuestDef): number => Math.round((quest.reward.xp * xpPace(quest.level)) / 10) * 10;

export function rewardText(quest: QuestDef, lang: Lang, player: PlayerState): string {
  const pt = lang === "pt";
  const items = Object.entries(rewardItems(player, quest)).map(([id, qty]) => `${qty}x ${pt ? ITEMS[id].namePt : ITEMS[id].name}`);
  return [`${quest.reward.gold}g`, `${questXp(quest)} XP`, ...items, ...(quest.reward.art ? [`${pt ? "Magia" : "Spell"} ${ARTS[quest.reward.art].name}`] : [])].join(" · ");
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
  const handed = rewardItems(player, quest);
  for (const [id, qty] of Object.entries(handed)) {
    if (!canCarry(player, ITEMS[id], qty)) return { ok: false, player, message: overweightMessage(ITEMS[id], qty, player, lang) };
  }
  const questItems = { ...progress.questItems };
  for (const id of Object.keys(quest.items)) delete questItems[id];
  const materials = { ...progress.materials };
  for (const [id, qty] of Object.entries(quest.reward.materials ?? {})) materials[id as MaterialId] = (materials[id as MaterialId] ?? 0) + qty;
  let next: PlayerState = {
    ...player,
    inventory: Object.entries(handed).reduce((bag, [id, qty]) => addInventoryItem(bag, ITEMS[id], qty), player.inventory),
    progress: {
      ...progress,
      materials,
      questItems,
      gathered: progress.gathered.filter((spotId) => !Object.keys(quest.items).some((id) => spotId.startsWith(`${id}_`))),
      story: { ...progress.story, [quest.id]: "done" },
    },
  };
  if (quest.reward.art) next = withSpecial(next, quest.reward.art);
  next = addGoldValue(next, quest.reward.gold);
  const grown = gainXp(next, questXp(quest), lang);
  const done = pt ? `Missão concluída: ${quest.title.pt}! +${rewardText(quest, lang, player)}.` : `Quest complete: ${quest.title.en}! +${rewardText(quest, lang, player)}.`;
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
