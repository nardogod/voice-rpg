import type { IsleId, TileType, ZoneId } from "../types";
import { MAPS, charToTile } from "./maps";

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

export const MAP_W = 180;
/** The end of the open land. The dungeon rooms begin here. */
export const WORLD_H = 156;
/** Where the floors under the ground begin. */
export const DEEP_Y = WORLD_H + VIEW_H * 2;
/** Where the world begins again, seen from the other side. */
export const TURNED_Y = DEEP_Y + 60;
export const MAP_H = TURNED_Y + WORLD_H;

export type PlaceId = keyof typeof MAPS;
interface Place { id: PlaceId; x: number; y: number }
interface Region extends Place { isle: IsleId; name: string; namePt: string; level: string; /** Under the open sky. */ sky: boolean }

/** Places on the world map. The zone of each one reaches as far as the land around it. */
export const REGIONS = [
  { id: "vale", isle: "vale", x: 12, y: 4, name: "Vale", namePt: "Vale", level: "1–7", sky: true },
  { id: "mine", isle: "vale", x: 43, y: 8, name: "Abandoned Mine", namePt: "Mina Abandonada", level: "4–9", sky: false },
  { id: "lair", isle: "vale", x: 78, y: 8, name: "Dragon's Lair", namePt: "Covil do Dragão", level: "13+", sky: false },
  { id: "forest", isle: "vale", x: 14, y: 32, name: "Wolf Forest", namePt: "Floresta dos Lobos", level: "2–4", sky: true },
  { id: "warroad", isle: "vale", x: 44, y: 30, name: "War Road", namePt: "Estrada da Guerra", level: "6–9", sky: true },
  { id: "fortress", isle: "vale", x: 77, y: 31, name: "Orc Fortress", namePt: "Fortaleza Orc", level: "9–12", sky: true },
  { id: "swamp", isle: "vale", x: 13, y: 54, name: "Mist Swamp", namePt: "Pântano da Névoa", level: "2–4", sky: true },
  { id: "crypt", isle: "vale", x: 44, y: 55, name: "Forgotten Crypt", namePt: "Cripta Esquecida", level: "5–10", sky: false },
  { id: "desert", isle: "mirage", x: 123, y: 48, name: "Minotaur Desert", namePt: "Deserto dos Minotauros", level: "8–10", sky: true },
  { id: "glacier", isle: "eclipse", x: 36, y: 91, name: "Mute Glacier", namePt: "Geleira Muda", level: "15–18", sky: true },
  { id: "sanctum", isle: "eclipse", x: 68, y: 90, name: "Temple of the Eclipse", namePt: "Templo do Eclipse", level: "17–20", sky: false },
  { id: "ashlands", isle: "eclipse", x: 100, y: 89, name: "Slag Lands", namePt: "Terras de Escória", level: "13–16", sky: true },
  { id: "reef", isle: "broken", x: 58, y: 130, name: "The Dry Reef", namePt: "Recife Seco", level: "19–21", sky: true },
  { id: "garden", isle: "broken", x: 90, y: 130, name: "The Glass Garden", namePt: "Jardim de Vidro", level: "22–25", sky: true },
  { id: "citadel", isle: "broken", x: 122, y: 130, name: "The Broken Citadel", namePt: "Cidadela Partida", level: "26–30", sky: false },
  { id: "mirage", isle: "mirage", x: 149, y: 46, name: "Mirage", namePt: "Miragem", level: "8+", sky: true },
  { id: "pyramid", isle: "mirage", x: 153, y: 24, name: "Bull Pyramid", namePt: "Pirâmide do Touro", level: "9–14", sky: true },
  { id: "ruins", isle: "mirage", x: 148, y: 72, name: "Hushed Ruins", namePt: "Ruínas Caladas", level: "8–12", sky: true },
  { id: "dock_vale", isle: "vale", x: 3, y: 26, name: "Vale Pier", namePt: "Píer do Vale", level: "", sky: true },
  { id: "dock_mirage", isle: "mirage", x: 111, y: 50, name: "Mirage Pier", namePt: "Píer de Miragem", level: "", sky: true },
  { id: "greyport", isle: "eclipse", x: 9, y: 91, name: "Greyport", namePt: "Porto Cinza", level: "13+", sky: true },
  { id: "lastport", isle: "broken", x: 31, y: 131, name: "Last Port", namePt: "Último Porto", level: "19+", sky: true },
] as const satisfies readonly Region[];
type RegionId = (typeof REGIONS)[number]["id"];

/** A small place inside the land of another. */
const SPOTS: (Place & { zone: ZoneId })[] = [{ id: "burrow", x: 143, y: 66, zone: "desert" }];

/** Rooms of the dungeons people enter with a key. Each fills one screen and the camera stands still there. */
export const ROOMS: (Place & { zone: ZoneId })[] = (["belfry", "maze"] as const).flatMap((zone, row) =>
  ([1, 2, 3] as const).map((n, col) => ({ id: `${zone}${n}` as PlaceId, x: col * VIEW_W, y: WORLD_H + row * VIEW_H, zone })),
);

/** Floors under the ground, far enough apart that none can be seen from another. */
export const FLOORS: (Place & { zone: ZoneId })[] = [
  { id: "pyramid1", x: 10, y: DEEP_Y + 7, zone: "pyramid" },
  { id: "pyramid2", x: 46, y: DEEP_Y + 7, zone: "pyramid" },
  { id: "pyramid3", x: 84, y: DEEP_Y + 7, zone: "pyramid" },
  { id: "ruins1", x: 10, y: DEEP_Y + 32, zone: "ruins" },
  { id: "ruins2", x: 48, y: DEEP_Y + 32, zone: "ruins" },
  { id: "burrows", x: 78, y: DEEP_Y + 32, zone: "burrows" },
];

const PLACES: readonly (Place & { zone?: ZoneId })[] = [...REGIONS, ...SPOTS, ...ROOMS, ...FLOORS];
const wide = (place: Place) => MAPS[place.id][0].length;
const tall = (place: Place) => MAPS[place.id].length;
const holds = (place: Place, x: number, y: number) => x >= place.x && y >= place.y && x < place.x + wide(place) && y < place.y + tall(place);

/** A tile of a place, counted from its own corner. */
export const at = (id: PlaceId, x: number, y: number): { x: number; y: number } => {
  const place = PLACES.find((entry) => entry.id === id)!;
  return { x: place.x + x, y: place.y + y };
};
export const sizeOf = (id: PlaceId): { w: number; h: number } => ({ w: MAPS[id][0].length, h: MAPS[id].length });

/** The other side of the world. */
export const isTurned = (y: number): boolean => y >= TURNED_Y;
/** The same spot on the other side, there and back. */
export const turnSpot = (x: number, y: number): { x: number; y: number } => ({ x: MAP_W - 1 - x, y: isTurned(y) ? WORLD_H - 1 - (y - TURNED_Y) : TURNED_Y + WORLD_H - 1 - y });
const inRooms = (y: number) => y >= WORLD_H && y < DEEP_Y;
export const isRoom = inRooms;
export const isDeep = (y: number): boolean => y >= DEEP_Y && !isTurned(y);
const floorAt = (x: number, y: number) => FLOORS.find((floor) => holds(floor, x, y));

/** Half of what the 2.5D picture shows. */
const [SIGHT_X, SIGHT_Y] = [12.5, 10.5];
/** Whether two tiles belong to the same picture: near each other, and on the same floor. */
export function inSight(ax: number, ay: number, bx: number, by: number): boolean {
  if (inRooms(ay) || inRooms(by)) return inRooms(ay) && inRooms(by) && Math.floor(ax / VIEW_W) === Math.floor(bx / VIEW_W) && Math.floor(ay / VIEW_H) === Math.floor(by / VIEW_H);
  return isDeep(ay) === isDeep(by) && isTurned(ay) === isTurned(by) && Math.abs(ax - bx) < SIGHT_X && Math.abs(ay - by) < SIGHT_Y;
}

/** The corner of the picture around a spot. It stops at the coast and stands still in dungeon rooms. */
export function cameraAt(x: number, y: number): { x: number; y: number } {
  if (inRooms(Math.round(y))) return { x: Math.floor(Math.round(x) / VIEW_W) * VIEW_W, y: Math.floor(Math.round(y) / VIEW_H) * VIEW_H };
  const [top, bottom] = isTurned(Math.round(y)) ? [TURNED_Y, MAP_H] : isDeep(Math.round(y)) ? [DEEP_Y, TURNED_Y] : [0, WORLD_H];
  const clamp = (value: number, from: number, to: number) => Math.max(from, Math.min(to, value));
  return { x: clamp(x + 0.5 - VIEW_W / 2, 0, MAP_W - VIEW_W), y: clamp(y + 0.5 - VIEW_H / 2, top, bottom - VIEW_H) };
}

/** The first map had a screen for each place, three to a row. Old saves still speak of it. */
export function fromOldMap(x: number, y: number): { x: number; y: number } {
  const [col, row] = [Math.floor(x / VIEW_W), Math.floor(y / VIEW_H)];
  if (row >= 5) return { x, y: y - VIEW_H * 5 + WORLD_H };
  const place = REGIONS[row * 3 + col];
  // The first town has grown to the west and the south since: its old corner lies ten steps in.
  return place ? { x: place.x + (x % VIEW_W) + (place.id === "vale" ? 10 : 0), y: place.y + (y % VIEW_H) } : { x, y };
}

// ---------------------------------------------------------------- the land between

const SOLID = new Set<TileType>(["cave_wall", "wall", "tree", "dead_tree", "water", "bog", "lava", "palisade", "tent", "tomb", "cactus", "house", "torch", "npc", "crawl_door", "crawl_gate", "chest", "gate", "lever", "altar", "bookshelf", "epitaph", "stone_door", "hoard", "bell", "brazier", "slab", "waystone", "rift", "ship"]);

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
  ruins: { ground: "sand", patch: "dark_grass", block: "dead_tree", thick: 0.28 },
  greyport: { ground: "snow", block: "dead_tree", thick: 0.2 },
  lastport: { ground: "sand", patch: "mud", block: "cactus", thick: 0.2 },
  dock_vale: { ...MEADOW, pool: undefined },
  dock_mirage: { ...DUNES, pool: undefined },
  glacier: { ground: "snow", block: "dead_tree", thick: 0.24, pool: "water" },
  ashlands: { ground: "basalt", block: "dead_tree", thick: 0.2, pool: "lava" },
  reef: { ground: "sand", patch: "mud", block: "cactus", thick: 0.22, pool: "water" },
  garden: { ground: "dark_grass", patch: "snow", block: "tree", thick: 0.34, pool: "water" },
};

/** Roads from one opening to another, two tiles wide. `walled` ones cannot be left on the way. */
const ROADS: { from: [PlaceId, number, number]; to: [PlaceId, number, number]; walled?: TileType }[] = [
  { from: ["vale", 28, 5], to: ["mine", -1, 5] },
  { from: ["vale", 20, 22], to: ["forest", 10, -1] },
  { from: ["vale", 9, 22], to: ["forest", 10, -1] },
  { from: ["vale", -2, 13], to: ["dock_vale", 7, -1] },
  { from: ["mine", 13, 12], to: ["warroad", 13, -1] },
  { from: ["forest", 18, 5], to: ["warroad", -1, 5] },
  { from: ["forest", 5, 12], to: ["swamp", 5, -1] },
  { from: ["warroad", 18, 5], to: ["fortress", -1, 5], walled: "palisade" },
  { from: ["fortress", 8, -1], to: ["lair", 8, 12], walled: "cave_wall" },
  { from: ["warroad", 7, 12], to: ["crypt", 8, -1] },
  { from: ["swamp", 18, 7], to: ["crypt", -1, 7] },
  { from: ["dock_vale", 10, 3], to: ["forest", 10, -1] },
  { from: ["dock_mirage", 10, 3], to: ["desert", -1, 4] },
  { from: ["greyport", 20, 3], to: ["glacier", -1, 6] },
  { from: ["lastport", 20, 3], to: ["reef", -1, 5] },
  { from: ["sanctum", 18, 6], to: ["ashlands", -1, 6] },
  { from: ["glacier", 18, 6], to: ["sanctum", -1, 6] },
  { from: ["reef", 18, 5], to: ["garden", -1, 5] },
  { from: ["garden", 18, 5], to: ["citadel", -1, 5] },
  { from: ["desert", 18, 6], to: ["mirage", -1, 7] },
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
  /** How far a tile is from a place, with ragged edges. */
  const away = (place: Place, x: number, y: number) => Math.hypot(Math.max(place.x - x, 0, x - (place.x + wide(place) - 1)), Math.max(place.y - y, 0, y - (place.y + tall(place) - 1)));

  const owner = (x: number, y: number): (typeof REGIONS)[number] => {
    let best: (typeof REGIONS)[number] = REGIONS[0];
    let least = Infinity;
    for (const [i, region] of REGIONS.entries()) {
      const far = away(region, x, y);
      // The mountain over a place without a sky reaches only a few steps.
      if (!region.sky && far > 2.4 + swell(x, y, 4, 12) * 2.4) continue;
      const score = region.sky ? far + (swell(x, y, 7, 20 + i) - 0.5) * 7 : far - 20;
      if (score < least) [best, least] = [region, score];
    }
    return best;
  };
  // A city ends at its walls.
  const zoneOf = (id: RegionId): ZoneId => (id === "vale" || id === "dock_vale" ? "meadows" : id === "mirage" || id === "dock_mirage" ? "desert" : id === "greyport" ? "glacier" : id === "lastport" ? "reef" : id);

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
    for (const region of REGIONS) if (region.isle === isle && !region.id.startsWith("dock")) sum += Math.exp(-away(region, x, y) / 5.2);
    return sum + (swell(x, y, 6, 17) - 0.5) * 0.2 + (swell(x, y, 17, 27) - 0.5) * 0.12;
  };
  const biomeOf = (id: RegionId) => BIOMES[id] ?? MEADOW;

  for (let y = 0; y < WORLD_H; y += 1) {
    for (let x = 0; x < MAP_W; x += 1) {
      const region = owner(x, y);
      zones[y][x] = zoneOf(region.id);
      const land = landAt(region.isle, x, y);
      const edge = Math.min(x, y, MAP_W - 1 - x, WORLD_H - 1 - y);
      ground[y][x] = land < 0.27 || edge < 3 ? "water" : !region.sky ? "cave_wall" : land < 0.36 ? "sand" : grows(biomeOf(region.id), x, y);
    }
  }

  for (const place of PLACES) {
    const region = REGIONS.find((entry) => entry.id === place.id);
    const [w, h] = [wide(place), tall(place)];
    MAPS[place.id].forEach((line, j) => [...line].forEach((ch, i) => {
      const [x, y] = [place.x + i, place.y + j];
      drawn[y][x] = true;
      let tile = charToTile(ch);
      zones[y][x] = ["mirage", "greyport", "lastport"].includes(place.id) ? (place.id as ZoneId) : region ? zoneOf(region.id) : place.zone!;
      if (place.id === "vale") zones[y][x] = i <= 19 && j >= 6 ? "village" : i >= 10 && i <= 18 ? "caves" : i >= 22 && j <= 6 ? "havoc" : "meadows";
      // Open places have no fence: what stood at the edge of their screen thins out into the land.
      const edge = i === 0 || j === 0 || i === w - 1 || j === h - 1;
      if (edge && region?.sky && place.id !== "fortress" && !(place.id === "vale" && i <= 19 && (j >= 6 || i >= 10)) && ["tree", "dead_tree", "cave_wall"].includes(tile) && dice(x, y, 18) < 0.72) { tile = biomeOf(region.id).ground; rim[y][x] = true; }
      ground[y][x] = tile;
    }));
  }

  // Every pier has open water before it.
  for (const place of PLACES) {
    if (!["dock_vale", "dock_mirage", "greyport", "lastport"].includes(place.id)) continue;
    for (let y = place.y - 1; y <= place.y + tall(place); y += 1) for (let x = Math.max(0, place.x - 14); x < place.x + 4; x += 1) if (!drawn[y][x]) ground[y][x] = "water";
  }

  // Roads: the cheapest way over the land, so that they bend around what is in the way.
  const paved = grow(false);
  const walls: { x: number; y: number; tile: TileType }[] = [];
  for (const road of ROADS) {
    const start = at(...road.from);
    const end = at(...road.to);
    const goal = `${end.x},${end.y}`;
    const free = (x: number, y: number) => inland(x, y) && x > 3 && y > 3 && x < MAP_W - 4 && y < WORLD_H - 4 && !drawn[y][x];
    const fits = (x: number, y: number) => [[0, 0], [1, 0], [0, 1], [1, 1]].every(([i, j]) => free(x + i, y + j)) || `${x},${y}` === goal || (x === start.x && y === start.y);
    const cost = new Map([[`${start.x},${start.y}`, 0]]);
    const from = new Map<string, string>();
    const open = [{ ...start, sum: 0 }];
    while (open.length > 0) {
      let least = 0;
      for (let i = 1; i < open.length; i += 1) if (open[i].sum < open[least].sum) least = i;
      const [spot] = open.splice(least, 1);
      const key = `${spot.x},${spot.y}`;
      if (key === goal) break;
      if (spot.sum > cost.get(key)!) continue;
      for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const [x, y] = [spot.x + i, spot.y + j];
        if (!fits(x, y)) continue;
        const tile = ground[y][x];
        const sum = spot.sum + 1 + swell(x, y, 4, 19) * 4 + (tile === "water" || tile === "bog" || tile === "lava" ? 6 : tile === "cave_wall" ? 3 : 0) - (paved[y][x] ? 0.8 : 0);
        if (sum >= (cost.get(`${x},${y}`) ?? Infinity)) continue;
        cost.set(`${x},${y}`, sum);
        from.set(`${x},${y}`, key);
        open.push({ x, y, sum });
      }
    }
    if (!from.has(goal)) throw new Error(`No room for the road from ${road.from[0]} to ${road.to[0]}`);
    const path = [goal];
    while (from.has(path[0])) path.unshift(from.get(path[0])!);
    const tiles = path.flatMap((entry) => { const [x, y] = entry.split(",").map(Number); return [[x, y], [x + 1, y], [x, y + 1], [x + 1, y + 1]]; }).filter(([x, y]) => !drawn[y][x]);
    const lies = new Set(tiles.map(([x, y]) => `${x},${y}`));
    for (const [x, y] of tiles) {
      const mountain = ground[y][x] === "cave_wall";
      paved[y][x] = true;
      ground[y][x] = mountain ? "cave_floor" : "dirt";
    }
    // A road opens the fence it runs into.
    for (const [id, i, j] of [road.from, road.to]) {
      const { w, h } = sizeOf(id);
      const [di, dj] = [i < 0 || i >= w ? 0 : 1, j < 0 || j >= h ? 0 : 1];
      for (const step of [0, 1]) {
        const spot = at(id, Math.max(0, Math.min(w - 1, i)) + di * step, Math.max(0, Math.min(h - 1, j)) + dj * step);
        const region = REGIONS.find((entry) => entry.id === id);
        if (region?.sky && ["cave_wall", "tree", "dead_tree", "cactus"].includes(ground[spot.y][spot.x])) ground[spot.y][spot.x] = biomeOf(region.id).ground;
      }
    }
    if (road.walled) {
      const thick = road.walled === "cave_wall" ? 2 : 1;
      for (const [x, y] of tiles) for (let j = -thick; j <= thick; j += 1) for (let i = -thick; i <= thick; i += 1) if (!lies.has(`${x + i},${y + j}`) && !drawn[y + j][x + i]) walls.push({ x: x + i, y: y + j, tile: road.walled });
    }
  }
  for (const { x, y, tile } of walls) ground[y][x] = tile;

  // Ground nobody could ever reach is grown over.
  const seen = grow(false);
  const queue: number[][] = [];
  for (const { x, y } of [at("vale", 9, 14), at("dock_mirage", 8, 3), at("greyport", 8, 4), at("lastport", 8, 4)]) {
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
    if (ch !== "T") return;
    const floor: Partial<Record<string, TileType>> = { fortress: "dirt", crypt: "crypt_floor", sanctum: "crypt_floor", citadel: "crypt_floor", mirage: "cobble", greyport: "cobble", lastport: "cobble", pyramid: "sand" };
    ground[place.y + j][place.x + i] = place.id === "vale" && j > 5 ? "cobble" : floor[place.id] ?? (/^(belfry|ruins)/.test(place.id) ? "crypt_floor" : /^(maze|pyramid)/.test(place.id) ? "sand" : "cave_floor");
  }));
  turn(ground, objects, zones, drawn);
  return { ground, objects, zones, drawn };
}

/** What a thing of this side is on the other. */
const OTHER: Partial<Record<TileType, TileType>> = {
  water: "mirror", bog: "mirror", ship: "mirror", gate: "dirt", merchant: "cobble", board: "cobble", waystone: "cobble", crawl_door: "tomb", stairs_up: "tomb", stairs_down: "tomb", bell: "tomb", brazier: "torch", slab: "tomb", lever: "tomb", altar: "tomb",
};
const TURNED_ZONE: Record<IsleId, ZoneId> = { vale: "turned_vale", mirage: "turned_mirage", eclipse: "turned_eclipse", broken: "turned_broken" };
/** Lays the turned world: the isles once more, back to front, on a sea one can walk on. */
function turn(ground: TileType[][], objects: TileType[][], zones: ZoneId[][], drawn: boolean[][]): void {
  for (let y = TURNED_Y; y < MAP_H; y += 1) for (let x = 0; x < MAP_W; x += 1) {
    const from = turnSpot(x, y);
    const rim = Math.min(x, MAP_W - 1 - x, y - TURNED_Y, MAP_H - 1 - y) < 2;
    const flip = (tile: TileType): TileType => (rim ? "cave_wall" : OTHER[tile] ?? tile);
    objects[y][x] = flip(objects[from.y][from.x]);
    ground[y][x] = flip(ground[from.y][from.x]);
    drawn[y][x] = drawn[from.y][from.x];
    let nearest: (typeof REGIONS)[number] = REGIONS[0];
    let least = Infinity;
    for (const region of REGIONS) {
      const far = Math.hypot(region.x + wide(region) / 2 - from.x, region.y + tall(region) / 2 - from.y);
      if (far < least) [nearest, least] = [region, far];
    }
    zones[y][x] = TURNED_ZONE[nearest.isle];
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
      if (ny < TURNED_Y || ny >= MAP_H || nx < 0 || nx >= MAP_W || seen.has(next) || SOLID.has(objects[ny][nx])) continue;
      seen.add(next);
      queue.push(next);
    }
  }
  for (let y = TURNED_Y; y < MAP_H; y += 1) for (let x = 0; x < MAP_W; x += 1) if (!seen.has(y * MAP_W + x) && !SOLID.has(objects[y][x])) ground[y][x] = objects[y][x] = "cave_wall";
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
export const hasSky = (x: number, y: number): boolean => y < WORLD_H && !roofed.has(zoneAt(x, y));
/** The isle a spot of the open land belongs to. */
export function isleAt(x: number, y: number): IsleId {
  const spot = isTurned(y) ? turnSpot(x, y) : { x, y };
  const far = (region: Place) => Math.hypot(region.x + wide(region) / 2 - spot.x, region.y + tall(region) / 2 - spot.y);
  return [...REGIONS].sort((a, b) => far(a) - far(b))[0].isle;
}
/** The part of a floor under the ground that belongs together, for the small map. */
export function floorBounds(x: number, y: number): { x: number; y: number; w: number; h: number } | null {
  if (inRooms(y)) return { x: Math.floor(x / VIEW_W) * VIEW_W, y: Math.floor(y / VIEW_H) * VIEW_H, w: VIEW_W, h: VIEW_H };
  if (isTurned(y)) return { x: 0, y: TURNED_Y, w: MAP_W, h: WORLD_H };
  const floor = floorAt(x, y);
  return floor ? { x: floor.x, y: floor.y, w: wide(floor), h: tall(floor) } : null;
}

/** Stairs, both ends. Whoever steps on one comes out below the other, on open floor. */
const STAIRS: [[PlaceId, number, number], [PlaceId, number, number]][] = [
  [["pyramid", 5, 5], ["pyramid1", 8, 2]],
  [["pyramid1", 22, 13], ["pyramid2", 12, 2]],
  [["pyramid2", 13, 13], ["pyramid3", 1, 5]],
  [["ruins", 8, 6], ["ruins1", 12, 2]],
  [["ruins1", 12, 13], ["ruins2", 1, 5]],
  [["burrow", 1, 1], ["burrows", 2, 1]],
  [["burrows", 30, 9], ["ruins1", 1, 7]],
];
const links = new Map<number, { x: number; y: number }>();
for (const [a, b] of STAIRS) {
  const [one, two] = [at(...a), at(...b)];
  links.set(one.y * MAP_W + one.x, { x: two.x, y: two.y + 1 });
  links.set(two.y * MAP_W + two.x, { x: one.x, y: one.y + 1 });
}
/** Where the stairs on this tile lead. */
export const stairsAt = (x: number, y: number): { x: number; y: number } | null => links.get(y * MAP_W + x) ?? null;
