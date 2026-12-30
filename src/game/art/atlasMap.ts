import { turned } from "./figures/floor";
import { GROUND_GRID, MAP_H, MAP_W, TILE_GRID, isTurned } from "../content/data";
import { hash } from "./pixelArt";
import type { TileType } from "../types";

/**
 * The map as a cartographer would draw it: one patch of colour for each tile and a small mark for what
 * stands there. Painted once for the whole world, and cheap enough to do while the game opens.
 */
export const MAP_CELL = 5;

const INK: Record<TileType, string> = {
  grass: "#5f9440", tree: "#5f9440", dark_grass: "#5d6b45", dead_tree: "#5d6b45", dirt: "#a57f4f", gate: "#a57f4f", tent: "#a57f4f", npc: "#a57f4f",
  cobble: "#b5a792", fountain: "#b5a792", merchant: "#b5a792", board: "#b5a792", house: "#b5a792", bookshelf: "#b5a792", wall: "#6a5440",
  cave_floor: "#7a675c", torch: "#7a675c", cave_wall: "#2b2530", water: "#2f6fa8", sand: "#d8bd7c", cactus: "#d8bd7c", dummy: "#d8bd7c", snow: "#dfe9f2", basalt: "#4c4954",
  temple: "#b5a792", keep: "#b5a792", inn: "#b5a792", smithy: "#b5a792", mill: "#5f9440", barn: "#5f9440", plot: "#8a4434", statue: "#b5a792", lamp: "#b5a792", crates: "#b5a792", crops: "#c8a83c",
  mud: "#6f6040", bog: "#2d4a44", lava: "#e2571f", palisade: "#59391f",
  planks: "#8a6440", ship: "#2f6fa8", mirror: "#1c1a48", bell: "#d8bd7c", brazier: "#6b6785", slab: "#6b6785", waystone: "#b5a792", rift: "#6b6785",
  crypt_floor: "#6b6785", crawl_door: "#6b6785", crawl_gate: "#6b6785", chest: "#6b6785", tomb: "#6b6785", lever: "#8b7a5a", altar: "#6b6785", epitaph: "#5d6b45", stone_door: "#6b6785", hoard: "#6b6785", stairs_up: "#6b6785", stairs_down: "#6b6785",
};
/** What stands on a tile, as the part of the cell it covers. */
const MARK: Partial<Record<TileType, [color: string, inset: number]>> = {
  tree: ["#2f5a2a", 1], dead_tree: ["#3a3a30", 2], cactus: ["#4d7a3a", 2], dummy: ["#a87446", 0], tent: ["#5a3420", 1], house: ["#a03c2c", 0], temple: ["#5c7cc0", 0], keep: ["#3f6ea5", 0], inn: ["#a03c2c", 0], smithy: ["#5a5054", 0], mill: ["#e0d0b0", 0], barn: ["#a03c2c", 0], statue: ["#e4e0d4", 1], crates: ["#7a5432", 1], lamp: ["#ffd890", 2], tomb: ["#a7a3bb", 2], fountain: ["#58b0e8", 1], merchant: ["#d8702c", 1], board: ["#7a4a20", 2], torch: ["#ffb84a", 2],
  ship: ["#f4ecd4", 1], bell: ["#e8c04a", 1], brazier: ["#ffb84a", 2], slab: ["#ccc8d8", 1], waystone: ["#9cf8ff", 1], rift: ["#c890ff", 0],
  bookshelf: ["#7a4a20", 1], lever: ["#d8a83a", 2], altar: ["#c8c4dc", 1], epitaph: ["#c8ccd0", 2], stone_door: ["#b8b4cc", 0], hoard: ["#ffd84a", 1], chest: ["#ffd84a", 1], gate: ["#d8a83a", 0], stairs_up: ["#f4ecd8", 1], stairs_down: ["#17121f", 1], crawl_door: ["#17121f", 1],
};

const beyond = (color: string, y: number, tile: TileType): string => (isTurned(y) && tile !== "mirror" ? `#${turned(parseInt(color.slice(1), 16)).toString(16).padStart(6, "0")}` : color);
function shade(color: string, by: number): string {
  const part = (at: number) => Math.max(0, Math.min(255, Math.round(parseInt(color.slice(at, at + 2), 16) * by)));
  return `rgb(${part(1)}, ${part(3)}, ${part(5)})`;
}

let painted: HTMLCanvasElement | null = null;
export function atlasMap(): HTMLCanvasElement {
  if (painted) return painted;
  painted = document.createElement("canvas");
  painted.width = MAP_W * MAP_CELL;
  painted.height = MAP_H * MAP_CELL;
  const ctx = painted.getContext("2d");
  if (!ctx) return painted;
  for (let y = 0; y < MAP_H; y += 1) {
    for (let x = 0; x < MAP_W; x += 1) {
      const tile = TILE_GRID[y][x];
      const under = ["torch", "npc"].includes(tile) ? GROUND_GRID[y][x] : tile;
      const [px, py] = [x * MAP_CELL, y * MAP_CELL];
      ctx.fillStyle = shade(beyond(INK[under === "npc" ? "dirt" : under], y, tile), 0.94 + hash(x, y, 7) * 0.12);
      ctx.fillRect(px, py, MAP_CELL, MAP_CELL);
      // The south face of a mountain or wall catches the light, so that open ground reads at a glance.
      if (["cave_wall", "wall"].includes(tile) && !["cave_wall", "wall"].includes(TILE_GRID[y + 1]?.[x] ?? tile)) {
        ctx.fillStyle = tile === "wall" ? "#97795a" : "#5b5162";
        ctx.fillRect(px, py + MAP_CELL - 2, MAP_CELL, 2);
      }
      const mark = MARK[tile];
      if (!mark) continue;
      ctx.fillStyle = beyond(mark[0], y, tile);
      ctx.fillRect(px + mark[1], py + mark[1], MAP_CELL - mark[1] * 2, MAP_CELL - mark[1] * 2);
    }
  }
  return painted;
}
