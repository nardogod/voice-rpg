import { ART_SCALE, hash } from "./pixelArt";

/** The bits that fly off whoever is hit, in the colours of their own body. */
interface Burst {
  x: number;
  y: number;
  at: number;
  away: number;
  count: number;
  colors: string[];
}

const LIFE_MS = 520;
let bursts: Burst[] = [];
const bodies = new WeakMap<HTMLCanvasElement, string[]>();

/** The colours that fill most of a sprite, leaving the dark outline out. */
function bodyColors(sprite: HTMLCanvasElement): string[] {
  let colors = bodies.get(sprite);
  if (!colors) {
    const seen = new Map<string, number>();
    const data = sprite.getContext("2d")?.getImageData(0, 0, sprite.width, sprite.height).data ?? [];
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] === 0 || data[i] + data[i + 1] + data[i + 2] < 150) continue;
      const color = `rgb(${data[i]},${data[i + 1]},${data[i + 2]})`;
      seen.set(color, (seen.get(color) ?? 0) + 1);
    }
    colors = [...seen].sort((a, b) => b[1] - a[1]).slice(0, 4).map(([color]) => color);
    if (colors.length === 0) colors = ["#fff4e4"];
    bodies.set(sprite, colors);
  }
  return colors;
}

/** `share` is how much of the whole health went at once: a heavy blow throws more. */
export function throwChips(sprite: HTMLCanvasElement, x: number, y: number, away: number, share: number, now: number): void {
  bursts = bursts.filter((burst) => now - burst.at < LIFE_MS).slice(-12);
  bursts.push({ x, y, at: now, away, count: Math.min(18, 7 + Math.round(share * 40)), colors: bodyColors(sprite) });
}

export function drawChips(ctx: CanvasRenderingContext2D, now: number): void {
  for (const burst of bursts) {
    const age = now - burst.at;
    if (age < 0 || age >= LIFE_MS) continue;
    const t = age / LIFE_MS;
    for (let i = 0; i < burst.count; i += 1) {
      const seed = Math.floor(burst.at);
      const side = burst.away * (10 + hash(i, seed, 1) * 30) + (hash(i, seed, 2) - 0.5) * 34;
      const jump = 12 + hash(i, seed, 3) * 16;
      const px = burst.x + side * (1 - (1 - t) ** 2);
      // Up, over and down to the feet, where it stays until it fades.
      const py = burst.y + Math.min(12, -jump * 4 * t * (1 - t) + 14 * t);
      const size = (i % 2 === 0 && t < 0.75 ? 2 : 1) * ART_SCALE;
      ctx.globalAlpha = t < 0.7 ? 1 : (1 - t) / 0.3;
      const [x, y] = [Math.round(px / ART_SCALE) * ART_SCALE, Math.round(py / ART_SCALE) * ART_SCALE];
      ctx.fillStyle = "#1b1424";
      ctx.fillRect(x, y + ART_SCALE, size, size);
      ctx.fillStyle = i % 4 === 0 ? "#fff4e4" : burst.colors[i % burst.colors.length];
      ctx.fillRect(x, y, size, size);
    }
  }
  ctx.globalAlpha = 1;
}
