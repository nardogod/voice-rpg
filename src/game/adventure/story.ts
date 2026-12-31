import { shieldTrail } from "../combat/shieldArm";
import { SURGES, SURGE_FORCE, SURGE_ITEMS, SURGE_QUESTS, SURGE_SECONDS, echoFor } from "../content/surges";
import { trainCalling } from "../player/calling";
import { pieceFor } from "../player/prizes";
import { REALMS, payAt } from "../content/realms";
import { potionFor } from "../content/realmGear";
import type { ElderId } from "../content/world";
import { lordById } from "../content/depths";
import type { WeaponFamily, BranchId } from "../types";
import { WAYFARER, WAYFARER_ARMS } from "../content/realmItems";
import { makesOf } from "../combat/weapons";
import { ORIGINS } from "../content/lore";
import { BEHIND, floorsWith } from "../content/tombs";
import { isSolved, leverClue, leversDown, nameRead, doorWords, stoneDoorOpen } from "./mysteries";
import { crawlBarrier, gateIsOpen } from "./crawl";
import { MAX_LEVEL, xpPace } from "../content/config";
import { addGoldValue } from "../player/coins";
import { canCarry, overweightMessage } from "../player/capacity";
import { ARTS } from "../battle/arts";
import { withSpecial } from "../battle/state";
import { FATES, type FateOption } from "../content/fates";
import { SHOPS } from "../content/shops";
import { GATHER_SPOTS, ITEMS, MONSTERS, NPCS, TILE_GRID, at, npcAt, type GatherSpot, type NpcDef, type NpcId } from "../content/data";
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
  /** Counted by victories in the great state of the calling. */
  echo?: boolean;
  /** Monsters that carry it, and the chance of each one doing so. */
  from?: { monsters: string[]; chance: number };
}

const look = (shape: ItemVisual["shape"], primary: string, secondary: string, accent: string): ItemVisual => ({ shape, palette: { primary, secondary, accent } });

const SHAPES: ItemVisual["shape"][] = ["gem", "scroll", "tusk", "eye", "potion", "seal"];
export const QUEST_ITEMS: Record<string, QuestItemDef> = {
  ...SURGE_ITEMS,
  // The rite of the second life: three offerings, and three times the word at the stone in Heron Lake.
  rite_wax: { name: "Wax of a Bog Candle", namePt: "Cera de Vela do Brejo", visual: look("potion", "#f0e6c0", "#8a7a4a", "#ffd45a"), from: { monsters: ["bog_candle"], chance: 0.8 } },
  rite_light: { name: "Spark of a Living Lantern", namePt: "Centelha de Lanterna Viva", visual: look("gem", "#ffd45a", "#8a5a1c", "#fff6c8"), from: { monsters: ["living_lantern"], chance: 0.8 } },
  rite_linen: { name: "Clean Linen of a Vizier", namePt: "Linho Limpo de Vizir", visual: look("scroll", "#f4eee0", "#b8a888", "#6fe08a"), from: { monsters: ["bandaged_king"], chance: 0.8 } },
  rite_flame: { name: "Vita Said at the Stone", namePt: "Vita Dita na Pedra", visual: look("heart", "#6fe08a", "#2a6a4a", "#f0ffe8"), echo: true },
  // Of the seven realms (content/realms.ts): the more it takes, the oftener it falls.
  ...Object.fromEntries(REALMS.flatMap(({ quests, palette }) => quests.flatMap(({ items }) => items.map(({ id, names, from, need }, i): [string, QuestItemDef] => [id, { name: names[1], namePt: names[0], visual: look(SHAPES[(id.length + i) % SHAPES.length], ...palette[i % 2]), from: { monsters: from, chance: need === 1 ? 1 : 0.6 } }])))),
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
  linen_scrap: { name: "Scrap of Linen with Writing", namePt: "Retalho de Linho Escrito", visual: look("silk", "#e0d4b0", "#8a7a5a", "#2c4a9a"), from: { monsters: ["wrapped_servant"], chance: 0.6 } },
  sun_shell: { name: "Shell of the Sun", namePt: "Casca do Sol", visual: look("seal", "#e8b83a", "#7a4a14", "#3affc8"), from: { monsters: ["gold_scarab"], chance: 0.6 } },
  empty_cartouche: { name: "Empty Cartouche", namePt: "Cartucho Vazio", visual: look("seal", "#ffd24a", "#2c4a9a", "#ffffff"), from: { monsters: ["pharaoh_name"], chance: 1 } },
  bearers_list: { name: "List of the Bearers", namePt: "Lista dos Carregadores", visual: look("scroll", "#e8dcc0", "#5a3a24", "#a86aff"), from: { monsters: ["pharaoh_man"], chance: 1 } },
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
  sleeping_wax: { name: "Wax of a Sleeper", namePt: "Cera de Quem Dorme", visual: look("ore", "#f0c860", "#8a5210", "#fff6d0"), from: { monsters: ["wax_soldier"], chance: 0.7 } },
  queen_honey: { name: "The Queen's Own Honey", namePt: "Mel da Própria Rainha", visual: look("potion", "#ffb82a", "#8a4a10", "#fff0a8"), from: { monsters: ["hive_queen"], chance: 1 } },
  well_wish: { name: "Unspent Wish", namePt: "Desejo Não Gasto", visual: look("seal", "#7ad8c0", "#2a6a6a", "#fff0a0"), from: { monsters: ["well_drowned", "mirror_eel"], chance: 0.6 } },
  sluice_key: { name: "Sluice Wheel", namePt: "Volante da Comporta", visual: look("gear", "#2a9a9a", "#1c4a4a", "#ffe08a"), from: { monsters: ["cistern_keeper"], chance: 1 } },
  sun_drop: { name: "Drop of the Sun", namePt: "Gota do Sol", visual: look("gem", "#ff7a1c", "#8a2a10", "#fff0a0"), from: { monsters: ["lava_wisp", "cinder_smith"], chance: 0.6 } },
  core_tooth: { name: "Tooth of the Core", namePt: "Dente do Núcleo", visual: look("tusk", "#8a2a1a", "#3a1210", "#ffd24a"), from: { monsters: ["core_worm"], chance: 1 } },
  diver_rope: { name: "End of a Rope", namePt: "Ponta de Corda", visual: look("silk", "#b8a070", "#6a5030", "#f0e0b0"), from: { monsters: ["pressure_diver"], chance: 0.7 } },
  bottom_gaze: { name: "What the Bottom Saw", namePt: "O que o Fundo Viu", visual: look("eye", "#101a3a", "#2a4a7a", "#5affe0"), from: { monsters: ["the_bottom"], chance: 1 } },
  amber_name: { name: "Name in Amber", namePt: "Nome em Âmbar", visual: look("gem", "#ffa02a", "#8a4a10", "#fff0b0"), from: { monsters: ["amber_bear", "sap_golem"], chance: 0.65 } },
  door_nail: { name: "Nail from a Front Door", namePt: "Prego de Porta", visual: look("tusk", "#8a8a98", "#4a4a58", "#ffffff"), from: { monsters: ["hungry_house"], chance: 0.8 } },
  good_afternoon: { name: "Somebody's Greeting", namePt: "Cumprimento de Alguém", visual: look("scroll", "#e8e8f4", "#6a6a94", "#ffffff"), from: { monsters: ["empty_villager"], chance: 0.6 } },
  broken_ruler: { name: "Broken Ruler", namePt: "Régua Quebrada", visual: look("scroll", "#f0ecf8", "#c82a4a", "#ffffff"), from: { monsters: ["eraser"], chance: 0.6 } },
  back_bone: { name: "Bone That Held the Isle", namePt: "Osso que Segurava a Ilha", visual: look("tusk", "#e0d4b4", "#7a6a4a", "#5affd0"), from: { monsters: ["rib_colossus"], chance: 0.8 } },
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

const armFor = (player: PlayerState): WeaponFamily => { const trail = player.progress.arts?.[0] ?? 0; return player.branch === "guardian" && trail === 1 ? "sword" : player.branch === "berserker" && trail === 0 ? "axe" : ARM_OF[player.branch]; };
/** What a quest hands to this character: its items, and gear cut for the class. */
export function rewardItems(player: PlayerState, quest: QuestDef): Record<string, number> {
  const gifts = (quest.reward.gear ?? []).map((kind) => (kind === "weapon" && shieldTrail(player) ? "rib_shield" : kind === "weapon" ? WAYFARER_ARMS[armFor(player)][0] : WAYFARER[makesOf(player)[0]][kind]));
  // Work that brings nothing of its own brings a piece for the calling, of the level of the quest.
  const unique = quest.reward.art || gifts.length > 0 || Object.keys(quest.reward.items ?? {}).some((id) => ITEMS[id].kind !== "consumable");
  const piece = unique || quest.level < 4 ? null : pieceFor(player, quest.level, QUESTS.indexOf(quest));
  return { ...quest.reward.items, ...(piece ? { [piece]: 1 } : {}), ...Object.fromEntries(gifts.map((id) => [id, 1])) };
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
  /** Only for one calling, and the degree of the great state it opens (content/surges.ts). */
  branch?: BranchId;
  surge?: number;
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
  reward: { gold: number; xp: number; /** The heal of everybody rises to its second degree. */ vita?: boolean; items?: Record<string, number>; gear?: GiftKind[]; materials?: Partial<Record<MaterialId, number>>; /** A spell nobody sells. */ art?: string };
}

/** What is said when everything has been brought and there is nothing to decide. */
const BROUGHT: Text[] = [
  { pt: "Ponha aqui. Deixe eu olhar.", en: "Put it here. Let me look." },
  { pt: "Então você voltou. Nem todos voltam.", en: "So you came back. Not all of them do." },
  { pt: "Está tudo aí? Você está sangrando na minha mesa.", en: "Is it all there? You are bleeding on my table." },
];

export const STORY_TITLE: Text = { pt: "Ato I: O Nome Riscado", en: "Act I: The Struck Name" };
export const GATE_QUEST = "gate_key";
export const STUDY_KILLS = 5;

export const QUESTS: QuestDef[] = [
  {
    id: "smoke", chapter: 1, giver: "maren", level: 1,
    title: { pt: "Fumaça no Leste", en: "Smoke in the East" },
    items: { torn_note: 3 },
    hint: { pt: "Goblins, na Floresta dos Lobos, ao sul", en: "Goblins, in the Wolf Forest, to the south" },
    offer: { pt: "Ontem o vigia esqueceu o nome da filha por uma tarde inteira. Ela tem seis anos e ficou parada na porta, esperando ele lembrar. É assim que o Silêncio começa. E há fumaça no leste, e os goblins da floresta têm moedas novas. Alguém paga para vigiarem a vila. Traga três dos bilhetes que eles carregam. Não me traga explicações deles.", en: "Yesterday the watchman forgot his daughter's name for a whole afternoon. She is six, and she stood at the door waiting for him to remember. That is how the Hush begins. And there is smoke in the east, and the forest goblins have new coins. Somebody pays them to watch the village. Bring me three of the notes they carry. Do not bring me their explanations." },
    waiting: { pt: "Os goblins ficam na floresta, descendo a estrada. Um bilhete só não conta a história toda.", en: "The goblins are in the forest, down the road. One note alone does not tell the whole story." },
    thanks: { pt: "\"Vigiem a vila até o chifre tocar.\" Letra de orc. Eles se juntam numa fortaleza no fim da Estrada da Guerra. Quem quer um chifre quer chamar alguma coisa, e o que eles querem chamar não pode vir. Não me pergunte como sei. Na minha idade a gente sabe.", en: "\"Watch the village until the horn sounds.\" An orc's hand. They are gathering in a fortress at the end of the War Road. Whoever wants a horn wants to call something, and what they want to call must not come. Do not ask me how I know. At my age one knows." },
    reward: { gold: 60, xp: 40, items: { health_potion: 2 } },
  },
  {
    id: "smith", chapter: 2, giver: "maren", receiver: "borin", level: 5, after: "smoke",
    title: { pt: "O Ferreiro da Mina", en: "The Smith in the Mine" },
    items: { stolen_gear: 3 },
    hint: { pt: "Soldados Anões na Mina, a leste. Entregue a Borin", en: "Dwarf Soldiers in the Mine, to the east. Deliver to Borin" },
    offer: { pt: "O portão da fortaleza foi feito por um anão: Borin. Recebeu bem por ele. Depois os próprios soldados o roubaram, e ele se escondeu no norte da Mina Abandonada para ninguém perguntar de onde veio o dinheiro. Recupere três engrenagens dele. Quem devolve ganha o direito de perguntar.", en: "The gate of the fortress was made by a dwarf: Borin. He was well paid for it. Then his own soldiers robbed him, and he hid in the north of the Abandoned Mine so that nobody would ask where the money came from. Recover three of his gears. Whoever gives back earns the right to ask." },
    waiting: { pt: "Minhas engrenagens. Os soldados venderam metade e brigam pelo resto. Volte com três. E limpe antes, por favor.", en: "My gears. The soldiers sold half and fight over the rest. Come back with three. And wipe them first, please." },
    thanks: { pt: "Então a velha Maren ainda sabe onde eu moro. Meu avô dizia a mesma frase, com a mesma cara. Sim, fiz o portão. Eu sabia para quem era, sabia para quê, e tinha dívida. Ele só abre com uma chave de duas metades. A minha está aqui. A outra eu confiei aos mortos, que não vendem nada.", en: "So old Maren still knows where I live. My grandfather used to say the same words, with the same face. Yes, I made the gate. I knew who it was for, I knew what for, and I had debts. It only opens with a key in two halves. Mine is here. The other I trusted to the dead, who sell nothing." },
    reward: { gold: 140, xp: 100, materials: { ore: 6 } },
  },
  {
    id: "dead", chapter: 3, giver: "borin", receiver: "sela", level: 9, after: "smith",
    title: { pt: "Os Mortos Não Dormem", en: "The Dead Do Not Sleep" },
    items: { old_bone: 4, black_seal: 1 },
    hint: { pt: "Esqueletos e o Necromante, na Cripta. Entregue a Irmã Sela, no Pântano", en: "Skeletons and the Necromancer, in the Crypt. Deliver to Sister Sela, in the Swamp" },
    offer: { pt: "Escondi a outra metade na cripta do Rei Aldemar, ao sul da Estrada da Guerra. Agora há um necromante lá, que acordou a guarda inteira e faz a mesma pergunta a cada um, a noite toda. Maren mandou recado: quer o selo negro dele, e nenhuma conversa. Traga também quatro ossos da guarda e leve à Irmã Sela, no pântano. Ela devolve o sono a quem merece.", en: "I hid the other half in King Aldemar's crypt, south of the War Road. Now there is a necromancer in there, who woke the whole guard and asks each of them the same question, all night long. Maren sent word: she wants his black seal, and no conversation. Bring four bones of the guard as well, and take it all to Sister Sela, in the swamp. She gives sleep back to those who deserve it." },
    waiting: { pt: "Ouço os mortos daqui. Quatro ossos da guarda e o selo do necromante. Leve luz. E se ele falar com você, não responda: eu respondi uma vez.", en: "I can hear the dead from here. Four bones of the guard and the necromancer's seal. Take a light. And if he speaks to you, do not answer: I did, once." },
    thanks: { pt: "Durmam, guardas de Aldemar. O necromante não queria exército, sabia? Tinha perdido a mulher para o Silêncio e procurava quem abriu a porta. Perguntava a todos: \"Como se chamava o irmão do seu rei?\" Nenhum soube. Um rei com um irmão, e ninguém lembra. Aqui, presa ao osso, estava a metade da chave.", en: "Sleep, guards of Aldemar. The necromancer did not want an army, did you know? He had lost his wife to the Hush and was looking for whoever opened the door. He asked them all: \"What was your king's brother called?\" None of them knew. A king with a brother, and nobody remembers. Here, tied to the bone, was the other half of the key." },
    reward: { gold: 260, xp: 220, items: { strong_health_potion: 2 } },
  },
  {
    id: GATE_QUEST, chapter: 4, giver: "sela", receiver: "borin", level: 10, after: "dead",
    title: { pt: "A Chave de Duas Metades", en: "The Key in Two Halves" },
    items: { iron_band: 3, orc_rune: 1 },
    hint: { pt: "Berserkers e Xamãs, na Estrada da Guerra. Entregue a Borin, na Mina", en: "Berserkers and Shamans, on the War Road. Deliver to Borin, in the Mine" },
    offer: { pt: "Borin vai precisar de ferro orc para unir as metades: o portão reconhece o próprio metal. Três argolas dos berserkers e uma runa de xamã. Eles acampam na Estrada da Guerra. As argolas são de casamento, só para você saber o que está carregando.", en: "Borin will need orc iron to join the halves: the gate knows its own metal. Three bands from the berserkers and one shaman's rune. They camp on the War Road. The bands are wedding rings, just so that you know what you are carrying." },
    waiting: { pt: "Três argolas e uma runa. Com menos que isso, a chave quebra na fechadura e fico eu devendo aos dois lados.", en: "Three bands and a rune. With any less the key breaks in the lock, and I end up owing both sides." },
    thanks: { pt: "Pronto. Feia, pesada, e minha melhor obra. A runa diz \"casa\". Gravaram isso em todas as armas. Eu já fiz lâmina para muita gente, e quem ataca costuma escrever \"vitória\". O portão no fim da estrada vai abrir para você.", en: "Done. Ugly, heavy, and my finest work. The rune says \"home\". They cut it into every weapon. I have made blades for many people, and those who attack tend to write \"victory\". The gate at the end of the road will open for you." },
    reward: { gold: 240, xp: 180, materials: { tusk: 6 } },
  },
  {
    id: "horn", chapter: 5, giver: "borin", receiver: "maren", level: 11, after: GATE_QUEST,
    title: { pt: "Fortaleza Orc", en: "Orc Fortress" },
    items: { war_plan: 3, war_horn: 1 },
    hint: { pt: "Planos e o Senhor da Guerra, na Fortaleza Orc. Volte a Maren", en: "Plans and the Warlord, in the Orc Fortress. Return to Maren" },
    offer: { pt: "Pegue três planos nas tendas. Depois, o Senhor da Guerra, na sala do trono. Ele dorme abraçado ao chifre. Leve tudo a Maren, que é o que ela pediu. E escute: há gente lá dentro que não luta. Eu vendi berços também.", en: "Take three plans from the tents. Then the Warlord, in the throne room. He sleeps with his arms around the horn. Take it all to Maren, which is what she asked for. And listen: there are people in there who do not fight. I sold cradles as well." },
    waiting: { pt: "Ainda ouço os tambores. Três planos e o chifre: é isso que acaba com o cerco.", en: "I can still hear the drums. Three plans and the horn: that is what ends the siege." },
    thanks: { pt: "Na praça soltaram fogos. Alguém pôs uma coroa de flores na sua cabeça, e as crianças disputaram para tocar na sua arma. Ninguém perguntou quantos eram, do outro lado.", en: "In the square they lit fireworks. Somebody put a crown of flowers on your head, and the children fought to touch your weapon. Nobody asked how many there were, on the other side." },
    reward: { gold: 900, xp: 500, items: { warlord_ring: 1 } },
  },
  {
    id: "ember", chapter: 6, giver: "maren", level: 13, after: "horn",
    title: { pt: "A Última Brasa", en: "The Last Ember" },
    items: { dragon_heart: 1 },
    hint: { pt: "O Dragão, no covil ao norte da Fortaleza", en: "The Dragon, in the lair north of the Fortress" },
    offer: { pt: "O chifre acordou o dono. A montanha ao norte da fortaleza está quente outra vez. Aquele dragão carregou alguém nas costas um dia, e o Silêncio nasceu na mesma noite. Enquanto ele respirar, essa história respira junto. Traga o coração.", en: "The horn woke its owner. The mountain north of the fortress is warm again. That dragon once carried somebody on its back, and the Hush was born that same night. While it breathes, that story breathes with it. Bring me the heart." },
    waiting: { pt: "A montanha ainda solta fumaça. O dragão não sente fogo, mas odeia gelo. Não converse com ele.", en: "The mountain still smokes. The dragon feels no fire, but hates ice. Do not talk to it." },
    thanks: { pt: "Ainda bate. Devagar, como quem espera alguém. Vou guardá-lo sob a fonte, onde ninguém ouça. O Vale está salvo, e você devia parar aqui. Mas não vai, já vi essa cara. Então: há um porto a sudoeste, e uma cidade no deserto onde ainda guardam livros velhos.", en: "It still beats. Slowly, like something waiting for somebody. I will keep it under the fountain, where nobody can hear. The Vale is safe, and you ought to stop here. But you will not, I have seen that face before. So: there is a pier to the south-west, and a city in the desert where they still keep old books." },
    reward: { gold: 2000, xp: 900, items: { strong_health_potion: 5, strong_mana_potion: 5 } },
  },
  {
    id: "torn_page", chapter: 7, giver: "maren", receiver: "omar", level: 13, after: "ember",
    title: { pt: "A Página Arrancada", en: "The Torn Page" },
    items: { list_scrap: 3 },
    hint: { pt: "Barco no Píer do Vale. Vizires Enfaixados, na Ilha de Miragem. Entregue a Omar, em Miragem", en: "Boat at the Vale Pier. Bandaged Viziers, on the Isle of Mirage. Deliver to Omar, in Mirage" },
    offer: { pt: "Omar, o bibliotecário de Miragem, procura uma página há anos. Os vizires do deserto a rasgaram e usam como atadura. Junte três pedaços. Se alguém souber de onde vem o Silêncio, está escrito ali. E antes de mostrar a ele, conte a mim. Só a mim. Está bem?", en: "Omar, the librarian of Mirage, has been after a page for years. The viziers of the desert tore it up and wear it as bandages. Gather three scraps. If anyone knows where the Hush comes from, it is written there. And before you show him, tell me. Only me. Will you?" },
    waiting: { pt: "Três pedaços. Os vizires andam pelo deserto e dentro da pirâmide. Tire com cuidado: algumas ataduras ainda seguram alguma coisa.", en: "Three scraps. The viziers walk the desert and the inside of the pyramid. Pull gently: some of the bandages are still holding something in." },
    thanks: { pt: "Um rei inteiro riscado do mundo. Embaixo, a ordem, com duas assinaturas: a do irmão e a de uma escrivã, raspada. Quatro pessoas se recusaram a obedecer, e cada uma guardou um pedaço do nome. Uma se fechou na pirâmide. Procure lajes riscadas, uma em cada ilha.", en: "A whole king struck from the world. Below, the order, with two signatures: his brother's, and that of a scribe, scraped off. Four people refused to obey, and each kept a piece of the name. One shut itself in the pyramid. Look for scratched slabs, one on each isle." },
    reward: { gold: 1100, xp: 700, items: { strong_health_potion: 3, strong_mana_potion: 3 } },
  },
  {
    id: "bull_oath", chapter: 8, giver: "omar", level: 14, after: "torn_page",
    title: { pt: "O Juramento do Touro", en: "The Bull's Oath" },
    items: { bull_oath: 1 },
    hint: { pt: "O Rei Touro, no fundo da Pirâmide do Touro. Leia as estantes de Miragem antes", en: "The Bull King, at the bottom of the Bull Pyramid. Read the shelves of Mirage first" },
    offer: { pt: "O guarda da pirâmide jurou que não deixaria ninguém passar sem ler. Por isso as alavancas. A resposta está nas estantes atrás de mim, e quem escreveu não quis facilitar. Uma delas está presa de ferrugem: Zara tem óleo. Traga o juramento. Quero saber a quem um touro jura.", en: "The guard of the pyramid swore to let nobody through who had not read. Hence the levers. The answer is on the shelves behind me, and whoever wrote it had no wish to make it easy. One of them is stuck with rust: Zara has oil. Bring me the oath. I want to know to whom a bull swears." },
    waiting: { pt: "Quem tem pressa volta ao começo. A ordem está numa história, e a história está na estante, contada de trás para frente.", en: "Whoever is in a hurry goes back to the beginning. The order is in a story, and the story is on the shelf, told back to front." },
    thanks: { pt: "\"Guardo isto até que alguém pergunte por ela.\" Ela? O juramento não fala do rei. Fala de uma menina. Ele ficou duzentos e quarenta anos esperando uma pergunta, e nós entramos batendo. Quem fechou o templo do Eclipse talvez saiba quem era. Procure Olavo, em Porto Cinza.", en: "\"I keep this until somebody asks after her.\" Her? The oath does not speak of the king. It speaks of a girl. It waited two hundred and forty years for a question, and we came in swinging. Whoever shut the temple of the Eclipse may know who she was. Look for Olavo, in Greyport." },
    reward: { gold: 1500, xp: 900, items: { great_health_potion: 2, great_mana_potion: 2 } },
  },
  {
    id: "swallowed_sun", chapter: 9, giver: "omar", receiver: "olavo", level: 19, after: "bull_oath",
    title: { pt: "Quem Engoliu o Sol", en: "Who Swallowed the Sun" },
    items: { swallowed_sun: 1 },
    hint: { pt: "Barco até a Ilha do Eclipse. O Senhor do Eclipse, no templo. Entregue a Olavo, em Porto Cinza", en: "Boat to the Isle of the Eclipse. The Lord of the Eclipse, in the temple. Deliver to Olavo, in Greyport" },
    offer: { pt: "Havia um padre na corte, Vésper. Quando o rei sumiu, ele fechou o templo com os fiéis dentro, e o sol foi junto. Se viu o que aconteceu naquela noite, está no que ele engoliu. É longe e é frio. Leve alguém, se tiver.", en: "There was a priest at court, Vesper. When the king vanished he shut the temple with the faithful inside, and the sun went with it. If he saw what happened that night, it is in what he swallowed. It is far and it is cold. Take somebody with you, if you have anybody." },
    waiting: { pt: "Eu servi naquele templo. Não olhe para o poço no meio. Se ouvir batidas na porta, é o vento. Repita isso até acreditar.", en: "I served in that temple. Do not look into the pit in the middle. If you hear knocking at the door, it is the wind. Repeat that until you believe it." },
    thanks: { pt: "Antes de soltá-lo, olhei dentro. Um pai com a filha no colo, ditando. Uma mulher escreve. Ela para, e ele repete a palavra, com paciência. A mulher está chorando e a letra dela não treme. Eu conheço esse rosto, mas não de onde. Fale com Íris, no Último Porto.", en: "Before letting go of it, I looked inside. A father with his daughter in his arms, dictating. A woman writes. She stops, and he repeats the word, patiently. The woman is crying and her hand does not shake. I know that face, but not from where. Speak to Iris, at Last Port." },
    reward: { gold: 3200, xp: 1800, items: { great_health_potion: 4, great_mana_potion: 4 } },
  },
  {
    id: "ship_log", chapter: 10, giver: "olavo", receiver: "iris", level: 21, after: "swallowed_sun",
    title: { pt: "O Diário de Bordo", en: "The Ship's Log" },
    items: { log_leaf: 3 },
    hint: { pt: "Barco até a Ilha Partida. Serpentes da Maré, no Recife Seco. Entregue a Íris, no Último Porto", en: "Boat to the Broken Isle. Tide Serpents, on the Dry Reef. Deliver to Iris, at Last Port" },
    offer: { pt: "O último navio do palácio encalhou no Recife quando o mar foi embora. O capitão mandou a tripulação esperar a maré, e a tripulação obedeceu. As serpentes fizeram ninho com o diário de bordo. Três folhas. Íris nasceu lá e lê aquela letra.", en: "The last ship from the palace ran aground on the Reef when the sea left. The captain told the crew to wait for the tide, and the crew obeyed. The serpents lined their nest with the log. Three leaves. Iris was born there and reads that hand." },
    waiting: { pt: "Três folhas. Se o papel estiver molhado, é ele: é a única coisa molhada no recife.", en: "Three leaves. If the paper is wet, that is it: it is the only wet thing on the reef." },
    thanks: { pt: "\"Embarcou a escrivã, sozinha, com as mãos pretas de tinta. Perguntei o nome dela, e ela pensou muito. De noite falou dormindo: 'o ensaio foi na ilha deles, e funcionou, e estavam jantando'. Desceu no Vale.\" Uma escrivã, no Vale, há duzentos e quarenta anos. Você toma chá com alguém de lá?", en: "\"The scribe came aboard, alone, her hands black with ink. I asked her name, and she had to think for a long time. At night she talked in her sleep: 'the trial was on their isle, and it worked, and they were having supper'. She got off at the Vale.\" A scribe, in the Vale, two hundred and forty years ago. Do you have tea with anybody there?" },
    reward: { gold: 4600, xp: 2600, items: { great_health_potion: 5, great_mana_potion: 5 } },
  },
  {
    id: "nameless", chapter: 11, giver: "maren", level: 29, after: "ship_log", or: "name:spoken",
    title: { pt: "O Nome Riscado", en: "The Struck Name" },
    items: { struck_name: 1 },
    hint: { pt: "O Rei Sem Nome, na Cidadela Partida, além do Jardim de Vidro", en: "The Nameless King, in the Broken Citadel, past the Glass Garden" },
    offer: { pt: "Íris fala demais. Sim, eu estive lá. Aquele homem é a ferida por onde o Silêncio entra. Acabe com ele e isso termina: para o Vale, para mim. Traga o último nome riscado e não converse com ele. Já mandei trinta e sete antes de você. Os que conversaram não voltaram para o chá.", en: "Iris talks too much. Yes, I was there. That man is the wound the Hush comes in through. End him and this is over: for the Vale, for me. Bring me the last struck name, and do not talk to him. I sent thirty-seven before you. Those who talked did not come back for tea." },
    waiting: { pt: "Ele desfaz escudos com uma palavra e fica mais forte com o tempo. Não dê tempo a ele. E não escute.", en: "He undoes shields with a word and grows stronger with time. Give him no time. And do not listen." },
    thanks: { pt: "Acabou, então. Trinta e oito. Por que o sino continua mudo? Por que eu ainda estou aqui? Vá descansar. Se aquele morto da cripta mandar chamar você, não vá.", en: "It is over, then. Thirty-eight. Why is the bell still silent? Why am I still here? Go and rest. If that dead man in the crypt sends for you, do not go." },
    reward: { gold: 9000, xp: 6000, items: { nameless_seal: 1 } },
  },
  {
    id: "truth", chapter: 12, giver: "aldemar", receiver: "maren", level: 29, after: "nameless", secret: "name:spoken",
    title: { pt: "Dizer em Voz Alta", en: "Said Aloud" },
    items: {},
    hint: { pt: "Leia as quatro lajes riscadas, uma em cada ilha. Enfraqueça o Rei na Cidadela Partida e diga o nome dele em voz alta", en: "Read the four scratched slabs, one on each isle. Weaken the King in the Broken Citadel and say his name aloud" },
    offer: { pt: "Mataram meu irmão outra vez, ouvi dizer. Ele volta: a Morte não acha quem não tem nome. Eu assinei a ordem. A escrivã jurou que era vontade dele, e eu queria a coroa, então não perguntei. Fui um rei razoável. Pode pôr na balança, se achar que serve. Há quatro lajes, uma em cada ilha, cada uma com um pedaço. Quando ele estiver cansado de lutar, chame-o. Em voz alta. Pelo nome.", en: "They have killed my brother again, I hear. He comes back: Death cannot find somebody with no name. I signed the order. The scribe swore it was his wish, and I wanted the crown, so I did not ask. I was a fair king. You may put that on the scales, if you think it weighs anything. There are four slabs, one on each isle, each with a piece. When he is tired of fighting, call him. Aloud. By his name." },
    waiting: { pt: "Quatro pedaços, nesta ordem: o meu, o do touro, o do templo e o do sino. Ele só escuta quando já está bem ferido. É de família.", en: "Four pieces, in this order: mine, the bull's, the temple's and the bell's. He only listens once he is badly hurt. It runs in the family." },
    thanks: { pt: "Lá fora a vila acorda. Alguém abre uma janela, alguém chama um filho pelo nome, e o filho responde.", en: "Outside the village is waking. Somebody opens a window, somebody calls a child by name, and the child answers." },
    reward: { gold: 12000, xp: 8000, items: { turned_ring: 1 } },
  },

  {
    id: "barn", giver: "rurik", level: 1,
    title: { pt: "Ratos no Celeiro", en: "Rats in the Barn" },
    items: { rat_tail: 4 },
    hint: { pt: "Ratos, nos Campos Verdes", en: "Rats, in the Green Meadows" },
    offer: { pt: "Primeira vez fora do muro? Comece pelos ratos dos trigais, a leste. Parece pouco. No inverno passado perdemos um quarto do trigo e onze velhos, e ninguém gosta de pôr as duas contas na mesma frase. Quatro rabos, e eu pago.", en: "First time outside the wall? Start with the rats in the wheat fields, to the east. It sounds like little. Last winter we lost a quarter of the wheat and eleven old people, and nobody likes to put the two sums in one sentence. Four tails, and I pay." },
    waiting: { pt: "Quatro rabos. Eu conto.", en: "Four tails. I do count." },
    thanks: { pt: "Um, dois, três, quatro. Leve estas tochas, as cavernas ao norte são um breu. E não entre no celeiro: há um prisioneiro orc lá dentro, com uma filha. Ele se entregou. Ninguém sabe o que fazer com quem se entrega.", en: "One, two, three, four. Take these torches, the caves to the north are pitch dark. And stay out of the barn: there is an orc prisoner in there, with a daughter. He gave himself up. Nobody knows what to do with somebody who gives himself up." },
    reward: { gold: 35, xp: 30, items: { torch: 2 } },
  },
  {
    id: "toll", giver: "rurik", level: 3, after: "barn",
    title: { pt: "Pedágio de Troll", en: "Troll Toll" },
    items: { toll_pouch: 4 },
    hint: { pt: "Trolls, no Pântano, ao sul da floresta", en: "Trolls, in the Swamp, south of the forest" },
    offer: { pt: "Os trolls do pântano inventaram um pedágio. O preço é tudo. Quem não tem o bastante completa com o que está vestindo, ou com o que está dentro. Recupere quatro bolsas, e eu procuro os donos. Ou as famílias.", en: "The swamp trolls invented a toll. The price is everything. Whoever is short makes it up with what they are wearing, or with what is inside it. Recover four pouches, and I will look for the owners. Or the families." },
    waiting: { pt: "Siga a estrada da floresta até o fim. Se o chão ficou mole, você chegou.", en: "Follow the forest road to its end. If the ground turned soft, you are there." },
    thanks: { pt: "Esta aqui é de um homem que eu mandei por aquela estrada. Eu disse que estava limpa. Eu achava que estava. A viúva vai perguntar, e eu vou dizer que fui eu.", en: "This one belongs to a man I sent down that road. I told him it was clear. I thought it was. His widow will ask, and I will say it was me." },
    reward: { gold: 110, xp: 70, materials: { hide: 6 } },
  },
  {
    id: "pie", giver: "tilda", level: 3,
    title: { pt: "Torta de Caçador", en: "Hunter's Pie" },
    items: { mushroom: 3, bear_ham: 2 },
    hint: { pt: "Cogumelos no chão e ursos, na Floresta", en: "Mushrooms on the ground and bears, in the Forest" },
    offer: { pt: "Hoje faz um ano do meu marido, e a torta dele leva três cogumelos vermelhos e dois pernis de urso. Foi um urso, sim. Eu sei como soa. Ele ia achar graça.", en: "It is a year today since my husband, and his pie takes three red mushrooms and two bear hams. It was a bear, yes. I know how it sounds. He would have laughed." },
    waiting: { pt: "O forno está aceso. Três cogumelos e dois pernis.", en: "The oven is hot. Three mushrooms and two hams." },
    thanks: { pt: "Sente. Pus um lugar a mais, sem querer. Minha mãe fazia isso, e a mãe dela. Nunca foi para um morto, sabe? A gente sempre teve a impressão de que era para alguém que ainda ia chegar.", en: "Sit. I set one place too many, without meaning to. My mother did that, and her mother. It was never for the dead, you know. We always had the feeling it was for somebody who had yet to arrive." },
    reward: { gold: 80, xp: 70, items: { health_potion: 4 } },
  },
  {
    id: "antidote", giver: "sela", level: 3,
    title: { pt: "O Antídoto", en: "The Antidote" },
    items: { snake_fang: 4, swamp_lily: 3 },
    hint: { pt: "Cobras e lírios no chão, no Pântano", en: "Snakes and lilies on the ground, in the Swamp" },
    offer: { pt: "Três crianças da vila foram mordidas. O antídoto leva quatro presas de cobra e três lírios, que crescem na beira d'água. Num outro ano eu demorei porque quis ter certeza. Desta vez não vou querer.", en: "Three village children were bitten. The antidote takes four snake fangs and three lilies, which grow by the water. Another year I was slow because I wanted to be sure. This time I will not want to be." },
    waiting: { pt: "Depressa, mas olhe onde pisa. Quatro presas, três lírios.", en: "Hurry, but watch your step. Four fangs, three lilies." },
    thanks: { pt: "O que sobrou no fundo do frasco é seu.", en: "What was left at the bottom of the flask is yours." },
    reward: { gold: 80, xp: 80, items: { strong_health_potion: 2 } },
  },
  {
    id: "tools", giver: "borin", level: 4,
    title: { pt: "Ferramentas Perdidas", en: "Lost Tools" },
    items: { pickaxe: 3, worm_slime: 3 },
    hint: { pt: "Picaretas no chão da Mina e Vermes da Terra nas cavernas", en: "Pickaxes on the floor of the Mine and Rotworms in the caves" },
    offer: { pt: "Larguei três picaretas pela mina quando fugi. Não eram minhas. Eram dos três que ficaram segurando a porta para eu passar. E traga três gosmas de verme: sem graxa elas enferrujam, e eu prometi cuidar.", en: "I dropped three pickaxes around the mine when I ran. They were not mine. They belonged to the three who stayed to hold the door so that I could get through. And bring three worm slimes: without grease they rust, and I promised to take care of them." },
    waiting: { pt: "Três picaretas, três gosmas. Cada cabo tem um nome. Não precisa me dizer quais achou.", en: "Three pickaxes, three slimes. Each handle has a name on it. You need not tell me which ones you found." },
    thanks: { pt: "Dagna, Orrin, e a do menino, que nem tinha idade. Vou pendurar na parede, viradas para a porta. Leve este minério. Eu já não tenho braço para tanto.", en: "Dagna, Orrin, and the boy's, who was not even of age. I will hang them on the wall, facing the door. Take this ore. I no longer have the arm for so much." },
    reward: { gold: 110, xp: 100, materials: { ore: 10 } },
  },
  {
    id: "field_notes", giver: "ines", level: 4,
    title: { pt: "Caderno de Campo", en: "Field Notes" },
    items: {}, study: 6,
    hint: { pt: "Derrote 5 de cada uma de 6 criaturas diferentes", en: "Defeat 5 each of 6 different creatures" },
    offer: { pt: "Escrevo o nome de cada criatura antes que suma. Não é ciência, é pressa. Ontem abri o caderno numa página com a minha letra e um desenho lindo, e não faço ideia do que é. Estude seis criaturas, cinco de cada, e me conte enquanto você lembra.", en: "I write down the name of every creature before it is gone. It is not science, it is haste. Yesterday I opened the notebook at a page in my own hand, with a lovely drawing, and I have no idea what it is. Study six creatures, five of each, and tell me while you remember." },
    waiting: { pt: "Seis criaturas, cinco de cada. O Bestiário mostra quanto falta.", en: "Six creatures, five of each. The Bestiary shows how much is left." },
    thanks: { pt: "Escrevi tudo duas vezes e guardei em casas diferentes. Pus o seu nome na dedicatória. Se um dia você for esquecido, vai ter sido por alguém que não leu.", en: "I wrote it all twice and keep it in two different houses. I put your name in the dedication. If you are ever forgotten, it will be by somebody who did not read." },
    reward: { gold: 260, xp: 160, items: { mana_potion: 4 } },
  },
  {
    id: "crown", giver: "aldemar", level: 7,
    title: { pt: "A Coroa Partida", en: "The Broken Crown" },
    items: { crown_shard: 3, grave_flower: 3 },
    hint: { pt: "Carniçais e flores no chão, na Cripta", en: "Ghouls and flowers on the ground, in the Crypt" },
    offer: { pt: "Um vivo, enfim. Os carniçais roeram minha coroa: traga três pedaços. E três flores de túmulo. Reinei quarenta anos, mandei erguer onze pontes, e ninguém me deixa uma flor. Comecei a desconfiar de que há um motivo.", en: "A living soul, at last. The ghouls gnawed my crown: bring me three shards. And three grave flowers. I reigned for forty years, I had eleven bridges built, and nobody leaves me a flower. I have begun to suspect there is a reason." },
    waiting: { pt: "Tenho todo o tempo do mundo. É esse o castigo, se você estava em dúvida.", en: "I have all the time in the world. That is the punishment, in case you were wondering." },
    thanks: { pt: "Pesa menos do que eu lembrava. Era de outro antes de ser minha, e nunca serviu direito. Leve a seda da minha mortalha. E a laje ali atrás, agora pode olhar.", en: "It weighs less than I remember. It was another's before it was mine, and it never sat right. Take the silk of my shroud. And that slab back there, you may look at it now." },
    reward: { gold: 200, xp: 200, materials: { silk: 10 } },
  },
  {
    id: "maze", giver: "salim", level: 9,
    title: { pt: "O Labirinto sem Saída", en: "The Maze with No Way Out" },
    items: { minotaur_horn: 4, cyclops_eye: 1 },
    hint: { pt: "Minotauros e Ciclopes, no Deserto", en: "Minotaurs and Cyclopes, in the Desert" },
    offer: { pt: "Amigo! Entrei neste deserto para vender tapetes e estou aqui há dois anos. Éramos dois. Febre, coitado. Quatro chifres de minotauro e um olho de ciclope pagam minha caravana de volta. Se achar alguma coisa dele lá dentro, nem precisa trazer.", en: "Friend! I came into this desert to sell rugs and I have been here two years. There were two of us. Fever, poor man. Four minotaur horns and one cyclops eye will pay for my caravan home. If you find anything of his in there, no need to bring it." },
    waiting: { pt: "Quatro chifres e um olho. Cuidado quando o minotauro abaixar a cabeça. E leve água. Leve mais do que acha que precisa.", en: "Four horns and one eye. Beware when the minotaur lowers its head. And take water. Take more than you think you need." },
    thanks: { pt: "A caravana parte ao amanhecer.", en: "The caravan leaves at dawn." },
    reward: { gold: 420, xp: 260 },
  },
  {
    id: "thistles", giver: "rurik", level: 2, after: "barn",
    title: { pt: "Risadas na Mata", en: "Laughter in the Woods" },
    items: { thistle_cap: 3 },
    hint: { pt: "Diabretes do Cardo, na Floresta dos Lobos", en: "Thistle Imps, in the Wolf Forest" },
    offer: { pt: "Alguém ri na mata toda vez que um vigia cai. São os diabretes do cardo. Semana passada riram a noite inteira, e de manhã achei o motivo. Tinha dezenove anos. Traga três gorros.", en: "Somebody laughs in the woods every time a watchman falls. It is the thistle imps. Last week they laughed all night, and in the morning I found out why. He was nineteen. Bring me three caps." },
    waiting: { pt: "Três gorros. Eles correm quando apanham: não deixe.", en: "Three caps. They run when beaten: do not let them." },
    thanks: { pt: "Achei que ia me sentir melhor. Leve estas botas. Eram dele, quase novas. A mãe pediu que alguém andasse com elas.", en: "I thought I would feel better. Take these boots. They were his, almost new. His mother asked that somebody walk in them." },
    reward: { gold: 50, xp: 45, gear: ["boots"] },
  },
  {
    id: "pincers", giver: "tilda", level: 3, after: "pie",
    title: { pt: "Caldo de Fosso", en: "Ditch Broth" },
    items: { crab_pincer: 4 },
    hint: { pt: "Caranguejos do Fosso, no Pântano", en: "Ditch Crabs, in the Swamp" },
    offer: { pt: "O caldo da casa leva pinça de caranguejo. No ano da fome levou outras coisas, e a vila inteira comeu e ninguém perguntou. Eu também não contei. Quatro pinças, e hoje ele vai ser só caldo.", en: "The broth of the house takes crab pincers. In the year of the famine it took other things, and the whole village ate and nobody asked. I did not tell, either. Four pincers, and today it will be only broth." },
    waiting: { pt: "Quatro pinças. Andam de lado, mas chegam na frente.", en: "Four pincers. They walk sideways, but they get there first." },
    thanks: { pt: "Prove. É só caranguejo, eu juro. Era raiz e couro de sela, naquele ano. Vi a sua cara. Couro de sela, só isso. Tome este capacete.", en: "Taste it. It is only crab, I swear. It was roots and saddle leather, that year. I saw your face. Saddle leather, nothing else. Take this helmet." },
    reward: { gold: 80, xp: 75, gear: ["helmet"] },
  },
  {
    id: "burrows", giver: "borin", level: 5, after: "tools",
    title: { pt: "Túneis que Eu Não Cavei", en: "Tunnels I Did Not Dig" },
    items: { mole_claw: 3 },
    hint: { pt: "Toupeiras de Cascalho, na Mina Abandonada", en: "Gravel Moles, in the Abandoned Mine" },
    offer: { pt: "Tem túnel novo na minha mina, e nenhum anão cava torto assim. São toupeiras. Três garras, antes que o teto desça. Quando a gente ouve o teto, já não adianta: eu ouvi uma vez, do lado de fora.", en: "There are new tunnels in my mine, and no dwarf digs that crooked. It is the moles. Three claws, before the roof comes down. By the time one hears the roof it is no use: I heard it once, from the outside." },
    waiting: { pt: "Três garras. Se o chão tremer, saia da frente.", en: "Three claws. If the ground shakes, get out of the way." },
    thanks: { pt: "Boas garras. Vou fazer escoras com isto. Leve estas calças: joelho protegido é joelho que ainda sobe escada aos duzentos.", en: "Good claws. I will make props with these. Take these leggings: a guarded knee still climbs stairs at two hundred." },
    reward: { gold: 130, xp: 120, gear: ["legs"] },
  },
  {
    id: "candles", giver: "sela", level: 5, after: "antidote",
    title: { pt: "Luzes que Cansam", en: "Lights That Tire" },
    items: { cold_wick: 3 },
    hint: { pt: "Velas do Brejo, no Pântano", en: "Bog Candles, in the Swamp" },
    offer: { pt: "Os viajantes seguem uma luz no brejo e chegam aqui sem forças nem para falar. Os que chegam. Apague três velas do brejo e me traga os pavios. Eu explico depois. Se eu explicar antes, você não vai.", en: "Travellers follow a light in the bog and arrive here too weak to speak. Those who arrive. Put out three bog candles and bring me the wicks. I will explain afterwards. If I explain first, you will not go." },
    waiting: { pt: "Três pavios. Não olhe muito tempo para a chama. Se ela parecer alguém, olhe para o outro lado.", en: "Three wicks. Do not look at the flame too long. If it looks like somebody, look the other way." },
    thanks: { pt: "Volte quando quiser. Eu não durmo cedo.", en: "Come back whenever you like. I do not go to bed early." },
    reward: { gold: 130, xp: 130, gear: ["weapon"] },
  },
  {
    id: "rust", giver: "borin", level: 7, after: "burrows",
    title: { pt: "Quem Come o Ferro", en: "Who Eats the Iron" },
    items: { rust_dust: 4 },
    hint: { pt: "Mariposas da Ferrugem, na Mina Abandonada", en: "Rust Moths, in the Abandoned Mine" },
    offer: { pt: "Minhas melhores peças viram pó durante a noite. São as mariposas da ferrugem. Quero quatro punhados desse pó, para descobrir o que elas não comem.", en: "My best pieces turn to dust overnight. It is the rust moths. I want four handfuls of that dust, to find out what they will not eat." },
    waiting: { pt: "Quatro punhados. Elas adoram um escudo erguido.", en: "Four handfuls. They love a raised shield." },
    thanks: { pt: "Descobri. Comeram o portão que eu guardei de amostra e não tocaram no berço. O mesmo ferro, a mesma forja. Tire a sua conclusão, eu já tirei a minha. Fiz esta para o seu tamanho.", en: "I found out. They ate the gate I kept as a sample and never touched the cradle. The same iron, the same forge. Draw your own conclusion, I have drawn mine. I made this one in your size." },
    reward: { gold: 200, xp: 190, gear: ["armor"] },
  },
  {
    id: "choir", giver: "aldemar", level: 11, after: "crown",
    title: { pt: "Silêncio no Coro", en: "Silence in the Choir" },
    items: { broken_note: 3 },
    hint: { pt: "Coros de Dentes, na Cripta Esquecida", en: "Choirs of Teeth, in the Forgotten Crypt" },
    offer: { pt: "Mandei cantar no meu enterro, e paguei para que não parassem. Eles não pararam. Não puderam. Duzentos anos depois ainda cantam, com o que sobrou da boca. Quebre três notas desse coro. É a única ordem minha que eu queria desfazer. Bem, uma das duas.", en: "I ordered singing at my burial, and paid for it never to stop. It never did. They could not. Two hundred years later they still sing, with what is left of their mouths. Break three notes of that choir. It is the only order of mine I would undo. Well, one of the two." },
    waiting: { pt: "Três notas. Eles roubam a voz: tenha um golpe que não dependa dela.", en: "Three notes. They steal voices: have a blow that does not need one." },
    thanks: { pt: "Ouve? Nada. Eles me agradeceram, um por um, ao passar. Eu não esperava. Teria preferido que cuspissem. Esta lamparina ficava ao lado do trono.", en: "Do you hear it? Nothing. They thanked me, one by one, as they went by. I did not expect that. I would rather they had spat. This lamp stood beside the throne." },
    reward: { gold: 520, xp: 360, items: { lamp_amulet: 1 } },
  },
  {
    id: "dry_sea", giver: "salim", level: 19, after: "maze",
    title: { pt: "O Mar que Foi Embora", en: "The Sea That Left" },
    items: { living_coral: 3, bell_clapper: 1 },
    hint: { pt: "Cavaleiros de Coral e o Sino Afogado, no Recife Seco, na Ilha Partida", en: "Coral Knights and the Drowned Bell, in the Dry Reef, on the Broken Isle" },
    offer: { pt: "Meu avô vendia barcos na Ilha Partida. Hoje só tem areia, e um sino que toca sozinho. Três corais vivos e o badalo desse sino. Dizem que quem encosta no ouvido escuta quem ficou a bordo. Eu devo uma conversa a alguém, e estou treinando.", en: "My grandfather sold boats on the Broken Isle. Today there is only sand, and a bell that rings by itself. Three living corals and that bell's clapper. They say that whoever holds it to their ear hears those who stayed aboard. I owe somebody a talk, and I am practising." },
    waiting: { pt: "Três corais e o badalo. Se ouvir ondas, não acredite.", en: "Three corals and the clapper. If you hear waves, do not believe them." },
    thanks: { pt: "Ouviu? Não é o mar. É gente conversando baixo, esperando a maré. Ainda estão sendo educados uns com os outros. Fique com a concha. Eu não consigo.", en: "Did you hear? It is not the sea. It is people talking low, waiting for the tide. They are still being polite to each other. Keep the shell. I cannot." },
    reward: { gold: 1800, xp: 1500, items: { tide_amulet: 1 } },
  },
  {
    id: "glass_notes", giver: "ines", level: 24, after: "field_notes",
    title: { pt: "Botânica Impossível", en: "Impossible Botany" },
    items: { glass_tine: 2, stopped_sand: 2 },
    hint: { pt: "Cervos de Vidro e Ampulhetas, no Jardim de Vidro", en: "Glass Stags and Hourglasses, in the Glass Garden" },
    offer: { pt: "Além do recife há um jardim onde nada cresce e nada morre. Minha mãe está doente. Não me olhe assim, eu sei o que estou perguntando. Duas pontas de galhada e dois punhados de areia parada.", en: "Past the reef there is a garden where nothing grows and nothing dies. My mother is ill. Do not look at me like that, I know what I am asking. Two antler tines and two handfuls of stopped sand." },
    waiting: { pt: "Duas pontas, dois punhados. Ela perguntou de você ontem. Achou que você era meu irmão.", en: "Two tines, two handfuls. She asked after you yesterday. She thought you were my brother." },
    thanks: { pt: "Mostrei a areia a ela. Ela viu que não caía e disse: \"Guarde isso, menina. Coitado de quem fica.\" Joguei fora metade. Do resto destilei estes frascos. Beba tudo e envelheça.", en: "I showed her the sand. She saw that it did not fall and said: \"Put that away, girl. Pity whoever stays.\" I threw half of it out. From the rest I distilled these. Drink them all, and get old." },
    reward: { gold: 2600, xp: 2400, items: { great_health_potion: 5, great_mana_potion: 5 } },
  },
  {
    id: "white_sand", giver: "nefa", level: 20,
    title: { pt: "O Nome de Mais Alguém", en: "Anybody Else's Name" },
    items: { linen_scrap: 8, sun_shell: 6 },
    hint: { pt: "Servos Enfaixados e Escaravelhos Dourados, no térreo da Grande Pirâmide", en: "Wrapped Servants and Gilded Scarabs, on the ground floor of the Great Pyramid" },
    offer: { pt: "Quem embrulhou os servos escreveu no avesso do linho. Era o único lugar onde ele não olhava. Traga oito retalhos, e seis cascas para eu ter luz enquanto leio. Se algum servo pedir desculpa antes de bater, bata mesmo assim. Eles pedem todos.", en: "Whoever wrapped the servants wrote on the inside of the linen. It was the only place he never looked. Bring me eight scraps, and six shells to give me light to read by. If a servant says sorry before he hits you, hit him anyway. They all do." },
    waiting: { pt: "Oito retalhos, seis cascas. Fogo e luz sagrada resolvem os servos.", en: "Eight scraps, six shells. Fire and holy light settle the servants." },
    thanks: { pt: "\"Tarik, carregador.\" \"Imi, carregadora.\" Olhe isto. São nomes. Outros nomes. Alguém os guardou onde o rei não procurava. Suba, se a Porta da Luz deixar: três espelhos, longe daqui. Quero saber o que ele responde quando perguntam quem carregou a pedra.", en: "\"Tarik, bearer.\" \"Imi, bearer.\" Look at this. They are names. Other names. Somebody kept them where the king would not look. Go up, if the Door of Light lets you: three mirrors, far from here. I want to know what he answers when asked who carried the stone." },
    reward: { gold: 2600, xp: 4200, items: { great_health_potion: 3, great_mana_potion: 3 } },
  },
  {
    id: "only_name", giver: "nefa", level: 29, after: "white_sand",
    title: { pt: "Só o Nome", en: "The Name Alone" },
    items: { empty_cartouche: 1 },
    hint: { pt: "Ankhemar, no 3º andar da Grande Pirâmide. A Porta da Luz pede três espelhos: Cânion, Oásis e Ruínas", en: "Ankhemar, on the 3rd floor of the Great Pyramid. The Door of Light asks for three mirrors: Canyon, Oasis and Ruins" },
    offer: { pt: "Ele está lá em cima, sentado. Ou o nome dele está, usando a coroa. Traga o cartucho do trono. Se estiver escrito, eu estava errada a vida inteira. Se estiver vazio, há outro dele em algum lugar.", en: "He is up there, seated. Or his name is, wearing the crown. Bring me the cartouche from the throne. If it is written on, I have been wrong all my life. If it is empty, there is another of him somewhere." },
    waiting: { pt: "Gelo e morte machucam o nome. O ouro dele não sente nada.", en: "Ice and death hurt the name. His gold feels nothing." },
    thanks: { pt: "Vazio. O nome saiu para se sentar no trono e deixou o homem sem nada. Então o homem desceu. Quem perde o nome desce sempre. Há água fechada lá embaixo, e depois uma balança que quer uma pluma que nunca viu deserto. Eu não sei de garça nenhuma por aqui.", en: "Empty. The name got up to sit on the throne and left the man with nothing. So the man went down. Whoever loses their name always goes down. There is water shut in down there, and then a set of scales that wants a feather which never saw a desert. I know of no herons around here." },
    reward: { gold: 6000, xp: 11000, items: { great_health_potion: 5, great_mana_potion: 5 } },
  },
  {
    id: "only_man", giver: "nefa", level: 41, after: "only_name",
    title: { pt: "Só o Homem", en: "The Man Alone" },
    items: { bearers_list: 1 },
    hint: { pt: "O fundo da Pirâmide Invertida, subsolo 3", en: "The bottom of the Inverted Pyramid, 3rd below" },
    offer: { pt: "Ele está no fundo, e lembra de tudo. Não quero o ouro. Quero que você pergunte pelos carregadores. Se ele souber, traga a lista. Se não souber, pode bater com mais força, por mim.", en: "He is at the bottom, and he remembers everything. I do not want the gold. I want you to ask about the bearers. If he knows, bring me the list. If he does not, you may hit harder, for me." },
    waiting: { pt: "Ele vai perguntar o nome dele. Não diga. Foi por causa dele que os outros sumiram.", en: "He will ask you for his name. Do not say it. It was for that one that the others were lost." },
    thanks: { pt: "Mil e quarenta e um nomes, de memória, sem um erro. Ele sabia. O tempo todo ele sabia, e escreveu o próprio. Vou gravar estes na pirâmide de fora, por cima do dele. Vai levar onze anos. Já estou acostumada.", en: "One thousand and forty-one names, by heart, without a mistake. He knew. All that time he knew, and he wrote his own. I will carve these on the outside of the pyramid, over his. It will take eleven years. I am used to it." },
    reward: { gold: 16000, xp: 42000, items: { elixir_health: 5, elixir_mana: 5 }, materials: { crest: 3 } },
  },
  {
    id: "lamp_oil", giver: "zara", level: 9,
    title: { pt: "Óleo de Lanterna", en: "Lamp Oil" },
    items: { scarab_wax: 3 },
    hint: { pt: "Escaravelhos de Bronze, no deserto e na Pirâmide do Touro", en: "Bronze Scarabs, in the desert and the Bull Pyramid" },
    offer: { pt: "Está vendo como a cidade brilha? Sou eu. O Silêncio entra primeiro pelas ruas escuras. O óleo que não falha leva cera de escaravelho de bronze. Traga três, e encho um frasco para você também. Solta até ferrugem velha.", en: "See how the city shines? That is me. The Hush comes in through dark streets first. The oil that never fails takes wax from bronze scarabs. Bring me three, and I will fill a flask for you too. It loosens even old rust." },
    waiting: { pt: "Três ceras. Bata neles com terra ou gelo: ferro só escorrega.", en: "Three lumps of wax. Hit them with earth or ice: iron just slides off." },
    thanks: { pt: "Perfeito. Este frasco é seu. Dizem por aí que eu nunca perdi uma rua. Conte as lanternas: noventa e nove. Eu digo cem. Ninguém nunca contou, e eu não corrijo.", en: "Perfect. This flask is yours. They say around here that I never lost a street. Count the lamps: ninety-nine. I say a hundred. Nobody ever counted, and I do not correct them." },
    reward: { gold: 220, xp: 320, items: { strong_health_potion: 2 } },
  },
  {
    id: "quiet_road", giver: "nadir", level: 10,
    title: { pt: "Estrada sem Sustos", en: "A Road without Scares" },
    items: { harpy_plume: 3 },
    hint: { pt: "Harpias das Dunas, no deserto em volta de Miragem", en: "Dune Harpies, in the desert around Mirage" },
    offer: { pt: "As harpias aprenderam a cortar as cordas dos meus camelos. Antes levavam a carga. Agora levam quem vai em cima. Três plumas, para eu pendurar na frente: elas não chegam perto do cheiro das irmãs mortas.", en: "The harpies have learned to cut the ropes of my camels. They used to take the load. Now they take whoever is on top. Three plumes, for me to hang at the front: they stay away from the smell of dead sisters." },
    waiting: { pt: "Três plumas. Elas atiram de longe, então chegue rápido.", en: "Three plumes. They shoot from afar, so close in quickly." },
    thanks: { pt: "Funcionou. Elas seguem a caravana de longe e choram a noite toda, igualzinho a gente. Os camelos se acostumaram. Eu ainda não.", en: "It worked. They follow the caravan from afar and weep all night, just like people. The camels got used to it. I have not, yet." },
    reward: { gold: 260, xp: 360, items: { strong_mana_potion: 2 } },
  },
  // The four halls under the isles.
  {
    id: "honey_debt", giver: "tilda", level: 9,
    title: { pt: "O Mel que Lembra", en: "The Honey That Remembers" },
    items: { sleeping_wax: 4, queen_honey: 1 },
    hint: { pt: "Soldados de Cera e a Rainha Ouro, na Colmeia Dourada: a escada fica no canto noroeste da Floresta dos Lobos", en: "Wax Soldiers and Queen Gold, in the Golden Hive: the stairs are in the north-west corner of the Wolf Forest" },
    offer: { pt: "Meu bolo de mel não tem mais gosto de nada. A receita é a mesma, então o problema sou eu. Embaixo da floresta tem uma colmeia que guarda o que as pessoas contaram com a boca cheia. Quatro ceras e um pote da rainha. Eu contei uma coisa lá, menina, e queria ouvir de novo.", en: "My honey cake no longer tastes of anything. The recipe is the same, so the trouble is me. Under the forest there is a hive that keeps what people told with their mouths full. Four lumps of wax and a jar from the queen. I told it something as a girl, and I would like to hear it again." },
    waiting: { pt: "Quatro ceras e um pote. Leve fogo. E não conte nada a elas que queira guardar só para você.", en: "Four lumps of wax and one jar. Take fire. And tell them nothing that you want to keep to yourself." },
    thanks: { pt: "Era a voz da minha irmã. Eu não lembrava que tinha uma irmã. Sente aí. Hoje o bolo sai com gosto de alguma coisa, nem que seja de sal.", en: "It was my sister's voice. I did not remember having a sister. Sit down. Today the cake will taste of something, even if it is salt." },
    reward: { gold: 260, xp: 340, items: { strong_health_potion: 2 } },
  },
  {
    id: "deep_wishes", giver: "omar", level: 12,
    title: { pt: "Desejos sem Troco", en: "Wishes without Change" },
    items: { well_wish: 5, sluice_key: 1 },
    hint: { pt: "Afogados, Enguias e a Zeladora, na Cisterna dos Espelhos: a escada fica no Oásis Verde", en: "The Drowned, the Eels and the Keeper, in the Cistern of Mirrors: the stairs are in the Green Oasis" },
    offer: { pt: "Durante cem anos jogaram moedas no poço do oásis, e cada uma levou um pedido. A cisterna guardou todos e não atendeu nenhum. Traga cinco que ninguém gastou e o volante da comporta. Quero catalogar o que esta cidade queria antes de aprender a querer pouco.", en: "For a hundred years people threw coins into the oasis well, and each one took a wish along. The cistern kept them all and granted none. Bring me five that nobody spent, and the sluice wheel. I want to catalogue what this city wanted before it learned to want little." },
    waiting: { pt: "Cinco moedas e o volante. Bata na Zeladora com raio: na água, ele chega antes de você.", en: "Five coins and the wheel. Strike the Keeper with lightning: in water, it gets there before you do." },
    thanks: { pt: "Quatro pediam chuva. A quinta pedia que o Omar parasse de ler à mesa. É a letra da minha mulher. Fique com a paga. Eu vou jantar sem livro.", en: "Four asked for rain. The fifth asked that Omar would stop reading at the table. It is my wife's hand. Take your pay. I am going to have dinner without a book." },
    reward: { gold: 620, xp: 620, items: { strong_health_potion: 2, strong_mana_potion: 2 } },
  },
  {
    id: "second_sun", giver: "borin", level: 18,
    title: { pt: "Aço de Sol", en: "Sun Steel" },
    items: { sun_drop: 6, core_tooth: 1 },
    hint: { pt: "Bolhas de Magma, Ferreiros das Cinzas e o Verme do Núcleo, nas Veias de Magma: a escada fica na Cratera", en: "Magma Bubbles, Smiths of Cinders and the Worm of the Core, in the Veins of Magma: the stairs are in the Crater" },
    offer: { pt: "Meu mestre dizia que o último bom aço seria batido em cima do sol. Eu achava que era jeito de falar. Aí o sol caiu na Cratera e continuou descendo. Seis gotas dele e um dente do bicho que comeu o resto. Se alguém lá embaixo estiver martelando, pergunte quem ensinou.", en: "My master used to say that the last good steel would be struck upon the sun. I took it for a manner of speaking. Then the sun fell into the Crater and went on falling. Six drops of it, and a tooth of the beast that ate the rest. If anybody is hammering down there, ask who taught them." },
    waiting: { pt: "Seis gotas e um dente. Gelo na arma, água na bota.", en: "Six drops and a tooth. Ice on the weapon, water in the boot." },
    thanks: { pt: "Estavam martelando, não estavam? No meu ritmo. Então ele desceu mesmo. Não me conte se ele tinha rosto. Este aço é seu. Eu bati no compasso dele, e pela primeira vez não errei.", en: "They were hammering, were they not? In my rhythm. So he did go down. Do not tell me whether he had a face. This steel is yours. I struck it to his beat, and for once I did not miss." },
    reward: { gold: 2200, xp: 1500, items: { great_health_potion: 2 }, materials: { crest: 3 } },
  },
  {
    id: "cut_rope", giver: "iris", level: 25,
    title: { pt: "Quem Soltou a Corda", en: "Who Let Go of the Rope" },
    items: { diver_rope: 5, bottom_gaze: 1 },
    hint: { pt: "Mergulhadores Esquecidos e o Fundo, na Fossa sem Fundo: a escada fica no Cemitério de Navios", en: "Forgotten Divers and the Bottom, in the Bottomless Trench: the stairs are in the Graveyard of Ships" },
    offer: { pt: "Quando o mar foi embora, cinco homens estavam embaixo, cada um numa corda. Eu segurava uma delas. Dizem que as cordas arrebentaram. Traga as cinco pontas: corda arrebentada desfia, corda cortada não. E traga o que o Fundo viu. Eu tinha dezenove anos. Ainda tenho.", en: "When the sea left, five men were below, each on a rope. I was holding one of them. They say the ropes snapped. Bring me the five ends: a snapped rope frays, a cut one does not. And bring me what the Bottom saw. I was nineteen. I still am." },
    waiting: { pt: "Cinco pontas e um olhar. Não siga nenhuma luz lá embaixo. Nenhuma é janela.", en: "Five ends and one gaze. Follow no light down there. None of them is a window." },
    thanks: { pt: "Quatro desfiadas. Uma lisa. Obrigada por não perguntar qual. Eu precisava que mais alguém tivesse visto. Agora somos dois, e mesmo assim pesa igual.", en: "Four frayed. One clean. Thank you for not asking which. I needed somebody else to have seen it. Now we are two, and it weighs the same." },
    reward: { gold: 4200, xp: 3200, items: { great_health_potion: 4, great_mana_potion: 4 }, materials: { crest: 4 } },
  },
  // The fifth isle, as told by the first of them who came back.
  {
    id: "names_in_amber", giver: "varga", level: 26,
    title: { pt: "Presos no Meio da Frase", en: "Caught in Mid-sentence" },
    items: { amber_name: 6 },
    hint: { pt: "Ursos em Âmbar e Golens de Seiva, no Bosque de Âmbar, na Quinta Ilha", en: "Bears in Amber and Sap Golems, in the Amber Wood, on the Fifth Isle" },
    offer: { pt: "Quatrocentos e doze. Eu contei hoje e deu um. No dia em que riscaram a ilha, muita gente correu para o bosque, e a mata chorou em cima deles. Dentro do âmbar ainda tem nome. Seis já são uma rua. Uma rua já é um começo.", en: "Four hundred and twelve. I counted today and got one. On the day they struck the isle out, many ran to the wood, and the trees wept over them. There are still names inside the amber. Six make a street already. A street is a beginning." },
    waiting: { pt: "Seis nomes. Fogo solta a seiva. Vá devagar, tem gente dentro.", en: "Six names. Fire loosens the sap. Go easy, there are people inside." },
    thanks: { pt: "Dagna. Os dois Orrik. A parteira. Leia os outros em voz alta para mim, eu não consigo. ... Pronto. Sete. Não fique com essa cara: chorar também estava faltando aqui.", en: "Dagna. Both Orriks. The midwife. Read the others out to me, I cannot. ... There. Seven. Do not make that face: weeping was missing here, too." },
    reward: { gold: 3800, xp: 3400, items: { great_health_potion: 3 }, materials: { crest: 3 } },
  },
  {
    id: "laid_tables", giver: "varga", level: 27, after: "names_in_amber",
    title: { pt: "As Casas Voltaram Primeiro", en: "The Houses Came Back First" },
    items: { door_nail: 4, good_afternoon: 6 },
    hint: { pt: "Casas Famintas e Moradores Vazios, na Vila dos 412", en: "Hungry Houses and Empty Villagers, in the Village of the 412" },
    offer: { pt: "A minha casa voltou sem ninguém e com fome. Não a culpo. Eu também comeria alguém para ter barulho na cozinha. Quatro pregos das portas, para elas ficarem quietas, e seis cumprimentos dos que andam vazios pela rua. É o que sobrou deles: a educação.", en: "My house came back with nobody in it, and hungry. I do not blame it. I too would eat somebody to have noise in the kitchen. Four nails from the doors, so that they stay still, and six greetings from those who walk the street empty. It is what is left of them: their manners." },
    waiting: { pt: "Quatro pregos, seis cumprimentos. Se alguém disser boa tarde, responda. Mesmo batendo.", en: "Four nails, six greetings. If anybody says good afternoon, answer. Even while you hit them." },
    thanks: { pt: "Ontem um deles parou no meio do aceno e perguntou que dia era. Eu disse. Ele sentou na calçada e ficou. É o primeiro que fica. Pegue isto. Era do dote de alguém, e ela disse que sim.", en: "Yesterday one of them stopped in the middle of a wave and asked what day it was. I told him. He sat down on the kerb and stayed. He is the first who stays. Take this. It was somebody's dowry, and she said yes." },
    reward: { gold: 5200, xp: 4400, items: { great_health_potion: 4, great_mana_potion: 4 }, materials: { crest: 4 } },
  },
  {
    id: "last_line", giver: "varga", level: 29, after: "laid_tables",
    title: { pt: "Quem Segura a Régua", en: "Who Holds the Ruler" },
    items: { back_bone: 4, broken_ruler: 6 },
    hint: { pt: "Colossos, nas Costelas da Ilha, e Aqueles que Riscam, na Beira do Mundo", en: "Colossi, on the Isle's Ribs, and the Ones Who Strike Out, at the Brink" },
    offer: { pt: "Alguém carregava esta ilha nas costas. Alguém passou a régua por cima. Quero quatro ossos do primeiro, para fazer um alicerce, e seis réguas quebradas dos que ainda riscam. Não quero saber por quê. Já me explicaram por quê, com muita calma, da outra vez.", en: "Somebody carried this isle on their back. Somebody ran a ruler across it. I want four bones of the first, to lay a foundation, and six broken rulers of those who still strike things out. I do not want to know why. They explained why to me, very calmly, the last time." },
    waiting: { pt: "Quatro ossos, seis réguas. Se um deles souber o seu nome, não confirme.", en: "Four bones, six rulers. If one of them knows your name, do not confirm it." },
    thanks: { pt: "Sente o chão? Parou de tremer. Escrevi seu nome na pedra de baixo, a que ninguém lê. Se um dia riscarem você, comece por aqui: esta ilha se lembra.", en: "Do you feel the ground? It stopped shaking. I wrote your name on the lowest stone, the one that nobody reads. If they ever strike you out, begin here: this isle remembers." },
    reward: { gold: 9000, xp: 6500, items: { great_health_potion: 6, great_mana_potion: 6 }, materials: { crest: 8 } },
  },
  // Two for each realm, told by whoever keeps its port (content/realms.ts).
  ...REALMS.flatMap(({ from, elder, quests }) => quests.map((quest, i): QuestDef => {
    const level = from + (i ? 9 : 6);
    const both = ([pt, en]: readonly [string, string]): Text => ({ pt, en });
    return { id: quest.id, giver: elder.id as NpcId, level: Math.min(MAX_LEVEL, level), ...(i ? { after: quests[0].id } : {}), title: both(quest.title), items: Object.fromEntries(quest.items.map(({ id, need }) => [id, need])), hint: both(quest.hint), offer: both(quest.offer), waiting: both(quest.waiting), thanks: both(quest.thanks),
      reward: { gold: level * (i ? 320 : 180), xp: Math.round((payAt(level) * (i ? 4 : 2.4)) / 10) * 10, items: { [potionFor(level, "health")]: i ? 6 : 4, [potionFor(level, "mana")]: i ? 6 : 4 }, materials: { crest: (i ? 5 : 3) + Math.floor(level / 25) } } };
  })),
  // Three spells that gold does not buy.
  {
    id: "last_egg", giver: "greta", level: 14,
    title: { pt: "O Último Ovo", en: "The Last Egg" },
    items: { hound_ember: 6, dragon_breath: 1 },
    hint: { pt: "Cães de Cinza, nas Terras de Cinza, e o Dragão, no Covil", en: "Ash Hounds, in the Ashlands, and the Dragon, in the Lair" },
    offer: { pt: "Isto não é pedra: é um ovo. Tirei do ninho há trinta anos, por um preço que hoje me dá vergonha. A mãe procurou por onze dias. Está frio desde então. Seis brasas de cão de cinza para o ninho, e um sopro de dragão para acordar. Sim, daquele dragão. Eu sei o que estou pedindo.", en: "This is no stone: it is an egg. I took it from the nest thirty years ago, for a price I am ashamed of today. The mother searched for eleven days. It has been cold ever since. Six embers of ash hounds for the nest, and one dragon's breath to wake it. Yes, that dragon. I know what I am asking." },
    waiting: { pt: "Seis brasas e um sopro. Contra o dragão, gelo na arma e sangue frio: não fique na frente dele.", en: "Six embers and one breath. Against the dragon, ice on the weapon and a cool head: do not stand before it." },
    thanks: { pt: "Rachou. Ele cheirou o frasco com o sopro da mãe, depois cheirou a sua mão. Entendeu as duas coisas, eu acho. Mesmo assim ficou. Chame pelo nome quando não houver saída: Draco. E mereça.", en: "It cracked. It smelled the flask with its mother's breath, then it smelled your hand. It understood both, I think. It stayed all the same. Call it by its name when there is no way out: Draco. And deserve it." },
    reward: { gold: 1500, xp: 1200, art: "legend_draco" },
  },
  {
    id: "leviathan", giver: "brisa", level: 20,
    title: { pt: "A Mesa Posta", en: "The Laid Table" },
    items: { leviathan_scale: 5, drowned_song: 2 },
    hint: { pt: "Serpentes da Maré e Sinos Afogados, no Recife Seco, na Ilha Partida", en: "Tide Serpents and Drowned Bells, in the Dry Reef, on the Broken Isle" },
    offer: { pt: "O barco com a mesa posta era da minha mãe. O que a levou não foi tempestade: foi o Leviatã. Ele atende a quem canta a canção dos afogados vestindo as escamas dos filhos dele. Cinco escamas, duas canções. Passei vinte anos querendo matar aquilo. Agora só quero olhar para ele e perguntar se foi rápido.", en: "The boat with the laid table was my mother's. What took her was no storm: it was the Leviathan. It answers whoever sings the song of the drowned wearing the scales of its children. Five scales, two songs. I spent twenty years wanting to kill it. Now I only want to look at it and ask whether it was quick." },
    waiting: { pt: "Cinco escamas e duas canções. Os sinos roubam a voz: bata antes de falar.", en: "Five scales and two songs. The bells steal voices: strike before you speak." },
    thanks: { pt: "Ele veio. Viu as escamas em mim e soube de quem eram. Ficamos os dois ali, cada um com os seus mortos. Depois abaixou a cabeça. O favor é seu, você pagou por ele: chame Leviatã, e o mar passa.", en: "It came. It saw the scales on me and knew whose they were. We stayed there, the two of us, each with our own dead. Then it lowered its head. The favour is yours, you paid for it: call Leviathan, and the sea will pass." },
    reward: { gold: 4000, xp: 3000, art: "legend_leviathan" },
  },
  {
    id: "stopped_hour", giver: "elias", level: 25,
    title: { pt: "A Hora Parada", en: "The Stopped Hour" },
    items: { still_second: 4, other_face: 4 },
    hint: { pt: "Ampulhetas Vivas e Gêmeos do Espelho, no Jardim de Vidro", en: "Living Hourglasses and Mirror Twins, in the Glass Garden" },
    offer: { pt: "Vendo magias caras, e guardo uma que não vendo. Ela para o tempo. Usei uma vez, para ficar mais um pouco ao lado de uma cama. Ganhei cinco segundos e envelheci nove anos. Traga quatro segundos parados, e quatro faces de espelho para eles não saberem de quem são. Aí ela é sua, sem o preço que eu paguei.", en: "I sell dear spells, and keep one that I do not sell. It stops time. I used it once, to stay a little longer beside a bed. I gained five seconds and grew nine years older. Bring me four still seconds, and four faces from a mirror so that they do not know whose they are. Then it is yours, without the price I paid." },
    waiting: { pt: "Quatro segundos, quatro faces. No Jardim, não confie em nada que se mexa igual a você.", en: "Four seconds, four faces. In the Garden, trust nothing that moves just like you." },
    thanks: { pt: "Pronto. Diga Eternidade, e o mundo espera. Você vai querer usar numa cama também, um dia. Todo mundo quer. Cinco segundos não bastam. Eu usaria de novo.", en: "There. Say Eternity, and the world waits. You will want to use it beside a bed too, some day. Everybody does. Five seconds are not enough. I would do it again." },
    reward: { gold: 9000, xp: 6000, art: "legend_eternity" },
  },
];

type ShopId = "duarte" | "livia" | "caio" | "dalva" | "tomas" | "greta" | "joana" | "elias" | "otto" | "aurora" | "jacinto";
/** What people say when they have no work to offer. */
const SMALL_TALK: Record<NpcId, Text> = {
  ildra: { pt: "Oito mestres não têm tempo de ficar na praça. Eu tenho. Eles falam por mim quando alguém está pronto para o modo super: no nível 10, no 25 e no 42.", en: "Eight masters have no time to stand in a square. I have. They speak through me when somebody is ready for the super mode: at level 10, at 25 and at 42." },
  ...(Object.fromEntries(REALMS.map(({ elder }) => [elder.id, { pt: elder.talk[0], en: elder.talk[1] }])) as Record<ElderId, Text>),
  maren: { pt: "Descanse na fonte antes de sair. O chá já está servido. Está sempre.", en: "Rest at the fountain before you leave. The tea is poured already. It always is." },
  tilda: { pt: "Coma. Quem luta de barriga vazia luta com pressa, e quem tem pressa não volta.", en: "Eat. Whoever fights on an empty stomach fights in a hurry, and those in a hurry do not come back." },
  ines: { pt: "Cada criatura tem um elemento que a machuca mais. Está no Bestiário. Se um dia faltar uma página, me avise: eu não vou notar.", en: "Every creature has an element that hurts it more. It is in the Bestiary. If a page is ever missing, tell me: I will not notice." },
  rurik: { pt: "Sul, floresta. Leste, mina. Norte, orcs. O nome dela é Lia. Eu digo alto toda manhã, para o caso.", en: "South, forest. East, mine. North, orcs. Her name is Lia. I say it aloud every morning, just in case." },
  borin: { pt: "Bom aço não tem pressa. Quem tem é quem encomenda.", en: "Good steel is never in a hurry. The ones who order it are." },
  sela: { pt: "As pessoas me contam tudo aqui. Acham que um pântano guarda segredo. Guarda. O problema é que devolve.", en: "People tell me everything here. They think a swamp keeps secrets. It does. The trouble is that it gives them back." },
  aldemar: { pt: "Reinei quarenta anos. Morto, já faz duzentos. Como morto, cometi menos erros.", en: "I reigned for forty years. I have been dead for two hundred. As a dead man I have made fewer mistakes." },
  nadir: { pt: "Meu barco liga Miragem ao resto do que sobrou. Diga \"navegar\" e para onde.", en: "My boat joins Mirage to the rest of what is left. Say \"sail\" and where to." },
  brisa: { pt: "O mar aqui ainda é mar. Diga \"navegar para Miragem\", se tiver com que pagar. E se vir um barco com a mesa posta, não suba. Só me avise.", en: "The sea here is still a sea. Say \"sail to Mirage\", if you can pay. And if you see a boat with its table set, do not board it. Just tell me." },
  olavo: { pt: "Leste é gelo, depois templo, depois fogo. Volte antes de esquecer por que veio.", en: "East is ice, then temple, then fire. Come back before you forget why you came." },
  iris: { pt: "Tenho dezenove anos. Enterrei meu marido na primavera, aos oitenta e um. Casamos com a mesma idade.", en: "I am nineteen. I buried my husband in the spring, at eighty-one. We were the same age when we married." },
  varga: { pt: "Nasci aqui. Depois não nasci em lugar nenhum. Agora nasci aqui de novo, e a casa está vazia. Ande devagar: tem lugar que ainda não acabou de voltar.", en: "I was born here. Then I was born nowhere. Now I was born here again, and the house is empty. Walk slowly: some places have not finished coming back." },
  menina: { pt: "Você é novo aqui! Quem esqueceu você? Eu sei o nome de todo mundo desta vila. O meu? ... Eu sabia. Se você achar, me conta?", en: "You are new here! Who forgot you? I know the name of everybody in this village. Mine? ... I used to know. If you find it, will you tell me?" },
  zara: { pt: "Cem lanternas, uma escada e nenhum ajudante. Quem apaga luz por economia nunca viu o que ela segura.", en: "A hundred lamps, one ladder and no helper. Whoever puts out a light to save oil never saw what it was holding back." },
  nefa: { pt: "Cavo aqui há onze anos e já achei o nome dele duzentas mil vezes. O dele. Nunca achei o de mais ninguém. As portas não se arrombam: cada uma espera alguma coisa feita longe daqui. Encoste nela e leia.", en: "I have been digging here for eleven years and have found his name two hundred thousand times. His. Never anybody else's. The doors cannot be forced: each waits for something done far from here. Walk up to one and read it." },
  omar: { pt: "Pirâmide ao norte, ruínas ao sul. As duas têm uma porta que não se arromba: leia as estantes atrás de mim e depois me conte.", en: "A pyramid to the north, ruins to the south. Both have a door nobody can force: read the shelves behind me, and then tell me about it." },
  salim: { pt: "Tapetes! Quase sem areia! Estava rindo sozinho, não repare. Aqui a gente pega o costume.", en: "Rugs! Almost free of sand! I was laughing by myself, never mind. One picks up the habit out here." },
  ...(Object.fromEntries(Object.entries(SHOPS).map(([id, shop]) => [id, shop.says])) as Record<ShopId, Text>),
};

QUESTS.push(...SURGE_QUESTS);
/** The rite that makes Vita stronger. Only the Elemental hears it: the Curse lives on what it steals, and the healers know the word better already. It takes no material: it takes going, and saying the word where it is heard. */
export const RITE = "second_life";
const OFFERINGS = { rite_wax: 3, rite_light: 3, rite_linen: 3 };
export const RITE_AT = at("lake", 12, 9);
QUESTS.push({
  id: RITE, giver: "aurora", level: 12, branch: "elemental",
  title: { pt: "Rito da Segunda Vida", en: "Rite of the Second Life" },
  items: { ...OFFERINGS, rite_flame: 3 },
  hint: { pt: "Velas do Brejo (Pântano), Lanternas Vivas (Cripta) e Vizires Enfaixados (Ilha de Miragem). Depois, lance Vita 3 vezes ao lado da pedra na ilhota do Lago das Garças", en: "Bog Candles (Swamp), Living Lanterns (Crypt) and Bandaged Viziers (Isle of Mirage). Then cast Vita 3 times beside the stone on the islet of Heron Lake" },
  offer: { pt: "Vita é só a primeira metade de uma palavra. A outra metade ninguém ensina: ela responde, se for chamada do jeito certo. Há uma pedra na ilhota do Lago das Garças onde alguém ainda deixa flores. Leve cera, luz e linho, três de cada, e diga Vita ali, três vezes. A cada vez uma das oferendas queima. Não tenha medo do que a água disser.", en: "Vita is only the first half of a word. Nobody teaches the other half: it answers, if it is called the right way. There is a stone on the islet of Heron Lake where somebody still leaves flowers. Take wax, light and linen, three of each, and say Vita there, three times. Each time one of the offerings burns. Do not be afraid of what the water says." },
  waiting: { pt: "Primeiro as três oferendas, depois a pedra do lago. Fique ao lado dela e lance Vita. Três vezes, sem pressa: a palavra precisa voltar antes de sair de novo.", en: "First the three offerings, then the stone in the lake. Stand beside it and cast Vita. Three times, without haste: the word has to come back before it leaves again." },
  thanks: { pt: "Ela respondeu. Vejo nas suas mãos. Eu ouvi essa palavra uma vez, da pessoa que está debaixo daquela pedra. Use bem. (Vita agora é Vita II: cura 25% mais.)", en: "It answered. I can see it in your hands. I heard that word once, from the person under that stone. Use it well. (Vita is now Vita II: it heals 25% more.)" },
  reward: { gold: 900, xp: 700, vita: true, items: { strong_health_potion: 3 } },
});
const BURNS: Text[] = [
  { pt: "A cera derrete na pedra sem fogo nenhum. A água do lago para.", en: "The wax melts on the stone with no fire at all. The water of the lake goes still." },
  { pt: "A centelha entra na pedra. Alguém, do outro lado, respira.", en: "The spark goes into the stone. Somebody, on the other side, breathes." },
  { pt: "O linho queima verde. E a palavra volta, inteira, na sua voz. Fale com Aurora.", en: "The linen burns green. And the word comes back, whole, in your own voice. Talk to Aurora." },
];
/** Whether only the word is missing. */
export const atRite = (player: PlayerState): boolean => player.progress.story[RITE] === "active" && Object.entries(OFFERINGS).every(([id, need]) => (player.progress.questItems[id] ?? 0) >= need) && (player.progress.questItems.rite_flame ?? 0) < 3;
/** Vita was cast: beside the stone, with the offerings in the bag, it counts. */
export function riteStep(player: PlayerState, lang: Lang): { player: PlayerState; line: string } | null {
  if (!atRite(player) || Math.max(Math.abs(player.x - RITE_AT.x), Math.abs(player.y - RITE_AT.y)) > 1) return null;
  const got = collect(player, "rite_flame", lang);
  return { player: got.player, line: `${BURNS[got.player.progress.questItems.rite_flame - 1][lang]} (${got.player.progress.questItems.rite_flame}/3)` };
}
/** Whether this errand is for this character at all. */
export const isFor = (player: Pick<PlayerState, "branch">, quest: QuestDef): boolean => !quest.branch || quest.branch === player.branch;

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
  return !isFor(player, quest) || player.level < quest.level || (quest.after && story[quest.after] !== "done") ? "locked" : "offer";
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

/** An errand is a hunt, not a round of the neighbours: the numbers written in the list are cut to this much, less so for the first ones. */
export const questChance = (itemId: string, templateId: string): number => { const chance = QUEST_ITEMS[itemId].from?.chance ?? 0; return chance >= 1 ? 1 : chance * (MONSTERS[templateId].level < 6 ? 0.65 : 0.42); };
/** Quest items a defeated monster leaves, only while somebody asked for them. */
export function questDrops(player: PlayerState, templateId: string, lang: Lang, random: () => number = Math.random): { player: PlayerState; lines: string[] } {
  const lines: string[] = [];
  for (const itemId of wantedItems(player)) {
    const from = QUEST_ITEMS[itemId].from;
    if (!from?.monsters.includes(templateId) || random() >= questChance(itemId, templateId)) continue;
    const got = collect(player, itemId, lang);
    player = got.player;
    lines.push(`+1 ${got.line}`);
  }
  return { player, lines };
}

/** A victory in the great state, over anybody. */
export function echoDrop(player: PlayerState, lang: Lang): { player: PlayerState; line: string } | null {
  const id = echoFor(player.branch, player.progress.story);
  return id && wantedItems(player).has(id) ? collect(player, id, lang) : null;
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
  const words = TILE_GRID[y]?.[x] === "stone_door" ? doorWords(player, x, y, lang) : null;
  if (words) return words;
  if (TILE_GRID[y]?.[x] === "stone_door") return lang === "pt" ? "Uma porta de pedra sem fechadura. Alguma coisa neste andar deve abri-la." : "A stone door without a lock. Something on this floor must open it.";
  if (TILE_GRID[y]?.[x] === "gate") {
    return lang === "pt"
      ? "O portão da Fortaleza Orc está trancado. A chave faz parte da história: siga os capítulos no diário."
      : "The gate of the Orc Fortress is locked. The key is part of the story: follow the chapters in the journal.";
  }
  return null;
}

/** The other side is only for whoever has been there. Bosses behind the gate or a dungeon key are no use as contracts for somebody who cannot get in. */
export const canMeet = (player: PlayerState, templateId: string): boolean => (!templateId.startsWith("echo_") || Object.keys(player.progress.kills).some((id) => id.startsWith("echo_"))) && !["bell_ringer", "architect"].includes(templateId) && !lordById(templateId) && (floorsWith(templateId).length === 0 || floorsWith(templateId).some((floor) => BEHIND[floor].every((door) => isSolved(player, door)))) && (templateId !== "bull_king" || isSolved(player, "pyramid")) && (!["orc_warlord", "dragon"].includes(templateId) || hasGateKey(player));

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
      if (receiverOf(quest) === npcId) return [{ quest, status, text: (FATES[quest.id]?.ask ?? BROUGHT[QUESTS.indexOf(quest) % BROUGHT.length])[lang] }];
      return quest.giver === npcId ? [{ quest, status: "active", text: lang === "pt" ? `Leve tudo a ${npcName(receiverOf(quest), lang)}.` : `Take everything to ${npcName(receiverOf(quest), lang)}.` }] : [];
    }
    if (status === "active" && (receiverOf(quest) === npcId || quest.giver === npcId)) return [{ quest, status, text: quest.waiting[lang] }];
    return [];
  }).sort((a, b) => order.indexOf(a.status) - order.indexOf(b.status) || (a.quest.chapter ?? 99) - (b.quest.chapter ?? 99));
}

/** Whoever is no longer there, by what this character decided. */
export const isGone = (player: Pick<PlayerState, "progress">, npcId: NpcId): boolean => fatesMade(player).some(({ option }) => option.gone === npcId);
/** What was decided so far, oldest quest first. */
export function fatesMade(player: Pick<PlayerState, "progress">): { quest: QuestDef; option: FateOption }[] {
  return QUESTS.flatMap((quest) => { const option = FATES[quest.id]?.options.find(({ id }) => id === player.progress.fates?.[quest.id]); return option ? [{ quest, option }] : []; });
}
/** The ways out of a quest that this character can see. */
export const fateOptions = (player: PlayerState, questId: string): FateOption[] => (FATES[questId]?.options ?? []).filter(({ needs }) => !needs || (player.progress.secrets ?? []).includes(needs));
export function smallTalk(npcId: NpcId, lang: Lang, player?: PlayerState): string {
  const said = player ? fatesMade(player).flatMap(({ option }) => (option.talk?.[npcId] ? [option.talk[npcId]!] : [])) : [];
  return (said[said.length - 1] ?? SMALL_TALK[npcId])[lang];
}

/** The errand of the great state that is waiting for this character now, if there is one. */
export const surgeErrand = (player: PlayerState): { quest: QuestDef; status: "offer" | "active" | "ready" } | null => {
  for (const quest of QUESTS) {
    if (!quest.surge || !isFor(player, quest)) continue;
    const status = questStatus(player, quest);
    if (status === "offer" || status === "active" || status === "ready") return { quest, status };
  }
  return null;
};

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
export function gainXp(player: PlayerState, amount: number, lang: Lang, teaches = true): { player: PlayerState; lines: string[] } {
  const taught = teaches ? trainCalling(player, amount) : player;
  let next = { ...taught, xp: player.xp + amount };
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
export const questXp = (quest: QuestDef): number => Math.round((quest.reward.xp * 1.4 * xpPace(quest.level)) / 10) * 10;
export const questGold = (quest: QuestDef): number => Math.round((quest.reward.gold * 1.5) / 10) * 10;

export function rewardText(quest: QuestDef, lang: Lang, player: PlayerState): string {
  const pt = lang === "pt";
  const items = Object.entries(rewardItems(player, quest)).map(([id, qty]) => `${qty}x ${pt ? ITEMS[id].namePt : ITEMS[id].name}`);
  return [`${questGold(quest)}g`, `${questXp(quest)} XP`, ...items, ...(quest.reward.vita ? ["Vita II"] : []), ...(quest.reward.art ? [`${pt ? "Magia" : "Spell"} ${ARTS[quest.reward.art].name}`] : []), ...(quest.surge ? [`${SURGES[quest.branch!].name[lang]} ${quest.surge}/3 (+${Math.round(SURGE_FORCE[quest.surge] * 100)}% ${pt ? "de dano por" : "damage for"} ${SURGE_SECONDS[quest.surge]} s)`] : [])].join(" · ");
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
      player: { ...player, progress: { ...progress, ...(quest.surge ? { follow: quest.id } : {}), story: { ...progress.story, [quest.id]: "active" } } },
      message: pt ? `Missão aceita: ${quest.title.pt}. ${quest.hint.pt}.` : `Quest accepted: ${quest.title.en}. ${quest.hint.en}.`,
    };
  }
  const options = fateOptions(player, quest.id);
  const chosen = options.find(({ id }) => id === action.pick);
  if (status === "ready" && options.length > 0 && !chosen) return fail(`Isto pede uma decisão sua: ${options.map(({ label }, i) => `${i + 1}, ${label.pt}`).join("; ")}.`, `This asks for a decision of yours: ${options.map(({ label }, i) => `${i + 1}, ${label.en}`).join("; ")}.`);
  if (status !== "ready") return fail("Ainda falta alguma coisa para essa missão.", "Something is still missing for that quest.");
  const handed = rewardItems(player, quest);
  for (const [id, qty] of Object.entries(chosen?.items ?? {})) handed[id] = (handed[id] ?? 0) + qty;
  for (const [id, qty] of Object.entries(handed)) {
    if (!canCarry(player, ITEMS[id], qty)) return { ok: false, player, message: overweightMessage(ITEMS[id], qty, player, lang) };
  }
  const questItems = { ...progress.questItems };
  for (const id of Object.keys(quest.items)) delete questItems[id];
  const materials = { ...progress.materials };
  for (const [id, qty] of [...Object.entries(quest.reward.materials ?? {}), ...Object.entries(chosen?.materials ?? {})]) materials[id as MaterialId] = (materials[id as MaterialId] ?? 0) + qty;
  let next: PlayerState = {
    ...player,
    inventory: Object.entries(handed).reduce((bag, [id, qty]) => addInventoryItem(bag, ITEMS[id], qty), player.inventory),
    progress: {
      ...progress,
      materials,
      questItems,
      gathered: progress.gathered.filter((spotId) => !Object.keys(quest.items).some((id) => spotId.startsWith(`${id}_`))),
      story: { ...progress.story, [quest.id]: "done" },
      ...(chosen ? { fates: { ...progress.fates, [quest.id]: chosen.id } } : {}),
    },
  };
  if (quest.reward.art) next = withSpecial(next, quest.reward.art);
  next = addGoldValue(next, questGold(quest) + (chosen?.gold ?? 0));
  const grown = gainXp(next, questXp(quest) + Math.round(((chosen?.xp ?? 0) * xpPace(quest.level)) / 10) * 10, lang);
  const done = pt ? `Missão concluída: ${quest.title.pt}! +${rewardText(quest, lang, player)}.` : `Quest complete: ${quest.title.en}! +${rewardText(quest, lang, player)}.`;
  // The end of the quest is what one came to hear: it goes first, and stays in the journal.
  return { ok: true, player: grown.player, message: [...(chosen ? [chosen.after[lang]] : []), quest.thanks[lang], [done, ...grown.lines].join(" ")].join("\n\n") };
}

// ---------------------------------------------------------------- saves and goals

export function sanitizeStory(source: Partial<ProgressState>): Pick<ProgressState, "story" | "questItems" | "gathered" | "fates"> {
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
  const picked = source.fates && typeof source.fates === "object" ? source.fates : {};
  const fates = Object.fromEntries(Object.entries(FATES).flatMap(([id, { options }]) => (story[id] === "done" && options.some((option) => option.id === picked[id]) ? [[id, picked[id]]] : [])));
  return { story, questItems, gathered, ...(Object.keys(fates).length > 0 ? { fates } : {}) };
}

export interface StoryGoal { quest: string; title: string; detail: string; value: number; max: number; ready: boolean; /** Not open yet. */ later?: boolean }
/** Everything the story asks for now, the most useful first: to deliver, to do, to hear, and the next chapter. */
/** The Bull waits behind a lever that only moves with the oil of another quest. */
const oilFirst = (player: PlayerState, quest: QuestDef): boolean => quest.id === "bull_oath" && player.progress.story.lamp_oil !== "done" && !isSolved(player, "pyramid");
export function storyGoals(player: PlayerState, lang: Lang): StoryGoal[] {
  const pt = lang === "pt";
  const talk = (npc: NpcId) => (pt ? `Fale com ${npcName(npc, lang)}` : `Talk to ${npcName(npc, lang)}`);
  const by = (status: string) => QUESTS.filter((quest) => questStatus(player, quest) === status);
  const within = (quest: QuestDef) => Number(quest.level <= player.level);
  const goals: StoryGoal[] = by("ready").map((quest) => ({ quest: quest.id, title: talk(receiverOf(quest)), detail: `${quest.title[lang]}: ${pt ? "tudo pronto para entregar" : "everything is ready to deliver"}`, value: 0, max: 0, ready: true }));
  for (const quest of by("active").sort((a, b) => within(b) - within(a) || (a.chapter ?? 99) - (b.chapter ?? 99))) {
    const parts = questParts(player, quest, lang);
    goals.push({
      quest: quest.id,
      title: `${quest.title[lang]}: ${parts.filter((part) => part.have < part.need).map((part) => `${part.label} ${part.have}/${part.need}`).join(", ")}`,
      detail: oilFirst(player, quest) ? (pt ? "Uma alavanca da pirâmide está enferrujada. Peça óleo a Zara, em Miragem: ela quer 3 ceras de Escaravelho de Bronze" : "One lever of the pyramid is rusted. Ask Zara, in Mirage, for oil: she wants 3 lumps of Bronze Scarab wax") : quest.id === "bull_oath" && !isSolved(player, "pyramid") ? `${leverClue(player, lang)}. ${pt ? "Alavancas" : "Levers"}: ${leversDown(player).length}/4` : quest.hint[lang],
      value: parts.reduce((sum, part) => sum + part.have, 0),
      max: parts.reduce((sum, part) => sum + part.need, 0),
      ready: false,
    });
  }
  for (const quest of by("offer")) goals.push({ quest: quest.id, title: talk(quest.giver), detail: `${quest.chapter ? `${pt ? "Capítulo" : "Chapter"} ${quest.chapter}: ` : ""}${quest.title[lang]}`, value: 0, max: 0, ready: true });
  const next = QUESTS.find((quest) => quest.chapter && player.progress.story[quest.id] === undefined && quest.level > player.level);
  if (next) goals.push({ quest: next.id, title: pt ? `Chegue ao nível ${next.level}` : `Reach level ${next.level}`, detail: `${pt ? "Capítulo" : "Chapter"} ${next.chapter}: ${next.title[lang]}`, value: player.level, max: next.level, ready: false, later: true });
  // What opens the great state of the calling comes before everything: it is not to be found by chance.
  const surge = surgeErrand(player);
  const at = surge ? goals.findIndex((goal) => goal.quest === surge.quest.id) : -1;
  if (at >= 0 && surge) {
    const [goal] = goals.splice(at, 1);
    const name = SURGES[player.branch].name[lang];
    goals.unshift(surge.status === "active" ? goal : { ...goal, title: `${pt ? "Modo super" : "Super mode"}: ${pt ? "fale com Ildra" : "talk to Ildra"}`, detail: surge.status === "ready" ? (pt ? `Ela está ao lado da fonte. Entregue e receba ${name} ${surge.quest.surge}` : `She stands by the fountain. Deliver, and get ${name} ${surge.quest.surge}`) : pt ? `Ela está ao lado da fonte, na praça da Vila. É a missão de ${name}` : `She stands by the fountain, in the square of the Village. It is the quest of ${name}` });
  }
  return goals;
}
