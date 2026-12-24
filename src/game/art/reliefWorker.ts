import { reliefPixels, type Picture, type Relief } from "./relief";

/** Shapes pictures away from the main thread, so a new monster or a new screen never stops the game. */
const post = self.postMessage.bind(self) as (message: unknown, options: { transfer: Transferable[] }) => void;
self.onmessage = ({ data }: MessageEvent<{ id: number; picture: Picture; kind: Relief }>) => {
  const { data: pixels, w, h } = reliefPixels(data.picture, data.kind);
  post({ id: data.id, data: pixels, w, h }, { transfer: [pixels.buffer] });
};
