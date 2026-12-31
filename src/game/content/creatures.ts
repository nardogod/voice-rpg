import { WILD_LORE, WILD_MONSTERS } from "./creatures2";
import { FAR_LORE, FAR_MONSTERS } from "./creatures3";
import { ECHO_LORE, ECHO_MONSTERS } from "./creatures4";
import { NEW_LANDS_LORE, NEW_LANDS_MONSTERS } from "./creatures5";
import { REALM_LORE, REALM_MONSTERS } from "./creatures6";
import { CAVE_LORDS } from "./caveLords";
import { DEPTHS, LORDS, WORLD_LORDS } from "./depths";
import type { Lang, MonsterDraft, ZoneId } from "../types";

const LORD_KIND: Record<string, CreatureClass> = { wolf: "beast", slag_giant: "giant", thorn_gardener: "humanoid", hourglass: "vermin", last_confessor: "humanoid", star_eater: "beast", cyclops: "giant", bronze_scarab: "vermin", frost_hydra: "reptile", tide_serpent: "reptile" };
const lordHome = (id: string): ZoneId => (CAVE_LORDS.find((lord) => lord.id === id)?.cave ?? DEPTHS.find((depth) => depth.lord.id === id)?.id ?? WORLD_LORDS.find((lord) => lord.id === id)!.place.replace("_land", "_three")) as ZoneId;
/** The lords of the dungeons and of the open world (depths.ts). */
const LORD_MONSTERS: Record<string, MonsterDraft> = Object.fromEntries(LORDS.map((lord) => [lord.id, {
  id: lord.id, name: lord.names[1], namePt: lord.names[0], boss: true, level: lord.level, zone: lordHome(lord.id), wits: lord.wits, weak: lord.weak, resist: lord.resist,
  magic: { pt: lord.magic[0], en: lord.magic[1], element: lord.magic[2] }, maxHp: lord.hp, minAtk: lord.atk[0], maxAtk: lord.atk[1], xp: lord.xp, minGold: lord.gold[0], maxGold: lord.gold[1], bodyColor: lord.colors[0], eyeColor: lord.colors[1],
}]));

/** Creatures added with the Orc Fortress. The first seven live in data.ts. */
export const NEW_MONSTERS: Record<string, MonsterDraft> = {
  ...WILD_MONSTERS,
  ...FAR_MONSTERS,
  ...ECHO_MONSTERS,
  ...NEW_LANDS_MONSTERS,
  ...REALM_MONSTERS,
  ...LORD_MONSTERS,
  snake: {
    id: "snake", name: "Snake", namePt: "Cobra", level: 1, zone: "meadows",
    maxHp: 16, minAtk: 4, maxAtk: 6, xp: 16, minGold: 3, maxGold: 8,
    weak: ["ice"], resist: ["earth"],
    bodyColor: "#6fa03c", eyeColor: "#ffd23f",
  },
  goblin: {
    id: "goblin", name: "Goblin", namePt: "Goblin", level: 2, zone: "forest", wits: ["throw"],
    missile: { pt: "arremessou uma pedra e causou", en: "threw a stone for" },
    maxHp: 38, minAtk: 8, maxAtk: 11, xp: 32, minGold: 10, maxGold: 18,
    weak: ["energy"],
    bodyColor: "#8fae4a", eyeColor: "#ff4d3d",
  },
  troll: {
    id: "troll", name: "Troll", namePt: "Troll", level: 3, zone: "swamp", wits: ["rage"],
    maxHp: 64, minAtk: 11, maxAtk: 15, xp: 46, minGold: 12, maxGold: 20,
    weak: ["fire"], resist: ["earth"],
    bodyColor: "#8a7a5a", eyeColor: "#ffca28",
  },
  bear: {
    id: "bear", name: "Bear", namePt: "Urso", level: 4, zone: "forest", wits: ["rage", "swift"],
    maxHp: 90, minAtk: 14, maxAtk: 18, xp: 64, minGold: 8, maxGold: 14,
    weak: ["fire"], resist: ["ice"],
    bodyColor: "#6b4a34", eyeColor: "#2a1a2e",
  },
  rotworm: {
    id: "rotworm", name: "Rotworm", namePt: "Verme da Terra", level: 4, zone: "caves",
    maxHp: 84, minAtk: 13, maxAtk: 18, xp: 60, minGold: 16, maxGold: 26,
    weak: ["fire"], resist: ["earth"],
    bodyColor: "#b07a78", eyeColor: "#fff6cf",
  },
  skeleton: {
    id: "skeleton", name: "Skeleton", namePt: "Esqueleto", level: 5, zone: "crypt", wits: ["guard"],
    maxHp: 118, minAtk: 17, maxAtk: 23, xp: 80, minGold: 18, maxGold: 28,
    weak: ["fire", "holy"], resist: ["death"],
    bodyColor: "#e4ddc8", eyeColor: "#ff4d3d",
  },
  orc_spearman: {
    id: "orc_spearman", name: "Orc Spearman", namePt: "Orc Lanceiro", level: 6, zone: "warroad", wits: ["throw"],
    missile: { pt: "arremessou a lança e causou", en: "hurled a spear for" },
    maxHp: 158, minAtk: 20, maxAtk: 27, xp: 104, minGold: 24, maxGold: 36,
    weak: ["holy", "death"],
    bodyColor: "#6fa03c", eyeColor: "#ff4d3d",
  },
  ghoul: {
    id: "ghoul", name: "Ghoul", namePt: "Carniçal", level: 7, zone: "crypt", wits: ["venom", "swift"],
    maxHp: 200, minAtk: 23, maxAtk: 30, xp: 148, minGold: 26, maxGold: 42,
    weak: ["fire", "holy"], resist: ["death"],
    bodyColor: "#7d8a78", eyeColor: "#ffd23f",
  },
  orc_shaman: {
    id: "orc_shaman", name: "Orc Shaman", namePt: "Orc Xamã", level: 8, zone: "warroad", wits: ["throw", "guard", "tend"], magic: { pt: "Reza de Guerra", en: "War Prayer", element: "energy" },
    missile: { pt: "lançou uma descarga de energia e causou", en: "cast a bolt of energy for" },
    maxHp: 225, minAtk: 28, maxAtk: 36, xp: 185, minGold: 36, maxGold: 56,
    weak: ["earth"], resist: ["energy", "fire"],
    bodyColor: "#6fa03c", eyeColor: "#8fd0ff",
  },
  minotaur: {
    id: "minotaur", name: "Minotaur", namePt: "Minotauro", level: 8, zone: "desert", wits: ["charge", "swift"],
    maxHp: 240, minAtk: 28, maxAtk: 36, xp: 190, minGold: 40, maxGold: 60,
    weak: ["ice"], resist: ["fire"],
    bodyColor: "#8a5a38", eyeColor: "#ff4d3d",
  },
  orc_berserker: {
    id: "orc_berserker", name: "Orc Berserker", namePt: "Orc Berserker", level: 9, zone: "fortress", wits: ["rage", "charge", "swift"],
    maxHp: 268, minAtk: 31, maxAtk: 40, xp: 215, minGold: 44, maxGold: 66,
    weak: ["holy", "ice"],
    bodyColor: "#7a9a34", eyeColor: "#ff4d3d",
  },
  cyclops: {
    id: "cyclops", name: "Cyclops", namePt: "Ciclope", level: 10, zone: "desert", wits: ["charge", "throw"],
    missile: { pt: "arremessou uma rocha e causou", en: "hurled a boulder for" },
    maxHp: 330, minAtk: 33, maxAtk: 42, xp: 290, minGold: 60, maxGold: 90,
    weak: ["energy"], resist: ["earth"],
    bodyColor: "#c08a62", eyeColor: "#3a86c8",
  },
  necromancer: {
    id: "necromancer", name: "Necromancer", namePt: "Necromante", boss: true, level: 10, zone: "crypt", wits: ["throw", "guard", "venom", "summon"], magic: { pt: "Chamado da Cripta", en: "Call of the Crypt", element: "death" },
    missile: { pt: "lançou um raio sombrio e causou", en: "cast a bolt of shadow for" },
    maxHp: 390, minAtk: 33, maxAtk: 41, xp: 480, minGold: 120, maxGold: 200,
    weak: ["holy", "fire"], resist: ["death", "ice"],
    bodyColor: "#3a2a52", eyeColor: "#b8ff5a",
  },
  bell_ringer: {
    id: "bell_ringer", name: "The Ringer", namePt: "O Sineiro", boss: true, level: 9, zone: "belfry", wits: ["charge", "summon", "freeze"], magic: { pt: "Dobre Fúnebre", en: "Funeral Toll", element: "death" },
    maxHp: 380, minAtk: 27, maxAtk: 34, xp: 560, minGold: 90, maxGold: 140,
    weak: ["holy", "energy"], resist: ["death", "earth"],
    bodyColor: "#5a5468", eyeColor: "#8ff5d0",
  },
  architect: {
    id: "architect", name: "The Architect", namePt: "O Arquiteto", boss: true, level: 13, zone: "maze", wits: ["charge", "summon", "frenzy"], magic: { pt: "Desabamento", en: "Cave-in", element: "earth" },
    maxHp: 2600, minAtk: 40, maxAtk: 50, xp: 2200, minGold: 300, maxGold: 450,
    weak: ["ice", "energy"], resist: ["earth", "fire"],
    bodyColor: "#8a5a38", eyeColor: "#ffd84a",
  },
  dragon: {
    id: "dragon", name: "Dragon", namePt: "Dragão", boss: true, level: 14, zone: "lair", wits: ["charge", "throw", "rage"], magic: { pt: "Baforada", en: "Fire Breath", element: "fire" },
    missile: { pt: "soltou uma baforada de fogo e causou", en: "breathed fire for" },
    maxHp: 790, minAtk: 40, maxAtk: 48, xp: 1800, minGold: 600, maxGold: 900,
    weak: ["ice"], resist: ["fire", "earth"],
    bodyColor: "#3f8a4a", eyeColor: "#ffd23f",
  },
};

export type CreatureClass = "beast" | "reptile" | "vermin" | "humanoid" | "giant" | "undead" | "dragon";
export const CLASS_NAMES: Record<CreatureClass, Record<Lang, string>> = {
  beast: { pt: "Fera", en: "Beast" },
  reptile: { pt: "Réptil", en: "Reptile" },
  vermin: { pt: "Praga", en: "Vermin" },
  humanoid: { pt: "Humanoide", en: "Humanoid" },
  giant: { pt: "Gigante", en: "Giant" },
  undead: { pt: "Morto-vivo", en: "Undead" },
  dragon: { pt: "Dragão", en: "Dragon" },
};

/** The page each creature gets in the bestiary. */
export const LORE: Record<string, { type: CreatureClass; pt: string; en: string }> = {
  ...WILD_LORE,
  ...FAR_LORE,
  ...ECHO_LORE,
  ...NEW_LANDS_LORE,
  ...REALM_LORE,
  ...Object.fromEntries(LORDS.map(({ id, of, lore: [pt, en] }) => [id, { type: LORD_KIND[of] ?? "undead", pt, en }])),
  rat: { type: "beast", pt: "Vive do trigo da vila e foge da luz. Quase sempre anda com outro por perto.", en: "Lives on the village wheat and shuns the light. There is almost always another nearby." },
  snake: { type: "reptile", pt: "Dorme na beira da água. Só ataca quem chega perto demais.", en: "Sleeps at the water's edge. It only strikes whoever comes too close." },
  wolf: { type: "beast", pt: "Caça em matilha: ao lado de outro lobo, morde mais forte.", en: "Hunts in packs: next to another wolf, it bites harder." },
  goblin: { type: "humanoid", pt: "Covarde sozinho, atrevido em bando. Ultimamente anda com moedas orcs no bolso.", en: "Cowardly alone, bold in a gang. Lately its pockets are full of orc coins." },
  troll: { type: "humanoid", pt: "Cobra pedágio de quem cruza o pântano. Ferido, perde a cabeça.", en: "Charges a toll to whoever crosses the swamp. Wound it and it loses its temper." },
  bear: { type: "beast", pt: "Tranquilo até alguém mexer nos cogumelos dele.", en: "Peaceful until somebody touches its mushrooms." },
  rotworm: { type: "vermin", pt: "Cava os túneis que os anões depois juram ter feito.", en: "Digs the tunnels that dwarves later swear they made." },
  dwarf: { type: "humanoid", pt: "Minerador expulso da própria mina. Não quer visita.", en: "A miner driven out of his own mine. He wants no visitors." },
  skeleton: { type: "undead", pt: "Guardas do Rei Aldemar, acordados contra a vontade. O fogo os devolve ao pó.", en: "King Aldemar's guards, woken against their will. Fire returns them to dust." },
  orc_spearman: { type: "humanoid", pt: "Vigia a estrada. Kaitar não basta: a lança chega antes.", en: "Watches the road. Kiting is not enough: the spear gets there first." },
  dwarf_soldier: { type: "humanoid", pt: "Desertor que vende engrenagens para os orcs. Usa escudo e machadinha.", en: "A deserter who sells gears to the orcs. Carries a shield and hatchets." },
  orc: { type: "humanoid", pt: "Força bruta. Quando ergue o machado, use escudo ou atordoe.", en: "Brute strength. When it raises the axe, shield yourself or stun it." },
  ghoul: { type: "undead", pt: "Come o que a cripta esquece. A mordida envenena.", en: "Eats what the crypt forgets. Its bite is poisonous." },
  orc_shaman: { type: "humanoid", pt: "Aprendeu a falar com os mortos, e alguém respondeu.", en: "It learned to speak to the dead, and somebody answered." },
  minotaur: { type: "humanoid", pt: "Construiu um labirinto no deserto e nunca mais achou a saída.", en: "Built a maze in the desert and never found the way out again." },
  orc_berserker: { type: "humanoid", pt: "A guarda de elite da fortaleza. Quanto mais ferido, pior.", en: "The elite guard of the fortress. The more wounded, the worse." },
  giant_spider: { type: "vermin", pt: "Prende na teia quem tenta lutar de longe.", en: "Catches in its web whoever fights from afar." },
  cyclops: { type: "giant", pt: "Enxerga mal de longe, mas acerta uma rocha em qualquer barulho.", en: "Sees poorly from afar, but can hit any noise with a boulder." },
  necromancer: { type: "humanoid", pt: "Prometeu um exército de mortos ao Senhor da Guerra. A cripta foi o adiantamento.", en: "Promised the Warlord an army of the dead. The crypt was the down payment." },
  orc_warlord: { type: "humanoid", pt: "Uniu as tribos com um chifre que não foi feito por orcs.", en: "United the tribes with a horn no orc ever made." },
  bell_ringer: { type: "undead", pt: "Tocou o sino no enterro de Aldemar e ninguém lhe disse que podia parar. Quando ele ergue o martelo, proteja-se.", en: "Rang the bell at Aldemar's burial and nobody told him he could stop. When the hammer goes up, shield yourself." },
  architect: { type: "humanoid", pt: "Desenhou o labirinto do deserto para guardar um tesouro, e se trancou dentro para ninguém roubar o projeto. Persegue quem mais incomoda: deixe que seja o Guardião.", en: "Drew the desert maze to keep a treasure, and shut himself inside so nobody would steal the plans. He goes after whoever bothers him most: let it be the Guardian." },
  dragon: { type: "dragon", pt: "Dormia sob a montanha havia trezentos anos. O chifre de guerra era o despertador.", en: "It slept under the mountain for three hundred years. The war horn was the alarm." },
};
