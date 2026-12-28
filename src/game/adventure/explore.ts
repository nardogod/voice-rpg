import { MAP_H, MAP_W, NPCS, REGIONS, TILE_GRID, WORLD_H, dice, isWild, sheetOf, sizeOf, stairsAt } from "../content/data";
import { PAGES } from "../content/pages";
import { at as spotOf } from "../content/world";
import { REALMS, type RealmId } from "../content/realms";
import { LAND_H, LAND_W } from "../content/realmLand";
import { goldFromStacks, spendGoldValue, addGoldValue } from "../player/coins";
import { GATHER_NODES, levelAt } from "../player/gathering";
import { ownedMaterial, spendMaterials } from "../player/materials";
import { MATERIALS, WORLD_AGE } from "../player/progress";
import { gainXp } from "./story";
import { isWalkable } from "../helpers";
import type { Lang, MaterialId, PlayerState } from "../types";

/**
 * The world map starts dark. It opens where one has walked, from the top of a lookout, or with the map
 * of a land: bought, earned with a quest or drawn by a Cartographer. A bought map shows the land and
 * nothing else; what is hidden in it still has to be found on foot.
 */
export const CELL = 6;
export const COLS = MAP_W / CELL;
export const ROWS = Math.ceil(MAP_H / CELL);
const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";

const opened = new Map<string, Uint8Array>();
/** Which squares of the map are open. The text holds six of them in each letter. */
export function seenOf(player: Pick<PlayerState, "progress">): Uint8Array {
  const text = player.progress.charted ?? "";
  let seen = opened.get(text);
  if (seen) return seen;
  seen = new Uint8Array(COLS * ROWS);
  for (let i = 0; i < text.length; i += 1) { const bits = LETTERS.indexOf(text[i]); for (let k = 0; k < 6; k += 1) if (bits & (1 << k) && i * 6 + k < seen.length) seen[i * 6 + k] = 1; }
  if (opened.size > 40) opened.clear();
  opened.set(text, seen);
  return seen;
}
function write(seen: Uint8Array): string {
  let text = "";
  for (let i = 0; i < seen.length; i += 6) { let bits = 0; for (let k = 0; k < 6; k += 1) if (seen[i + k]) bits |= 1 << k; text += LETTERS[bits]; }
  text = text.replace(/A+$/, "");
  opened.set(text, seen);
  return text;
}
export const isSeen = (player: Pick<PlayerState, "progress">, x: number, y: number): boolean => seenOf(player)[Math.floor(y / CELL) * COLS + Math.floor(x / CELL)] === 1;

const layer = sheetOf;
/** Opens the squares a mark reaches, on the same floor. Returns how many were dark before. */
function open(seen: Uint8Array, x: number, y: number, wide: number, high: number): number {
  let fresh = 0;
  for (let row = Math.max(0, Math.floor((y - high) / CELL)); row <= Math.min(ROWS - 1, Math.floor((y + high) / CELL)); row += 1) for (let col = Math.max(0, Math.floor((x - wide) / CELL)); col <= Math.min(COLS - 1, Math.floor((x + wide) / CELL)); col += 1) {
    const [cx, cy] = [col * CELL + CELL / 2, row * CELL + CELL / 2];
    if (((cx - x) / wide) ** 2 + ((cy - y) / high) ** 2 > 1.15 || layer(Math.min(MAP_H - 1, cy)) !== layer(y)) continue;
    const at = row * COLS + col;
    if (!seen[at]) { seen[at] = 1; fresh += 1; }
  }
  return fresh;
}

// ---------------------------------------------------------------- lands

export type AreaId = Exclude<(typeof REGIONS)[number]["id"], "dock_vale" | "dock_mirage"> | `${RealmId}_land`;
export interface Area { id: AreaId; name: Record<Lang, string>; level: number; isle: string; /** Its squares on the map. */ squares: number[] }
const nearestArea = (x: number, y: number): AreaId => {
  let [best, least]: [string, number] = [REGIONS[0].id, Infinity];
  for (const region of REGIONS) {
    if (region.id.startsWith("dock")) continue;
    const { w, h } = sizeOf(region.id);
    const far = Math.hypot(Math.max(region.x - x, 0, x - region.x - w), Math.max(region.y - y, 0, y - region.y - h));
    if (far < least) [best, least] = [region.id, far];
  }
  return best as AreaId;
};
const squares = new Map<AreaId, number[]>();
for (let row = 0; row * CELL < WORLD_H; row += 1) for (let col = 0; col < COLS; col += 1) {
  // Open sea belongs to nobody.
  let land = 0;
  for (let j = 0; j < CELL; j += 1) for (let i = 0; i < CELL; i += 1) if (TILE_GRID[row * CELL + j]?.[col * CELL + i] !== "water") land += 1;
  if (land < 10) continue;
  const id = nearestArea(col * CELL + 3, row * CELL + 3);
  squares.set(id, [...(squares.get(id) ?? []), row * COLS + col]);
}
export const AREAS_OF_MAP: Area[] = REGIONS.filter((region) => !region.id.startsWith("dock")).map((region) => ({
  id: region.id as AreaId, isle: region.isle, level: Math.max(1, parseInt(region.level, 10) || 1),
  name: { pt: region.id === "vale" ? "Vila Segura" : region.namePt, en: region.id === "vale" ? "Safe Village" : region.name }, squares: squares.get(region.id as AreaId) ?? [],
}));
// Past the Brink each realm is a single sheet, so it is drawn, sold and walked as one land.
for (const { id, names, from } of REALMS) {
  const corner = spotOf(`${id}_land`, 0, 0);
  const own: number[] = [];
  for (let row = Math.floor(corner.y / CELL); row * CELL < corner.y + LAND_H; row += 1) for (let col = Math.floor(corner.x / CELL); col * CELL < corner.x + LAND_W; col += 1) {
    let land = 0;
    for (let j = 0; j < CELL; j += 1) for (let i = 0; i < CELL; i += 1) {
      const [x, y] = [col * CELL + i, row * CELL + j];
      if (x >= corner.x && x < corner.x + LAND_W && y >= corner.y && y < corner.y + LAND_H && TILE_GRID[y]?.[x] !== "water") land += 1;
    }
    if (land >= 10) own.push(row * COLS + col);
  }
  AREAS_OF_MAP.push({ id: `${id}_land`, isle: id, level: from, name: { pt: names[0], en: names[1] }, squares: own });
}
export const areaById = (id: string): Area | undefined => AREAS_OF_MAP.find((area) => area.id === id);
/** From 0 to 1. */
export function shareSeen(player: Pick<PlayerState, "progress">, area: Area): number {
  const seen = seenOf(player);
  return area.squares.length === 0 ? 1 : area.squares.filter((at) => seen[at]).length / area.squares.length;
}
/** Whether somebody has set foot on that isle: nobody sells the map of a place one has not heard of. */
export const knowsIsle = (player: PlayerState, isle: string): boolean => AREAS_OF_MAP.some((area) => area.isle === isle && shareSeen(player, area) > 0);

// ---------------------------------------------------------------- the Cartographer

export const chartSkill = (player: Pick<PlayerState, "progress">) => levelAt(player.progress.chartXp ?? 0);
export const mapPrice = (area: Area): number => 40 + area.level * 22;
/** What drawing a map takes, and how much of the land one must have walked. A trained hand needs to see less. */
export const inkFor = (area: Area): Partial<Record<MaterialId, number>> => (area.level < 8 ? { fiber: 6, wood: 4 } : area.level < 15 ? { cotton: 6, oak: 4 } : area.level < 21 ? { moonfiber: 6, ironwood: 4 } : { sunfiber: 6, amberwood: 4 });
export const walkedFor = (player: Pick<PlayerState, "progress">): number => Math.max(0.25, 0.62 - chartSkill(player).level * 0.012);
/** A map drawn by one's own hand also shows where things grow. */
export const isDrawn = (player: Pick<PlayerState, "progress">, id: AreaId): boolean => (player.progress.drawn ?? []).includes(id);

type Told = { ok: boolean; player: PlayerState; message: string };
const show = (player: PlayerState, area: Area): PlayerState => { const seen = seenOf(player).slice(); for (const at of area.squares) seen[at] = 1; return { ...player, progress: { ...player.progress, charted: write(seen) } }; };
const learn = (player: PlayerState, xp: number): PlayerState => ({ ...player, progress: { ...player.progress, chartXp: (player.progress.chartXp ?? 0) + Math.round(xp) } });

export function buyMap(player: PlayerState, id: string, inTown: boolean, lang: Lang): Told {
  const pt = lang === "pt";
  const no = (message: string): Told => ({ ok: false, player, message });
  const area = areaById(id);
  if (!area) return no(pt ? "Não conheço essa região." : "I do not know that land.");
  if (!inTown) return no(pt ? "Mapas se compram na cidade." : "Maps are bought in a city.");
  if (!knowsIsle(player, area.isle)) return no(pt ? "Ninguém aqui tem o mapa dessa ilha. Vá até lá primeiro." : "Nobody here has the map of that isle. Go there first.");
  if (shareSeen(player, area) >= 1) return no(pt ? `Você já conhece ${area.name.pt} inteira.` : `You already know all of ${area.name.en}.`);
  const price = mapPrice(area);
  if (goldFromStacks(player.inventory) < price) return no(pt ? `O mapa custa ${price} de ouro.` : `The map costs ${price} gold.`);
  const paid = spendGoldValue(player, price);
  if (!paid) return no(pt ? `O mapa custa ${price} de ouro.` : `The map costs ${price} gold.`);
  return { ok: true, player: show(paid, area), message: pt ? `Mapa de ${area.name.pt} comprado. Ele mostra o terreno; o que está escondido, só indo lá.` : `Map of ${area.name.en} bought. It shows the land; what is hidden, only your feet will find.` };
}
export function drawMap(player: PlayerState, id: string, lang: Lang): Told {
  const pt = lang === "pt";
  const no = (message: string): Told => ({ ok: false, player, message });
  const area = areaById(id);
  if (!area) return no(pt ? "Não conheço essa região." : "I do not know that land.");
  if (isDrawn(player, area.id)) return no(pt ? "Você já desenhou esse mapa." : "You have already drawn that map.");
  const [walked, needs] = [shareSeen(player, area), walkedFor(player)];
  if (walked < needs) return no(pt ? `Para desenhar ${area.name.pt} você precisa conhecer ${Math.round(needs * 100)}% dela. Conhece ${Math.floor(walked * 100)}%.` : `To draw ${area.name.en} you must know ${Math.round(needs * 100)}% of it. You know ${Math.floor(walked * 100)}%.`);
  const ink = inkFor(area);
  const lacks = (Object.entries(ink) as [MaterialId, number][]).filter(([material, n]) => ownedMaterial(player, material) < n);
  if (lacks.length > 0) return no((pt ? "Faltam materiais: " : "Materials missing: ") + lacks.map(([material, n]) => `${n} ${MATERIALS[material][pt ? "namePt" : "name"]}`).join(", ") + ".");
  const before = chartSkill(player).level;
  const shown = show(spendMaterials(player, ink)!, area);
  const next = learn({ ...shown, progress: { ...shown.progress, drawn: [...(shown.progress.drawn ?? []), area.id] } }, 60 + area.level * 14);
  const after = chartSkill(next).level;
  return { ok: true, player: next, message: (pt ? `Você desenhou o mapa de ${area.name.pt}. Ele também mostra onde coletar.` : `You drew the map of ${area.name.en}. It also shows where to gather.`) + (after > before ? (pt ? ` Cartografia ${after}!` : ` Cartography ${after}!`) : "") };
}
export const giveMap = (player: PlayerState, id: string): PlayerState => { const area = areaById(id); return area ? show(player, area) : player; };
/** A character from before the land was laid out anew: what one drew or knew by heart stays open, the rest is dark again. */
export function toNewWorld(progress: PlayerState["progress"]): PlayerState["progress"] {
  if (progress.world === WORLD_AGE) return progress;
  const { charted: _map, portal: _portal, ground: _ground, dig: _dig, ...kept } = progress as typeof progress & { dig?: unknown };
  // One wakes up in one's own city, and knows that much.
  const known = AREAS_OF_MAP.filter((area) => area.id === (kept.home ?? "vale") || (kept.drawn ?? []).includes(area.id) || (kept.found ?? []).includes(`all:${area.id}`));
  const seen = new Uint8Array(COLS * ROWS);
  for (const area of known) for (const at of area.squares) seen[at] = 1;
  return { ...kept, world: WORLD_AGE, ...(known.length > 0 ? { charted: write(seen) } : {}) };
}
/** Everybody knows the streets of the city they grew up in: the land outside is still dark. */
export function knowCity(player: PlayerState): PlayerState {
  const city = REGIONS.find((region) => region.id === "vale")!;
  const { w, h } = sizeOf("vale");
  const seen = seenOf(player).slice();
  for (let y = city.y; y < city.y + h; y += CELL) for (let x = city.x; x < city.x + w; x += CELL) seen[Math.floor(y / CELL) * COLS + Math.floor(x / CELL)] = 1;
  return { ...player, progress: { ...player.progress, charted: write(seen) } };
}
/** Quests whose thanks include a map. */
export const MAP_GIFTS: Record<string, AreaId> = { smoke: "vale", barn: "forest", smith: "mine", toll: "warroad", antidote: "swamp", crown: "crypt", maze: "desert", lamp_oil: "ruins", quiet_road: "pyramid", ember: "ashlands", swallowed_sun: "glacier", dry_sea: "reef", glass_notes: "garden" };

// ---------------------------------------------------------------- lookouts, pages and buried chests

export interface Find { id: string; x: number; y: number }
/** Open spots of the wild land, a few steps from any road, each the same for everybody. */
function hide(prefix: string, area: Area, count: number, salt: number, taken: Find[]): Find[] {
  const spots: { x: number; y: number }[] = [];
  for (const at of area.squares) for (let k = 0; k < CELL * CELL; k += 1) {
    const [x, y] = [(at % COLS) * CELL + (k % CELL), Math.floor(at / COLS) * CELL + Math.floor(k / CELL)];
    if (!isWalkable(TILE_GRID[y]?.[x]) || !isWild(x, y) || ["dirt", "cave_floor"].includes(TILE_GRID[y][x]) || stairsAt(x, y) || NPCS.some((npc) => npc.x === x && npc.y === y)) continue;
    if ([[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([i, j]) => isWalkable(TILE_GRID[y + j]?.[x + i])).length < 2) continue;
    spots.push({ x, y });
  }
  spots.sort((a, b) => dice(a.x, a.y, salt) - dice(b.x, b.y, salt));
  const out: Find[] = [];
  for (const spot of spots) {
    if (out.length >= count) break;
    if ([...taken, ...out].every((other) => Math.hypot(other.x - spot.x, other.y - spot.y) >= 6) && GATHER_NODES.every((node) => Math.hypot(node.x - spot.x, node.y - spot.y) >= 2)) out.push({ id: `${prefix}_${area.id}${out.length > 0 ? out.length + 1 : ""}`, ...spot });
  }
  taken.push(...out);
  return out;
}
const OPEN_LANDS = AREAS_OF_MAP.filter((area) => !["mine", "lair", "crypt", "sanctum", "citadel", "caves"].includes(area.id) && !area.id.endsWith("_land"));
const taken: Find[] = [];
/** From up there one sees far. */
export const LOOKOUTS: Find[] = OPEN_LANDS.flatMap((area) => hide("tower", area, 1, 51, taken));
/** A page torn from a diary, in the grass. */
export const LOST_PAGES: (Find & { page: number })[] = OPEN_LANDS.filter((area) => area.id !== "greyport" && area.id !== "lastport" && area.id !== "homeport").flatMap((area) => hide("page", area, 1, 53, taken)).slice(0, PAGES.length).map((find, page) => ({ ...find, page }));
/** Where chests lie buried. Nothing shows until one holds the riddle. */
export const BURIED: Find[] = OPEN_LANDS.flatMap((area) => hide("chest", area, 3, 57, taken));

const foundOf = (player: Pick<PlayerState, "progress">): string[] => player.progress.found ?? [];
export const hasFound = (player: Pick<PlayerState, "progress">, id: string): boolean => foundOf(player).includes(id);
const keep = (player: PlayerState, id: string): PlayerState => ({ ...player, progress: { ...player.progress, found: [...foundOf(player), id] } });
export const LOOKOUT_SIGHT = 26;

export interface Step { player: PlayerState; lines: string[]; levels: { from: number; to: number } | null; big: boolean }
/** Every step opens the map a little, and what lies there is found. */
export function lookAround(player: PlayerState, lang: Lang): Step | null {
  const pt = lang === "pt";
  const { x, y } = player;
  const before = seenOf(player);
  const seen = before.slice();
  const lines: string[] = [];
  let next = player;
  let xp = 0;
  let big = false;
  const tower = LOOKOUTS.find((spot) => Math.max(Math.abs(spot.x - x), Math.abs(spot.y - y)) <= 1 && !hasFound(player, spot.id));
  let fresh = open(seen, x, y, 11, 9);
  if (tower) {
    open(seen, x, y, LOOKOUT_SIGHT, LOOKOUT_SIGHT * 0.8);
    next = keep(next, tower.id);
    xp += 40 + player.level * 12;
    big = true;
    lines.push(pt ? "Mirante! Lá de cima você vê longe, e o mapa se abre." : "A lookout! From up there you see far, and the map opens.");
  }
  const page = LOST_PAGES.find((spot) => Math.max(Math.abs(spot.x - x), Math.abs(spot.y - y)) <= 1 && !hasFound(player, spot.id));
  if (page) {
    next = keep(next, page.id);
    xp += 30 + player.level * 10;
    big = true;
    const have = LOST_PAGES.filter((spot) => hasFound(next, spot.id)).length;
    lines.push(`${pt ? `Página perdida (${have} de ${LOST_PAGES.length})` : `Lost page (${have} of ${LOST_PAGES.length})`}: ${PAGES[page.page][lang]}`);
    if (have === LOST_PAGES.length) {
      const gold = 3000;
      next = addGoldValue({ ...next, progress: { ...next.progress, pieces: (next.progress.pieces ?? 0) + PIECES } }, gold) as PlayerState;
      xp += 5000;
      lines.push(pt ? `O diário está inteiro. Entre as folhas havia ${gold} de ouro e três pedaços de mapa. Leia tudo em Jornada, Crônicas.` : `The diary is whole. Between its leaves were ${gold} gold and three pieces of map. Read it all in Journey, Chronicles.`);
      if (!riddleOf(next)) { const read = readRiddle(next, Math.random, lang); next = read.player; lines.push(read.line); }
    }
  }
  if (fresh === 0 && lines.length === 0) return null;
  // Only the open land teaches something, and it teaches Cartography: caves and rooms are walked again and again.
  if (![0, 4].includes(layer(y)) || !player.progress.charted) fresh = 0;
  const { level } = chartSkill(player);
  next = learn({ ...next, progress: { ...next.progress, charted: write(seen) } }, (player.progress.charted ? fresh * 4 : 0) + (tower ? 60 : 0));
  if (chartSkill(next).level > level) lines.push(pt ? `Cartografia subiu para ${chartSkill(next).level}!` : `Cartography is now ${chartSkill(next).level}!`);
  for (const area of AREAS_OF_MAP) {
    const id = `all:${area.id}`;
    if (hasFound(next, id) || shareSeen(player, area) >= 1 || shareSeen(next, area) < 1) continue;
    const gold = 30 + area.level * 15;
    next = addGoldValue(keep(next, id), gold) as PlayerState;
    xp += area.level * 60;
    big = true;
    lines.push(pt ? `Você conhece ${area.name.pt} inteira! +${gold} de ouro.` : `You know all of ${area.name.en}! +${gold} gold.`);
  }
  const from = next.level;
  if (xp > 0) next = gainXp(next, xp, lang).player;
  return { player: next, lines, levels: next.level > from ? { from, to: next.level } : null, big };
}

// ---------------------------------------------------------------- riddles

/** Pieces of a torn map make one riddle. */
export const PIECES = 3;
export const riddleOf = (player: Pick<PlayerState, "progress">): Find | null => BURIED.find((spot) => spot.id === player.progress.riddle) ?? null;

const LANDMARKS: { x: number; y: number; pt: string; en: string }[] = [];
for (let y = 0; y < WORLD_H; y += 1) for (let x = 0; x < MAP_W; x += 1) {
  const tile = TILE_GRID[y][x];
  const area = tile === "fountain" || tile === "waystone" || tile === "ship" || tile === "crawl_door" ? areaById(nearestArea(x, y)) : null;
  if (!area) continue;
  const words = { fountain: ["da fonte", "of the fountain"], waystone: ["da Pedra do Via", "of the Via stone"], ship: ["do barco", "of the boat"], crawl_door: ["da porta da masmorra", "of the dungeon door"] }[tile as "fountain"];
  LANDMARKS.push({ x, y, pt: `${words[0]} (${area.name.pt})`, en: `${words[1]} (${area.name.en})` });
}
for (const tower of LOOKOUTS) { const area = areaById(tower.id.slice(6))!; LANDMARKS.push({ x: tower.x, y: tower.y, pt: `do mirante (${area.name.pt})`, en: `of the lookout (${area.name.en})` }); }

/** Steps from something one can find: never a mark on the map. */
export function riddleText(spot: Find, lang: Lang): string {
  const from = LANDMARKS.filter((mark) => Math.abs(mark.x - spot.x) + Math.abs(mark.y - spot.y) > 3).sort((a, b) => Math.hypot(a.x - spot.x, a.y - spot.y) - Math.hypot(b.x - spot.x, b.y - spot.y))[0];
  const pt = lang === "pt";
  const [dx, dy] = [spot.x - from.x, spot.y - from.y];
  const ways = [dx !== 0 && `${Math.abs(dx)} ${pt ? (dx > 0 ? "a leste" : "a oeste") : dx > 0 ? "east" : "west"}`, dy !== 0 && `${Math.abs(dy)} ${pt ? (dy > 0 ? "ao sul" : "ao norte") : dy > 0 ? "south" : "north"}`].filter(Boolean).join(pt ? " e " : " and ");
  const ground = { grass: ["na grama", "in the grass"], dark_grass: ["na terra cinzenta", "in the ashen earth"], sand: ["na areia", "in the sand"], snow: ["na neve", "in the snow"], mud: ["na lama", "in the mud"], basalt: ["na pedra negra", "in the black stone"] }[TILE_GRID[spot.y][spot.x] as "grass"] ?? ["no chão", "in the ground"];
  return pt ? `"Conte ${ways} ${from.pt}. Está ${ground[0]}."` : `"Count ${ways} ${from.en}. It lies ${ground[1]}."`;
}
/** A piece of map turns up. With enough of them the riddle can be read. */
export function addPiece(player: PlayerState, random: () => number, lang: Lang): { player: PlayerState; line: string } {
  const pt = lang === "pt";
  const pieces = (player.progress.pieces ?? 0) + 1;
  const { pieces: _old, ...rest } = player.progress;
  if (pieces < PIECES || riddleOf(player)) return { player: { ...player, progress: { ...rest, pieces: Math.min(9, pieces) } }, line: pt ? `Pedaço de mapa rasgado (${Math.min(9, pieces)} de ${PIECES}).` : `Piece of a torn map (${Math.min(9, pieces)} of ${PIECES}).` };
  return readRiddle({ ...player, progress: { ...rest, pieces } }, random, lang);
}
/** Puts the pieces together: a chest somewhere on the isles one has already walked. */
export function readRiddle(player: PlayerState, random: () => number, lang: Lang): { player: PlayerState; line: string } {
  const near = BURIED.filter((spot) => { const area = areaById(spot.id.replace(/^chest_/, "").replace(/\d+$/, "")); return area && knowsIsle(player, area.isle) && area.level <= player.level + 3 && spot.id !== player.progress.lastChest; });
  const spot = near[Math.floor(random() * near.length)] ?? BURIED[0];
  const left = (player.progress.pieces ?? PIECES) - PIECES;
  const { pieces: _old, ...rest } = player.progress;
  return { player: { ...player, progress: { ...rest, ...(left > 0 ? { pieces: left } : {}), riddle: spot.id } }, line: `${lang === "pt" ? "Os pedaços formam uma charada" : "The pieces make a riddle"}: ${riddleText(spot, lang)} ${lang === "pt" ? "Chegando lá, diga \"cavar\"." : "Once there, say \"dig\"."}` };
}
/** Beside the buried chest one feels it under the boots. */
export const chestNear = (player: PlayerState): Find | null => { const spot = riddleOf(player); return spot && Math.max(Math.abs(spot.x - player.x), Math.abs(spot.y - player.y)) <= 1 ? spot : null; };
export function digUp(player: PlayerState, random: () => number, lang: Lang): Told & { spot?: Find } {
  const pt = lang === "pt";
  const riddle = riddleOf(player);
  if (!riddle) return { ok: false, player, message: pt ? `Você não tem nenhuma charada. Junte ${PIECES} pedaços de mapa: monstros e coletas soltam alguns.` : `You hold no riddle. Gather ${PIECES} pieces of map: monsters and gathering drop some.` };
  const spot = chestNear(player);
  if (!spot) { const far = Math.hypot(riddle.x - player.x, riddle.y - player.y); return { ok: false, player, message: pt ? `Só terra. ${far < 8 ? "Mas você sente que está perto." : `A charada diz: ${riddleText(riddle, lang)}`}` : `Only earth. ${far < 8 ? "But you feel it is close." : `The riddle says: ${riddleText(riddle, lang)}`}` }; }
  const area = areaById(spot.id.replace(/^chest_/, "").replace(/\d+$/, ""))!;
  const tier = [1, 8, 13, 19, 24].filter((level) => area.level >= level).length - 1;
  const gold = Math.round((60 + area.level * 26) * (0.8 + random() * 0.5));
  const loot: Partial<Record<MaterialId, number>> = {};
  const pile: MaterialId[][] = [["ore", "wood", "fiber"], ["silverore", "oak", "cotton"], ["blackore", "ironwood", "moonfiber"], ["starore", "amberwood", "sunfiber"], ["voidore", "glasswood", "voidfiber"]];
  loot[pile[tier][Math.floor(random() * 3)]] = 10 + Math.floor(random() * 11);
  loot.gem = 1 + Math.floor(random() * 2) + Math.floor(tier / 2);
  loot.dust = 1 + tier;
  const { riddle: _done, ...rest } = player.progress;
  const materials = { ...rest.materials };
  for (const [id, n] of Object.entries(loot) as [MaterialId, number][]) materials[id] = (materials[id] ?? 0) + n;
  const chests = (rest.chests ?? 0) + 1;
  const rich = addGoldValue({ ...player, progress: { ...rest, materials, chests, lastChest: spot.id } }, gold) as PlayerState;
  const names = (Object.entries(loot) as [MaterialId, number][]).map(([id, n]) => `${n} ${MATERIALS[id][pt ? "namePt" : "name"]}`).join(", ");
  return { ok: true, spot, player: gainXp(rich, 60 + area.level * 30, lang).player, message: pt ? `Baú enterrado! ${gold} de ouro, ${names}.` : `A buried chest! ${gold} gold, ${names}.` };
}
