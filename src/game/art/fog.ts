import { CELL, COLS, seenOf } from "../adventure/explore";
import type { PlayerState } from "../types";

let sheet: HTMLCanvasElement | null = null;
/** Darkness over every part of the map nobody has shown this character, soft at the edges. */
export function fogOver(ctx: CanvasRenderingContext2D, player: Pick<PlayerState, "progress">, left: number, top: number, w: number, h: number, cell: number): void {
  const seen = seenOf(player);
  const [x0, y0] = [Math.floor(left / CELL) - 1, Math.floor(top / CELL) - 1];
  const [cols, rows] = [Math.ceil(w / CELL) + 3, Math.ceil(h / CELL) + 3];
  sheet ??= document.createElement("canvas");
  sheet.width = cols;
  sheet.height = rows;
  const fog = sheet.getContext("2d");
  if (!fog) return;
  const image = fog.createImageData(cols, rows);
  for (let y = 0; y < rows; y += 1) for (let x = 0; x < cols; x += 1) {
    const [col, row] = [Math.max(0, Math.min(COLS - 1, x0 + x)), Math.max(0, y0 + y)];
    image.data.set([14, 10, 22, seen[row * COLS + col] ? 0 : 252], (y * cols + x) * 4);
  }
  fog.putImageData(image, 0, 0);
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(sheet, (x0 * CELL - left) * cell, (y0 * CELL - top) * cell, cols * CELL * cell, rows * CELL * cell);
  ctx.restore();
}
