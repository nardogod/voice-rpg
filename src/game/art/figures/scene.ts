import { eachZone } from "../../content/realms";
import { GROUND_GRID, VIEW_H, VIEW_W, isTurned, zoneAt } from "../../content/data";
import type { TileType, ZoneId } from "../../types";
import { Figure } from "./brush";
import { paintFloor, type Soil, type Theme } from "./floor";

const SOILS: Record<TileType, Soil> = {
  grass: "grass", tree: "grass", dirt: "dirt", gate: "dirt", tent: "dirt", npc: "dirt", cobble: "cobble", fountain: "cobble", merchant: "cobble", board: "cobble", house: "cobble", temple: "cobble", keep: "cobble", inn: "cobble", smithy: "cobble", mill: "dirt", barn: "dirt", plot: "cobble", statue: "cobble", lamp: "cobble", crates: "cobble", crops: "dirt", wall: "wall",
  cave_floor: "cave", torch: "cave", cave_wall: "rock", dark_grass: "ash", dead_tree: "ash", water: "water", sand: "sand", cactus: "sand", dummy: "sand", snow: "snow", basalt: "basalt", mud: "mud", bog: "bog",
  mirror: "mirror", planks: "planks", ship: "water", bell: "sand", brazier: "crypt", slab: "crypt", waystone: "cobble", rift: "crypt",
  stairs_up: "crypt", stairs_down: "crypt", lever: "crypt", altar: "crypt", stone_door: "crypt", hoard: "crypt", epitaph: "ash", bookshelf: "cobble",
  crypt_floor: "crypt", crawl_door: "crypt", crawl_gate: "crypt", chest: "crypt", tomb: "crypt", lava: "lava", palisade: "palisade",
};
/** A thing that only stands there takes the soil around it: a dead tree in the snow has snow at its feet. */
const LOOSE = new Set<TileType>(["bell", "slab", "waystone", "rift", "stairs_up", "stairs_down", "lever", "altar", "stone_door", "hoard", "epitaph", "torch", "dead_tree", "cactus", "dummy", "tent", "npc", "tomb", "tree", "plot", "mill", "barn", "lamp", "crates", "house"]);
export function soilAt(tx: number, ty: number): Soil | null {
  const tile = GROUND_GRID[ty]?.[tx];
  if (!tile) return null;
  if (!LOOSE.has(tile)) return SOILS[tile];
  const votes = new Map<Soil, number>();
  for (const [i, j] of [[-1, 0], [1, 0], [0, 1], [0, -1], [-1, 1], [1, 1], [-1, -1], [1, -1]]) {
    const near = GROUND_GRID[ty + j]?.[tx + i];
    if (near && !LOOSE.has(near) && !["cave_wall", "wall", "palisade", "water", "bog", "lava"].includes(near)) votes.set(SOILS[near], (votes.get(SOILS[near]) ?? 0) + 1);
  }
  const best = [...votes].sort((a, b) => b[1] - a[1])[0];
  // Trees keep their grass, unless they stand among something else altogether.
  return best && (best[1] >= 3 || tile !== "tree") ? best[0] : SOILS[tile];
}
const ROCK_OF: Partial<Record<ZoneId, Theme>> = { ...eachZone(({ theme }) => theme), desert: "desert", pyramid: "desert", ruins: "desert", burrows: "desert", canyon: "desert", icecave: "ice", cistern: "ice", veins: "ember", trench: "abyss", hive: "honey", amber: "amber", ribs: "desert", brink: "ice", icelake: "ice", crater: "ember", wreck: "reef", mirage: "desert", maze: "desert", glacier: "ice", greyport: "ice", sanctum: "eclipse", citadel: "eclipse", ashlands: "ember", lair: "ember", reef: "reef", lastport: "reef", garden: "glass", foundry: "ember", chapel: "ice", hold: "reef", hothouse: "glass", quarry: "desert", furnace: "ember", greenhouse: "glass", roots: "amber", clocks: "glass", observatory: "eclipse", belly: "eclipse", caravan: "desert", supper: "reef", necropolis: "desert", tomb: "desert", scarabs: "desert", undertomb: "eclipse", queens: "eclipse" };
export const screenFloor = (col: number, row: number): Figure => paintFloor(soilAt, col, row, VIEW_W, VIEW_H, (x, y) => ROCK_OF[zoneAt(x, y)] ?? "plain", isTurned(row * VIEW_H));

const HARD = new Set<Soil>(["rock", "wall", "palisade", "water", "mirror"]);
/** The soil as it runs on under walls, rock and shore: there the 2.5D picture puts shapes of its own. */
export function openSoil(tx: number, ty: number): Soil | null {
  const own = soilAt(tx, ty);
  if (!own || !HARD.has(own)) return own;
  for (const far of [1, 2]) {
    const votes = new Map<Soil, number>();
    for (let j = -far; j <= far; j += 1) for (let i = -far; i <= far; i += 1) { const near = soilAt(tx + i, ty + j); if (near && !HARD.has(near) && near !== "lava" && near !== "bog") votes.set(near, (votes.get(near) ?? 0) + 1); }
    const best = [...votes].sort((a, b) => b[1] - a[1])[0];
    if (best) return best[0];
  }
  return own === "wall" || own === "palisade" ? "dirt" : own === "rock" ? "cave" : "sand";
}
export const openFloor = (col: number, row: number): Figure => paintFloor(openSoil, col, row, VIEW_W, VIEW_H, (x, y) => ROCK_OF[zoneAt(x, y)] ?? "plain", isTurned(row * VIEW_H));
export const rockTheme = (x: number, y: number): Theme => ROCK_OF[zoneAt(x, y)] ?? "plain";
