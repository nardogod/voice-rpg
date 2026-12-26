import type { Pix } from "./pixelArt";
import { isWhole, pictureOf } from "./sprite";
import { carvePlan, planned } from "./cast/studio";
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

type Answer = Picture & { id: number };
function hire(answer: (data: Answer) => void, quit: () => void): Worker | null {
  try {
    const created = new Worker(new URL("./reliefWorker.ts", import.meta.url), { type: "module" });
    created.onmessage = ({ data }: MessageEvent<Answer>) => answer(data);
    created.onerror = quit;
    return created;
  } catch {
    return null;
  }
}
const startWorker = () => hire((data) => {
  const sprite = waiting.get(data.id);
  waiting.delete(data.id);
  if (sprite) keep(sprite, data);
}, () => {
  // Without a worker the shapes are made here, one per request.
  worker = null;
  for (const sprite of waiting.values()) asked.delete(sprite);
  waiting.clear();
});

/** The shaped picture, or the small one while the shaped one is on its way. */
export function solid(sprite: HTMLCanvasElement, kind: Relief = "body"): HTMLCanvasElement {
  if (isWhole(sprite)) return sprite;
  const ready = made.get(sprite);
  if (ready) return ready;
  if (asked.has(sprite)) return sprite;
  asked.add(sprite);
  if (planned(sprite)) { carvePlan(sprite, (canvas) => made.set(sprite, canvas)); return sprite; }
  const picture = pictureOf(sprite);
  if (!picture) return sprite;
  if (worker === undefined) worker = startWorker();
  if (!worker) return keep(sprite, reliefPixels(picture, kind));
  const id = nextId++;
  waiting.set(id, sprite);
  worker.postMessage({ id, picture, kind });
  return sprite;
}

/** Floors have a worker of their own, or a big one would keep every sprite waiting. */
let painter: Worker | null | undefined;
const floors = new Map<string, HTMLCanvasElement | null>();
const FLOORS = 44;
const orders = new Map<number, string>();

function lay(key: string, { data, w, h }: Picture): void {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  canvas.getContext("2d")?.putImageData(new ImageData(data as Uint8ClampedArray<ArrayBuffer>, w, h), 0, 0);
  floors.set(key, canvas);
}

/** The painted floor of a screen, or null while it is being painted. The last few are kept. */
export function floorOf(col: number, row: number, open = false): HTMLCanvasElement | null {
  const key = `${col},${row}${open ? ",open" : ""}`;
  const known = floors.get(key);
  if (known !== undefined) {
    // The latest one asked for goes to the end of the line.
    floors.delete(key);
    floors.set(key, known);
    return known;
  }
  if (painter === undefined) {
    painter = hire((data) => {
      const order = orders.get(data.id);
      orders.delete(data.id);
      if (order && floors.has(order)) lay(order, data);
    }, () => {
      painter = null;
      for (const order of orders.values()) floors.delete(order);
      orders.clear();
    });
  }
  floors.set(key, null);
  if (floors.size > FLOORS) floors.delete(floors.keys().next().value!);
  if (painter) {
    const id = nextId++;
    orders.set(id, key);
    painter.postMessage({ id, floor: [col, row], open });
    return null;
  }
  void import("./floorHere").then(({ floorPicture }) => lay(key, floorPicture(col, row, open)));
  return null;
}

const pictures = new WeakMap<Pix | HTMLCanvasElement, string>();
/** For the windows: the shaped picture of a drawing as an image address. */
export function solidUrl(source: Pix | HTMLCanvasElement): string {
  let url = pictures.get(source);
  if (!url) {
    const sprite = source instanceof HTMLCanvasElement ? source : source.toCanvas();
    const picture = pictureOf(sprite);
    url = (isWhole(sprite) ? sprite : made.get(sprite) ?? (picture ? keep(sprite, reliefPixels(picture)) : sprite)).toDataURL();
    pictures.set(source, url);
  }
  return url;
}
