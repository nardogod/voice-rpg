import { WILD_ART } from "./creatureArt2";
import { FAR_ART } from "./creatureArt3";
import { CREATURE_ART, GREAT_AXE, SPEAR, STAFF, rearmed, type MonsterArt } from "./creatureArt";
import { Pix, darker, lighter } from "./pixelArt";
import type { Direction, EquipmentState, ItemDef, ItemPalette } from "../types";

const OUTLINE = "#1b1424";

// ---------------------------------------------------------------- characters
// h/H hair, s/S skin, e eye, t/T torso, p/P legs, b/B feet. Upper case is the shaded tone.
// Gear recolours these areas, so every item shows in every direction and walking frame.

type View = "south" | "north" | "east";
export type Pose = "idle" | "breathe" | "stepA" | "stepB";

const BODY: Record<View, string[]> = {
  south: [
    "................",
    "................",
    ".....hhhhhh.....",
    "....hhhhhhhh....",
    "....hhhhhhhH....",
    "....hssssssH....",
    "....ssessess....",
    "....ssessesS....",
    ".....sSSSSS.....",
    "....tttttttT....",
    "...ttttttttTT...",
    "...tTttttttTT...",
    "...s.tttttT.S...",
    ".....TTTTTT.....",
    ".....pppppP.....",
    ".....pp..pP.....",
    ".....pp..pP.....",
    ".....bb..bB.....",
    ".....bb..bB.....",
  ],
  north: [
    "................",
    "................",
    ".....hhhhhh.....",
    "....hhhhhhhh....",
    "....hhhhhhhH....",
    "....hhhhhhhH....",
    "....hhhhhhhH....",
    "....HhhhhhHH....",
    ".....HHHHHH.....",
    "....tttttttT....",
    "...ttttttttTT...",
    "...tTttttttTT...",
    "...s.tttttT.S...",
    ".....TTTTTT.....",
    ".....pppppP.....",
    ".....pp..pP.....",
    ".....pp..pP.....",
    ".....bb..bB.....",
    ".....bb..bB.....",
  ],
  east: [
    "................",
    "................",
    ".....hhhhhh.....",
    "....hhhhhhhh....",
    "....Hhhhhhhh....",
    "....Hhhhhsss....",
    "....HHhsssess...",
    "....HHssssess...",
    ".....HSSSSS.....",
    ".....Tttttt.....",
    ".....Tttttt.....",
    ".....TtTTtt.....",
    ".....TtssTt.....",
    ".....TTTTTT.....",
    "......Pppp......",
    "......Pppp......",
    "......Pppp......",
    "......Bbbb......",
    "......Bbbbb.....",
  ],
};

const EAST_STRIDE = [
  "......Pppp......",
  ".....PPppp......",
  ".....PP..pp.....",
  "....BB...bb.....",
  "....BB...bbb....",
];

// In gear art: 1/2/3 primary dark/mid/light, 4/6 secondary mid/dark, 5 accent.
const HELMET: Record<View, string[]> = {
  south: ["......2222......", ".....233222.....", "....23322221....", "....22255221....", "....44444446....", "....4......6...."],
  north: ["......2222......", ".....233222.....", "....23322221....", "....22222221....", "....22222221....", "....44444446....", "....62222216...."],
  east: ["......2222......", ".....223322.....", "....12223322....", "....12222255....", "....64444444....", "....624.........", "....64.........."],
};

const HAT = [
  ".........33.....",
  ".......2321.....",
  "......23221.....",
  ".....2322221....",
  "....44445446....",
  "..322222222211..",
  "...1111111111...",
];

const ROBE_SKIRT: Record<View, string[]> = {
  south: [".....455554.....", "....22222211....", "....22322211....", "....22322211....", "....44444466...."],
  north: [".....444444.....", "....22222211....", "....22322211....", "....22322211....", "....44444466...."],
  east: [".....445544.....", ".....122222.....", "....1123222.....", "....11232222....", "....66444444...."],
};

const SHIELD = ["44444", "42324", "42524", "45554", "42524", ".464.", "..6.."];
const BUCKLER = [".444.", "42324", "42524", "42224", ".666."];

/** Drawn as held in the hand on the viewer's left; `grip` is the pixel that sits in the hand. */
const WEAPONS: Record<string, { rows: string[]; grip: [number, number] }> = {
  sword: { rows: ["3..", "32.", "32.", "32.", "32.", "32.", "32.", "555", ".6."], grip: [1, 8] },
  axe: { rows: [".24.", "324.", "324.", "3.6.", "..4.", "..4.", "..6.", "..4."], grip: [2, 6] },
  club: { rows: ["22", "32", "32", "31", "21", ".4", ".6"], grip: [1, 5] },
  mace: { rows: [".5.", "523", "325", ".5.", ".4.", ".4.", ".6.", ".4."], grip: [1, 6] },
  wand: { rows: [".5.", "535", ".2.", ".4.", ".4.", ".6."], grip: [1, 4] },
  rod: { rows: [".22.", "2.5.", "2...", ".22.", "..4.", "..6.", "..4.", "..4.", "..6.", "..4.", "..4."], grip: [2, 6] },
  dagger: { rows: [".3", "32", "32", "32", "55", ".6"], grip: [1, 5] },
  spear: { rows: [".3.", "32.", "32.", ".5.", ".4.", ".4.", ".6.", ".4.", ".4.", ".6.", ".4.", ".4."], grip: [1, 7] },
  bow: { rows: [".25", "2.5", "2.5", "4.5", "4.5", "4.5", "2.5", "2.5", ".25"], grip: [0, 4] },
};

const HAND: Record<View, [number, number]> = { south: [1, 12], north: [14, 12], east: [14, 12] };
const SHIELD_AT: Record<View, [number, number]> = { south: [10, 9], north: [1, 9], east: [3, 9] };

const CHAR_W = 20;
const CHAR_H = 24;
const OX = 2;
const OY = 3;
/** Row of the sprite that rests on the bottom row of the tile. */
export const CHAR_BASELINE = OY + 19;

function gearColors(palette: ItemPalette): Record<string, string> {
  return {
    "1": darker(palette.primary),
    "2": palette.primary,
    "3": lighter(palette.primary),
    "4": palette.secondary,
    "5": palette.accent,
    "6": darker(palette.secondary),
  };
}

function weaponArt(item: ItemDef) {
  const key = item.visual.shape === "mace" ? "mace" : (item.weaponFamily ?? "sword");
  return WEAPONS[key] ?? WEAPONS.sword;
}

/** One colour for each mastered craft; the last is the Max Cape, trimmed in gold. */
const CAPES = ["#6b5a4a", "#4f7a4a", "#3f6fa8", "#7a4a9a", "#a8364a", "#1f1a2e"];
const CAPE: Record<View, string[]> = {
  north: ["....yyyyyyyy....", "...cccccccccc...", "...cCcccccCcc...", "...cCcccccCcc...", "...ccCcccCccc...", "..cccCcccCcccc..", "..cCccccccccCc..", "..cCccccccccCc..", "..yyyyyyyyyyyy.."],
  south: ["...cy......yc...", "...c........c...", "...c........c...", "...c........c...", "..cc........cc..", "..cc........cc..", "..cc........cc..", "..cc........cc..", "..yy........yy.."],
  east: ["....yyy.........", "...cccc.........", "...ccCc.........", "..cccCc.........", "..ccCcc.........", ".cccCcc.........", ".ccCccc.........", ".ccCccc.........", ".yyyyyy........."],
};

export function buildCharacter(equipment: EquipmentState, facing: Direction, pose: Pose, cape = 0): Pix {
  const view: View = facing === "west" ? "east" : facing;
  const { head, armor, legs, boots, shield, weapon } = equipment;
  const torso = armor?.visual.palette.primary ?? "#b9b2a6";
  const cloth = legs?.visual.palette.primary ?? "#8d6f56";
  const feet = boots?.visual.palette.primary ?? "#d99f78";
  const colors: Record<string, string> = {
    h: "#7a4a2c",
    H: "#55301f",
    s: "#f3bf94",
    S: "#cf8f6b",
    e: "#2a1a2e",
    t: torso,
    T: darker(torso, 0.3),
    p: cloth,
    P: darker(cloth, 0.3),
    b: feet,
    B: darker(feet, 0.3),
  };
  const pix = new Pix(CHAR_W, CHAR_H);
  const body = BODY[view];
  const robe = armor?.visual.shape === "robe";
  const upperDrop = pose === "breathe" ? 1 : 0;
  const stepping = pose === "stepA" || pose === "stepB";

  // Legs first: the upper body overlaps them when breathing.
  const lower = view === "east" && stepping && pose === "stepA" ? EAST_STRIDE : body.slice(14);
  lower.forEach((row, index) => {
    for (let x = 0; x < row.length; x += 1) {
      const color = colors[row[x]];
      if (!color) continue;
      const lifted = view !== "east" && stepping && (pose === "stepA" ? x < 8 : x >= 8) && index > 0;
      pix.set(OX + x, OY + 14 + index - (lifted ? 1 : 0), color);
    }
  });

  const top = OY + upperDrop;
  const cloak = cape > 0 ? CAPES[Math.min(cape, CAPES.length) - 1] : null;
  const capeColors = cloak ? { c: cloak, C: darker(cloak, 0.3), y: cape >= CAPES.length ? "#ffd84a" : lighter(cloak, 0.3) } : null;
  if (capeColors && view !== "north") pix.stamp(CAPE[view], OX, top + 8, capeColors);
  pix.stamp(body.slice(0, 14), OX, top, colors);
  if (armor) {
    const gear = gearColors(armor.visual.palette);
    if (robe) {
      pix.stamp(ROBE_SKIRT[view], OX, OY + 13, gear);
    } else {
      pix.stamp([view === "east" ? ".....644444....." : "....44444446...."], OX, top + 9, gear);
      if (view === "south") pix.stamp([".......55......."], OX, top + 11, gear);
      pix.stamp([".....666666....."], OX, top + 13, gear);
    }
  }
  if (equipment.amulet) {
    const { primary, secondary } = equipment.amulet.visual.palette;
    const row = top + 9;
    if (view === "south") { pix.set(OX + 6, row, secondary); pix.set(OX + 9, row, secondary); pix.rect(OX + 7, row + 1, 2, 2, primary); }
    else if (view === "north") pix.rect(OX + 6, row - 1, 4, 1, secondary);
    else { pix.set(OX + 8, row, secondary); pix.rect(OX + 9, row + 1, 1, 2, primary); }
  }
  if (capeColors && view === "north") pix.stamp(CAPE.north, OX, top + 8, capeColors);
  if (head) {
    const gear = gearColors(head.visual.palette);
    if (head.visual.shape === "hat") pix.stamp(HAT, OX, top - 2, gear);
    else pix.stamp(HELMET[view], OX, top, gear);
  }
  if (shield) {
    const [x, y] = SHIELD_AT[view];
    pix.stamp(shield.visual.shape === "buckler" ? BUCKLER : SHIELD, OX + x, top + y, gearColors(shield.visual.palette));
  }
  if (weapon) {
    const art = weaponArt(weapon);
    const mirror = view !== "south";
    const [hx, hy] = HAND[view];
    const gripX = mirror ? art.rows[0].length - 1 - art.grip[0] : art.grip[0];
    pix.stamp(art.rows, OX + hx - gripX, top + hy - art.grip[1], gearColors(weapon.visual.palette), mirror);
    pix.set(OX + hx, top + hy, colors.s);
    pix.set(OX + hx + (mirror ? -1 : 1), top + hy, colors.s);
    if (view === "east") {
      // Arm reaching forward, so the weapon stays clear of the face.
      pix.rect(OX + 9, top + hy - 1, 4, 1, colors.t);
      pix.rect(OX + 9, top + hy, 4, 1, colors.T);
      pix.set(OX + 13, top + hy, colors.s);
    }
  }
  pix.outline(OUTLINE);
  return facing === "west" ? pix.mirrored() : pix;
}

const characterCache = new Map<string, HTMLCanvasElement>();

export function characterSprite(equipment: EquipmentState, facing: Direction, pose: Pose, cape = 0): HTMLCanvasElement {
  const { head, armor, legs, boots, shield, weapon, amulet } = equipment;
  const key = [head, armor, legs, boots, shield, weapon, amulet].map((item) => item?.id ?? "").join("|") + `|${facing}|${pose}|${cape}`;
  let sprite = characterCache.get(key);
  if (!sprite) {
    if (characterCache.size > 400) characterCache.clear();
    sprite = buildCharacter(equipment, facing, pose, cape).toCanvas();
    characterCache.set(key, sprite);
  }
  return sprite;
}

// ---------------------------------------------------------------- monsters
// Drawn facing east. m body, l light, d dark, w white, n nose, k pink, e eye.


const RAT_BODY = [
  "..................",
  "............mm....",
  "...........mkkm...",
  ".....mmmm..mkkmm..",
  "...mmllllmmmmmmmm.",
  "..mmllllllmmmmemm.",
  "..mmmllllmmmmmmmmk",
  "..dmmmmmmmmmmlll..",
  "..ddmmmmmmmmdll...",
  "...ddddddddd......",
];

const WOLF_BODY = [
  "...............m.m..",
  "..............dmmm..",
  "..............mlmmm.",
  ".............mmmemm.",
  ".............mmmmmmn",
  ".....mmmmmmmmmmllll.",
  "....mmlllllmmmmlww..",
  "....mllllllmmmmll...",
  "....mmmmmmmmmmml....",
  "....mmmmmmmmmmml....",
  "....dmmmdddddmmd....",
];

// c/C hood or helmet, b/d beard, s/S skin, e eye, j armour, y buckle, p trousers, k boots, a metal, h handle.
const DWARF_BODY = [
  "....cccccc........",
  "...ccccccCC.......",
  "..ccccccccCC......",
  "..cbssssssCC...aa.",
  "..bbssesse..aaaaaa",
  "..bbsssSSs.aa..h.a",
  "..bbbbbbbbb....h..",
  ".jjbbbbbbbd....h..",
  "jjjjbbbbbbdjj..h..",
  "jjjjjbbbbdjjjjss..",
  "ssjjjjbbdjjjjjss..",
  "ss.gggyyggg....h..",
  "...jjjjjjjj....h..",
];

const SOLDIER_BODY = [
  "...a.ccccc.a......",
  "...aacccccaa......",
  "..acccccccCa......",
  "..ccccccccCC..aaa.",
  "..cbssesseC..aaaaa",
  "..bbsssSSs...aaaha",
  "..bbbbbbbbb...aah.",
  ".jjbbbbbbbd....h..",
  "jjjjbbbbbbdjj..h..",
  "jjjjjbbbbdjjjjss..",
  "ssjjjjbbdjjjjjss..",
  "ss.gggyyggg....h..",
  "...jjjjjjjj....h..",
];

const DWARF_LEGS = ["...ppp..ppp.......", "...kkk..kkkk......"];
const DWARF_STEP = ["..ppp....ppp......", "..kkk....kkkk....."];

const ORC_BODY = [
  ".....hhhh...........",
  "....ggggggg.........",
  "...gggggggGg........",
  "...gggeeggeeg....aa.",
  "..gggggggggGG...aaaa",
  "...ggwGGGGwG....aaaa",
  "....GgggggG.....aaa.",
  "..ggaaaaaaaggg..aa..",
  ".ggggaaaaaaggggg.h..",
  ".ggGgaaAAaagGgggsh..",
  ".gg.gaaaaaag..gggg..",
  ".gg..ttyytt.....h...",
  ".gg..lllllll....h...",
];
const ORC_LEGS = [".....lll.lll........", ".....ggg.ggg........", "....GGG..GGGG......."];
const ORC_STEP = ["....lll...lll.......", "....ggg...ggg.......", "...GGG....GGGG......"];

const SPIDER_CORE = [
  "......................",
  "......................",
  "........mmmmmm........",
  "......mmlllmmmmm......",
  "......mlllmmmmmm......",
  ".....mmllmrrmmmmm.....",
  ".....mmmmmmmmmmmm.....",
  ".....mmmmmrrmmmmm.....",
  "......dmmmmmmmmd......",
  ".......dmmmmmmd.......",
  "........mmmmmm........",
  "........eemmee........",
  "........meeeem........",
  ".........w..w.........",
];
const SPIDER_LEGS = [
  "...k..............k...",
  "..k.k............k.k..",
  ".k...k..........k...k.",
  ".k...kk........kk...k.",
  "k..k..............k..k",
  "k.k.kk..........kk.k.k",
  "..k................k..",
  ".k..kk..........kk..k.",
  ".k.k..............k.k.",
  "k..k.kk........kk.k..k",
  "k.k..k..........k..k.k",
  "..k..k..........k..k..",
  ".k...k..........k...k.",
  "....k............k....",
];

// The boss is a head taller than everyone else.
const WARLORD_BODY = [
  "........y..y..y...........",
  "........yyyyyyy...........",
  "......h.yryyyry.h.........",
  "......hhggggggghh.........",
  ".......gggggggGg......aa..",
  "......ggeeggeegGg....aaaa.",
  "......ggeeggeegGg...aaaaaa",
  "......ggggGGgggGG...aaaaaa",
  "......gwgGGGGgwG....aaaaaa",
  "....r..wGGGGGGw..r..aaaaa.",
  "..wrrrr.gggggG.rrrrw.aah..",
  "..rrrrraaaaaaaarrrrr..h...",
  ".wrrrraaaAaaAaaarrrrw.h...",
  ".gggr.aaaAaaAaaa.rggggh...",
  ".gGg..aaaaaaaaaa..gggsh...",
  ".gGg..AaaAyyAaaA....s.h...",
  ".ggg..AAAAyyAAAA......h...",
  ".sss..tttttttttt......h...",
  "......rrrrRRrrrr......h...",
  "......rrrr..rrrr......h...",
  "......rrrr..rrrr......h...",
];
const WARLORD_LEGS = ["......gggG..gggG..........", ".....aaaaa..aaaaa.........", ".....AAAAA..AAAAAA........"];
const WARLORD_STEP = [".....gggG....gggG.........", "....aaaaa....aaaaa........", "....AAAAA....AAAAAA......."];

const layered = (under: string[], over: string[]) =>
  over.map((row, y) => [...row].map((char, x) => (char === "." ? (under[y]?.[x] ?? ".") : char)).join(""));

const ORC_COLORS = {
  g: "#6fa03c", G: "#4c7530", h: "#2d2430", e: "#ff4d3d", w: "#f7f0dc", a: "#a9a3a0", A: "#6d6468",
  s: "#8a5a36", t: "#5a3a26", y: "#f2c84b", l: "#7a4f33",
};
const orcKin = (held: string[], colors: Record<string, string>): MonsterArt => ({
  frames: [ORC_LEGS, ORC_STEP].map((legs) => [...rearmed(ORC_BODY, held), ...legs]),
  colors: { ...ORC_COLORS, ...colors },
});

export const MONSTER_ART: Record<string, MonsterArt> = {
  ...CREATURE_ART,
  ...WILD_ART,
  ...FAR_ART,
  orc_spearman: orcKin(SPEAR, { g: "#86a544", G: "#5c7a30", h: "#7a4f33", A: "#7a5a3a", l: "#6d5a34", a: "#b08a5a" }),
  orc_shaman: orcKin(STAFF, { g: "#5f9a5a", G: "#3f6f48", h: "#e9dfc4", a: "#5a4a9a", A: "#40347a", t: "#40347a", l: "#40347a", o: "#7cd0ff", O: "#eaffff", e: "#bfe8ff" }),
  orc_berserker: orcKin(GREAT_AXE, { g: "#7f9a30", G: "#586f22", h: "#c4302a", A: "#8e2a2a", t: "#6e1f2c", l: "#6e1f2c" }),
  rat: {
    colors: { m: "#8c7566", l: "#ab9482", d: "#645049", k: "#e79a93", e: "#ff4d4d" },
    frames: [
      [...RAT_BODY.slice(0, 7), "k" + RAT_BODY[7].slice(1), "k" + RAT_BODY[8].slice(1), ".kk" + RAT_BODY[9].slice(3), "....kk....kk......"],
      [...RAT_BODY.slice(0, 5), "k" + RAT_BODY[5].slice(1), "k" + RAT_BODY[6].slice(1), ".k" + RAT_BODY[7].slice(2), RAT_BODY[8], RAT_BODY[9], ".....kk..kk......."],
    ],
  },
  wolf: {
    colors: { m: "#7d8794", l: "#a9b4bf", d: "#535c6b", w: "#f1f4f6", n: "#2a2230", e: "#ffd23f" },
    frames: [
      [
        ...WOLF_BODY.slice(0, 4),
        ".mm" + WOLF_BODY[4].slice(3),
        ".mmm" + WOLF_BODY[5].slice(4),
        "..dm" + WOLF_BODY[6].slice(4),
        ...WOLF_BODY.slice(7),
        "....dm.m....dm.m....",
        "....dm.m....dm.m....",
        "....dd.dd...dd.dd...",
      ],
      [
        ...WOLF_BODY.slice(0, 5),
        "..mm" + WOLF_BODY[5].slice(4),
        ".mmm" + WOLF_BODY[6].slice(4),
        ".dm." + WOLF_BODY[7].slice(4),
        ...WOLF_BODY.slice(8),
        "....dm.m....dm.m....",
        "...dm..m...dm..m....",
        "...dd..dd..dd..dd...",
      ],
    ],
  },
  dwarf: {
    colors: {
      c: "#a5482f", C: "#7a3025", b: "#d9803a", d: "#a85a2c", s: "#f0b98e", S: "#c98566", e: "#2a1a2e",
      j: "#6d5a8a", g: "#4a3426", y: "#f2c84b", p: "#5a4636", k: "#33262a", a: "#b4bfca", h: "#8a5a36",
    },
    frames: [[...DWARF_BODY, ...DWARF_LEGS], [...DWARF_BODY, ...DWARF_STEP]],
  },
  dwarf_soldier: {
    colors: {
      c: "#8fa0b3", C: "#5f6f85", b: "#c9c2b8", d: "#958c86", s: "#f0b98e", S: "#c98566", e: "#2a1a2e",
      j: "#4f7396", g: "#33465e", y: "#f2c84b", p: "#46505e", k: "#2b2f3a", a: "#dfe6ec", h: "#7a4f33",
    },
    frames: [[...SOLDIER_BODY, ...DWARF_LEGS], [...SOLDIER_BODY, ...DWARF_STEP]],
  },
  orc: {
    colors: {
      g: "#6fa03c", G: "#4c7530", h: "#2d2430", e: "#ff4d3d", w: "#f7f0dc", a: "#a9a3a0", A: "#6d6468",
      s: "#8a5a36", t: "#5a3a26", y: "#f2c84b", l: "#7a4f33",
    },
    frames: [[...ORC_BODY, ...ORC_LEGS], [...ORC_BODY, ...ORC_STEP]],
  },
  orc_warlord: {
    colors: {
      g: "#5f8f3a", G: "#3f6429", h: "#6b4429", e: "#ffd23d", w: "#f7f0dc", a: "#8d95a3", A: "#565d6e",
      s: "#8a5a36", t: "#4a2f22", y: "#f2c84b", r: "#a8323a", R: "#6e1f2c",
    },
    frames: [[...WARLORD_BODY, ...WARLORD_LEGS], [...WARLORD_BODY, ...WARLORD_STEP]],
  },
  giant_spider: {
    colors: { m: "#5b4a78", l: "#8571a8", d: "#3f3258", k: "#7a68a0", r: "#ff4d5e", e: "#ff4d5e", w: "#f1e9dc" },
    frames: [
      layered(SPIDER_LEGS, SPIDER_CORE),
      layered([...SPIDER_LEGS.slice(1), SPIDER_LEGS[0].replace(/k/g, ".")], SPIDER_CORE),
    ],
  },
};

/** Other players' clients can announce unknown monsters; those are drawn as a rat instead of failing. */
export function buildMonster(templateId: string, frame: number, facingWest: boolean): Pix {
  const art = MONSTER_ART[templateId] ?? MONSTER_ART.rat;
  const rows = art.frames[frame % art.frames.length];
  const pix = new Pix(rows[0].length + 2, rows.length + 2);
  pix.stamp(rows, 1, 1, art.colors);
  pix.outline(OUTLINE);
  return facingWest ? pix.mirrored() : pix;
}

/** Only the eyes, in the same place as on the full picture: what shows of a monster in the dark. */
export function monsterEyes(templateId: string, frame: number, facingWest: boolean): HTMLCanvasElement {
  const key = `eyes|${templateId}|${frame}|${facingWest}`;
  let sprite = monsterCache.get(key);
  if (!sprite) {
    const art = MONSTER_ART[templateId] ?? MONSTER_ART.rat;
    const rows = art.frames[frame % art.frames.length];
    const pix = new Pix(rows[0].length + 2, rows.length + 2);
    pix.stamp(rows, 1, 1, { e: art.colors.e === "#2a1a2e" ? "#ffd84a" : art.colors.e });
    sprite = (facingWest ? pix.mirrored() : pix).toCanvas();
    monsterCache.set(key, sprite);
  }
  return sprite;
}

const monsterCache = new Map<string, HTMLCanvasElement>();

export function monsterSprite(templateId: string, frame: number, facingWest: boolean): HTMLCanvasElement {
  const key = `${templateId}|${frame}|${facingWest}`;
  let sprite = monsterCache.get(key);
  if (!sprite) {
    sprite = buildMonster(templateId, frame, facingWest).toCanvas();
    monsterCache.set(key, sprite);
  }
  return sprite;
}
