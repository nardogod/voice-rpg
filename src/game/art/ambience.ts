import { TILE_GRID, TILE_PX, zoneAt, VIEW_H, VIEW_W } from "../content/data";
import { daylight } from "../player/light";
import { ART_SCALE, hash } from "./pixelArt";

/**
 * Small life around the player: fireflies, leaves, embers, dust and chimney smoke. Every speck is
 * worked out from the clock, so there is nothing to keep track of between frames.
 */
const SPECKS = 34;
const snap = (value: number) => Math.round(value / ART_SCALE) * ART_SCALE;

/** `glowing` paints what gives light and goes over the darkness; the rest goes under it. */
export function drawAmbience(ctx: CanvasRenderingContext2D, left: number, top: number, now: number, nowMs: number, glowing: boolean): void {
  const night = 1 - daylight(nowMs);
  const dot = (x: number, y: number, color: string, alpha: number, size = 1) => {
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
    ctx.fillStyle = color;
    ctx.fillRect(snap(x), snap(y), size * ART_SCALE, size * ART_SCALE);
  };
  for (let i = 0; i < SPECKS; i += 1) {
    const life = 4200 + hash(i, 1, 81) * 4200;
    const age = now / life + hash(i, 2, 82);
    const turn = Math.floor(age);
    const t = age - turn;
    const tx = left + Math.floor(hash(i, turn, 83) * VIEW_W);
    const ty = top + Math.floor(hash(i, turn, 84) * VIEW_H);
    const tile = TILE_GRID[ty]?.[tx];
    if (!tile) continue;
    const px = tx * TILE_PX + hash(i, turn, 85) * TILE_PX;
    const py = ty * TILE_PX + hash(i, turn, 86) * TILE_PX;
    const fade = Math.sin(t * Math.PI);
    if (tile === "grass" || tile === "tree") {
      if (glowing && night > 0.4) {
        const x = px + Math.sin(now / 900 + i) * 16;
        const y = py + Math.cos(now / 700 + i * 2) * 10;
        const blink = fade * (0.45 + 0.55 * Math.sin(now / 260 + i * 5));
        dot(x - 2, y - 2, "#9ade4a", blink * 0.28, 3);
        dot(x, y, "#f0ff9a", blink);
      } else if (!glowing && night < 0.6) {
        const leaf = i % 3 === 0;
        dot(px + t * 70, py + t * 26 + Math.sin(now / 420 + i) * 5, leaf ? "#c9a24a" : "#f3f7d0", fade * (leaf ? 0.85 : 0.5));
      }
    } else if (tile === "dark_grass" || tile === "dead_tree") {
      if (glowing && i % 2 === 0) dot(px + Math.sin(now / 500 + i) * 8, py - t * 46, t < 0.5 ? "#ffb04a" : "#e0532e", fade * 0.8);
    } else if (tile === "mud" || tile === "bog") {
      if (glowing && night > 0.4) dot(px + Math.sin(now / 800 + i) * 12, py - t * 10, "#8affc8", fade * 0.55);
      else if (!glowing) dot(px + t * 40, py + Math.sin(now / 900 + i) * 4, "#cfe0c8", fade * 0.2, 4);
    } else if (tile === "sand") {
      if (!glowing) dot(px + t * 110, py + Math.sin(t * 6 + i) * 4, "#fff0c4", fade * 0.45, i % 3 === 0 ? 2 : 1);
    } else if (tile === "lava") {
      if (glowing) dot(px + Math.sin(now / 400 + i) * 8, py - t * 60, t < 0.4 ? "#ffd04a" : "#ff6a2a", fade * 0.9);
    } else if (tile === "crypt_floor") {
      if (glowing && i % 3 === 0) dot(px + Math.sin(now / 700 + i) * 10, py - t * 30, "#9ac8ff", fade * 0.5);
    } else if (tile === "cave_floor") {
      if (!glowing) dot(px + t * 14, py - t * 12, "#cdbfd0", fade * 0.28);
    }
  }
  if (!glowing) {
    for (let y = top; y <= top + VIEW_H + 1; y += 1) {
      for (let x = left; x <= left + VIEW_W; x += 1) {
        if (TILE_GRID[y]?.[x] !== "house" || zoneAt(x, y) === "mirage") continue;
        for (let i = 0; i < 4; i += 1) {
          const t = (now / 3600 + i / 4) % 1;
          dot(x * TILE_PX + 25 + Math.sin(t * 5 + i) * 4 + t * 12, y * TILE_PX - 26 - t * 30, "#d9d3de", (1 - t) * 0.42, t < 0.4 ? 2 : 3);
        }
      }
    }
  }
  ctx.globalAlpha = 1;
}
