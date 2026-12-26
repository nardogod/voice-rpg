import { Carve, mat, shade } from "./carve";

/** Those who came back in boats and found no isle. Big, tired, armed; a knotted cord at the belt keeps the names. */
export interface Orcish { skin?: string; rag?: string; tool?: "axe" | "spear" | "staff"; paint?: string; plate?: boolean; crown?: boolean; big?: number }
export function orc(step: number, breath: number, west: boolean, look: Orcish = {}): Carve {
  const f = new Carve(look.big ? 62 : 54, look.big ? 128 : 104, west, look.big ?? 0.8);
  const s = step === 1 ? 1 : step === 3 ? -1 : 0;
  const up = step % 2 ? -1.4 : 0;
  const b = breath + up;
  const skin = mat(look.skin ?? "#676b4d", "skin"), hide = mat("#4e3b2a", "leather"), fur = mat("#5b5148", "hair"), iron = mat("#66666c", "iron"), rag = mat(look.rag ?? "#5a3530", "cloth"), bone = mat("#b8ab8c", "bone"), wood = mat("#5a412b", "wood"), black = mat("#1f1a1a", "hair");
  // The axe goes behind the arm that holds it
  for (const k of [-1, 1]) {
    const lift = Math.max(0, k * s) * 4.4;
    const dim = k > 0 ? 0.84 : 1;
    f.limb(k * 6, -27 + up, k * 8, -15 + up - lift * 0.5, 6.4, 5, rag, { dim }).limb(k * 8, -15 + up - lift * 0.5, k * 8.4, -3.4 - lift, 4.8, 3.8, hide, { dim });
    for (const t of [-12, -8.4, -5]) f.limb(k * 8.2 - 4, t - lift, k * 8.2 + 4, t + 0.8 - lift, 0.7, 0.7, shade(hide, 0.6), { dim, shadow: 0.6 });
    f.ball(k * 9, -2.4 - lift, 5, 3.2, hide, { dim }); f.poly([[k * 8 - 4, -16.6 + up - lift * 0.5], [k * 8, -20 + up - lift * 0.5], [k * 8 + 4, -16.6 + up - lift * 0.5], [k * 8, -11.6 + up - lift * 0.5]], iron, { dim });
  }
  // Belly, chest, and the harness over them
  f.poly([[-10, -34 + b], [10, -34 + b], [11.6, -26 + up], [-11.6, -26 + up]], skin, { round: 0.6 });
  f.ball(0, -36 + b, 11.8, 9.6, skin); f.ball(-5.2, -45 + b, 8.6, 7.2, skin).ball(5.6, -45 + b, 8.6, 7.2, skin, { dim: 0.9 });
  f.line(0, -47 + b, 0, -30 + b, 0.5, 0.6); for (const y of [-37, -33.4]) f.line(-6, y + b, 6, y + b, 0.35, 0.74); f.line(-9, -41.6 + b, -3, -35 + b, 0.4, 1.4); f.line(-7.6, -42.6 + b, -4.6, -39.4 + b, 0.35, 1.35);
  if (look.plate) { for (const k of [-1, 1]) f.poly([[0, -50 + b], [k * 12, -50 + b], [k * 13, -40 + b], [k * 8, -33 + b], [0, -31 + b]], iron, { lean: [k * 0.26, 0], bevel: 2 }); f.line(-8, -46 + b, -4, -38 + b, 0.5, 1.4); }
  f.limb(10, -50 + b, -9.4, -30 + b, 1.9, 1.9, hide); f.limb(-9.6, -50 + b, 9.6, -31 + b, 1.6, 1.6, hide); f.ball(0.2, -40.6 + b, 3.4, 3.4, iron); f.ball(0.2, -40.6 + b, 1.5, 1.5, shade(iron, 0.55), { shadow: 0.4 });
  f.poly([[-11, -30 + b], [11, -30 + b], [13 + s, -14], [8 + s, -10], [5 + s, -15], [1.6 + s, -8.4], [-3 + s, -14], [-7 + s, -9], [-13 + s, -14]], rag, { round: 0.5 }); for (const x of [-8, -3, 2.4, 7]) f.line(x, -26 + b, x * 1.12 + s, -13, 0.6, 0.64);
  f.fringe(-11, -29 + b, 11, -29 + b, 13, 0, 5, 2, fur, { shadow: 0.7 }); f.poly([[-11.4, -32 + b], [11.4, -32 + b], [11.6, -28 + b], [-11.6, -28 + b]], hide, { round: 0.6 }); f.poly([[-3, -33 + b], [3, -33 + b], [3.6, -29.4 + b], [0, -26.4 + b], [-3.6, -29.4 + b]], iron);
  f.limb(-8.6, -29 + b, -9.4 + s, -13, 0.65, 0.55, mat("#a08c64", "cloth")); for (const y of [-25, -22, -18.6, -16]) f.ball(-8.9 + s * 0.4, y, 1.15, 1, mat("#b09a70", "cloth"), { shadow: 0.6 });
  // Head, low between the shoulders
  const y = -58 + b;
  f.ball(0, y + 3, 9, 7, skin, { dim: 0.7 });
  f.fringe(-3, y - 8, 3, y - 8, 4, 0, -6, 2.2, black); f.ball(0, y - 1, 8.4, 8.4, skin);
  for (const k of [-1, 1]) { f.poly([[k * 7, y - 2], [k * 14.6, y - 6.4], [k * 12, y - 0.6], [k * 7.4, y + 2.6]], skin, { lean: [k * 0.2, 0], dim: 0.9 }); f.line(k * 8.4, y - 0.6, k * 12.4, y - 4, 0.6, 0.6); }
  f.limb(-6, y - 3.6, 6, y - 3.6, 2, 2, skin); f.line(-5.4, y - 1.4, 5.4, y - 1.4, 1.3, 0.42);
  for (const k of [-1, 1]) { f.eye(k * 3.2, y - 1.3, 1.05, "#d8a83c", true); f.eye(k * 3, y - 1.3, 0.45, "#1a0e08"); f.line(k * 1.4, y - 3, k * 5.4, y - 4.4, 0.4, 0.55); }
  f.ball(0, y + 1.6, 2.5, 1.9, skin); for (const k of [-1, 1]) f.line(k * 1.1, y + 2.3, k * 1.3, y + 2.3, 0.5, 0.3);
  f.poly([[-7.4, y + 3.4], [7.4, y + 3.4], [6.6, y + 8.4], [2.6, y + 10.6], [-2.6, y + 10.6], [-6.6, y + 8.4]], skin, { round: 0.5, bevel: 2.4 }); f.line(-5.4, y + 4.6, 5.4, y + 4.6, 0.8, 0.32);
  for (const k of [-1, 1]) f.limb(k * 4.2, y + 5.6, k * 5.2, y + 0.6, 1.3, 0.35, bone); for (const x of [-1.8, 0, 1.8]) f.limb(x, y + 5.4, x, y + 3.8, 0.7, 0.4, bone, { shadow: 0.4 });
  if (look.paint) { const p = mat(look.paint, "cloth"); for (const k of [-1, 1]) f.limb(k * 2.4, y + 1.6, k * 6.6, y + 0.6, 0.9, 0.7, p, { shadow: 0 }).limb(k * 3, y + 3.2, k * 6.4, y + 2.6, 0.7, 0.5, p, { shadow: 0 }); f.limb(0, y - 8, 0, y - 4.6, 0.9, 0.6, p, { shadow: 0 }); }
  if (look.crown) { const g = mat("#8f7434", "iron"); f.poly([[-8.8, y - 4.6], [-9.6, y - 11], [-6, y - 8], [-3.4, y - 13.4], [0, y - 9], [3.4, y - 13.4], [6, y - 8], [9.6, y - 11], [8.8, y - 4.6]], g, { round: 0.6 }); f.ball(0, y - 6.6, 1.7, 1.7, mat("#8e2420", "iron")); }
  f.line(3, y - 7.4, 5.6, y + 4, 0.4, 1.4); f.fringe(-3.4, y + 9.6, 3.4, y + 9.6, 5, 0, 4.4, 1.2, black);
  // A pelt over one shoulder, iron over the other
  const arm = (k: number) => {
    const dim = k > 0 ? 0.88 : 1;
    const sh: [number, number] = [k * 13, -47 + b], el: [number, number] = [k * 18, -36 + b + s * k], ha: [number, number] = [k * 18, -25 + b - s * k * 1.8];
    if (k > 0) {
      const at = (d: number, a = 0): [number, number] => [ha[0] + 0.26 * d + 0.966 * a, ha[1] - 0.966 * d + 0.26 * a];
      if (look.tool === "spear") { f.limb(ha[0] - 1, -1, ha[0] + 1, -78 + b, 1.6, 1.4, wood); f.poly([[ha[0] - 3, -78 + b], [ha[0] + 1, -95 + b], [ha[0] + 5.4, -78 + b], [ha[0] + 1, -72 + b]], iron, { bevel: 2 }); f.fringe(ha[0] - 1.4, -72 + b, ha[0] + 3.4, -72 + b, 4, 0.4, 7, 1.3, rag); }
      else if (look.tool === "staff") { f.limb(ha[0] - 1, -1, ha[0] + 1, -76 + b, 1.7, 1.5, wood); f.ball(ha[0] + 1, -80 + b, 5.2, 5.6, bone); for (const e of [-2, 2]) f.ball(ha[0] + 1 + e, -80 + b, 1.3, 1.5, mat("#1a1210", "light"), { shadow: 0 }).ball(ha[0] + 1 + e, -80 + b, 0.7, 0.8, mat("#6fc0d8", "light"), { shadow: 0 }); f.fringe(ha[0] - 2, -74 + b, ha[0] + 4, -74 + b, 5, 0, 9, 1.4, rag); }
      else {
      f.limb(...at(-15), ...at(33), 1.9, 1.7, wood);
      f.poly([at(20, 1), at(16.6, 12), at(20, 17), at(24, 14.6), at(28, 18.4), at(33, 15.6), at(35, 10), at(31, 1)], iron, { bevel: 2.4 }).line(...at(20, 14), ...at(32, 14), 0.5, 0.55).line(...at(24, 5), ...at(29, 9), 0.4, 0.5); f.poly([at(22, -1), at(20.6, -8), at(25, -5), at(29.6, -8.6), at(29, -1)], iron, { bevel: 1.4 }); f.limb(...at(21), ...at(31), 2.6, 2.6, hide); for (const d of [22, 25, 28]) f.line(...at(d, -2.6), ...at(d + 1.6, 2.6), 0.35, 0.5);
      f.limb(...at(19), ...at(10, 4.4), 0.5, 0.4, hide).limb(...at(10, 4.4), ...at(6.6, 5), 1.5, 0.5, bone);
      }
    }
    f.limb(...sh, ...el, 6.4, 5, skin, { dim }).limb(...el, ...ha, 4.9, 4, skin, { dim }); f.line(sh[0] - k * 2, sh[1] + 4, el[0] - k * 2, el[1] - 2, 0.5, 0.78);
    f.limb(el[0], el[1] + 3.4, ha[0], ha[1] - 2, 5, 4.2, hide, { dim }); for (const t of [0.35, 0.6, 0.85]) f.line(el[0] - 4.4, el[1] + (ha[1] - el[1]) * t, el[0] + 4.4, el[1] + (ha[1] - el[1]) * t + 0.8, 0.45, 0.55);
    f.ball(ha[0], ha[1] + 0.8, 3.9, 3.8, skin, { dim }); for (const i of [-1.6, 0, 1.6]) f.line(ha[0] - 2.8, ha[1] + 1 + i, ha[0] + 2.8, ha[1] + 1 + i, 0.28, 0.6);
    if (k < 0) { f.ball(sh[0], sh[1] - 1, 7.4, 5.8, fur); f.fringe(sh[0] - 7, sh[1], sh[0] + 7, sh[1], 9, -0.4, 6.4, 2, fur); f.fringe(sh[0] - 5, sh[1] - 4, sh[0] + 5, sh[1] - 4, 6, -0.4, 4.6, 1.8, shade(fur, 1.15)); }
    else { for (const [r, dy] of [[6.4, 4], [7.2, 1]] as const) f.ball(sh[0] + 0.8, sh[1] + dy, r, 4.6, iron, { dim }); f.ball(sh[0], sh[1] - 2, 7.6, 5.4, iron, { dim, turn: 0.3 }); for (const [dx, dy, a, c] of [[-3.4, -5.6, -1.4, -7], [1.4, -6.6, 1, -8], [5.4, -4, 5, -5.6]] as const) f.limb(sh[0] + dx, sh[1] + dy + 1.4, sh[0] + dx + a, sh[1] + dy + c * 0.7, 1.5, 0.3, bone, { dim }); }
  };
  arm(-1); arm(1);
  return f;
}

/** A wolf after a bad winter: ribs, a torn ear and a ridge of dirty fur. Drawn looking west. */
export function wolf(step: number, breath: number, west: boolean): Carve {
  const f = new Carve(50, 70, !west);
  const s = step === 1 ? 1 : step === 3 ? -1 : 0;
  const b = breath * 0.7 + (step % 2 ? -1 : 0);
  const coat = mat("#5e5a58", "hair"), dark = mat("#37343a", "hair"), pale = mat("#8c857a", "hair"), claw = mat("#2a2428", "leather"), tooth = mat("#d8cfb8", "bone"), gum = mat("#4a2226", "skin");
  const leg = (x: number, hind: boolean, k: number, far: boolean) => {
    const o = { dim: far ? 0.52 : 1 };
    const fx = x + k * 7 - (hind ? -1 : 1), lift = k > 0 ? 1.6 : 0;
    if (hind) f.limb(x, -25 + b, x + 3.4 + k * 2, -15 + b, 6, 3.4, coat, o).limb(x + 3.4 + k * 2, -15 + b, x + 6 + k * 5, -9 - lift, 2.9, 1.9, coat, o).limb(x + 6 + k * 5, -9 - lift, fx + 3, -2.6 - lift, 1.9, 1.7, coat, o);
    else f.limb(x, -26 + b, x + 1.4 + k * 2, -14 + b, 5, 2.8, coat, o).limb(x + 1.4 + k * 2, -14 + b, fx, -2.8 - lift, 2.5, 1.7, coat, o);
    const px = hind ? fx + 3 : fx; f.limb(px + 0.6, -1.8 - lift, px - 3, -1.5 - lift, 2.1, 1.6, coat, o); for (const i of [0, 1.5]) f.limb(px - 3.2 - i * 0.7, -1.4 - lift + i * 0.3, px - 5 - i * 0.6, -0.6 - lift, 0.65, 0.25, claw, { ...o, shadow: 0.3 });
  };
  // Tail, low
  f.limb(20, -28 + b, 28, -21 + b, 2.6, 3.8, coat).limb(28, -21 + b, 32, -11 + b, 3.8, 1, coat); f.fringe(24, -23 + b, 31, -13 + b, 7, 1.6, 4.4, 1.7, dark);
  leg(-10, false, -s, true); leg(16, true, s, true);
  f.limb(-9, -30 + b, 15, -28 + b, 10, 8, coat); f.limb(-6, -22 + b, 13, -22.4 + b, 3.4, 2.4, pale, { dim: 0.8, shadow: 0.3 });
  for (const [i, x] of [-2, 1.4, 4.8, 8.2].entries()) { f.line(x, -34 + b, x - 1.4, -24.6 + b, 0.55, 0.66); f.line(x + 1.2, -33 + b + i * 0.3, x - 0.2, -25.4 + b, 0.35, 1.18); }
  f.fringe(-8, -22 + b, 14, -21 + b, 12, 0.8, 4.4, 1.6, coat, { dim: 0.8 });
  leg(-9, false, s, false); leg(15, true, -s, false);
  f.ball(13, -28 + b, 8.4, 8.6, coat);
  // Shoulders, neck and the ridge that stands up
  f.ball(-9, -31 + b, 9.4, 10.6, coat); f.limb(-9, -34 + b, -20, -38 + b, 9, 6.8, coat);
  f.fringe(-20, -42 + b, 19, -35.6 + b, 19, 3.6, -3.6, 2.1, dark); f.fringe(-18, -40 + b, 8, -38 + b, 13, 4.4, 0.6, 2.2, shade(coat, 0.82)); f.fringe(-22, -31 + b, -6, -24 + b, 10, 1.4, 6, 2.1, pale, { dim: 0.86 }); f.fringe(-19, -36 + b, -4, -30 + b, 9, 3, 5, 2.1, coat);
  // Head
  const [x, y] = [-26, -40 + b];
  f.limb(x + 6, y - 4.4, x + 8.6, y - 12.6, 2.9, 0.5, dark, { dim: 0.7 });
  f.ball(x + 1.6, y, 7.6, 6.8, coat); f.limb(x - 2, y + 4.6, x - 10.6, y + 6.6, 2.4, 1.5, coat, { dim: 0.8 }); f.poly([[x - 2, y + 2], [x - 11.6, y + 3.4], [x - 10.6, y + 5.6], [x - 1, y + 5.6]], gum, { bevel: 0.6 });
  f.limb(x - 2, y + 0.6, x - 12.6, y + 1.8, 4, 2.4, coat); f.ball(x - 14.4, y + 0.6, 1.7, 1.5, claw); f.line(x - 3, y - 2.2, x - 12, y - 0.6, 0.5, 1.3); for (const i of [0, 1, 2]) f.line(x - 6 - i * 1.8, y - 0.8, x - 7 - i * 1.8, y + 1.6, 0.3, 0.62);
  for (const [dx, long] of [[-12.6, 3], [-10, 1.6], [-8, 1.8], [-5.8, 1.6]]) f.limb(x + dx, y + 3.4, x + dx, y + 3.4 + long, 0.75, 0.2, tooth, { shadow: 0.3 }); for (const dx of [-11.2, -8.8]) f.limb(x + dx, y + 6, x + dx, y + 4.2, 0.6, 0.2, tooth, { shadow: 0.3 });
  f.limb(x + 3.6, y - 4.6, x + 3, y - 13, 3, 0.6, coat); f.line(x + 3.6, y - 6, x + 3.1, y - 11, 0.8, 0.5); f.line(x + 5, y - 9.6, x + 3.6, y - 9, 0.5, 0.2);
  f.line(x - 3.6, y - 1.8, x - 0.4, y - 2.6, 1.4, 0.4); f.eye(x - 2, y - 2, 1.05, "#e0b040", true); f.eye(x - 2.4, y - 2, 0.42, "#160c06"); f.limb(x - 4, y - 3.3, x + 0.6, y - 4.4, 0.8, 0.8, dark, { shadow: 0.4 });
  f.fringe(x + 4, y - 1, x + 5.6, y + 6, 5, 4.4, 2.6, 1.9, shade(coat, 1.12)); f.line(x + 0.6, y - 5, x - 1.6, y + 3, 0.35, 1.4);
  return f;
}
