import { WORLD_LORDS } from "./depths";
import type { TileType, ZoneId } from "../types";
import { FAR_DEEP_Y, FAR_Y, MAP_H, MAP_W, TILE_GRID, TURNED_Y, WORLD_H, at, dice, isWild, isleAt, turnSpot, sizeOf, stairsAt, zoneAt, type PlaceId } from "./atlas";
import { MAPS } from "./maps";
import { PORT_AT } from "./realmLand";
import { REALMS, REALM_IDS, type RealmId } from "./realms";

/**
 * Who lives in the world and what lies on its ground. The land itself is in atlas.ts and the places
 * drawn by hand in maps.ts.
 */
export * from "./atlas";

export type NpcId = "maren" | "rurik" | "tilda" | "ines" | "borin" | "sela" | "aldemar" | "salim" | "nadir" | "zara" | "omar" | "brisa" | "olavo" | "iris" | "menina"
  | "varga" | ElderId | "duarte" | "livia" | "caio" | "dalva" | "tomas" | "greta" | "joana" | "elias" | "otto" | "aurora" | "ildra" | "jacinto";

export interface NpcDef {
  id: NpcId;
  name: string;
  namePt: string;
  /** What to say to talk to them. */
  aliases: string[];
  x: number;
  y: number;
}

/** A tile of the port of a realm, as the port is drawn. */
export const portSpot = (id: RealmId, x: number, y: number): { x: number; y: number } => at(`${id}_land`, PORT_AT.x + x, PORT_AT.y + y);
export type ElderId = "lapis" | "amaro" | "tique" | "nuno" | "urze" | "salete" | "lia";
export const NPCS: NpcDef[] = [
  { id: "maren", name: "Elder Maren", namePt: "Anciã Maren", aliases: ["maren", "ancia", "elder"], ...at("vale", 29, 23) },
  { id: "tilda", name: "Tilda the Cook", namePt: "Tilda, a Cozinheira", aliases: ["tilda", "cozinheira", "cook"], ...at("vale", 42, 26) },
  { id: "ines", name: "Scholar Ines", namePt: "Professora Inês", aliases: ["ines", "professora", "scholar"], ...at("vale", 58, 10) },
  { id: "rurik", name: "Watchman Rurik", namePt: "Vigia Rurik", aliases: ["rurik", "vigia", "guarda", "watchman"], ...at("vale", 61, 22) },
  { id: "borin", name: "Borin the Smith", namePt: "Borin, o Ferreiro", aliases: ["borin", "ferreiro", "smith"], ...at("mine", 14, 1) },
  { id: "sela", name: "Sister Sela", namePt: "Irmã Sela", aliases: ["sela", "irma", "sister"], ...at("swamp", 1, 1) },
  { id: "aldemar", name: "King Aldemar", namePt: "Rei Aldemar", aliases: ["aldemar", "rei", "fantasma", "king", "ghost"], ...at("crypt", 4, 1) },
  { id: "salim", name: "Salim the Trader", namePt: "Salim, o Viajante", aliases: ["salim", "viajante", "trader"], ...at("desert", 3, 3) },
  { id: "nadir", name: "Captain Nadir", namePt: "Capitão Nadir", aliases: ["nadir", "capitao nadir"], ...at("dock_mirage", 3, 3) },
  { id: "brisa", name: "Captain Brisa", namePt: "Capitã Brisa", aliases: ["brisa", "capita", "capita brisa", "captain"], ...at("dock_vale", 3, 3) },
  { id: "olavo", name: "Olavo of the Lighthouse", namePt: "Olavo do Farol", aliases: ["olavo", "faroleiro"], ...at("greyport", 3, 4) },
  { id: "iris", name: "Iris of Last Port", namePt: "Íris do Último Porto", aliases: ["iris"], ...at("lastport", 3, 4) },
  { id: "varga", name: "Varga, Who Came Back", namePt: "Varga, a que Voltou", aliases: ["varga", "vargas"], ...at("homeport", 3, 4) },
  { id: "menina", name: "The Girl", namePt: "A Menina", aliases: ["menina", "girl"], ...turnSpot(at("vale", 32, 27).x, at("vale", 32, 27).y) },
  { id: "zara", name: "Zara the Lamplighter", namePt: "Zara, a Acendedora", aliases: ["zara", "acendedora", "lamplighter"], ...at("mirage", 9, 5) },
  { id: "omar", name: "Omar the Librarian", namePt: "Omar, o Bibliotecário", aliases: ["omar", "bibliotecario", "librarian"], ...at("mirage", 15, 3) },
  ...REALMS.map(({ id, elder }): NpcDef => ({ id: elder.id as NpcId, name: elder.names[1], namePt: elder.names[0], aliases: elder.aliases, ...portSpot(id, 3, 4) })),
  // Whoever keeps a shop in the city stands in front of it: see shops.ts.
  { id: "duarte", name: "Duarte the Merchant", namePt: "Duarte, o Mercador", aliases: ["duarte", "mercador", "merchant"], ...at("vale", 25, 35) },
  { id: "livia", name: "Livia the Alchemist", namePt: "Lívia, a Alquimista", aliases: ["livia", "alquimista", "alchemist", "pocoes"], ...at("vale", 28, 35) },
  { id: "caio", name: "Cosme the Mapmaker", namePt: "Cosme, o Cartógrafo", aliases: ["cosme", "cartografo", "mapmaker"], ...at("vale", 22, 35) },
  { id: "dalva", name: "Dalva of the Forge", namePt: "Dalva da Forja", aliases: ["dalva", "ferreira", "ferreiro", "forja", "smith"], ...at("vale", 38, 36) },
  { id: "tomas", name: "Tomas the Craftsman", namePt: "Tomás, o Artesão", aliases: ["tomas", "artesao", "oficina", "craftsman"], ...at("vale", 44, 36) },
  { id: "greta", name: "Greta, Hunt Master", namePt: "Greta, Mestra de Caça", aliases: ["greta", "mestre de caca", "caca", "hunt"], ...at("vale", 52, 30) },
  { id: "joana", name: "Joana, Head Gatherer", namePt: "Joana, Mestra da Coleta", aliases: ["joana", "coleta", "coletora", "gatherer"], ...at("vale", 40, 42) },
  { id: "elias", name: "Elias, Spell Master", namePt: "Elias, Mestre de Magias", aliases: ["elias", "mago", "magias", "spell"], ...at("vale", 53, 8) },
  { id: "otto", name: "Otto of the Depot", namePt: "Otto do Depot", aliases: ["otto", "depot", "armazem", "deposito"], ...at("vale", 31, 36) },
  // Everybody passes by the fountain, so she stands there: nobody should have to look for the great state of their calling.
  { id: "ildra", name: "Ildra, Voice of the Masters", namePt: "Ildra, Voz dos Mestres", aliases: ["ildra", "voz dos mestres", "modo super", "super"], ...at("vale", 35, 25) },
  { id: "jacinto", name: "Jacinto, Tailor and Groom", namePt: "Jacinto, Alfaiate e Cavalariço", aliases: ["jacinto", "alfaiate", "cavalarico", "skins", "skin", "montaria", "montarias", "mounts"], ...at("vale", 28, 15) },
  { id: "aurora", name: "Priestess Aurora", namePt: "Sacerdotisa Aurora", aliases: ["aurora", "sacerdotisa", "priestess"], ...at("vale", 8, 8) },
];
const npcTiles = new Map(NPCS.map((npc) => [`${npc.x},${npc.y}`, npc]));
export const npcAt = (x: number, y: number): NpcDef | null => npcTiles.get(`${x},${y}`) ?? null;

for (const npc of NPCS) TILE_GRID[npc.y][npc.x] = "npc";

export interface Spawn { uid: string; templateId: string; x: number; y: number }
export const spawn = (uid: string, templateId: string, place: PlaceId, x: number, y: number): Spawn => ({ uid, templateId, ...at(place, x, y) });

/** Where the grown lands may hold somebody, and the foot of each stair. */
const FREE_GROUND = new Set<TileType | undefined>(["grass", "dark_grass", "mud", "sand", "snow", "basalt", "dirt", "crypt_floor", "cave_floor"]);
const STAIR_FEET = (["hive", "cistern", "veins", "trench", ...REALM_IDS.map((id): PlaceId => `${id}_hall`)] as PlaceId[]).map((id) => { const corner = at(id, 0, 0); const row = MAPS[id].findIndex((line) => line.includes("<")); return { x: corner.x + MAPS[id][row].indexOf("<"), y: corner.y + row }; });
/** Where whoever takes a stair comes out. */
const LANDINGS = TILE_GRID.flatMap((row, y) => row.flatMap((tile, x) => { const end = tile.startsWith("stairs") ? stairsAt(x, y) : null; return end ? [end] : []; }));
const WILD_GROUND = new Set<TileType | undefined>(["grass", "dark_grass", "mud", "sand", "snow", "basalt", "crops"]);
/**
 * Who lives on the open land of each place, the weakest first. The land is shared out in territories:
 * one kind keeps to one territory, a few of them together, with empty land before the next. The
 * territories nearest to the city of the isle belong to the weakest.
 */
const ROAMERS: Partial<Record<ZoneId, string[]>> = {
  meadows: ["rat", "snake", "wolf"],
  farms: ["rat", "snake", "rat"],
  lake: ["snake", "mire_toad", "ditch_crab", "walking_cap"],
  forest: ["wolf", "goblin", "thistle_imp", "walking_cap", "bear"],
  hills: ["wolf", "thistle_imp", "bear", "reed_stalker", "dwarf_soldier"],
  swamp: ["snake", "mire_toad", "ditch_crab", "troll", "bog_candle", "reed_stalker"],
  havoc: ["bear", "orc_spearman", "orc"],
  warroad: ["orc_spearman", "orc", "orc_shaman", "war_drummer"],
  fortress: ["orc", "orc_spearman", "orc_shaman", "orc_berserker"],
  desert: ["minotaur", "bronze_scarab", "dune_harpy", "sand_ray"],
  oasis: ["bandaged_king", "minotaur", "bronze_scarab", "dune_harpy"],
  canyon: ["bronze_scarab", "dune_harpy", "cyclops", "sand_ray"],
  pyramid: ["minotaur", "bronze_scarab", "dune_harpy", "bandaged_king"],
  ruins: ["skeleton", "ghoul", "living_lantern", "choir_of_teeth"],
  ashlands: ["ember_newt", "cinder_bones", "ash_hound", "slag_giant"],
  crater: ["cinder_bones", "ash_hound", "slag_giant"],
  glacier: ["rime_weaver", "mute_wraith", "frost_hydra"],
  icelake: ["rime_weaver", "mute_wraith"],
  reef: ["coral_knight", "tide_serpent", "drowned_bell", "pearl_widow"],
  wreck: ["drowned_bell", "tide_serpent", "pearl_widow"],
  garden: ["glass_stag", "mirror_twin", "sun_moth", "thorn_gardener"],
  thunder: ["storm_ram", "bolt_raptor"],
  amber: ["bolt_raptor", "amber_bear", "sap_golem"],
  homestead: ["empty_villager", "hungry_house"],
  ribs: ["marrow_hound", "rib_colossus"],
  brink: ["eraser", "unfinished_dragon"],
  ...Object.fromEntries(REALMS.flatMap(({ id, beasts }) => (["one", "two", "three"] as const).map((part) => [`${id}_${part}`, beasts.filter((beast) => beast.part === part).map((beast) => beast.id)]))),
  turned_vale: ["echo_wolf", "echo_rat", "echo_goblin", "echo_troll", "echo_bear", "echo_orc", "echo_skeleton", "echo_giant_spider"],
  turned_mirage: ["echo_minotaur", "echo_bronze_scarab", "echo_dune_harpy", "echo_cyclops"],
  turned_eclipse: ["echo_ash_hound", "echo_rime_weaver", "echo_slag_giant"],
  turned_broken: ["echo_coral_knight", "echo_glass_stag", "echo_mirror_twin"],
};
/** Tiles from the middle of one territory to the next, and between two of the same one. */
const APART = 15;
/** Each realm is the whole hunt for ten levels: more live there. */
const REALM_APART = 11;
const KIN = 4;
/** These keep to themselves; the rest live by twos and threes, beasts of a pack by fours. */
const LONERS = new Set(["bear", "troll", "cyclops", "slag_giant", "frost_hydra", "bridge_ogre", "tide_serpent", "thorn_gardener", "bandaged_king", "echo_bear", "echo_troll", "echo_cyclops", "echo_slag_giant", "storm_ram", "amber_bear", "sap_golem", "hungry_house", "rib_colossus", "unfinished_dragon"]);
const PACKS = new Set(["wolf", "goblin", "rat", "ash_hound", "echo_wolf", "echo_ash_hound", "echo_rat", "echo_goblin", "bolt_raptor", "marrow_hound"]);
const CITY_OF = { vale: at("vale", 32, 23), mirage: at("mirage", 10, 8), eclipse: at("greyport", 10, 5), broken: at("lastport", 10, 5), fifth: at("homeport", 10, 5), ...(Object.fromEntries(REALMS.map(({ id }) => [id, portSpot(id, 12, 5)])) as Record<RealmId, { x: number; y: number }>) };
const chess = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));

function wildlife(settled: Spawn[]): Spawn[] {
  const placed: Spawn[] = [];
  // Some of the realms are paved from shore to shore.
  const free = (x: number, y: number) => [-1, 0, 1].every((j) => [-1, 0, 1].every((i) => WILD_GROUND.has(TILE_GRID[y + j]?.[x + i]) || (y >= FAR_Y && TILE_GRID[y + j]?.[x + i] === "crypt_floor")));
  const land = new Map<ZoneId, { x: number; y: number }[]>();
  for (let y = 4; y < MAP_H - 4; y += 1) {
    if ((y >= WORLD_H - 4 && y < TURNED_Y + 4) || (y >= FAR_Y - 4 && y < FAR_Y + 4) || y >= FAR_DEEP_Y - 4) continue;
    for (let x = 4; x < MAP_W - 4; x += 1) {
      const zone = zoneAt(x, y);
      if (!(zone in ROAMERS) || !isWild(x, y) || !free(x, y)) continue;
      const list = land.get(zone);
      if (list) list.push({ x, y }); else land.set(zone, [{ x, y }]);
    }
  }
  /** Middles of all territories so far: no two of them touch, whatever land they are in. */
  const middles: { x: number; y: number }[] = [];
  for (const [zone, kinds] of Object.entries(ROAMERS) as [ZoneId, string[]][]) {
    const spots = (land.get(zone) ?? []).sort((a, b) => dice(a.x, a.y, 41) - dice(b.x, b.y, 41));
    const chosen: { x: number; y: number }[] = [];
    for (const spot of spots) {
      if (middles.some((other) => chess(other, spot) < (spot.y >= FAR_Y ? REALM_APART : APART)) || settled.some((other) => chess(other, spot) < 7)) continue;
      // Nobody waits right behind the gate of a city.
      if (NPCS.some((npc) => chess(npc, spot) < 6)) continue;
      chosen.push(spot);
      middles.push(spot);
    }
    const city = zone.startsWith("turned") ? null : CITY_OF[isleAt(chosen[0]?.x ?? 0, chosen[0]?.y ?? 0)];
    if (city) chosen.sort((a, b) => Math.hypot(a.x - city.x, a.y - city.y) - Math.hypot(b.x - city.x, b.y - city.y));
    let n = 0;
    chosen.forEach((middle, i) => {
      const kind = city ? kinds[Math.min(kinds.length - 1, Math.floor((i / chosen.length) * kinds.length))] : kinds[i % kinds.length];
      const many = LONERS.has(kind) ? 1 : (PACKS.has(kind) ? 3 : 2) + (dice(middle.x, middle.y, 43) > 0.5 ? 1 : 0);
      const pack = [middle];
      for (const spot of spots) { if (pack.length >= many) break; if (chess(spot, middle) <= 6 && pack.every((other) => chess(other, spot) >= KIN) && (spot.y < FAR_Y || placed.every((other) => chess(other, spot) >= KIN))) pack.push(spot); }
      for (const spot of pack) placed.push({ uid: `wild_${zone}_${(n += 1)}`, templateId: kind, ...spot });
    });
  }
  return placed;
}

/** The same spot, on the other side. */
const beyond = (uid: string, templateId: string, place: PlaceId, x: number, y: number): Spawn => ({ uid, templateId, ...turnSpot(at(place, x, y).x, at(place, x, y).y) });

const SETTLED: Spawn[] = [
  spawn("m1", "rat", "farms", 5, 8),
  spawn("m2", "rat", "farms", 22, 18),
  spawn("m3", "snake", "farms", 29, 15),
  spawn("m4", "snake", "farms", 12, 11),
  spawn("m5", "wolf", "hills", 24, 8),
  spawn("m6", "wolf", "hills", 3, 9),
  spawn("m7", "rotworm", "caves", 9, 6),
  spawn("m8", "rotworm", "caves", 24, 3),
  spawn("m9", "dwarf", "caves", 16, 8),
  spawn("m10", "dwarf", "caves", 9, 12),
  spawn("m11", "orc", "havoc", 12, 9),
  spawn("m12", "orc_spearman", "havoc", 17, 6),
  spawn("m13", "orc", "havoc", 9, 8),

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

  spawn("i1", "rotworm", "caves", 23, 11),
  spawn("i2", "dwarf", "caves", 17, 5),
  spawn("i3", "vault_bat", "caves", 25, 7),
  spawn("i4", "orc_shaman", "havoc", 18, 9),
  spawn("i5", "reed_stalker", "hills", 24, 14),
  spawn("i6", "bear", "hills", 7, 11),
  spawn("i7", "mire_toad", "lake", 3, 3),
  spawn("i8", "ditch_crab", "lake", 23, 18),

  spawn("g1", "rat", "sewers", 10, 3),
  spawn("g2", "rat", "sewers", 26, 4),
  spawn("g3", "rat", "sewers", 34, 7),
  spawn("g4", "rat", "sewers", 14, 7),
  spawn("g5", "snake", "sewers", 8, 9),
  spawn("g6", "snake", "sewers", 32, 10),
  spawn("g7", "rotworm", "sewers", 26, 9),
  spawn("g8", "ditch_crab", "sewers", 35, 13),
  spawn("g9", "ditch_crab", "sewers", 24, 16),
  spawn("g10", "bog_candle", "sewers", 16, 9),
  spawn("g11", "mire_toad", "sewers", 12, 16),
  spawn("g12", "vault_bat", "sewers", 18, 13),

  spawn("b1", "gravel_mole", "deepmine", 14, 4),
  spawn("b2", "dwarf_soldier", "deepmine", 20, 3),
  spawn("b3", "dwarf_soldier", "deepmine", 25, 4),
  spawn("b4", "rust_moth", "deepmine", 17, 7),
  spawn("b5", "giant_spider", "deepmine", 4, 10),
  spawn("b6", "giant_spider", "deepmine", 7, 15),
  spawn("b7", "quarry_golem", "deepmine", 27, 9),
  spawn("b8", "quarry_golem", "deepmine", 18, 10),
  spawn("b9", "gravel_mole", "deepmine", 21, 13),

  spawn("j1", "skeleton", "barrow", 11, 3),
  spawn("j2", "skeleton", "barrow", 17, 4),
  spawn("j3", "ghoul", "barrow", 17, 8),
  spawn("j4", "ghoul", "barrow", 16, 11),
  spawn("j5", "living_lantern", "barrow", 5, 10),
  spawn("j6", "skeleton", "barrow", 5, 15),
  spawn("j7", "choir_of_teeth", "barrow", 24, 16),
  spawn("j8", "choir_of_teeth", "barrow", 29, 10),
  spawn("j9", "velvet_vampire", "barrow", 28, 3),
  spawn("j10", "ghoul", "barrow", 21, 4),

  spawn("l1", "rime_weaver", "icecave", 9, 3),
  spawn("l2", "rime_weaver", "icecave", 12, 9),
  spawn("l3", "mute_wraith", "icecave", 4, 12),
  spawn("l4", "mute_wraith", "icecave", 14, 14),
  spawn("l5", "frost_hydra", "icecave", 24, 11),
  spawn("l6", "elder_lantern", "icecave", 24, 3),
  spawn("l7", "mute_wraith", "icecave", 21, 16),
];
/** Who lives where the land is grown: a few of each, apart from one another and far from the stairs. The last one of a hall is its lord. */
const GROWN_LIFE: [place: PlaceId, many: number, kinds: string[], lord?: [uid: string, id: string]][] = [
  ["hive", 22, ["honey_drone", "wax_soldier", "royal_larva"], ["boss10", "hive_queen"]],
  ["cistern", 22, ["jade_frog", "mirror_eel", "well_drowned"], ["boss11", "cistern_keeper"]],
  ["veins", 20, ["magma_crab", "lava_wisp", "cinder_smith"], ["boss12", "core_worm"]],
  ["trench", 20, ["angler", "abyss_ray", "pressure_diver"], ["boss13", "the_bottom"]],
  ...REALMS.map(({ id, beasts, boss }): (typeof GROWN_LIFE)[number] => [`${id}_hall`, 22, beasts.filter(({ part }) => part === "hall").map((beast) => beast.id), [`boss_${id}`, boss.id]]),
  ["thunder", 7, ["storm_ram", "bolt_raptor"]], ["amber", 6, ["amber_bear", "sap_golem"]], ["homestead", 8, ["empty_villager", "hungry_house"]], ["ribs", 7, ["marrow_hound", "rib_colossus"]], ["brink", 6, ["eraser", "unfinished_dragon"]],
];
function peopled(): Spawn[] {
  return GROWN_LIFE.flatMap(([place, many, kinds, lord]) => {
    const [corner, { w, h }] = [at(place, 0, 0), sizeOf(place)];
    const spots: { x: number; y: number }[] = [];
    for (let y = corner.y + 1; y < corner.y + h - 1; y += 1) for (let x = corner.x + 1; x < corner.x + w - 1; x += 1) if ([-1, 0, 1].every((j) => [-1, 0, 1].every((i) => FREE_GROUND.has(TILE_GRID[y + j]?.[x + i])))) spots.push({ x, y });
    const way = STAIR_FEET.find((foot) => foot.x >= corner.x && foot.x < corner.x + w && foot.y >= corner.y && foot.y < corner.y + h);
    const far = (spot: { x: number; y: number }) => (way ? Math.hypot(spot.x - way.x, spot.y - way.y) : 99);
    const home = lord ? [...spots].sort((a, b) => far(b) - far(a))[Math.floor(spots.length * 0.02)] : null;
    const taken: { x: number; y: number }[] = home ? [home] : [];
    const great = WORLD_LORDS.find((entry) => entry.place === place);
    for (const spot of spots.sort((a, b) => dice(a.x, a.y, 47) - dice(b.x, b.y, 47))) {
      if (taken.length >= many + (home ? 1 : 0)) break;
      if (far(spot) < 7 || taken.some((other) => chess(other, spot) < (lord ? 4 : 5)) || (great && chess(spot, { x: corner.x + great.at[0], y: corner.y + great.at[1] }) < 7)) continue;
      taken.push(spot);
    }
    // The weaker ones nearer to the way in.
    const crowd = taken.slice(home ? 1 : 0).sort((a, b) => far(a) - far(b));
    return [...crowd.map((spot, i): Spawn => ({ uid: `${place}_${i + 1}`, templateId: way ? kinds[Math.max(0, Math.min(kinds.length - 1, Math.floor((i / crowd.length) * kinds.length + dice(spot.x, spot.y, 48) - 0.5)))] : kinds[i % kinds.length], ...spot })), ...(home ? [{ uid: lord![0], templateId: lord![1], ...home }] : [])];
  });
}
/** The great ones of the open world: nobody else lives where they stand. */
const GREAT: Spawn[] = WORLD_LORDS.map(({ uid, id, place, at: [x, y] }) => { const corner = at(place as PlaceId, 0, 0); return { uid, templateId: id, x: corner.x + x, y: corner.y + y }; });
export const INITIAL_SPAWNS: Spawn[] = (() => { const settled = [...SETTLED, ...GREAT, ...peopled()]; return [...settled, ...wildlife(settled).filter((beast) => !LANDINGS.some((foot) => chess(foot, beast) < 3) && !GREAT.some((lord) => chess(lord, beast) < 5))]; })();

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
