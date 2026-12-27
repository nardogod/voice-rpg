import { KIN_OF, lordById } from "../../content/depths";
import { dwarf, orc, rat, rotworm, viper, wolf } from "./beasts";
import { ECHO_OF } from "../../content/creatures4";
import { turned } from "./floor";
import { EMPTY, Figure, ramp, rand, type Ramp } from "./brush";
import { BRASS, INK, IRON, LEATHER, LINEN, RED, STEEL, WOOD } from "./folk";
import { biped, blade, BONE, club, crown, EMBER, HOLLOW, hound, legs, robed, skull, sparks, staff, wings } from "./parts";

/** `step` 0-3 is the walk, `breath` 0-1 the moment of rest. Everything is drawn over `cx`, standing on `foot`. */
export interface Creature { cx: number; foot: number; west?: boolean; draw: (step: number, breath: number) => Figure }

const [CX, FOOT] = [30, 48];
const make = (paint: (f: Figure, step: number, breath: number) => void, west = false): Creature => ({ cx: CX, foot: FOOT, west, draw: (step, breath) => { const f = new Figure(60, 52); paint(f, step, breath); return f.outline(INK); } });

const GOBLIN = ramp("16240e 3c5a20 6a9034 98bc50 ccdc88");
const ROCK = ramp("16181e 3a404a 646c76 949ca2 c8ccca");
const ICE = ramp("0e2038 2c5c84 5c9cc4 a0d4ea f0ffff");
const NIGHT = ramp("0a0814 1c1830 342c50 544878 8878ac");
const CLOTH_BLACK = ramp("08080e 181822 2c2c3a 484858 70707e");
export const FLESH = ramp("4a2a22 94603c c48c60 e0b084 f4d4ac");
const PALLID = ramp("2c302c 5c6858 8c9a80 b4c0a0 dce0c4");

const goblinFace = (f: Figure, x: number, y: number, skin: Ramp, eye = 0xffe040) => {
  f.limb(x - 5, y - 1, x - 11, y - 4, 2, 0.4, skin).limb(x + 5, y - 1, x + 11, y - 4, 2, 0.4, skin, { bias: -0.15 });
  f.ball(x, y, 6, 5.2, skin, { bias: 0.06 });
  f.rect(x - 4, y - 1, 3, 2, INK); f.rect(x + 1, y - 1, 3, 2, INK); f.eye(x - 3, y - 1, eye); f.eye(x + 2, y - 1, eye);
  f.limb(x, y, x - 0.4, y + 2, 1, 0.9, skin, { bias: 0.15 }); f.row(x - 3, y + 3, 6, INK); f.dot(x - 2, y + 3, 0xf4ecd0); f.dot(x + 1, y + 3, 0xf4ecd0);
};
const bull = (f: Figure, x: number, y: number, fur: Ramp, horn: Ramp, eye: number) => {
  for (const k of [-1, 1]) f.limb(x + k * 5, y - 4, x + k * 10, y - 5, 1.9, 1.5, horn, { bias: k > 0 ? -0.1 : 0.1 }).limb(x + k * 10, y - 5, x + k * 12, y - 10, 1.5, 0.3, horn, { bias: k > 0 ? -0.1 : 0.1 });
  f.limb(x - 5, y - 1, x - 8, y + 0.6, 1.3, 0.6, fur).limb(x + 5, y - 1, x + 8, y + 0.6, 1.3, 0.6, fur);
  f.ball(x, y - 1, 5.8, 5, fur); f.ball(x, y + 3, 4.2, 3.2, fur, { bias: 0.2 });
  f.rect(x - 4, y - 2, 3, 2, INK); f.rect(x + 1, y - 2, 3, 2, INK); f.eye(x - 3, y - 2, eye); f.eye(x + 2, y - 2, eye);
  f.dot(x - 2, y + 3, INK); f.dot(x + 1, y + 3, INK); f.row(x - 1, y + 5, 2, BRASS[3]);
};

function toad(f: Figure, step: number, breath: number) {
  const skin = ramp("182410 3c5a20 648a30 90b448 c4d888");
  const y = FOOT - 9 - (step % 2) * 2;
  f.limb(CX + 9, y + 3, CX + 12, y + 6, 4, 3, skin, { bias: -0.2 }).ball(CX + 11, FOOT - 1.4, 5, 1.8, skin, { bias: -0.1 });
  f.ball(CX + 1, y, 13, 8.4 + breath * 0.6, skin);
  f.ball(CX - 6, y + 3.6, 7, 4.6 + breath * 0.6, ramp("4c4418 948444 ccb868 e8dc98 fcf8d0"), { bias: -0.05 });
  f.limb(CX - 7, y + 5, CX - 9, FOOT - 1.6, 2.2, 1.7, skin).ball(CX - 10.6, FOOT - 1, 3, 1.4, skin);
  f.row(CX - 13, y + 1, 12, skin[0]); f.row(CX - 12, y + 2, 9, skin[1]);
  for (const [x, yy, r] of [[2, -6, 1.6], [7, -4, 1.9], [10, 0, 1.4], [4, -1, 1.3], [8, 3, 1.4]]) f.ball(CX + x, y + yy, r, r, skin, { bias: 0.2 });
  for (const x of [-9, -3]) { f.ball(CX + x, y - 6, 3, 3, skin, { bias: 0.1 }); f.eye(CX + x - 1.6, y - 7, 0xffc030, 2, 2); f.dot(CX + x - 1, y - 6, INK); }
}

function mushroom(f: Figure, step: number, breath: number) {
  const cap = ramp("101c40 243c74 3c64a8 6890cc a8c8ec");
  const lift = step % 2;
  for (const k of [-1, 1]) f.ball(CX + k * 3.4, FOOT - 1.6 - ((step === 1) === k > 0 && step ? 1.6 : 0), 2.8, 1.9, LEATHER);
  const y = FOOT - 9 - lift + breath * 0.6;
  f.ball(CX, y + 1, 6.4, 7.4, BONE, { bias: -0.02 });
  f.limb(CX - 6, y + 1, CX - 9, y + 4, 1.4, 1.1, BONE).limb(CX + 6, y + 1, CX + 9, y + 4, 1.4, 1.1, BONE, { bias: -0.15 });
  f.rect(CX - 4, y, 3, 2, INK); f.rect(CX + 1, y, 3, 2, INK); f.eye(CX - 3, y, 0xf04838); f.eye(CX + 2, y, 0xf04838);
  f.limb(CX - 4.6, y - 1.6, CX - 1, y - 0.4, 0.6, 0.6, BONE, { bias: -0.6, seam: false }).limb(CX + 4.6, y - 1.6, CX + 1, y - 0.4, 0.6, 0.6, BONE, { bias: -0.6, seam: false });
  f.row(CX - 3, y + 4, 6, INK); f.dot(CX - 2, y + 4, BONE[4]); f.dot(CX + 1, y + 4, BONE[4]);
  f.ball(CX, y - 5.4, 13, 3, BONE, { bias: -0.5 });
  f.ball(CX, y - 6.6, 13.4, 10, cap, { clip: (_x, yy) => yy < y - 4.4 });
  for (const [x, yy, r] of [[-7, -9, 2.2], [1, -13, 2.4], [7, -8.6, 2], [-2, -7.6, 1.3]]) f.ball(CX + x, y + yy, r, r * 0.8, ICE, { bias: 0.1 });
}

const bat = (f: Figure, step: number, breath: number) => {
  const skin = ramp("120c1c 30244a 503e74 7862a0 ac98cc");
  const up = breath || step % 2 ? -3 : 4;
  const y = FOOT - 16 - (up > 0 ? 0 : 2);
  wings(f, CX, y, 17, 13, skin, up);
  f.limb(CX - 1.4, y + 6, CX - 2, y + 9.6, 0.8, 0.5, skin).limb(CX + 1.4, y + 6, CX + 2, y + 9.6, 0.8, 0.5, skin);
  f.ball(CX, y + 2, 4.6, 5.6, skin, { bias: 0.02 }); f.ball(CX, y + 3.6, 2.6, 3, skin, { bias: 0.25, seam: false });
  f.limb(CX - 3, y - 5, CX - 5, y - 11, 1.8, 0.4, skin).limb(CX + 3, y - 5, CX + 5, y - 11, 1.8, 0.4, skin, { bias: -0.15 });
  f.ball(CX, y - 3.6, 4.8, 4.2, skin, { bias: 0.1 });
  f.eye(CX - 3, y - 4, 0xff4030, 2); f.eye(CX + 1, y - 4, 0xff4030, 2);
  f.row(CX - 2, y - 1, 4, INK); f.dot(CX - 2, y, 0xf8f0e0); f.dot(CX + 1, y, 0xf8f0e0);
};

function raptor(f: Figure, step: number, breath: number) {
  const skin = ramp("0c2024 1c4c4c 307c74 58a898 a4d8bc");
  const s = step === 1 ? 1 : step === 3 ? -1 : 0;
  const y = FOOT - 12 - (step % 2) + breath * 0.5;
  f.limb(CX + 6, y, CX + 14, y - 3, 3.4, 2, skin).limb(CX + 14, y - 3, CX + 22, y + 1, 2, 0.5, skin);
  for (const [k, far] of [[1, true], [-1, false]] as const) { const o = { bias: far ? -0.4 : 0 }; f.limb(CX + 3 + (far ? 1 : 0), y + 2, CX + 5 - k * s * 2, y + 6.6, 3, 1.7, skin, o).limb(CX + 5 - k * s * 2, y + 6.6, CX + 1 - k * s * 3, FOOT - 1.6, 1.6, 1.1, skin, o).ball(CX - 0.6 - k * s * 3, FOOT - 1, 2.8, 1.2, skin, o); }
  f.ball(CX + 1, y, 8, 5.2, skin); f.limb(CX - 4, y + 2.4, CX + 4, y + 3.4, 2, 1.6, ramp("4c4c24 8c8c4c c0bc78 e0dcA4 f8f8d8"), { seam: false });
  f.limb(CX - 4, y - 1, CX - 9, y - 9, 3.4, 2.6, skin); f.limb(CX - 4, y + 2, CX - 8, y + 5, 1.1, 0.7, skin);
  f.ball(CX - 10, y - 11, 4, 3.3, skin, { bias: 0.08 }).limb(CX - 11, y - 10, CX - 18, y - 9, 2.4, 1.5, skin, { bias: 0.04 });
  f.row(CX - 18, y - 8, 8, INK); for (const x of [-17, -15, -13]) f.dot(CX + x, y - 8, 0xf4f0dc);
  f.eye(CX - 11, y - 12, 0xffd030, 2); f.dot(CX - 10, y - 12, INK);
  for (const [x, yy] of [[-7, -14], [-5, -9], [-1, -6], [4, -6], [9, -5], [14, -6]]) f.limb(CX + x, y + yy + 1.6, CX + x + 1.6, y + yy - 1.8, 1.2, 0.3, ramp("1c3010 3c6420 6c9c34 a0c858 d8f098"));
}

function mummy(f: Figure, step: number, breath: number) {
  const wrap = ramp("30281c 74664a ac9a72 d4c69c f4ecd0");
  const lines = (x0: number, x1: number, y0: number, y1: number) => { for (let y = y0; y < y1; y += 2) for (let x = x0; x < x1; x += 1) if (wrap.indexOf(f.at(Math.round(x), Math.round(y + ((x - x0) >> 2)))) > 1) f.dot(x, y + ((x - x0) >> 2), wrap[1]); };
  biped(f, { cx: CX, foot: FOOT, leg: 8, body: 11, w: 7, skin: wrap, armR: 2.4, reach: 3, low: 4, head: (x, y) => {
    lines(CX - 7, CX + 7, y + 1, FOOT - 8); lines(CX - 6, CX + 7, FOOT - 7, FOOT - 1);
    f.limb(x + 9, y + 9, x + 12, y + 14, 0.8, 0.5, wrap).limb(x - 9, y + 9, x - 11, y + 15, 0.8, 0.5, wrap);
    f.ball(x, y - 4, 5.8, 5.8, wrap, { bias: 0.05 }); lines(CX - 5, CX + 6, y - 8, y + 1);
    f.rect(x - 4, y - 5, 8, 3, 0x1c1410); f.eye(x - 3, y - 4, 0x50e8d8, 2); f.eye(x + 1, y - 4, 0x50e8d8, 2);
    crown(f, x, y - 10, 5, BRASS, 0x38c8b8);
    f.flat([[x - 5, y + 1], [x + 5, y + 1], [x + 3, y + 5], [x - 3, y + 5]], BRASS); f.dot(x, y + 3, 0x38c8b8);
  } }, step, breath);
}

function lantern(f: Figure, grand: boolean, step: number, breath: number) {
  const metal = grand ? BRASS : IRON;
  const light = grand ? ramp("2c1050 5c2ca0 9858e0 c8a0ff f8ecff") : EMBER;
  const y = FOOT - (grand ? 20 : 18) - (step % 2 ? 1.5 : 0) + breath;
  const r = grand ? 7 : 6;
  for (let i = 0; i < 5; i += 1) f.limb(CX - 6 + i * 3, y + 7, CX - 8 + i * 4 + (breath ? 1 : -1) * (i % 2 ? 1 : -1), y + 13 + (i % 2) * 2.6, 0.9, 0.4, grand ? NIGHT : LEATHER);
  if (grand) for (const [x, yy] of [[-13, -5], [13, -5], [-13, 5], [13, 5]]) { f.limb(CX + x * 0.5, y + yy * 0.6, CX + x, y + yy - 3, 0.6, 0.6, metal); f.rect(CX + x - 2, y + yy - 2, 5, 5, metal[1]); f.rect(CX + x - 1, y + yy - 1, 3, 3, 0xffc040); f.dot(CX + x, y + yy, 0xfff8d0); }
  f.limb(CX, y - 11, CX, y - 15, 0.8, 0.8, metal); f.ball(CX, y - 15, 2.4, 2, metal); f.ball(CX, y - 15, 1, 0.9, HOLLOW, { seam: false });
  f.flat([[CX - r - 1.4, y - 6], [CX - 3, y - 11], [CX + 3, y - 11], [CX + r + 1.4, y - 6]], metal, { bias: 0.08 });
  f.rect(CX - r, y - 6, r * 2, 12, light[2]); f.ball(CX, y, r - 0.6, 6.4, light, { bias: 0.3, seam: false });
  // The flame is the face
  f.eye(CX - 4, y - 2, 0x20060c, 3, 2); f.eye(CX + 1, y - 2, 0x20060c, 3, 2); f.eyes.length = 0; f.eyes.push({ x: CX - 3, y: Math.round(y - 1), color: light[4] }, { x: CX + 2, y: Math.round(y - 1), color: light[4] });
  f.row(CX - 3, y + 2, 6, 0x20060c); f.row(CX - 2, y + 3, 4, 0x20060c); f.dot(CX - 2, y + 2, light[4]); f.dot(CX + 1, y + 2, light[4]);
  for (const x of [-r, -0.5, r - 1]) if (x !== -0.5 || grand) f.rect(CX + x, y - 6, x === -0.5 ? 1 : 1.4, x === -0.5 ? 3 : 12, metal[2]);
  f.rect(CX - r - 1, y + 5, r * 2 + 2, 3, metal[2]); f.row(CX - r - 1, y + 5, r * 2 + 2, metal[3]); f.row(CX - r - 1, y + 7, r * 2 + 2, metal[1]);
}

function scarab(f: Figure, step: number, breath: number) {
  const shell = ramp("24140c 5c3c20 94683a c89858 f4d898");
  const y = FOOT - 8 - (step % 2) * 0.8 + breath * 0.5;
  for (let i = 0; i < 3; i += 1) f.limb(CX - 6 + i * 6, y + 3, CX - 9 + i * 7 + ((i + step) % 2 && step ? 1.4 : 0), FOOT - 0.8, 1.4, 0.6, ramp("0c0808 201410 382418 543826 78543a"));
  f.ball(CX + 2, y - 1, 12, 7.6, shell); f.limb(CX - 5, y - 6, CX - 3, y + 5, 0.6, 0.6, shell, { bias: -0.9, seam: false }); f.limb(CX - 4, y - 1.6, CX + 13, y - 1, 0.5, 0.5, shell, { bias: -0.9, seam: false });
  f.ball(CX - 9, y, 5, 5, shell, { bias: -0.12 }); f.ball(CX - 13.4, y + 1.6, 3.4, 3, ramp("140c08 38241a 5c4028 846038 b48c58"));
  f.limb(CX - 14, y - 1, CX - 19, y - 7, 1.3, 0.4, shell, { bias: 0.1 }).limb(CX - 10, y - 5, CX - 13, y - 10, 1.2, 0.4, shell); f.limb(CX - 16, y + 3.4, CX - 18.6, y + 4.6, 0.8, 0.4, shell);
  f.eye(CX - 15, y + 1, 0x48e0c0); f.ball(CX + 2, y - 5, 2.6, 1.2, shell, { bias: 0.5, seam: false }); f.dot(CX + 6, y + 2, 0x48c0a0); f.dot(CX + 1, y + 3, 0x48c0a0);
}

function harpy(f: Figure, step: number, breath: number) {
  const plume = ramp("34140c 743018 b45c28 e09448 fcd090");
  const up = breath || step % 2 ? -2 : 5;
  const y = FOOT - 20 + (up > 0 ? 1 : -1);
  for (const k of [-1, 1]) { const bias = k > 0 ? -0.15 : 0.03; for (let i = 0; i < 6; i += 1) f.limb(CX + k * (4 + i * 1.6), y + 2 - i * 0.6, CX + k * (9 + i * 2), y + 12 - i * 2.4 - up * (0.4 + i * 0.12), 2, 0.7, i % 2 ? plume : LEATHER, { bias }); f.limb(CX + k * 3, y + 1, CX + k * 12, y - 4 - up * 0.8, 2.6, 1.8, plume, { bias: bias + 0.08 }).limb(CX + k * 12, y - 4 - up * 0.8, CX + k * 19, y - 5 - up * 1.5, 1.8, 0.4, plume, { bias: bias + 0.08 }); }
  for (const k of [-1, 1]) { f.limb(CX + k * 2.4, y + 9, CX + k * 3.4, FOOT - 4, 2, 1, plume); for (const d of [-2, 0, 2]) f.limb(CX + k * 3.4, FOOT - 4, CX + k * 3.4 + d, FOOT - 1, 0.7, 0.4, BRASS); }
  f.ball(CX, y + 5, 4.8, 6.4, FLESH, { bias: -0.02 }); f.ball(CX - 1.9, y + 3.4, 2.4, 2, plume).ball(CX + 1.9, y + 3.4, 2.4, 2, plume, { bias: -0.1 }); f.ball(CX, y + 9.4, 4.6, 3.4, plume);
  f.limb(CX - 4, y - 5, CX - 6, y + 3, 2.4, 0.8, ramp("20100c 44241a 6c3c26 985a38 c88858")).limb(CX + 4, y - 5, CX + 6, y + 3, 2.4, 0.8, ramp("20100c 44241a 6c3c26 985a38 c88858"));
  f.ball(CX, y - 3.6, 4.6, 4.8, FLESH, { bias: 0.35 }); f.ball(CX, y - 7, 5, 3, ramp("20100c 44241a 6c3c26 985a38 c88858"), { clip: (_x, yy) => yy < y - 5.4 });
  f.limb(CX - 1, y - 9, CX - 3, y - 13, 1, 0.4, plume).limb(CX + 1, y - 9, CX + 3, y - 13, 1, 0.4, plume);
  f.rect(CX - 3, y - 4, 2, 2, INK); f.rect(CX + 1, y - 4, 2, 2, INK); f.eye(CX - 3, y - 4, 0xffe050); f.eye(CX + 2, y - 4, 0xffe050); f.row(CX - 1, y, 3, 0x7c2820);
}

const cracks = (f: Figure, lines: readonly (readonly [number, number, number, number])[], tones: Ramp) => { for (const [x0, y0, x1, y1] of lines) f.limb(x0, y0, x1, y1, 0.9, 0.5, tones, { bias: 0.3, seam: false }); };
function golem(f: Figure, stone: Ramp, glow: Ramp, big: number, step: number, breath: number, lava = false) {
  const s = step === 1 ? 1 : step === 3 ? -1 : 0;
  const y = FOOT - 19 * big - (step % 2) + breath;
  for (const k of [-1, 1]) f.flat([[CX + k * 1.6, FOOT - 9 * big], [CX + k * 8 * big, FOOT - 9 * big], [CX + k * 9.4 * big, FOOT - (k * s > 0 ? 2 : 0)], [CX + k * 1.4, FOOT - (k * s > 0 ? 2 : 0)]], stone, { bias: k > 0 ? -0.35 : -0.02 });
  f.flat([[CX - 10 * big, y + 1], [CX - 5 * big, y - 4 * big], [CX + 6 * big, y - 4 * big], [CX + 10.6 * big, y + 2], [CX + 8 * big, y + 12 * big], [CX - 8 * big, y + 12 * big]], stone, { bias: 0.04 });
  f.flat([[CX + 1, y - 3.6 * big], [CX + 6 * big, y - 4 * big], [CX + 10.6 * big, y + 2], [CX + 8 * big, y + 12 * big], [CX + 2, y + 12 * big]], stone, { bias: -0.42, seam: false });
  for (const k of [-1, 1]) {
    const o = { bias: k > 0 ? -0.2 : 0.06 };
    f.flat([[CX + k * 7 * big, y - 4 * big], [CX + k * 13 * big, y - 3 * big], [CX + k * 15.6 * big, y + 3 * big], [CX + k * 10 * big, y + 5 * big]], stone, o);
    f.flat([[CX + k * 10.6 * big, y + 4 * big], [CX + k * 15.6 * big, y + 3 * big], [CX + k * 16.4 * big, y + 11 * big], [CX + k * 11 * big, y + 11 * big]], stone, o);
    f.ball(CX + k * 13.6 * big, y + 13 * big, 3.6 * big, 3 * big, lava ? glow : stone, { bias: k > 0 ? -0.1 : 0.1 });
  }
  f.flat([[CX - 4.4 * big, y - 2 * big], [CX - 4 * big, y - 8 * big], [CX + 4 * big, y - 8.6 * big], [CX + 4.6 * big, y - 2 * big]], stone, { bias: 0.12 });
  f.rect(CX - 3 * big, y - 6 * big, 6 * big, 2, INK); f.eye(CX - 2.4 * big, y - 6 * big, glow[3], 2); f.eye(CX + 0.8 * big, y - 6 * big, glow[3], 2);
  for (let i = 0; i < 12; i += 1) { const [x, yy] = [CX - 8 * big + rand(i, 3) * 16 * big, y - 2 + rand(3, i) * 13 * big]; if (stone.includes(f.at(Math.round(x), Math.round(yy)))) f.dot(x, yy, stone[i % 2 ? 1 : 3]); }
  cracks(f, lava ? [[CX - 5, y - 1, CX - 2, y + 4], [CX - 2, y + 4, CX - 6, y + 9], [CX + 3, y, CX + 5, y + 6], [CX + 5, y + 6, CX + 1, y + 10], [CX - 12 * big, y - 1, CX - 13 * big, y + 4], [CX + 12 * big, y, CX + 13 * big, y + 6], [CX - 5, FOOT - 7, CX - 6, FOOT - 3]] : [[CX - 3, y + 1, CX, y + 5], [CX, y + 5, CX - 1, y + 8]], glow);
}

function vampire(f: Figure, step: number, breath: number) {
  const velvet = ramp("240810 5c1020 98202c cc4444 f08c78");
  biped(f, { cx: CX, foot: FOOT, leg: 8, body: 11, w: 5.4, skin: PALLID, pants: CLOTH_BLACK, boots: CLOTH_BLACK, sleeve: CLOTH_BLACK, glove: LINEN, chest: CLOTH_BLACK, armR: 1.8, reach: 2.4, low: 3,
    behind: () => f.flat([[CX - 6, FOOT - 22 + breath], [CX + 6, FOOT - 22 + breath], [CX + 13, FOOT - 8], [CX + 11, FOOT - 3], [CX + 5, FOOT - 5], [CX - 5, FOOT - 5], [CX - 11, FOOT - 3], [CX - 13, FOOT - 8]], velvet, { bias: -0.12 }),
    clothes: (top, waist) => { f.flat([[CX - 2, top], [CX + 2, top], [CX, waist - 3]], LINEN, { bias: 0.1 }); f.rect(CX - 1, top + 2, 2, 5, velvet[2]); f.row(CX - 5, waist - 1, 10, BRASS[2]); },
    head: (x, y) => { const skin = ramp("4c4450 988c94 d0c4c0 ece4dc ffffff"); f.flat([[x - 8, y + 3], [x - 7, y - 5], [x - 2, y + 2]], velvet, { bias: 0.05 }).flat([[x + 8, y + 3], [x + 7, y - 5], [x + 2, y + 2]], velvet, { bias: -0.2 }); f.ball(x, y - 4, 4.4, 5.2, skin, { bias: 0.08 }); f.ball(x, y - 7, 5, 4, CLOTH_BLACK, { clip: (xx, yy) => yy < y - 6 + (Math.abs(xx + 0.5 - x) < 1 ? 2 : 0) }); f.eye(x - 3, y - 4, 0xff3038, 2); f.eye(x + 1, y - 4, 0xff3038, 2); f.row(x - 2, y - 1, 4, 0x701820); f.dot(x - 2, y, 0xffffff); f.dot(x + 1, y, 0xffffff); } }, step, breath);
}

const flameMane = (f: Figure, points: readonly (readonly [number, number, number])[], tones: Ramp, lift: number) => { for (const [x, y, r] of points) f.limb(x, y, x + 2, y - r * 2.4 - lift, r, 0.3, tones, { bias: 0.1 }); };
function newt(f: Figure, step: number, breath: number) {
  const skin = ramp("140c10 30202a 4c3440 705060 a07c80");
  const y = FOOT - 6;
  const s = step ? (step % 2 ? 1 : -1) : 0;
  f.limb(CX + 7, y, CX + 15, y - 1, 3, 2, skin).limb(CX + 15, y - 1, CX + 20, y - 7, 2, 0.4, skin);
  flameMane(f, [[CX - 4, y - 4, 1.9], [CX + 1, y - 4.4, 2.2], [CX + 6, y - 3, 1.9], [CX + 11, y - 2, 1.6], [CX + 18, y - 5, 1.5]], EMBER, breath);
  for (const [x, k] of [[-5, 1], [6, -1]]) f.limb(CX + x, y + 1, CX + x - 2 + k * s, FOOT - 1.6, 1.8, 1.2, skin).ball(CX + x - 3 + k * s, FOOT - 1, 2.4, 1.1, skin);
  f.limb(CX - 7, y, CX + 8, y, 4.2, 3.6, skin); f.limb(CX - 7, y + 2.4, CX + 7, y + 2.4, 1.7, 1.3, EMBER, { bias: -0.05, seam: false });
  f.ball(CX - 12, y - 2.4 + breath * 0.5, 4.8, 3.8, skin, { bias: 0.05 }).limb(CX - 13, y - 1.6, CX - 18, y - 1, 2.8, 2, skin);
  f.row(CX - 19, y + 1, 9, EMBER[3]); f.eye(CX - 14, y - 4, 0xffd848, 2); f.dot(CX - 13, y - 4, INK);
  sparks(f, [[CX - 9, y - 4], [CX - 2, y - 1], [CX + 3, y], [CX + 8, y - 1], [CX + 13, y - 1]], EMBER[3]);
}

function bones(f: Figure, bone: Ramp, eye: number, step: number, breath: number, burning = false) {
  const s = step === 1 ? 1 : step === 3 ? -1 : 0;
  const y = FOOT - 19 - (step % 2) + breath;
  for (const k of [-1, 1]) { const l = k * s > 0 ? 2 : 0; f.limb(CX + k * 2, y + 11, CX + k * 3.4, y + 14.6, 1.1, 1, bone).limb(CX + k * 3.4, y + 14.6, CX + k * 3.2, FOOT - 2 - l, 1, 0.9, bone).ball(CX + k * 4, FOOT - 1 - l, 2.3, 1.1, bone); }
  f.limb(CX, y + 1, CX, y + 10, 1.2, 1.2, bone); f.ball(CX, y + 10.4, 4, 2, bone);
  f.ball(CX, y + 3.6, 5.6, 4.8, burning ? EMBER : HOLLOW, { bias: burning ? 0.1 : 0 });
  for (const yy of [0.4, 2.8, 5.2]) for (const k of [-1, 1]) f.limb(CX + k * 0.6, y + yy, CX + k * 5, y + yy + 1.2, 0.8, 0.7, bone, { bias: k > 0 ? 0 : 0.15 });
  const [hx, hy] = [CX + 9, y + 9 - (s > 0 ? 1 : 0)];
  blade(f, hx, hy, 17, burning ? ramp("1c1418 4c3438 7c5850 b0846c e8c09c") : STEEL, 0.16, IRON);
  for (const k of [-1, 1]) f.limb(CX + k * 5, y + 0.6, CX + k * 7.4, y + 5, 1.3, 1, bone).limb(CX + k * 7.4, y + 5, CX + k * 9, y + 9, 1, 0.9, bone).ball(CX + k * 9, y + 9.6, 1.4, 1.3, bone);
  if (!burning) { f.flat([[CX - 13, y + 4], [CX - 6, y + 4], [CX - 6, y + 9], [CX - 9.6, y + 13], [CX - 13, y + 9]], WOOD); f.ball(CX - 9.6, y + 8, 1.6, 1.6, IRON, { bias: 0.2 }); }
  if (burning) flameMane(f, [[CX - 3.4, y - 9, 1.9], [CX, y - 10, 2.2], [CX + 3.4, y - 9, 1.9]], EMBER, 1 + breath);
  skull(f, CX, y - 5.4, 5, bone, eye);
}

function flameHound(f: Figure, step: number, breath: number) {
  const coat = ramp("121116 2c2a34 484654 706e7c a4a0a8");
  const at = hound(f, CX + 3, FOOT, { coat, eye: 0xffb030, tail: "thin", snout: 6 }, step, breath);
  flameMane(f, [[at.hx + 4, at.hy - 1, 1.8], [at.hx + 7, at.back + 3, 2], [at.hx + 11, at.back + 2, 1.9], [at.hx + 16, at.back + 2, 1.8], [at.hx + 21, at.back + 3, 1.6]], EMBER, breath);
  cracks(f, [[CX - 3, FOOT - 13, CX, FOOT - 9], [CX + 5, FOOT - 12, CX + 7, FOOT - 9], [CX + 10, FOOT - 11, CX + 11, FOOT - 7]], EMBER);
}

function spider(f: Figure, body: Ramp, leg: Ramp, eye: number, step: number, breath: number, extra?: (y: number) => void) {
  const y = FOOT - 10 + breath * 0.6;
  legs(f, CX, y + 1, FOOT - 0.6, 17, 4, leg, step, 1.3, 9);
  f.ball(CX, y - 4.6, 8.4, 7.4, body); extra?.(y);
  f.ball(CX, y + 2.8, 5, 4.2, body, { bias: 0.08 });
  for (const [x, yy] of [[-3, 2], [2, 2], [-4, 0.6], [3, 0.6]]) f.eye(CX + x, y + yy, eye);
  f.limb(CX - 1.8, y + 5.6, CX - 2.4, y + 8, 0.9, 0.4, BONE).limb(CX + 1.8, y + 5.6, CX + 2.4, y + 8, 0.9, 0.4, BONE);
}

function hydra(f: Figure, step: number, breath: number) {
  const skin = ramp("0c1a30 20446c 3c74a0 74a8c8 c0e0ec");
  const y = FOOT - 8;
  f.limb(CX + 9, y + 1, CX + 18, y + 3, 4, 2.6, skin).limb(CX + 18, y + 3, CX + 25, y - 1, 2.4, 0.4, skin);
  for (const [x, k] of [[-7, 1], [7, -1]]) { const l = step && (step === 1) === k > 0 ? 1.4 : 0; f.limb(CX + x, y + 2, CX + x + (x > 0 ? 1 : -1), FOOT - 2 - l, 3.2, 2.4, skin).ball(CX + x - 0.6, FOOT - 1.2 - l, 3.4, 1.5, skin); }
  for (const [x0, x1, x2, ty, bias] of [[5, 11, 9, -20, -0.25], [-5, -12, -14, -16, 0.05], [0, -1, -4, -23, 0]] as const) {
    const [hx, hy] = [CX + x2, y + ty + breath * (x2 > 0 ? -1 : 1)];
    f.limb(CX + x0, y - 1, CX + x1, y - 9, 3.4, 2.6, skin, { bias }).limb(CX + x1, y - 9, hx + 1, hy + 2, 2.6, 2, skin, { bias });
    f.ball(hx, hy, 3.6, 2.9, skin, { bias: bias + 0.1 }).limb(hx - 1, hy + 0.6, hx - 6, hy + 1.6, 2.1, 1.2, skin, { bias: bias + 0.08 });
    f.row(hx - 6, hy + 3, 5, INK); f.dot(hx - 5, hy + 3, 0xffffff); f.dot(hx - 3, hy + 3, 0xffffff); f.eye(hx - 2, hy - 1, 0xffe060);
    f.limb(hx + 2, hy - 2, hx + 5, hy - 5, 1.1, 0.3, ICE);
  }
  f.ball(CX + 1, y, 11.4, 6.8, skin); f.limb(CX - 7, y + 3, CX + 7, y + 4, 2.4, 1.8, ICE, { bias: -0.05, seam: false });
  for (const x of [4, 9, 14]) f.limb(CX + x, y - 5 + (x - 4) * 0.4, CX + x + 2, y - 9 + (x - 4) * 0.5, 1.4, 0.3, ICE);
}

function eclipse(f: Figure, step: number, breath: number) {
  const gold = ramp("5c3008 b06c18 eca830 ffdc70 fffcd8");
  const y = FOOT - 27 + breath;
  for (let i = 0; i < 16; i += 1) { const a = (i / 16) * Math.PI * 2; f.limb(CX + Math.cos(a) * 7, y - 2 + Math.sin(a) * 7, CX + Math.cos(a) * (i % 2 ? 11 : 13), y - 2 + Math.sin(a) * (i % 2 ? 11 : 13), 1.4, 0.3, gold, { bias: 0.15 }); }
  f.flat([[CX - 9, y + 7], [CX + 9, y + 7], [CX + 18, FOOT - 1], [CX + 9, FOOT - 3], [CX, FOOT], [CX - 9, FOOT - 3], [CX - 18, FOOT - 1]], NIGHT, { bias: -0.14 });
  biped(f, { cx: CX, foot: FOOT, leg: 9, body: 13, w: 8.4, skin: NIGHT, pants: CLOTH_BLACK, chest: NIGHT, glove: EMBER, armR: 3, legR: 3.4, reach: 5, low: 1,
    clothes: (top, waist) => { f.rect(CX - 2, top + 2, 4, waist - top + 5, gold[2]); f.rect(CX - 2, top + 2, 1, waist - top + 5, gold[3]); for (const k of [-1, 1]) f.limb(CX + k * 3, top + 4, CX + k * 7, top + 7, 0.7, 0.7, gold, { seam: false }); f.ball(CX, waist - 1, 2.6, 2.4, gold, { bias: 0.15 }); f.ball(CX, waist - 1, 1.2, 1.1, HOLLOW, { seam: false }); },
    head: (x) => { for (const k of [-1, 1]) f.ball(x + k * 9, y + 8, 4.6, 3.4, gold, { bias: k > 0 ? -0.15 : 0.05 }); f.ball(x, y - 2, 7.6, 7.6, gold, { bias: 0.1 }); f.ball(x, y - 2, 6.2, 6.2, HOLLOW, { seam: false }); f.eye(x - 4, y - 3, 0xfff4c0, 3); f.eye(x + 1, y - 3, 0xfff4c0, 3); f.row(x - 2, y + 1, 5, gold[2]); } }, step, breath);
}

function imp(f: Figure, step: number, breath: number) {
  const skin = ramp("101c10 28482c 447048 6c9c5c a8c888");
  const bloom = ramp("240c38 502470 8444a8 b878d4 ecc0f8");
  biped(f, { cx: CX, foot: FOOT, leg: 5, body: 8, w: 4.8, skin, chest: skin, armR: 1.5, legR: 1.7, reach: 2.8, low: 1, held: (x, y) => { f.limb(x, y + 2, x + 2, y - 7, 0.8, 0.6, WOOD); f.limb(x + 2, y - 7, x + 5, y - 10, 1, 0.3, BONE); },
    clothes: (_t, waist) => f.flat([[CX - 5, waist - 1], [CX + 5, waist - 1], [CX + 4, waist + 3], [CX, waist + 2], [CX - 4, waist + 3]], ramp("1c2c0c 3c5818 608428 8cb044 c4dc80")),
    head: (x, y) => { for (let i = -3; i <= 3; i += 1) f.limb(x + i * 1.5, y - 7, x + i * 2.8, y - 13 + Math.abs(i) * 0.9, 1.3, 0.4, bloom, { bias: -i * 0.06 }); f.ball(x, y - 4, 5.6, 5, bloom, { bias: 0.02 }); for (const k of [-1, 1]) f.limb(x + k * 5, y - 3, x + k * 9, y - 5, 1.5, 0.3, bloom); f.rect(x - 4, y - 5, 3, 2, INK); f.rect(x + 1, y - 5, 3, 2, INK); f.eye(x - 3, y - 5, 0xd8ff50, 2); f.eye(x + 1, y - 5, 0xd8ff50, 2); f.row(x - 3, y - 2, 6, INK); for (const d of [-3, -1, 1]) f.dot(x + d, y - 2, 0xf4ffe0); } }, step, breath);
}

function crab(f: Figure, step: number, breath: number) {
  const shell = ramp("240a0c 641c1c a43430 d85c48 f8a080");
  const y = FOOT - 9 + breath * 0.6;
  legs(f, CX, y + 3, FOOT - 0.6, 15, 3, shell, step, 1.2, 3);
  for (const k of [-1, 1]) { const o = { bias: k > 0 ? -0.12 : 0.05 }; f.limb(CX + k * 8, y - 1, CX + k * 14, y - 5, 1.6, 1.6, shell, o); f.ball(CX + k * 15, y - 9 - (k > 0 ? breath : 0), 4.4, 4, shell, o); f.flat([[CX + k * 15, y - 8], [CX + k * 13, y - 15], [CX + k * 16.4, y - 14]], HOLLOW, { seam: false }); }
  f.ball(CX, y, 10.6, 6.4, shell); f.row(CX - 5, y - 4, 7, shell[4]); for (const x of [-6, -2, 3, 6]) f.dot(CX + x, y + 1 - Math.abs(x) * 0.2, shell[1]);
  for (const k of [-1, 1]) { f.limb(CX + k * 3, y - 5, CX + k * 3.6, y - 9, 0.8, 0.8, shell); f.ball(CX + k * 3.6, y - 10, 1.9, 1.9, BONE, { bias: 0.2 }); f.eye(CX + k * 3.6 - 0.6, y - 10, 0x201010); }
  f.eyes.forEach((eye) => { eye.color = 0xffb080; });
  f.row(CX - 3, y + 3, 6, INK); f.dot(CX - 2, y + 4, BONE[3]); f.dot(CX + 1, y + 4, BONE[3]);
}

function mole(f: Figure, step: number, breath: number) {
  const fur = ramp("140e10 342426 544040 7c6260 ac9488");
  const y = FOOT - 9 + breath * 0.5;
  for (let i = 0; i < 9; i += 1) f.ball(CX - 13 + i * 3.4, FOOT - 1.6 + (i % 2) * 0.6, 2.2 + rand(i, 2) * 1.2, 1.8, ROCK, { bias: rand(i, 4) * 0.3 - 0.1 });
  f.ball(CX + 3, y, 12, 8.6, fur, { clip: (_x, yy) => yy < FOOT - 1 });
  f.ball(CX - 8, y + 2, 6, 5.6, fur, { bias: 0.03 }); f.limb(CX - 10, y + 3, CX - 17, y + 4, 3.2, 1.8, fur, { bias: 0.05 }); f.ball(CX - 18.4, y + 3.6, 2, 1.8, ramp("5c2430 a04c58 d88088 f4b0a8 ffdcd0"));
  f.eye(CX - 11, y - 1, 0xffd850); for (const x of [-15, -14]) f.dot(CX + x, y + 6, BONE[4]);
  for (const x of [0, 5, 10]) f.limb(CX + x, y - 5, CX + x + 3, y - 4, 0.6, 0.4, fur, { bias: 0.4, seam: false });
  const dig = step % 2 ? 2 : 0;
  f.limb(CX - 5, y + 4, CX - 9, FOOT - 4 - dig, 2.6, 2.6, fur); for (const d of [-3, -1, 1]) f.limb(CX - 9 + d, FOOT - 3 - dig, CX - 11.4 + d * 1.5, FOOT - 0.6 - dig, 0.9, 0.4, BONE);
}

function candle(f: Figure, step: number, breath: number) {
  const wax = ramp("302c28 7c7468 b8b09c dcd8c4 fcfcf0");
  const flame = ramp("0c4848 1c8c80 40d0b4 98f4d8 f0fff8");
  const y = FOOT - 14 - (step % 2) + breath;
  f.flat([[CX - 6, y - 4], [CX + 6, y - 4], [CX + 6.6, y + 6], [CX + 4, y + 9], [CX + 2.4, y + 13], [CX, y + 9], [CX - 2, y + 14], [CX - 4.6, y + 9], [CX - 6.6, y + 7]], wax, { bias: 0.02 });
  f.flat([[CX + 1, y - 4], [CX + 6, y - 4], [CX + 6.6, y + 6], [CX + 2, y + 8]], wax, { bias: -0.35, seam: false });
  f.ball(CX, y - 4, 6, 2.2, wax, { bias: 0.3 }); for (const [x, l] of [[-5, 5], [-2, 3], [3, 6]]) f.limb(CX + x, y - 3, CX + x, y - 3 + l, 1.1, 1.2, wax, { bias: 0.25 });
  f.limb(CX, y - 5, CX, y - 8, 0.6, 0.6, IRON); f.limb(CX, y - 9, CX + (breath ? 1 : -1), y - 17, 3, 0.4, flame, { bias: 0.15 }); f.limb(CX, y - 8.6, CX, y - 12, 1.5, 0.4, flame, { bias: 0.7, seam: false });
  f.rect(CX - 4, y + 1, 3, 3, INK); f.rect(CX + 1, y + 1, 3, 3, INK); f.eye(CX - 3, y + 2, flame[3]); f.eye(CX + 2, y + 2, flame[3]); f.ball(CX, y + 6, 1.4, 1.7, HOLLOW, { seam: false });
}

function moth(f: Figure, wing: Ramp, spot: Ramp, step: number, breath: number, sun = false) {
  const up = breath || step % 2 ? -1.5 : 2.5;
  const y = FOOT - 18 + (up > 0 ? 0 : -1);
  for (const k of [-1, 1]) {
    const o = { bias: k > 0 ? -0.12 : 0.03 };
    f.ball(CX + k * 8, y + 7, 6, 5.4, wing, { ...o, bias: o.bias - 0.14, turn: k * 0.5 }); f.ball(CX + k * 10, y - 2 - up * 0.7, 8.4, 6.4, wing, { ...o, turn: -k * 0.42 });
    f.ball(CX + k * 11, y - 3 - up * 0.7, 3.4, 3, spot, { bias: 0.05 }); f.ball(CX + k * 11, y - 3 - up * 0.7, 1.4, 1.3, sun ? EMBER : HOLLOW, { bias: 0.5, seam: false }); f.ball(CX + k * 8.6, y + 8, 2.2, 1.9, spot, { bias: 0.05 });
    for (const [x, yy] of [[4, -1], [6, 3], [15, 1], [6, 11]]) f.dot(CX + k * x, y + yy, wing[1]);
    if (sun) for (const [x, yy, tx, ty] of [[16, -8, 20, -11], [18, -2, 22, -2], [12, 11, 15, 15], [7, 13, 8, 17]]) f.limb(CX + k * x, y + yy - up * 0.6, CX + k * tx, y + ty - up * 0.6, 1.2, 0.3, EMBER, { bias: 0.2 });
    f.limb(CX + k * 1.4, y - 6, CX + k * 5, y - 12, 0.6, 0.4, BONE).limb(CX + k * 5, y - 12, CX + k * 7, y - 11, 0.6, 0.6, BONE);
  }
  const fur = sun ? ramp("301808 6c3c18 a86c30 dca45c fce0b0") : ramp("1c100c 48281c 744630 a06c4c cca080");
  f.limb(CX, y + 1, CX, y + 11, 3, 1.4, fur); for (const yy of [4, 7, 10]) f.row(CX - 2, y + yy, 4, fur[1]);
  f.ball(CX, y - 1, 3.8, 3.4, fur, { bias: 0.15 }); f.ball(CX, y - 4.6, 3, 2.7, fur, { bias: 0.08 }); f.eye(CX - 3, y - 5, sun ? 0xffffff : 0x80f0d0, 2, 2); f.eye(CX + 1, y - 5, sun ? 0xffffff : 0x80f0d0, 2, 2);
}

function drummer(f: Figure, step: number, breath: number) {
  const beat = breath || step % 2;
  biped(f, { cx: CX, foot: FOOT, leg: 6, body: 9, w: 6, skin: GOBLIN, pants: LEATHER, boots: LEATHER, armR: 1.8, reach: 4, low: beat ? 8 : 6, held: (x, y) => { f.limb(x, y, x - 4, y - 5, 0.8, 0.8, WOOD).ball(x - 4.6, y - 5.4, 1.4, 1.4, LINEN); }, other: (x, y) => { f.limb(x, y, x + 4, y - 5, 0.8, 0.8, WOOD).ball(x + 4.6, y - 5.4, 1.4, 1.4, LINEN); }, head: (x, y) => goblinFace(f, x, y - 4, GOBLIN) }, step, 0);
  const y = FOOT - 10;
  f.rect(CX - 8, y - 2, 16, 9, RED[2]); f.rect(CX - 8, y - 2, 4, 9, RED[3]); f.rect(CX + 4, y - 2, 4, 9, RED[1]); f.ball(CX, y + 7, 8, 2, RED, { bias: -0.2 }); f.ball(CX, y - 2, 8, 2.4, LINEN, { bias: 0.3 });
  for (let i = 0; i < 5; i += 1) { f.limb(CX - 7 + i * 3.4, y, CX - 5.4 + i * 3.4, y + 6, 0.5, 0.5, LINEN, { seam: false }); } f.row(CX - 8, y, 16, BRASS[2]); f.row(CX - 8, y + 6, 16, BRASS[2]);
}

function keg(f: Figure, step: number, breath: number) {
  const y = FOOT - 11 - (step % 2) + breath * 0.5;
  for (const k of [-1, 1]) { f.limb(CX + k * 4, y + 7, CX + k * 5, FOOT - 2, 1.8, 1.6, GOBLIN).ball(CX + k * 5.8, FOOT - 1.2, 3, 1.5, LEATHER); f.limb(CX + k * 8, y, CX + k * 12, y + 5, 1.8, 1.5, GOBLIN, { bias: k > 0 ? -0.15 : 0.05 }).ball(CX + k * 12, y + 6, 2, 1.8, GOBLIN); }
  f.ball(CX, y - 1, 9.4, 11, WOOD, { clip: (_x, yy) => yy > y - 10 && yy < y + 9 }); for (const x of [-5, -1, 3, 6]) f.rect(CX + x, y - 8, 1, 16, WOOD[1]);
  f.ball(CX, y - 9, 6.6, 2, WOOD, { bias: 0.3 }); for (const yy of [-7, 5]) { f.rect(CX - 8.6, y + yy, 17, 2, IRON[2]); f.row(CX - 8, y + yy, 9, IRON[4]); }
  f.rect(CX - 5, y - 3, 4, 3, INK); f.rect(CX + 1, y - 3, 4, 3, INK); f.eye(CX - 4, y - 2, 0xff5030, 2); f.eye(CX + 2, y - 2, 0xff5030, 2);
  f.flat([[CX - 5, y + 1], [CX + 5, y + 1], [CX + 3, y + 4], [CX - 3, y + 4]], HOLLOW, { seam: false }); for (const x of [-4, -2, 0, 2]) f.dot(CX + x, y + 1, 0xf4ecd0);
  f.limb(CX, y - 10, CX + 3, y - 14, 0.7, 0.7, LINEN); f.limb(CX + 3, y - 14, CX + 3 + (breath ? 1 : -1), y - 19, 1.9, 0.3, EMBER, { bias: 0.2 }); f.dot(CX + 5, y - 18, 0xffe060);
}

function ray(f: Figure, step: number, breath: number) {
  const skin = ramp("302010 74542c b08848 d8b870 f8e8b8");
  const y = FOOT - 9 + (breath ? -1 : 0);
  const wave = breath || step % 2 ? 2 : -1;
  f.ball(CX + 1, FOOT - 1.4, 15, 1.7, ramp("3c2810 6c4c28 94703c b8945c dcc08c"), { bias: -0.1 });
  f.limb(CX + 12, y, CX + 20, y + 1 - wave, 1.6, 1, skin).limb(CX + 20, y + 1 - wave, CX + 27, y - 4, 1, 0.3, skin); f.limb(CX + 25, y - 3, CX + 27, y - 7, 0.8, 0.3, BONE);
  f.flat([[CX - 16, y], [CX - 6, y - 5], [CX + 2, y - 9 - wave], [CX + 12, y - 1], [CX + 3, y + 5 + wave], [CX - 6, y + 4]], skin, { bias: 0.02 }); f.flat([[CX - 6, y + 1], [CX + 11, y], [CX + 3, y + 5 + wave], [CX - 6, y + 4]], skin, { bias: -0.36, seam: false });
  f.ball(CX - 4, y - 1, 9, 4.2, skin, { bias: 0.1, seam: false }); for (const [x, yy] of [[-2, -4], [3, -5], [2, -1], [7, -2], [-6, 0]]) f.dot(CX + x, y + yy, BONE[4]);
  f.eye(CX - 10, y - 2, 0x40d8c0, 2); f.row(CX - 14, y + 2, 6, INK); f.dot(CX - 13, y + 2, BONE[4]); f.dot(CX - 11, y + 2, BONE[4]);
}

function choir(f: Figure, step: number, breath: number) {
  const flesh = ramp("1c1c24 484854 747684 a4a6ac d4d4d0");
  const y = FOOT - 13 + breath * 0.6;
  for (let i = 0; i < 6; i += 1) f.limb(CX - 9 + i * 3.6, y + 8, CX - 11 + i * 4.4 + (step % 2 ? (i % 2 ? 1 : -1) : 0), FOOT - 0.6, 1.8, 0.7, ramp("1c1028 442c5c 6c4c88 9878b0 c8b0d8"));
  f.ball(CX, y - 1, 12.4, 11.4, flesh);
  for (const [x, yy, w, open] of [[-6, -7, 4, 1.2], [5, -8, 4, 1.6], [0, -1, 6, 2.2], [-7, 4, 3.4, 1.3], [6, 5, 4, 1.6]] as const) {
    const o = open + (breath ? 0.6 : 0);
    f.ball(CX + x, y + yy, w, o + 0.9, ramp("2c0810 641820 a03038 c85850 e88c78")); f.ball(CX + x, y + yy, w - 0.8, o, HOLLOW, { seam: false });
    for (let i = -w + 1; i < w; i += 1.6) { f.dot(CX + x + i, y + yy - o * 0.6, 0xfcf4e0); f.dot(CX + x + i + 0.6, y + yy + o * 0.6, 0xe0d4b8); }
  }
  f.eye(CX - 1, y - 11, 0xff5060, 2); f.eye(CX - 11, y - 1, 0xff5060); f.eye(CX + 10, y - 2, 0xff5060); f.eye(CX, y + 9, 0xff5060);
}

function ogre(f: Figure, step: number, breath: number) {
  const skin = ramp("18181c 3c3e44 646870 94989c c8c8c0");
  biped(f, { cx: CX, foot: FOOT, leg: 7, body: 14, w: 10, skin, pants: LEATHER, armR: 3.4, legR: 3.8, reach: 3.6, low: 1, held: (x, y) => club(f, x, y, 15), clothes: (top, waist) => { f.ball(CX - 4, top + 5, 4.6, 3.6, skin, { bias: 0.08 }).ball(CX + 4, top + 5, 4.6, 3.6, skin, { bias: -0.08 }); f.ball(CX, waist - 3, 7.4, 4, skin, { bias: 0.1 }); f.dot(CX, waist - 2, skin[0]); f.rect(CX - 9, waist, 18, 3, LEATHER[2]); f.row(CX - 9, waist, 18, BRASS[2]); f.flat([[CX - 9, waist + 2], [CX + 9, waist + 2], [CX + 7, waist + 6], [CX - 7, waist + 6]], LEATHER); f.ball(CX - 6, waist + 3, 2.4, 2.4, BRASS); },
    head: (x, y) => { f.limb(x - 6, y - 3, x - 9, y - 4, 1.6, 0.8, skin).limb(x + 6, y - 3, x + 9, y - 4, 1.6, 0.8, skin); f.ball(x, y - 3.6, 6.4, 5.6, skin, { bias: 0.08 }); f.ball(x, y - 0.4, 5.6, 3.2, skin, { bias: 0.1 }); f.rect(x - 4, y - 5, 3, 2, INK); f.rect(x + 1, y - 5, 3, 2, INK); f.eye(x - 3, y - 5, 0xffe050); f.eye(x + 2, y - 5, 0xffe050); f.limb(x - 5, y - 6.6, x, y - 5.4, 1, 1, skin, { bias: 0.1 }).limb(x + 5, y - 6.6, x, y - 5.4, 1, 1, skin); f.row(x - 4, y + 1, 8, INK); f.rect(x - 4, y - 1, 1, 2, 0xf4ecd0); f.rect(x + 3, y - 1, 1, 2, 0xf4ecd0); } }, step, breath);
}

function coralKnight(f: Figure, step: number, breath: number) {
  const coral = ramp("38100c 883420 cc6030 f09450 ffd498");
  const branch = (x: number, y: number, k: number) => f.limb(x, y, x + k * 3, y - 5, 1.6, 1, coral).limb(x + k * 3, y - 5, x + k * 2, y - 9, 1, 0.5, coral).limb(x + k * 3, y - 5, x + k * 6, y - 7, 1, 0.5, coral);
  biped(f, { cx: CX, foot: FOOT, leg: 8, body: 11, w: 7, skin: coral, boots: ICE, armR: 2.4, reach: 2.4, held: (x, y) => blade(f, x, y, 17, ICE, 0.12, coral), other: (x, y) => { f.ball(x - 1, y - 2, 5, 5.6, ICE, { bias: -0.06 }); f.ball(x - 1, y - 2, 2, 2.2, coral, { bias: 0.1 }); },
    clothes: (top, waist) => { f.ball(CX, top + 5, 5.4, 4.6, coral, { bias: 0.15 }); f.row(CX - 6, waist - 1, 12, ICE[2]); for (const [x, y] of [[-3, 3], [2, 6], [4, 3], [-1, 8]]) f.dot(CX + x, top + y, coral[1]); },
    head: (x, y) => { branch(x - 3, y - 7, -1); branch(x + 3, y - 7, 1); branch(x - 7, y + 2, -1); branch(x + 7, y + 2, 1); f.ball(x, y - 4, 5.4, 5.6, coral, { bias: 0.08 }); f.rect(x - 4, y - 5, 8, 3, 0x101828); f.eye(x - 3, y - 4, 0x80f0ff, 2); f.eye(x + 1, y - 4, 0x80f0ff, 2); f.rect(x, y - 2, 1, 3, coral[1]); } }, step, breath);
}

function bell(f: Figure, step: number, breath: number) {
  const metal = ramp("0c2420 1c4c44 34786c 5ca894 a4dcc0");
  const y = FOOT - 17 + breath;
  const weed = ramp("0c1c10 1c4024 346c38 58984c 94c874");
  for (let i = 0; i < 6; i += 1) f.limb(CX - 9 + i * 3.6, y + 7, CX - 12 + i * 4.8 + (step % 2 ? 1 : -1) * (i % 2 ? 1 : -1), FOOT - 0.6 - (i % 2) * 2, 1.7, 0.6, weed);
  f.ball(CX, y + 9, 3, 3, BRASS); f.ball(CX, y - 14, 2.6, 2.4, metal); f.ball(CX, y - 14, 1.1, 1, HOLLOW, { seam: false });
  f.flat([[CX - 5, y - 11], [CX + 5, y - 11], [CX + 8.6, y - 5], [CX + 9.4, y + 3], [CX + 12.4, y + 8], [CX - 12.4, y + 8], [CX - 9.4, y + 3], [CX - 8.6, y - 5]], metal, { bias: 0.02 }); f.flat([[CX + 2, y - 11], [CX + 5, y - 11], [CX + 8.6, y - 5], [CX + 9.4, y + 3], [CX + 12.4, y + 8], [CX + 4, y + 8]], metal, { bias: -0.4, seam: false }); f.limb(CX - 5.6, y - 8, CX - 7, y + 2, 1.1, 1.1, metal, { bias: 0.5, seam: false });
  f.rect(CX - 11, y + 5, 22, 2, BRASS[2]); f.row(CX - 11, y + 5, 12, BRASS[3]); f.row(CX - 8, y - 6, 16, metal[1]);
  f.rect(CX - 6, y - 3, 4, 3, INK); f.rect(CX + 2, y - 3, 4, 3, INK); f.eye(CX - 5, y - 2, 0xffd860, 2); f.eye(CX + 3, y - 2, 0xffd860, 2); f.row(CX - 3, y + 2, 6, INK);
  for (const [x, yy] of [[-9, 0], [6, -8], [8, 3]]) f.ball(CX + x, y + yy, 1.6, 1.4, weed);
}

function tideSerpent(f: Figure, step: number, breath: number) {
  const skin = ramp("0a1838 183c78 2c68b0 5c9cd8 b4dcf4");
  const belly = ramp("3c5068 7c94a8 b4ccd4 dcecec ffffff");
  const s = breath || step % 2 ? 1 : 0;
  f.limb(CX + 12, FOOT - 5, CX + 19, FOOT - 9 - s, 3.4, 2.4, skin).limb(CX + 19, FOOT - 9 - s, CX + 22, FOOT - 16, 2.2, 0.5, skin); f.flat([[CX + 20, FOOT - 14], [CX + 25, FOOT - 20], [CX + 26, FOOT - 13]], ICE);
  f.ball(CX + 4, FOOT - 5, 13, 4.6, skin); f.ball(CX + 5, FOOT - 9, 9, 4, skin, { bias: 0.04 });
  const [hx, hy] = [CX - 7, FOOT - 27 + s];
  f.limb(CX + 3, FOOT - 10, CX - 2, FOOT - 17, 4.6, 4, skin).limb(CX - 2, FOOT - 17, hx + 5, hy + 3, 4, 3.4, skin); f.limb(CX - 0.6, FOOT - 9, CX - 5, FOOT - 17, 2, 1.7, belly, { seam: false }); for (let i = 0; i < 4; i += 1) f.row(CX - 6 + i, FOOT - 17 + i * 2.4, 4, belly[1]);
  for (const [x, y] of [[3, -21], [4, -16], [7, -12]]) f.limb(CX + x, FOOT + y, CX + x + 5, FOOT + y - 3, 1.8, 0.3, ICE);
  f.ball(hx, hy, 5.4, 4.4, skin, { bias: 0.08 }).limb(hx - 2, hy + 0.6, hx - 11, hy + 1.6, 3.2, 2, skin, { bias: 0.04 }); f.limb(hx - 2, hy + 5, hx - 9, hy + 6, 1.9, 1.2, belly, { bias: -0.15 });
  f.flat([[hx - 11, hy + 3], [hx, hy + 3], [hx - 1, hy + 5], [hx - 10, hy + 5]], ramp("3c0810 6c1820 942c30 b84c48 d87868"), { seam: false }); for (const x of [-10, -8, -5, -3]) f.dot(hx + x, hy + 3, 0xffffff);
  f.flat([[hx + 1, hy - 3], [hx + 4, hy - 11], [hx + 6, hy - 5], [hx + 10, hy - 8], [hx + 7, hy]], ICE, { bias: 0.02 }); f.dot(hx - 3, hy - 1, INK); f.eye(hx - 4, hy - 1, 0xffd040, 2);
}

function stag(f: Figure, step: number, breath: number) {
  const glass = ramp("284868 5c94bc 9cccE4 d4f0f8 ffffff");
  const at = hound(f, CX + 3, FOOT, { coat: glass, eye: 0xd050a0, ear: "none", tail: "none", tall: 13, bulk: 5, legR: 1.4, snout: 5, w: 9 }, step, breath);
  const horn = ramp("5c1848 a83c84 e070b4 ffb0d8 ffe8f8");
  for (const [k, bias] of [[3, -0.15], [0, 0.1]]) { const x = at.hx + 1 + k * 0.6; f.limb(x, at.hy - 3, x + 1 + k, at.hy - 9, 1, 0.9, horn, { bias }).limb(x + 1 + k, at.hy - 9, x - 2 + k, at.hy - 14, 0.9, 0.3, horn, { bias }).limb(x + 1 + k, at.hy - 9, x + 5 + k, at.hy - 13, 0.9, 0.3, horn, { bias }).limb(x + 0.6 + k * 0.6, at.hy - 6, x - 4, at.hy - 9, 0.8, 0.3, horn, { bias }); }
  for (const [x0, y0, x1, y1] of [[-2, -20, 1, -14], [1, -14, 5, -18], [6, -19, 9, -14], [-7, -18, -5, -23]]) f.limb(CX + x0, FOOT + y0, CX + x1, FOOT + y1, 0.5, 0.5, glass, { bias: 0.6, seam: false });
  f.limb(CX + 12, FOOT - 17, CX + 15, FOOT - 20, 1.6, 0.6, glass);
}

function mirror(f: Figure, step: number, breath: number) {
  const y = FOOT - 17 - (step % 2);
  const glass = ramp("202c3c 4c6478 88a4b0 bcd4d8 f4ffff");
  for (const k of [-1, 1]) f.limb(CX + k * 5, y + 13, CX + k * 7, FOOT - 1, 1.6, 1.4, BRASS);
  f.ball(CX, y, 11.4, 16, BRASS); f.ball(CX, y, 9.2, 13.6, glass, { bias: -0.3 });
  // Somebody in there, a little late
  f.ball(CX, y + 9, 6.4, 6.6, ROCK, { clip: (_x, yy) => yy < y + 12, bias: 0.05 }); f.ball(CX, y - 2 + breath, 4.4, 4.8, BONE, { bias: -0.05 });
  f.eye(CX - 3, y - 3 + breath, 0xff4848, 2); f.eye(CX + 1, y - 3 + breath, 0xff4848, 2); f.row(CX - 2, y + breath + 1, 5, INK);
  f.limb(CX - 6, y - 7, CX - 3, y - 11, 0.8, 0.8, glass, { bias: 0.7, seam: false }).limb(CX - 7, y - 2, CX - 1, y - 11, 0.5, 0.5, glass, { bias: 0.7, seam: false }); f.limb(CX + 3, y - 10, CX + 7, y + 2, 0.4, 0.4, HOLLOW, { seam: false }).limb(CX + 5.6, y - 3, CX + 8.6, y - 6, 0.4, 0.4, HOLLOW, { seam: false });
  f.ball(CX, y - 16, 3, 2.4, BRASS, { bias: 0.15 }); f.dot(CX, y - 16, 0xe04858); for (const k of [-1, 1]) f.ball(CX + k * 10.6, y, 2, 2.6, BRASS);
}

function gardener(f: Figure, step: number, breath: number) {
  const vine = ramp("0c1a10 1e4024 38683a 60985a a4cc8c");
  const y = FOOT - 20 + breath;
  for (let i = 0; i < 7; i += 1) f.limb(CX - 6 + i * 2, FOOT - 8, CX - 11 + i * 3.6 + (step % 2 ? (i % 2 ? 1 : -1) : 0), FOOT - 0.6, 2, 0.5, vine);
  f.flat([[CX - 7, y + 2], [CX + 7, y + 2], [CX + 9, FOOT - 5], [CX - 9, FOOT - 5]], vine); for (let i = 0; i < 9; i += 1) f.limb(CX - 7 + i * 1.8, y + 4 + (i % 3) * 3, CX - 5 + i * 1.6, y + 8 + (i % 3) * 3, 0.8, 0.5, vine, { bias: i % 2 ? 0.4 : -0.5, seam: false });
  const [hx, hy] = [CX + 11, y + 7];
  f.limb(hx, hy, hx + 1, hy - 5, 1, 1, WOOD); f.limb(hx + 1, hy - 6, hx - 2, hy - 15, 1.5, 0.4, STEEL, { bias: 0.1 }).limb(hx + 1, hy - 6, hx + 5, hy - 14, 1.5, 0.4, STEEL, { bias: 0 }); f.ball(hx + 1, hy - 6, 1.3, 1.3, IRON);
  for (const k of [-1, 1]) f.limb(CX + k * 6, y + 3, CX + k * 10, y + 7, 2.2, 1.6, vine, { bias: k > 0 ? -0.12 : 0.05 }).ball(CX + k * 11, y + 8, 2, 1.9, vine); for (const [x, yy] of [[-9, 4], [-12, 9], [8, 3], [-6, 12], [5, 14], [7, 9]]) f.limb(CX + x, y + yy, CX + x + (x < 0 ? -2.4 : 2.4), y + yy - 1.4, 0.7, 0.2, BONE);
  for (const [x, yy] of [[-4, 6], [3, 9], [-2, 13]]) { f.ball(CX + x, y + yy, 1.9, 1.7, ramp("4c1030 983060 e060a0 ffa0c8 ffe0f0"), { bias: 0.1 }); f.dot(CX + x, y + yy, 0xffe080); }
  f.ball(CX, y - 2, 5, 5, vine, { bias: -0.1 }); f.rect(CX - 4, y - 2, 3, 2, INK); f.rect(CX + 1, y - 2, 3, 2, INK); f.eye(CX - 3, y - 2, 0xffe860, 2); f.eye(CX + 1, y - 2, 0xffe860, 2); f.row(CX - 2, y + 1, 5, INK);
  const straw = ramp("3c2810 846028 c09848 e4c878 fcf0b8"); f.ball(CX, y - 5, 11.4, 2.6, straw); f.ball(CX, y - 7.4, 5.4, 3.8, straw, { clip: (_x, yy) => yy < y - 5.4, bias: 0.06 }); f.row(CX - 5, y - 6, 10, 0x8c3040);
}

function hourglass(f: Figure, step: number, breath: number) {
  const y = FOOT - 17 - (step % 2) + breath * 0.4;
  const sand = ramp("6c4410 b07c24 e0b044 f8d878 fff8c8");
  for (const k of [-1, 1]) { f.limb(CX + k * 7, y + 12, CX + k * 8, FOOT - 1.4, 1.8, 1.5, WOOD); f.limb(CX + k * 8, y - 1, CX + k * 12, y + 3, 1.4, 1.2, WOOD, { bias: k > 0 ? -0.15 : 0.05 }).ball(CX + k * 12, y + 4, 1.9, 1.7, BRASS); }
  f.flat([[CX - 7, y - 11], [CX + 7, y - 11], [CX + 6.6, y - 5], [CX + 1.4, y], [CX + 6.6, y + 5], [CX + 7, y + 12], [CX - 7, y + 12], [CX - 6.6, y + 5], [CX - 1.4, y], [CX - 6.6, y - 5]], ICE, { bias: 0.02 });
  f.flat([[CX - 5, y - 6], [CX + 5, y - 6], [CX + 1, y - 1], [CX - 1, y - 1]], sand, { seam: false }); f.rect(CX - 0.4, y - 1, 1, 7, sand[3]); f.flat([[CX - 6, y + 12], [CX + 6, y + 12], [CX + 4, y + 7.6], [CX, y + 6 - breath], [CX - 4, y + 7.6]], sand, { bias: 0.1, seam: false }); f.limb(CX - 4.6, y - 9, CX - 4.6, y - 6, 0.8, 0.6, ICE, { bias: 0.7, seam: false });
  f.rect(CX - 4, y - 9, 3, 2, INK); f.rect(CX + 1, y - 9, 3, 2, INK); f.eye(CX - 3, y - 9, 0xff5838); f.eye(CX + 2, y - 9, 0xff5838);
  for (const yy of [-14, 12]) { f.rect(CX - 9, y + yy, 18, 4, WOOD[2]); f.row(CX - 9, y + yy, 18, WOOD[4]); f.row(CX - 9, y + yy + 3, 18, WOOD[0]); f.rect(CX - 2, y + yy + 1, 4, 2, BRASS[2]); } for (const k of [-1, 1]) f.limb(CX + k * 8, y - 11, CX + k * 8, y + 12, 1, 1, WOOD, { bias: k > 0 ? -0.2 : 0.1 });
}

function voidHound(f: Figure, step: number, breath: number) {
  const coat = ramp("060410 140f28 2a2048 4a3a78 7c68b4");
  const at = hound(f, CX + 3, FOOT, { coat, eye: 0xff70f0, tail: "bush", snout: 7, bulk: 6 }, step, breath);
  const violet = ramp("2c1050 6428a8 a058e8 d8a0ff ffffff");
  for (const [x, y] of [[4, 1], [8, -1], [13, -1], [18, 0]]) f.limb(at.hx + x, at.back + y + 3, at.hx + x + 3, at.back + y - 4, 1.8, 0.3, violet);
  sparks(f, [[CX - 4, FOOT - 13], [CX + 2, FOOT - 10], [CX + 7, FOOT - 14], [CX + 11, FOOT - 9], [CX - 7, FOOT - 6], [CX + 5, FOOT - 12]], 0xe8d0ff);
  f.row(at.hx - 7, at.hy + 3, 7, 0xb040d8);
}

function sentinel(f: Figure, step: number, breath: number) {
  golem(f, ramp("14161c 363c46 5e6670 8c949a bcc2c0"), ramp("642408 b45414 f08c28 ffc860 fff4c0"), 1.02, step, breath);
  // The right side has come apart and hangs in the air
  for (const [x, y, s] of [[17, -22, 2.4], [20, -15, 1.9], [16, -28, 1.6], [21, -9, 1.6]]) f.flat([[CX + x - s, FOOT + y - breath], [CX + x, FOOT + y - s - breath], [CX + x + s, FOOT + y - breath], [CX + x + s * 0.4, FOOT + y + s - breath]], ROCK, { bias: 0.05 });
  cracks(f, [[CX + 4, FOOT - 24, CX + 1, FOOT - 17], [CX + 1, FOOT - 17, CX + 6, FOOT - 12], [CX - 6, FOOT - 20, CX - 4, FOOT - 15]], EMBER); f.flat([[CX - 2, FOOT - 19], [CX + 2, FOOT - 19], [CX + 2, FOOT - 15], [CX, FOOT - 13], [CX - 2, FOOT - 15]], BRASS, { bias: 0.1 });
}

function starEater(f: Figure, step: number, breath: number) {
  const dark = ramp("04030c 0c0a24 1a1648 343080 6c68c0");
  const y = FOOT - 15 + breath;
  for (let i = 0; i < 9; i += 1) { const a = Math.PI * (0.08 + (i / 8) * 0.84); f.limb(CX + Math.cos(a) * 12, y + Math.sin(a) * 6, CX + Math.cos(a) * (18 + (i % 2) * 2) + (step % 2 ? 1 : -1), y + 5 + Math.sin(a) * 9, 2, 0.4, dark); }
  f.ball(CX, y - 2, 16.4, 11.4, dark); f.ball(CX, y - 1, 11.6, 6.8, ramp("280828 501450 8c2c78 c85ca0 f8b0d0"), { bias: -0.2 }); f.ball(CX, y - 1, 10.4, 5.6, HOLLOW, { seam: false });
  for (let i = 0; i < 9; i += 1) { const x = CX - 9 + i * 2.25; const rim = Math.sqrt(1 - ((x - CX) / 11) ** 2) * 5.8; f.limb(x, y - 1 - rim, x, y - 1 - rim + 2.6, 0.7, 0.2, BONE, { seam: false }).limb(x, y - 1 + rim, x, y - 1 + rim - 2.4, 0.7, 0.2, BONE, { seam: false }); }
  f.ball(CX, y - 1, 3.8, 3.4, ramp("8c4c08 e09820 ffd858 fff4b0 ffffff"), { bias: 0.2, seam: false }); f.eye(CX - 1, y - 2, 0xffffff, 2, 2);
  sparks(f, [[CX - 13, y - 4], [CX - 9, y - 9], [CX - 2, y - 12], [CX + 6, y - 11], [CX + 12, y - 7], [CX + 14, y], [CX - 11, y + 4], [CX + 9, y + 6], [CX - 5, y + 7]], 0xf0f0ff); sparks(f, [[CX + 2, y - 10], [CX - 14, y + 1]], 0xffe070);
}

function king(f: Figure, step: number, breath: number) {
  const robe = ramp("100828 2c1858 4c2c8c 7850b8 b494e0");
  const gold = BRASS;
  f.flat([[CX - 9, FOOT - 24 + breath], [CX + 9, FOOT - 24 + breath], [CX + 18, FOOT], [CX - 18, FOOT]], ramp("180410 40101c 702430 a04448 cc8074"), { bias: -0.16 }); f.row(CX - 17, FOOT - 1, 34, gold[2]);
  robed(f, { cx: CX, foot: FOOT, tall: 33, w: 8, hem: 12, cloth: robe, trim: gold, hand: HOLLOW, held: (x, y) => { f.hold(x, y, 0.99); blade(f, x, y + 3, 24, ICE, 0.12, gold); f.squeeze(1, 1, 0, 0); }, head: (x, y) => {
    for (const k of [-1, 1]) f.ball(x + k * 8, y + 3, 4.6, 3.4, gold, { bias: k > 0 ? -0.15 : 0.05 }); f.ball(x, y - 3, 5.8, 6.4, HOLLOW); f.eye(x - 4, y - 4, 0xffe060, 3); f.eye(x + 1, y - 4, 0xffe060, 3); f.dot(x - 2, y - 3, 0xffa030); f.dot(x + 2, y - 3, 0xffa030);
    f.flat([[x - 6, y - 7], [x - 7, y - 15], [x - 3, y - 10], [x, y - 17], [x + 3, y - 10], [x + 7, y - 15], [x + 6, y - 7]], gold, { bias: 0.08 }); f.row(x - 6, y - 8, 12, gold[4]); f.rect(x - 1, y - 11, 2, 2, 0x58c8ff); for (let i = 0; i < 7; i += 1) f.ball(x - 6 + i * 2, y + 3, 1.6, 1.6, LINEN, { bias: 0.1 }); } }, step, breath);
}

function goblin(f: Figure, step: number, breath: number) {
  biped(f, { cx: CX, foot: FOOT, leg: 6, body: 8, w: 5, skin: GOBLIN, chest: LEATHER, pants: LEATHER, boots: LEATHER, armR: 1.6, legR: 1.9, reach: 3, held: (x, y) => blade(f, x, y, 9, IRON, 0.35, LEATHER), clothes: (_t, w) => { f.row(CX - 5, w - 1, 10, BRASS[1]); f.rect(CX - 1, w - 2, 2, 2, BRASS[3]); f.flat([[CX - 5, w], [CX + 5, w], [CX + 4, w + 3], [CX - 4, w + 3]], LEATHER); }, head: (x, y) => goblinFace(f, x, y - 4, GOBLIN) }, step, breath);
}
function troll(f: Figure, step: number, breath: number) {
  const skin = ramp("241810 5c4024 8c683c b89460 e0c898");
  const hair = ramp("140c08 341e14 583624 805638 b08458");
  biped(f, { cx: CX, foot: FOOT, leg: 6, body: 12, w: 7.6, skin, pants: ramp("101c10 24402c 3c6440 5c8c58 94b88c"), armR: 2.6, legR: 3, reach: 3.6, low: 0, held: (x, y) => club(f, x, y, 12), clothes: (t, w) => { f.ball(CX, t + 7, 4.6, 5, skin, { bias: 0.22, seam: false }); f.flat([[CX - 7, w - 1], [CX + 7, w - 1], [CX + 7, w + 4], [CX + 2, w + 3], [CX - 3, w + 5], [CX - 7, w + 3]], ramp("101c10 24402c 3c6440 5c8c58 94b88c")); },
    head: (x, y) => { for (const [a, c, d, e] of [[-4, -7, -8, 3], [4, -7, 8, 3], [0, -8, -4, -11], [1, -8, 5, -10]]) f.limb(x + a, y + c, x + d, y + e, 3, 0.8, hair, { bias: a > 0 ? -0.1 : 0.03 }); f.ball(x, y - 3.4, 5.6, 5, skin, { bias: 0.05 }); f.ball(x, y - 6.6, 5.8, 3, hair, { clip: (_x, yy) => yy < y - 5.4 }); f.eye(x - 3, y - 4, 0xffa030, 2); f.eye(x + 1, y - 4, 0xffa030, 2); f.ball(x, y - 1.8, 2.2, 2, skin, { bias: 0.25 }); f.row(x - 3, y + 1, 6, INK); f.dot(x - 3, y, 0xf4ecd0); f.dot(x + 2, y, 0xf4ecd0); } }, step, breath);
}
function bear(f: Figure, step: number, breath: number) {
  const coat = ramp("1c0f0a 48281a 74462a a06c42 d0a070");
  const at = hound(f, CX + 3, FOOT, { coat, eye: 0xffc040, ear: "round", tail: "none", bulk: 8, w: 9, tall: 7, legR: 2.8, snout: 4 }, step, breath);
  f.ball(CX - 2, at.back + 3, 7, 4.4, coat, { bias: 0.12, seam: false }); f.ball(at.hx - 3.4, at.hy + 1.6, 2.8, 2, ramp("3c2418 6c4830 9c7450 c89c74 ecd0a8"), { bias: 0.05 }); f.dot(at.hx - 6, at.hy + 1, INK); f.row(at.hx - 5, at.hy + 3, 4, INK); f.dot(at.hx - 5, at.hy + 3, 0xffffff);
  for (const x of [-4, 1, 7, 11]) f.limb(CX + x, FOOT - 15 + (x % 3), CX + x + 2, FOOT - 12 + (x % 3), 0.6, 0.4, coat, { bias: -0.4, seam: false }); for (const x of [-7, -5, 6, 8]) f.dot(CX + x, FOOT - 1, BONE[3]);
}
function ghoul(f: Figure, step: number, breath: number) {
  biped(f, { cx: CX, foot: FOOT, leg: 7, body: 10, w: 6, skin: PALLID, pants: ramp("180f10 3c2824 604436 88684e b4967a"), armR: 1.7, legR: 2, reach: 4.4, low: -1, clothes: (t, w) => { for (const yy of [2, 4, 6]) f.row(CX - 4, t + yy, 3, PALLID[1]); for (const yy of [2, 4, 6]) f.row(CX + 1, t + yy, 3, PALLID[0]); f.flat([[CX - 6, w - 2], [CX + 6, w - 2], [CX + 5, w + 4], [CX + 1, w + 2], [CX - 5, w + 5]], ramp("180f10 3c2824 604436 88684e b4967a")); },
    head: (x, y) => { for (const k of [-1, 1]) for (const d of [-1.4, 0, 1.4]) f.limb(x + k * 10.4 + d, y + 11, x + k * 11 + d * 1.6, y + 14, 0.6, 0.2, BONE); f.ball(x - 1, y - 3, 5.2, 5.2, PALLID, { bias: 0.08 }); f.rect(x - 5, y - 4, 3, 3, INK); f.rect(x, y - 4, 3, 3, INK); f.eye(x - 4, y - 3, 0xf0f060); f.eye(x + 1, y - 3, 0xf0f060); f.ball(x - 1, y + 0.6, 2.8, 1.8 + breath * 0.5, HOLLOW, { seam: false }); for (const d of [-3, -1, 1]) f.dot(x + d, y, 0xf4ecd0); for (const d of [-3, 0, 3]) f.limb(x + d, y - 7, x + d - 1, y - 9, 0.6, 0.3, CLOTH_BLACK); } }, step, breath);
}
function minotaur(f: Figure, step: number, breath: number, builder = false, king = false) {
  const fur = king ? ramp("1c0806 4a1610 84301c b85a34 e89a68") : builder ? ramp("180e0c 40261a 684028 946240 c49870") : ramp("1c100a 4a2a18 764828 a47044 d4a878");
  biped(f, { cx: CX, foot: FOOT, leg: 8, body: 12, w: 8, skin: fur, boots: CLOTH_BLACK, armR: 2.8, legR: 2.9, reach: 3, held: (x, y) => { if (builder) { f.limb(x, y + 8, x + 1, y - 12, 1.1, 1.1, WOOD); f.limb(x - 5, y - 12, x + 7, y - 12, 1.2, 1.2, BRASS).limb(x + 7, y - 12, x + 7, y - 7, 1.1, 0.9, BRASS); } else { f.limb(x, y + 6, x + 1, y - 13, 1.2, 1.2, WOOD); f.flat([[x + 1, y - 14], [x + 7, y - 17], [x + 9.6, y - 11], [x + 7, y - 5], [x + 1, y - 8]], IRON, { bias: 0.06 }).flat([[x + 1, y - 14], [x - 5, y - 17], [x - 7.6, y - 11], [x - 5, y - 5], [x + 1, y - 8]], IRON, { bias: 0.12 }); f.limb(x + 9, y - 15, x + 9, y - 7, 0.8, 0.8, STEEL, { bias: 0.3, seam: false }); } }, other: (x, y) => { if (builder) { f.rect(x - 4, y - 3, 6, 8, LINEN[3]); for (const d of [0, 2, 4]) f.row(x - 3, y - 2 + d, 4, 0x4c6c98); } },
    clothes: (t, w) => { if (builder) { const blue = ramp("0c1430 1e3464 345898 5c88c0 a4c4e4"); f.flat([[CX - 8, t + 1], [CX + 8, t + 1], [CX + 7, w + 5], [CX - 7, w + 5]], blue); f.rect(CX - 7, t + 1, 14, 2, BRASS[2]); f.rect(CX - 1, t + 3, 2, 10, BRASS[1]); } else { f.ball(CX - 3.4, t + 4, 4, 3.2, fur, { bias: 0.1 }).ball(CX + 3.4, t + 4, 4, 3.2, fur, { bias: -0.06 }); f.flat([[CX - 7, w - 1], [CX + 7, w - 1], [CX + 6, w + 5], [CX, w + 7], [CX - 6, w + 5]], RED); f.rect(CX - 7, w - 2, 14, 2, BRASS[2]); } }, head: (x, y) => bull(f, x, y - 4, fur, BONE, builder ? 0x80d8ff : 0xffc840) }, step, breath);
}
function cyclops(f: Figure, step: number, breath: number) {
  biped(f, { cx: CX, foot: FOOT, leg: 9, body: 15, w: 9.6, skin: FLESH, pants: FLESH, boots: LEATHER, armR: 3.2, legR: 3.6, reach: 3.4, held: (x, y) => club(f, x, y, 17), clothes: (t, w) => { f.ball(CX - 4, t + 5, 4.8, 4, FLESH, { bias: 0.08 }).ball(CX + 4, t + 5, 4.8, 4, FLESH, { bias: -0.08 }); f.flat([[CX - 9, w - 2], [CX + 9, w - 2], [CX + 9, w + 5], [CX + 3, w + 3], [CX - 2, w + 7], [CX - 9, w + 4]], LEATHER); f.limb(CX - 8, t + 2, CX + 7, w - 2, 1.3, 1.3, LEATHER); },
    head: (x, y) => { f.ball(x, y - 4.4, 7, 6.8, FLESH, { bias: 0.06 }); f.limb(x - 6, y - 7.4, x + 6, y - 7.4, 1.6, 1.6, FLESH, { bias: 0.1 }); f.ball(x, y - 4.4, 3.6, 2.8, LINEN, { bias: 0.3 }); f.eye(x - 1, y - 6, 0x3c7cc0, 3, 3); f.dot(x, y - 5, INK); f.row(x - 4, y + 0.6, 8, INK); f.dot(x - 3, y, 0xf4ecd0); f.dot(x + 2, y, 0xf4ecd0); f.limb(x, y - 11, x, y - 13, 1.6, 0.4, BONE); } }, step, breath);
}
function ringer(f: Figure, step: number, breath: number) {
  const grey = ramp("121218 2c2c38 4a4a58 70707e a0a0a8");
  robed(f, { cx: CX, foot: FOOT, tall: 29, w: 7, hem: 10, cloth: grey, trim: LEATHER, eye: 0x60f0d0, hand: PALLID, held: (x, y) => { f.limb(x, y, x + 1, y - 3, 1, 1, WOOD); f.flat([[x - 1, y + 1], [x + 4, y + 1], [x + 6, y + 7], [x + 8, y + 10], [x - 5, y + 10], [x - 3, y + 7]], BRASS); f.ball(x + 1.6, y + 11, 1.6, 1.6, IRON); } }, step, breath);
  f.ball(CX - 6, FOOT - 20 + breath, 4, 3.4, grey, { bias: 0.1 });
}
function dragon(f: Figure, step: number, breath: number) {
  const skin = ramp("0c2014 1c4c28 347c3c 64ac54 b4dc84");
  const belly = ramp("4c3c14 947c34 ccb45c ecdc90 fffcd0");
  const s = step === 1 ? 1 : step === 3 ? -1 : 0;
  const y = FOOT - 15 + breath * 0.6;
  const wing = (x: number, k: number, bias: number) => { const u = breath || step % 2 ? 2 : -1; f.flat([[x, y - 4], [x + 6 * k, y - 20 - u], [x + 13, y - 24 - u], [x + 24, y - 16 - u], [x + 18, y - 12], [x + 19, y - 6], [x + 12, y - 7], [x + 9, y - 1]], skin, { bias: bias - 0.2 }); for (const [tx, ty] of [[24, -16 - u], [19, -7], [10, -2]]) f.limb(x + 13, y - 23 - u, x + tx, y + ty, 0.9, 0.5, skin, { bias: bias + 0.3, seam: false }); f.limb(x, y - 4, x + 6 * k, y - 20 - u, 1.7, 1.3, skin, { bias: bias + 0.1 }).limb(x + 6 * k, y - 20 - u, x + 13, y - 24 - u, 1.3, 1, skin, { bias: bias + 0.1 }); };
  wing(CX + 4, 1, -0.3);
  f.limb(CX + 10, y + 3, CX + 20, y + 8, 5, 3, skin).limb(CX + 20, y + 8, CX + 27, y + 4, 3, 0.6, skin); f.limb(CX + 26, y + 5, CX + 28, y - 1, 1.6, 0.3, EMBER);
  for (const [x, k, far] of [[-3, -s, 1], [10, s, 1], [-6, s, 0], [8, -s, 0]] as const) { const o = { bias: far ? -0.42 : -0.02 }; f.limb(CX + x, y + 3, CX + x + (x > 0 ? 2 : 0), y + 8, x > 0 ? 4.6 : 3, 2.4, skin, o).limb(CX + x + (x > 0 ? 2 : 0), y + 8, CX + x + k * 2, FOOT - 2, 2.2, 1.9, skin, o).ball(CX + x - 1 + k * 2, FOOT - 1.4, 3.4, 1.7, skin, o); for (const d of [-3, -1, 1]) if (!far) f.dot(CX + x + d - 1 + k * 2, FOOT - 1, BONE[4]); }
  f.ball(CX + 2, y, 12.4, 8.4, skin); f.limb(CX - 6, y + 4, CX + 7, y + 6, 3, 2.2, belly, { bias: -0.05, seam: false });
  const [hx, hy] = [CX - 17, y - 15 - breath * 0.6];
  f.limb(CX - 6, y - 1, CX - 12, y - 9, 5.6, 4, skin).limb(CX - 12, y - 9, hx + 3, hy + 1, 4, 3.2, skin); f.limb(CX - 9, y + 4, CX - 14, y - 7, 2.4, 1.7, belly, { bias: 0, seam: false }); for (let i = 0; i < 5; i += 1) f.row(CX - 16 + i * 1.4, y - 8 + i * 2.6, 5, belly[1]);
  wing(CX - 2, 1, 0.05);
  f.ball(hx, hy, 5, 4.2, skin, { bias: 0.08 }).limb(hx - 2, hy + 0.6, hx - 9, hy + 1.4, 3, 2.2, skin, { bias: 0.04 }); f.limb(hx - 2, hy + 4.6, hx - 8, hy + 5.4, 1.7, 1.2, skin, { bias: -0.25 });
  f.flat([[hx - 10, hy + 3], [hx, hy + 3], [hx - 1, hy + 4.4], [hx - 9, hy + 4.6]], EMBER, { bias: 0.1, seam: false }); for (const x of [-9, -7, -4, -2]) f.dot(hx + x, hy + 3, 0xffffff); f.dot(hx - 10, hy, INK);
  for (const [a, c, d, e] of [[3, -3, 9, -8], [1, -4, 5, -10]]) f.limb(hx + a, hy + c, hx + d, hy + e, 1.5, 0.3, BONE); f.dot(hx - 2, hy - 1, INK); f.eye(hx - 3, hy - 1, 0xffd838, 2);
  for (const [x, yy] of [[-13, -15], [-9, -12], [-5, -9], [11, -6], [16, -1], [21, 4]]) f.limb(CX + x, y + yy + 2, CX + x + 2.4, y + yy - 1.6, 1.3, 0.3, EMBER, { bias: -0.05 });
}

/** A figure made by the older helpers, with its own middle and floor. */
const older = (cx: number, foot: number, draw: Creature["draw"], west = false): Creature => ({ cx, foot, draw, west });
const tail = (step: number, breath: number) => (step ? (step % 2 ? 1 : -1) : breath);
const DARKGREEN = ramp("0e1c14 1e4430 32684a 58946c 98c89c");

export const CREATURES: Record<string, Creature> = {
  rat: older(23, 24, (step, breath) => rat(step ? step : breath ? 1 : 0), true),
  wolf: older(28, 40, (step, breath) => wolf(step, breath), true),
  snake: older(26, 32, (step, breath) => viper(tail(step, breath), breath === 1), true),
  rotworm: older(28, 37, (step, breath) => rotworm(tail(step, breath)), true),
  dwarf: older(24, 42, (step, breath) => dwarf(step, breath)),
  dwarf_soldier: older(24, 42, (step, breath) => dwarf(step, breath, true)),
  orc: older(30, 56, (step, breath) => orc({}, step, breath)),
  orc_spearman: older(30, 56, (step, breath) => orc({ tool: "spear" }, step, breath)),
  orc_shaman: older(30, 56, (step, breath) => orc({ tool: "staff", skin: DARKGREEN, cloth: ramp("180c2c 382058 5c388c 8860b8 c0a0e0"), paint: 0xe8f0ff }, step, breath)),
  orc_berserker: older(30, 56, (step, breath) => orc({ skin: ramp("1c2410 44541c 708430 a0ac50 d0d08c"), cloth: ramp("20080c 541418 8c2828 bc4c40 e08c70"), paint: 0xd02828 }, step, breath)),
  orc_warlord: older(30, 56, (step, breath) => orc({ big: true, skin: DARKGREEN, plate: true, crown: true, cloth: RED }, step, breath)),
  goblin: make(goblin), troll: make(troll), bear: make(bear, true), ghoul: make(ghoul), minotaur: make(minotaur), cyclops: make(cyclops), dragon: make(dragon, true),
  skeleton: make((f, s, b) => bones(f, BONE, 0xff4838, s, b)),
  necromancer: make((f, s, b) => robed(f, { cx: CX, foot: FOOT, tall: 28, w: 6, hem: 9.4, cloth: ramp("100818 281440 44246c 6c449c a47cd0"), trim: ramp("20400c 488018 78bc30 b0e860 f0ffb0"), eye: 0xc0ff50, held: (x) => { staff(f, x, FOOT, FOOT - 24, WOOD); skull(f, x, FOOT - 27, 3.4, BONE, 0xc0ff50); } }, s, b)),
  bell_ringer: make(ringer), architect: make((f, s, b) => minotaur(f, s, b, true)), bull_king: make((f, s, b) => minotaur(f, s, b, false, true)),
  giant_spider: make((f, s, b) => spider(f, ramp("100c18 2c2444 4a3c6c 74609c ac98cc"), ramp("140f1c 342a4c 58487c 84709c b4a4c4"), 0xff4050, s, b, (y) => { f.flat([[CX - 3, y - 9], [CX + 3, y - 9], [CX, y - 5], [CX + 3, y - 1], [CX - 3, y - 1], [CX, y - 5]], ramp("48080c 8c1820 d03438 f07060 ffc0a0"), { seam: false }); })),
  mire_toad: make(toad, true), walking_cap: make(mushroom), vault_bat: make(bat), reed_stalker: make(raptor, true), bandaged_king: make(mummy),
  living_lantern: make((f, s, b) => lantern(f, false, s, b)), elder_lantern: make((f, s, b) => lantern(f, true, s, b)), bronze_scarab: make(scarab, true), dune_harpy: make(harpy),
  quarry_golem: make((f, s, b) => golem(f, ROCK, ICE, 0.96, s, b)), velvet_vampire: make(vampire), ember_newt: make(newt, true), cinder_bones: make((f, s, b) => bones(f, ramp("100a0c 2c2024 4c3a3c 745c58 a88c80"), 0xffc040, s, b, true)),
  ash_hound: make(flameHound, true), slag_giant: make((f, s, b) => golem(f, ramp("140c0c 34221f 54393a 7c5a54 ac8a7c"), EMBER, 1.16, s, b, true)),
  rime_weaver: make((f, s, b) => spider(f, ICE, ramp("0c1830 24486c 4478a0 7cb0cc c4e4f0"), 0x4070ff, s, b, (y) => { f.ball(CX, y - 6, 3.4, 3, ICE, { bias: 0.5, seam: false }); for (const x of [-5, 0, 5]) f.limb(CX + x, y - 10, CX + x * 1.4, y - 15, 1.3, 0.3, ICE, { bias: 0.2 }); })),
  mute_wraith: make((f, s, b) => robed(f, { cx: CX, foot: FOOT, tall: 30, w: 6.4, hem: 9, cloth: ramp("1c3454 4470a0 78a8d4 b0d8f0 f4ffff"), trim: ICE, eye: 0xf0ffff, hand: ICE, ragged: true, float: 2, inside: ramp("060c1c 0c1830 142848 203c60 30547c") }, s, b)),
  frost_hydra: make(hydra, true), eclipse_lord: make(eclipse),
  hollow_priest: make((f, s, b) => robed(f, { cx: CX, foot: FOOT, tall: 31, w: 6.6, hem: 10, cloth: ramp("0c0c14 20202c 3a3a4a 5c5c70 8c8ca0"), trim: BRASS, eye: 0xa8ff48, held: (x) => { staff(f, x, FOOT, FOOT - 25, BRASS); const g = ramp("20500c 4c9c18 88e030 c8ff78 ffffe0"); f.limb(x, FOOT - 32, x, FOOT - 24, 1, 1, g).limb(x - 3, FOOT - 29, x + 3, FOOT - 29, 1, 1, g); } }, s, b)),
  thistle_imp: make(imp), ditch_crab: make(crab), gravel_mole: make(mole, true), bog_candle: make(candle), rust_moth: make((f, s, b) => moth(f, ramp("341408 7c3818 bc6028 e89450 fcd09c"), ramp("0c4440 1c847c 48c0a8 98e8d0 f0fff0"), s, b)),
  war_drummer: make(drummer), powder_keg: make(keg), sand_ray: make(ray, true), choir_of_teeth: make(choir), bridge_ogre: make(ogre), coral_knight: make(coralKnight), drowned_bell: make(bell), tide_serpent: make(tideSerpent, true),
  pearl_widow: make((f, s, b) => spider(f, ramp("4c4450 9c94a0 d4ccd0 f0ecec ffffff"), ramp("0c0a14 1e1a2c 383048 5c5070 887c98"), 0xff60a0, s, b, (y) => { for (const [x, yy] of [[-4, -8], [3, -9], [-1, -4], [5, -4], [-6, -3]]) f.ball(CX + x, y + yy, 1.6, 1.6, ramp("807090 c0a8c8 f0dcec ffffff ffffff"), { bias: 0.2 }); })),
  glass_stag: make(stag, true), mirror_twin: make(mirror), thorn_gardener: make(gardener), sun_moth: make((f, s, b) => moth(f, ramp("4c1808 a84414 f08428 ffc458 fff4b8"), ramp("a86010 f0b030 ffe070 fff8c0 ffffff"), s, b, true)), hourglass: make(hourglass), void_hound: make(voidHound, true),
  broken_sentinel: make(sentinel), star_eater: make(starEater),
  last_confessor: make((f, s, b) => { const red = ramp("20060a 541018 882028 b8403c e08068"); robed(f, { cx: CX, foot: FOOT, tall: 31, w: 6.6, hem: 10.4, cloth: red, trim: BRASS, eye: 0xffffff, held: (x) => { staff(f, x, FOOT, FOOT - 26, WOOD); f.ball(x, FOOT - 28, 2.6, 2.6, BRASS); f.ball(x, FOOT - 28, 1.1, 1.1, HOLLOW, { seam: false }); } }, s, b); f.limb(CX, FOOT - 17 + b, CX, FOOT - 9 + b, 1, 1, BRASS, { bias: 0.2 }).limb(CX - 3, FOOT - 14 + b, CX + 3, FOOT - 14 + b, 1, 1, BRASS, { bias: 0.2 }); }),
  nameless_king: make(king),
};

/** A picture in the colours of the other side. */
export function turnFigure(figure: Figure): Figure {
  figure.c.forEach((color, i) => { if (color !== EMPTY) figure.c[i] = turned(color); });
  return figure;
}

/** A lord: the body of its kind, larger and washed in a colour of its own. The eyes keep their fire. */
function lordly(from: Figure, color: number, size: number): Figure {
  const to = new Figure(Math.round(from.w * size), Math.round(from.h * size));
  const blend = (own: number, shift: number) => { const [a, b] = [(own >> shift) & 255, (color >> shift) & 255]; return Math.min(255, Math.round(a * 0.5 + ((a + 40) / 255) * b * 0.62)) << shift; };
  for (let y = 0; y < to.h; y += 1) for (let x = 0; x < to.w; x += 1) {
    const own = from.c[Math.floor(y / size) * from.w + Math.floor(x / size)];
    if (own !== undefined && own !== EMPTY) to.c[y * to.w + x] = blend(own, 16) | blend(own, 8) | blend(own, 0);
  }
  for (const { x, y, color: fire } of from.eyes) { const at = { x: Math.round(x * size), y: Math.round(y * size), color: fire }; to.dot(at.x, at.y, fire); to.eyes.push(at); }
  return to;
}

const made = new Map<string, Figure>();
/** `frame` 0-1 stands and breathes, 2-3 walks. Looks east unless told otherwise. */
export function creature(id: string, frame: number, west: boolean): Figure {
  const key = `${id}|${frame}|${west}`;
  let figure = made.get(key);
  if (!figure) {
    const art = CREATURES[ECHO_OF[id] ?? KIN_OF[id] ?? id] ?? CREATURES.rat;
    let plain = art.draw(frame < 2 ? 0 : frame === 2 ? 1 : 3, frame === 1 ? 1 : 0).fit(art.cx, art.foot);
    if (frame === 3) {
      // Some have a single step: they go back to standing between one and the next.
      const other = art.draw(1, 0).fit(art.cx, art.foot);
      if (other.c.length === plain.c.length && other.c.every((color, i) => color === plain.c[i])) plain = art.draw(0, 0).fit(art.cx, art.foot);
    }
    figure = (art.west ? !west : west) ? plain.mirror() : plain;
    if (ECHO_OF[id]) figure = turnFigure(figure.mirror());
    const lord = lordById(id);
    if (lord) figure = lordly(figure, parseInt(lord.colors[0].slice(1), 16), Math.min(1.7, lord.size));
    made.set(key, figure);
  }
  return figure;
}
