import { floorPicture } from "./floorHere";
import { reliefPixels, type Picture, type Relief } from "./relief";

/** Shapes pictures and paints whole floors away from the main thread, so a new monster or a new screen never stops the game. */
export type Task = { id: number; picture: Picture; kind: Relief } | { id: number; floor: [col: number, row: number]; open: boolean };
const post = self.postMessage.bind(self) as (message: unknown, options: { transfer: Transferable[] }) => void;

self.onmessage = ({ data }: MessageEvent<Task>) => {
  const { data: pixels, w, h } = "floor" in data ? floorPicture(...data.floor, data.open) : reliefPixels(data.picture, data.kind);
  post({ id: data.id, data: pixels, w, h }, { transfer: [pixels.buffer] });
};
