import { BELLS, LEVERS } from "../content/mysteries";
import { TILE_GRID, WORLD_H, isTurned, turnSpot, zoneAt } from "../content/data";
import type { MaterialId, TileType } from "../types";
import { EMPTY, ramp, type Figure } from "./figures/brush";
import { turnFigure } from "./figures/creatures";
import * as land from "./figures/land";
import { hash } from "./pixelArt";
import { figureCanvas } from "./sprite";
import { cutOf } from "./cast/record";
import { plan } from "./cast/studio";
import { FUR } from "./cast/stuff";
import type { Stroke } from "./figures/brush";

/** Which drawing stands on which tile. */
const made = new Map<string, HTMLCanvasElement>();
/** The place a tile belongs to, whichever side of the world it is on. */
const homeOf = (x: number, y: number) => { const spot = isTurned(y) ? turnSpot(x, y) : { x, y }; return zoneAt(spot.x, spot.y); };
/** On the other side everything stands in other colours. */
let beyond = false;
const kindOf = (name: string): string => /^(fell|oak)/.test(name) ? "oak" : name.startsWith("node") ? (/fiber|cotton/.test(name) ? "flax" : "vein") : name.replace(/[^a-z_].*$/, "").replace(/(true|false|shut)$/, "").replace(/_.*$/, "");
const cut = (name: string, cx: number, foot: number, draw: () => Figure, dye?: (stroke: Stroke) => Stroke): HTMLCanvasElement => {
  const key = beyond ? `beyond,${name}` : name;
  let sprite = made.get(key);
  if (!sprite) {
    const wash = beyond ? ("beyond" as const) : undefined;
    const fitted = draw().fit(cx, foot);
    made.set(key, (sprite = figureCanvas(beyond ? turnFigure(fitted) : fitted)));
    const [half, up] = [fitted.w, (fitted.h - 2) * 2];
    plan(sprite, () => {
      const kind = kindOf(name);
      const order = cutOf(draw, cx, foot, false, FUR[kind] ?? "stone", kind === "tent" ? "leather" : FUR[kind] === "wood" ? "wood" : FUR[kind] === "iron" ? "iron" : "stone");
      return { kind: "cut", wash, cut: { ...order, strokes: dye ? order.strokes.map(dye) : order.strokes, box: { half, up, down: 4 }, plain: kind === "oak" || kind === "spruce" } };
    });
  }
  return sprite;
};

/** Glowing crystals grow on some cave walls that face the player. */
export function isCrystal(x: number, y: number): boolean {
  return TILE_GRID[y]?.[x] === "cave_wall" && TILE_GRID[y + 1]?.[x] === "cave_floor" && hash(x, y, 61) > (y >= WORLD_H ? 0.8 : zoneAt(x, y) === "mine" ? 0.72 : 0.86);
}

const ROCKY = land.VEIN;
const NODES: Partial<Record<MaterialId, () => Figure>> = {
  ore: () => land.vein(ROCKY, ramp("4c2010 a05428 d88a4a f4b878 ffe4c0")),
  blackore: () => land.vein(ramp("0c0a12 221e2c 3c3648 5c5468 88809c"), ramp("2c1050 6830a8 a86af0 d4a8ff f8ecff")),
  wood: () => land.log(ramp("1c120e 46301e 6e4e30 946e44 bc9864"), ramp("4c3018 94683c c8985c e8c98a fcecc0")),
  ironwood: () => land.log(ramp("120c14 2c2230 4c3e50 6c5c70 94849c"), ramp("2c2438 5c5078 8c80b0 b7a7d8 e4dcfc")),
  silverore: () => land.vein(ROCKY, ramp("28344c 5c7088 9cb0c4 dfe9f4 ffffff")),
  starore: () => land.vein(ramp("10142c 222c54 384678 5468a0 8498cc"), ramp("6c4410 b88424 f0c040 ffe48c fffbe0")),
  voidore: () => land.vein(ramp("0c0814 1c1228 302040 4c345c 74587c"), ramp("4c0828 a01c50 ff4d8a ff9cc0 ffe4f0")),
  oak: () => land.log(ramp("180c08 3a1c10 5c3018 80482c a86a44"), ramp("5c2c10 a05c2c d89050 f0b878 ffe4c0")),
  amberwood: () => land.log(ramp("2c1408 5c2c10 8c4c1c c07830 e4a858"), ramp("6c3008 b86818 f0a838 ffd86a fff6c8")),
  glasswood: () => land.log(ramp("0c2430 1c4858 347484 5ca4ac 9cd8d8"), ramp("28586a 5ab0b8 a0e4e4 e0ffff ffffff")),
  cotton: () => land.flax(ramp("1c2810 3c5020 647c38 8ca458 b8cc88"), ramp("988870 ccc0ac f0e8dc ffffff ffffff")),
  sunfiber: () => land.flax(ramp("2c2008 5c4410 8c6c1c bc9c38 e4cc70"), ramp("882c08 d86418 ffa830 ffdc70 fffbe0")),
  voidfiber: () => land.flax(ramp("180c24 301c48 503470 7c549c b088cc"), ramp("581048 a82c88 f060c0 ffa8e4 ffe8fc")),
  fiber: () => land.flax(ramp("14280c 2c5420 4c8434 74b050 a8d880"), ramp("202c60 4460a8 7090e0 a4bcf8 e4f0ff")),
  moonfiber: () => land.flax(ramp("141c3c 2c4070 4c68a8 7c98d8 b4ccf8"), ramp("4c7488 90b8c8 c8e8f0 f0ffff ffffff")),
};
export const nodeSprite = (material: MaterialId): HTMLCanvasElement => cut(`node ${material}`, land.MIDDLE, land.FLOOR, NODES[material] ?? NODES.ore!);
/** Trees one can fell: the shapes of the woods, in the colours of what they give. */
const CROWNS: Partial<Record<MaterialId, [leaves: string, bark: string, spruce?: boolean]>> = {
  wood: ["24401c 3c6c28 5c9438 8cc04c c8e47c", "2a1a10 4c3420 6e4e30 946e44 bc9864"], oak: ["5c2c10 8c4818 b86c24 dc9c3c f8d470", "180c08 3a1c10 5c3018 80482c a86a44"],
  ironwood: ["28304c 40507c 5c78a8 8ca8d0 d0e4fc", "120c14 2c2230 4c3e50 6c5c70 94849c", true], amberwood: ["8c3808 c06810 ec9c20 ffcc50 fff4b0", "2c1408 5c2c10 8c4c1c c07830 e4a858"], glasswood: ["1c5868 38909c 6cc8cc b0f0ec ffffff", "0c2430 1c4858 347484 5ca4ac 9cd8d8", true],
};
export function woodSprite(material: MaterialId, seed: number): HTMLCanvasElement {
  beyond = false;
  const [leaves, bark, spruce] = CROWNS[material] ?? CROWNS.wood!;
  return cut(`fell ${material}${seed}`, spruce ? 26 : 33, spruce ? 84 : 75, () => {
    const figure = spruce ? land.spruce(seed) : land.oak(seed);
    const [crown, trunk] = [ramp(leaves), ramp(bark)];
    figure.c.forEach((color, i) => {
      if (color === EMPTY) return;
      const [r, g, b] = [color >> 16, (color >> 8) & 255, color & 255];
      const step = Math.min(4, Math.floor(((r * 0.3 + g * 0.6 + b * 0.1) / 190) * 5));
      figure.c[i] = (g > r * 1.04 ? crown : trunk)[step];
    });
    return figure;
  }, (stroke) => {
    if (!("tones" in stroke)) return stroke;
    const [r, g] = [stroke.tones[2] >> 16, (stroke.tones[2] >> 8) & 255];
    return { ...stroke, tones: ramp(g > r * 1.04 ? leaves : bark) };
  });
}
export const gravestoneSprite = (): HTMLCanvasElement => cut("grave", land.MIDDLE, land.FLOOR, land.gravestone);
export const pineSprite = (): HTMLCanvasElement => cut("spruce1,0", 26, 84, () => land.spruce(1));
export const treeSprite = (): HTMLCanvasElement => cut("oak1,0", 33, 75, () => land.oak(1));

let openDoor: (x: number, y: number) => boolean = () => false;
/** Dungeon doors and the chest follow the run of whoever is playing. */
export function showOpenDoors(isOpen: (x: number, y: number) => boolean): void { openDoor = isOpen; }
/** Whether a lever is down, an altar lit or a hoard emptied, for whoever is playing. */
let spent: (x: number, y: number) => boolean = () => false;
export function showSpent(isIt: (x: number, y: number) => boolean): void { spent = isIt; }
/** How a thing stands right now: a door open or shut, a brazier lit or cold. */
export const isOpenNow = (tile: TileType, x: number, y: number): boolean => (tile === "gate" ? gateOpen : tile === "rift" ? isTurned(y) || spent(x, y) : tile === "crawl_gate" || tile === "stone_door" || tile === "chest" ? openDoor(x, y) : spent(x, y));
let gateOpen = false;
/** The gate opens for each character on their own, so the drawing follows whoever is playing. */
export function showGateOpen(open: boolean): void { gateOpen = open; }

const standing = (key: string, draw: () => Figure) => cut(key, land.MIDDLE, land.FLOOR, draw);

const enlarged = new Map<string, HTMLCanvasElement>();
/** The classic picture has no drawings of its own for the large buildings: it shows a house, larger. */
function larger(key: string, from: HTMLCanvasElement, by: number): HTMLCanvasElement {
  const known = enlarged.get(key);
  if (known) return known;
  const canvas = document.createElement("canvas");
  [canvas.width, canvas.height] = [Math.round(from.width * by), Math.round(from.height * by)];
  const c = canvas.getContext("2d");
  if (c) { c.imageSmoothingEnabled = false; c.drawImage(from, 0, 0, canvas.width, canvas.height); }
  enlarged.set(key, canvas);
  return canvas;
}
/** The standing object on a tile, or null. Sprites are centred and rest on the tile's bottom edge. */
export function objectSprite(tile: TileType, x: number, y: number, now: number): HTMLCanvasElement | null {
  beyond = isTurned(y);
  switch (tile) {
    case "tree": {
      const kind = Math.floor(hash(x, y, 62) * 5);
      const sway = [0, 0, 1, 1, 0, 0, -1, -1][Math.floor(now / 480 + x * 0.7 + y * 1.3) % 8];
      return kind >= 3 ? cut(`spruce${kind},${sway}`, 26, 84, () => land.spruce(kind, sway)) : cut(`oak${kind},${sway}`, 33, 75, () => land.oak(kind, sway));
    }
    case "cave_wall": return isCrystal(x, y) ? standing(`crystal${x % 2}`, () => land.crystal(x % 2)) : null;
    case "cactus": if (homeOf(x, y) === "mirage") { const kind = (x * 7 + y) % 6; const sway = [0, 0, 1, 1, 0, 0, -1, -1][Math.floor(now / 480 + x) % 8]; return cut(`palm${kind},${sway}`, 33, 80, () => land.palm(kind, sway)); }
      return standing(`cactus${(x * 7 + y) % 6}`, () => land.cactus((x * 7 + y) % 6));
    case "tomb": return standing("tomb", land.tomb);
    case "dummy": return standing("dummy", land.dummy);
    case "tent": return cut("tent", 36, land.FLOOR, land.tent);
    case "gate": return standing(`gate${gateOpen}`, () => land.gate(gateOpen));
    case "crawl_door": return standing("stairs", () => land.arch("stairs"));
    case "crawl_gate": { const open = openDoor(x, y); return standing(`bars${open}`, () => land.arch(open ? "open" : "bars")); }
    case "stairs_up": return standing("steps_up", () => land.steps(false));
    case "stairs_down": return standing("steps_down", () => land.steps(true));
    case "lever": { const down = spent(x, y); const id = LEVERS.find((entry) => entry.x === x && entry.y === y)?.id ?? "sun"; return standing(`lever_${id}${down}`, () => land.lever(down, land.KNOBS[id])); }
    case "altar": { const lit = spent(x, y); return standing(`altar${lit}`, () => land.altar(lit)); }
    case "ship": return cut("ship", land.SHIP[0], land.SHIP[1], land.ship);
    case "bell": { const tone = BELLS.find((entry) => entry.x === x && entry.y === y)?.tone ?? 0; return standing(`bell${tone}`, () => land.bell(tone)); }
    case "brazier": { const lit = spent(x, y); return standing(`brazier${lit}${lit ? Math.floor(now / 160) % 3 : 0}`, () => land.brazier(lit, Math.floor(now / 160) % 3)); }
    case "slab": { const read = spent(x, y); return standing(`slab${read}`, () => land.slab(read)); }
    case "waystone": { const known = spent(x, y); return standing(`way${known}`, () => land.waystone(known)); }
    case "rift": { const open = isTurned(y) || spent(x, y); return standing(`rift${open}`, () => land.throne(open)); }
    case "bookshelf": return standing("shelf", land.shelf);
    case "epitaph": return standing("grave", land.gravestone);
    case "stone_door": { const open = openDoor(x, y); return standing(`bars${open}`, () => land.arch(open ? "open" : "bars")); }
    case "hoard": { const open = spent(x, y); return standing(`chest${open}`, () => land.chest(open)); }
    case "chest": { const open = openDoor(x, y); return standing(`chest${open}`, () => land.chest(open)); }
    case "dead_tree": { const kind = Math.floor(hash(x, y, 63) * 4); return cut(`dead${kind}`, 29, 69, () => land.deadTree(kind + 1)); }
    case "torch": { const frame = (Math.floor(now / 130) + x) % 4; return cut(`torch${frame}`, 10, 43, () => land.torch(frame)); }
    case "house": if (homeOf(x, y) === "mirage") return cut(`adobe${(x + y) % 2}`, 42, 92, () => land.adobe(land.CLOTHS[(x + y) % 2]));
      return cut(`house${y % 2}`, 42, 96, () => land.cottage(y % 2 ? "blue" : "red"));
    case "temple": case "keep": case "inn": case "smithy": case "mill": case "barn": return larger(`house${tile}`, cut(`house${tile === "keep" || tile === "temple" ? 1 : 0}`, 42, 96, () => land.cottage(tile === "keep" || tile === "temple" ? "blue" : "red")), { keep: 2.6, temple: 2.2, inn: 1.9, barn: 1.5, mill: 1.5, smithy: 1.4 }[tile]);
    case "statue": return standing("grave", land.gravestone);
    case "lamp": return cut("torch0", 10, 43, () => land.torch(0));
    case "merchant": return standing("stall", land.stall);
    case "board": return cut("board", 20, 40, land.board);
    case "fountain": { const frame = Math.floor(now / 180) % 4; return cut(`well${frame}`, 28, 53, () => land.well(frame)); }
    default: return null;
  }
}
