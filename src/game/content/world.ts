import type { TileType, ZoneId } from "../types";
import { MAP_H, MAP_W, TILE_GRID, TURNED_Y, WORLD_H, at, dice, isWild, turnSpot, zoneAt, type PlaceId } from "./atlas";

/**
 * Who lives in the world and what lies on its ground. The land itself is in atlas.ts and the places
 * drawn by hand in maps.ts.
 */
export * from "./atlas";

export type NpcId = "maren" | "rurik" | "tilda" | "ines" | "borin" | "sela" | "aldemar" | "salim" | "nadir" | "zara" | "omar" | "brisa" | "olavo" | "iris" | "menina";

export interface NpcDef {
  id: NpcId;
  name: string;
  namePt: string;
  /** What to say to talk to them. */
  aliases: string[];
  x: number;
  y: number;
}

export const NPCS: NpcDef[] = [
  { id: "maren", name: "Elder Maren", namePt: "Anciã Maren", aliases: ["maren", "ancia", "elder"], ...at("vale", 9, 11) },
  { id: "tilda", name: "Tilda the Cook", namePt: "Tilda, a Cozinheira", aliases: ["tilda", "cozinheira", "cook"], ...at("vale", 8, 16) },
  { id: "ines", name: "Scholar Ines", namePt: "Professora Inês", aliases: ["ines", "professora", "scholar"], ...at("vale", 15, 12) },
  { id: "rurik", name: "Watchman Rurik", namePt: "Vigia Rurik", aliases: ["rurik", "vigia", "guarda", "watchman"], ...at("vale", 20, 7) },
  { id: "borin", name: "Borin the Smith", namePt: "Borin, o Ferreiro", aliases: ["borin", "ferreiro", "smith"], ...at("mine", 14, 1) },
  { id: "sela", name: "Sister Sela", namePt: "Irmã Sela", aliases: ["sela", "irma", "sister"], ...at("swamp", 1, 1) },
  { id: "aldemar", name: "King Aldemar", namePt: "Rei Aldemar", aliases: ["aldemar", "rei", "fantasma", "king", "ghost"], ...at("crypt", 4, 1) },
  { id: "salim", name: "Salim the Trader", namePt: "Salim, o Viajante", aliases: ["salim", "viajante", "trader"], ...at("desert", 3, 3) },
  { id: "nadir", name: "Captain Nadir", namePt: "Capitão Nadir", aliases: ["nadir", "capitao nadir"], ...at("dock_mirage", 3, 3) },
  { id: "brisa", name: "Captain Brisa", namePt: "Capitã Brisa", aliases: ["brisa", "capita", "capita brisa", "captain"], ...at("dock_vale", 3, 3) },
  { id: "olavo", name: "Olavo of the Lighthouse", namePt: "Olavo do Farol", aliases: ["olavo", "faroleiro"], ...at("greyport", 3, 4) },
  { id: "iris", name: "Iris of Last Port", namePt: "Íris do Último Porto", aliases: ["iris"], ...at("lastport", 3, 4) },
  { id: "menina", name: "The Girl", namePt: "A Menina", aliases: ["menina", "girl"], ...turnSpot(at("vale", 9, 14).x, at("vale", 9, 14).y) },
  { id: "zara", name: "Zara the Lamplighter", namePt: "Zara, a Acendedora", aliases: ["zara", "acendedora", "lamplighter"], ...at("mirage", 9, 5) },
  { id: "omar", name: "Omar the Librarian", namePt: "Omar, o Bibliotecário", aliases: ["omar", "bibliotecario", "librarian"], ...at("mirage", 15, 3) },
];
const npcTiles = new Map(NPCS.map((npc) => [`${npc.x},${npc.y}`, npc]));
export const npcAt = (x: number, y: number): NpcDef | null => npcTiles.get(`${x},${y}`) ?? null;

for (const npc of NPCS) TILE_GRID[npc.y][npc.x] = "npc";

export interface Spawn { uid: string; templateId: string; x: number; y: number }
export const spawn = (uid: string, templateId: string, place: PlaceId, x: number, y: number): Spawn => ({ uid, templateId, ...at(place, x, y) });

const WILD_GROUND = new Set<TileType | undefined>(["grass", "dark_grass", "mud", "sand", "snow", "basalt"]);
/** Who roams the open land around each place, and how many of them. */
const ROAMERS: Partial<Record<ZoneId, [count: number, ...kinds: string[]]>> = {
  meadows: [10, "rat", "snake", "wolf"],
  forest: [15, "goblin", "wolf", "thistle_imp", "bear", "walking_cap"],
  swamp: [16, "troll", "mire_toad", "ditch_crab", "snake", "reed_stalker", "bog_candle"],
  warroad: [13, "orc_spearman", "orc", "war_drummer"],
  fortress: [9, "orc", "orc_spearman", "orc_shaman"],
  desert: [28, "minotaur", "bronze_scarab", "dune_harpy", "sand_ray"],
  pyramid: [12, "minotaur", "bronze_scarab", "dune_harpy", "bandaged_king"],
  ruins: [11, "skeleton", "ghoul", "living_lantern"],
  ashlands: [18, "ember_newt", "cinder_bones", "ash_hound", "slag_giant"],
  glacier: [12, "rime_weaver", "mute_wraith", "frost_hydra"],
  reef: [10, "coral_knight", "tide_serpent", "drowned_bell", "pearl_widow"],
  turned_vale: [54, "echo_wolf", "echo_rat", "echo_goblin", "echo_troll", "echo_bear", "echo_orc", "echo_skeleton", "echo_giant_spider"],
  turned_mirage: [34, "echo_minotaur", "echo_bronze_scarab", "echo_dune_harpy", "echo_cyclops"],
  turned_eclipse: [32, "echo_ash_hound", "echo_rime_weaver", "echo_slag_giant"],
  turned_broken: [30, "echo_coral_knight", "echo_glass_stag", "echo_mirror_twin"],
  garden: [10, "glass_stag", "mirror_twin", "sun_moth", "thorn_gardener"],
};
/** Spread over the land by the same numbers for everybody: apart from each other and off the roads. */
function wildlife(): Spawn[] {
  const placed: Spawn[] = [];
  const free = (x: number, y: number) => [-1, 0, 1].every((j) => [-1, 0, 1].every((i) => WILD_GROUND.has(TILE_GRID[y + j]?.[x + i])));
  for (const [zone, [count, ...kinds]] of Object.entries(ROAMERS) as [ZoneId, [number, ...string[]]][]) {
    const spots: { x: number; y: number }[] = [];
    const top = zone.startsWith("turned") ? TURNED_Y : 0;
    for (let y = top + 4; y < (top ? MAP_H : WORLD_H) - 4; y += 1) for (let x = 4; x < MAP_W - 4; x += 1) if (zoneAt(x, y) === zone && isWild(x, y) && free(x, y)) spots.push({ x, y });
    spots.sort((a, b) => dice(a.x, a.y, 41) - dice(b.x, b.y, 41));
    const chosen: { x: number; y: number }[] = [];
    for (const spot of spots) {
      if (chosen.length >= count) break;
      if (chosen.every((other) => Math.max(Math.abs(other.x - spot.x), Math.abs(other.y - spot.y)) >= 6)) chosen.push(spot);
    }
    chosen.forEach((spot, i) => placed.push({ uid: `wild_${zone}_${i + 1}`, templateId: kinds[i % kinds.length], ...spot }));
  }
  return placed;
}

/** The same spot, on the other side. */
const beyond = (uid: string, templateId: string, place: PlaceId, x: number, y: number): Spawn => ({ uid, templateId, ...turnSpot(at(place, x, y).x, at(place, x, y).y) });

export const INITIAL_SPAWNS: Spawn[] = [
  spawn("m1", "rat", "vale", 22, 9),
  spawn("m2", "rat", "vale", 25, 9),
  spawn("m3", "snake", "vale", 26, 10),
  spawn("m4", "snake", "vale", 24, 11),
  spawn("m5", "wolf", "vale", 20, 2),
  spawn("m6", "wolf", "vale", 20, 4),
  spawn("m7", "rotworm", "vale", 12, 4),
  spawn("m8", "rotworm", "vale", 12, 2),
  spawn("m9", "dwarf", "vale", 16, 1),
  spawn("m10", "dwarf", "vale", 16, 3),
  spawn("m11", "orc", "vale", 23, 1),
  spawn("m12", "orc_spearman", "vale", 26, 2),
  spawn("m13", "orc", "vale", 24, 3),

  spawn("n1", "dwarf_soldier", "mine", 4, 8),
  spawn("n2", "dwarf_soldier", "mine", 7, 3),
  spawn("n3", "dwarf_soldier", "mine", 12, 2),
  spawn("n4", "giant_spider", "mine", 10, 6),
  spawn("n5", "giant_spider", "mine", 15, 5),
  spawn("n6", "giant_spider", "mine", 9, 8),
  spawn("n7", "dwarf", "mine", 3, 2),
  spawn("n8", "rotworm", "mine", 6, 9),

  spawn("f1", "goblin", "forest", 14, 2),
  spawn("f2", "goblin", "forest", 16, 2),
  spawn("f3", "goblin", "forest", 12, 8),
  spawn("f4", "goblin", "forest", 10, 10),
  spawn("f5", "wolf", "forest", 7, 3),
  spawn("f6", "wolf", "forest", 8, 6),
  spawn("f7", "wolf", "forest", 14, 9),
  spawn("f8", "bear", "forest", 4, 8),
  spawn("f9", "bear", "forest", 13, 10),

  spawn("w1", "orc_spearman", "warroad", 3, 3),
  spawn("w2", "orc", "warroad", 5, 8),
  spawn("w3", "orc_berserker", "warroad", 8, 3),
  spawn("w4", "orc_spearman", "warroad", 11, 8),
  spawn("w5", "orc", "warroad", 11, 3),
  spawn("w6", "orc_shaman", "warroad", 13, 10),
  spawn("w7", "orc_berserker", "warroad", 14, 8),

  spawn("o1", "orc_berserker", "fortress", 3, 2),
  spawn("o2", "orc_shaman", "fortress", 10, 3),
  spawn("o3", "orc_berserker", "fortress", 5, 8),
  spawn("o4", "orc_shaman", "fortress", 3, 10),
  spawn("o5", "orc_berserker", "fortress", 15, 8),
  spawn("o6", "orc_spearman", "fortress", 15, 1),
  spawn("o7", "orc", "fortress", 6, 5),
  spawn("boss1", "orc_warlord", "fortress", 13, 5),

  spawn("d1", "dragon", "lair", 9, 3),
  spawn("d2", "cyclops", "lair", 3, 7),
  spawn("d3", "cyclops", "lair", 14, 7),

  spawn("s1", "troll", "swamp", 10, 4),
  spawn("s2", "troll", "swamp", 7, 9),
  spawn("s3", "troll", "swamp", 12, 9),
  spawn("s4", "troll", "swamp", 14, 2),
  spawn("s5", "snake", "swamp", 2, 9),
  spawn("s6", "snake", "swamp", 3, 5),
  spawn("s7", "snake", "swamp", 9, 6),

  spawn("c1", "skeleton", "crypt", 3, 3),
  spawn("c2", "skeleton", "crypt", 14, 2),
  spawn("c3", "skeleton", "crypt", 4, 7),
  spawn("c4", "skeleton", "crypt", 13, 7),
  spawn("c5", "ghoul", "crypt", 15, 9),
  spawn("c6", "ghoul", "crypt", 8, 4),
  spawn("c7", "ghoul", "crypt", 13, 5),
  spawn("boss2", "necromancer", "crypt", 9, 8),

  spawn("e1", "minotaur", "desert", 7, 6),
  spawn("e2", "minotaur", "desert", 12, 4),
  spawn("e3", "minotaur", "desert", 3, 9),
  spawn("e4", "minotaur", "desert", 15, 6),
  spawn("e5", "cyclops", "desert", 10, 1),
  spawn("e6", "cyclops", "desert", 14, 9),

  spawn("x1", "mire_toad", "swamp", 4, 10),
  spawn("x2", "mire_toad", "swamp", 14, 10),
  spawn("x3", "reed_stalker", "swamp", 5, 3),
  spawn("x4", "walking_cap", "forest", 10, 7),
  spawn("x5", "walking_cap", "forest", 5, 2),
  spawn("x6", "vault_bat", "mine", 4, 5),
  spawn("x7", "vault_bat", "mine", 15, 8),
  spawn("x8", "quarry_golem", "mine", 14, 3),
  spawn("x9", "bandaged_king", "desert", 4, 1),
  spawn("x10", "bronze_scarab", "desert", 7, 9),
  spawn("x11", "dune_harpy", "desert", 15, 2),
  spawn("x12", "living_lantern", "crypt", 5, 5),
  spawn("x13", "velvet_vampire", "crypt", 14, 9),

  spawn("y1", "ember_newt", "ashlands", 7, 2),
  spawn("y2", "ember_newt", "ashlands", 14, 6),
  spawn("y3", "cinder_bones", "ashlands", 3, 2),
  spawn("y4", "cinder_bones", "ashlands", 11, 9),
  spawn("y5", "ash_hound", "ashlands", 6, 9),
  spawn("y6", "ash_hound", "ashlands", 7, 10),
  spawn("y7", "slag_giant", "ashlands", 15, 10),

  spawn("z1", "rime_weaver", "glacier", 9, 3),
  spawn("z2", "rime_weaver", "glacier", 6, 8),
  spawn("z3", "mute_wraith", "glacier", 13, 5),
  spawn("z4", "mute_wraith", "glacier", 3, 9),
  spawn("z5", "frost_hydra", "glacier", 2, 3),

  spawn("t1", "hollow_priest", "sanctum", 3, 4),
  spawn("t2", "elder_lantern", "sanctum", 4, 2),
  spawn("t3", "elder_lantern", "sanctum", 13, 9),
  spawn("t4", "hollow_priest", "sanctum", 13, 4),
  spawn("boss3", "eclipse_lord", "sanctum", 9, 9),

  spawn("p1", "thistle_imp", "forest", 6, 1),
  spawn("p2", "thistle_imp", "forest", 2, 9),
  spawn("p3", "ditch_crab", "swamp", 9, 8),
  spawn("p4", "ditch_crab", "swamp", 12, 5),
  spawn("p5", "gravel_mole", "mine", 13, 7),
  spawn("p6", "gravel_mole", "mine", 6, 3),
  spawn("p7", "bog_candle", "swamp", 12, 2),
  spawn("p8", "bog_candle", "swamp", 14, 7),
  spawn("p9", "rust_moth", "mine", 9, 2),
  spawn("p10", "rust_moth", "mine", 3, 9),
  spawn("p11", "war_drummer", "warroad", 3, 8),
  spawn("p12", "powder_keg", "fortress", 11, 9),
  spawn("p13", "bridge_ogre", "fortress", 5, 6),
  spawn("p14", "sand_ray", "desert", 4, 7),
  spawn("p15", "sand_ray", "desert", 6, 4),
  spawn("p16", "choir_of_teeth", "crypt", 3, 9),
  spawn("p17", "choir_of_teeth", "crypt", 10, 5),

  spawn("q1", "coral_knight", "reef", 5, 3),
  spawn("q2", "coral_knight", "reef", 11, 9),
  spawn("q3", "drowned_bell", "reef", 11, 5),
  spawn("q4", "tide_serpent", "reef", 4, 9),
  spawn("q5", "pearl_widow", "reef", 13, 1),
  spawn("q6", "tide_serpent", "reef", 3, 6),
  spawn("r1", "glass_stag", "garden", 6, 3),
  spawn("r2", "mirror_twin", "garden", 9, 5),
  spawn("r3", "thorn_gardener", "garden", 4, 9),
  spawn("r4", "sun_moth", "garden", 12, 3),
  spawn("r5", "hourglass", "garden", 11, 8),
  spawn("r6", "glass_stag", "garden", 6, 8),
  spawn("u1", "void_hound", "citadel", 4, 3),
  spawn("u2", "void_hound", "citadel", 5, 4),
  spawn("u3", "broken_sentinel", "citadel", 6, 6),
  spawn("u4", "star_eater", "citadel", 10, 1),
  spawn("u5", "last_confessor", "citadel", 10, 9),
  spawn("u6", "broken_sentinel", "citadel", 3, 9),
  spawn("boss4", "nameless_king", "citadel", 14, 6),

  spawn("k1", "bronze_scarab", "pyramid1", 10, 8),
  spawn("k2", "minotaur", "pyramid1", 16, 8),
  spawn("k3", "minotaur", "pyramid1", 21, 3),
  spawn("k4", "bandaged_king", "pyramid1", 3, 12),
  spawn("k5", "bronze_scarab", "pyramid1", 13, 12),
  spawn("k6", "minotaur", "pyramid1", 5, 3),
  spawn("k7", "sand_ray", "pyramid1", 19, 11),
  spawn("k8", "minotaur", "pyramid2", 13, 7),
  spawn("k9", "minotaur", "pyramid2", 4, 6),
  spawn("k10", "minotaur", "pyramid2", 20, 6),
  spawn("k11", "bandaged_king", "pyramid2", 4, 11),
  spawn("k12", "bandaged_king", "pyramid2", 21, 11),
  spawn("k13", "bronze_scarab", "pyramid2", 9, 10),
  spawn("k14", "sand_ray", "pyramid2", 16, 10),
  spawn("k15", "minotaur", "pyramid3", 5, 2),
  spawn("k16", "minotaur", "pyramid3", 5, 9),
  spawn("boss5", "bull_king", "pyramid3", 12, 5),

  spawn("h1", "skeleton", "ruins", 6, 3),
  spawn("h2", "ghoul", "ruins", 12, 4),
  spawn("h3", "skeleton", "ruins", 5, 9),
  spawn("h4", "ghoul", "ruins", 13, 6),
  spawn("h5", "ghoul", "ruins1", 13, 7),
  spawn("h6", "skeleton", "ruins1", 7, 8),
  spawn("h7", "living_lantern", "ruins1", 4, 7),
  spawn("h8", "choir_of_teeth", "ruins1", 18, 7),
  spawn("h9", "ghoul", "ruins1", 22, 7),
  spawn("h10", "living_lantern", "ruins1", 20, 3),
  spawn("h11", "skeleton", "ruins1", 5, 12),
  spawn("h12", "choir_of_teeth", "ruins1", 20, 12),
  spawn("h13", "velvet_vampire", "ruins2", 8, 3),
  spawn("h14", "velvet_vampire", "ruins2", 8, 8),
  spawn("h15", "velvet_vampire", "ruins2", 13, 5),

  beyond("boss6", "echo_dragon", "lair", 9, 3),
  beyond("boss7", "echo_orc_warlord", "fortress", 13, 5),
  beyond("boss8", "echo_bull_king", "mirage", 11, 7),
  beyond("boss9", "echo_eclipse_lord", "sanctum", 9, 9),

  spawn("v1", "rotworm", "burrows", 4, 6),
  spawn("v2", "gravel_mole", "burrows", 9, 3),
  spawn("v3", "sand_ray", "burrows", 14, 2),
  spawn("v4", "gravel_mole", "burrows", 12, 7),
  spawn("v5", "bronze_scarab", "burrows", 16, 6),
  spawn("v6", "sand_ray", "burrows", 20, 4),
  spawn("v7", "bronze_scarab", "burrows", 26, 2),
  spawn("v8", "sand_ray", "burrows", 26, 7),
  spawn("v9", "gravel_mole", "burrows", 30, 5),

  ...wildlife(),
];

/** Things to pick up from the ground. They only show while a quest asks for them. */
export interface GatherSpot { id: string; itemId: string; x: number; y: number }
const gather = (itemId: string, place: PlaceId, ...tiles: [number, number][]): GatherSpot[] =>
  tiles.map(([x, y], i) => ({ id: `${itemId}_${i + 1}`, itemId, ...at(place, x, y) }));

export const GATHER_SPOTS: GatherSpot[] = [
  ...gather("mushroom", "forest", [2, 1], [16, 1], [1, 7], [16, 9]),
  ...gather("swamp_lily", "swamp", [1, 4], [16, 6], [1, 10], [16, 1]),
  ...gather("pickaxe", "mine", [3, 1], [7, 10], [16, 6], [2, 10]),
  ...gather("grave_flower", "crypt", [1, 1], [16, 1], [1, 10], [16, 10]),
  ...gather("war_plan", "fortress", [4, 1], [16, 2], [1, 10], [16, 8]),
];
