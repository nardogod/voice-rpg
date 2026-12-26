import { turned } from "../figures/floor";
import type { Look, Way } from "../figures/folk";
import type { Picture } from "../relief";
import { orc, wolf, type Orcish } from "./beasts";
import type { Carve } from "./carve";
import { grown } from "./hero";
import { maren } from "./maren";
import { replay, type Cut } from "./replay";

/** An order for one picture, in words that can travel to the worker. */
export type Order = { eyes?: boolean; /** Seen on the other side of the world, or long dead. */ wash?: "beyond" | "ghost" } & (
  | { kind: "cut"; cut: Cut }
  | { kind: "hero"; look: Look; way: Way; step: number; breath: number; swing: number; branch?: string }
  | { kind: "maren"; breath: number }
  | { kind: "orc"; step: number; breath: number; west: boolean; look: Orcish }
  | { kind: "wolf"; step: number; breath: number; west: boolean }
);

const carve = (o: Order): Carve => o.kind === "cut" ? replay(o.cut) : o.kind === "hero" ? grown(o.look, o.way, o.step, o.breath, o.swing, o.branch) : o.kind === "maren" ? maren(o.breath) : o.kind === "orc" ? orc(o.step, o.breath, o.west, o.look) : wolf(o.step, o.breath, o.west);

export function paint(order: Order): Picture {
  const picture = carve(order).finish(order.eyes, order.kind === "cut" ? order.cut.box : undefined);
  const { data } = picture;
  if (order.wash) for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] === 0) continue;
    if (order.wash === "ghost") { data[i] = data[i] * 0.5 + 84; data[i + 1] = data[i + 1] * 0.5 + 108; data[i + 2] = data[i + 2] * 0.5 + 127; continue; }
    const c = turned((data[i] << 16) | (data[i + 1] << 8) | data[i + 2]);
    data[i] = data[i] * 0.35 + (c >> 16) * 0.65; data[i + 1] = data[i + 1] * 0.35 + ((c >> 8) & 255) * 0.65; data[i + 2] = data[i + 2] * 0.35 + (c & 255) * 0.65;
  }
  return picture;
}
