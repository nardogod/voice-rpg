import { Figure, ramp, type Ramp } from "./brush";
import { BRASS, INK, IRON, LEATHER, LINEN, RED, STEEL, WOOD } from "./folk";

/** Creatures that belong in a fight: long limbs, muscle, scars and worn gear. Feet stand 4 rows above the bottom. */
const GREENSKIN = ramp("141c12 2f4026 4e6438 748a4c a4b470");
const GREY = ramp("14161c 363c48 5c646e 8a939a bcc4c6");
const PALE = ramp("2c2c30 5e6064 8e9092 babab6 dedcd4");
const VIPER = ramp("121a10 2c3c1c 4c5c28 7a843c aeb068");
const BELLY = ramp("3c3018 7a6638 a89458 ccbc80 e8deb0");
const WORM = ramp("2c1418 5e343a 8e5a58 b88478 dcb4a0");
const FUR = ramp("181210 3a2c26 5c483a 806854 a89078");
const REDBEARD = ramp("200c08 54200f 843818 ac5c2c cc8850");
const HAIRY = ramp("0c0c10 1c1c22 30303a 4a4a56 70707c");

/** Faces west. */
export function wolf(step = 0, breath = 0, coat?: Ramp): Figure {
  const WOLF = coat ?? GREY;
  const f = new Figure(60, 44).squeeze(0.58, 0.58, 28, 40);
  const s = step === 1 ? 1 : step === 3 ? -1 : 0;
  const b = breath * 0.6;
  const front = (x: number, swing: number, far: boolean) => {
    const o = { bias: far ? -0.45 : -0.02 };
    f.limb(x, 23, x + swing * 2 + 0.6, 30, 3, 1.9, WOLF, o).limb(x + swing * 2 + 0.6, 30, x + swing * 4, 37, 1.7, 1.3, WOLF, o).ball(x + swing * 4 - 1, 38.6, 2.4, 1.4, WOLF, o);
  };
  const hind = (x: number, swing: number, far: boolean) => {
    const o = { bias: far ? -0.45 : -0.02 };
    f.limb(x, 21, x - 1 + swing * 2, 28, 4.6, 2.4, WOLF, o).limb(x - 1 + swing * 2, 28, x + 3 + swing * 3, 32, 2, 1.4, WOLF, o).limb(x + 3 + swing * 3, 32, x + 1 + swing * 4, 37.4, 1.4, 1.3, WOLF, o).ball(x + swing * 4, 38.6, 2.4, 1.4, WOLF, o);
  };
  f.limb(45, 19, 52, 24, 2.4, 3, WOLF, { bias: -0.1 }).limb(52, 24, 56, 33, 3, 0.7, WOLF, { bias: -0.1 });
  front(19, -s, true); hind(42, s, true);
  // Deep chest, lean waist
  f.ball(24, 20 + b, 8.6, 7.6, WOLF).ball(40, 19.4, 7.4, 6, WOLF).limb(26, 18, 41, 18, 6, 5.4, WOLF, { seam: false });
  f.limb(27, 24.6, 37, 22.6, 2.4, 1.4, WOLF, { bias: -0.4, seam: false });
  for (const x of [30, 33, 36]) f.limb(x, 19, x + 1.4, 23, 0.6, 0.5, WOLF, { bias: -0.5, seam: false });
  hind(43, -s, false); front(20.5, s, false);
  // Ruff
  for (const [x, y, tx, ty, r, k] of [[25, 14, 33, 10.5, 2.8, 0.1], [22, 12, 29, 7.6, 2.8, 0.15], [27, 17, 34, 15, 2.6, 0], [23, 18, 29, 21, 2.6, -0.1], [18, 20, 17, 28.6, 2.8, 0], [21.5, 21, 22, 28, 2.6, -0.1], [15.5, 18, 13, 25, 2.4, 0.1]] as const) f.limb(x, y + b, tx, ty + b, r, 0.5, WOLF, { bias: k });
  f.limb(17, 21 + b, 16, 27 + b, 2, 0.5, PALE).limb(14.6, 18 + b, 12.6, 23 + b, 1.7, 0.4, PALE);
  // Head held low
  const h = 13 + b;
  f.flat([[17, h - 3], [20.6, h - 11], [22.4, h - 2]], WOLF, { bias: -0.35 });
  f.ball(16.4, h, 5.6, 5, WOLF, { bias: 0.04 });
  f.limb(13, h + 1, 5, h + 2.2, 3.1, 1.9, WOLF, { bias: 0.02 });
  f.limb(12.6, h + 4.6, 6.6, h + 5.6, 1.8, 1, PALE, { bias: -0.25 });
  f.row(5, h + 4, 8, 0x4c1418); for (const x of [5, 7, 10]) f.dot(x, h + 4, 0xf0ead8); f.dot(5, h + 5, 0xf0ead8);
  f.flat([[13.4, h - 3], [14.6, h - 11.4], [18.4, h - 3.4]], WOLF, { bias: 0.1 }); f.limb(15.4, h - 5, 15, h - 8.6, 0.8, 0.4, ramp("2c1418 4c2428 6c383a 8c5450 a87068"), { seam: false });
  f.rect(3, h + 1, 2, 2, INK); f.dot(3, h + 1, 0x5c606c);
  f.row(11, h - 1, 3, INK); f.eye(11, h, 0xf4c838, 2); f.dot(13, h, INK);
  f.limb(8, h + 0.4, 15, h - 2.6, 0.7, 0.8, WOLF, { bias: 0.4, seam: false });
  return f.outline(INK);
}

export interface OrcLook { skin?: Ramp; tool?: "axe" | "spear" | "staff"; cloth?: Ramp; crown?: boolean; plate?: boolean; paint?: number; big?: boolean }
export function orc(look: OrcLook, step = 0, breath = 0): Figure {
  const ORC = look.skin ?? GREENSKIN;
  const tool = look.tool ?? "axe";
  const [KX, KY] = look.big ? [0.88, 0.52] : [0.7, 0.36];
  const f = new Figure(64, 60);
  const cx = 30;
  const s = step === 1 ? 1 : step === 3 ? -1 : 0;
  const y = -(step % 2);
  const b = y + breath;
  f.squeeze(KX, KY, cx, 56);
  for (const k of [-1, 1]) {
    const lift = k * s > 0 ? 2.4 : 0;
    f.limb(cx + k * 4, 36 + y, cx + k * 7, 43 + y, 4.4, 3.4, ORC, { bias: k > 0 ? -0.15 : 0 }).limb(cx + k * 7, 43 + y, cx + k * 7, 52 - lift, 3.2, 2.6, ORC, { bias: k > 0 ? -0.15 : 0 });
    f.limb(cx + k * 7, 47 + y * 0.5, cx + k * 7, 52 - lift, 2.9, 2.7, LEATHER); f.row(cx + k * 7 - 3, 48 - lift * 0.5, 6, LINEN[1]);
    f.ball(cx + k * 7.8, 54.6 - lift, 3.8, 1.9, LEATHER);
  }
  // Back and chest: wide shoulders over a narrow waist
  f.flat([[cx - 13, 17 + b], [cx + 13, 17 + b], [cx + 10, 27 + b], [cx + 6.4, 37 + y], [cx - 6.4, 37 + y], [cx - 10, 27 + b]], ORC, { bias: -0.12 });
  f.ball(cx - 5, 21.6 + b, 6.2, 5.2, ORC, { bias: 0.03 }).ball(cx + 5, 21.6 + b, 6.2, 5.2, ORC, { bias: -0.12 });
  f.rect(cx - 1, 24 + b, 1, 9, ORC[1]); f.row(cx - 4, 29 + b, 3, ORC[1]); f.row(cx + 1, 29 + b, 3, ORC[1]);
  f.limb(cx + 3, 19 + b, cx + 7, 22 + b, 0.7, 0.7, ramp("5c3830 74483c 8c5c50 a87868 c09080"), { seam: false });
  // Hide and iron round the waist
  f.flat([[cx - 8, 34 + y], [cx + 8, 34 + y], [cx + 9, 43 + y], [cx + 5, 41 + y], [cx + 2, 46 + y], [cx - 2, 42 + y], [cx - 5, 45 + y], [cx - 9, 42 + y]], FUR, { bias: -0.03 });
  for (const [x, l] of [[-6, 5], [-1, 7], [4, 4], [7, 5]] as const) f.limb(cx + x, 36 + y, cx + x - 0.6, 36 + l + y, 0.7, 0.4, FUR, { bias: 0.4, seam: false });
  f.rect(cx - 8, 33 + y, 17, 3, LEATHER[1]); f.row(cx - 8, 33 + y, 17, LEATHER[3]);
    f.ball(cx, 34.6 + y, 3, 3.6, LINEN, { bias: 0.1 }); f.dot(cx - 1.4, 34 + y, INK); f.dot(cx + 1.4, 34 + y, INK);
  if (look.cloth) { f.flat([[cx - 12, 17 + b], [cx + 12, 17 + b], [cx + 9, 33 + b], [cx - 9, 33 + b]], look.cloth, { bias: -0.05 }); f.flat([[cx - 9, 34 + y], [cx + 9, 34 + y], [cx + 10, 45 + y], [cx - 10, 45 + y]], look.cloth, { bias: -0.02 }); }
  if (look.plate) { f.ball(cx - 4.6, 22 + b, 6, 6, IRON, { bias: 0.1 }).ball(cx + 4.6, 22 + b, 6, 6, IRON, { bias: -0.05 }); f.rect(cx - 9, 32 + y, 18, 4, BRASS[2]); }
  // Strap with spikes
  f.limb(cx - 10, 17 + b, cx + 6, 33 + b, 1.5, 1.5, LEATHER);

  const [hx, hy] = [cx + 17, 36 + b - (s > 0 ? 1 : 0)];
  f.hold(hx, hy, look.big ? 0.74 : 0.56);
  if (tool === "axe") {
    f.limb(hx - 1, hy + 9, hx + 2, hy - 22, 1.3, 1.3, WOOD);
    f.flat([[hx + 1, hy - 23], [hx + 7, hy - 27], [hx + 12, hy - 21], [hx + 12, hy - 14], [hx + 6, hy - 9], [hx + 1, hy - 13]], IRON, { bias: 0.02 });
    f.flat([[hx + 7, hy - 27], [hx + 12, hy - 21], [hx + 12, hy - 14], [hx + 6, hy - 9], [hx + 9.4, hy - 18]], STEEL, { bias: 0.25 });
    f.rect(hx + 10, hy - 20, 2, 1, IRON[1]); f.dot(hx + 8, hy - 12, IRON[1]); f.row(hx - 1, hy - 19, 4, LEATHER[3]); f.row(hx - 1, hy - 17, 4, LEATHER[1]); f.dot(hx + 7, hy - 22, 0x6c2420); f.rect(hx + 8, hy - 17, 1, 3, 0x6c2420);
  } else if (tool === "staff") {
    f.limb(hx, hy + 14, hx, hy - 22, 1.3, 1.3, WOOD); f.ball(hx, hy - 25, 4.4, 4.4, ramp("142c4c 2c5c8c 58a0d0 98d8f0 e8ffff"), { bias: 0.2 }); f.limb(hx - 3, hy - 21, hx - 7, hy - 15, 1.2, 0.5, RED);
  } else {
    f.limb(hx, hy + 14, hx, hy - 26, 1.3, 1.3, WOOD);
    f.flat([[hx - 2.6, hy - 25], [hx - 1, hy - 34], [hx + 0.6, hy - 36], [hx + 3.2, hy - 26], [hx + 0.4, hy - 23]], STEEL, { bias: 0.1 });
    f.limb(hx, hy - 22, hx - 3, hy - 15, 1.2, 0.5, RED).limb(hx, hy - 22, hx + 3, hy - 16, 1.2, 0.5, RED);
  }
  f.squeeze(KX, KY, cx, 56);
  for (const k of [-1, 1]) {
    const [wx, wy] = k > 0 ? [hx, hy] : [cx - 17, 36 + b - (s < 0 ? 1 : 0)];
    const o = { bias: k > 0 ? -0.14 : 0.03 };
    f.ball(cx + k * 13, 19 + b, 5, 4.8, ORC, o);
    f.limb(cx + k * 13.4, 20 + b, cx + k * 16.4, 28 + b, 4, 3.4, ORC, o).limb(cx + k * 16.4, 28 + b, wx, wy, 3.6, 2.5, ORC, o);
    f.limb(cx + k * 16.6, 30.4 + b, wx, wy - 1.4, 3.3, 2.7, LEATHER, o); f.row(wx - 2, wy - 4, 5, IRON[3]);
    f.ball(wx, wy + 1.4, 2.9, 2.6, ORC, o); f.row(wx - 1, wy + 2, 3, ORC[1]);
  }
  // One iron plate on the shoulder, with a horn
  f.ball(cx - 13.4, 16.6 + b, 5.6, 4.2, IRON, { bias: 0.06 }); f.row(cx - 18, 19 + b, 9, IRON[1]);
  for (const x of [-16, -12]) f.limb(cx + x, 14 + b, cx + x - 1.4, 8.6 + b, 1.4, 0.3, LINEN);
  // Head low between the shoulders, not pressed as much as the body
  const h = 12 + b;
  f.squeeze(look.big ? 1.18 : 1, look.big ? 1.02 : 0.88, cx, 18, (56 - 18) * (1 - KY) + (look.big ? 0 : 2));
  f.limb(cx - 5, h, cx - 12, h - 3.4, 1.9, 0.4, ORC).limb(cx + 5, h, cx + 12, h - 3.4, 1.9, 0.4, ORC, { bias: -0.2 }); f.dot(cx - 10, h - 1, BRASS[3]); f.dot(cx - 10, h, BRASS[2]);
  f.ball(cx, h - 1.4, 5.8, 6, ORC, { bias: 0.03 });
  f.ball(cx, h + 3.4, 5.2, 3.8, ORC, { bias: 0.02 });
  f.row(cx - 3, h + 3, 7, 0x1c1410); f.stamp(cx - 4, h + 1, ["w", "w", "v"], { w: 0xe8dcb8, v: 0xa89468 }); f.stamp(cx + 4, h + 1, ["w", "w", "v"], { w: 0xe8dcb8, v: 0xa89468 });
  f.row(cx - 1, h + 1, 3, ORC[0]); f.dot(cx, h, ORC[3]);
  f.row(cx - 4, h - 2, 4, INK); f.row(cx + 1, h - 2, 4, INK); f.eye(cx - 3, h - 2, 0xf06030, 2); f.eye(cx + 2, h - 2, 0xf06030, 2);
  f.limb(cx - 5, h - 4.4, cx - 0.6, h - 3, 0.9, 1, ORC, { bias: 0.2 }).limb(cx + 5, h - 4.4, cx + 0.8, h - 3, 0.9, 1, ORC, { bias: 0.02 });
  f.limb(cx, h - 7, cx + 4, h - 9.4, 1.7, 0.6, HAIRY); f.row(cx - 1, h - 8, 3, BRASS[2]);
  if (look.paint) { f.row(cx - 5, h, 3, look.paint); f.row(cx + 3, h, 3, look.paint); f.rect(cx, h - 6, 1, 3, look.paint); }
  if (look.crown) { f.rect(cx - 6, h - 8, 12, 3, BRASS[2]); f.row(cx - 6, h - 6, 12, BRASS[1]); for (const x of [-6, -2, 2, 5]) f.rect(cx + x, h - 11, 2, 3, BRASS[3]); f.dot(cx, h - 7, 0xd83838); }
  return f.outline(INK);
}

/** Faces west. */
export function viper(sway = 0, tongue = false): Figure {
  const f = new Figure(50, 36).squeeze(0.66, 0.74, 26, 32);
  f.limb(38, 27, 46, 30, 1.9, 0.5, VIPER);
  f.ball(26, 27.6, 14, 4.4, VIPER, { bias: -0.05 }).ball(27, 24, 11, 3.8, VIPER, { bias: 0 }).ball(27.6, 21, 7.6, 3, VIPER, { bias: 0.04 });
  for (const [y, rx, n] of [[27.6, 12, 7], [24, 9, 5], [21, 5, 3]] as const) for (let i = 0; i < n; i += 1) {
    const u = i / (n - 1) - 0.5;
    f.stamp(27 + u * rx * 2 - 1, y - 1 + (1 - Math.abs(u) * 2) * 1.6, [".d.", "ddd", ".d."], { d: VIPER[1] });
    f.dot(27 + u * rx * 2, y + (1 - Math.abs(u) * 2) * 1.6, VIPER[4]);
  }
  const hx = 14 + sway * 1.4;
  f.limb(29, 20, 23 + sway * 0.6, 14, 2.9, 2.6, VIPER).limb(23 + sway * 0.6, 14, hx + 5, 9, 2.6, 2.1, VIPER);
  f.limb(27, 20.6, 21.4 + sway * 0.6, 15.4, 0.9, 0.9, BELLY, { seam: false });
  f.flat([[hx + 6, 6], [hx + 2, 4.4], [hx - 5, 7], [hx - 7, 9.4], [hx - 4, 11.4], [hx + 3, 12.4], [hx + 6, 10]], VIPER, { bias: 0.1 });
  f.flat([[hx - 7, 9.6], [hx + 5, 10.6], [hx + 3, 12.6], [hx - 4, 11.6]], BELLY, { bias: -0.1 });
  f.row(hx - 6, 10, 9, VIPER[0]); f.eye(hx - 2, 8, 0xf0c030); f.dot(hx - 1, 8, INK); f.row(hx - 3, 7, 4, VIPER[0]); f.row(hx + 1, 6, 3, VIPER[1]);
  if (tongue) { f.row(hx - 11, 10, 4, 0xa82c30); f.dot(hx - 12, 9, 0xa82c30); f.dot(hx - 12, 11, 0xa82c30); }
  return f.outline(INK);
}

export function dwarf(step = 0, breath = 0, soldier = false): Figure {
  const f = new Figure(52, 46).squeeze(0.76, 0.58, 24, 42);
  const RUST = soldier ? ramp("2c2a30 6c6870 a8a4a8 d0ccc8 f4f0e8") : REDBEARD;
  const COAT = soldier ? ramp("101c30 20385c 38608c 5c88b4 98c0dc") : IRON;
  const cx = 24;
  const y = -(step % 2);
  const b = y + breath;
  for (const k of [-1, 1]) { f.limb(cx + k * 4, 30 + y, cx + k * 5, 38, 3.8, 3, LEATHER); f.ball(cx + k * 5.6, 40.4, 3.8, 1.9, IRON); }
  f.ball(cx, 24 + b, 9.6, 9, COAT, { bias: -0.08 });
  for (let yy = 18; yy < 31; yy += 2) for (let x = -8; x < 9; x += 2) if (f.see(cx + x + ((yy / 2) % 2), yy + b) !== -1) f.dot(cx + x + ((yy / 2) % 2), yy + b, COAT[1]);
  f.rect(cx - 9, 29 + b, 18, 2, LEATHER[2]); f.rect(cx - 2, 28 + b, 4, 4, BRASS[2]); f.dot(cx - 2, 28 + b, BRASS[4]);
  const [hx, hy] = [cx + 13, 28 + b];
  f.limb(hx, hy + 8, hx + 1, hy - 15, 1.1, 1.1, WOOD);
  if (soldier) f.flat([[hx, hy - 17], [hx + 7, hy - 20], [hx + 10, hy - 13], [hx + 7, hy - 6], [hx, hy - 9]], STEEL, { bias: 0.1 }).flat([[hx + 7, hy - 20], [hx + 10, hy - 13], [hx + 7, hy - 6], [hx + 7.6, hy - 13]], STEEL, { bias: 0.5 });
  else { f.limb(hx + 1, hy - 14, hx - 7, hy - 10.6, 1.9, 0.6, STEEL, { bias: 0.1 }).limb(hx + 1, hy - 14, hx + 9, hy - 10, 1.9, 0.6, STEEL, { bias: 0 }); f.rect(hx - 1, hy - 16, 4, 4, IRON[3]); }
  for (const k of [-1, 1]) { const [wx, wy] = k > 0 ? [hx, hy] : [cx - 12, 29 + b]; f.limb(cx + k * 9, 19 + b, wx, wy, 3.8, 2.7, LEATHER, { bias: k > 0 ? -0.15 : 0 }); f.ball(cx + k * 9, 17.6 + b, 4.4, 3.4, IRON, { bias: 0.05 }); f.ball(wx, wy + 1, 2.5, 2.3, ramp("3c221c 7a4c34 a87450 c89870 dcb890")); }
  const h = 12 + b;
  f.ball(cx, h, 5.4, 5, ramp("3c221c 7a4c34 a87450 c89870 dcb890"), { bias: 0.05 });
  for (const [x, l, r] of [[-4.4, 11, 2.6], [4.4, 11, 2.6], [-2, 16, 3], [2, 16, 3], [0, 18, 3]] as const) f.limb(cx + x, h + 3, cx + x * 0.5, h + l, r, 0.8, RUST, { bias: x > 0 ? -0.08 : 0.04 });
  f.rect(cx - 1, h + 11, 3, 2, BRASS[2]); f.limb(cx - 4, h + 2.6, cx, h + 1.8, 0.8, 1.2, RUST, { bias: 0.2 }).limb(cx + 4, h + 2.6, cx, h + 1.8, 0.8, 1.2, RUST);
  f.ball(cx, h + 0.4, 1.4, 1.5, ramp("3c221c 8a5438 b87c58 d09c78 e8c4a0"));
  f.row(cx - 4, h - 1, 3, INK); f.row(cx + 2, h - 1, 3, INK); f.eye(cx - 3, h - 1, 0xe8e0c8); f.eye(cx + 3, h - 1, 0xe8e0c8);
  f.ball(cx, h - 2.6, 6.8, 6, STEEL, { clip: (_x, yy) => yy < h - 1.6, bias: -0.05 }); f.row(cx - 7, h - 3, 14, BRASS[2]); f.row(cx - 7, h - 2, 14, BRASS[1]); f.rect(cx - 0, h - 9, 1, 6, BRASS[3]);
  for (const k of [-1, 1]) f.limb(cx + k * 6, h - 4, cx + k * 10, h - 9, 1.7, 0.4, LINEN);
  return f.outline(INK);
}

/** Faces west: a tube of flesh with a ring of teeth. */
export function rotworm(sway = 0): Figure {
  const f = new Figure(52, 40).squeeze(0.64, 0.68, 28, 37);
  const path: [number, number, number][] = [];
  for (let i = 0; i <= 13; i += 1) { const t = i / 13; path.push([47 - t * 33 + Math.sin(t * 5 + sway * 0.4) * 1.4, 33 - Math.sin(t * Math.PI * 1.15) * 3 - Math.max(0, t - 0.55) ** 1.4 * 46, 1.6 + Math.min(1, t * 2.4) * 5]); }
  path.forEach(([x, y, r], i) => { f.ball(x, y, r, r * 0.94, WORM, { bias: i % 2 ? -0.05 : 0.04 }); if (i > 2 && i % 3 === 0) f.dot(x + 1, y - r * 0.5, 0x3c4a28); });
  const [x, y] = path[13];
  f.ball(x - 1.4, y, 6.4, 6.6, WORM, { bias: 0.08 });
  f.ball(x - 3, y + 0.6, 4.4, 5, ramp("180808 2c0c10 481418 6c2424 8c3834"), { bias: -0.2, seam: false });
  for (let i = 0; i < 10; i += 1) { const a = (i / 10) * Math.PI * 2; f.limb(x - 3 + Math.cos(a) * 4.4, y + 0.6 + Math.sin(a) * 5, x - 3 + Math.cos(a) * 2.2, y + 0.6 + Math.sin(a) * 2.6, 0.9, 0.3, LINEN, { bias: 0.3, seam: false }); }
  f.dot(x - 4, y + 7, 0x9cac5c); f.dot(x - 4, y + 8, 0x9cac5c);
  // Blind, but its spit glows.
  f.eye(x - 4, y - 1, 0xc8e070).eye(x - 2, y + 2, 0xc8e070);
  return f.outline(INK);
}

/** Faces west. */
export function rat(step = 0): Figure {
  const f = new Figure(46, 28).squeeze(0.62, 0.74, 23, 24);
  const s = step % 2;
  f.limb(31, 20, 38, 22, 1.2, 0.9, WORM).limb(38, 22, 44, 18, 0.9, 0.4, WORM);
  for (const [x, k] of [[13, s], [27, 1 - s]] as const) f.limb(x, 19, x - 1 + k * 2, 23, 1.5, 1.1, FUR, { bias: -0.2 }).limb(x - 1 + k * 2, 23.2, x - 3.4 + k * 2, 23.4, 0.9, 0.6, WORM);
  f.ball(24, 15.6, 9, 6.6, FUR).ball(15, 17, 5.4, 4.6, FUR, { bias: 0.02 });
  for (const [x, y] of [[20, 10], [24, 9.4], [28, 11], [31, 14], [22, 14], [27, 16]]) f.limb(x, y, x + 3, y + 0.6, 0.8, 0.3, FUR, { bias: 0.4, seam: false });
  f.limb(11.6, 17, 4.6, 19.4, 3.4, 1.2, FUR, { bias: 0.04 });
  f.ball(14, 12.6, 2.2, 2.4, WORM, { bias: -0.05 });
  f.dot(9, 16, INK); f.eye(8, 16, 0xe84830); f.dot(3, 19, 0xb07068); f.row(5, 21, 3, INK); f.dot(5, 21, 0xe8dcb8);
  return f.outline(INK);
}
