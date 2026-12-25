import { EMPTY } from "./figures/brush";
import { openFloor, screenFloor } from "./figures/scene";
import { reliefPixels, type Picture } from "./relief";

/** The floor of one screen, painted and shaped. Heavy: it belongs in the worker. */
export function floorPicture(col: number, row: number, open = false): Picture {
  const { w, h, c } = (open ? openFloor : screenFloor)(col, row);
  const data = new Uint8ClampedArray(w * h * 4);
  c.forEach((color, i) => { if (color !== EMPTY) data.set([color >> 16, (color >> 8) & 255, color & 255, 255], i * 4); });
  return reliefPixels({ data, w, h }, "ground");
}
