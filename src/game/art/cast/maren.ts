import { Carve, mat, shade } from "./carve";

/** The one who keeps the Vale: an old scribe under a travelling cloak, gloved to the wrists, with a sprig that never dries. */
export function maren(breath: number): Carve {
  const f = new Carve(52, 104, false, 0.74);
  const b = breath * 0.8;
  const cloak = mat("#34383f", "cloth"), lining = mat("#1f2024", "cloth"), gown = mat("#3f5a58", "cloth"), gold = mat("#96793f", "iron"), white = mat("#c4bfb6", "hair"), skin = mat("#c9a184", "skin"), glove = mat("#2b2322", "leather"), wood = mat("#5c4430", "wood"), green = mat("#56663a", "leather");
  // Behind: the inside of the cloak
  f.poly([[-11, -50 + b], [11, -50 + b], [15, -20], [16, -2.4], [6, -1.4], [-7, -1.6], [-16, -3]], lining, { round: 0.4 });
  for (const k of [-1, 1]) f.ball(k * 4, -1.7, 3.2, 2, glove);
  f.poly([[-6.6, -50 + b], [6.6, -50 + b], [6.6, -31 + b], [9.6, -3], [3, -1.6], [-3, -2.6], [-9.6, -2.4], [-6.6, -31 + b]], gown, { round: 0.5 });
  for (const [u, by] of [[-0.6, 0.7], [-0.2, 0.66], [0.35, 0.62], [0.7, 0.66]] as const) f.line(u * 6, -29 + b, u * 10, -3, 0.6, by);
  for (const u of [-0.42, 0.1]) f.line(u * 6, -28 + b, u * 9, -4, 0.35, 1.25);
  f.limb(-9, -5, 9, -5, 0.7, 0.7, gold, { clip: (_x, y) => y > -5.8 });
  f.limb(-6.8, -32 + b, 6.8, -31.6 + b, 1.2, 1.2, glove); f.ball(0.6, -31.6 + b, 1.7, 1.7, gold);
  // What a scribe carries: a case for pens and an inkwell, corked
  f.limb(-4.4, -30 + b, -5, -21, 1.6, 1.4, glove); f.ball(-4.4, -30.4 + b, 1.7, 1, gold); f.ball(4.4, -27 + b, 2.1, 2.4, mat("#22242c", "iron")); f.limb(4.4, -30.4 + b, 4.4, -29 + b, 0.9, 0.9, wood);
  // The sprig, in the hand on the right
  const [hx, hy] = [12.6, -33 + b];
  f.limb(hx - 1.4, -21 + b, hx + 1.6, -52 + b, 0.9, 0.6, wood).limb(hx + 0.6, -43 + b, hx + 6, -51 + b, 0.6, 0.35, wood).limb(hx + 1.2, -48 + b, hx - 3, -55 + b, 0.55, 0.35, wood);
  for (const [x, y, a] of [[1.6, -53, 0.2], [6.4, -52, 0.9], [4, -49, -0.7], [-3.4, -56, -0.6], [-0.4, -51.6, 1], [3.8, -46, 0.5], [-1.2, -46.6, -0.9], [2.6, -57, 0.1]] as const) f.ball(hx + x, y + b, 1.15, 2.4, shade(green, 0.85 + ((x * 7) % 3) * 0.12), { turn: a, shadow: 0.7 });
  // Both halves of the cloak, clasped under the chin, and the arms that lift it
  f.poly([[-4, -50 + b], [-10.6, -48.6 + b], [-14, -38 + b], [-15.4, -20], [-17, -2.4], [-10, -1], [-7.4, -3], [-6.6, -24], [-5, -40 + b]], cloak, { round: 0.35, lean: [-0.12, 0] });
  f.poly([[4, -50 + b], [10.6, -48.6 + b], [14, -40 + b], [14.4, -34 + b], [13.4, -24], [16.4, -3], [9.6, -1.2], [7.6, -3.4], [7, -24], [5, -40 + b]], cloak, { round: 0.35, lean: [0.18, 0] });
  for (const [x0, x1, by] of [[-8, -12, 0.62], [-11, -15, 0.7], [-6.4, -9, 1.3], [8.6, 11, 0.6], [11.4, 14.6, 0.68], [7, 8.8, 1.25]] as const) f.line(x0, -36 + b, x1, -3, 0.55, by);
  for (const [x0, y0, x1, y1] of [[-5.2, -44, -7.8, -4], [5.2, -44, 8, -4]] as const) f.limb(x0, y0 + b, x1, y1, 0.55, 0.55, gold, { shadow: 0.6 });
  f.limb(-11, -45 + b, -14, -36 + b, 4.4, 4, cloak).limb(-14, -36 + b, -9, -30 + b, 4, 3.6, cloak); f.ball(-7.4, -29 + b, 2.7, 2.6, glove);
  f.limb(11, -45 + b, 14.4, -37 + b, 4.4, 4, cloak, { dim: 0.88 }).limb(14.4, -37 + b, hx, hy + 1, 3.8, 3.4, cloak, { dim: 0.88 }); f.ball(hx - 0.4, hy, 2.7, 2.8, glove); for (const i of [-1, 0, 1]) f.line(hx - 2.4, hy + i * 1.5, hx + 1.4, hy + i * 1.5, 0.22, 1.5);
  // Face: old, awake, half in the dark
  const y = -60 + b;
  f.limb(0, -53 + b, 0, -49 + b, 3, 3.6, skin, { dim: 0.55 });
  f.ball(0, y, 6.4, 7.8, skin);
  for (const k of [-1, 1]) { f.line(k * 1.7, y - 1, k * 4.2, y - 0.8, 1.3, 0.7); f.eye(k * 2.7, y - 0.8, 0.9, "#a8a298"); f.eye(k * 2.6, y - 0.8, 0.65, "#26343a"); f.line(k * 1.7, y - 1.6, k * 4.2, y - 1.6, 0.5, 0.45); f.limb(k * 1.4, y - 2.5, k * 4.6, y - 2.7, 0.5, 0.4, white, { shadow: 0 }); f.line(k * 2.2, y + 1.6, k * 3.4, y + 4.2, 0.35, 0.66); f.line(k * 3, y + 0.9, k * 5, y + 1.6, 0.3, 0.74); }
  f.limb(0, y - 1.2, 0.2, y + 2, 0.7, 1.05, skin, { shadow: 0.8 }); f.line(-1.6, y + 4.4, 1.6, y + 4.3, 0.4, 0.42);
  for (const k of [-1, 1]) { f.limb(k * 5, y - 5, k * 6, y + 6, 2, 1.7, white).limb(k * 6, y + 6, k * 5, y + 19, 1.7, 0.8, white); }
  f.fringe(-4.6, y - 6, 4.6, y - 6, 5, 0.2, 2.6, 1.3, white, { shadow: 0.5 });
  f.line(-5, y - 5.6, 5, y - 5.6, 1.8, 0.62);
  const open = (px: number, py: number) => (px / 5.9) ** 2 + ((py - y - 0.8) / 7.4) ** 2 > 1;
  f.ball(0, y - 1.8, 9.2, 10.2, cloak, { clip: open }); f.line(0, y - 11.6, 0.4, y - 7, 0.45, 0.65);
  f.poly([[-9, y + 4.4], [-6.4, y + 7.4], [-1.4, y + 11], [-1, y + 14], [-12.4, y + 14.6]], cloak, { lean: [-0.2, -0.1] }).poly([[9, y + 4.4], [6.4, y + 7.4], [1.4, y + 11], [1, y + 14], [12.4, y + 14.6]], cloak, { lean: [0.22, 0] });
  f.ball(0, y + 12, 2.2, 2.2, gold); f.ball(0, y + 12, 1.1, 1.1, mat("#2f4a48", "iron"), { shadow: 0.5 });
  return f;
}
