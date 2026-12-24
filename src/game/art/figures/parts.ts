import { blend, Figure, ramp, tint, type Ramp } from "./brush";
import { BRASS, INK, IRON, LEATHER, LINEN, STEEL, WOOD } from "./folk";

/** What many creatures share: legs under a belly, a hood with nothing inside, wings, webs of legs. Drawn at their real size. */
export const BONE = ramp("2c2420 7c6c58 b8a888 dccfb0 f8f0dc");
export const EMBER = ramp("501008 a82c10 e8641c ffac38 ffe888");
export const HOLLOW = ramp("08060c 0e0a14 16101e 221a2c 30283c");

export interface Biped {
  cx: number; foot: number; leg: number; body: number; w: number;
  skin: Ramp; pants?: Ramp; boots?: Ramp; sleeve?: Ramp; glove?: Ramp; chest?: Ramp;
  armR?: number; legR?: number; hip?: number; reach?: number; low?: number;
  behind?: () => void; clothes?: (top: number, waist: number) => void; held?: (x: number, y: number) => void; other?: (x: number, y: number) => void;
  head: (x: number, y: number) => void;
}

/** Two legs, a trunk, two arms. The rest is told by the callbacks, each in its place between back and front. */
export function biped(f: Figure, o: Biped, step: number, breath: number): void {
  const s = step === 1 ? 1 : step === 3 ? -1 : 0;
  const up = step % 2;
  const { cx, foot } = o;
  const waist = foot - o.leg - up;
  const top = waist - o.body + breath;
  const hip = o.hip ?? o.w * 0.45;
  const legR = o.legR ?? 2.6;
  const armR = o.armR ?? 2.4;
  o.behind?.();
  for (const k of [-1, 1]) {
    const lift = k * s > 0 ? 2 : 0;
    f.limb(cx + k * hip, waist - 1, cx + k * (hip + 0.8), foot - 1.6 - lift, legR, legR * 0.86, o.pants ?? o.skin, { bias: k > 0 ? -0.12 : 0 });
    f.ball(cx + k * (hip + 1.2), foot - 1 - lift, legR * 1.15, 1.7, o.boots ?? o.pants ?? o.skin, { bias: k > 0 ? -0.1 : 0 });
  }
  f.ball(cx, top + o.body / 2 + 0.6, o.w, o.body / 2 + 1.8, o.chest ?? o.skin);
  o.clothes?.(top, waist);
  const reach = o.reach ?? 2;
  const low = o.low ?? 1;
  for (const k of [-1, 1]) {
    const [hx, hy] = [cx + k * (o.w + reach), waist - low - (k * s < 0 ? 1 : 0)];
    if (k > 0) o.held?.(hx, hy); else o.other?.(hx, hy);
    f.limb(cx + k * (o.w - 1), top + 2.6, cx + k * (o.w + reach * 0.9), (top + hy) / 2 + 1.4, armR * 1.1, armR * 0.95, o.sleeve ?? o.skin, { bias: k > 0 ? -0.12 : 0.03 });
    f.limb(cx + k * (o.w + reach * 0.9), (top + hy) / 2 + 1.4, hx, hy, armR * 0.95, armR * 0.8, o.sleeve ?? o.skin, { bias: k > 0 ? -0.12 : 0.03 });
    f.ball(hx, hy + 0.8, armR * 0.85, armR * 0.8, o.glove ?? o.skin, { bias: k > 0 ? -0.08 : 0.05 });
  }
  o.head(cx, top);
}

export interface Robed { cx: number; foot: number; tall: number; w: number; hem: number; cloth: Ramp; trim: Ramp; inside?: Ramp; hand?: Ramp; eye?: number; held?: (x: number, y: number) => void; head?: (x: number, y: number) => void; ragged?: boolean; float?: number }

/** A long robe, with a hood over the dark unless `head` says otherwise. */
export function robed(f: Figure, o: Robed, step: number, breath: number): void {
  const sway = (step === 1 ? 1 : step === 3 ? -1 : 0) * 1.4;
  const foot = o.foot - (o.float ?? 0) + (o.float ? breath : 0);
  const top = foot - o.tall + 11 + (o.float ? 0 : breath);
  const { cx, w, hem } = o;
  const low: [number, number][] = [];
  const n = 8;
  for (let i = n; i >= 0; i -= 1) low.push([cx - hem + (i / n) * hem * 2 + sway, foot - (o.ragged && i % 2 ? 3.6 : 0)]);
  f.flat([[cx - w, top + 2], [cx + w, top + 2], ...low], o.cloth, { bias: -0.02 });
  for (const [u, tone] of [[-0.7, 3], [-0.45, 1], [-0.15, 1], [0.35, 1], [0.6, 0], [0.8, 1]] as const) for (let y = top + 6; y < foot - (o.ragged ? 4 : 1); y += 1) { const t = (y - top) / (foot - top); f.dot(cx + u * (w + (hem - w) * t) + sway * t, y, o.cloth[tone]); }
  if (!o.ragged) f.rect(cx - hem + 1 + sway, foot - 2, hem * 2 - 2, 1, o.trim[2]);
  f.rect(cx - 1, top + 5, 2, foot - top - 7, o.trim[1]); f.rect(cx - 1, top + 5, 1, foot - top - 7, o.trim[2]);
  for (const k of [-1, 1]) {
    const [hx, hy] = [cx + k * (w + 2.6), top + 10.4];
    if (k > 0) o.held?.(hx, hy);
    f.limb(cx + k * (w - 0.6), top + 3, hx, hy - 1.4, 2.6, 3, o.cloth, { bias: k > 0 ? -0.12 : 0.05 });
    f.ball(hx, hy + 1, 1.6, 1.5, o.hand ?? BONE);
  }
  if (o.head) { o.head(cx, top); return; }
  f.ball(cx, top - 3, 6.4, 7, o.cloth, { bias: 0.04 });
  f.ball(cx, top - 2, 4.2, 4.8, o.inside ?? HOLLOW, { seam: false });
  const eye = o.eye ?? 0xd8f060;
  f.eye(cx - 3, top - 3, eye, 2); f.eye(cx + 1, top - 3, eye, 2);
  f.flat([[cx - w - 0.6, top + 2], [cx + w + 0.6, top + 2], [cx + w * 0.6, top + 5.4], [cx - w * 0.6, top + 5.4]], o.cloth, { bias: 0.05 });
}

export function skull(f: Figure, x: number, y: number, r: number, tones: Ramp, eye: number): void {
  f.ball(x, y, r, r * 0.95, tones, { bias: 0.12 });
  f.rect(x - r * 0.55, y + r * 0.6, r * 1.1, r * 0.55, tones[2]);
  for (let i = -1; i <= 1; i += 1) f.dot(x + i * 1.6 - 0.4, y + r * 0.95, tones[0]);
  f.rect(x - r * 0.62, y - 0.6, 2, 2, INK); f.rect(x + r * 0.62 - 2, y - 0.6, 2, 2, INK);
  f.eye(x - r * 0.62 + 0.6, y, eye); f.eye(x + r * 0.62 - 1.4, y, eye);
  f.dot(x - 0.4, y + r * 0.42, INK);
}

/** A pair of leather wings, seen from the front. `up` lifts the tips. */
export function wings(f: Figure, cx: number, y: number, span: number, tall: number, tones: Ramp, up: number, bone: Ramp = tones): void {
  for (const k of [-1, 1]) {
    const bias = k > 0 ? -0.14 : 0.02;
    const tip: [number, number] = [cx + k * span, y - tall * 0.5 - up];
    f.flat([[cx + k * 2, y], [cx + k * span * 0.5, y - tall * 0.62 - up * 0.6], tip, [cx + k * span * 0.86, y + tall * 0.34], [cx + k * span * 0.62, y + tall * 0.14], [cx + k * span * 0.44, y + tall * 0.5], [cx + k * span * 0.24, y + tall * 0.2], [cx + k * 2, y + tall * 0.46]], tones, { bias: bias - 0.16 });
    for (const [tx, ty] of [[tip[0], tip[1]], [cx + k * span * 0.86, y + tall * 0.3], [cx + k * span * 0.44, y + tall * 0.44]]) f.limb(cx + k * span * 0.5, y - tall * 0.56 - up * 0.6, tx, ty, 0.9, 0.5, bone, { bias: bias + 0.25, seam: false });
    f.limb(cx + k * 2, y + 1, cx + k * span * 0.5, y - tall * 0.58 - up * 0.6, 1.4, 1, bone, { bias: bias + 0.15 });
  }
}

/** Legs that go out, up and down again, half on each side. */
export function legs(f: Figure, cx: number, y: number, foot: number, reach: number, pairs: number, tones: Ramp, step: number, r = 1.2, knee = 7): void {
  for (let i = 0; i < pairs; i += 1) for (const k of [-1, 1]) {
    // A fan from the back, high up, to the front, low down: gaps between the legs keep them legs.
    const t = pairs === 1 ? 1 : i / (pairs - 1);
    const lift = (i + (k > 0 ? 1 : 0) + step) % 2 && step ? 1.6 : 0;
    const x1 = cx + k * reach * (0.5 + Math.sin(t * Math.PI) * 0.14 + (1 - t) * 0.12);
    const ky = y - knee * (1.35 - t * 1.25);
    const x2 = cx + k * reach * (1.12 - t * 0.62);
    f.limb(cx + k * 3, y + t * 3, x1, ky - lift, r * 1.1, r * 0.9, tones, { bias: k > 0 ? -0.12 : 0.04 });
    f.limb(x1, ky - lift, x2, foot - (1 - t) * 7 - lift, r * 0.9, r * 0.4, tones, { bias: k > 0 ? -0.12 : 0.04 });
  }
}

export interface Hound { coat: Ramp; belly?: Ramp; w?: number; tall?: number; snout?: number; ear?: "sharp" | "round" | "none"; tail?: "bush" | "thin" | "none"; eye: number; legR?: number; bulk?: number }
/** Four legs, seen from the side, looking west. Returns the middle of the head. */
export function hound(f: Figure, cx: number, foot: number, o: Hound, step: number, breath: number): { hx: number; hy: number; back: number; w: number } {
  const w = o.w ?? 10;
  const tall = o.tall ?? 9;
  const bulk = o.bulk ?? 5.4;
  const r = o.legR ?? 1.9;
  const s = step === 1 ? 1 : step === 3 ? -1 : 0;
  const y = foot - tall - bulk * 0.4 + breath * 0.6;
  if (o.tail === "bush") f.limb(cx + w, y - 2, cx + w + 5, y - 5, 1.8, 2.6, o.coat).limb(cx + w + 5, y - 5, cx + w + 7, y - 10, 2.4, 0.5, o.coat);
  if (o.tail === "thin") f.limb(cx + w, y - 2, cx + w + 5, y + 1, 1.3, 0.9, o.coat).limb(cx + w + 5, y + 1, cx + w + 8, y - 4, 0.9, 0.4, o.coat);
  const leg = (x: number, k: number, far: boolean) => { const o2 = { bias: far ? -0.42 : -0.02 }; f.limb(x, y + 1, x + k * 1.5 + (x > cx ? 1 : 0.4), y + tall * 0.55, r * 1.3, r, o.coat, o2).limb(x + k * 1.5 + (x > cx ? 1 : 0.4), y + tall * 0.55, x + k * 3, foot - 1.4, r * 0.95, r * 0.75, o.coat, o2).ball(x + k * 3 - 0.8, foot - 0.9, r * 1.15, 1.3, o.coat, o2); };
  leg(cx - w * 0.62 - 1, -s, true); leg(cx + w * 0.72 - 1, s, true);
  f.limb(cx - w * 0.45, y, cx + w * 0.6, y + 0.4, bulk, bulk * 0.86, o.coat);
  if (o.belly) f.limb(cx - w * 0.4, y + bulk * 0.66, cx + w * 0.4, y + bulk * 0.62, 1.7, 1.3, o.belly, { bias: -0.15, seam: false });
  leg(cx - w * 0.6, s, false); leg(cx + w * 0.75, -s, false);
  const [hx, hy] = [cx - w - 2, y - bulk * 0.62];
  f.limb(cx - w * 0.6, y - 1, hx + 1, hy + 1, bulk * 0.8, bulk * 0.62, o.coat);
  const snout = o.snout ?? 5;
  f.ball(hx, hy, 4.2, 3.8, o.coat, { bias: 0.05 });
  f.limb(hx - 1, hy + 1, hx - snout, hy + 1.6, 2.4, 1.6, o.coat, { bias: 0.02 });
  f.dot(hx - snout - 1, hy + 1, INK); f.row(hx - snout, hy + 3, snout - 1, INK); f.dot(hx - snout + 1, hy + 3, 0xf4ecd8); f.dot(hx - 2, hy + 3, 0xf4ecd8);
  if (o.ear !== "none") { const tall2 = o.ear === "round" ? 2 : 5; f.limb(hx + 2.6, hy - 2, hx + 3.6, hy - 2 - tall2, 1.7, o.ear === "round" ? 1.5 : 0.4, o.coat, { bias: -0.2 }).limb(hx + 0.4, hy - 2.4, hx + 0.8, hy - 3 - tall2, 1.7, o.ear === "round" ? 1.5 : 0.4, o.coat, { bias: 0.1 }); }
  f.dot(hx - 1, hy - 1, INK); f.eye(hx - 2, hy - 1, o.eye);
  return { hx, hy, back: y - bulk, w };
}

export function blade(f: Figure, x: number, y: number, long: number, tones: Ramp = STEEL, lean = 0.22, guard: Ramp = BRASS): void {
  const [tx, ty] = [x + lean * long, y - long];
  f.flat([[x - 1.7, y - 2], [tx - 1.2, ty + 2], [tx + 0.4, ty], [tx + 1.6, ty + 2.4], [x + 1.7, y - 2]], tones, { bias: 0.25 });
  f.limb(x + 0.3, y - 3, tx, ty + 3, 0.5, 0.4, tones, { bias: -0.5, seam: false });
  f.limb(x - 2.8, y - 1.6, x + 3, y - 1.2, 0.9, 0.9, guard); f.limb(x, y, x - 0.4, y + 2.4, 0.9, 0.8, LEATHER);
}
export function staff(f: Figure, x: number, foot: number, top: number, tones: Ramp = WOOD): void { f.limb(x, foot - 1, x, top, 1, 1, tones); }
export function club(f: Figure, x: number, y: number, long: number, tones: Ramp = WOOD, nails = true): void {
  f.limb(x, y + 2, x + 2, y - long, 1.2, 3.2, tones);
  if (nails) for (const [dx, dy] of [[0.4, -long + 1], [3.4, -long + 2], [2.6, -long + 5]]) f.dot(x + dx, y + dy, IRON[4]);
}
/** Drops of light that sit on dark things. */
export function sparks(f: Figure, points: readonly (readonly [number, number])[], color: number): void { for (const [x, y] of points) f.dot(x, y, color); }
export function crown(f: Figure, x: number, y: number, w: number, tones: Ramp = BRASS, gem = 0xd83838): void {
  f.rect(x - w, y, w * 2, 2, tones[2]); f.row(x - w, y + 1, w * 2, tones[1]);
  for (let i = 0; i <= 4; i += 1) f.rect(x - w + (i * (w * 2 - 1)) / 4, y - (i % 2 ? 1 : 2.4), 1, i % 2 ? 1 : 2.4, tones[3]);
  f.dot(x - 0.4, y, gem);
}
export { blend, tint, LINEN };
