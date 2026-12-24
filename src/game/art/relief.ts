/**
 * Gives pixel art a body. A sprite is drawn four times larger with its corners rounded off, every
 * part of it swells into a small volume, and one light from the north-west falls on it all. The
 * drawings stay the same ones: nothing here knows a wolf from a chest.
 *
 * `reliefPixels` is plain arithmetic, so it can be tested without a browser.
 */
export const DETAIL = 4;

export interface Picture { data: Uint8ClampedArray; w: number; h: number }

/** Where the light comes from: left, above and in front. */
const LIGHT = [-0.48, -0.62, 0.62] as const;
const DARK = 118;

/** `body` is something that stands and swells. `ground` is a floor: only its grain has height. */
export type Relief = "body" | "ground";

const bright = (r: number, g: number, b: number) => r * 0.3 + g * 0.59 + b * 0.11;

/** Neighbour weights for each of the 16 places inside a pixel. */
const WEIGHTS: Float32Array[] = Array.from({ length: DETAIL * DETAIL }, (_, place) => {
  const ox = ((place % DETAIL) + 0.5) / DETAIL - 0.5;
  const oy = (Math.floor(place / DETAIL) + 0.5) / DETAIL - 0.5;
  return Float32Array.from({ length: 9 }, (_none, i) => Math.exp(-(((i % 3) - 1 - ox) ** 2 + (Math.floor(i / 3) - 1 - oy) ** 2) / 0.46));
});

/** The outer contour takes the colour of what it holds, so it reads as an edge and not as ink. */
function softenContour({ data, w, h }: Picture): Uint8ClampedArray {
  const out = new Uint8ClampedArray(data);
  const solid = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && data[(y * w + x) * 4 + 3] > 0;
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const at = (y * w + x) * 4;
      if (data[at + 3] === 0 || data[at] + data[at + 1] + data[at + 2] > DARK) continue;
      if (solid(x - 1, y) && solid(x + 1, y) && solid(x, y - 1) && solid(x, y + 1)) continue;
      let [r, g, b, n] = [0, 0, 0, 0];
      for (let j = -1; j <= 1; j += 1) {
        for (let i = -1; i <= 1; i += 1) {
          if (!solid(x + i, y + j)) continue;
          const near = ((y + j) * w + x + i) * 4;
          if (data[near] + data[near + 1] + data[near + 2] <= DARK) continue;
          r += data[near]; g += data[near + 1]; b += data[near + 2]; n += 1;
        }
      }
      if (n === 0) continue;
      out[at] = data[at] * 0.45 + (r / n) * 0.27;
      out[at + 1] = data[at + 1] * 0.45 + (g / n) * 0.23;
      out[at + 2] = data[at + 2] * 0.45 + (b / n) * 0.32;
    }
  }
  return out;
}

/** Every new pixel takes the colour that weighs most around it: steps turn into curves, and dots stay dots. */
function enlarge(source: Uint8ClampedArray, w: number, h: number, mark: Uint8Array): Uint32Array {
  const from = new Uint32Array(source.buffer.slice(0));
  const W = w * DETAIL;
  const out = new Uint32Array(W * h * DETAIL);
  const near = new Uint32Array(9);
  // An eye is one dot: it holds its ground against the eight around it.
  const force = new Float32Array(9);
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      let same = true;
      for (let i = 0; i < 9; i += 1) {
        const nx = x + (i % 3) - 1;
        const ny = y + Math.floor(i / 3) - 1;
        const inside = nx >= 0 && ny >= 0 && nx < w && ny < h;
        near[i] = inside ? from[ny * w + nx] : 0;
        force[i] = inside && mark[ny * w + nx] === 2 ? 2.4 : 1;
        if (near[i] !== near[0]) same = false;
      }
      if (same && near[0] === 0) continue;
      for (let place = 0; place < DETAIL * DETAIL; place += 1) {
        let best = near[4];
        if (!same) {
          const weights = WEIGHTS[place];
          let most = 0;
          for (let i = 0; i < 9; i += 1) {
            let sum = 0;
            for (let j = 0; j < 9; j += 1) if (near[j] === near[i]) sum += weights[j] * force[j];
            if (sum > most) { most = sum; best = near[i]; }
          }
        }
        out[(y * DETAIL + Math.floor(place / DETAIL)) * W + x * DETAIL + (place % DETAIL)] = best;
      }
    }
  }
  return out;
}

/**
 * What the light must leave alone. 1 is the groove of a drawn line; 2 is a spark of its own, such
 * as an eye or a gem: a dot or two, much brighter or darker than everything around it.
 */
function marks({ data, w, h }: Picture): Uint8Array {
  const out = new Uint8Array(w * h);
  const tone = (x: number, y: number) => {
    const at = (y * w + x) * 4;
    return x < 0 || y < 0 || x >= w || y >= h || data[at + 3] === 0 ? -1 : bright(data[at], data[at + 1], data[at + 2]);
  };
  const same = (x: number, y: number, at: number) => x >= 0 && y >= 0 && x < w && y < h && [0, 1, 2, 3].every((c) => data[(y * w + x) * 4 + c] === data[at + c]);
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const own = tone(x, y);
      if (own < 0) continue;
      let [alike, dark, around, count, open] = [0, 0, 0, 0, 0];
      for (let i = 0; i < 9; i += 1) {
        if (i === 4) continue;
        const nx = x + (i % 3) - 1;
        const ny = y + Math.floor(i / 3) - 1;
        const near = tone(nx, ny);
        if (near < 0) { open += 1; continue; }
        if (same(nx, ny, (y * w + x) * 4)) alike += 1;
        else { around += near; count += 1; }
        if (near < 40) dark += 1;
      }
      const at = (y * w + x) * 4;
      const vivid = Math.max(data[at], data[at + 1], data[at + 2]);
      const spread = vivid - Math.min(data[at], data[at + 1], data[at + 2]);
      if (alike <= 1 && open === 0 && count > 0 && (own - around / count > 60 || (spread > 90 && vivid - around / count > 90) || (own < 48 && dark < 2))) out[y * w + x] = 2;
      else if (own < 40) out[y * w + x] = 1;
    }
  }
  return out;
}

/** Distance to the nearest zero of `field`, good enough to round a shape. */
function distances(field: Float32Array, w: number, h: number): void {
  const step = (at: number, other: number, cost: number) => { if (field[other] + cost < field[at]) field[at] = field[other] + cost; };
  for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) {
    const at = y * w + x;
    if (field[at] === 0) continue;
    if (x === 0 || y === 0 || x === w - 1 || y === h - 1) { field[at] = Math.min(field[at], 1); }
    if (x > 0) step(at, at - 1, 1);
    if (y > 0) { step(at, at - w, 1); if (x > 0) step(at, at - w - 1, 1.41); if (x < w - 1) step(at, at - w + 1, 1.41); }
  }
  for (let y = h - 1; y >= 0; y -= 1) for (let x = w - 1; x >= 0; x -= 1) {
    const at = y * w + x;
    if (field[at] === 0) continue;
    if (x < w - 1) step(at, at + 1, 1);
    if (y < h - 1) { step(at, at + w, 1); if (x < w - 1) step(at, at + w + 1, 1.41); if (x > 0) step(at, at + w - 1, 1.41); }
  }
}

/** Box blur, both ways, in place. */
function blur(field: Float32Array, w: number, h: number, radius: number): void {
  const line = new Float32Array(Math.max(w, h));
  const pass = (count: number, length: number, start: number, stride: number) => {
    for (let k = 0; k < count; k += 1) {
      const base = k * start;
      let sum = 0;
      for (let i = -radius; i <= radius; i += 1) sum += field[base + Math.min(length - 1, Math.max(0, i)) * stride];
      for (let i = 0; i < length; i += 1) {
        line[i] = sum / (radius * 2 + 1);
        sum += field[base + Math.min(length - 1, i + radius + 1) * stride] - field[base + Math.max(0, i - radius) * stride];
      }
      for (let i = 0; i < length; i += 1) field[base + i * stride] = line[i];
    }
  };
  pass(h, w, w, 1);
  pass(w, h, 1, w);
}

export function reliefPixels(picture: Picture, kind: Relief = "body"): Picture {
  const floor = kind === "ground";
  const { w, h } = picture;
  const W = w * DETAIL;
  const H = h * DETAIL;
  const mark = floor ? new Uint8Array(w * h) : marks(picture);
  const colors = enlarge(floor ? picture.data : softenContour(picture), w, h, mark);
  const markAt = (x: number, y: number) => mark[Math.floor(y / DETAIL) * w + Math.floor(x / DETAIL)];
  const flat = new Uint8ClampedArray(colors.buffer);
  const size = W * H;
  const body = new Float32Array(size);
  const parts = new Float32Array(size);
  const tone = new Float32Array(size);
  for (let i = 0; i < size; i += 1) {
    const at = i * 4;
    const there = flat[at + 3] > 0;
    const light = there ? bright(flat[at], flat[at + 1], flat[at + 2]) : 0;
    body[i] = there ? 1e6 : 0;
    parts[i] = there && (light > 34 || markAt(i % W, Math.floor(i / W)) === 2) ? 1e6 : 0;
    tone[i] = light / 255;
  }
  if (!floor) {
    distances(body, W, H);
    distances(parts, W, H);
  }
  blur(tone, W, H, 1);
  const height = new Float32Array(size);
  const dome = (d: number, reach: number) => { const t = Math.min(1, d / reach); return Math.sqrt(1 - (1 - t) ** 2) * reach; };
  for (let i = 0; i < size; i += 1) {
    if (body[i] > 0) height[i] = floor ? tone[i] * 15 : dome(body[i], 26) * 0.5 + dome(parts[i], 13) * 0.62 + tone[i] * 9;
  }
  blur(height, W, H, 2);
  blur(height, W, H, 1);
  const [low, high] = floor ? [0.62, 0.62] : [0.46, 0.88];

  const out = new Uint8ClampedArray(size * 4);
  for (let y = 0; y < H; y += 1) {
    for (let x = 0; x < W; x += 1) {
      const i = y * W + x;
      // The colour is averaged with its neighbours, which softens every inner line and the edge.
      let [r, g, b, a] = [0, 0, 0, 0];
      for (let j = -1; j <= 1; j += 1) {
        const ny = y + j;
        if (ny < 0 || ny >= H) continue;
        for (let k = -1; k <= 1; k += 1) {
          const nx = x + k;
          if (nx < 0 || nx >= W) continue;
          const at = (ny * W + nx) * 4;
          if (flat[at + 3] === 0) continue;
          const weight = (j === 0 ? 2 : 1) * (k === 0 ? 2 : 1);
          r += flat[at] * weight; g += flat[at + 1] * weight; b += flat[at + 2] * weight; a += weight;
        }
      }
      if (a === 0) continue;
      r /= a; g /= a; b /= a;
      const left = height[x > 0 ? i - 1 : i];
      const right = height[x < W - 1 ? i + 1 : i];
      const up = height[y > 0 ? i - W : i];
      const down = height[y < H - 1 ? i + W : i];
      let nx = left - right;
      let ny = up - down;
      const length = Math.hypot(nx, ny, 1.5);
      nx /= length; ny /= length;
      const nz = 1.5 / length;
      const lit = nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2];
      const day = Math.max(0, lit);
      // Shadows go towards violet, lights towards cream.
      if (!floor && markAt(x, y) === 2) {
        // An eye or a gem keeps its own light, so a small face never loses its look.
        const at = i * 4;
        out[at] = r * 1.08; out[at + 1] = g * 1.08; out[at + 2] = b * 1.08; out[at + 3] = (a / 16) * 255;
        continue;
      }
      const shine = Math.max(0, lit * 2 * nz - LIGHT[2]);
      const spread = Math.max(r, g, b) - Math.min(r, g, b);
      const gloss = shine ** 10 * (spread < 60 ? 92 : 46) * (tone[i] > 0.2 ? 1 : 0.25) * (floor ? 0.18 : 1);
      const back = Math.max(0, nx * 0.8 + ny * 0.35 - 0.35) * (floor ? 0 : 34);
      const ground = floor ? 1 : 1 - 0.16 * (y / H) ** 3;
      const out4 = i * 4;
      out[out4] = (r * (low + day * high) + gloss) * ground + back * 0.55;
      out[out4 + 1] = (g * (low - 0.01 + day * high) + gloss * 0.96) * ground + back * 0.6;
      out[out4 + 2] = (b * (low + 0.08 + day * (high - 0.1)) + gloss * 0.86) * ground + back;
      out[out4 + 3] = (a / 16) * 255;
    }
  }
  return { data: out, w: W, h: H };
}
