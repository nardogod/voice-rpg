import { wonderColor, wondersNow, WONDER_MS } from "../battle/wonders";
import { ITEMS, TILE_PX } from "../content/data";
import type { Lang } from "../types";
import { glow } from "./glow";

/** The light over a rare find: a pillar that shoots up, rays that turn at its foot and the name of the thing above it. */
export function drawWonders(ctx: CanvasRenderingContext2D, place: (at: { x: number; y: number }) => { x: number; y: number }, lang: Lang, wall = Date.now()): void {
  for (const wonder of wondersNow(wall)) {
    const age = wall - wonder.at;
    const whole = WONDER_MS[wonder.great ? "great" : "fine"];
    const at = place(wonder);
    const [x, y] = [at.x * TILE_PX + 16, at.y * TILE_PX + 24];
    const color = wonderColor(wonder);
    const rise = 1 - (1 - Math.min(1, age / 280)) ** 3;
    const fade = Math.min(1, (whole - age) / 700);
    const high = (wonder.great ? 190 : 120) * rise;
    const breath = 1 + Math.sin(age / 130) * 0.08;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = fade * 0.5;
    for (const [w, a] of [[wonder.great ? 30 : 20, "44"], [wonder.great ? 15 : 10, "99"], [4, "ff"]] as const) {
      const shaft = ctx.createLinearGradient(0, y, 0, y - high);
      shaft.addColorStop(0, `${w === 4 ? "#ffffff" : color}${a}`); shaft.addColorStop(1, `${color}00`);
      ctx.fillStyle = shaft;
      ctx.fillRect(x - (w * breath) / 2, y - high, w * breath, high);
    }
    ctx.globalAlpha = fade * 0.55;
    ctx.fillStyle = color;
    const rays = wonder.great ? 10 : 6;
    for (let i = 0; i < rays; i += 1) {
      const a = (i / rays) * Math.PI * 2 + age / 900;
      const far = (wonder.great ? 34 : 22) * rise * (0.8 + 0.2 * Math.sin(age / 170 + i));
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a - 0.09) * far, y + Math.sin(a - 0.09) * far * 0.55); ctx.lineTo(x + Math.cos(a + 0.09) * far, y + Math.sin(a + 0.09) * far * 0.55); ctx.fill();
    }
    for (let i = 0; i < (wonder.great ? 14 : 7); i += 1) {
      const life = ((age / 1300 + i * 0.137) % 1);
      ctx.globalAlpha = fade * Math.sin(life * Math.PI);
      ctx.fillRect(x + Math.sin(i * 2.4 + age / 600) * (8 + (i % 4) * 4), y - life * high * 0.8, 2, 2);
    }
    ctx.restore();
    glow(ctx, x, y, (wonder.great ? 34 : 22) * breath, color, 0.5 * fade, 0.6);
    const { name, namePt } = ITEMS[wonder.itemId];
    ctx.save();
    ctx.globalAlpha = fade;
    ctx.font = `700 ${wonder.great ? 10 : 8}px Inter, system-ui, sans-serif`;
    ctx.textAlign = "center"; ctx.lineWidth = 3; ctx.strokeStyle = "rgba(10, 8, 14, 0.9)"; ctx.fillStyle = color;
    const top = y - 40 - Math.min(1, age / 500) * 8;
    ctx.strokeText(lang === "pt" ? namePt : name, x, top); ctx.fillText(lang === "pt" ? namePt : name, x, top);
    ctx.restore();
  }
}

/** What the forge has put into a weapon, as everybody sees it: the higher, the further from plain steel. */
export const SHINE = ["", "#cfe4ff", "#cfe4ff", "#6ab8ff", "#6ab8ff", "#b07aff", "#b07aff", "#ffb03a", "#ff6a3a"];
