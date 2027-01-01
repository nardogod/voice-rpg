import { ascends, stemOf } from "../battle/ascend";
import { isleAt } from "../content/atlas";
import { sanitizeGrades, treasureWorth } from "../adventure/grades";
import { MAX_LEVEL } from "../content/config";
import { advanceDaily, dailyPay, dailyText, sanitizeDaily } from "./daily";
import { DEPTHS, LORDS } from "../content/depths";
import { ARTS, MAX_RANK, specialOf } from "../battle/arts";
import { sanitizeSpells } from "../battle/practice";
import { savedTraits } from "./traits";
import { sanitizeAwake } from "./awaken";
import { sanitizeGround } from "./ground";
import { TOMB_BEASTS } from "../content/tombs";
import { REALM_BEASTS, REALM_IDS } from "../content/realms";
import { ECHO_ENTRIES } from "../content/creatures4";
import { sanitizeTales } from "../adventure/lore";
import { sanitizeSecrets } from "../adventure/mysteries";
import { sanitizePortal } from "../adventure/portal";
import { addGoldValue, goldFromStacks, isCoinItem, spendGoldValue } from "./coins";
import { canCarry, overweightMessage, tryAddItem } from "./capacity";
import { CRAFT_IDS, MAX_QUALITY, RECIPES, craftMany, craftableUpgrade, dismantle, makeTool, refine, trainCraft } from "./crafting";
import { HIDE_LEVELS, LINES, LINE_IDS, TIERS, TIER_NEEDS, lineOf, tierOf } from "../content/tiers";
import { ITEMS, MONSTERS } from "../content/data";
import { hasMaterials, spendMaterials } from "./materials";
import { sanitizeBar } from "./barPlan";
import { sanitizeMastery, trainMastery } from "./mastery";
import { sanitizeWear } from "./pieces";
import { sanitizeCallings } from "./calling";
import { makeWings } from "./wings";
import { wingsFor } from "./scribe";
import { ISLES } from "../adventure/home";
import { isCityZone } from "../helpers";
import { sanitizeTrain } from "./training";
import { tradeSkill, trainTrade } from "./gathering";
import { QUESTS, canMeet, questDrops, rewardText, sanitizeStory, storyGoals } from "../adventure/story";
import { pieceFor, potionOf } from "./prizes";
import { putOnGround } from "./ground";
import type { ItemDef, JourneyAction, JourneyTab, Lang, LineId, MaterialId, PlayerState, ProgressState, QuestState } from "../types";

/**
 * The long-term loop: hunt -> materials and gold -> forge -> a deeper zone -> the boss.
 * Contracts say what to hunt next, and the bestiary makes repeated hunts pay off.
 */

interface MaterialInfo { name: string; namePt: string; fromPt: string; from: string }
const RAW_FROM: Record<LineId, (tier: number) => [pt: string, en: string]> = {
  metal: (tier) => (tier === 0 ? ["Veios de ferro, anões e esqueletos", "Iron veins, dwarves and skeletons"] : [`Veios, Mineração ${TIER_NEEDS[tier]}`, `Veins, Mining ${TIER_NEEDS[tier]}`]),
  wood: (tier) => [`Troncos, Lenha ${TIER_NEEDS[tier]}`, `Logs, Woodcutting ${TIER_NEEDS[tier]}`],
  cloth: (tier) => [`Plantas, Colheita ${TIER_NEEDS[tier]}`, `Plants, Harvesting ${TIER_NEEDS[tier]}`],
  leather: (tier) => (tier === 0 ? ["Feras", "Beasts"] : [`Feras de nível ${HIDE_LEVELS[tier]} ou mais, Esfola ${TIER_NEEDS[tier]}`, `Beasts of level ${HIDE_LEVELS[tier]} and up, Skinning ${TIER_NEEDS[tier]}`]),
};
const LADDER = Object.fromEntries(LINE_IDS.flatMap((line) => [
  ...LINES[line].raw.map(({ id, pt, en }, tier) => [id, { name: en, namePt: pt, from: RAW_FROM[line](tier)[1], fromPt: RAW_FROM[line](tier)[0] }]),
  ...LINES[line].made.map(({ id, pt, en }) => [id, { name: en, namePt: pt, from: "Workshop: refining", fromPt: "Oficina: refino" }]),
])) as Partial<Record<MaterialId, MaterialInfo>>;

export const MATERIALS = {
  ...LADDER,
  tusk: { name: "Orc Tusk", namePt: "Presa de Orc", from: "Orcs and Minotaurs", fromPt: "Orcs e Minotauros" },
  silk: { name: "Spider Silk", namePt: "Seda de Aranha", from: "Spiders and Ghouls", fromPt: "Aranhas e Carniçais" },
  crest: { name: "Warlord Crest", namePt: "Brasão do Senhor da Guerra", from: "the Warlord and the Dragon", fromPt: "Senhor da Guerra e Dragão" },
  // One for each AFK dungeon (dungeons.ts), and nothing on the map drops them.
  fang: { name: "Moon Fang", namePt: "Presa Lunar", from: "the Wolf Den, AFK", fromPt: "Toca dos Lobos, só no AFK" },
  core: { name: "Iron Heart", namePt: "Coração de Ferro", from: "the Lost Mine, AFK", fromPt: "Mina Perdida, só no AFK" },
  ash: { name: "Eternal Ash", namePt: "Cinza Eterna", from: "the Forgotten Tomb, AFK", fromPt: "Tumba Esquecida, só no AFK" },
  rune: { name: "War Rune", namePt: "Runa de Guerra", from: "the War Camp, AFK", fromPt: "Acampamento de Guerra, só no AFK" },
  eye: { name: "Widow's Eye", namePt: "Olho da Viúva", from: "the Widow's Nest, AFK", fromPt: "Ninho da Viúva, só no AFK" },
  dust: { name: "Elemental Dust", namePt: "Poeira Elemental", from: "Monsters of level 5 and up", fromPt: "Monstros de nível 5 ou mais" },
  // Trophies, one for each family of monsters (content/trophies.ts).
  claw: { name: "Sharp Claw", namePt: "Garra Afiada", from: "Beasts and winged ones", fromPt: "Feras e alados" },
  venom: { name: "Venom Gland", namePt: "Glândula de Veneno", from: "Snakes, toads and spiders", fromPt: "Cobras, sapos e aranhas" },
  horn: { name: "Broken Horn", namePt: "Chifre Partido", from: "Orcs, trolls and minotaurs", fromPt: "Orcs, trolls e minotauros" },
  gem: { name: "Raw Gem", namePt: "Gema Bruta", from: "Dwarves, golems and lanterns", fromPt: "Anões, golens e lanternas" },
  bone: { name: "Cursed Bone", namePt: "Osso Amaldiçoado", from: "The undead", fromPt: "Mortos-vivos" },
  scale: { name: "Ancient Scale", namePt: "Escama Ancestral", from: "the Dragon Abyss, AFK", fromPt: "Abismo do Dragão, só no AFK" },
} as Record<MaterialId, MaterialInfo>;
const DUNGEON_IDS = ["den", "mine", "tomb", "warcamp", "nest", "abyss"];

/** How often a common creature leaves its material; hides are taken by hand, and a boss always leaves its own. */
export const MATERIAL_CHANCE = 0.33;
export const MATERIAL_DROPS: Record<string, [MaterialId, number]> = {
  rat: ["hide", 1],
  wolf: ["hide", 2],
  dwarf: ["ore", 1],
  dwarf_soldier: ["ore", 2],
  orc: ["tusk", 2],
  giant_spider: ["silk", 2],
  orc_warlord: ["crest", 1],
  snake: ["hide", 1],
  goblin: ["hide", 1],
  troll: ["hide", 2],
  bear: ["hide", 3],
  rotworm: ["ore", 1],
  skeleton: ["ore", 2],
  orc_spearman: ["tusk", 1],
  orc_shaman: ["tusk", 2],
  orc_berserker: ["tusk", 3],
  minotaur: ["tusk", 2],
  cyclops: ["tusk", 4],
  ghoul: ["silk", 1],
  necromancer: ["silk", 5],
  dragon: ["crest", 2],
  mire_toad: ["fiber", 1],
  walking_cap: ["wood", 2],
  vault_bat: ["ore", 1],
  reed_stalker: ["hide", 3],
  bandaged_king: ["silk", 2],
  living_lantern: ["silverore", 1],
  bronze_scarab: ["silverore", 2],
  dune_harpy: ["furhide", 3],
  quarry_golem: ["silverore", 4],
  velvet_vampire: ["silk", 4],
  ember_newt: ["thickhide", 2],
  cinder_bones: ["blackore", 2],
  ash_hound: ["tusk", 4],
  slag_giant: ["blackore", 3],
  rime_weaver: ["silk", 6],
  mute_wraith: ["silk", 7],
  frost_hydra: ["scalehide", 2],
  elder_lantern: ["blackore", 3],
  hollow_priest: ["silk", 9],
  eclipse_lord: ["crest", 4],
  bell_ringer: ["silk", 5],
  architect: ["crest", 2],
  bull_king: ["crest", 1],
  thistle_imp: ["fiber", 1],
  ditch_crab: ["ore", 1],
  gravel_mole: ["hide", 2],
  bog_candle: ["fiber", 3],
  rust_moth: ["silk", 1],
  war_drummer: ["tusk", 3],
  powder_keg: ["oak", 2],
  sand_ray: ["furhide", 3],
  choir_of_teeth: ["silk", 3],
  bridge_ogre: ["tusk", 5],
  coral_knight: ["starore", 2],
  drowned_bell: ["starore", 2],
  tide_serpent: ["scalehide", 3],
  pearl_widow: ["sunfiber", 2],
  glass_stag: ["scalehide", 3],
  mirror_twin: ["sunfiber", 3],
  thorn_gardener: ["amberwood", 3],
  sun_moth: ["sunfiber", 3],
  hourglass: ["voidore", 3],
  void_hound: ["voidhide", 4],
  broken_sentinel: ["voidore", 4],
  star_eater: ["voidfiber", 4],
  last_confessor: ["glasswood", 4],
  nameless_king: ["crest", 6],
  ...Object.fromEntries(LORDS.map(({ id, level }): [string, [MaterialId, number]] => [id, level < 12 ? ["hide", 8] : ["crest", level < 20 ? 2 : 4]])),
  honey_drone: ["silk", 2], wax_soldier: ["ore", 5], royal_larva: ["silk", 2], hive_queen: ["silk", 8], jade_frog: ["furhide", 3], mirror_eel: ["furhide", 3], well_drowned: ["cotton", 4], cistern_keeper: ["crest", 2],
  magma_crab: ["blackore", 3], lava_wisp: ["blackore", 3], cinder_smith: ["blackore", 4], core_worm: ["crest", 3], angler: ["scalehide", 3], abyss_ray: ["scalehide", 3], pressure_diver: ["starore", 3], the_bottom: ["crest", 4],
  storm_ram: ["voidhide", 3], bolt_raptor: ["voidhide", 3], amber_bear: ["voidhide", 4], sap_golem: ["amberwood", 5], empty_villager: ["voidfiber", 4], hungry_house: ["glasswood", 4], marrow_hound: ["voidhide", 4], rib_colossus: ["voidore", 5], eraser: ["voidfiber", 5], unfinished_dragon: ["voidhide", 5],
  // The Necropolis pays in the last two steps of the older ladder.
  ...Object.fromEntries(TOMB_BEASTS.map(({ id, type, level }): [string, [MaterialId, number]] => { const late = level >= 27; return [id, type === "beast" || type === "reptile" ? [late ? "voidhide" : "scalehide", 4] : type === "giant" || type === "vermin" ? [late ? "voidore" : "starore", 4] : [late ? "voidfiber" : "sunfiber", 4]]; })),
  // The realms: hides under the skin of beasts, and the last two steps of the other lines.
  ...Object.fromEntries(REALM_BEASTS.map(({ id, type, level }): [string, [MaterialId, number]] => { const late = level >= 66; return [id, level % 10 === 0 ? ["crest", 3 + Math.floor(level / 20)] : type === "beast" || type === "dragon" || type === "reptile" ? [late ? "stormhide" : "warmhide", 4] : type === "giant" ? [late ? "hushore" : "inkore", 4] : type === "vermin" || type === "undead" ? [late ? "ashfiber" : "veinfiber", 4] : [late ? "glowwood" : "paperwood", 4]]; })),
  // Echoes leave the last step of each line.
  ...Object.fromEntries(ECHO_ENTRIES.map(({ id, type, boss }): [string, [MaterialId, number]] => [id, boss ? ["crest", 6] : type === "beast" || type === "dragon" || type === "reptile" ? ["voidhide", 5] : type === "giant" || type === "undead" ? ["voidore", 5] : type === "vermin" ? ["voidfiber", 5] : ["glasswood", 5]])),
};

/** Level of each monster, weakest first: a character of the same level is a fair match. */
export const MONSTER_LEVEL: Record<string, number> = Object.fromEntries(
  Object.values(MONSTERS)
    .sort((a, b) => a.level - b.level)
    .map((monster) => [monster.id, monster.level]),
);

/** How a monster of this level compares with the character, as a colour. */
export function threatColor(monsterLevel: number, playerLevel: number): string {
  const above = monsterLevel - playerLevel;
  return above >= 2 ? "#ff5a4a" : above > 0 ? "#ff9f43" : above === 0 ? "#ffd84a" : "#7be08a";
}

/** Every piece reaches +5. What belongs to the two highest steps of the ladder goes on to +8. */
export const FORGE_SOFT = 5;
export const MAX_FORGE = 8;
export const FORGE_DEF = 2;
/** Forging a weapon adds attack; forging armour also adds strength, aim or magic. */
export const FORGE_ATK = 3;
export const FORGE_POWER = 3;
export const QUALITY_POWER = 2;
export const forgeCap = (item: ItemDef): number => (tierOf(item) >= 3 ? MAX_FORGE : FORGE_SOFT);
/** What `level` steps are worth: the last three give less each. */
const forgeWorth = (level: number, step: number): number => Math.min(level, FORGE_SOFT) * step + Math.max(0, level - FORGE_SOFT) * (step - 1);

/** Each step asks for refined material of the piece's own line. A humble piece never asks for more than its own step of the ladder. */
const FORGE_COSTS: { gold: number; tier: number; made: number; materials: Partial<Record<MaterialId, number>> }[] = [
  { gold: 20, tier: 0, made: 0, materials: { hide: 6 } },
  { gold: 60, tier: 0, made: 4, materials: {} },
  { gold: 150, tier: 1, made: 4, materials: { tusk: 6 } },
  { gold: 350, tier: 2, made: 4, materials: { silk: 6, horn: 3 } },
  { gold: 800, tier: 3, made: 5, materials: { crest: 2, bone: 4 } },
  { gold: 1600, tier: 3, made: 8, materials: { crest: 3, dust: 10 } },
  { gold: 3000, tier: 4, made: 8, materials: { crest: 5, dust: 16, gem: 8 } },
  { gold: 5000, tier: 4, made: 12, materials: { crest: 8, dust: 24, bone: 12 } },
];

/** Damage against that monster. The third stage also finds more of its loot, and the last one is a mastery. */
export const BESTIARY_STAGES = [
  { kills: 5, bonus: 0.05 },
  { kills: 25, bonus: 0.1 },
  { kills: 75, bonus: 0.2 },
  { kills: 150, bonus: 0.25 },
];
export const STUDIED_LUCK = 1.25;

export const SHOP_ITEMS = [
  "health_potion",
  "mana_potion",
  "torch",
  // The first clothes and tools: nobody is born with them.
  "leather_helmet", "leather_armor", "leather_legs", "leather_boots", "wooden_shield",
  "mage_hat", "mage_robe", "cloth_legs", "cloth_boots", "wooden_buckler",
  "wooden_club", "hand_axe", "axe", "wand_of_decay", "necrotic_rod", "training_bow",
  "steel_helmet",
  "steel_armor",
  "steel_legs",
  "steel_boots",
  "tower_shield",
  "tanned_hood",
  "tanned_coat",
  "tanned_legs",
  "tanned_boots",
  "arcane_hat",
  "arcane_robe",
  "arcane_legs",
  "arcane_boots",
  "steel_sword",
  "elven_bow",
  "iron_sword",
  "short_bow",
  "wild_staff",
];

/** Raised whenever the land is laid out anew: older characters wake up in their city with a dark map. */
export const WORLD_AGE = 2;
export function createProgress(): ProgressState {
  return { world: WORLD_AGE, kills: {}, materials: {}, stored: {}, forge: {}, contract: null, contractsDone: 0, craftXp: 0, quality: {}, story: {}, questItems: {}, gathered: [], dungeons: {}, shards: {} };
}

const count = (value: unknown, max = 1_000_000) => Math.max(0, Math.min(max, Math.floor(Number(value) || 0)));

/** Until December 2026 what one gathered waited in a load. Whoever still had one keeps it. */
function withOldLoad(materials: ProgressState["materials"], load: unknown): ProgressState["materials"] {
  if (!load || typeof load !== "object") return materials;
  const all = { ...materials };
  for (const [id, qty] of Object.entries(load)) if (id in MATERIALS) all[id as MaterialId] = (all[id as MaterialId] ?? 0) + Math.max(0, Math.min(200, Math.floor(Number(qty) || 0)));
  return all;
}

const isReagentName = (id: string): boolean => /^[a-z_]{4,20}$/.test(id);
const names = (raw: unknown, most: number): string[] => (Array.isArray(raw) ? [...new Set(raw.filter((id): id is string => typeof id === "string" && id.length < 40))].slice(0, most) : []);

/** The trail of spells. Whoever mixed styles before goes on with the one they used most. */
function sanitizeArts({ arts, path, ranks, known }: Partial<ProgressState>): Pick<ProgressState, "arts" | "ranks" | "known"> {
  const out: Pick<ProgressState, "arts" | "ranks" | "known"> = {};
  if (Array.isArray(arts) && arts.length > 0) {
    const picks = arts.map((pick) => count(pick, 2));
    const times = [0, 1, 2].map((trail) => picks.filter((pick) => pick === trail).length);
    out.arts = [times.indexOf(Math.max(...times))];
  } else {
    const style = ["fire", "lightning", "ice"].indexOf(path ?? "");
    if (style > 0) out.arts = [style];
  }
  if (Array.isArray(known)) out.known = names(known, 200).filter((id) => id in ARTS);
  if (ranks && typeof ranks === "object") {
    const kept = Object.fromEntries(Object.entries(ranks).filter(([id, rank]) => id in ARTS && count(rank, MAX_RANK) > 1).map(([id, rank]) => [id, count(rank, MAX_RANK)]));
    if (Object.keys(kept).length > 0) out.ranks = kept;
  }
  return out;
}

function sanitizeSpecials({ owned, worn }: Partial<ProgressState>): Pick<ProgressState, "owned" | "worn"> {
  const mine = names(owned, 60).filter((id) => specialOf(id));
  return mine.length > 0 ? { owned: mine, worn: names(worn, 6).filter((id) => mine.includes(id)) } : {};
}

export function sanitizeProgress(raw: unknown): ProgressState {
  const source = (raw && typeof raw === "object" ? raw : {}) as Partial<ProgressState>;
  const pick = (rows: unknown, known: (id: string) => boolean, max?: number) => {
    const out: Record<string, number> = {};
    if (rows && typeof rows === "object") {
      for (const [id, value] of Object.entries(rows)) {
        if (known(id) && count(value, max) > 0) out[id] = count(value, max);
      }
    }
    return out;
  };
  const filled = (key: string, rows: Record<string, number>) => (Object.keys(rows).length > 0 ? { [key]: rows } : {});
  const saved = source.contract;
  const carried = pick(source.materials, (id) => id in MATERIALS);
  const required = count(saved?.required, 20);
  return {
    ...(source.world ? { world: count(source.world, 99) } : {}),
    kills: pick(source.kills, (id) => id in MONSTERS),
    // Before the Depot held materials nothing was at risk: what an old save has starts out safe.
    materials: source.stored ? carried : {},
    stored: source.stored ? pick(source.stored, (id) => id in MATERIALS) : withOldLoad(carried, (source as { haul?: unknown }).haul),
    forge: Object.fromEntries(Object.entries(pick(source.forge, (id) => canForge(ITEMS[id]), MAX_FORGE)).map(([id, level]) => [id, Math.min(level, forgeCap(ITEMS[id]))])),
    contract:
      saved && saved.templateId in MONSTERS && required > 0
        ? { templateId: saved.templateId, required, progress: count(saved.progress, required - 1), ...(saved.elite ? { elite: true } : {}) }
        : null,
    contractsDone: count(source.contractsDone),
    craftXp: count(source.craftXp),
    quality: pick(source.quality, (id) => canForge(ITEMS[id]), MAX_QUALITY),
    ...sanitizeStory(source),
    ...(sanitizePortal(source.portal) ? { portal: sanitizePortal(source.portal)! } : {}),
    ...(sanitizeAwake(source.awake) ? { awake: sanitizeAwake(source.awake) } : {}),
    ...savedTraits(source),
    ...(sanitizeGround(source.ground).length > 0 ? { ground: sanitizeGround(source.ground) } : {}),
    ...(["mirage", "greyport", "lastport", "homeport", ...REALM_IDS.map((id) => `${id}_port`)].includes(source.home ?? "") ? { home: source.home } : {}),
    ...(source.viaAt ? { viaAt: count(source.viaAt, Date.now()) } : {}),
    ...(Array.isArray(source.tales) ? { tales: sanitizeTales(source.tales) } : {}),
    ...(sanitizeSecrets(source.secrets).length > 0 ? { secrets: sanitizeSecrets(source.secrets) } : {}),
    ...(source.autoLoot === true ? { autoLoot: true } : {}),
    ...(source.recallAt ? { recallAt: count(source.recallAt, Date.now()) } : {}),
    ...(["fire", "lightning", "ice"].includes(source.path ?? "") ? { path: source.path } : {}),
    ...sanitizeArts(source),
    ...(sanitizeSpells(source.spells) ? { spells: sanitizeSpells(source.spells) } : {}),
    ...sanitizeSpecials(source),
    ...filled("reagents", pick(source.reagents, isReagentName, 99)),
    ...(source.shielded === true ? { shielded: true } : {}),
    ...(Array.isArray(source.lent) ? { lent: [0, 1, 2].filter((trail) => source.lent!.includes(trail)) } : {}),
    ...filled("breeds", pick(source.breeds, (id) => id === "wolf" || id === "bear", 6)),
    ...(source.first !== undefined ? { first: count(source.first, 99) } : {}),
    ...(source.twinned === true ? { twinned: true } : {}),
    ...(source.stand === true ? { stand: true } : {}),
    ...(source.guard === true ? { guard: true } : {}),
    ...(source.autoMana === false ? { autoMana: false } : {}),
    ...(sanitizeBar(source.bar) ? { bar: sanitizeBar(source.bar) } : {}),
    ...(typeof source.charted === "string" && /^[\w-]{0,2600}$/.test(source.charted) ? { charted: source.charted } : {}),
    ...(source.chartXp ? { chartXp: count(source.chartXp, 10_000_000) } : {}),
    ...(names(source.drawn, 60).length > 0 ? { drawn: names(source.drawn, 60) } : {}),
    ...(names(source.found, 200).length > 0 ? { found: names(source.found, 200) } : {}),
    ...filled("coffers", pick(source.coffers, (id) => /^coffer_[a-z_]+\d?_\d$/.test(id), 9e12)),
    ...(Array.isArray(source.two) && source.two.length > 0 ? { two: [...new Set(source.two.map(String))].filter((id) => ascends(id) && stemOf(id) === id) } : {}),
    ...(source.marks && typeof source.marks === "object" ? { marks: { spent: count(source.marks.spent), seals: count(source.marks.seals, 9999), ...(source.marks.found ? { found: count(source.marks.found, 9999) } : {}) } } : {}),
    ...(source.pieces ? { pieces: count(source.pieces, 9) } : {}),
    ...(typeof source.riddle === "string" ? { riddle: source.riddle.slice(0, 40) } : {}),
    ...(typeof source.lastChest === "string" ? { lastChest: source.lastChest.slice(0, 40) } : {}),
    ...(source.chests ? { chests: count(source.chests, 1_000_000) } : {}),
    ...(source.toil && source.toil.material in MATERIALS && count(source.toil.since, Date.now()) > 0 ? { toil: { material: source.toil.material, since: count(source.toil.since, Date.now()) } } : {}),
    ...(sanitizeTrain(source.train) ? { train: sanitizeTrain(source.train) } : {}),
    ...(ISLES.some(({ id }) => id === source.yardFrom) ? { yardFrom: source.yardFrom } : {}),
    ...filled("trades", pick(source.trades, (id) => ["mining", "woodcutting", "harvesting", "skinning", "hunting"].includes(id), 10_000_000)),
    ...(typeof source.follow === "string" && source.follow.length < 40 ? { follow: source.follow } : {}),
    ...filled("crafts", pick(source.crafts, (id) => (CRAFT_IDS as string[]).includes(id), 10_000_000)),
    ...filled("tools", pick(source.tools, (id) => ["mining", "woodcutting", "harvesting", "skinning"].includes(id), TIERS)),
    ...sanitizeGrades(source.grades, (id) => ["belfry", "maze"].includes(id) || DEPTHS.some((depth) => depth.id === id)),
    dungeons: pick(source.dungeons, (id) => DUNGEON_IDS.includes(id)),
    shards: pick(source.shards, (id) => id in MATERIALS, 1000),
    ...sanitizeMastery(source),
    ...(sanitizeWear(source.wear) ? { wear: sanitizeWear(source.wear) } : {}),
    ...(sanitizeCallings(source.callings) ? { callings: sanitizeCallings(source.callings) } : {}),
    ...(source.wings ? { wings: count(source.wings, 4) } : {}),
    ...sanitizeDaily(source.daily),
    ...(source.afkWins ? { afkWins: count(source.afkWins, 999) } : {}),
    ...(source.ahead && typeof source.ahead === "object" && count(source.ahead.level, 100) > 0 ? { ahead: { level: count(source.ahead.level, 100), at: count(source.ahead.at, 9e15) } } : {}),
    ...(source.rested ? { rested: count(source.rested, 1_000_000) } : {}),
    ...(source.seenAt ? { seenAt: count(source.seenAt, Date.now()) } : {}),
    ...(typeof source.title === "string" && source.title.length < 30 ? { title: source.title } : {}),
  };
}

// ---------------------------------------------------------------- bestiary

export function bestiaryStage(player: PlayerState, templateId: string): number {
  const kills = player.progress.kills[templateId] ?? 0;
  return BESTIARY_STAGES.filter((stage) => kills >= stage.kills).length;
}

/** Loot comes easier from a monster hunted this much. */
export const studiedLuck = (player: PlayerState, templateId: string): number => (bestiaryStage(player, templateId) >= 3 ? STUDIED_LUCK : 1);

export function withBestiaryBonus(player: PlayerState, templateId: string, damage: number): number {
  const stage = bestiaryStage(player, templateId);
  if (stage === 0 || damage <= 0) return damage;
  return damage + Math.max(stage, Math.round(damage * BESTIARY_STAGES[stage - 1].bonus));
}

// ---------------------------------------------------------------- contracts

export interface ContractOffer {
  templateId: string;
  required: number;
  gold: number;
  xp: number;
  material: MaterialId;
  materialQty: number;
  /** Only for a trained hunter: harder, and it pays double and in dust. */
  elite?: boolean;
  /** Experience in Hunting. */
  hunting: number;
  /** Things that come along: potions, and every fifth time a piece for the calling. */
  items: Record<string, number>;
}
/** Every so many finished tasks the Hunt Master adds a piece of gear. */
export const BIG_PRIZE = 5;
/** What the big prize will be for this character, and how many tasks are missing for it. */
export function bigPrize(player: PlayerState): { itemId: string | null; left: number } {
  const done = player.progress.contractsDone;
  return { itemId: pieceFor(player, player.level, Math.floor(done / BIG_PRIZE)), left: BIG_PRIZE - (done % BIG_PRIZE) };
}

export function contractFor(templateId: string, required: number, elite = false, player?: PlayerState): ContractOffer {
  const tpl = MONSTERS[templateId];
  const [material] = MATERIAL_DROPS[templateId];
  const big = player ? bigPrize(player) : null;
  return {
    templateId,
    required,
    ...(elite ? { elite } : {}),
    hunting: Math.round(tpl.level * (tpl.boss ? 6 : 1) * required * (elite ? 24 : 12)),
    gold: 20 + Math.round(((tpl.minGold + tpl.maxGold) / 2) * required * (elite ? 3 : 1.6)),
    xp: Math.round(tpl.xp * required * (elite ? 2.6 : 1.6)),
    items: player ? { [potionOf(player, player.level)]: elite ? 5 : 2, ...(big?.left === 1 && big.itemId ? { [big.itemId]: 1 } : {}) } : {},
    material,
    materialQty: Math.ceil(required / 2) * (elite ? 2 : 1),
  };
}

/** Three offers that change after every finished contract, up to one step above the player. */
export function contractOffers(player: PlayerState): ContractOffer[] {
  const done = player.progress.contractsDone;
  const ids = Object.keys(MONSTER_LEVEL).filter((id) => MONSTER_LEVEL[id] <= player.level + 1 && canMeet(player, id));
  const recent = ids.slice(-5);
  const offers = Array.from({ length: Math.min(3, recent.length) }, (_, i) => {
    const templateId = recent[(done + i) % recent.length];
    return contractFor(templateId, MONSTERS[templateId].boss ? 1 : 4 + ((done + i) % 3), false, player);
  });
  const elite = eliteFor(player, offers.map((offer) => offer.templateId));
  return elite ? [...offers, elite] : offers;
}

/** From this level of Hunting on, the Hunt Master has a fourth task: stronger prey, or a boss. */
export const ELITE_HUNTING = 10;
function eliteFor(player: PlayerState, taken: string[]): ContractOffer | null {
  const { level } = tradeSkill(player, "hunting");
  if (level < ELITE_HUNTING) return null;
  const reach = player.level + 1 + Math.floor(level / 10);
  const prey = Object.keys(MONSTER_LEVEL).filter((id) => MONSTER_LEVEL[id] <= reach && canMeet(player, id) && !taken.includes(id)).slice(-4);
  const templateId = prey[player.progress.contractsDone % prey.length];
  return contractFor(templateId, MONSTERS[templateId].boss ? 1 : 6 + (player.progress.contractsDone % 4), true, player);
}

export function recordKill(
  player: PlayerState,
  templateId: string,
  lang: Lang,
  /** Inside a dungeon the material goes to the chest instead. */
  takeMaterial = true,
  /** A rare one counts as several. */
  worth = 1,
): { player: PlayerState; gold: number; xp: number; lines: string[] } {
  const pt = lang === "pt";
  const progress = player.progress;
  const before = progress.kills[templateId] ?? 0;
  const kills = before + worth;
  const materials = { ...progress.materials };
  const lines: string[] = [];
  let gold = 0;
  let xp = 0;
  const monster = pt ? MONSTERS[templateId].namePt : MONSTERS[templateId].name;
  const give = (id: MaterialId, qty: number) => {
    materials[id] = (materials[id] ?? 0) + qty;
    lines.push(pt ? `+${qty} ${MATERIALS[id].namePt} (material, na bolsa)` : `+${qty} ${MATERIALS[id].name} (material, in the bag)`);
  };
  const drop = MATERIAL_DROPS[templateId];
  if (drop && takeMaterial) give(...drop);

  const stage = [...BESTIARY_STAGES].reverse().find((entry) => entry.kills > before && entry.kills <= kills);
  if (stage) {
    const bonus = Math.round(stage.bonus * 100);
    lines.push(
      pt ? `Bestiário: +${bonus}% de dano contra ${monster}!` : `Bestiary: +${bonus}% damage against ${monster}!`,
    );
    if (stage === BESTIARY_STAGES[2]) lines.push(pt ? `Você conhece os hábitos de ${monster}: 25% mais chance de itens.` : `You know the habits of ${monster}: 25% more chance of loot.`);
    if (stage === BESTIARY_STAGES[3]) lines.push(pt ? `Domínio sobre ${monster}! +1 de ATK, MAG, ARQ e DEF para sempre.` : `Mastery over ${monster}! +1 ATK, MAG, ARQ and DEF for good.`);
  }

  let hunted = 0;
  let prizes: Record<string, number> = {};
  let { contract, contractsDone } = progress;
  if (contract?.templateId === templateId) {
    contract = { ...contract, progress: contract.progress + 1 };
    if (contract.progress >= contract.required) {
      const reward = contractFor(templateId, contract.required, contract.elite, player);
      prizes = reward.items;
      hunted = reward.hunting;
      if (reward.elite) give("dust", 8);
      gold += reward.gold;
      xp += reward.xp;
      lines.push(
        pt
          ? `Tarefa de caça cumprida! +${reward.gold}g, +${reward.xp} XP. O Mestre de Caça tem novas tarefas na vila.`
          : `Hunt task complete! +${reward.gold}g, +${reward.xp} XP. The Hunt Master has new tasks in the village.`,
      );
      give(reward.material, reward.materialQty);
      contract = null;
      contractsDone += 1;
    }
  }
  const found = questDrops({ ...player, progress: { ...progress, kills: { ...progress.kills, [templateId]: kills } } }, templateId, lang);
  lines.push(...found.lines);
  let paid: PlayerState = {
    ...found.player,
    progress: { ...found.player.progress, kills: { ...progress.kills, [templateId]: kills }, materials, contract, contractsDone },
  };
  for (const [id, qty] of Object.entries(prizes)) {
    const got = tryAddItem(paid, ITEMS[id], qty, lang);
    paid = got.taken >= qty ? got.player : putOnGround(got.player, id, qty - got.taken, got.player);
    lines.push(pt ? `Prêmio da caçada: ${qty}x ${ITEMS[id].namePt}.` : `Prize of the hunt: ${qty}x ${ITEMS[id].name}.`);
  }
  const trained = hunted > 0 ? trainTrade(paid, "hunting", hunted, lang) : { player: paid, line: null };
  if (trained.line) lines.push(trained.line);
  const learned = trainMastery(trained.player, MONSTERS[templateId].xp, lang);
  lines.push(...learned.lines);
  const day = advanceDaily(learned.player, { kind: "kill", templateId, mighty: worth > 1 || MONSTERS[templateId].boss === true }, lang);
  lines.push(...day.lines);
  return {
    player: day.player,
    gold,
    xp: xp + day.xp,
    lines,
  };
}

// ---------------------------------------------------------------- forge

export function canForge(item: ItemDef | null | undefined): boolean {
  return Boolean(item && !["ring", "amulet", "coin", "consumable"].includes(item.kind));
}

export function forgeLevel(player: PlayerState, item: ItemDef | null | undefined): number {
  return item ? (player.progress?.forge[item.id] ?? 0) : 0;
}

/** Points that forging and crafting quality add to the attack or defence of a piece. */
export function gearBonus(player: PlayerState, item: ItemDef | null | undefined): number {
  if (!item) return 0;
  return forgeWorth(forgeLevel(player, item), item.kind === "weapon" ? FORGE_ATK : FORGE_DEF) + (player.progress?.quality[item.id] ?? 0);
}

/** Strength, aim or magic a piece of armour gives: its own, plus what the forge and quality add. */
export function gearPower(player: PlayerState, item: ItemDef | null | undefined): number {
  if (!item || item.kind === "weapon") return 0;
  return Math.round((item.power ?? 0) * treasureWorth(player, item.id)) + forgeWorth(forgeLevel(player, item), FORGE_POWER) + (player.progress?.quality[item.id] ?? 0) * QUALITY_POWER;
}

/** Name of the attribute that gear power feeds. */
export function powerName(player: PlayerState): "ATK" | "ARQ" | "MAG" {
  return player.vocation === "knight" ? "ATK" : player.vocation === "archer" ? "ARQ" : "MAG";
}

export function forgeCost(item: ItemDef, level: number): { gold: number; materials: Partial<Record<MaterialId, number>> } | null {
  const step = level < forgeCap(item) ? FORGE_COSTS[level] : undefined;
  if (!step) return null;
  const main = LINES[lineOf(item) ?? "metal"].made[Math.min(step.tier, tierOf(item))].id;
  return { gold: step.gold, materials: step.made > 0 ? { [main]: step.made, ...step.materials } : step.materials };
}

export function forgeBonusText(player: PlayerState, item: ItemDef): string {
  const less = forgeLevel(player, item) >= FORGE_SOFT ? 1 : 0;
  if (item.kind === "weapon") return `+${FORGE_ATK - less} ${player.vocation === "mage" || player.vocation === "healer" ? "MAG" : "ATK"}`;
  return `+${FORGE_DEF - less} DEF +${FORGE_POWER - less} ${powerName(player)}`;
}

export function canAffordForge(player: PlayerState, item: ItemDef): boolean {
  const cost = forgeCost(item, forgeLevel(player, item));
  return Boolean(
    cost &&
      goldFromStacks(player.inventory) >= cost.gold &&
      hasMaterials(player, cost.materials),
  );
}

export function forgedName(player: PlayerState, item: ItemDef, lang: Lang): string {
  const level = forgeLevel(player, item);
  const stars = player.progress.quality[item.id] ?? 0;
  return `${lang === "pt" ? item.namePt : item.name}${level > 0 ? ` +${level}` : ""}${stars > 0 ? ` ${"★".repeat(stars)}` : ""}`;
}

// ---------------------------------------------------------------- shop

/** Every character starts with these in the depot, so they must not be a source of gold. */
let fees: Map<string, number> | null = null;
const HEIRLOOMS = ["wand_of_decay", "necrotic_rod"];

/** What the Merchant pays: little falls, so what does is worth carrying home. Potions are for drinking, and the first wardrobe is for wearing, now that anyone can make it: whoever sells them back gets little. */
export function sellPrice(item: ItemDef): number {
  if (isCoinItem(item)) return 0;
  // What anybody can make is paid by the work it asks for, or the workshop would be a mint.
  fees ??= new Map(RECIPES.map((row) => [row.itemId, row.gold / row.qty]));
  const fee = fees.get(item.id);
  const old = Math.floor(item.value * (/_potion$|^elixir_|^nectar_|^(steel|tanned|arcane)_(boots|legs|helmet|hood|hat|armor|coat|robe)$/.test(item.id) ? 0.15 : 0.4));
  if (fee !== undefined && !HEIRLOOMS.includes(item.id)) return Math.max(1, old, Math.min(Math.floor(item.value * 0.6), Math.floor(fee)));
  return HEIRLOOMS.includes(item.id) ? 10 : Math.max(1, Math.floor(item.value * (/_potion$|^elixir_|^nectar_|^(steel|tanned|arcane)_(boots|legs|helmet|hood|hat|armor|coat|robe)$/.test(item.id) ? 0.15 : 0.6)));
}

/** Worn gear is not in the bag, so everything found there can be sold. */
export function sellableQty(player: PlayerState, item: ItemDef): number {
  if (isCoinItem(item)) return 0;
  return player.inventory.find((entry) => entry.item.id === item.id)?.qty ?? 0;
}

/** Spoils serve for nothing but gold: they lie in a bag of their own and are sold in one go. */
export const isSpoil = (item: ItemDef): boolean => item.kind === "product";
export function spoilsOf(player: PlayerState): { qty: number; gold: number } {
  const all = player.inventory.filter(({ item }) => isSpoil(item));
  return { qty: all.reduce((sum, { qty }) => sum + qty, 0), gold: all.reduce((sum, { item, qty }) => sum + sellPrice(item) * qty, 0) };
}

// ---------------------------------------------------------------- actions

export function applyJourneyAction(
  player: PlayerState,
  action: JourneyAction,
  lang: Lang,
): { ok: boolean; player: PlayerState; message: string } {
  const pt = lang === "pt";
  const fail = (ptMsg: string, enMsg: string) => ({ ok: false, player, message: pt ? ptMsg : enMsg });
  const progress = player.progress;

  if (action.type === "contract_take") {
    if (progress.contract) return fail("Termine ou largue a tarefa atual primeiro.", "Finish or drop your current contract first.");
    const offer = contractOffers(player).find((entry) => entry.templateId === action.templateId);
    if (!offer) return fail("Essa tarefa não está disponível.", "That contract is not available.");
    const monster = MONSTERS[offer.templateId];
    return {
      ok: true,
      player: {
        ...player,
        progress: { ...progress, contract: { templateId: offer.templateId, required: offer.required, progress: 0, ...(offer.elite ? { elite: true } : {}) } },
      },
      message: pt
        ? `Tarefa aceita: derrote ${offer.required}x ${monster.namePt}.`
        : `Contract accepted: defeat ${offer.required}x ${monster.name}.`,
    };
  }
  if (action.type === "contract_drop") {
    if (!progress.contract) return fail("Você não tem contrato ativo.", "You have no active contract.");
    return {
      ok: true,
      player: { ...player, progress: { ...progress, contract: null } },
      message: pt ? "Contrato abandonado." : "Contract dropped.",
    };
  }

  if (action.type === "sell_spoils") {
    const { qty, gold } = spoilsOf(player);
    if (qty === 0) return fail("Você não tem espólios para vender.", "You have no spoils to sell.");
    const paid = addGoldValue({ ...player, inventory: player.inventory.filter(({ item }) => !isSpoil(item)) }, gold);
    return { ok: true, player: paid, message: pt ? `Vendeu ${qty} ${qty === 1 ? "espólio" : "espólios"} por ${gold}g.` : `Sold ${qty} ${qty === 1 ? "spoil" : "spoils"} for ${gold}g.` };
  }
  if (action.type === "craft") return craftMany(player, action.itemId, action.times ?? 1, lang);
  if (action.type === "refine") return refine(player, action.material ?? null, action.all === true, lang);
  if (action.type === "tool") return makeTool(player, action.trade, lang);
  if (action.type === "wings") return makeWings(player, wingsFor(player), isCityZone(player.x, player.y), lang);
  if (action.type === "dismantle") return dismantle(player, action.itemId, lang);

  const item = ITEMS[action.itemId];
  if (!item) return fail("Item desconhecido.", "Unknown item.");
  const name = pt ? item.namePt : item.name;

  if (action.type === "forge") {
    const owned = player.inventory.some((entry) => entry.item.id === item.id) || Object.values(player.equipment).some((entry) => entry?.id === item.id);
    if (!owned || !canForge(item)) return fail(`${name} não pode ser forjado.`, `${name} cannot be forged.`);
    const level = forgeLevel(player, item);
    const cost = forgeCost(item, level);
    if (!cost) return fail(`${name} já está no máximo.`, `${name} is already at the maximum.`);
    if (!canAffordForge(player, item)) return fail(`Faltam materiais ou ouro para ${name} +${level + 1}.`, `Not enough materials or gold for ${name} +${level + 1}.`);
    const paid = spendMaterials(spendGoldValue(player, cost.gold)!, cost.materials)!;
    const forged = { ...paid, progress: { ...paid.progress, forge: { ...progress.forge, [item.id]: level + 1 } } };
    const trained = trainCraft(forged, LINES[lineOf(item) ?? "metal"].craft, 10 * (level + 1) ** 2, lang);
    return { ok: true, player: trained.player, message: (pt ? `${name} agora é +${level + 1}!` : `${name} is now +${level + 1}!`) + trained.line };
  }
  if (action.type === "shop_buy") {
    if (!SHOP_ITEMS.includes(item.id)) return fail(`O Mercador não vende ${name}.`, `The Merchant does not sell ${name}.`);
    const paid = spendGoldValue(player, item.value);
    if (!paid) return fail(`Ouro insuficiente: ${name} custa ${item.value}g.`, `Not enough gold: ${name} costs ${item.value}g.`);
    if (!canCarry(paid, item, 1)) return { ok: false, player, message: overweightMessage(item, 1, paid, lang) };
    const has = paid.inventory.some((entry) => entry.item.id === item.id);
    const inventory = has
      ? paid.inventory.map((entry) => (entry.item.id === item.id ? { ...entry, qty: entry.qty + 1 } : entry))
      : [...paid.inventory, { item, qty: 1 }];
    return {
      ok: true,
      player: { ...paid, inventory },
      message: pt ? `Comprou ${name} por ${item.value}g.` : `Bought ${name} for ${item.value}g.`,
    };
  }
  if (sellableQty(player, item) <= 0) return fail(`Você não tem ${name} livre para vender.`, `You have no spare ${name} to sell.`);
  const sold = action.type === "shop_sell" && action.all ? sellableQty(player, item) : 1;
  const price = sellPrice(item) * sold;
  const inventory = player.inventory
    .map((entry) => (entry.item.id === item.id ? { ...entry, qty: entry.qty - sold } : entry))
    .filter((entry) => entry.qty > 0);
  return {
    ok: true,
    player: addGoldValue({ ...player, inventory }, price),
    message: pt ? `Vendeu ${name}${sold > 1 ? ` x${sold}` : ""} por ${price}g.` : `Sold ${name}${sold > 1 ? ` x${sold}` : ""} for ${price}g.`,
  };
}

// ---------------------------------------------------------------- next goal

export interface Goal {
  /** The same goal keeps its name while its numbers move. */
  id: string;
  title: string;
  detail: string;
  value: number;
  max: number;
  tab: JourneyTab;
  ready: boolean;
  /** What the arrow on the ground follows for this goal, when there is somewhere to go. */
  follow?: string;
  /** The item that a click on the goal uses. */
  use?: string;
  /** What it pays, in one line. */
  prize?: string;
}

/** Everything worth doing now, the most useful first. There is always at least one. */
export function goalsOf(player: PlayerState, quests: QuestState[], lang: Lang): Goal[] {
  const pt = lang === "pt";
  const nameOf = (item: ItemDef) => (pt ? item.namePt : item.name);
  const { contract } = player.progress;
  const goals: Goal[] = [];
  const upgrade = craftableUpgrade(player);
  if (upgrade) goals.push({ id: "craft", title: `${pt ? "Crie" : "Craft"}: ${nameOf(upgrade)}`, detail: pt ? "É melhor do que o que você usa. Volte à vila." : "It beats what you are wearing. Head back to the village.", value: 0, max: 0, tab: "craft", ready: true });
  const forgeable = Object.values(player.equipment).filter((item): item is ItemDef => canForge(item)).find((item) => canAffordForge(player, item));
  if (forgeable) goals.push({ id: "forge", title: `${pt ? "Forje" : "Forge"} ${nameOf(forgeable)} +${forgeLevel(player, forgeable) + 1}`, detail: pt ? "Você já tem o material. Volte à vila." : "You have the materials. Head back to the village.", value: 0, max: 0, tab: "forge", ready: true });
  const today = player.progress.daily;
  const days = (today?.tasks ?? []).flatMap((task, i): Goal[] => (task.progress >= task.required ? [] : [{ prize: `${dailyPay(player).gold}g · ${dailyPay(player).xp} XP`, id: `daily:${i}`, title: `${pt ? "Hoje" : "Today"}: ${dailyText(task, lang)}${task.required > 1 ? ` ${task.progress}/${task.required}` : ""}`, detail: pt ? "Paga sozinha ao completar. As três dão uma chave de masmorra." : "Pays by itself when done. All three bring a dungeon key.", value: task.progress, max: task.required > 1 ? task.required : 0, tab: "contracts", ready: false }]));
  const story = storyGoals(player, lang).map(({ quest, later, ...goal }): Goal => ({ ...goal, prize: rewardText(QUESTS.find(({ id }) => id === quest)!, lang, player), id: quest, tab: "story", ...(later ? {} : { follow: quest }) }));
  const hunt: Goal[] = [];
  if (contract) {
    const monster = MONSTERS[contract.templateId];
    const pays = contractFor(contract.templateId, contract.required, contract.elite, player);
    hunt.push({ prize: [`${pays.gold}g`, `${pays.xp} XP`, ...Object.entries(pays.items).map(([id, qty]) => `${qty}x ${pt ? ITEMS[id].namePt : ITEMS[id].name}`)].join(" · "), id: "contract", title: `${pt ? "Contrato" : "Contract"}: ${pt ? monster.namePt : monster.name} ${contract.progress}/${contract.required}`, detail: pt ? "Entregue sozinho ao completar." : "Pays by itself when complete.", value: contract.progress, max: contract.required, tab: "contracts", ready: false, follow: "contract" });
  }
  // A task in hand goes before the story, and what is ready to deliver before everything.
  goals.push(...(contract ? [...hunt, ...story] : story));
  // A key in the bag is a promise: right after the first thing to do.
  for (const { item } of player.inventory.filter((entry) => entry.item.visual.shape === "key")) goals.splice(1, 0, { id: item.id, title: `${pt ? "Use a" : "Use the"} ${nameOf(item)}`, detail: pt ? "Clique aqui e vá direto para a masmorra." : "Click here and go straight to the dungeon.", value: 0, max: 0, tab: "items", ready: true, use: item.name });
  for (const quest of quests.filter((entry) => !entry.completed).slice(0, 2)) goals.push({ id: `village:${quest.id}`, title: `${pt ? quest.titlePt : quest.title} ${quest.progress}/${quest.required}`, detail: pt ? "Pegue também um contrato e ganhe em dobro." : "Take a contract too and get paid twice.", value: quest.progress, max: quest.required, tab: "contracts", ready: false });
  // Whoever has outgrown the first isle is told so: there is nothing left there to be afraid of.
  if (player.level >= 13 && isleAt(player.x, player.y) === "vale") {
    const to = player.level < 18 ? { pt: "Miragem", en: "Mirage" } : player.level < 23 ? { pt: "Eclipse", en: "Eclipse" } : { pt: "a Ilha Partida", en: "the Broken Isle" };
    goals.splice(Math.min(1, goals.length), 0, { id: "sail", title: pt ? `O Vale ficou pequeno: vá para ${to.pt}` : `The Vale has grown small: go to ${to.en}`, detail: pt ? "Barco com a Capitã Brisa, a oeste da Vila. Lá os monstros acompanham o seu nível e batem bem mais forte. Leve poções." : "Boat with Captain Brisa, west of the Village. There the monsters keep up with your level and hit much harder. Bring potions.", value: 0, max: 0, tab: "story", ready: true });
  }
  if (!contract) goals.push({ id: "pick", title: pt ? "Escolha um contrato na vila" : "Pick a contract in the village", detail: pt ? "Sempre há uma criatura dando trabalho." : "There is always a creature causing trouble.", value: 0, max: 0, tab: "contracts", ready: true });
  goals.splice(Math.min(2, goals.length), 0, ...days);
  if (player.level < MAX_LEVEL) goals.push({ id: "level", title: `${pt ? "Nível" : "Level"} ${player.level + 1}`, detail: pt ? `Faltam ${player.nextXp - player.xp} XP.` : `${player.nextXp - player.xp} XP to go.`, value: player.xp, max: player.nextXp, tab: "contracts", ready: false });
  return goals;
}
/** How close to done something has to be to call for attention. */
const ALMOST = 0.8;
/** The goal that is nearest to closing, when one is really near: the last blow of a list, the last stretch of a level. */
/** What only waits for a level is not a list to finish. */
export const almostDone = (goals: readonly Goal[]): Goal | null =>
  goals.filter(({ value, max, tab, follow }) => (tab !== "story" || follow !== undefined) && max > 0 && value < max && value > 0 && (value / max >= ALMOST || (max >= 3 && max <= 10 && max - value === 1))).sort((a, b) => b.value / b.max - a.value / a.max)[0] ?? null;
/** The single most useful thing to do now. */
export const nextGoal = (player: PlayerState, quests: QuestState[], lang: Lang): Goal => goalsOf(player, quests, lang)[0];
