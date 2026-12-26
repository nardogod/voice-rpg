import { paint, type Order } from "./paint";

/** Carves away from the main thread, so nobody new on the screen ever stops the game. */
const post = self.postMessage.bind(self) as (message: unknown, options: { transfer: Transferable[] }) => void;
self.onmessage = ({ data }: MessageEvent<{ id: number; order: Order }>) => {
  const { data: pixels, w, h } = paint(data.order);
  post({ id: data.id, data: pixels, w, h }, { transfer: [pixels.buffer] });
};
