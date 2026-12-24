import { GROUND_GRID, TILE_GRID, TILE_PX, VIEW_H, VIEW_W, hasSky } from "../content/data";
import { DARK_BELOW, ambientLight, daylight, isUnderground } from "../player/light";
import { hash } from "./pixelArt";
import { isCrystal } from "./props";
import type { CombatFx, CombatFxKind, TileType } from "../types";

/**
 * Paints darkness over the finished picture. A small light map holds the colour of the air on
 * every tile, lamps are added to it, and the result multiplies the scene. Small on purpose: the
 * stretch to full size is what makes the edges of the light soft.
 */
export interface Lamp {
  /** Centre, in tiles. */
  x: number;
  y: number;
  radius: number;
  color: string;
  power?: number;
}

const CELL = 8;
type Rgb = [number, number, number];
const NOON: Rgb = [255, 253, 246];
const DUSK: Rgb = [255, 172, 128];
const MIDNIGHT: Rgb = [82, 96, 164];
const CAVERN: Rgb = [100, 88, 132];

const blend = (a: Rgb, b: Rgb, t: number) => a.map((value, i) => Math.round(value + (b[i] - value) * t)) as Rgb;

function airOf(tile: TileType, now: number): Rgb {
  if (isUnderground(tile)) return CAVERN;
  const day = daylight(now);
  return day > 0.5 ? blend(DUSK, NOON, day * 2 - 1) : blend(MIDNIGHT, DUSK, day * 2);
}

const glows = new Map<string, HTMLCanvasElement>();
const GLOW = 96;

function glowOf(color: string): HTMLCanvasElement {
  let canvas = glows.get(color);
  if (canvas) return canvas;
  canvas = document.createElement("canvas");
  canvas.width = canvas.height = GLOW;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const fade = ctx.createRadialGradient(GLOW / 2, GLOW / 2, 0, GLOW / 2, GLOW / 2, GLOW / 2);
    for (const [at, alpha] of [[0, "ff"], [0.35, "d0"], [0.65, "62"], [0.85, "1c"], [1, "00"]] as const) fade.addColorStop(at, color + alpha);
    ctx.fillStyle = fade;
    ctx.fillRect(0, 0, GLOW, GLOW);
  }
  glows.set(color, canvas);
  return canvas;
}

export const LAMP = { torch: "#ffb060", window: "#ffc878", spell: "#fff0c4", vis: "#d4e4ff", water: "#7cc4ff", crystal: "#64d8ff" };

const FX_LIGHT: Partial<Record<CombatFxKind, string>> = {
  fire_bolt: "#ff9a4a",
  fire_burst: "#ff8a3a",
  ice_bolt: "#9ad8ff",
  energy_bolt: "#a9a0ff",
  lightning: "#c9b8ff",
  death_bolt: "#b070ff",
  earth_bolt: "#9ae06a",
  poison_bubbles: "#8ad05a",
  heal_sparkles: "#a0ffb8",
  regen_sparkles: "#a0ffb8",
  shield_wave: "#8ac8ff",
  level_up: "#ffe28a",
  blessing: "#ffc87a",
  frost: "#9ad8ff",
  sigil: "#c890ff",
};

/** Lamps that belong to the map, plus the flash of every spell in the air. */
export function sceneLamps(col: number, row: number, now: number, fx: CombatFx[], nowMs: number): Lamp[] {
  const lamps: Lamp[] = [];
  const night = daylight(nowMs) < 0.95;
  for (let y = row * VIEW_H; y < (row + 1) * VIEW_H; y += 1) {
    for (let x = col * VIEW_W; x < (col + 1) * VIEW_W; x += 1) {
      const tile = TILE_GRID[y][x];
      const add = (dy: number, radius: number, color: string, power = 1) => lamps.push({ x: x + 0.5, y: y + dy, radius, color, power });
      if (tile === "torch") add(0.1, 4 + Math.sin(now / 140 + x) * 0.12 + Math.sin(now / 57 + y) * 0.08, LAMP.torch);
      else if (tile === "cave_wall" && isCrystal(x, y)) add(0.8, 2.3 + Math.sin(now / 900 + x) * 0.25, LAMP.crystal, 0.75);
      else if (tile === "lava" && (x + y) % 2 === 0) add(0.5, 2.6 + Math.sin(now / 700 + x * 2 + y) * 0.2, "#ff7a32", 0.8);
      else if (night && tile === "tent") add(0.6, 2.4, LAMP.torch, 0.8);
      else if (night && tile === "npc") add(0.4, 2.2, LAMP.window, 0.7);
      else if (night && tile === "house") add(0.7, 2.9, LAMP.window);
      else if (night && tile === "merchant") add(0.2, 3 + Math.sin(now / 170) * 0.08, LAMP.torch);
      else if (night && tile === "board") add(0.2, 1.8, LAMP.window, 0.7);
      else if (night && tile === "fountain") add(0.4, 2.2, LAMP.water, 0.6);
    }
  }
  for (const entry of fx) {
    const color = FX_LIGHT[entry.kind];
    const p = (nowMs - entry.bornAt) / entry.durationMs;
    if (color && p < 1) lamps.push({ x: entry.toX + 0.5, y: entry.toY + 0.5, radius: 3.4 + (entry.power ?? 0) * 1.5, color, power: Math.min(1.4, (1 - p) * (1 + (entry.power ?? 0) * 0.25)) });
  }
  return lamps;
}

/** How well a tile can be seen, lamps included. Below DARK_BELOW a monster is only a pair of eyes. */
export function visibility(x: number, y: number, lamps: Lamp[], nowMs: number): number {
  let seen = ambientLight(GROUND_GRID[Math.round(y)]?.[Math.round(x)] ?? "grass", nowMs);
  for (const lamp of lamps) {
    const reach = 1 - Math.hypot(x + 0.5 - lamp.x, y + 0.5 - lamp.y) / lamp.radius;
    if (reach > 0) seen += reach * (lamp.power ?? 1);
  }
  return seen;
}
export const isDark = (seen: number) => seen < DARK_BELOW;

let air: CanvasRenderingContext2D | null = null;
let map: CanvasRenderingContext2D | null = null;

function layer(width: number, height: number): CanvasRenderingContext2D | null {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return canvas.getContext("2d");
}

/** Call with the context in screen coordinates. */
export function drawLighting(ctx: CanvasRenderingContext2D, col: number, row: number, lamps: Lamp[], now: number, nowMs: number): void {
  air ??= layer(VIEW_W, VIEW_H);
  map ??= layer(VIEW_W * CELL, VIEW_H * CELL);
  if (!air || !map) return;
  const left = col * VIEW_W;
  const top = row * VIEW_H;
  for (let y = 0; y < VIEW_H; y += 1) {
    for (let x = 0; x < VIEW_W; x += 1) {
      air.fillStyle = `rgb(${airOf(GROUND_GRID[top + y][left + x], nowMs).join()})`;
      air.fillRect(x, y, 1, 1);
    }
  }
  const { width, height } = map.canvas;
  map.globalCompositeOperation = "source-over";
  map.imageSmoothingEnabled = true;
  map.drawImage(air.canvas, 0, 0, width, height);
  // Cloud shadows drift over the open country.
  const day = daylight(nowMs);
  if (day > 0.2 && hasSky(col, row)) {
    map.fillStyle = `rgba(52, 60, 104, ${0.13 * day})`;
    for (let i = 0; i < 4; i += 1) {
      const span = width + 90;
      const cx = ((now / 130 + hash(i, 3, 71) * span) % span) - 45;
      const cy = hash(i, 7, 72) * height;
      map.beginPath();
      map.ellipse(cx, cy, 24, 11, 0.2, 0, Math.PI * 2);
      map.ellipse(cx + 17, cy + 7, 17, 9, 0, 0, Math.PI * 2);
      map.fill();
    }
  }
  map.globalCompositeOperation = "lighter";
  const spot = (target: CanvasRenderingContext2D, lamp: Lamp, unit: number, radius: number) =>
    target.drawImage(glowOf(lamp.color), (lamp.x - left - radius) * unit, (lamp.y - top - radius) * unit, radius * 2 * unit, radius * 2 * unit);
  for (const lamp of lamps) {
    map.globalAlpha = lamp.power ?? 1;
    spot(map, lamp, CELL, lamp.radius);
  }
  map.globalAlpha = 1;

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.globalCompositeOperation = "multiply";
  ctx.drawImage(map.canvas, 0, 0, VIEW_W * TILE_PX, VIEW_H * TILE_PX);
  // A little haze around each flame, so the light seems to hang in the air.
  ctx.globalCompositeOperation = "lighter";
  for (const lamp of lamps) {
    const dark = 1 - ambientLight(GROUND_GRID[Math.floor(lamp.y)]?.[Math.floor(lamp.x)] ?? "grass", nowMs);
    ctx.globalAlpha = 0.2 * dark * (lamp.power ?? 1);
    if (ctx.globalAlpha > 0.01) spot(ctx, lamp, TILE_PX, lamp.radius * 0.6);
  }
  ctx.restore();
}

let edge: HTMLCanvasElement | null = null;

/** Darkens the corners a touch, which pulls the eye to the middle. */
export function drawVignette(ctx: CanvasRenderingContext2D): void {
  const width = VIEW_W * TILE_PX;
  const height = VIEW_H * TILE_PX;
  if (!edge) {
    const paint = layer(width / 4, height / 4);
    if (!paint) return;
    const fade = paint.createRadialGradient(width / 8, height / 8, height / 10, width / 8, height / 8, width / 6.6);
    fade.addColorStop(0, "rgba(18, 8, 30, 0)");
    fade.addColorStop(1, "rgba(18, 8, 30, 0.42)");
    paint.fillStyle = fade;
    paint.fillRect(0, 0, width / 4, height / 4);
    edge = paint.canvas;
  }
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(edge, 0, 0, width, height);
  ctx.restore();
}
