import type { Look, Way } from "../figures/folk";
import { Carve, aged, mat, shade, type Mat } from "./carve";

/**
 * People with the measures of grown men and women, in worn clothes. They wear what the paper doll says:
 * `Look` comes from the gear, as before. Units: 48 to a tile, feet at 0.
 */
const STRAP = mat("#4a3322", "leather");
const BUCKLE = mat("#a8874a", "iron");
const DARK = mat("#171316", "cloth");

interface Rig { side: boolean; back: boolean; s: number; up: number; b: number }

export function grown(look: Look, way: Way, step: number, breath: number, swing: number, branch = "guardian"): Carve {
  const f = new Carve(52, 104, way === "west", 0.74);
  const [side, back] = [way === "east" || way === "west", way === "north"];
  const s = step === 1 ? 1 : step === 3 ? -1 : 0;
  const rig: Rig = { side, back, s, up: step % 2 ? -1.2 : 0, b: breath * 0.8 + (step % 2 ? -1.2 : 0) };
  const { b, up } = rig;
  const girl = Boolean(look.girl);
  const of = (r: Look["cloth"] | undefined, k: Mat["k"], keep?: number, dark?: number) => aged(r?.[2] ?? 0x6c6054, k, keep, dark);
  const cloth = of(look.cloth, look.torso === "plate" ? "cloth" : look.torso === "tunic" && look.metal === undefined ? "cloth" : "cloth", 0.6, 0.72);
  const plate = look.torso === "plate";
  const metal = of(look.metal ?? look.cloth, "iron", 0.5, 0.66);
  const trim = of(look.trim, plate ? "iron" : "leather", 0.7, 0.8);
  const skin = aged(look.skin?.[2] ?? 0xb98a66, "skin", 0.82, 1.06);
  const hair = aged(look.hair[2], "hair", 0.55, 0.86);
  const cap = look.head === "helm" && look.soft ? "hood" : look.head;
  const legsM = look.greaves ? of(look.greaves, "iron", 0.5, 0.62) : of(look.legs, "cloth", 0.55, 0.62);
  const bootsM = of(look.boots, "leather", 0.6, 0.6);
  const bare = look.boots[2] === 0xc08a62;
  const wide = side ? (look.heavy ? 7.2 : 6.4) : girl ? 9 : look.heavy ? 12.8 : 11.4;
  const waist = side ? 5.4 : girl ? 6.2 : 8;

  const leg = (k: number) => {
    const fore = k * s;
    const dim = side ? (k > 0 ? 0.62 : 1) : k > 0 ? 0.86 : 1;
    const hip: [number, number] = side ? [0, -27 + up] : [k * 4.6, -27 + up];
    const lift = side ? Math.max(0, -fore) * 2.4 : Math.max(0, fore) * 4;
    const foot: [number, number] = side ? [fore * 9 - 0.6, -3 - lift] : [k * 6, -3 - lift];
    const knee: [number, number] = side ? [fore * 5 + 1.8, -15 + up] : [k * 5.8, -15 + up - lift * 0.6];
    f.limb(...hip, ...knee, 5, 4, look.greaves ? of(look.legs, "cloth", 0.4, 0.5) : legsM, { dim });
    if (look.greaves) {
      f.limb(knee[0], knee[1] + 1, foot[0], foot[1] - 2, 3.9, 3, legsM, { dim });
      f.poly([[knee[0] - 3.4, knee[1] - 2.5], [knee[0], knee[1] - 4.6], [knee[0] + 3.4, knee[1] - 2.5], [knee[0] + 2.4, knee[1] + 2.6], [knee[0], knee[1] + 4], [knee[0] - 2.4, knee[1] + 2.6]], legsM, { dim, round: 0.4 });
      f.line(foot[0], knee[1] + 4, foot[0], foot[1] - 3, 0.35, 1.3);
    } else if (bare) {
      f.limb(...knee, foot[0], foot[1] - 1, 3.6, 2.6, legsM, { dim }); for (const t of [0.4, 0.62, 0.84]) { const [x, y] = [knee[0] + (foot[0] - knee[0]) * t, knee[1] + (foot[1] - knee[1]) * t]; f.limb(x - 3, y - 0.6, x + 3, y + 0.8, 0.8, 0.8, aged(0x8c7c64, "cloth"), { dim, shadow: 0.5 }); }
    } else {
      f.limb(...knee, foot[0], foot[1] - 1, 3.8, 3.1, bootsM, { dim });
      f.poly([[knee[0] - 4.6, knee[1] + 0.4], [knee[0] + 4.6, knee[1] + 0.4], [knee[0] + 4, knee[1] + 3.8], [knee[0] - 4, knee[1] + 3.8]], shade(bootsM, 1.2), { dim, round: 0.5 });
      f.limb(foot[0] - 3.2, foot[1] - 3.4, foot[0] + 3.2, foot[1] - 2.8, 0.7, 0.7, STRAP, { dim }); f.ball(foot[0] + 0.6, foot[1] - 3, 0.9, 0.9, BUCKLE, { dim, shadow: 0.4 });
    }
    const shoe = bare ? skin : look.greaves ? legsM : bootsM;
    if (side) f.limb(foot[0] - 1.6, foot[1] + 0.6, foot[0] + 4.4, foot[1] + 1.2, 2.7, 2, shoe, { dim }); else f.ball(foot[0] + k * 0.6, foot[1] + 0.6, 3.6, back ? 2.3 : 2.9, shoe, { dim });
  };

  const cape = (behind: boolean) => {
    if (!look.cape || (behind ? back : !back)) return;
    const c = of(look.cape, "cloth", 0.75, 0.7);
    if (side) f.poly([[-3, -50 + b], [2, -50 + b], [-3, -26 + b], [-7 - Math.abs(s) * 4, -6], [-14 - Math.abs(s) * 5, -8], [-9, -34 + b]], c, { round: 0.4 });
    else { const out = wide + 4; f.poly([[-wide + 1, -50 + b], [wide - 1, -50 + b], [out + s, -9], [out * 0.55 + s, -5], [out * 0.2, -8], [-out * 0.25, -4.5], [-out * 0.6 + s, -8], [-out + s, -6]], c, { round: 0.45, dim: behind ? 0.6 : 1 }); if (back) for (const x of [-7, -2.6, 2, 6.6]) f.line(x * 0.6, -44 + b, x * 1.3, -9, 0.6, 0.62); }
  };

  const torso = () => {
    const shirt = plate ? shade(cloth, 0.75) : cloth;
    f.poly([[-wide * 0.86, -48.5 + b], [-3, -51 + b], [3, -51 + b], [wide * 0.86, -48.5 + b], [wide * 0.9, -40 + b], [waist, -31 + b], [waist + 0.8, -26 + up], [-waist - 0.8, -26 + up], [-waist, -31 + b], [-wide * 0.9, -40 + b]], shirt, { round: 0.62, bevel: 2 });
    // The skirts of the coat hang over the thighs, split in the middle.
    const swing2 = s * 1.4;
    if (look.torso !== "robe") {
      const long = plate ? -17 : -15;
      if (side) f.poly([[-waist, -29 + b], [waist, -29 + b], [waist + 2 + Math.abs(s) * 2, long + 1], [0, long + 2], [-waist - 2 - Math.abs(s) * 2, long]], shirt, { round: 0.5 });
      else { f.poly([[-waist - 0.8, -29 + b], [0, -29 + b], [-0.8 + swing2 * 0.4, long + 1], [-waist - 2.6 + swing2, long + 0.4]], shirt, { round: 0.3, lean: [-0.15, 0] }); f.poly([[0, -29 + b], [waist + 0.8, -29 + b], [waist + 2.6 + swing2, long + 0.4], [0.8 + swing2 * 0.4, long + 1]], shirt, { round: 0.3, lean: [0.2, 0] }); }
    }
    if (plate) {
      // Mail at the edges, a breastplate in two halves with a keel, a plate for the belly
      for (let y = -48; y < -27; y += 1.7) f.line(-waist, y + b, waist, y + b, 0.3, 0.72);
      const top = -48.8 + b;
      if (side) f.poly([[-4.6, top], [3, top - 0.6], [6.8, -42 + b], [6, -34 + b], [-4.6, -34 + b], [-6, -42 + b]], metal, { round: 0.6, bevel: 1.8 });
      else {
        f.poly([[-wide * 0.78, top + 1], [-3, top - 0.4], [0, top + 2], [0, -34 + b], [-waist * 0.82, -35.4 + b], [-wide * 0.84, -41 + b]], metal, { lean: [-0.24, -0.05], bevel: 1.8 });
        f.poly([[0, top + 2], [3, top - 0.4], [wide * 0.78, top + 1], [wide * 0.84, -41 + b], [waist * 0.82, -35.4 + b], [0, -34 + b]], metal, { lean: [0.3, 0.02], bevel: 1.8, shadow: 0.3 });
        if (!back) { f.poly([[-1.7, -45 + b], [0, -47 + b], [1.7, -45 + b], [0, -40.6 + b]], trim, { bevel: 1 }); f.line(-6.6, -44 + b, -4.6, -38 + b, 0.35, 0.5); f.line(4, -39 + b, 6, -41.6 + b, 0.3, 1.5); }
        else f.line(0, -47 + b, 0, -35 + b, 0.5, 0.55);
      }
      for (const [y, w] of [[-34.4, 0.94], [-31.6, 1]] as const) f.poly([[-waist * w, y + b], [waist * w, y + b], [waist * w + 0.3, y + 3 + b], [0, y + 4 + b], [-waist * w - 0.3, y + 3 + b]], metal, { round: 0.6, bevel: 1 });
      for (const k of side ? [0] : [-1, 1]) for (const [i, y] of [[0, -28.4], [1, -24.6], [2, -20.8]] as const) { const x = k * (waist * 0.66 + i * 0.5) + swing2 * i * 0.25; const w = 4 + i * 0.25; f.poly([[x - w, y + b], [x + w, y + b], [x + w * 0.96, y + 4.4 + b], [x, y + 5.4 + b], [x - w * 0.96, y + 4.4 + b]], metal, { round: 0.45, bevel: 1, dim: k > 0 ? 0.85 : 1 }); f.ball(x, y + 1.6 + b, 0.55, 0.55, BUCKLE, { shadow: 0.4 }); }
    } else if (look.torso === "tunic") {
      const vest = shade(of(look.trim, "leather", 0.6, 0.62), 1);
      if (!back) {
        f.poly([[-wide * 0.72, -48 + b], [-2.4, -50 + b], [-1.2, -30 + b], [-waist, -30 + b], [-wide * 0.78, -40 + b]], vest, { round: 0.3, lean: [-0.15, 0] }); if (!side) f.poly([[2.4, -50 + b], [wide * 0.72, -48 + b], [wide * 0.78, -40 + b], [waist, -30 + b], [1.2, -30 + b]], vest, { round: 0.3, lean: [0.22, 0] });
        for (const y of [-45, -41.4, -37.8, -34.2]) f.limb(-2, y + b, 2, y + 1 + b, 0.45, 0.45, aged(0xb0a084, "cloth"), { shadow: 0.6 });
      } else { f.poly([[-wide * 0.74, -48.4 + b], [wide * 0.74, -48.4 + b], [waist, -30 + b], [-waist, -30 + b]], vest, { round: 0.6 }); f.line(0, -47 + b, 0, -31 + b, 0.4, 0.55); }
    }
    // Belt, pouch, a strap over the shoulder
    if (look.torso !== "robe") {
      f.poly([[-waist - 0.8, -31 + b], [waist + 0.8, -31 + b], [waist + 0.8, -27.6 + b], [-waist - 0.8, -27.6 + b]], STRAP, { round: 0.6, bevel: 0.9 });
      if (!back) { f.poly([[-2.2, -31.6 + b], [2.2, -31.6 + b], [2.2, -27 + b], [-2.2, -27 + b]], BUCKLE, { bevel: 1 }); f.poly([[-1, -30.4 + b], [1, -30.4 + b], [1, -28.2 + b], [-1, -28.2 + b]], STRAP, { bevel: 0.4, shadow: 0 }); }
      const px = side ? -3.6 : waist * 0.78;
      f.poly([[px - 2.8, -28 + b], [px + 2.8, -28 + b], [px + 3, -22.4 + b], [px, -21.4 + b], [px - 3, -22.4 + b]], shade(STRAP, 1.25), { round: 0.5 }); f.line(px - 2.6, -25.6 + b, px + 2.6, -25.6 + b, 0.35, 0.55);
      if (!plate && !side) { f.limb(-wide * 0.7, -48 + b, waist * 0.9, -31 + b, 1.1, 1.1, STRAP); f.ball(-1.6, -41 + b, 1.2, 1.2, BUCKLE, { shadow: 0.5 }); }
    }
    if (look.charm !== undefined && !back) { f.line(-4, -50 + b, 0, -44 + b, 0.3, 1.5); f.line(4, -50 + b, 0, -44 + b, 0.3, 1.5); f.ball(0, -43 + b, 1.7, 2, aged(look.charm, "iron", 0.9, 1)); }
  };

  const robe = () => {
    const sway = s * 2;
    for (const k of [-1, 1]) f.ball(side ? k * s * 5 + 1 : k * 4.6, -1.8, 3.4, 2.2, bootsM);
    const hem = side ? 9.6 : 13.4;
    f.poly([[-waist, -33 + b], [waist, -33 + b], [hem * 0.8 + sway * 0.6, -14], [hem + sway, -2.6], [hem * 0.45 + sway, -1.2], [-hem * 0.2 + sway, -2.4], [-hem * 0.6 + sway, -1], [-hem + sway, -3], [-hem * 0.8 + sway * 0.6, -14]], cloth, { round: 0.55, bevel: 1.6 });
    for (const u of [-0.7, -0.34, 0.12, 0.5, 0.82]) f.line(u * waist, -30 + b, u * hem + sway, -4, 0.7, u < 0 ? 0.72 : 0.62);
    for (const u of [-0.52, -0.1, 0.3]) f.line(u * waist, -28 + b, u * hem + sway, -5, 0.4, 1.22);
    torso();
    if (!back) {
      const m = shade(of(look.trim, "cloth", 0.6, 0.62), 1);
      f.poly([[-2.4, -49 + b], [2.4, -49 + b], [2.8 + sway * 0.6, -8], [-2.6 + sway * 0.6, -7]], m, { round: 0.3 });
      for (const y of [-26, -20, -14]) f.poly([[-1.3 + sway * 0.2, y], [sway * 0.2, y - 2], [1.3 + sway * 0.2, y], [sway * 0.2, y + 2]], shade(m, 1.6), { bevel: 0.6, shadow: 0.4 });
    }
    f.limb(-waist, -31.6 + b, waist, -31 + b, 1.2, 1.2, STRAP); if (!back) { f.limb(-2.4, -30.6 + b, -3.4, -19, 0.8, 0.6, STRAP); f.limb(-1.4, -30.6 + b, -0.8, -21.6, 0.8, 0.6, STRAP); f.ball(-3.4, -18.4, 1.1, 1.3, BUCKLE); }
  };

  const arm = (right: boolean) => {
    const k = right ? 1 : -1;
    const dim = side ? (right ? 1 : 0.62) : right ? 0.88 : 1;
    const sway = -s * k;
    const sh: [number, number] = side ? [-0.4, -45.4 + b] : [k * wide, -45 + b];
    let elbow: [number, number] = side ? [sh[0] - 1.4 + sway * 3, -36.6 + b] : [k * (wide + 3), -36 + b + sway * 0.8];
    let hand: [number, number] = side ? [sh[0] + 2.8 + sway * 6, -28 + b] : [k * (wide + 3.2), -27 + b + sway * 1.6];
    const tool = right ? look.tool : undefined;
    const pole = tool === "spear" || tool === "crook" || tool === "staff" || tool === "bow";
    if (pole) { hand = side ? [sh[0] + 9, -35 + b] : [k * (wide + 4.4), -33 + b]; elbow = side ? [sh[0] + 2, -36 + b] : [k * (wide + 3.8), -38 + b]; }
    if (!right && look.shield) { hand = side ? [6, -34 + b] : [-wide - 1.6, -33 + b]; elbow = side ? [2, -37 + b] : [-wide - 3.4, -37 + b]; }
    let aim: [number, number] = side ? [0.55, -0.835] : [0.3 * k, -0.954];
    if (tool && !pole && swing >= 0) {
      const a = (side ? -2.3 : -2) + swing * 3;
      aim = [Math.cos(a), Math.sin(a)];
      hand = [sh[0] + aim[0] * 14, sh[1] + aim[1] * 13 + 2]; elbow = [(sh[0] + hand[0]) / 2 + 1, (sh[1] + hand[1]) / 2 + 3];
    } else if (pole && swing >= 0) hand = [hand[0] + swing * (side ? 6 : 1), hand[1]];
    if (tool) weapon(f, look, tool, hand, aim, b);
    const sleeve = look.torso === "robe" ? cloth : plate ? shade(cloth, 0.9) : cloth;
    const thick = girl ? 0.84 : 1;
    f.limb(...sh, ...elbow, 4.4 * thick, 3.6 * thick, sleeve, { dim });
    if (look.torso === "robe") { f.limb(...elbow, hand[0], hand[1] - 2.4, 3.6, 4.8, sleeve, { dim }); f.ball(hand[0], hand[1] - 1.2, 3.6, 1.6, DARK, { dim, shadow: 0 }); }
    else if (plate) { f.limb(...elbow, ...hand, 3.5, 3, metal, { dim }); f.ball(elbow[0], elbow[1], 3.3, 3.1, metal, { dim }); f.line(hand[0] - 3, hand[1] - 3, hand[0] + 3, hand[1] - 3, 0.35, 0.5); }
    else { f.limb(...elbow, ...hand, 3.4 * thick, 2.7 * thick, look.torso === "tunic" ? skin : sleeve, { dim }); f.limb(elbow[0] + (hand[0] - elbow[0]) * 0.36, elbow[1] + (hand[1] - elbow[1]) * 0.36, elbow[0] + (hand[0] - elbow[0]) * 0.86, elbow[1] + (hand[1] - elbow[1]) * 0.86, 3.5 * thick, 3 * thick, STRAP, { dim }); }
    const glove = plate ? metal : look.torso === "robe" ? mat("#2c2524", "leather") : skin;
    f.ball(hand[0], hand[1] + 0.6, 2.9 * thick, 3 * thick, glove, { dim });
    for (const i of [-1, 0, 1]) f.line(hand[0] - 2, hand[1] + 0.8 + i * 1.5, hand[0] + 2, hand[1] + 0.8 + i * 1.5, 0.22, 0.62);
    if (plate) {
      const [x, y] = [sh[0] + (side ? 0 : k * 0.8), sh[1]];
      for (const [r, dy] of [[5, 3.6], [5.8, 1.2]] as const) f.ball(x + (side ? 0 : k * 0.5), y + dy, r, 3.8, metal, { dim });
      f.ball(x, y - 1.4, 6.2, 4.6, metal, { dim, turn: side ? 0 : k * 0.3 }); f.limb(x - 4.6, y + 0.9, x + 4.8, y + 0.9 + (side ? 0 : k * 0.8), 0.5, 0.5, trim, { dim, shadow: 0.6 }); for (const i of [-3, 0, 3]) f.ball(x + i, y - 0.6 + Math.abs(i) * 0.16, 0.5, 0.5, BUCKLE, { dim, shadow: 0.4 });
    } else if (look.torso === "tunic") f.ball(sh[0] + (side ? 0 : k * 0.2), sh[1] - 0.8, 5, 4.2, of(look.trim, "leather", 0.55, 0.6), { dim });
    if (!right && look.shield) shield(f, look, side ? [9, -33 + b] : back ? [-wide - 3, -34 + b] : [-wide - 1.4, -31 + b], rig);
  };

  const head = () => {
    const y = -60 + b;
    const x = side ? 1.6 : 0;
    f.limb(side ? 0 : 0, -53 + b, 0, -49 + b, 3.6, 4.2, skin, { dim: 0.7 });
    if (girl && cap !== "helm" && cap !== "hood") { if (back) f.poly([[-7, y - 4], [7, y - 4], [8, y + 8], [5, y + 19], [0, y + 21], [-5, y + 19], [-8, y + 8]], hair, { round: 0.7 }); else for (const k of side ? [-1] : [-1, 1]) f.limb(k * 6.6, y - 2, k * 7.8, y + 15, 3.4, 1.6, hair, { dim: 0.9 }); }
    f.ball(x, y, side ? 7.2 : 6.9, 8.2, skin);
    if (!back) face(f, look, x, y, side, skin, hair, girl, branch);
    if (cap === "bare" || cap === "crown") {
      if (back) f.ball(0, y - 1.4, 7.7, 8.4, hair); else {
        f.ball(x - (side ? 2.2 : 0), y - 3.4, 7.7, 6.6, hair, { clip: (px, py) => py < y - 3 + (side ? (px < x - 1 ? 9 : px > x + 4 ? -2 : -0.6) : Math.abs(px) > 5 ? 5 : -1 - Math.abs(px + 1.5) * 0.3) });
        f.fringe(x - 6, y - 5.4, x + 5.6, y - 6, 7, side ? -1 : 0.6, 3.6, 1.5, hair, { shadow: 0.6 });
      }
      if (!girl) f.fringe(x - 7.2, y + 1, x - 6.4, y + 4, 2, -0.6, 4.6, 1.5, hair);
    }
    if (cap === "crown") { const g = of(look.hat, "iron", 0.8, 0.95); f.poly([[x - 7.6, y - 4], [x - 7.8, y - 10], [x - 5, y - 7.4], [x - 2.6, y - 11.4], [x, y - 7.8], [x + 2.6, y - 11.4], [x + 5, y - 7.4], [x + 7.8, y - 10], [x + 7.6, y - 4]], g, { round: 0.6 }); f.ball(x, y - 6, 1.3, 1.3, of(look.crest, "iron", 1, 1)); }
    if (cap === "helm") {
      const m = of(look.helmet, "iron", 0.5, 0.64);
      if (back) { f.ball(0, y - 1.6, 8.2, 9, m); f.poly([[-7.6, y + 3], [7.6, y + 3], [8.8, y + 9], [-8.8, y + 9]], m, { round: 0.7 }); f.line(0, y - 10, 0, y + 3, 0.5, 1.35); }
      else {
        f.ball(x - (side ? 0.8 : 0), y - 3, 8.1, 7.8, m, { clip: (_px, py) => py < y - 1.8 });
        // Cheeks, the rim and a bar over the nose
        for (const k of side ? [-1] : [-1, 1]) f.poly(side ? [[-7.8, y - 3], [0.6, y - 3], [2.6, y + 5.6], [-1, y + 8.4], [-7, y + 7]] : [[k * 7.9, y - 3], [k * 4.4, y - 3], [k * 4, y + 3.4], [k * 5.2, y + 8], [k * 7.6, y + 6]], m, { lean: side ? [0, 0] : [k * 0.3, 0], round: 0.2 });
        f.poly([[x - 8.6, y - 5], [x, y - 6], [x + 8.6, y - 5], [x + 8.4, y - 2.4], [x, y - 3.2], [x - 8.4, y - 2.4]], shade(m, 1.12), { round: 0.6, bevel: 0.9 });
        const nose = side ? x + 6.4 : x;
        f.poly([[nose - 1.3, y - 4.4], [nose + 1.3, y - 4.4], [nose + 1, y + 2.6], [nose, y + 3.6], [nose - 1, y + 2.6]], shade(m, 1.15), { bevel: 0.9 });
        f.line(x, y - 10.4, x, y - 6, 0.5, 1.35); for (const i of [-6, -3, 3, 6]) f.ball(x + i, y - 4.2, 0.55, 0.55, BUCKLE, { shadow: 0.4 });
      }
    }
    if (back && cap === "hat") f.ball(0, y, 7.5, 8.6, hair);
    if (cap === "hood" || cap === "hat" || cap === "cap") hood(f, look, x, y, side, back, of(look.hat, "cloth", 0.55, 0.62));
  };

  cape(true);
  if (side) { arm(false); if (look.torso === "robe") robe(); else { leg(1); leg(-1); torso(); } head(); arm(true); }
  else {
    if (look.torso === "robe") robe(); else { for (const k of [-1, 1]) leg(k); torso(); }
    if (back && look.tool === "bow") { f.limb(-5, -50 + b, 4, -30 + b, 3.4, 2.8, STRAP); for (const [i, c] of [[-1.8, "#8e3a2c"], [0.4, "#b0a488"], [2.4, "#8e3a2c"]] as const) f.limb(-6.4 + i, -51 + b, -7.6 + i, -58 + b, 0.9, 1.3, mat(c, "hair")); }
    if (back) { arm(false); arm(true); cape(false); head(); } else { head(); arm(false); arm(true); }
  }
  return f;
}

function face(f: Carve, look: Look, x: number, y: number, side: boolean, skin: Mat, hair: Mat, girl: boolean, branch: string): void {
  const brow = girl ? shade(skin, 0.55) : shade(hair, 0.7);
  if (side) {
    f.limb(x + 5.8, y - 0.6, x + 7.6, y + 1.6, 1.1, 1.3, skin, { shadow: 0.5 }); f.line(x + 2.4, y - 1.6, x + 6.2, y - 1.4, 1.3, 0.55); f.eye(x + 4.6, y - 0.9, 0.85, "#e4dccd"); f.eye(x + 5.1, y - 0.9, 0.55, "#1c1412"); f.limb(x + 2.4, y - 3, x + 6.4, y - 2.5, 0.7, 0.5, brow, { shadow: 0 }); f.line(x + 4, y + 4.2, x + 6.6, y + 4, 0.4, 0.45);
  } else {
    // The sockets lie in shadow; that is most of what makes a face old.
    for (const k of [-1, 1]) { f.line(k * 1.8, y - 1.5, k * 4.5, y - 1.2, 1.25, 0.66); f.eye(k * 2.9, y - 0.9, 0.95, "#a89c8c"); f.eye(k * 2.75, y - 0.9, 0.7, "#1c1412"); f.line(k * 1.8, y - 1.7, k * 4.4, y - 1.7, 0.5, 0.4); f.limb(k * 1.4, y - 2.5, k * 4.8, y - 3.1, 0.62, 0.5, brow, { shadow: 0 }); f.line(k * 2.4, y + 1.4, k * 4.6, y + 3.2, 0.5, 0.78); }
    f.limb(0, y - 1.4, 0.2, y + 2, 0.8, 1.2, skin, { shadow: 0.8 }); f.line(-1.7, y + 4.3, 1.7, y + 4.3, 0.42, 0.42); f.line(-1.2, y + 5.4, 1.2, y + 5.4, 0.4, 1.12);
    if (branch === "guardian" && !girl) f.line(3.2, y - 4.4, 4.6, y + 2.6, 0.3, 1.35);
  }
  if (look.paint && !side) for (const k of [-1, 1]) { f.limb(k * 2, y + 1.6, k * 5.8, y + 0.8, 0.7, 0.5, mat("#7e2420", "cloth"), { shadow: 0 }).limb(k * 2.4, y + 3, k * 5.6, y + 2.6, 0.6, 0.4, mat("#7e2420", "cloth"), { shadow: 0 }); }
  if (look.beard) {
    const m = shade(hair, 0.92);
    if (side) { f.limb(x + 1, y + 4.4, x + 4.6, y + 6.6, 3.2, 2.8, m); f.fringe(x - 1, y + 6, x + 6, y + 6.6, 6, 0.6, 4.6, 1.5, m); f.limb(x + 3, y + 3, x + 6.6, y + 3.4, 1, 0.8, m); }
    else { f.poly([[-6.6, y + 0.6], [-4.4, y + 3.2], [-2.6, y + 2.6], [2.6, y + 2.6], [4.4, y + 3.2], [6.6, y + 0.6], [6.2, y + 6.4], [3, y + 9.6], [-3, y + 9.6], [-6.2, y + 6.4]], m, { round: 0.5 }); f.fringe(-5.2, y + 7, 5.2, y + 7, 7, 0, 5.6, 1.5, m); f.line(-1.7, y + 4.5, 1.7, y + 4.5, 0.55, 0.4); for (const k of [-1, 1]) f.limb(k * 0.4, y + 3, k * 3.6, y + 4, 0.95, 0.5, shade(m, 1.12), { shadow: 0.4 }); }
  }
}

function hood(f: Carve, look: Look, x: number, y: number, side: boolean, back: boolean, m: Mat): void {
  if (look.head === "hat") {
    f.ball(x, y - 5, 12.4, 3.4, m); f.poly([[x - 7, y - 5], [x + 7, y - 5], [x + 3.6, y - 14], [x + 4.6, y - 21], [x - 0.6, y - 16]], m, { round: 0.6 }); f.limb(x - 6.8, y - 6.4, x + 6.8, y - 6.4, 1, 1, STRAP); return;
  }
  if (back) { f.ball(0, y - 1.4, 8.8, 9.6, m); f.poly([[-8, y + 3], [8, y + 3], [12, y + 13], [0, y + 16], [-12, y + 13]], m, { round: 0.6 }); f.line(0, y - 9, 0, y + 10, 0.5, 0.7); return; }
  const open = side ? (px: number, py: number) => ((px - x - 4.6) / 5) ** 2 + ((py - y - 0.4) / 6.6) ** 2 > 1 : (px: number, py: number) => (px / 5.5) ** 2 + ((py - y - 0.6) / 6.8) ** 2 > 1;
  f.line(x - 5, y - 4.6, x + 5, y - 4.6, 2, 0.5);
  f.ball(x - (side ? 1.4 : 0), y - 1.4, 8.9, 9.8, m, { clip: open });
  f.poly([[x - 9, y + 4], [x - 5, y + 6.6], [x, y + 8.6], [x + 5, y + 6.6], [x + 9, y + 4], [x + 12, y + 13], [x, y + 17], [x - 12, y + 13]], m, { round: 0.6 });
}

function weapon(f: Carve, look: Look, tool: NonNullable<Look["tool"]>, hand: readonly [number, number], aim: readonly [number, number], b: number): void {
  const size = 0.72 + (look.size ?? 0.7) * 0.5;
  const at = (d: number, across = 0): [number, number] => [hand[0] + (aim[0] * d - aim[1] * across) * size, hand[1] + (aim[1] * d + aim[0] * across) * size];
  const steel = aged(look.blade?.[2] ?? 0x8c949c, "iron", 0.5, 0.78);
  const guard = aged(look.guard?.[2] ?? 0xa8874a, "iron", 0.7, 0.9);
  const grip = aged(look.grip?.[2] ?? 0x5a3e28, "wood", 0.7, 0.72);
  const glint = (d: number, a = 0) => { if (look.gleam !== undefined) f.ball(...at(d, a), 0.9, 0.9, mat(look.gleam, "light"), { shadow: 0 }); };
  if (tool === "sword" || tool === "dagger") {
    const long = tool === "sword" ? 38 : 20;
    f.limb(...at(-5), ...at(3), 1.1, 1.1, STRAP); f.ball(...at(-6), 1.7, 1.7, guard);
    f.poly([at(3, -2.7), at(long - 5, -2.1), at(long, 0), at(3, 0)], steel, { lean: [-0.2, -0.2], bevel: 0.8 }).poly([at(3, 0), at(long, 0), at(long - 5, 2.1), at(3, 2.7)], steel, { lean: [0.3, 0.2], bevel: 0.8, shadow: 0.2 });
    f.line(...at(5), ...at(long * 0.62), 0.35, 0.55); f.limb(...at(3, -6), ...at(3, 6), 1.2, 1.2, guard); for (const d of [10, 18, 26]) glint(d);
  } else if (tool === "axe") {
    f.limb(...at(-13), ...at(27), 1.5, 1.3, grip); for (const d of [-4, -1.6, 0.8]) f.limb(...at(d, -1.7), ...at(d + 1, 1.7), 0.6, 0.6, STRAP, { shadow: 0.5 });
    f.poly([at(16, 0.6), at(12.6, 9.6), at(15.4, 13), at(21, 14), at(26.6, 12), at(28.6, 8.6), at(25, 0.6)], steel, { bevel: 2, lean: [-0.08, -0.1] }).line(...at(14, 10), ...at(27, 9.8), 0.45, 0.55).line(...at(15.4, 12.4), ...at(21, 13.2), 0.7, 1.5).line(...at(21, 13.2), ...at(26.4, 11.4), 0.7, 1.5);
    f.poly([at(17.4, -0.8), at(16.6, -6), at(20.6, -8.6), at(24, -6), at(23.6, -0.8)], steel, { bevel: 1.4 }); f.limb(...at(17, 0), ...at(24.6, 0), 2.3, 2.3, shade(steel, 0.8)); glint(20, 6); glint(23, 4);
  } else if (tool === "club") {
    const w = aged(look.blade?.[2] ?? 0x6e4e30, "wood", 0.7, 0.75);
    f.limb(...at(-5), ...at(12), 1.6, 2.6, w).limb(...at(11), ...at(27), 2.7, 4.8, w); for (const d of [13, 23]) f.limb(...at(d, -3.6), ...at(d, 3.6), 1, 1, mat("#55555c", "iron")); for (const [d, a] of [[16, -4], [19, 4.4], [26, -4], [27.6, 3], [20, 0], [25, 0.8]]) f.limb(...at(d, a), ...at(d + 0.6, a * 1.4), 0.9, 0.4, mat("#8c8c92", "iron")); for (const d of [-3, -1, 1]) f.line(...at(d, -1.8), ...at(d + 0.8, 1.8), 0.3, 0.55); glint(22, 1);
  } else if (tool === "mace") {
    f.limb(...at(-7), ...at(19), 1.4, 1.4, grip); f.limb(...at(17), ...at(21), 1.9, 2.4, guard); f.ball(...at(24.6), 4.4 * size, 4.4 * size, steel);
    for (let i = 0; i < 6; i += 1) { const a = -1.7 + i * 0.68; const c = at(24.6); const [vx, vy] = [aim[0] * Math.cos(a) - aim[1] * Math.sin(a), aim[1] * Math.cos(a) + aim[0] * Math.sin(a)]; f.poly([[c[0] + vx * 3 - vy * 1.5, c[1] + vy * 3 + vx * 1.5], [c[0] + vx * 7.4, c[1] + vy * 7.4], [c[0] + vx * 3 + vy * 1.5, c[1] + vy * 3 - vx * 1.5]], steel, { bevel: 0.8 }); } glint(24.6);
  } else if (tool === "wand") { f.limb(...at(-5), ...at(15), 1.3, 1, grip); f.ball(...at(17.4), 2.7, 2.7, aged(look.orb?.[2] ?? 0x608a54, "bone", 1, 1.1)); }
  else if (tool === "spear") {
    f.limb(hand[0] - 0.6, -1, hand[0] + 0.8, -74 + b, 1.3, 1.1, grip); const x = hand[0] + 0.9;
    f.poly([[x - 3, -76 + b], [x, -91 + b], [x, -72 + b]], steel, { lean: [-0.25, -0.1], bevel: 0.8 }).poly([[x, -91 + b], [x + 3, -76 + b], [x, -72 + b]], steel, { lean: [0.3, 0.1], bevel: 0.8, shadow: 0.2 }); f.limb(x, -73.6 + b, x, -69 + b, 1.7, 1.5, guard);
  } else if (tool === "bow") {
    // A recurve taller than the chest, wrapped at the grip, with the string straight behind it
    const [x, y] = hand;
    const bend = (t: number): [number, number] => [x + 1 - Math.abs(t) ** 1.7 * 7 + (Math.abs(t) > 0.82 ? (Math.abs(t) - 0.82) * 22 : 0), y + t * 25];
    f.limb(...bend(-0.98), ...bend(0.98), 0.32, 0.32, mat("#c8bfa8", "cloth"), { shadow: 0.5 });
    for (let i = -8; i < 8; i += 1) { const thick = 1.95 - Math.abs(i + 0.5) * 0.12; f.limb(...bend(i / 8), ...bend((i + 1) / 8), thick, thick, grip); }
    for (const t of [-0.14, 0, 0.14]) f.limb(bend(t)[0] - 1.8, bend(t)[1], bend(t)[0] + 1.8, bend(t)[1] + 0.8, 1, 1, STRAP, { shadow: 0.5 }); for (const t of [-0.5, 0.5]) f.ball(...bend(t), 2, 1.3, guard); if (look.gleam !== undefined) for (const t of [-0.7, 0.7]) f.ball(...bend(t), 1, 1, mat(look.gleam, "light"), { shadow: 0 });
  } else if (tool === "crook" || tool === "staff") {
    const x = hand[0];
    f.limb(x - 1, -1, x + 0.4, -40 + b, 1.4, 1.6, grip).limb(x + 0.4, -40 + b, x - 0.6, -66 + b, 1.6, 1.5, grip); f.ball(x + 0.8, -22, 2, 1.8, grip).ball(x - 0.2, -52 + b, 2.1, 1.8, grip);
    // The top forks around a light that is almost out
    f.limb(x - 0.6, -65 + b, x - 4.4, -73 + b, 1.4, 1, grip).limb(x - 4.4, -73 + b, x - 1.6, -80 + b, 1, 0.5, grip).limb(x - 0.6, -65 + b, x + 4, -72 + b, 1.4, 1, grip).limb(x + 4, -72 + b, x + 3.4, -77 + b, 1, 0.5, grip);
    const orb = aged(look.orb?.[2] ?? 0x608a54, "light", 0.8, 0.95); f.ball(x - 0.2, -72.6 + b, 2.6, 3, shade(orb, 0.7), { shadow: 0.3 }).ball(x - 0.7, -73.2 + b, 1.4, 1.7, shade(orb, 1.5), { shadow: 0 });
  }
}

function shield(f: Carve, look: Look, [x, y]: readonly [number, number], rig: Rig): void {
  const w = rig.side ? 7.4 : rig.back ? 7.6 : 9;
  const rim = aged(look.rim?.[2] ?? 0x606068, "iron", 0.5, 0.66);
  const board = aged(look.board?.[2] ?? 0x6e4e30, look.round ? "wood" : "leather", 0.7, 0.72);
  const boss = aged(look.boss?.[2] ?? 0xa8874a, "iron", 0.7, 0.92);
  if (look.round) {
    f.ball(x, y, w + 1.6, 11, rim); f.ball(x, y, w, 9.4, board, { shadow: 0.5 }); if (rig.back) return;
    for (const i of [-4.4, -1.5, 1.5, 4.4]) f.line(x + i, y - 8, x + i, y + 8, 0.35, 0.5); for (let i = 0; i < 8; i += 1) { const a = i * 0.785 + 0.4; f.ball(x + Math.cos(a) * (w + 0.8), y + Math.sin(a) * 10.2, 0.7, 0.7, boss, { shadow: 0.4 }); }
  } else {
    const cut = (g: number): [number, number][] => [[x - w + g, y - 12 + g], [x, y - 14 + g], [x + w - g, y - 12 + g], [x + w - g, y + 2], [x + w * 0.56 - g * 0.6, y + 10 - g], [x, y + 15.4 - g * 1.4], [x - w * 0.56 + g * 0.6, y + 10 - g], [x - w + g, y + 2]];
    f.poly(cut(0), rim, { round: 0.4, bevel: 1.3 }); f.poly(cut(1.9), board, { round: 0.45, bevel: 0.8, shadow: 0.5 }); if (rig.back) return;
    f.limb(x, y - 12, x, y + 12, 0.8, 0.7, rim, { shadow: 0.5 }); f.limb(x - w + 2, y - 2, x + w - 2, y - 2, 0.8, 0.8, rim, { shadow: 0.5 }); f.line(x - 5, y - 8, x - 2.4, y - 3.6, 0.35, 0.45); f.line(x + 2, y + 3, x + 4.6, y + 7, 0.35, 1.45);
  }
  if (look.spikes) for (let i = 0; i < 8; i += 1) { const a = i * 0.785; f.limb(x + Math.cos(a) * w, y + Math.sin(a) * 10, x + Math.cos(a) * (w + 3.6), y + Math.sin(a) * 14, 1.2, 0.3, boss); }
  f.ball(x, y - (look.round ? 0 : 2), 2.9, 3, boss); f.ball(x - 0.2, y - (look.round ? 0.4 : 2.4), 1.2, 1.2, shade(boss, 1.2), { shadow: 0.4 });
}
