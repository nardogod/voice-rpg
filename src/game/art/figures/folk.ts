import { Figure, ramp, type Ramp } from "./brush";

/** People with grown-up proportions: a head is a fourth of the height, faces are a few dots, gear carries the detail. */
export const FAIRSKIN = ramp("4a2a24 94603f c08a62 dcae84 f0d0a8");
export const STEEL = ramp("1c2230 414c60 6e7c92 a2b0c0 e4ecf2");
export const IRON = ramp("16181f 30343f 50565f 7c838a b4babc");
export const RED = ramp("2c0c14 5c1820 8c2828 b44838 d87858");
export const BLUE = ramp("101830 20345c 34548a 5480b0 90b4d4");
export const GREEN = ramp("101e18 22402c 3c6440 608a54 98b478");
export const VIOLET = ramp("180e28 341f50 54347a 7c58a0 b090cc");
export const LEATHER = ramp("1a100e 3e261c 64422c 8c643e b8905c");
export const LINEN = ramp("38302e 74685c a89a84 cec2a8 ece4d0");
export const BRASS = ramp("2e1c0c 6a4418 a47828 d4ac48 f4dc90");
export const WOOD = ramp("1c120e 46301e 6e4e30 946e44 bc9864");
export const INK = 0x0e0c12;
export const BROWN_HAIR = ramp("180e0c 38221a 583a28 7c583a a4805a");
export const BLACK_HAIR = ramp("0c0c14 1e2030 343a4c 545e70 848ea0");
export const FAIR = ramp("38220e 7a5424 ac8040 d0aa64 ecd49c");
export const RUST = ramp("240c08 5a2214 8c3c1c b4602c d88c50");
export const ASH = ramp("26262e 585a66 8a8c98 b8bac2 e4e4e6");
const FUR = ramp("201c1c 4a423e 72665c 9a8c7c c4b8a4");

export type Way = "south" | "north" | "east" | "west";
export interface Look {
  hair: Ramp; cloth: Ramp; trim: Ramp; legs: Ramp; boots: Ramp; metal?: Ramp;
  head: "bare" | "helm" | "hood" | "hat" | "cap" | "bald" | "crown"; hat?: Ramp;
  torso: "plate" | "harness" | "tunic" | "robe";
  cape?: Ramp; fur?: boolean; shield?: boolean; beard?: boolean; paint?: boolean; girl?: boolean;
  tool?: "sword" | "axe" | "spear" | "staff" | "bow" | "club" | "mace" | "dagger" | "wand" | "crook"; orb?: Ramp; heavy?: boolean;
  /** A cap of cloth or leather, whatever its old shape. */
  soft?: boolean;
  skin?: Ramp; helmet?: Ramp; greaves?: Ramp; crest?: Ramp; charm?: number;
  /** What the weapon and the shield are made of. `size` grows with the level the weapon asks for. */
  blade?: Ramp; guard?: Ramp; grip?: Ramp; size?: number; gleam?: number;
  board?: Ramp; rim?: Ramp; boss?: Ramp; round?: boolean; spikes?: boolean;
}

/** Canvas 64x64, middle at x 32; the feet stand at y 56. `step` 0-3 walks, `breath` 0-1, `swing` 0-1 brings the weapon down. */
export function person(look: Look, way: Way, step = 0, breath = 0, swing = -1): Figure {
  if (way === "west") return person(look, "east", step, breath, swing).mirror();
  const f = new Figure(64, 64);
  const SKIN = look.skin ?? FAIRSKIN;
  const BLADE = look.blade ?? STEEL;
  const GUARD = look.guard ?? BRASS;
  const GRIP = look.grip ?? WOOD;
  const [side, back] = [way === "east", way === "north"];
  const cx = 32;
  const y = 16 - (step % 2);
  const b = y + breath;
  const stride = step === 1 ? 1 : step === 3 ? -1 : 0;
  // Short and broad: the body is pressed towards the feet, the head keeps its size.
  const [KX, KY] = [0.88, 0.39];
  const NECK = 9;
  f.squeeze(KX, KY, cx, 56);
  const headOnly = (paint: () => void) => { const neck = NECK + 16; f.squeeze(1.04, 0.98, cx, neck, (56 - neck) * (1 - KY) + 1.5); paint(); f.squeeze(KX, KY, cx, 56); };
  const metal = look.metal ?? IRON;
  const wide = side ? 4.6 : look.girl ? 6.2 : look.heavy ? 8.4 : 7.4;
  const waist = side ? 3.4 : look.girl ? 3.8 : 5;
  const robe = look.torso === "robe";

  const cape = () => {
    if (!look.cape) return;
    const c = look.cape;
    if (side) f.flat([[30, 9 + b], [34, 9 + b], [31, 30 + y], [23 - Math.abs(stride) * 3, 36 + y - Math.abs(stride)], [26, 20 + b]], c, { bias: -0.05 });
    else {
      f.flat([[cx - wide, 9 + b], [cx + wide, 9 + b], [cx + wide + 2 + stride, 35 + y], [cx + 4, 37 + y], [cx, 35 + y], [cx - 5, 37 + y], [cx - wide - 2 + stride, 35 + y]], c, { bias: back ? 0 : -0.5 });
      if (back) for (const [dx, tone, from] of [[-6, 3, 13], [-5, 1, 15], [-2, 1, 18], [-1, 3, 19], [3, 1, 14], [6, 0, 16]] as const) f.rect(cx + dx, from + b, 1, 35 + y - from - b, c[tone]);
    }
    if (look.fur) for (let i = 0; i < 7; i += 1) f.limb(cx - wide + i * wide * 0.33, 9 + b, cx - wide + i * wide * 0.33 - 0.5, 14 + b + (i % 2) * 2, 2.4, 0.6, FUR);
  };

  const legs = () => {
    const plated = look.greaves !== undefined || look.torso === "plate" && look.legs === look.boots;
    const metal = look.greaves ?? look.legs;
    for (const k of side ? [1, -1] : [-1, 1]) {
      const fore = k * stride;
      const far = side && k > 0 ? -0.4 : 0;
      const hipX = side ? cx : cx + k * 3;
      const footX = side ? cx + fore * 6 : cx + k * 4.2;
      const footY = 39.4 - (side ? Math.max(0, -fore) * 2 : Math.max(0, fore) * 2.6) + 16;
      const kneeX = side ? cx + fore * 3.4 + 1 : cx + k * 3.9;
      f.limb(hipX, 24 + y, kneeX, 31.5 + y, 3.2, 2.6, look.legs, { bias: far });
      if (plated) f.limb(kneeX, 31.5 + y, footX, footY - 3, 2.5, 1.9, metal, { bias: far });
      else {
        // Trousers to the middle of the shin, then the boot.
        const [midX, midY] = [kneeX + (footX - kneeX) * 0.5, 31.5 + y + (footY - 34.5 - y) * 0.5];
        f.limb(kneeX, 31.5 + y, midX, midY, 2.6, 2.4, look.legs, { bias: far }).limb(midX, midY, footX, footY - 3, 2.6, 2, look.boots, { bias: far });
      }
      if (plated) f.ball(kneeX, 31 + y, 2.3, 2.1, metal, { bias: far + 0.15 });
      else f.row(kneeX + (footX - kneeX) * 0.5 - 2, 31.5 + y + (footY - 34.5 - y) * 0.5, 5, look.boots[3]);
      f.ball(footX + (side ? 1.4 : k * 0.4), footY - 0.6, side ? 3.4 : 2.6, 1.8, look.boots, { bias: far });
    }
  };
  const skirt = () => {
    const sway = stride * 1.6;
    f.ball(cx - (side ? stride * 3 : 3), 54.6, 2.8, 1.7, look.boots).ball(cx + (side ? stride * 3 : 3), 54.6, 2.8, 1.7, look.boots);
    f.flat([[cx - waist, 20 + b], [cx + waist, 20 + b], [cx + (side ? 6 : 8.4) + sway, 38 + y * 0.5 + 8], [cx + 2, 46.4 + y * 0.5], [cx - (side ? 6 : 8.4) + sway, 38 + y * 0.5 + 8]], look.cloth, { bias: -0.02 });
    // Folds
    for (const [u, tone, from] of [[-0.62, 3, 27], [-0.4, 1, 25], [-0.1, 1, 30], [0.05, 3, 31], [0.4, 1, 24], [0.6, 1, 26], [0.8, 0, 28]] as const) for (let yy = from + y; yy < 45 + y * 0.5; yy += 1) {
      const t = (yy - 20 - y) / 26;
      f.dot(cx + u * (waist + ((side ? 6 : 8.4) - waist) * t) + sway * t, yy, look.cloth[tone]);
    }
    for (let x = cx - 12; x < cx + 13; x += 1) { const yy = Math.round(44 + y * 0.5); if (f.see(x, yy) !== -1) { f.dot(x, yy, look.trim[2]); f.dot(x, yy + 1, look.trim[1]); } }
    if (!back && !side) { f.rect(cx - 1, 24 + b, 3, 13, look.trim[1]); f.rect(cx - 1, 24 + b, 1, 13, look.trim[3]); }
  };

  const torso = () => {
    const t = look.torso;
    f.flat([[cx - wide, 10 + b], [cx - 2, 7.6 + b], [cx + 2, 7.6 + b], [cx + wide, 10 + b], [cx + wide - 1.4, 15 + b], [cx + waist, 21 + b], [cx + waist + 0.6, 25 + y], [cx - waist - 0.6, 25 + y], [cx - waist, 21 + b], [cx - wide + 1.4, 15 + b]], look.torso === "harness" ? SKIN : look.cloth, { bias: -0.06 });
    if (t === "plate") {
      f.ball(cx - (side ? -0.6 : 2.6), 13.4 + b, side ? 4.4 : 4, 4.8, metal, { bias: 0.02 });
      if (!side) f.ball(cx + 2.6, 13.4 + b, 4, 4.8, metal, { bias: -0.12 });
      f.flat([[cx - waist - 0.6, 18 + b], [cx + waist + 0.6, 18 + b], [cx + waist, 22 + b], [cx - waist, 22 + b]], metal, { bias: -0.15 });
      f.row(cx - waist, 19 + b, waist * 2, metal[3]);
      if (!side && !back) { f.dot(cx - 0, 11 + b, look.trim[3]); f.rect(cx - 1, 12 + b, 2, 2, look.trim[2]); f.dot(cx, 14 + b, look.trim[1]); }
      // Tassets over the thighs
      f.flat([[cx - waist - 1.6, 24 + b], [cx - 0.4, 24 + b], [cx - 1.4, 30 + y], [cx - waist - 2, 29 + y]], metal, { bias: 0 });
      f.flat([[cx + 0.4, 24 + b], [cx + waist + 1.6, 24 + b], [cx + waist + 2, 29 + y], [cx + 1.4, 30 + y]], metal, { bias: -0.2 });
      f.flat([[cx - 1.6, 24 + b], [cx + 1.8, 24 + b], [cx + 1.4, 32 + y], [cx - 1.2, 32 + y]], look.cloth);
    } else if (t === "harness") {
      if (!back) {
        if (look.girl) { f.flat([[cx - wide, 10 + b], [cx + wide, 10 + b], [cx + waist + 0.6, 19.6 + b], [cx - waist - 0.6, 19.6 + b]], look.cloth, { bias: -0.04 }); f.row(cx - 4, 10 + b, 9, look.cloth[3]); f.rect(cx, 11 + b, 1, 8, look.cloth[0]); f.row(cx - 4, 18 + b, 9, look.cloth[1]); }
        else {
          f.ball(cx - (side ? -1 : 3), 13 + b, 3.6, 3.2, SKIN, { bias: 0.04 }); if (!side) f.ball(cx + 3, 13 + b, 3.6, 3.2, SKIN, { bias: -0.12 });
          for (const yy of [18, 20]) for (const dx of side ? [1] : [-2, 1]) f.row(cx + dx, yy + b, 2, SKIN[3]);
          f.rect(cx, 16 + b, 1, 7, SKIN[1]);
        }
      }
      f.limb(cx - wide + 1.6, 10 + b, cx + waist, 22 + b, 1.2, 1.2, look.cloth);
      f.ball(cx, 16 + b, 1.8, 1.8, metal, { bias: 0.2 });
      f.flat([[cx - waist - 1.6, 24 + y], [cx + waist + 1.6, 24 + y], [cx + waist + 1, 31 + y], [cx + 2, 30 + y], [cx, 33 + y], [cx - 3, 30 + y], [cx - waist - 1, 32 + y]], FUR, { bias: -0.05 });
    } else if (t === "tunic") {
      f.flat([[cx - waist - 1, 23 + b], [cx + waist + 1, 23 + b], [cx + waist + 2.4, 31 + y], [cx, 29 + y], [cx - waist - 2.4, 31 + y]], look.cloth, { bias: -0.05 });
      if (!back) { f.limb(cx - wide + 2, 9.6 + b, cx + waist, 21 + b, 1.1, 1.1, look.trim); f.rect(cx - 1, 10 + b, 1, 5, LINEN[2]); f.dot(cx - 2, 11 + b, LINEN[3]); f.dot(cx, 13 + b, LINEN[3]); }
    } else if (!back) {
      f.flat([[cx - 3, 8 + b], [cx + 3, 8 + b], [cx + 0.6, 17 + b], [cx - 0.6, 17 + b]], look.trim, { bias: -0.1 });
    }
    if (look.charm !== undefined) { if (back) f.row(cx - 3, 8 + b, 7, BRASS[2]); else { f.dot(cx - 3, 9 + b, BRASS[3]); f.dot(cx + 3, 9 + b, BRASS[3]); f.dot(cx - 2, 11 + b, BRASS[2]); f.dot(cx + 2, 11 + b, BRASS[2]); f.rect(cx - 1, 12 + b, 3, 4, look.charm); f.dot(cx - 1, 12 + b, 0xffffff); } }
    // Belt, buckle, pouch
    f.row(cx - waist - 0.6, 22 + b, waist * 2 + 1.4, LEATHER[3]); f.row(cx - waist - 0.6, 23 + b, waist * 2 + 1.4, LEATHER[1]);
    if (!back) { f.rect(cx - 1, 22 + b, 2, 2, BRASS[3]); f.dot(cx, 23 + b, BRASS[1]); f.rect(cx + waist - 1, 24 + b, 3, 3, LEATHER[2]); f.row(cx + waist - 1, 24 + b, 3, LEATHER[3]); }
    if (back && look.tool === "bow") { f.limb(cx + 5, 6 + b, cx - 2, 20 + b, 2.4, 1.8, LEATHER); for (const k of [0, 1, 2]) f.rect(cx + 4 + k * 2, 2 + b + k, 1, 4, k % 2 ? RED[3] : LINEN[3]); }
  };

  const arm = (right: boolean) => {
    const s = right ? 1 : -1;
    const sway = side ? -stride * s * 3 : 0;
    const [sx, sy] = side ? [cx - 0.4, 11 + b] : [cx + s * wide, 11.4 + b];
    let [ex, ey] = side ? [sx - 0.8 + sway * 0.6, 17 + b] : [cx + s * (wide + 2.2), 17 + b];
    let [hx, hy] = side ? [sx + 1.8 + sway, 23 + b] : [cx + s * (wide + 2.4), 23 + b];
    const holds = right && look.tool;
    if (side && (holds === "staff" || holds === "crook" || holds === "spear")) { hx += 10; ex += 4; hy -= 5; }
    if (holds === "bow") { hx += side ? 13 : 4; ex += side ? 4 : 1; hy -= side ? 6 : 3; }
    let aim: [number, number] = side ? [0.62, -0.78] : [0.36, -0.93];
    if (holds && swing >= 0) {
      const a = (side ? -2.2 : -1.9) + swing * 2.9;
      aim = [Math.cos(a), Math.sin(a)];
      hx = sx + aim[0] * 9; hy = sy + aim[1] * 8 + 2; ex = (sx + hx) / 2; ey = (sy + hy) / 2 + 1.5;
    }
    const along = (d: number, across = 0): [number, number] => [hx + aim[0] * d - aim[1] * across, hy + aim[1] * d + aim[0] * across];
    const size = look.size ?? 0.72;
    const gleam = (points: [number, number][]) => { if (look.gleam !== undefined) for (const [x, yy] of points) f.dot(x, yy, look.gleam); };
    if (holds && holds !== "spear" && holds !== "staff" && holds !== "crook") f.hold(hx, hy, holds === "bow" ? size * 0.94 : size);
    if (holds === "sword" || holds === "dagger") {
      const long = holds === "sword" ? 22 : 13;
      f.flat([along(3, -1.8), along(long - 3, -1.4), along(long, 0), along(long - 3, 1.4), along(3, 1.8)], BLADE, { bias: 0.3 });
      for (let d = 4; d < long - 4; d += 1) f.dot(...along(d, 0.4), BLADE[2]);
      f.limb(...along(2.4, -3.8), ...along(2.4, 3.8), 1, 1, GUARD); f.limb(...along(-3), ...along(2), 0.9, 0.9, GRIP); f.ball(...along(-3.6), 1.3, 1.3, GUARD);
      gleam([along(5), along(long * 0.5), along(long * 0.75)]);
    }
    if (holds === "axe") {
      f.limb(...along(-9), ...along(17), 1.1, 1.1, GRIP);
      f.flat([along(9, 0), along(7, 7), along(12, 8.6), along(17, 6.4), along(16, 0)], BLADE, { bias: 0.02 });
      f.flat([along(7, 7), along(12, 8.6), along(17, 6.4), along(12, 6.6)], BLADE, { bias: 0.6 });
      f.flat([along(10, 0), along(9, -4.6), along(15, -4.6), along(15, 0)], BLADE, { bias: -0.16 });
      gleam([along(12, 3), along(12, 5), along(12.5, -2.6)]);
    }
    if (holds === "club") { f.limb(...along(-3), ...along(15), 1.2, 3.4, BLADE); for (const [d, k] of [[9, -2.4], [13, 2.6], [15, -1.6]]) f.dot(...along(d, k), GUARD[3]); gleam([along(12), along(8, 1)]); }
    if (holds === "mace") {
      f.limb(...along(-4), ...along(12), 1.1, 1.1, GRIP); f.ball(...along(14.6), 4.2, 4.2, BLADE, { bias: 0.05 });
      for (let i = 0; i < 6; i += 1) { const a = (i / 6) * Math.PI * 2; const [mx, my] = along(14.6); f.limb(mx + Math.cos(a) * 3.6, my + Math.sin(a) * 3.6, mx + Math.cos(a) * 6.4, my + Math.sin(a) * 6.4, 1.2, 0.3, GUARD); }
      gleam([along(14.6), along(16, 1.4)]);
    }
    if (holds === "wand") { f.limb(...along(-3), ...along(9), 1, 0.9, GRIP); f.limb(...along(9), ...along(12, 3), 0.9, 0.5, GRIP).limb(...along(9), ...along(12, -3), 0.9, 0.5, GRIP); f.ball(...along(13), 2.9, 2.9, look.orb ?? GREEN, { bias: 0.25 }); }
    if (holds === "bow") {
// A wide curve away from the body, tips turned out, the string straight behind it.
      const curve = (t: number): [number, number] => [hx - 5.6 + Math.cos(t * 1.45) * 6.4, hy + t * 15];
      for (let i = -6; i < 6; i += 1) f.limb(...curve(i / 6), ...curve((i + 1) / 6), 1.7 - Math.abs(i + 0.5) * 0.13, 1.7 - Math.abs(i + 0.5) * 0.13, GRIP, { bias: 0.1 });
      for (const k of [-1, 1]) f.limb(...curve(k), hx - 3.4, hy + k * 17, 0.9, 0.6, GRIP, { bias: 0.3 });
      for (let k = -14; k <= 14; k += 1) f.dot(hx - 5.2, hy + k, LINEN[3]);
      f.limb(hx + 0.8, hy - 2.6, hx + 0.8, hy + 2.6, 2, 2, GUARD); gleam([curve(-0.6), curve(0.6)]);
    }
    f.squeeze(KX, KY, cx, 56);
    if (holds === "spear") { f.limb(hx, 55, hx, b - 9, 1.1, 1.1, GRIP); f.hold(hx, b - 7, size + 0.18); f.flat([[hx - 3, b - 8], [hx + 0.3, b - 17], [hx + 3.6, b - 8], [hx + 0.3, b - 5]], BLADE, { bias: 0.3 }); f.limb(hx - 2, b - 5, hx + 2.6, b - 5, 0.9, 0.9, GUARD); gleam([[hx, b - 10], [hx, b - 13]]); f.squeeze(KX, KY, cx, 56); }
    if (holds === "staff" || holds === "crook") {
      f.limb(hx, 55, hx, b - 5, 1.2, 1.2, GRIP); f.hold(hx, b - 5, size + 0.22);
      if (holds === "crook") { f.limb(hx, b - 5, hx - 1, b - 11, 1.1, 1.1, GRIP).limb(hx - 1, b - 11, hx + 4, b - 13, 1.1, 1, GRIP).limb(hx + 4, b - 13, hx + 5.6, b - 9, 1, 0.8, GRIP); f.ball(hx + 3, b - 8.4, 2, 2, look.orb ?? GREEN, { bias: 0.3 }); }
      else { f.limb(hx, b, hx - 3, b - 5, 0.9, 0.7, GRIP).limb(hx, b, hx + 3, b - 5, 0.9, 0.7, GRIP); f.ball(hx, b - 4, 2.2, 2.2, look.orb ?? GREEN, { bias: 0.25 }); }
      f.squeeze(KX, KY, cx, 56);
    }
    const bare = look.torso === "harness";
    const thick = look.girl ? 0.82 : look.heavy ? 1.18 : 1;
    if (robe) f.limb(sx, sy, ex, ey, 2.5, 2.4, look.cloth).limb(ex, ey, hx, hy - 1.4, 2.4, 3, look.cloth);
    else {
      f.limb(sx, sy, ex, ey, 2.6 * thick, 2.1 * thick, bare ? SKIN : look.cloth, { bias: right && !side ? -0.12 : 0 });
      f.limb(ex, ey, hx, hy, 2.1 * thick, 1.7 * thick, bare ? SKIN : look.torso === "plate" ? metal : LEATHER, { bias: right && !side ? -0.1 : 0.04 });
      if (bare) f.limb(ex, ey + 1.5, hx, hy - 1, 2, 1.8, LEATHER);
    }
    if (look.torso === "plate") { f.ball(sx + (side ? 0 : s * 0.4), sy - 0.2, 3.8, 3.3, metal, { bias: right && !side ? -0.05 : 0.1 }); f.row(sx - 3, sy + 1.6, 6, metal[1]); f.row(sx - 2, sy - 2, 3, look.trim[3]); }
    if (bare && !right) { f.ball(sx, sy - 0.4, 3.8, 3.1, metal, { bias: 0.05 }); f.limb(sx - 1, sy - 2, sx - 3, sy - 6, 1.1, 0.4, metal); }
    f.ball(hx, hy + 0.6, 1.8, 1.7, look.torso === "plate" ? metal : robe || bare ? SKIN : LEATHER);
    if (!right && look.shield) {
      const [px, py] = back ? [hx - 1, hy - 2] : side ? [hx + 1.4, hy - 1] : [hx - 0.6, hy - 0.5];
      f.squeeze(KX, KY * 1.6, px, py, (56 - py) * (1 - KY));
      const w = side ? 4 : back ? 3 : 5.4;
      const [RIM, BOARD, BOSS] = [look.rim ?? metal, look.board ?? look.cloth, look.boss ?? BRASS];
      if (look.spikes) for (let i = 0; i < 8; i += 1) { const a = (i / 8) * Math.PI * 2 + 0.2; f.limb(px + Math.cos(a) * w, py + Math.sin(a) * 7, px + Math.cos(a) * (w + 2.6), py + Math.sin(a) * 10, 1.2, 0.3, BOSS); }
      if (look.round) { f.ball(px, py, w + 0.2, 7, RIM, { bias: 0.02 }); f.ball(px, py, w - 1.1, 5.5, BOARD, { bias: 0.02 }); }
      else {
        f.flat([[px - w, py - 7], [px, py - 8.6], [px + w, py - 7], [px + w, py + 1], [px + w * 0.5, py + 6.4], [px, py + 9.4], [px - w * 0.5, py + 6.4], [px - w, py + 1]], RIM, { bias: 0.05 });
        f.flat([[px - w + 1.3, py - 5.8], [px, py - 7], [px + w - 1.3, py - 5.8], [px + w - 1.3, py + 0.6], [px, py + 7.4], [px - w + 1.3, py + 0.6]], BOARD, { bias: 0.02 });
        f.flat([[px, py - 7], [px + w - 1.3, py - 5.8], [px + w - 1.3, py + 0.6], [px, py + 7.4]], BOARD, { bias: -0.45, seam: false });
        f.rect(px - 0.5, py - 6, 1, 12, BOSS[3]); f.row(px - w + 1.6, py - 2, w * 2 - 3, BOSS[3]);
      }
      f.ball(px, py - (look.round ? 0 : 1.6), 1.8, 2, BOSS, { bias: 0.12 });
      f.squeeze(KX, KY, cx, 56);
    }
  };

  const head = () => {
    const h = 1 + b;
    const hx = side ? cx + 0.8 : cx;
    f.limb(hx - (side ? 0.6 : 0), h + 3, hx - (side ? 0.6 : 0), h + 7, 2.2, 2.4, SKIN, { bias: -0.35 });
    if (look.girl && look.head !== "hat" && !back) f.limb(hx - (side ? 3 : 4), h, hx - (side ? 4 : 5.4), h + 12, 3, 1.4, look.hair, { bias: -0.05 });
    f.ball(hx, h, side ? 4.8 : 4.6, 5.4, SKIN, { bias: 0.16, gloss: false });
    if (!back) {
      // A jaw, eyes in the shade of the brow, a nose
      if (side) {
        f.row(hx + 1.4, h - 1.6, 3, SKIN[1]); f.dot(hx + 2, h - 0.4, 0xe8e0d4); f.dot(hx + 3, h - 0.4, INK); f.dot(hx + 5, h + 1, SKIN[3]); f.dot(hx + 4, h + 1.6, SKIN[1]); f.row(hx + 2.4, h + 3, 2, 0x6e3a30);
      } else {
        for (const k of [-1, 1]) { const x = hx + (k < 0 ? -3 : 1); f.row(x, h - 1.4, 2, look.girl ? SKIN[1] : look.hair[1]); f.dot(x, h - 0.4, k < 0 ? 0xe8e0d4 : INK); f.dot(x + 1, h - 0.4, k < 0 ? INK : 0xe8e0d4); }
        f.rect(hx, h, 1, 2, SKIN[1]); f.row(hx - 1, h + 3, 3, look.girl ? 0x8c3c38 : 0x6e3a30);
      }
      if (look.paint) { f.rect(hx - (side ? -2 : 3), h + 1, 1, 2, 0x8c2020); if (!side) f.rect(hx + 3, h + 1, 1, 2, 0x8c2020); }
      if (look.beard) {
        const mouth = (x: number, yy: number) => yy > h + 1.4 && !(yy < h + 3.4 && Math.abs(x + 0.5 - hx - (side ? 3.4 : 0)) < 1.6);
        f.ball(hx + (side ? 0.8 : 0), h + 1.6, side ? 4.4 : 4.6, look.heavy ? 6.6 : 4.8, look.hair, { clip: (x, yy) => mouth(x, yy) && (!side || x > hx - 3), bias: 0 });
      }
    }
    if (look.head === "bare" || look.head === "cap" || look.head === "crown") {
      const edge = (x: number) => (back ? h + 3 : side ? (x < hx - 0.6 ? h + 3 : h - 2.6) : Math.abs(x + 0.5 - hx) > 3.4 ? h + 2 : h - 2.4);
      f.ball(hx - (side ? 0.8 : 0), h - 1, 5.6, 6, look.hair, { clip: (x, yy) => yy < edge(x) });
      const lock = (a: number, c: number, d: number, e: number, r: number) => f.limb(hx + a, h + c, hx + d, h + e, r, 0.5, look.hair);
      if (look.girl) {
        if (back) f.limb(hx, h, hx + stride, h + 14, 4, 1.4, look.hair); else if (side) lock(1, -4.6, 4.4, -1.8, 1.8); else { lock(-1, -5, -4.4, -0.6, 1.9); lock(0, -5, 4.4, -0.6, 1.9); }
        if (!back && !side) f.limb(hx + 4.4, h, hx + 5.4, h + 10, 1.7, 0.8, look.hair, { bias: -0.15 });
      } else {
        if (look.heavy) {
          // A mane to the shoulders, swept back
          for (const [a, c, d, e, r] of side ? [[-3, -3, -6, 6, 2.6], [-4, 1, -7, 11, 2.2], [0, -5, -5, -5, 2.4]] : [[-4.4, -2, -6.6, 7, 2], [4.4, -2, 6.6, 7, 2], [-5, 2, -7.4, 10, 1.5], [5, 2, 7.4, 10, 1.5], [-1, -6, -4.6, -4, 1.8], [1, -6, 4.6, -4, 1.8]]) lock(a, c, d, e, r);
          if (back) lock(0, 0, 0, 12, 4);
        }
        else if (!back) { if (side) lock(1, -5, 5, -3, 1.9); else { lock(-1, -5, -4, -2, 1.9); lock(0, -5, 3.4, -2.4, 1.9); } }
      }
      if (look.head === "crown") { f.flat([[hx - 5.4, h - 4], [hx - 6, h - 10], [hx - 2.6, h - 6.6], [hx, h - 11.4], [hx + 2.6, h - 6.6], [hx + 6, h - 10], [hx + 5.4, h - 4]], BRASS, { bias: 0.08 }); f.rect(hx - 1, h - 6, 2, 2, look.crest?.[3] ?? 0x58c8ff); }
      if (look.head === "cap" && look.hat) f.ball(hx - (side ? 1 : 0), h - 3.4, 6, 4, look.hat, { clip: (_x, yy) => yy < h - 2 }).row(hx - 5, h - 3, 11, look.hat[1]);
    }
    const metal = look.helmet ?? look.metal ?? IRON;
    if (look.head === "helm") {
      f.ball(hx, h - 1, 5.8, 6.2, metal, { clip: (x, yy) => yy < h - 1.6 || (back && yy < h + 4) || (!side && Math.abs(x + 0.5 - hx) > 3.8 && yy < h + 3) || (side && x < hx - 1 && yy < h + 4) });
      f.row(hx - 5, h - 2, 11, metal[1]); if (!back) f.rect(hx + (side ? 4 : 0), h - 2, 1, 4, metal[3]);
      f.limb(hx, h - 6.6, hx - (side ? 6 : 3), h - 8, 1.8, 0.8, look.crest ?? RED);
    }
    if (look.head === "hood" && look.hat) {
      f.ball(hx - (side ? 0.8 : 0), h - 0.2, 6.6, 7.2, look.hat, { clip: (x, yy) => back || (side ? x < hx + 0.6 || yy < h - 3.6 : ((x + 0.5 - hx) / 4.4) ** 2 + ((yy + 0.5 - h - 1) / 5) ** 2 > 1), bias: -0.05 });
      if (!back) f.row(hx - (side ? -1 : 3), h - 3, side ? 3 : 7, SKIN[0]);
      f.flat([[hx - 7, h + 6], [hx + 7, h + 6], [hx + 5, h + 10], [hx, h + 11], [hx - 5, h + 10]], look.hat, { bias: 0.02 });
    }
    if (look.head === "hat" && look.hat) {
      const t = look.hat;
      if (look.girl || side || back) f.ball(hx - (side ? 1.6 : 0), h, side ? 4.6 : 5.4, 5.6, look.hair, { clip: (x, yy) => yy < h + 5 && (back || (side ? x < hx - 0.4 : Math.abs(x + 0.5 - hx) > 3.4)) });
      if (look.girl && !side && !back) for (const k of [-1, 1]) f.limb(hx + k * 4.6, h, hx + k * 5.6, h + 11, 1.8, 0.8, look.hair, { bias: k > 0 ? -0.12 : 0.04 });
      f.flat([[hx - 5, h - 3], [hx - 2.6, h - 9], [hx + 1, h - 14], [hx + 7, h - 15], [hx + 3.6, h - 11], [hx + 5, h - 3]], t, { bias: 0.05 });
      f.flat([[hx + 1.4, h - 3], [hx + 1.4, h - 10], [hx + 3.6, h - 11], [hx + 5, h - 3]], t, { bias: -0.45, seam: false });
      f.row(hx - 3, h - 8, 4, t[1]); f.row(hx - 2, h - 9, 3, t[3]);
      f.ball(hx, h - 2.6, 9.4, 2.1, t, { bias: 0.02 }); f.row(hx - 5, h - 5, 10, (look.crest ?? look.trim)[2]); f.rect(hx - 1, h - 6, 2, 2, (look.crest ?? look.trim)[4]);
    }
  };

  if (!back) cape();
  if (robe) skirt(); else legs();
  if (back) { arm(false); arm(true); torso(); cape(); headOnly(head); }
  else if (side) { arm(false); torso(); headOnly(head); arm(true); }
  else { torso(); arm(false); arm(true); headOnly(head); }
  return f.outline(INK);
}
