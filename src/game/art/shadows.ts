import { ART_SCALE } from "./pixelArt";
import { unitOf } from "./sprite";

/**
 * Cast shadows. The light comes from the north-west and high up, so whatever stands throws its own
 * outline to the south-east. It is what makes the scene read as seen from above.
 */
const LEAN = 0.5;
const DROP = 0.3;
const COLOR = "#140c20";
const ALPHA = 0.36;

const cast = new WeakMap<HTMLCanvasElement, HTMLCanvasElement>();

/** The outline of a sprite laid on the ground. Its first row is the sprite's last one. */
function shadowOf(sprite: HTMLCanvasElement): HTMLCanvasElement {
  let shadow = cast.get(sprite);
  if (shadow) return shadow;
  shadow = document.createElement("canvas");
  const { width, height } = sprite;
  shadow.width = width + Math.ceil(height * LEAN);
  shadow.height = Math.ceil(height * DROP) + 1;
  const ctx = shadow.getContext("2d");
  if (ctx) {
    for (let up = 0; up < height; up += 1) ctx.drawImage(sprite, 0, height - 1 - up, width, 1, Math.round(up * LEAN), Math.floor(up * DROP), width, 1);
    ctx.globalCompositeOperation = "source-in";
    ctx.fillStyle = COLOR;
    ctx.fillRect(0, 0, shadow.width, shadow.height);
  }
  cast.set(sprite, shadow);
  return shadow;
}

let layer: HTMLCanvasElement | null = null;

let softer: HTMLCanvasElement | null = null;
function soften(hard: HTMLCanvasElement): HTMLCanvasElement {
  softer ??= document.createElement("canvas");
  if (softer.width !== hard.width || softer.height !== hard.height) {
    softer.width = hard.width;
    softer.height = hard.height;
  }
  const ctx = softer.getContext("2d");
  if (!ctx) return hard;
  ctx.clearRect(0, 0, softer.width, softer.height);
  ctx.globalAlpha = 0.42;
  for (const [x, y] of [[0, 0], [1, 0], [0, 1], [1, 1]]) ctx.drawImage(hard, x, y);
  return softer;
}

export interface Standing {
  sprite: HTMLCanvasElement;
  /** Left edge and feet, in canvas pixels of the screen on show. */
  x: number;
  feet: number;
}

/** All shadows go to one layer first, so two of them never add up to a darker patch. */
export function drawShadows(ctx: CanvasRenderingContext2D, standing: Standing[], width: number, height: number): void {
  layer ??= document.createElement("canvas");
  if (layer.width !== width / ART_SCALE || layer.height !== height / ART_SCALE) {
    layer.width = width / ART_SCALE;
    layer.height = height / ART_SCALE;
  }
  const flat = layer.getContext("2d");
  if (!flat) return;
  flat.clearRect(0, 0, layer.width, layer.height);
  for (const { sprite, x, feet } of standing) {
    const shadow = shadowOf(sprite);
    const size = unitOf(sprite) / ART_SCALE;
    flat.drawImage(shadow, x / ART_SCALE, feet / ART_SCALE - 2, shadow.width * size, shadow.height * size);
  }
  // Laid down a few times a little apart and stretched smoothly: a soft edge without a blur filter.
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.globalAlpha = ALPHA;
  ctx.drawImage(soften(layer), 0, 0, width, height);
  ctx.restore();
  ctx.globalAlpha = 1;
}
