import { LAND_H, LAND_W, downAt, landPart } from "./realmLand";
import { REALMS, realmOfZone } from "./realms";
import type { IsleId, TileType, ZoneId } from "../types";
import { DEPTHS, type Depth } from "./depths";
import { KEEP_LOOKS, type KeepId } from "./keeps";
import { MAPS, STRETCHED, charToTile } from "./maps";
import { DEVICES, TOMBS, TOMB_FLOORS, TOMB_IDS, TOMB_MOUTHS, isTombZone, type TombId } from "./tombs";
import { DELVES, DELVE_FLOORS, MOUTHS, floorsOf } from "./delves";

/**
 * Where every place lies. The world is one grid of tiles in four sheets, one below the other: the four
 * isles, the rooms of the dungeons (one screen each), the floors under the ground and the turned world,
 * which is the first sheet again, back to front. The camera
 * follows the player, so nothing here depends on the size of the screen. The land between the
 * hand-drawn places is grown from the same numbers for everybody: whoever lives nearest decides
 * what grows there, and roads join the openings of the places.
 */
export const TILE_PX = 32;
/** How many tiles the camera shows. */
export const VIEW_W = 18;
export const VIEW_H = 12;

export const MAP_W = 360;
/** The end of the open land. The dungeon rooms begin here. */
export const WORLD_H = 324;
/** Where the floors under the ground begin. */
export const DEEP_Y = WORLD_H + VIEW_H * 2;
/** Where the world begins again, seen from the other side. */
export const TURNED_Y = DEEP_Y + 60;
/** Past the Brink: the seven realms, three abreast, each in a sea of its own; and the halls under them. */
export const FAR_Y = TURNED_Y + WORLD_H;
const [SLOT_W, SLOT_H] = [120, 84];
export const FAR_DEEP_Y = FAR_Y + SLOT_H * 3;
/** The dungeons people enter with a key, four abreast. */
export const KEEP_Y = FAR_DEEP_Y + 72;
const [KEEP_SLOT_W, KEEP_SLOT_H] = [90, 60];
/** The second and third floors under the caves, and those of the Necropolis, four abreast. */
export const DELVE_Y = KEEP_Y + KEEP_SLOT_H * 3;
const [DELVE_SLOT_W, DELVE_SLOT_H] = [90, 48];
export const MAP_H = DELVE_Y + DELVE_SLOT_H * 12;
/** Inside a dungeon that takes a key. */
export const isKeep = (y: number): boolean => y >= KEEP_Y && y < DELVE_Y;
/** Which of the sheets of the grid a row belongs to: the land, the rooms, the floors below, the other side, the realms and their halls. */
export const sheetOf = (y: number): number => (y < WORLD_H ? 0 : y < DEEP_Y ? 1 : y < TURNED_Y ? 2 : y < FAR_Y ? 3 : y < FAR_DEEP_Y ? 4 : y < KEEP_Y ? 5 : y < DELVE_Y ? 6 : 7);
const SHEETS = [0, WORLD_H, DEEP_Y, TURNED_Y, FAR_Y, FAR_DEEP_Y, KEEP_Y, DELVE_Y, MAP_H];
/** First row of a sheet, and the first past its end. */
export const sheetSpan = (y: number): [top: number, bottom: number] => { const i = sheetOf(y); return [SHEETS[i], SHEETS[i + 1]]; };
/** Under the open sky of a realm. */
export const isFar = (y: number): boolean => y >= FAR_Y && y < FAR_DEEP_Y;

export type PlaceId = keyof typeof MAPS;
interface Place { id: PlaceId; x: number; y: number }
interface Region extends Place { isle: IsleId; name: string; namePt: string; level: string; /** Under the open sky. */ sky: boolean }

/** Places on the world map. The zone of each one reaches as far as the land around it. */
export const REGIONS = [
  { id: "vale", isle: "vale", x: 40, y: 44, name: "Vale", namePt: "Vale", level: "1–2", sky: true },
  { id: "mine", isle: "vale", x: 122, y: 14, name: "Abandoned Mine", namePt: "Mina Abandonada", level: "4–9", sky: false },
  { id: "lair", isle: "vale", x: 176, y: 14, name: "Dragon's Lair", namePt: "Covil do Dragão", level: "13+", sky: false },
  { id: "forest", isle: "vale", x: 44, y: 100, name: "Wolf Forest", namePt: "Floresta dos Lobos", level: "2–4", sky: true },
  { id: "warroad", isle: "vale", x: 112, y: 104, name: "War Road", namePt: "Estrada da Guerra", level: "6–9", sky: true },
  { id: "fortress", isle: "vale", x: 170, y: 100, name: "Orc Fortress", namePt: "Fortaleza Orc", level: "9–12", sky: true },
  { id: "swamp", isle: "vale", x: 40, y: 134, name: "Mist Swamp", namePt: "Pântano da Névoa", level: "2–4", sky: true },
  { id: "crypt", isle: "vale", x: 90, y: 136, name: "Forgotten Crypt", namePt: "Cripta Esquecida", level: "5–10", sky: false },
  { id: "desert", isle: "mirage", x: 258, y: 76, name: "Minotaur Desert", namePt: "Deserto dos Minotauros", level: "8–10", sky: true },
  { id: "glacier", isle: "eclipse", x: 52, y: 190, name: "Mute Glacier", namePt: "Geleira Muda", level: "15–18", sky: true },
  { id: "sanctum", isle: "eclipse", x: 144, y: 196, name: "Temple of the Eclipse", namePt: "Templo do Eclipse", level: "17–20", sky: false },
  { id: "ashlands", isle: "eclipse", x: 198, y: 186, name: "Slag Lands", namePt: "Terras de Escória", level: "13–16", sky: true },
  { id: "reef", isle: "broken", x: 78, y: 272, name: "The Dry Reef", namePt: "Recife Seco", level: "19–21", sky: true },
  { id: "garden", isle: "broken", x: 172, y: 280, name: "The Glass Garden", namePt: "Jardim de Vidro", level: "22–25", sky: true },
  { id: "citadel", isle: "broken", x: 228, y: 268, name: "The Broken Citadel", namePt: "Cidadela Partida", level: "26–30", sky: false },
  { id: "mirage", isle: "mirage", x: 310, y: 78, name: "Mirage", namePt: "Miragem", level: "8+", sky: true },
  { id: "pyramid", isle: "mirage", x: 314, y: 40, name: "Bull Pyramid", namePt: "Pirâmide do Touro", level: "9–14", sky: true },
  { id: "necropolis", isle: "mirage", x: 217, y: 40, name: "Necropolis of the White Sand", namePt: "Necrópole da Areia Branca", level: "20–42", sky: true },
  { id: "ruins", isle: "mirage", x: 300, y: 116, name: "Hushed Ruins", namePt: "Ruínas Caladas", level: "8–12", sky: true },
  { id: "dock_vale", isle: "vale", x: 14, y: 64, name: "Vale Pier", namePt: "Píer do Vale", level: "", sky: true },
  { id: "dock_mirage", isle: "mirage", x: 240, y: 84, name: "Mirage Pier", namePt: "Píer de Miragem", level: "", sky: true },
  { id: "greyport", isle: "eclipse", x: 14, y: 206, name: "Greyport", namePt: "Porto Cinza", level: "13+", sky: true },
  { id: "lastport", isle: "broken", x: 40, y: 280, name: "Last Port", namePt: "Último Porto", level: "19+", sky: true },
  { id: "farms", isle: "vale", x: 116, y: 50, name: "The Wheat Fields", namePt: "Campos de Trigo", level: "1–2", sky: true },
  { id: "caves", isle: "vale", x: 58, y: 14, name: "Dwarf Caves", namePt: "Cavernas dos Anões", level: "4–6", sky: false },
  { id: "lake", isle: "vale", x: 12, y: 92, name: "Heron Lake", namePt: "Lago das Garças", level: "3–5", sky: true },
  { id: "hills", isle: "vale", x: 162, y: 54, name: "Hollow Hills", namePt: "Colinas Ocas", level: "4–8", sky: true },
  { id: "havoc", isle: "vale", x: 120, y: 80, name: "Plains of Havoc", namePt: "Planícies do Caos", level: "6–8", sky: true },
  { id: "canyon", isle: "mirage", x: 262, y: 34, name: "Red Canyon", namePt: "Cânion Vermelho", level: "9–12", sky: true },
  { id: "oasis", isle: "mirage", x: 256, y: 120, name: "The Oasis", namePt: "Oásis das Tendas", level: "8–10", sky: true },
  { id: "icelake", isle: "eclipse", x: 102, y: 214, name: "The Broken Ice", namePt: "Gelo Partido", level: "15–17", sky: true },
  { id: "crater", isle: "eclipse", x: 244, y: 218, name: "The Crater", namePt: "A Cratera", level: "14–17", sky: true },
  { id: "wreck", isle: "broken", x: 126, y: 262, name: "Graveyard of Ships", namePt: "Cemitério de Navios", level: "20–23", sky: true },
  { id: "homeport", isle: "fifth", x: 290, y: 172, name: "Remembered Port", namePt: "Porto Lembrado", level: "25+", sky: true },
  { id: "thunder", isle: "fifth", x: 322, y: 166, name: "Thunder Tableland", namePt: "Planalto do Trovão", level: "25–26", sky: true },
  { id: "amber", isle: "fifth", x: 326, y: 200, name: "The Amber Wood", namePt: "Bosque de Âmbar", level: "26–27", sky: true },
  { id: "homestead", isle: "fifth", x: 286, y: 212, name: "Village of the 412", namePt: "Vila dos 412", level: "27–28", sky: true },
  { id: "ribs", isle: "fifth", x: 292, y: 248, name: "The Isle's Ribs", namePt: "Costelas da Ilha", level: "28–29", sky: true },
  { id: "brink", isle: "fifth", x: 316, y: 284, name: "The Brink", namePt: "Beira do Mundo", level: "30", sky: true },
] as const satisfies readonly Region[];
type RegionId = (typeof REGIONS)[number]["id"];

/** A small place inside the land of another. */
const SPOTS: (Place & { zone: ZoneId })[] = [{ id: "burrow", x: 292, y: 110, zone: "desert" }];

/** The way into a dungeon, in the open world. */
export const mouthOf = ({ door }: Depth): { x: number; y: number } => { const place = REGIONS.find(({ id }) => id === door.place)!; return { x: place.x + door.x, y: place.y + door.y }; };

const delveSlot = (i: number) => ({ x: (i % 4) * DELVE_SLOT_W + 5, y: DELVE_Y + Math.floor(i / 4) * DELVE_SLOT_H + 4 });
/** Floors under the ground, far enough apart that none can be seen from another. */
export const FLOORS: (Place & { zone: ZoneId; /** How many floors down, where it is not the first. */ depth?: number })[] = [
  { id: "pyramid1", x: 10, y: DEEP_Y + 7, zone: "pyramid" },
  { id: "pyramid2", x: 46, y: DEEP_Y + 7, zone: "pyramid", depth: 2 },
  { id: "pyramid3", x: 84, y: DEEP_Y + 7, zone: "pyramid", depth: 3 },
  { id: "ruins1", x: 10, y: DEEP_Y + 32, zone: "ruins" },
  { id: "ruins2", x: 48, y: DEEP_Y + 32, zone: "ruins", depth: 2 },
  { id: "burrows", x: 78, y: DEEP_Y + 32, zone: "burrows" },
  { id: "sewers", x: 122, y: DEEP_Y + 5, zone: "sewers" },
  { id: "deepmine", x: 180, y: DEEP_Y + 5, zone: "deepmine" },
  { id: "barrow", x: 122, y: DEEP_Y + 32, zone: "barrow" },
  { id: "icecave", x: 180, y: DEEP_Y + 32, zone: "icecave" },
  { id: "hive", x: 234, y: DEEP_Y + 4, zone: "hive" },
  { id: "cistern", x: 302, y: DEEP_Y + 4, zone: "cistern" },
  { id: "veins", x: 234, y: DEEP_Y + 36, zone: "veins" },
  { id: "trench", x: 302, y: DEEP_Y + 36, zone: "trench" },
  ...REALMS.map(({ id }, i): Place & { zone: ZoneId } => (i < 7 ? { id: `${id}_hall`, x: 6 + (i % 4) * 88, y: FAR_DEEP_Y + 5 + Math.floor(i / 4) * 34, zone: `${id}_hall` } : { id: `${id}_hall`, ...delveSlot(DELVE_FLOORS.length + i - 7), zone: `${id}_hall` })),
  // The one free berth under the realms: the shed where people train.
  { id: "yard", x: 6 + 3 * 88, y: FAR_DEEP_Y + 5 + 34, zone: "yard" },
  ...(Object.keys(KEEP_LOOKS) as KeepId[]).map((id, i): Place & { zone: ZoneId } => ({ id: `${id}_keep`, x: (i % 4) * KEEP_SLOT_W + 11, y: KEEP_Y + Math.floor(i / 4) * KEEP_SLOT_H + 10, zone: id })),
  ...DELVE_FLOORS.map((floor, i) => ({ ...floor, ...delveSlot(i) })),
  // The pyramids come after the caves and the eighth hall.
  ...TOMB_IDS.map((id, i): Place & { zone: ZoneId; depth: number } => ({ id, ...delveSlot(DELVE_FLOORS.length + REALMS.length - 7 + i), zone: TOMBS[id].zone, depth: TOMBS[id].depth })),
];
const REALM_LANDS: (Place & { zone: ZoneId })[] = REALMS.map(({ id }, i) => ({ id: `${id}_land`, x: (i % 3) * SLOT_W + 10, y: FAR_Y + Math.floor(i / 3) * SLOT_H + 4, zone: `${id}_one` }));

const PLACES: readonly (Place & { zone?: ZoneId })[] = [...REGIONS, ...SPOTS, ...FLOORS, ...REALM_LANDS];
const wide = (place: Place) => MAPS[place.id][0].length;
const tall = (place: Place) => MAPS[place.id].length;
const holds = (place: Place, x: number, y: number) => x >= place.x && y >= place.y && x < place.x + wide(place) && y < place.y + tall(place);

/** A tile of a place, counted from its own corner as it is drawn in maps.ts. One step outside is one step outside. */
export const at = (id: PlaceId, x: number, y: number): { x: number; y: number } => {
  const place = PLACES.find((entry) => entry.id === id)!;
  const k = STRETCHED.has(id) ? 2 : 1;
  return { x: place.x + (x < 0 ? x : x * k), y: place.y + (y < 0 ? y : y * k) };
};
export const sizeOf = (id: PlaceId): { w: number; h: number } => ({ w: MAPS[id][0].length, h: MAPS[id].length });

/** The other side of the world. */
export const isTurned = (y: number): boolean => y >= TURNED_Y && y < FAR_Y;
/** The same spot on the other side, there and back. */
export const turnSpot = (x: number, y: number): { x: number; y: number } => ({ x: MAP_W - 1 - x, y: isTurned(y) ? WORLD_H - 1 - (y - TURNED_Y) : TURNED_Y + WORLD_H - 1 - y });
const inRooms = (y: number) => y >= WORLD_H && y < DEEP_Y;
export const isRoom = inRooms;
export const isDeep = (y: number): boolean => (y >= DEEP_Y && y < TURNED_Y) || y >= FAR_DEEP_Y;
const floorAt = (x: number, y: number) => FLOORS.find((floor) => holds(floor, x, y));
/** How many floors under the ground: 0 out in the open, 1 in most caves. The guarded dungeons do not count. */
export const depthAt = (x: number, y: number): number => { if (!isDeep(y) || isKeep(y)) return 0; const floor = floorAt(x, y); return floor && floor.id !== "yard" ? floor.depth ?? 1 : 0; };

/** Half of what the 2.5D picture shows. */
const [SIGHT_X, SIGHT_Y] = [12.5, 10.5];
/** Whether two tiles belong to the same picture: near each other, and on the same floor. */
export function inSight(ax: number, ay: number, bx: number, by: number): boolean {
  if (inRooms(ay) || inRooms(by)) return inRooms(ay) && inRooms(by) && Math.floor(ax / VIEW_W) === Math.floor(bx / VIEW_W) && Math.floor(ay / VIEW_H) === Math.floor(by / VIEW_H);
  return sheetOf(ay) === sheetOf(by) && Math.abs(ax - bx) < SIGHT_X && Math.abs(ay - by) < SIGHT_Y;
}

/** The corner of the picture around a spot. It stops at the coast and stands still in dungeon rooms. */
export function cameraAt(x: number, y: number): { x: number; y: number } {
  if (inRooms(Math.round(y))) return { x: Math.floor(Math.round(x) / VIEW_W) * VIEW_W, y: Math.floor(Math.round(y) / VIEW_H) * VIEW_H };
  const [top, bottom] = sheetSpan(Math.round(y));
  const clamp = (value: number, from: number, to: number) => Math.max(from, Math.min(to, value));
  return { x: clamp(x + 0.5 - VIEW_W / 2, 0, MAP_W - VIEW_W), y: clamp(y + 0.5 - VIEW_H / 2, top, bottom - VIEW_H) };
}

// ---------------------------------------------------------------- the land between

const SOLID = new Set<TileType>(["cave_wall", "wall", "tree", "dead_tree", "water", "bog", "lava", "palisade", "tent", "tomb", "dummy", "cactus", "house", "torch", "npc", "crawl_door", "crawl_gate", "chest", "gate", "lever", "altar", "bookshelf", "epitaph", "stone_door", "hoard", "bell", "brazier", "slab", "waystone", "rift", "ship", "temple", "keep", "inn", "smithy", "mill", "barn", "plot", "statue", "lamp", "crates"]);

/** 0 to 1, the same for everybody. */
export function dice(x: number, y: number, salt: number): number {
  let n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(salt, 1274126177);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}
/** Smooth hills and valleys, `size` tiles wide. */
function swell(x: number, y: number, size: number, salt: number): number {
  const [gx, gy] = [Math.floor(x / size), Math.floor(y / size)];
  const ease = (t: number) => t * t * (3 - 2 * t);
  const [tx, ty] = [ease(x / size - gx), ease(y / size - gy)];
  const top = dice(gx, gy, salt) * (1 - tx) + dice(gx + 1, gy, salt) * tx;
  const low = dice(gx, gy + 1, salt) * (1 - tx) + dice(gx + 1, gy + 1, salt) * tx;
  return top * (1 - ty) + low * ty;
}

interface Biome { ground: TileType; /** Second ground, in patches. */ patch?: TileType; block: TileType; /** Share of the land where it stands thick. */ thick: number; pool?: TileType }
const MEADOW: Biome = { ground: "grass", patch: "dark_grass", block: "tree", thick: 0.32, pool: "water" };
const DUNES: Biome = { ground: "sand", block: "cactus", thick: 0.2, pool: "water" };
const BIOMES: Partial<Record<RegionId, Biome>> = {
  vale: MEADOW,
  forest: { ...MEADOW, patch: undefined, thick: 0.52 },
  warroad: { ground: "dark_grass", patch: "dirt", block: "dead_tree", thick: 0.3 },
  fortress: { ground: "dark_grass", patch: "dirt", block: "dead_tree", thick: 0.34 },
  swamp: { ground: "mud", patch: "dark_grass", block: "dead_tree", thick: 0.32, pool: "bog" },
  desert: DUNES,
  mirage: DUNES,
  pyramid: { ...DUNES, pool: undefined },
  necropolis: { ...DUNES, pool: undefined, thick: 0.1 },
  ruins: { ground: "sand", patch: "dark_grass", block: "dead_tree", thick: 0.28 },
  greyport: { ground: "snow", block: "dead_tree", thick: 0.2 },
  lastport: { ground: "sand", patch: "mud", block: "cactus", thick: 0.2 },
  dock_vale: { ...MEADOW, pool: undefined },
  dock_mirage: { ...DUNES, pool: undefined },
  glacier: { ground: "snow", block: "dead_tree", thick: 0.24, pool: "water" },
  ashlands: { ground: "basalt", block: "dead_tree", thick: 0.2, pool: "lava" },
  reef: { ground: "sand", patch: "mud", block: "cactus", thick: 0.22, pool: "water" },
  farms: { ...MEADOW, patch: undefined, thick: 0.18 },
  lake: { ...MEADOW, thick: 0.36 },
  hills: { ...MEADOW, thick: 0.26 },
  havoc: { ground: "dark_grass", patch: "dirt", block: "dead_tree", thick: 0.24 },
  canyon: { ...DUNES, pool: undefined, thick: 0.26 },
  oasis: DUNES,
  icelake: { ground: "snow", block: "dead_tree", thick: 0.22, pool: "water" },
  crater: { ground: "basalt", block: "dead_tree", thick: 0.18, pool: "lava" },
  wreck: { ground: "sand", patch: "mud", block: "cactus", thick: 0.18, pool: "water" },
  homeport: { ground: "grass", patch: "dark_grass", block: "tree", thick: 0.2 },
  thunder: { ground: "dark_grass", patch: "basalt", block: "dead_tree", thick: 0.24, pool: "water" },
  amber: { ground: "grass", patch: "dirt", block: "tree", thick: 0.44, pool: "water" },
  homestead: { ground: "grass", patch: "dark_grass", block: "tree", thick: 0.2 },
  ribs: { ground: "sand", patch: "mud", block: "dead_tree", thick: 0.18 },
  brink: { ground: "snow", block: "dead_tree", thick: 0.12 },
  garden: { ground: "dark_grass", patch: "snow", block: "tree", thick: 0.34, pool: "water" },
};

/** Roads from one opening to another, two tiles wide. `walled` ones cannot be left on the way. */
const ROADS: { from: [PlaceId, number, number]; to: [PlaceId, number, number]; walled?: TileType }[] = [
  { from: ["vale", 64, 23], to: ["farms", -1, 9] },
  { from: ["vale", 31, -1], to: ["caves", 14, 18] },
  { from: ["vale", 31, 46], to: ["forest", 10, -1] },
  { from: ["vale", -2, 24], to: ["dock_vale", 10, 3] },
  { from: ["farms", 15, -1], to: ["mine", 13, 12] },
  { from: ["farms", 32, 9], to: ["hills", -1, 9] },
  { from: ["farms", 15, 20], to: ["havoc", 13, -1] },
  { from: ["havoc", 13, 16], to: ["warroad", 13, -1] },
  { from: ["forest", -1, 5], to: ["lake", 26, 11] },
  { from: ["forest", 18, 5], to: ["warroad", -1, 5] },
  { from: ["forest", 5, 12], to: ["swamp", 5, -1] },
  { from: ["warroad", 18, 5], to: ["fortress", -1, 5], walled: "palisade" },
  { from: ["fortress", 8, -1], to: ["lair", 8, 12], walled: "cave_wall" },
  { from: ["warroad", 7, 12], to: ["crypt", 8, -1] },
  { from: ["swamp", 18, 7], to: ["crypt", -1, 7] },
  { from: ["dock_mirage", 10, 3], to: ["desert", -1, 4] },
  { from: ["greyport", 20, 3], to: ["glacier", -1, 6] },
  { from: ["lastport", 20, 3], to: ["reef", -1, 5] },
  { from: ["glacier", 18, 6], to: ["icelake", -1, 8] },
  { from: ["icelake", 28, 8], to: ["sanctum", -1, 6] },
  { from: ["sanctum", 18, 6], to: ["ashlands", -1, 6] },
  { from: ["ashlands", 18, 6], to: ["crater", -1, 9] },
  { from: ["reef", 18, 5], to: ["wreck", -1, 10] },
  { from: ["wreck", 28, 10], to: ["garden", -1, 5] },
  { from: ["garden", 18, 5], to: ["citadel", -1, 5] },
  { from: ["homeport", 20, 3], to: ["thunder", -1, 9] },
  { from: ["thunder", 14, 20], to: ["amber", 13, -1] },
  { from: ["amber", -1, 9], to: ["homestead", 30, 9] },
  { from: ["homestead", 14, 20], to: ["ribs", 14, -1] },
  { from: ["ribs", 14, 20], to: ["brink", 14, -1] },
  { from: ["desert", 18, 6], to: ["mirage", -1, 7] },
  { from: ["desert", 8, -1], to: ["canyon", 14, 20] },
  { from: ["necropolis", 34, 15], to: ["canyon", -1, 11] },
  { from: ["necropolis", 16, 32], to: ["desert", 1, -1] },
  { from: ["canyon", 30, 9], to: ["pyramid", 3, 9] },
  { from: ["desert", 10, 12], to: ["oasis", 13, -1] },
  { from: ["oasis", 26, 9], to: ["ruins", -1, 5] },
  { from: ["mirage", 10, -1], to: ["pyramid", 5, 9] },
  { from: ["mirage", 10, 16], to: ["ruins", 7, -1] },
  { from: ["burrow", 1, 3], to: ["desert", 18, 7] },
];

const grow = <T,>(value: T): T[][] => Array.from({ length: MAP_H }, () => Array.from({ length: MAP_W }, () => value));

function build(): { ground: TileType[][]; objects: TileType[][]; zones: ZoneId[][]; drawn: boolean[][] } {
  const ground = grow<TileType>("cave_wall");
  const objects = grow<TileType>("cave_wall");
  const zones = grow<ZoneId>("meadows");
  const drawn = grow(false);
  const rim = grow(false);
  const inland = (x: number, y: number) => x >= 0 && y >= 0 && x < MAP_W && y < WORLD_H;
  /** How far each place is from the tile in hand. Everything below asks for it, so it is measured once. */
  const spans = REGIONS.map((region) => [region.x, region.x + wide(region) - 1, region.y, region.y + tall(region) - 1]);
  const afar = new Float64Array(REGIONS.length);
  let [atX, atY, least0] = [-1, -1, 0];
  const measure = (x: number, y: number): number => {
    if (x === atX && y === atY) return least0;
    [atX, atY, least0] = [x, y, Infinity];
    for (let i = 0; i < spans.length; i += 1) {
      const [a, b, c, d] = spans[i];
      const dx = x < a ? a - x : x > b ? x - b : 0;
      const dy = y < c ? c - y : y > d ? y - d : 0;
      afar[i] = Math.sqrt(dx * dx + dy * dy);
      if (afar[i] < least0) least0 = afar[i];
    }
    return least0;
  };

  const owner = (x: number, y: number): (typeof REGIONS)[number] => {
    measure(x, y);
    let near = Infinity;
    for (let i = 0; i < REGIONS.length; i += 1) if (REGIONS[i].sky && afar[i] < near) near = afar[i];
    let best: (typeof REGIONS)[number] = REGIONS[0];
    let least = Infinity;
    for (let i = 0; i < REGIONS.length; i += 1) {
      const region = REGIONS[i];
      const far = afar[i];
      if (region.sky && far > near + 8) continue;
      // The mountain over a place without a sky reaches only a few steps.
      if (!region.sky && far > 2.4 + swell(x, y, 4, 12) * 2.4) continue;
      const score = region.sky ? far + (swell(x, y, 7, 20 + i) - 0.5) * 7 : far - 20;
      if (score < least) [best, least] = [region, score];
    }
    return best;
  };
  /** How much closer the next isle is than one would like: between two isles there is always sea. */
  const strait = (isle: IsleId, x: number, y: number): boolean => {
    let [own, other] = [Infinity, Infinity];
    measure(x, y);
    for (let i = 0; i < REGIONS.length; i += 1) { const far = afar[i]; if (REGIONS[i].isle === isle) own = Math.min(own, far); else other = Math.min(other, far); }
    return other - own < 7;
  };
  // A city ends at its walls.
  const zoneOf = (id: RegionId): ZoneId => (id === "vale" || id === "dock_vale" ? "meadows" : id === "mirage" || id === "dock_mirage" ? "desert" : id === "greyport" ? "glacier" : id === "lastport" ? "reef" : id === "homeport" ? "thunder" : id);

  /** What a biome grows on a tile. */
  const grows = (biome: Biome, x: number, y: number): TileType => {
    if (biome.pool && swell(x, y, 6, 13) > 0.8) return biome.pool;
    const dense = swell(x, y, 5, 14) < biome.thick;
    if (dice(x, y, 15) < (dense ? 0.5 : 0.045)) return biome.block;
    return biome.patch && swell(x, y, 6, 16) > 0.66 ? biome.patch : biome.ground;
  };
  /** How much land there is on a tile: every place of an isle adds to it, so that near places grow together. */
  const landAt = (isle: IsleId, x: number, y: number): number => {
    let sum = 0;
    measure(x, y);
    for (let i = 0; i < REGIONS.length; i += 1) if (afar[i] < 50 && REGIONS[i].isle === isle && !REGIONS[i].id.startsWith("dock")) sum += Math.exp(-afar[i] / 8.5);
    return sum + (swell(x, y, 6, 17) - 0.5) * 0.2 + (swell(x, y, 17, 27) - 0.5) * 0.12;
  };
  const biomeOf = (id: RegionId) => BIOMES[id] ?? MEADOW;

  for (let y = 0; y < WORLD_H; y += 1) {
    for (let x = 0; x < MAP_W; x += 1) {
      // The high sea belongs to whoever is nearest, and nothing grows on it.
      if (measure(x, y) > 30) { zones[y][x] = zoneOf(REGIONS[afar.indexOf(least0)].id); ground[y][x] = "water"; continue; }
      const region = owner(x, y);
      zones[y][x] = zoneOf(region.id);
      const land = landAt(region.isle, x, y);
      const edge = Math.min(x, y, MAP_W - 1 - x, WORLD_H - 1 - y);
      ground[y][x] = land < 0.27 || edge < 3 || strait(region.isle, x, y) ? "water" : !region.sky ? "cave_wall" : land < 0.36 ? "sand" : grows(biomeOf(region.id), x, y);
    }
  }

  for (const place of PLACES) {
    const region = REGIONS.find((entry) => entry.id === place.id);
    const [w, h] = [wide(place), tall(place)];
    MAPS[place.id].forEach((line, j) => [...line].forEach((ch, i) => {
      const [x, y] = [place.x + i, place.y + j];
      drawn[y][x] = true;
      let tile = charToTile(ch);
      zones[y][x] = ["mirage", "greyport", "lastport", "homeport"].includes(place.id) ? (place.id as ZoneId) : region ? zoneOf(region.id) : place.zone!;
      if (place.id === "vale") zones[y][x] = "village";
      // Open places have no fence: what stood at the edge of their screen thins out into the land.
      const rows = STRETCHED.has(place.id) ? 2 : 1;
      const edge = i < rows || j < rows || i >= w - rows || j >= h - rows;
      if (edge && region?.sky && place.id !== "fortress" && place.id !== "vale" && ["tree", "dead_tree", "cave_wall"].includes(tile) && dice(x, y, 18) < 0.72) { tile = biomeOf(region.id).ground; rim[y][x] = true; }
      ground[y][x] = tile;
    }));
  }

  // The mouths of the dungeons, with free ground around them.
  for (const depth of DEPTHS) {
    const { x, y } = mouthOf(depth);
    const floor = biomeOf(depth.door.place as RegionId).ground;
    ground[y][x] = "crawl_door";
    for (const [i, j] of [[-1, -1], [0, -1], [1, -1], [0, -2]]) if (SOLID.has(ground[y + j][x + i])) ground[y + j][x + i] = depth.door.place === "citadel" ? "crypt_floor" : floor;
  }

  // And of the new caves.
  for (const { place, x, y } of MOUTHS) {
    const spot = at(place, x, y);
    for (let j = -1; j <= 2; j += 1) for (let i = -1; i <= 1; i += 1) if (SOLID.has(ground[spot.y + j][spot.x + i])) ground[spot.y + j][spot.x + i] = biomeOf(place).ground;
    ground[spot.y][spot.x] = "stairs_down";
  }

  // What stands far away and opens a door of the Necropolis, with free ground around it.
  for (const { place, x, y } of DEVICES) {
    if (x < 0 || isTombZone(place)) continue;
    const spot = at(place, x, y);
    for (let j = -1; j <= 1; j += 1) for (let i = -1; i <= 1; i += 1) if (["tree", "dead_tree", "cactus", "tomb"].includes(ground[spot.y + j][spot.x + i])) ground[spot.y + j][spot.x + i] = biomeOf(place as RegionId).ground;
    ground[spot.y][spot.x] = "lever";
  }
  // Upstairs is up: there the way on climbs, and the way back goes down.
  for (const id of ["tombup1", "tombup2", "tombup3"] as const) {
    for (const [spot, tile] of [[TOMB_FLOORS[id].back, "stairs_down"], ...TOMB_FLOORS[id].on.map((way) => [way, "stairs_up"])] as [[number, number], TileType][]) { const { x, y } = at(id, ...spot); ground[y][x] = tile; }
  }
  { const { x, y } = at("tomb", ...TOMB_FLOORS.tomb.on[0]); ground[y][x] = "stairs_up"; }

  // Every pier has open water before it.
  for (const place of PLACES) {
    if (!["dock_vale", "dock_mirage", "greyport", "lastport", "homeport"].includes(place.id)) continue;
    for (let y = place.y - 1; y <= place.y + tall(place); y += 1) for (let x = Math.max(0, place.x - 14); x < place.x + 4; x += 1) if (!drawn[y][x]) ground[y][x] = "water";
  }

  // Roads: the cheapest way over the land, so that they bend around what is in the way.
  const paved = grow(false);
  const walls: { x: number; y: number; tile: TileType }[] = [];
  for (const road of ROADS) {
    const start = at(...road.from);
    const end = at(...road.to);
    const key = (x: number, y: number) => y * MAP_W + x;
    const [first, goal] = [key(start.x, start.y), key(end.x, end.y)];
    const free = (x: number, y: number) => inland(x, y) && x > 3 && y > 3 && x < MAP_W - 4 && y < WORLD_H - 4 && !drawn[y][x];
    const fits = (x: number, y: number) => (free(x, y) && free(x + 1, y) && free(x, y + 1) && free(x + 1, y + 1)) || key(x, y) === goal || key(x, y) === first;
    const cost = new Float64Array(MAP_W * WORLD_H).fill(Infinity);
    const from = new Int32Array(MAP_W * WORLD_H).fill(-1);
    cost[first] = 0;
    // Never less than what is left to walk: the search leans towards the goal.
    const left = (x: number, y: number) => (Math.abs(x - end.x) + Math.abs(y - end.y)) * 0.2;
    const open = [{ ...start, sum: 0, hope: left(start.x, start.y) }];
    /** A heap: the cheapest spot is always the first. */
    const push = (spot: { x: number; y: number; sum: number; hope: number }) => { let i = open.push(spot) - 1; while (i > 0) { const up = (i - 1) >> 1; if (open[up].hope <= open[i].hope) break; [open[up], open[i]] = [open[i], open[up]]; i = up; } };
    const pull = () => { const top = open[0]; const last = open.pop()!; if (open.length > 0) { open[0] = last; for (let i = 0; ;) { let low = i; for (const k of [i * 2 + 1, i * 2 + 2]) if (k < open.length && open[k].hope < open[low].hope) low = k; if (low === i) break; [open[low], open[i]] = [open[i], open[low]]; i = low; } } return top; };
    while (open.length > 0) {
      const spot = pull();
      const here = key(spot.x, spot.y);
      if (here === goal) break;
      if (spot.sum > cost[here]) continue;
      for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const [x, y] = [spot.x + i, spot.y + j];
        if (!inland(x, y) || !fits(x, y)) continue;
        const tile = ground[y][x];
        const sum = spot.sum + 1 + swell(x, y, 4, 19) * 4 + (tile === "water" || tile === "bog" || tile === "lava" ? 6 : tile === "cave_wall" ? 3 : 0) - (paved[y][x] ? 0.8 : 0);
        if (sum >= cost[key(x, y)]) continue;
        cost[key(x, y)] = sum;
        from[key(x, y)] = here;
        push({ x, y, sum, hope: sum + left(x, y) });
      }
    }
    if (from[goal] < 0) throw new Error(`No room for the road from ${road.from[0]} to ${road.to[0]}`);
    const path = [goal];
    while (from[path[0]] >= 0) path.unshift(from[path[0]]);
    const tiles = path.flatMap((entry) => { const [x, y] = [entry % MAP_W, Math.floor(entry / MAP_W)]; return [[x, y], [x + 1, y], [x, y + 1], [x + 1, y + 1]]; }).filter(([x, y]) => !drawn[y][x]);
    const lies = new Set(tiles.map(([x, y]) => `${x},${y}`));
    for (const [x, y] of tiles) {
      const mountain = ground[y][x] === "cave_wall";
      paved[y][x] = true;
      ground[y][x] = mountain ? "cave_floor" : "dirt";
    }
    // A road opens the fence it runs into.
    for (const [id, i, j] of [road.from, road.to]) {
      const place = PLACES.find((entry) => entry.id === id)!;
      const region = REGIONS.find((entry) => entry.id === id);
      if (!region?.sky) continue;
      const mouth = at(id, i, j);
      const [x, y] = [Math.max(place.x, Math.min(place.x + wide(place) - 1, mouth.x)), Math.max(place.y, Math.min(place.y + tall(place) - 1, mouth.y))];
      const [ix, iy] = [mouth.x < place.x ? 1 : mouth.x >= place.x + wide(place) ? -1 : 0, mouth.y < place.y ? 1 : mouth.y >= place.y + tall(place) ? -1 : 0];
      for (let deep = 0; deep < (STRETCHED.has(id) ? 3 : 2); deep += 1) for (const step of [0, 1]) {
        const spot = { x: x + ix * deep + (iy ? step : 0), y: y + iy * deep + (ix ? step : 0) };
        if (["cave_wall", "tree", "dead_tree", "cactus"].includes(ground[spot.y]?.[spot.x])) ground[spot.y][spot.x] = biomeOf(region.id).ground;
      }
    }
    if (road.walled) {
      // Twice as thick at both ends, where it has to close the whole mouth of a large place.
      for (const [x, y] of tiles) for (const thick of [road.walled === "cave_wall" || [start, end].some((mouth) => Math.max(Math.abs(mouth.x - x), Math.abs(mouth.y - y)) <= 3) ? 2 : 1]) for (let j = -thick; j <= thick; j += 1) for (let i = -thick; i <= thick; i += 1) if (!lies.has(`${x + i},${y + j}`) && !drawn[y + j][x + i]) walls.push({ x: x + i, y: y + j, tile: road.walled });
    }
  }
  for (const { x, y, tile } of walls) ground[y][x] = tile;

  // Ground nobody could ever reach is grown over.
  const seen = grow(false);
  const queue: number[][] = [];
  for (const { x, y } of [at("vale", 32, 27), at("dock_mirage", 8, 3), at("greyport", 8, 4), at("lastport", 8, 4), at("homeport", 8, 4)]) {
    queue.push([x, y]);
    seen[y][x] = true;
  }
  while (queue.length > 0) {
    const [x, y] = queue.pop()!;
    for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
      if (!inland(nx, ny) || seen[ny][nx] || (SOLID.has(ground[ny][nx]) && ground[ny][nx] !== "gate")) continue;
      seen[ny][nx] = true;
      queue.push([nx, ny]);
    }
  }
  for (let y = 0; y < WORLD_H; y += 1) for (let x = 0; x < MAP_W; x += 1) {
    if (seen[y][x] || (drawn[y][x] && !rim[y][x]) || SOLID.has(ground[y][x])) continue;
    const region = owner(x, y);
    ground[y][x] = landAt(region.isle, x, y) < 0.36 ? "water" : region.sky ? biomeOf(region.id).block : "cave_wall";
  }

  for (let y = 0; y < MAP_H; y += 1) for (let x = 0; x < MAP_W; x += 1) objects[y][x] = ground[y][x];
  // Under a torch lies whatever the floor of its place is.
  for (const place of PLACES) MAPS[place.id].forEach((line, j) => [...line].forEach((ch, i) => {
    const keep = place.id.endsWith("_keep") ? KEEP_LOOKS[place.zone as KeepId] : null;
    // Neither does what stands about in a dungeon have ground of its own.
    if (ch !== "T" && !(keep && ch === keep.decor && !"LC".includes(ch))) return;
    const floor: Partial<Record<string, TileType>> = { fortress: "dirt", crypt: "crypt_floor", sanctum: "crypt_floor", citadel: "crypt_floor", vale: "cobble", yard: "cobble", sewers: "crypt_floor", barrow: "crypt_floor", icecave: "snow", havoc: "dirt", oasis: "sand", mirage: "cobble", greyport: "cobble", homeport: "cobble", hive: "sand", cistern: "crypt_floor", veins: "basalt", trench: "mud", lastport: "cobble", pyramid: "sand", quarry: "sand", furnace: "basalt", greenhouse: "dark_grass", roots: "dark_grass" };
    const realm = realmOfZone(place.zone ?? "");
    if (realm) { ground[place.y + j][place.x + i] = charToTile(realm.soil.floor); return; }
    ground[place.y + j][place.x + i] = floor[place.id.replace(/[23]$/, "")] ?? (keep ? charToTile(keep.floor) : place.id.startsWith("ruins") || place.zone === "undertomb" || place.zone === "queens" ? "crypt_floor" : place.zone && isTombZone(place.zone) ? "sand" : place.id.startsWith("pyramid") ? "sand" : "cave_floor");
  }));
  turn(ground, objects, zones, drawn);
  // The sea around each realm, and whose land each tile is.
  for (let y = FAR_Y; y < FAR_DEEP_Y; y += 1) for (let x = 0; x < MAP_W; x += 1) {
    const i = Math.floor((y - FAR_Y) / SLOT_H) * 3 + Math.floor(x / SLOT_W);
    const place = REALM_LANDS[Math.min(i, REALM_LANDS.length - 1)];
    const { id, soil } = REALMS[Math.min(i, REALMS.length - 1)];
    const [lx, ly] = [x - place.x, y - place.y];
    const inside = lx >= 0 && ly >= 0 && lx < LAND_W && ly < LAND_H;
    if (!inside) ground[y][x] = objects[y][x] = "water";
    else if (objects[y][x] === "torch") ground[y][x] = charToTile(soil.ground);
    const part = inside ? landPart(id, lx, ly) : lx < LAND_W / 2 ? "one" : "three";
    zones[y][x] = `${id}_${part}`;
    drawn[y][x] = inside && part === "port";
  }
  return { ground, objects, zones, drawn };
}

/** What a thing of this side is on the other. */
const OTHER: Partial<Record<TileType, TileType>> = {
  water: "mirror", bog: "mirror", ship: "mirror", gate: "dirt", merchant: "cobble", board: "cobble", waystone: "cobble", statue: "cobble", crops: "dark_grass", crawl_door: "tomb", stairs_up: "tomb", stairs_down: "tomb", bell: "tomb", brazier: "torch", slab: "tomb", lever: "tomb", altar: "tomb",
};
const TURNED_ZONE: Partial<Record<IsleId, ZoneId>> = { vale: "turned_vale", mirage: "turned_mirage", eclipse: "turned_eclipse", broken: "turned_broken", fifth: "turned_vale" };
/** Lays the turned world: the isles once more, back to front, on a sea one can walk on. */
const nearestIsle = (x: number, y: number): IsleId => {
  let nearest: (typeof REGIONS)[number] = REGIONS[0];
  let least = Infinity;
  for (const region of REGIONS) {
    const [dx, dy] = [region.x + wide(region) / 2 - x, region.y + tall(region) / 2 - y];
    if (dx * dx + dy * dy < least) [nearest, least] = [region, dx * dx + dy * dy];
  }
  return nearest.isle;
};
function turn(ground: TileType[][], objects: TileType[][], zones: ZoneId[][], drawn: boolean[][]): void {
  const isles: IsleId[] = [];
  for (let y = TURNED_Y; y < FAR_Y; y += 1) for (let x = 0; x < MAP_W; x += 1) {
    const from = turnSpot(x, y);
    const rim = Math.min(x, MAP_W - 1 - x, y - TURNED_Y, FAR_Y - 1 - y) < 2;
    const flip = (tile: TileType): TileType => (rim ? "cave_wall" : OTHER[tile] ?? tile);
    objects[y][x] = flip(objects[from.y][from.x]);
    ground[y][x] = flip(ground[from.y][from.x]);
    drawn[y][x] = drawn[from.y][from.x];
    zones[y][x] = TURNED_ZONE[isles[(from.y >> 2) * MAP_W + (from.x >> 2)] ??= nearestIsle((from.x | 3) - 1, (from.y | 3) - 1)]!;
  }
  const seen = new Set<number>();
  const begin = turnSpot(at("citadel", 15, 5).x, at("citadel", 15, 5).y);
  const queue = [begin.y * MAP_W + begin.x];
  seen.add(queue[0]);
  while (queue.length > 0) {
    const spot = queue.pop()!;
    const [x, y] = [spot % MAP_W, Math.floor(spot / MAP_W)];
    for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
      const next = ny * MAP_W + nx;
      if (ny < TURNED_Y || ny >= FAR_Y || nx < 0 || nx >= MAP_W || seen.has(next) || SOLID.has(objects[ny][nx])) continue;
      seen.add(next);
      queue.push(next);
    }
  }
  for (let y = TURNED_Y; y < FAR_Y; y += 1) for (let x = 0; x < MAP_W; x += 1) if (!seen.has(y * MAP_W + x) && !SOLID.has(objects[y][x])) ground[y][x] = objects[y][x] = "cave_wall";
}

const world = build();
/** What the ground is made of, also under people and torches. */
export const GROUND_GRID: TileType[][] = world.ground;
/** What stands on each tile. world.ts adds the people. */
export const TILE_GRID: TileType[][] = world.objects;
/** Land that was not drawn by hand. */
export const isWild = (x: number, y: number): boolean => world.drawn[y]?.[x] === false;
export const zoneAt = (x: number, y: number): ZoneId => world.zones[y]?.[x] ?? "meadows";

const roofed = new Set<ZoneId>([...REGIONS.filter((region) => !region.sky).map((region) => region.id as ZoneId), "caves"]);
/** Clouds pass over the open land only. */
export const hasSky = (x: number, y: number): boolean => isFar(y) || (y < WORLD_H && !roofed.has(zoneAt(x, y)));
/** The isle a spot of the open land belongs to. */
export function isleAt(x: number, y: number): IsleId {
  if (y >= FAR_Y) return realmOfZone(zoneAt(Math.round(x), Math.round(y)))?.id ?? "draft";
  const spot = isTurned(y) ? turnSpot(x, y) : { x, y };
  const far = (region: Place) => Math.hypot(region.x + wide(region) / 2 - spot.x, region.y + tall(region) / 2 - spot.y);
  return [...REGIONS].sort((a, b) => far(a) - far(b))[0].isle;
}
/** The part of a floor under the ground that belongs together, for the small map. */
export function floorBounds(x: number, y: number): { x: number; y: number; w: number; h: number } | null {
  if (inRooms(y)) return { x: Math.floor(x / VIEW_W) * VIEW_W, y: Math.floor(y / VIEW_H) * VIEW_H, w: VIEW_W, h: VIEW_H };
  if (isTurned(y)) return { x: 0, y: TURNED_Y, w: MAP_W, h: WORLD_H };
  if (isFar(y)) return { x: Math.floor(x / SLOT_W) * SLOT_W, y: FAR_Y + Math.floor((y - FAR_Y) / SLOT_H) * SLOT_H, w: SLOT_W, h: SLOT_H };
  const floor = floorAt(x, y);
  return floor ? { x: floor.x, y: floor.y, w: wide(floor), h: tall(floor) } : null;
}

const spotIn = (id: PlaceId, ch: string): [number, number] => { const y = MAPS[id].findIndex((row) => row.includes(ch)); return [MAPS[id][y].indexOf(ch), y]; };
/** A floor of the Necropolis, by where one stands. */
export const tombAt = (x: number, y: number): TombId | null => { const id = y >= DELVE_Y ? floorAt(x, y)?.id : undefined; return id && id in TOMBS ? (id as TombId) : null; };
const tombStair = (from: TombId, way: number, to: TombId): [[PlaceId, number, number], [PlaceId, number, number]] => [[from, ...TOMB_FLOORS[from].on[way]], [to, ...TOMB_FLOORS[to].back]];
/** Stairs, both ends. Whoever steps on one comes out below the other, on open floor. */
const STAIRS: [[PlaceId, number, number], [PlaceId, number, number]][] = [
  [["pyramid", 5, 5], ["pyramid1", 8, 2]],
  [["pyramid1", 22, 13], ["pyramid2", 12, 2]],
  [["pyramid2", 13, 13], ["pyramid3", 1, 5]],
  [["ruins", 8, 6], ["ruins1", 12, 2]],
  [["ruins1", 12, 13], ["ruins2", 1, 5]],
  [["burrow", 1, 1], ["burrows", 2, 1]],
  [["burrows", 30, 9], ["ruins1", 1, 7]],
  [["vale", 19, 42], ["sewers", 20, 2]],
  [["lake", 23, 12], ["sewers", 3, 16]],
  [["mine", 13, 9], ["deepmine", 6, 3]],
  [["hills", 12, 17], ["deepmine", 27, 14]],
  [["hills", 15, 5], ["barrow", 2, 2]],
  [["icelake", 20, 4], ["icecave", 4, 6]],
  [["forest", 3, 1], ["hive", 5, 11]],
  [["oasis", 22, 15], ["cistern", 5, 12]],
  [["crater", 4, 15], ["veins", 5, 10]],
  [["wreck", 14, 13], ["trench", 5, 11]],
  ...REALMS.map(({ id }): [[PlaceId, number, number], [PlaceId, number, number]] => { const { x, y } = downAt(id); return [[`${id}_land`, x, y], [`${id}_hall`, 5, 11]]; }),
  ...MOUTHS.map(({ id, place, x, y }): [[PlaceId, number, number], [PlaceId, number, number]] => [[place, x, y], [id, ...spotIn(id, "<")]]),
  ...TOMB_MOUTHS.map(({ to, x, y }): [[PlaceId, number, number], [PlaceId, number, number]] => [["necropolis", x, y], [to, ...TOMB_FLOORS[to].back]]),
  tombStair("tomb", 0, "tombup1"), tombStair("tombup1", 0, "tombup2"), tombStair("tombup2", 0, "tombup3"),
  tombStair("tomb", 1, "tombdn1"), tombStair("tombdn1", 0, "tombdn2"), tombStair("tombdn2", 0, "tombdn3"),
  ...DELVES.flatMap(({ id }) => { const floors = floorsOf(id); return [0, 1].map((i): [[PlaceId, number, number], [PlaceId, number, number]] => [[floors[i], ...spotIn(floors[i], ">")], [floors[i + 1], ...spotIn(floors[i + 1], "<")]]); }),
];
const links = new Map<number, { x: number; y: number }>();
for (const [a, b] of STAIRS) {
  const [one, two] = [at(...a), at(...b)];
  links.set(one.y * MAP_W + one.x, { x: two.x, y: two.y + 1 });
  links.set(two.y * MAP_W + two.x, { x: one.x, y: one.y + 1 });
}
/** Where the stairs on this tile lead. */
export const stairsAt = (x: number, y: number): { x: number; y: number } | null => links.get(y * MAP_W + x) ?? null;
