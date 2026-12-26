import { ART_SCALE, type Pix } from "./pixelArt";
import { EMPTY, type Figure } from "./figures/brush";
import type { Picture } from "./relief";

/**
 * Two kinds of drawings share the painter. Icons, badges and letters are `Pix`, two units for each
 * of their pixels. Whatever lives in the world is a `Figure`, with 24 pixels to a tile of 32 units.
 */
export const FINE = 32 / 24;
const units = new WeakMap<HTMLCanvasElement, number>();
const pictures = new WeakMap<HTMLCanvasElement, Picture>();

const whole = new WeakSet<HTMLCanvasElement>();
/** Already painted with its light and its outline: nothing is left to shape. */
export const isWhole = (sprite: HTMLCanvasElement): boolean => whole.has(sprite);
/** A finished picture, `perTile` of its pixels to a tile. */
export function wholeCanvas({ data, w, h }: Picture, perTile: number): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  canvas.getContext("2d")?.putImageData(new ImageData(data as Uint8ClampedArray<ArrayBuffer>, w, h), 0, 0);
  units.set(canvas, 32 / perTile);
  pictures.set(canvas, { data, w, h });
  whole.add(canvas);
  return canvas;
}

export const unitOf = (sprite: HTMLCanvasElement): number => units.get(sprite) ?? ART_SCALE;
export const wideOf = (sprite: HTMLCanvasElement): number => sprite.width * unitOf(sprite);
export const tallOf = (sprite: HTMLCanvasElement): number => sprite.height * unitOf(sprite);

export function figureCanvas(figure: Figure): HTMLCanvasElement {
  const { w, h, c } = figure;
  const data = new Uint8ClampedArray(w * h * 4);
  c.forEach((color, i) => { if (color !== EMPTY) data.set([color >> 16, (color >> 8) & 255, color & 255, 255], i * 4); });
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  canvas.getContext("2d")?.putImageData(new ImageData(data as Uint8ClampedArray<ArrayBuffer>, w, h), 0, 0);
  units.set(canvas, FINE);
  pictures.set(canvas, { data, w, h });
  return canvas;
}

export function pictureOf(sprite: HTMLCanvasElement): Picture | null {
  const known = pictures.get(sprite);
  // The worker gets a copy, so the original can be asked for again.
  if (known) return { ...known, data: known.data.slice() };
  const { width: w, height: h } = sprite;
  const pixels = sprite.getContext("2d")?.getImageData(0, 0, w, h);
  return pixels ? { data: pixels.data, w, h } : null;
}
export type { Pix };
