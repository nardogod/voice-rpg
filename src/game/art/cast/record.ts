import { record, type Figure, type Ramp } from "../figures/brush";
import * as folk from "../figures/folk";
import { FLESH } from "../figures/creatures";
import { BARK, LEAF, NEEDLE } from "../figures/land";
import { BONE, EMBER } from "../figures/parts";
import type { Stuff } from "./carve";
import type { Cut } from "./replay";

const KNOWN = new Map<Ramp, Stuff>([[folk.STEEL, "iron"], [folk.IRON, "iron"], [folk.BRASS, "iron"], [folk.LEATHER, "leather"], [folk.WOOD, "wood"], [folk.LINEN, "cloth"], [folk.RED, "cloth"], [BONE, "bone"], [EMBER, "ember"], [FLESH, "skin"], [BARK, "wood"], [LEAF, "leaf"], [NEEDLE, "leaf"]]);
export const known = (tones: Ramp, stuff: Stuff): void => { KNOWN.set(tones, stuff); };

/** Runs an old drawing and keeps its strokes. `body` and `sheet` say what the colours nobody knows are made of. */
export function cutOf(draw: () => Figure, cx: number, foot: number, flip: boolean, body: Stuff, sheet: Stuff = "cloth"): Cut {
  const { made, strokes } = record(draw);
  return { strokes: strokes.map((s) => ("tones" in s ? { ...s, stuff: KNOWN.get(s.tones) ?? (s.t === "flat" ? sheet : body) } : s)), cx, foot, wide: Math.max(cx, made.w - cx) + 4, flip };
}
