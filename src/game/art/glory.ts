import { GLORY, WINGS_FROM, gloryTier } from "../adventure/grades";
import { glow } from "./glow";

/** One wing of light, its root at the origin, opening to the right. `size` is how far it reaches; it rises half of that and hangs as low. */
export function paintWing(ctx: CanvasRenderingContext2D, size: number, color: string): void {
  const s = size;
  // The arm goes up and out, and the feathers hang from it, the longest at the tip.
  const arm = (t: number): [number, number] => [s * (0.04 + 0.66 * t), -s * 0.52 * Math.sin(Math.min(1, t * 1.25) * Math.PI * 0.5)];
  for (const [rows, reach, shade] of [[9, 1, 1], [7, 0.55, 0.9]] as const) {
    for (let i = 0; i < rows; i += 1) {
      const t = i / (rows - 1);
      const [x, y] = arm(t);
      const long = s * (0.42 + 0.34 * t) * reach;
      const wide = s * 0.062;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(Math.PI / 2 - 0.12 - t * 1.05);
      const paint = ctx.createLinearGradient(0, 0, long, 0);
      paint.addColorStop(0, reach < 1 ? "#ffffff" : color); paint.addColorStop(0.6, color); paint.addColorStop(1, reach < 1 ? color : `${color}60`);
      ctx.globalAlpha *= shade;
      ctx.fillStyle = paint;
      ctx.beginPath();
      ctx.moveTo(0, -wide * 0.6);
      ctx.quadraticCurveTo(long * 0.7, -wide * 1.3, long, 0);
      ctx.quadraticCurveTo(long * 0.7, wide * 1.1, 0, wide * 0.6);
      ctx.fill();
      ctx.strokeStyle = "rgba(20, 10, 40, 0.35)"; ctx.lineWidth = Math.max(0.4, s * 0.008); ctx.stroke();
      ctx.restore();
    }
  }
  ctx.save();
  ctx.strokeStyle = "#ffffff"; ctx.lineCap = "round"; ctx.lineWidth = s * 0.05;
  ctx.beginPath(); ctx.moveTo(0, 0); for (let t = 0; t <= 1.001; t += 0.1) ctx.lineTo(...arm(t)); ctx.stroke();
  ctx.restore();
}

/** The light that the grades of the dungeons leave on somebody: a ring at the feet, and wings for the greatest. */
export function drawGlory(ctx: CanvasRenderingContext2D, px: number, py: number, glory: number, now: number): void {
  const tier = gloryTier(glory);
  if (tier === 0) return;
  const { color } = GLORY[tier - 1];
  const [x, y] = [px + 16, py + 29];
  glow(ctx, x, y, 15 + tier * 2 + Math.sin(now / 420) * 1.5, color, 0.3 + tier * 0.05, 0.5);
  ctx.save();
  ctx.strokeStyle = color;
  ctx.globalAlpha = 0.75;
  ctx.lineWidth = 1.5;
  ctx.setLineDash([5, 4]);
  ctx.lineDashOffset = -now / 90;
  ctx.beginPath(); ctx.ellipse(x, y, 13 + tier, 5.5 + tier * 0.4, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.setLineDash([]);
  if (tier >= WINGS_FROM) {
    ctx.globalAlpha = 0.9;
    const flap = 1 + Math.sin(now / 380) * 0.12;
    for (const side of [-1, 1]) { ctx.save(); ctx.translate(x + side * 3, py + 10); ctx.scale(side * flap, 1); paintWing(ctx, 26 + tier * 3, color); ctx.restore(); }
  }
  ctx.restore();
}
