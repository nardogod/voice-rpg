import { REGIONS, TILE_GRID, VIEW_H, VIEW_W, WORLD_H, sizeOf, type PlaceId } from "../src/game/content/world.ts";
import { DRAWN, charToTile } from "../src/game/content/maps.ts";
import { isWalkable } from "../src/game/helpers.ts";

/**
 * Many tests were written when the world was a sheet of screens, three to a row. They only need open
 * ground of the right kind: this gives them the emptiest patch of the place that screen has become.
 */
const patches = new Map<string, { x: number; y: number }>();
function patch(id: PlaceId, w: number, h: number): { x: number; y: number } {
  const key = `${id}${w}x${h}`;
  const known = patches.get(key);
  if (known) return known;
  const place = REGIONS.find((region) => region.id === id)!;
  const size = sizeOf(id);
  let best = { x: place.x, y: place.y, open: -1 };
  for (let y = 0; y + h <= size.h; y += 1) for (let x = 0; x + w <= size.w; x += 1) {
    let open = 0;
    for (let j = 0; j < h; j += 1) for (let i = 0; i < w; i += 1) if (isWalkable(TILE_GRID[place.y + y + j][place.x + x + i])) open += 1;
    if (open > best.open) best = { x: place.x + x, y: place.y + y, open };
  }
  patches.set(key, best);
  return best;
}
export function fromOldMap(x: number, y: number): { x: number; y: number } {
  const [col, row] = [Math.floor(x / VIEW_W), Math.floor(y / VIEW_H)];
  if (row >= 5) return { x, y: y - VIEW_H * 5 + WORLD_H };
  const place = REGIONS[row * 3 + col];
  if (!place) return { x, y };
  let [id, i, j, w, h]: [PlaceId, number, number, number, number] = [place.id, x % VIEW_W, y % VIEW_H, VIEW_W, VIEW_H];
  // The first screen held four lands in its corners.
  if (id === "vale") [id, j, w, h] = i <= 9 && j >= 6 ? ["vale", j - 6, 10, 6] : i <= 8 && j < 6 ? ["caves", j, 9, 6] : i >= 12 && j <= 6 ? ["havoc", j, 18, 7] : ["farms", j, 18, 12];
  const corner = patch(id, w, h);
  return { x: corner.x + i, y: corner.y + j };
}

/** The first town as it was, with its caves and its bit of war road. */
const FIRST_TOWN = [
    "gtgggtgggtCCCCCCCCCtgdhhhhXh",
    "ggggggttggCTffffffCggdhhhhhh",
    "tggtgggggtCfffffffCtgdhhXhhh",
    "ggggggggtgCffTffffCggdhhhhhX",
    "gtgggtggggCfffffffCggddhhhhh",
    "gggggggtggCCCfffCCCtgddddddd",
    "#############...####gddddddd",
    "#.H..H..H........H.#gdgWWghX",
    "#...................ddWWWghh",
    "#.....T......T......ddgWWghh",
    "#.H..H............H#ddggghhX",
    "#.....tg....gt..S..#ddgghhXt",
    "#......B....Z......#ddggghgg",
    "..........F........#ddgggggg",
    "....T..............#ddtggtgg",
    "#.....tg....gt.....#ddgggggg",
    "#.M..M..........H..#ddggggtg",
    "#.........WWWW.....#ddggtggg",
    "#.M..M..g.WWWWg..T.#ddgggggg",
    "#...T...t.gggggt...#ddggggtg",
    "#.tg..gt........H..#ddgtgggg",
    "########....########ddgggggg",
];
const CORNER = { x: 296, y: 180 };
let stamped = false;
/** The old screens themselves, walls and all, laid out on the empty sea in the east. For tests that need a certain wall. */
export function oldScreens(x: number, y: number): { x: number; y: number } {
  if (!stamped) {
    stamped = true;
    REGIONS.slice(0, 15).forEach((place, n) => {
      const map = place.id === "vale" ? FIRST_TOWN.map((line) => line.slice(10)) : DRAWN[place.id as keyof typeof DRAWN];
      for (let j = 0; j < VIEW_H; j += 1) for (let i = 0; i < VIEW_W; i += 1) TILE_GRID[CORNER.y + Math.floor(n / 3) * VIEW_H + j][CORNER.x + (n % 3) * VIEW_W + i] = charToTile(map[j][i]);
    });
  }
  return { x: CORNER.x + x, y: CORNER.y + y };
}
