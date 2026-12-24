import { Figure, ramp, type Ramp } from "./brush";

export const SKIN = ramp("7a3e32 d08a62 f4b98a ffd9ae ffecd0");
export const TAN = ramp("5e3428 b0704a d8996a f0bc8c ffdcb4");
export const STEEL = ramp("2c3450 5f7196 98abc8 cfdcec ffffff");
export const RED = ramp("5c1424 a02430 d84040 f4705a ffb090");
export const BLUE = ramp("1c2258 2e4a9c 4676d0 74a4f0 b8dcff");
export const GREEN = ramp("143c30 22704a 3a9c5a 6cc874 b4eca0");
export const PURPLE = ramp("2e1850 563290 8050c4 aa80e8 dcc0ff");
export const BROWN = ramp("381c18 6a3c28 98603a c08a54 e4b880");
export const CREAM = ramp("6a5a64 b8a49c e8dcc8 fcf4e4 ffffff");
export const GOLD = ramp("6a3c14 b87420 ecb038 ffdc68 fff8c0");
const HAIR = ramp("3a1a1c 70342a a8542e d8843c f8bc64");
const GREY = ramp("4c4a5c 8a8898 bcbac4 e4e2e6 ffffff");
const ORC = ramp("1c3820 386c34 5c9c40 8cc858 c8ec88");
const WOLF = ramp("242840 4a5474 7486a4 a4b8cc dce8f0");
const PALE = ramp("50587a 98a4bc d0d8e4 f0f4f8 ffffff");
const SNAKE = ramp("14403c 1e7850 36b45c 80dc60 d4f88c");
const BELLY = ramp("7a5a28 d0a048 f4d878 fff0a8 ffffe0");
const INK = 0x1a1420;

export type Way = "south" | "north" | "east" | "west";
export interface Look {
  skin?: Ramp; hair: Ramp; cloth: Ramp; trim: Ramp; legs: Ramp; boots: Ramp;
  top: "spikes" | "bun" | "witch" | "helm" | "cook" | "short" | "hood" | "band";
  /** Long hair, a tail or locks, and lashes. */
  girl?: boolean;
  cape?: Ramp; robe?: boolean; shield?: boolean; tool?: "sword" | "spear" | "staff" | "axe" | "bow"; orb?: Ramp; plate?: boolean; hat?: Ramp;
}

export const HERO: Look = { hair: HAIR, cloth: BLUE, trim: GOLD, legs: CREAM, boots: BROWN, top: "spikes", cape: RED, shield: true, tool: "sword", plate: true };
const SILVER = ramp("443c5c 7c78a0 b4b4d0 dce0f0 ffffff");
const BLOND = ramp("6a3c1c b87830 e8b044 fcd870 fff4b0");
const BLACK = ramp("14142c 24284c 3c4470 5c6ca0 98b0dc");
const FIRE = ramp("4a141c 942428 d04030 f07040 ffb468");
const LEATHER = ramp("2c2c24 4a5434 6c7c44 94a85c c4d48c");
const TEAL = ramp("103c48 1c6c78 34a0a4 6cd0c8 c0f4e4");
export const HEROES: Record<string, { boy: Look; girl: Look }> = {
  guardian: { boy: HERO, girl: { ...HERO, hair: BLOND, girl: true } },
  berserker: {
    boy: { hair: FIRE, cloth: BROWN, trim: STEEL, legs: ramp("282440 443c60 645c88 8c84b0 bcb8dc"), boots: BROWN, top: "band", cape: ramp("3c3440 64586c 94889c c4b8c4 ece4e8"), tool: "axe" },
    girl: { hair: SILVER, cloth: BROWN, trim: STEEL, legs: ramp("282440 443c60 645c88 8c84b0 bcb8dc"), boots: BROWN, top: "band", cape: ramp("3c3440 64586c 94889c c4b8c4 ece4e8"), tool: "axe", girl: true },
  },
  hunter: {
    boy: { hair: BROWN, cloth: LEATHER, trim: BROWN, legs: BROWN, boots: ramp("2c1c1c 4c3028 74503c a07858 ccac84"), top: "hood", hat: GREEN, cape: GREEN, tool: "bow" },
    girl: { hair: FIRE, cloth: LEATHER, trim: BROWN, legs: BROWN, boots: ramp("2c1c1c 4c3028 74503c a07858 ccac84"), top: "hood", hat: GREEN, cape: GREEN, tool: "bow", girl: true },
  },
  elemental: {
    boy: { hair: BLACK, cloth: BLUE, trim: GOLD, legs: BROWN, boots: BROWN, top: "witch", hat: BLUE, robe: true, tool: "staff", orb: RED },
    girl: { hair: PURPLE, cloth: BLUE, trim: GOLD, legs: BROWN, boots: BROWN, top: "witch", hat: BLUE, robe: true, tool: "staff", orb: RED, girl: true },
  },
  healer: {
    boy: { hair: BLOND, cloth: CREAM, trim: TEAL, legs: BROWN, boots: BROWN, top: "short", robe: true, tool: "staff", orb: TEAL, cape: TEAL },
    girl: { hair: ramp("5c1c3c a43c64 e06c8c f8a0ac ffd8d0"), cloth: CREAM, trim: TEAL, legs: BROWN, boots: BROWN, top: "short", robe: true, tool: "staff", orb: TEAL, cape: TEAL, girl: true },
  },
};
export const PEOPLE: Record<string, Look> = {
  maren: { hair: GREY, cloth: GREEN, trim: CREAM, legs: BROWN, boots: BROWN, top: "bun", robe: true, tool: "staff" },
  ines: { hair: ramp("241c40 40346c 605090 8a78b8 c0b0e0"), cloth: PURPLE, trim: GOLD, legs: BROWN, boots: BROWN, top: "witch", robe: true, hat: PURPLE },
  rurik: { hair: BROWN, cloth: RED, trim: STEEL, legs: BROWN, boots: BROWN, top: "helm", tool: "spear", plate: true, hat: STEEL },
  tilda: { hair: HAIR, cloth: CREAM, trim: RED, legs: BROWN, boots: BROWN, top: "cook", robe: true, hat: CREAM },
};

export const FOOT = { x: 20, y: 42 };

function sword(f: Figure, x: number, y: number, dx: number, dy: number): void {
  const long = Math.hypot(dx, dy);
  const [ux, uy] = [dx / long, dy / long];
  f.limb(x + ux * 2, y + uy * 2, x + dx, y + dy, 1.5, 0.9, STEEL, { bias: 0.35 });
  f.limb(x + ux * 2 - uy * 2.4, y + uy * 2 + ux * 2.4, x + ux * 2 + uy * 2.4, y + uy * 2 - ux * 2.4, 0.9, 0.9, GOLD);
}

/** `step` 0-3 is the walk (1 and 3 have a foot in the air), `breath` 0 or 1, `swing` 0-1 raises and drops the blade. */
export function person(look: Look, way: Way, step = 0, breath = 0, swing = -1): Figure {
  if (way === "west") return person(look, "east", step, breath, swing).mirror();
  const f = new Figure(40, 46);
  const skin = look.skin ?? SKIN;
  const side = way === "east";
  const back = way === "north";
  const cx = 20;
  const lift = step % 2;
  const up = lift + 0;
  const y = -up;                    // the whole body rises on each step
  const by = y + breath;            // chest and head sink a little when breathing
  const stride = step === 1 ? 1 : step === 3 ? -1 : 0;

  const cape = () => {
    if (!look.cape) return;
    if (side) f.flat([[17, 23 + by], [21, 23 + by], [17, 37 + y], [10 - Math.abs(stride) * 2, 38 + y - Math.abs(stride)], [12, 29 + by]], look.cape, { lean: [0.1, 0.1] });
    else f.flat([[14, 23 + by], [26, 23 + by], [29 + stride, 38 + y], [20, 39 + y], [11 + stride, 38 + y]], look.cape, { lean: back ? [0, 0] : [0.5, 0.2] });
    if (back) for (const [x, tone] of [[16, 1], [17, 3], [23, 1], [20, 3]] as const) f.rect(x, 28 + by, 1, 9, look.cape[tone]);
  };
  const legs = () => {
    if (look.robe) {
      f.ball(cx - (side ? 1 : 3), 41 - (stride > 0 ? 1 : 0), 2.6, 1.8, look.boots).ball(cx + 3, 41 - (stride < 0 ? 1 : 0), 2.6, 1.8, look.boots);
      f.flat([[16, 29 + by], [24, 29 + by], [27.4, 40.4 + y * 0.5], [23, 41 + y * 0.5], [17, 41 + y * 0.5], [12.6, 40.4 + y * 0.5]], look.cloth, { lean: [0, 0] });
      f.flat([[21, 31 + by], [24, 30 + by], [27.4, 40 + y * 0.5], [23, 41 + y * 0.5]], look.cloth, { lean: [0.8, 0.4], seam: false });
      for (let x = 13; x < 27; x += 1) if (f.at(x, 39) !== -1) f.dot(x, 39, look.trim[2]);
      return;
    }
    for (const [i, x] of (side ? [[1, 20.5], [0, 19.5]] : [[0, 16.8], [1, 23.2]]) as [number, number][]) {
      const fore = (i ? 1 : -1) * stride;
      const [fx, fy] = side ? [x + fore * 4, 41 - Math.max(0, -fore) * 1.5] : [x, 41 - Math.max(0, fore) * 2.5];
      f.limb(x, 33 + y, fx, fy - 2, 2.5, 2.2, look.legs, { bias: i && side ? -0.35 : 0 });
      f.ball(fx + (side ? 0.8 : 0), fy - 0.3, side ? 3.2 : 2.7, 2.2, look.boots, { bias: i && side ? -0.3 : 0 });
    }
  };
  const torso = () => {
    f.ball(cx, 28.5 + by, side ? 4.8 : 5.8, 6.4, look.cloth);
    if (look.plate && !back) f.ball(cx + (side ? 1 : 0), 26.4 + by, side ? 4 : 5.2, 4.2, STEEL, { bias: 0.08 });
    f.row(side ? 16 : 15, 32 + by, side ? 9 : 11, look.trim[1]);
    f.row(side ? 16 : 15, 31 + by, side ? 9 : 11, look.trim[2]);
    if (!back) f.rect(side ? 22 : 19, 31 + by, 2, 2, GOLD[4]);
  };
  const arm = (right: boolean) => {
    const s = right ? 1 : -1;
    const sway = side ? stride * -s * 2.4 : 0;
    const [sx, sy] = side ? [19.5, 25 + by] : [cx + s * 6.2, 25 + by];
    let [hx, hy] = side ? [20 + sway + 1.5, 31 + by] : [cx + s * 8, 31 + by - (stride * s > 0 ? 1 : 0)];
    const holds = right && look.tool;
    let blade: [number, number] = side ? [9, -10] : [5, -11];
    if (holds && swing >= 0) {
      const angle = -2.2 + swing * 3;
      if (side) { hx = 20 + Math.cos(angle) * 7; hy = 26 + by + Math.sin(angle) * 6; blade = [Math.cos(angle) * 14, Math.sin(angle) * 14]; }
      else { const a = -1.9 + swing * 2.8; hx = cx + 6 + Math.cos(a) * 4; hy = 27 + by + Math.sin(a) * 6; blade = [Math.cos(a) * 14, Math.sin(a) * 14]; }
    }
    if (holds && look.tool === "sword") sword(f, hx, hy, ...blade);
    if (holds && look.tool === "spear") { f.limb(hx, 41 + y, hx, 12 + by, 0.9, 0.9, BROWN); f.flat([[hx - 2.6, 13 + by], [hx + 0.4, 5 + by], [hx + 3, 13 + by]], STEEL, { bias: 0.3 }); }
    if (holds && look.tool === "staff") { f.limb(hx + 3, 41, hx + 3, 16 + by, 1, 1, BROWN); f.ball(hx + 3, 14 + by, 2.8, 2.8, look.orb ?? GREEN, { bias: 0.2 }); }
    if (holds && look.tool === "axe") { f.limb(hx, hy + 6, hx + 3, hy - 13, 1.1, 1.1, BROWN); f.flat([[hx + 1, hy - 15], [hx + 6, hy - 18], [hx + 10, hy - 12], [hx + 7, hy - 6], [hx + 2, hy - 8]], STEEL, { lean: [-0.1, -0.2] }); f.flat([[hx + 6, hy - 18], [hx + 10, hy - 12], [hx + 7, hy - 6], [hx + 7.6, hy - 12]], STEEL, { bias: 0.5 }); }
    if (holds && look.tool === "bow") { f.limb(hx - 1, hy - 11, hx + 3, hy - 6, 1, 1.3, BROWN).limb(hx + 3, hy - 6, hx + 3, hy + 6, 1.3, 1.3, BROWN).limb(hx + 3, hy + 6, hx - 1, hy + 11, 1.3, 1, BROWN); for (let k = -10; k <= 10; k += 1) f.dot(hx - 2, hy + k, 0xf4ecd8); }
    f.limb(sx, sy, hx, hy, look.robe ? 2.4 : 2.1, look.robe ? 2.8 : 1.9, look.plate ? look.cloth : look.cloth);
    if (look.plate) f.ball(sx, sy, 2.9, 2.6, STEEL, { bias: 0.1 });
    f.ball(hx, hy + 1, 2, 1.9, look.plate ? BROWN : skin);
    if (!right && look.shield) {
      const [px, py] = side ? [hx + 1, hy - 1] : [hx - 1, hy - 1];
      f.flat([[px - 4.4, py - 5], [px + 4.6, py - 5], [px + 4.6, py + 1], [px + 0.1, py + 6.4], [px - 4.4, py + 1]], GOLD, { bias: -0.1 });
      f.flat([[px - 3.1, py - 3.8], [px + 3.3, py - 3.8], [px + 3.3, py + 0.6], [px + 0.1, py + 4.6], [px - 3.1, py + 0.6]], BLUE, { bias: 0.15 });
      f.rect(px - 0.5, py - 3, 1, 6, CREAM[3]);
      f.row(px - 2, py - 1.4, 4, CREAM[3]);
    }
  };
  const head = () => {
    const hy = 15 + by;
    const hx = side ? 20.5 : cx;
    if (look.top === "bun") f.ball(hx - (side ? 6 : 0), hy - 8, 3.2, 2.8, look.hair);
    f.ball(hx, hy, 8.4, 7.8, skin, { bias: 0.3, gloss: false });
    if (!back && !side) { f.ball(hx - 8, hy + 1.5, 1.6, 2, skin).ball(hx + 8, hy + 1.5, 1.6, 2, skin); }
    // Face
    const eye = (x: number) => { f.rect(x, hy, 2, 4, INK); f.dot(x, hy, 0xffffff); f.dot(x + 1, hy + 3, 0x5a78c8); };
    if (!back) {
      if (side) { eye(hx + 3.5); f.dot(hx + 6, hy + 5, 0xe87860); f.row(hx + 4, hy + 5.5, 2, 0xb05848); }
      else { eye(hx - 5); eye(hx + 3); f.row(hx - 7, hy + 4, 2, 0xf09078); f.row(hx + 5, hy + 4, 2, 0xf09078); f.row(hx - 1, hy + 5, 2, 0xa84c40); }
    }
    // Hair
    const line = (x: number) => (back ? hy + 6 : side ? (x < hx - 1 ? hy + 5 : hy - 2) : Math.abs(x + 0.5 - hx) > 6 ? hy + 3 : hy - 2);
    f.ball(hx - (side ? 0.6 : 0), hy - 0.8, 9.1, 8.8, look.hair, { clip: (x, yy) => yy < line(x) });
    if (look.girl && !back) {
      const lock = (a: number, b: number, c: number, d: number, r: number) => f.limb(hx + a, hy + b, hx + c, hy + d, r, 0.6, look.hair);
      if (look.top !== "witch" && look.top !== "hood") { lock(side ? 6 : -4, -5, side ? 7 : -6, 0, 2.6); if (!side) { lock(0, -5, -2, -0.5, 2.4); lock(4, -5, 6, 0.5, 2.6); } else lock(2, -5, 2, -0.5, 2.4); }
      if (!side) { lock(-8, -1, -8.4, 8, 2); lock(8, -1, 8.4, 8, 2); f.dot(hx - 6, hy, INK); f.dot(hx + 5, hy, INK); }
      else { lock(-1, 0, 0, 8, 2.2); f.dot(hx + 6, hy - 1, INK); }
    }
    if (look.top === "short" && !look.girl && !back) for (const [a, b, c, d] of side ? [[3, -5, 6, -0.5], [0, -5, 1, 0]] : [[-5, -5, -7, 0], [-1, -5, -3, -0.5], [2, -5, 1.5, -1], [5, -5, 7, 0]]) f.limb(hx + a, hy + b, hx + c, hy + d, 2.6, 0.6, look.hair);
    if (look.top === "band") {
      const line2 = hy - 4;
      if (!look.girl) for (const [a, b, c, d, r] of [[-7, -2, -13, -5, 3], [7, -2, 13, -5, 3], [-6, -5, -11, -10, 3.4], [6, -5, 11, -10, 3.4], [-3, -7, -5, -13, 3.6], [3, -7, 6, -13, 3.4], [0, -7, 0, -14, 3.4]]) f.limb(hx + a, hy + b, hx + c, hy + d, r, 0.6, look.hair);
      f.rect(hx - 9, line2, 18, 2, RED[2]); f.row(hx - 9, line2 + 2, 18, RED[0]);
      if (!back) f.row(hx - (side ? -3 : 6), hy + 3, 3, 0xc83c3c);
    }
    if (look.top === "hood") {
      const hat = look.hat as Ramp;
      f.ball(hx - (side ? 1 : 0), hy - 1, 10, 9.6, hat, { clip: (x, yy) => back || (side ? x < hx + 1 || yy < hy - 5 : Math.hypot((x + 0.5 - hx) / 7.6, (yy + 0.5 - hy - 1.5) / 7.4) > 1) });
      f.limb(hx - (side ? 6 : 0), hy - 8, hx - (side ? 12 : -5), hy - 11, 3, 0.6, hat);
    }
    if (look.top === "spikes" && !look.girl) {
      const tuft = (a: number, b: number, c: number, d: number, r: number, bias = 0) => f.limb(hx + a, hy + b, hx + c, hy + d, r, 0.5, look.hair, { bias });
      if (side) { tuft(-5, -3, -11, -4, 3.4); tuft(-6, 0, -11, 2, 3); tuft(-3, -6, -8, -11, 3.4, 0.1); tuft(2, -7, 2, -13, 3.2, 0.15); tuft(5, -5, 9, -8, 2.8); tuft(5, -4, 7, 0, 2.4); tuft(2, -4, 3, 0, 2.2); }
      else {
        tuft(-6, -3, -11, -5, 3.2); tuft(6, -3, 11, -5, 3.2, -0.15); tuft(-4, -6, -8, -11, 3.4, 0.1); tuft(4, -6, 8, -11, 3.4, -0.05); tuft(0, -7, 1, -13, 3.6, 0.15);
        if (!back) { tuft(-5, -4, -5.5, 0.6, 2.4); tuft(-1.5, -4, -0.5, 1, 2.4); tuft(3, -4, 4.5, 0.4, 2.4); } else { tuft(-4, 3, -5, 8, 3); tuft(0, 4, 0, 9, 3); tuft(4, 3, 5, 8, 3); }
      }
    }
    if (look.top === "witch") {
      const hat = look.hat as Ramp;
      f.flat([[hx - 6.5, hy - 5], [hx - 3, hy - 13], [hx + 4, hy - 17], [hx + 9, hy - 15], [hx + 4, hy - 12], [hx + 6.5, hy - 5]], hat, { lean: [-0.3, 0] });
      f.flat([[hx + 1, hy - 5], [hx + 2, hy - 13], [hx + 4, hy - 12], [hx + 6.5, hy - 5]], hat, { lean: [0.8, 0.3], seam: false });
      f.ball(hx, hy - 4, 12, 3, hat);
      f.rect(hx - 6, hy - 7, 12, 2, GOLD[2]);
    }
    if (look.top === "helm") {
      const hat = look.hat as Ramp;
      f.ball(hx, hy - 1.5, 9.4, 8.8, hat, { clip: (_x, yy) => yy < hy - 1 });
      f.rect(hx - 9, hy - 2, 18, 1, hat[1]);
      f.rect(hx - 1, hy - 2, 2, 5, hat[2]);
      f.limb(hx, hy - 10, hx - 4, hy - 14, 2.2, 1, RED);
    }
    if (look.top === "cook") {
      f.rect(hx - 7, hy - 7, 14, 4, CREAM[2]);
      f.ball(hx - 4.5, hy - 10, 5, 4.4, CREAM).ball(hx + 4.5, hy - 10, 5, 4.4, CREAM).ball(hx, hy - 11.5, 5.4, 4.6, CREAM);
      f.row(hx - 7, hy - 4, 14, CREAM[1]);
    }
  };

  const mane = () => {
    if (!look.girl) return;
    const hy = 15 + by;
    const swing2 = stride * 1.2;
    if (look.top === "spikes" || look.top === "band") {
      // A high tail, tied with a ribbon
      if (side) f.limb(13, hy - 7, 7 - Math.abs(stride), hy + 1, 3.6, 4, look.hair).limb(7 - Math.abs(stride), hy + 1, 8 - Math.abs(stride) * 2, hy + 14, 4, 0.8, look.hair);
      else f.limb(cx + 7, hy - 7, cx + 12, hy - 1, 3.4, 3.8, look.hair, { bias: -0.1 }).limb(cx + 12, hy - 1, cx + 12 + swing2, hy + 13, 3.8, 0.8, look.hair, { bias: -0.1 });
    } else if (side) f.limb(16, hy + 3, 13 - Math.abs(stride), hy + 15, 5, 2.4, look.hair);
    else for (const k of [-1, 1]) f.limb(cx + k * 6, hy + 2, cx + k * 8 + swing2, hy + 14, 4, 1.8, look.hair, { bias: k > 0 ? -0.2 : 0 });
  };
  if (!back) { cape(); mane(); }
  legs();
  if (back) { arm(false); arm(true); torso(); cape(); if (look.girl && look.top !== "spikes" && look.top !== "band") mane(); head(); if (look.girl && (look.top === "spikes" || look.top === "band")) f.limb(cx, 8 + by, cx, 14 + by, 3.4, 4.2, look.hair).limb(cx, 14 + by, cx + stride * 1.5, 30 + by, 4.2, 1, look.hair).limb(cx - 2, 8 + by, cx + 2, 8 + by, 1.6, 1.6, look.cape ?? RED); }
  else if (side) { arm(false); torso(); arm(true); head(); }
  else { torso(); arm(false); arm(true); head(); }
  return f.outline();
}

/** Faces west. */
export function wolf(step = 0, breath = 0): Figure {
  const f = new Figure(48, 40);
  const b = breath;
  const s = step === 1 ? 1 : step === 3 ? -1 : 0;
  const leg = (x: number, swing: number, far: boolean) => {
    const o = { bias: far ? -0.4 : 0 };
    f.limb(x, 26, x + swing * 3 + 0.5, 33, 3, 1.9, WOLF, o);
    f.ball(x + swing * 3 - 1, 35 - (swing > 0 ? 1 : 0), 2.9, 1.9, far ? WOLF : PALE, o);
  };
  // Tail
  f.limb(35, 22, 41, 15, 3, 4.2, WOLF).limb(41, 15, 44, 8, 4, 0.8, WOLF).limb(43, 11, 44.5, 7.5, 2, 0.6, PALE);
  leg(17, -s, true); leg(33, s, true);
  f.ball(26, 22, 11, 7.4, WOLF);
  f.ball(33, 23.5, 5.6, 6, WOLF);
  leg(33.5, -s, false);
  // The mane: three rows of tufts
  f.ball(18, 21 + b * 0.5, 7.4, 8, WOLF, { bias: 0.05 });
  leg(18, s, false);
  for (const [x, y, tx, ty] of [[13, 24, 11, 31], [17, 25, 17, 31.5], [11, 21, 8, 27]]) f.limb(x, y + b, tx, ty + b, 3.2, 0.6, PALE);
  for (const [x, y, tx, ty] of [[21, 17, 27, 14], [21, 21, 27, 21], [19, 14, 24, 9.5]]) f.limb(x, y + b, tx, ty + b, 3, 0.6, WOLF, { bias: 0.1 });
  const hy = 14 + b;
  // Ears
  f.flat([[15, hy - 5], [19.5, hy - 13], [21.5, hy - 3]], WOLF, { bias: -0.35 });
  f.ball(13, hy, 7.6, 6.8, WOLF, { bias: 0.04 });
  f.ball(10.5, hy + 3, 5.4, 3.8, PALE);
  f.limb(8, hy + 2, 3.5, hy + 3, 3, 2, PALE);
  f.flat([[9, hy - 5], [10.5, hy - 13.5], [16, hy - 5]], WOLF, { bias: 0.15 });
  f.flat([[11, hy - 6], [11.4, hy - 10.5], [14, hy - 6]], ramp("a04c5c c8707c e898a0 ffb8b8 ffd0d0"), { seam: false });
  f.rect(1, hy + 1, 3, 2, INK); f.dot(1, hy + 1, 0x7a7088);
  f.row(4, hy + 5, 5, INK); f.dot(6, hy + 6, 0xffffff);
  // Eye with a brow: it is not a dog
  f.rect(9, hy - 1, 3, 3, INK); f.dot(9, hy, 0xffd83c); f.dot(10, hy, 0xffd83c); f.dot(9, hy + 1, 0xffa020);
  f.row(8, hy - 2, 4, INK); f.dot(12, hy - 3, INK);
  return f.outline();
}

/** `tool` in the right hand. Faces the viewer. */
export function orc(tool: "axe" | "spear", step = 0, breath = 0): Figure {
  const f = new Figure(50, 48);
  const cx = 24;
  const s = step === 1 ? 1 : step === 3 ? -1 : 0;
  const y = -(step % 2) + 2;
  const b = y + breath;
  for (const k of [-1, 1]) {
    const lift = k * s > 0 ? 2 : 0;
    f.limb(cx + k * 5, 32 + y, cx + k * 5.6, 39 + 2 - lift, 3.8, 3.2, ORC);
    f.ball(cx + k * 6, 43 - lift, 4.4, 2.4, BROWN);
  }
  f.ball(cx, 27 + b, 10, 9, ORC);
  // Loincloth, belt, strap
  f.flat([[cx - 8, 33 + y], [cx + 8, 33 + y], [cx + 6, 39 + y], [cx, 41 + y], [cx - 6, 39 + y]], BROWN, { bias: 0.05 });
  f.rect(cx - 9, 32 + y, 18, 2, BROWN[1]); f.rect(cx - 2, 31 + y, 4, 4, GOLD[2]); f.rect(cx - 1, 32 + y, 2, 2, GOLD[4]);
  f.limb(cx - 7, 20 + b, cx + 7, 31 + b, 1.6, 1.6, BROWN);
  f.dot(cx - 3, 23 + b, GOLD[3]); f.dot(cx + 2, 27 + b, GOLD[3]);
  const [hx, hy] = [cx + 14, 30 + b + (s > 0 ? -1 : 0)];
  if (tool === "axe") {
    f.limb(hx, hy + 6, hx + 1, hy - 15, 1.2, 1.2, BROWN);
    f.flat([[hx - 1, hy - 17], [hx + 5, hy - 19], [hx + 9, hy - 12], [hx + 5, hy - 5], [hx - 1, hy - 8]], STEEL, { lean: [0.1, -0.2] });
    f.flat([[hx + 5, hy - 19], [hx + 9, hy - 12], [hx + 5, hy - 5], [hx + 6, hy - 12]], STEEL, { bias: 0.5 });
  } else {
    f.limb(hx, 44, hx, hy - 17, 1.1, 1.1, BROWN);
    f.flat([[hx - 3, hy - 16], [hx + 0.4, hy - 25], [hx + 3.6, hy - 16]], STEEL, { bias: 0.3 });
    f.rect(hx - 2, hy - 15, 5, 2, RED[2]);
  }
  for (const k of [-1, 1]) {
    const [ex, ey] = k > 0 ? [hx, hy] : [cx - 13, 31 + b + (s < 0 ? -1 : 0)];
    f.limb(cx + k * 9, 21 + b, ex, ey, 4.2, 3.2, ORC, { bias: k > 0 ? -0.12 : 0.05 });
    f.ball(cx + k * 9.6, 20 + b, 4.8, 4, k > 0 ? BROWN : STEEL, { bias: 0.05 });
    f.ball(ex, ey + 1.5, 3.2, 3, ORC);
    f.rect(ex - 3, ey - 2, 6, 2, BROWN[1]);
  }
  const h = 13 + b;
  // Topknot, ears, skull, jaw
  f.limb(cx, h - 8, cx + 4, h - 12, 2.4, 1, ramp("1a1422 2c2438 443a54 6a5e7c 9a90a8"));
  f.limb(cx - 7, h, cx - 15, h - 4, 2.8, 0.6, ORC).limb(cx + 7, h, cx + 15, h - 4, 2.8, 0.6, ORC, { bias: -0.15 });
  f.ball(cx, h, 8.8, 7.6, ORC);
  f.ball(cx, h + 4.6, 7.6, 4.4, ORC, { bias: 0.05 });
  f.row(cx - 5, h + 5, 10, ORC[0]);
  f.stamp(cx - 6, h + 2, [".w", "ww", "ww", "wv"], { w: 0xfff8e0, v: 0xd8c498 });
  f.stamp(cx + 4, h + 2, ["w.", "ww", "ww", "vw"], { w: 0xfff8e0, v: 0xd8c498 });
  f.rect(cx - 1, h + 1, 2, 2, ORC[0]);
  // Eyes under a heavy brow
  f.rect(cx - 6, h - 2, 4, 3, INK); f.rect(cx + 2, h - 2, 4, 3, INK);
  f.row(cx - 5, h - 1, 2, 0xffd040); f.row(cx + 3, h - 1, 2, 0xffd040); f.dot(cx - 4, h, 0xf04830); f.dot(cx + 3, h, 0xf04830);
  f.limb(cx - 7.5, h - 4.4, cx - 1, h - 2, 1.5, 1.4, ORC, { bias: 0.1 }).limb(cx + 7.5, h - 4.4, cx + 1, h - 2, 1.5, 1.4, ORC, { bias: 0 });
  return f.outline();
}

/** Faces west, coiled, neck up. `sway` -1..1 moves the head, `tongue` shows it. */
export function snake(sway = 0, tongue = false): Figure {
  const f = new Figure(44, 40);
  f.limb(32, 32, 40, 27, 3, 0.7, SNAKE);
  f.ball(23, 32.5, 13.5, 5.4, SNAKE);
  f.ball(23, 28.5, 10.6, 4.8, SNAKE);
  f.ball(23, 25, 7.4, 4, SNAKE);
  for (const [cy, rx, n] of [[33.6, 12, 7], [29.6, 9, 5]] as const) for (let i = 0; i < n; i += 1) {
    const x = 23 - rx + 2 + i * ((rx * 2 - 4) / (n - 1));
    f.stamp(x - 1, cy - 1, ["d.", "dd"], { d: SNAKE[1] });
  }
  const hx = 14 + sway * 1.4;
  f.limb(24, 24, 24 + sway * 0.5, 16, 4, 3.6, SNAKE).limb(24 + sway * 0.5, 16, hx + 3, 11, 3.6, 3.6, SNAKE);
  f.limb(21.8, 24, 21.6 + sway * 0.5, 17.4, 1.6, 1.5, BELLY, { seam: false });
  for (const y of [18, 20, 22]) f.row(20, y, 3, BELLY[1]);
  f.ball(hx, 10, 7.4, 5.8, SNAKE, { bias: 0.04 });
  f.limb(hx - 3, 11.4, hx - 8, 12.4, 3.6, 2.4, SNAKE);
  f.limb(hx - 2, 14, hx - 8, 14, 1.6, 1.2, BELLY, { seam: false });
  f.row(hx - 9, 13, 8, SNAKE[0]);
  if (tongue) { f.row(hx - 13, 14, 4, 0xe83858); f.dot(hx - 14, 13, 0xe83858); f.dot(hx - 14, 15, 0xe83858); }
  f.rect(hx - 4, 7, 4, 4, INK); f.rect(hx - 4, 8, 3, 2, 0xff5030); f.dot(hx - 4, 8, 0xffd880); f.dot(hx - 3, 9, INK);
  f.row(hx - 5, 6, 5, SNAKE[0]);
  f.stamp(hx + 1, 5, ["d..d", "dd.d"], { d: SNAKE[1] });
  return f.outline();
}
