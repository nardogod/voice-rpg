import type { Pix } from "./pixelArt";
import { reliefPixels, type Picture, type Relief } from "./relief";

/**
 * Hands out the shaped version of a small sprite. The rest of the painter keeps working with the
 * small canvases (their size is their size in art pixels); only the last step swaps the picture.
 */
const made = new WeakMap<HTMLCanvasElement, HTMLCanvasElement>();
const asked = new WeakSet<HTMLCanvasElement>();
const waiting = new Map<number, HTMLCanvasElement>();
let nextId = 1;
let worker: Worker | null | undefined;

function keep(sprite: HTMLCanvasElement, { data, w, h }: Picture): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  canvas.getContext("2d")?.putImageData(new ImageData(data as Uint8ClampedArray<ArrayBuffer>, w, h), 0, 0);
  made.set(sprite, canvas);
  return canvas;
}

function pictureOf(sprite: HTMLCanvasElement): Picture | null {
  const { width: w, height: h } = sprite;
  const pixels = sprite.getContext("2d")?.getImageData(0, 0, w, h);
  return pixels ? { data: pixels.data, w, h } : null;
}

function startWorker(): Worker | null {
  try {
    const created = new Worker(new URL("./reliefWorker.ts", import.meta.url), { type: "module" });
    created.onmessage = ({ data }: MessageEvent<Picture & { id: number }>) => {
      const sprite = waiting.get(data.id);
      waiting.delete(data.id);
      if (sprite) keep(sprite, data);
    };
    created.onerror = () => {
      // Without a worker the shapes are made here, one per request.
      worker = null;
      for (const sprite of waiting.values()) asked.delete(sprite);
      waiting.clear();
    };
    return created;
  } catch {
    return null;
  }
}

/** The shaped picture, or the small one while the shaped one is on its way. */
export function solid(sprite: HTMLCanvasElement, kind: Relief = "body"): HTMLCanvasElement {
  const ready = made.get(sprite);
  if (ready) return ready;
  if (asked.has(sprite)) return sprite;
  asked.add(sprite);
  const picture = pictureOf(sprite);
  if (!picture) return sprite;
  if (worker === undefined) worker = startWorker();
  if (!worker) return keep(sprite, reliefPixels(picture, kind));
  const id = nextId++;
  waiting.set(id, sprite);
  worker.postMessage({ id, picture, kind });
  return sprite;
}

/** A floor is big: only the last few are kept shaped, and an old one is shaped again on the way back. */
const floors: HTMLCanvasElement[] = [];
const FLOORS = 5;
export function solidFloor(sprite: HTMLCanvasElement): HTMLCanvasElement {
  const at = floors.indexOf(sprite);
  if (at !== floors.length - 1 || at < 0) {
    if (at >= 0) floors.splice(at, 1);
    floors.push(sprite);
    const old = floors.length > FLOORS ? floors.shift() : undefined;
    if (old) {
      made.delete(old);
      asked.delete(old);
    }
  }
  return solid(sprite, "ground");
}

const pictures = new WeakMap<Pix | HTMLCanvasElement, string>();
/** For the windows: the shaped picture of a drawing as an image address. */
export function solidUrl(source: Pix | HTMLCanvasElement): string {
  let url = pictures.get(source);
  if (!url) {
    const sprite = source instanceof HTMLCanvasElement ? source : source.toCanvas();
    const picture = pictureOf(sprite);
    url = (made.get(sprite) ?? (picture ? keep(sprite, reliefPixels(picture)) : sprite)).toDataURL();
    pictures.set(source, url);
  }
  return url;
}
