/** The shaping of sprites: size, edges, light from the north-west, and eyes that stay bright. */
import { DETAIL, reliefPixels, type Picture } from "../src/game/art/relief.ts";

let failed = 0;
const assert = (ok: boolean, what: string, got?: unknown) => {
  if (!ok) failed += 1;
  console.log(`${ok ? "ok" : "FAIL"} - ${what}${ok ? "" : ` (${JSON.stringify(got)})`}`);
};
const SIZE = 16;
const paint = (color: (x: number, y: number) => [number, number, number] | null): Picture => {
  const data = new Uint8ClampedArray(SIZE * SIZE * 4);
  for (let i = 0; i < SIZE * SIZE; i += 1) {
    const c = color(i % SIZE, Math.floor(i / SIZE));
    if (c) data.set([...c, 255], i * 4);
  }
  return { data, w: SIZE, h: SIZE };
};
const at = (p: Picture, x: number, y: number) => {
  const i = (Math.round((y + 0.5) * DETAIL) * p.w + Math.round((x + 0.5) * DETAIL)) * 4;
  return [...p.data.slice(i, i + 4)];
};
const sum = (c: number[]) => c[0] + c[1] + c[2];

const ball = paint((x, y) => (Math.hypot(x - 7.5, y - 7.5) < 6 ? (x === 8 && y === 8 ? [255, 40, 40] : [90, 110, 90]) : null));
const before = ball.data.slice();
const shaped = reliefPixels(ball);
assert(shaped.w === SIZE * DETAIL && shaped.h === SIZE * DETAIL, "the picture grows by DETAIL");
assert(ball.data.every((v, i) => v === before[i]), "the drawing itself is left alone");
assert(at(shaped, 0, 0)[3] === 0 && at(shaped, 7, 5)[3] === 255, "outside stays empty and inside stays full");
assert(sum(at(shaped, 4, 4)) > sum(at(shaped, 11, 11)) + 60, "north-west is lit, south-east is in shade", [at(shaped, 4, 4), at(shaped, 11, 11)]);
assert(at(shaped, 8, 8)[0] > 200, "a lone bright dot keeps its light", at(shaped, 8, 8));

const floor = reliefPixels(paint(() => [100, 120, 80]), "ground");
const middle = at(floor, 8, 8);
assert(Math.abs(sum(middle) - 300) < 45, "a flat floor keeps its colour", middle);
assert(sum(at(floor, 2, 2)) === sum(middle), "a flat floor has no slope");

if (failed) process.exit(1);
