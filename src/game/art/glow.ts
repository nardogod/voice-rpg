/** Soft light, the one brush that every effect is painted with. */
const SIZE = 64;
const brushes = new Map<string, HTMLCanvasElement>();

function brush(color: string): HTMLCanvasElement {
  let canvas = brushes.get(color);
  if (canvas) return canvas;
  if (brushes.size > 80) brushes.clear();
  canvas = document.createElement("canvas");
  canvas.width = canvas.height = SIZE;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const fade = ctx.createRadialGradient(SIZE / 2, SIZE / 2, 0, SIZE / 2, SIZE / 2, SIZE / 2);
    for (const [at, alpha] of [[0, "ff"], [0.18, "d8"], [0.42, "60"], [0.7, "18"], [1, "00"]] as const) fade.addColorStop(at, color + alpha);
    ctx.fillStyle = fade;
    ctx.fillRect(0, 0, SIZE, SIZE);
  }
  brushes.set(color, canvas);
  return canvas;
}

/** A blob of light. `color` is #rrggbb; `tall` stretches it. */
export function glow(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, color: string, alpha = 1, tall = 1): void {
  if (alpha <= 0.01 || radius <= 0) return;
  const before = ctx.globalAlpha;
  const smooth = ctx.imageSmoothingEnabled;
  ctx.globalAlpha = before * Math.min(1, alpha);
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(brush(color), x - radius, y - radius * tall, radius * 2, radius * 2 * tall);
  ctx.globalAlpha = before;
  ctx.imageSmoothingEnabled = smooth;
}

/** A four-pointed glint. */
export function star(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, color: string, alpha = 1): void {
  glow(ctx, x, y, size * 0.55, "#ffffff", alpha);
  glow(ctx, x, y, size, color, alpha * 0.9, 0.16);
  glow(ctx, x, y, size * 0.16, color, alpha * 0.9, 6.2);
}

/** A stroke of light: wide and faint outside, thin and white inside. */
export function beam(ctx: CanvasRenderingContext2D, path: () => void, color: string, width: number, alpha = 1, core = "#ffffff"): void {
  const before = ctx.globalAlpha;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (const [grow, share, tone] of [[3.4, 0.16, color], [1.9, 0.34, color], [1, 0.85, color], [0.42, 1, core]] as const) {
    ctx.globalAlpha = before * Math.min(1, alpha) * share;
    ctx.strokeStyle = tone;
    ctx.lineWidth = Math.max(0.4, width * grow);
    ctx.beginPath();
    path();
    ctx.stroke();
  }
  ctx.globalAlpha = before;
}
