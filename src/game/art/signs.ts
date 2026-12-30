import { Pix } from "./pixelArt";
import type { Service } from "../content/shops";

/** The pictures on the signs of the shops: one look tells what is sold, with nothing to read. */
const INK: Record<string, string> = {
  o: "#2a1a1e", w: "#fff6e0", s: "#6d7688", S: "#b8c4d4", y: "#f0b83a", Y: "#ffe58a", b: "#a5693a", B: "#d49a5c",
  r: "#d63a44", R: "#ff9a94", g: "#3f8f4a", G: "#8fd06a", n: "#8a5230", N: "#c08850", v: "#3a6fc0",
};
const GLYPHS: Record<Service, string[]> = {
  shop: ["....oooooo....", ".....oyyo.....", "....oooooo....", "...obbbbbbo...", "..obBbbbbbbo..", ".obBbbyybbbbo.", ".obBbyYYybbbo.", "obBbbyYYybbbbo", "obbbbyYYybbbbo", "obbbbyyyybbbbo", "obbbbbyybbbbbo", ".obbbbbbbbbbo.", "..oooooooooo.."],
  potions: [".....oooo.....", ".....onno.....", ".....owwo.....", ".....owwo.....", "....owwwwo....", "...owwwwwwo...", "..orrrrrrrro..", ".orRrrrrrrrro.", ".orRrrrrrrrro.", ".orRrrrrrrrro.", ".orrrrrrrrrro.", "..orrrrrrrro..", "...oooooooo..."],
  charts: ["oooooooooooooo", "owwwwwwwwwwwwo", "ooowwwwwwwwooo", "..owrwwwggwo..", "..owwrwggggo..", "..owwrwwwwwo..", "..owwwrrwwwo..", "..owwwwwrwro..", "..owwvwwwrwo..", "..owvvvwrwro..", "ooowwwwwwwwooo", "owwwwwwwwwwwwo", "oooooooooooooo"],
  forge: ["...y....y.....", ".....y.....y..", "..y....y......", "..............", "oooooooooooooo", "oSSSSSSSSSSSSo", "osssssssssssso", ".ooossssssooo.", "....osssso....", "....osssso....", "...ossssssso..", "..ossssssssso.", "..ooooooooooo."],
  craft: ["..ooo....ooo..", ".ovvoo..oovvo.", "ovvvvoooovvvvo", "ovvvvvvvvvvvvo", "ovvovvvvvvovvo", "ooo.ovvvvo.ooo", "....ovvvvo....", "....ovvvvo....", "....oyyYyo....", "....ovvvvo....", "....ovvvvo....", "....oooooo...."],
  contracts: ["...oooooooo...", "..owwwwwwwwo..", ".owwwwwwwwwwo.", ".owwwwwwwwwwo.", ".owooowwooowo.", ".oworowworowo.", ".owooowwooowo.", ".owwwwoowwwwo.", "..owwwoowwwo..", "...owwwwwwo...", "...owowowwo...", "...owowowwo...", "....oooooo...."],
  gather: ["..........ooo.", ".......ooogGo.", ".....oogggGgo.", "....ogggGgggo.", "...ogggGggggo.", "..ogggGggggo..", "..oggGgggggo..", "..ogGgggggo...", "..oGgggggo....", "..nooooo......", ".n............", "nn............"],
  spells: ["......oo......", ".....oYYo.....", "....oyYYyo....", "oooooyYYyooooo", "oyyyyYYYYyyyyo", ".oyyyYYYYyyyo.", "..oyyYYYYyyo..", "...oyYYYYyo...", "...oyyyyyyo...", "..oyyyooyyyo..", "..oyyo..oyyo..", "..ooo....ooo.."],
  depot: ["..oooooooooo..", ".oNNNNNNNNNNo.", "onNnnnnnnnnnno", "onnnnnnnnnnnno", "oyyyyyooyyyyyo", "onnnnoYYonnnno", "onnnnoyyonnnno", "onnnnnoonnnnno", "onnnnnnnnnnnno", "onnnnnnnnnnnno", "oooooooooooooo"],
  looks: ["......oo......", ".....o..o.....", "........o.....", ".......oo.....", "......oo......", ".....orro.....", "....orRRro....", "...orRrrRro...", "..orRrrrrRro..", ".orRrrYYrrRro.", "orRrrrYYrrrRro", "orrrrrrrrrrrro", "oooooooooooooo"],
  heal: ["..ooo....ooo..", ".orrro..orrro.", "orRRrroorrrrro", "orRrrrrrrrrrro", "orrrrrrrrrrrro", "orrrrrrrrrrrro", ".orrrrrrrrrro.", "..orrrrrrrro..", "...orrrrrro...", "....orrrro....", ".....orro.....", "......oo......"],
};
const SIDE = 20;

function board(pix: Pix, service: Service, x: number, y: number): void {
  const rows = GLYPHS[service];
  pix.rect(x, y, SIDE, SIDE, "#2a1a1e");
  pix.rect(x + 1, y + 1, SIDE - 2, SIDE - 2, "#8a5230");
  pix.rect(x + 1, y + 1, SIDE - 2, 1, "#c08850");
  pix.rect(x + 2, y + 2, SIDE - 4, SIDE - 4, "#e4cc98");
  pix.stamp(rows, x + 3, y + 3 + ((14 - rows.length) >> 1), INK);
}

const boards = new Map<Service, HTMLCanvasElement>();
/** The board alone, for the maps and the lists. */
export function signIcon(service: Service): HTMLCanvasElement {
  let icon = boards.get(service);
  if (!icon) {
    const pix = new Pix(SIDE, SIDE);
    board(pix, service, 0, 0);
    boards.set(service, (icon = pix.toCanvas(true)));
  }
  return icon;
}
const urls = new Map<Service, string>();
export function signUrl(service: Service): string {
  let url = urls.get(service);
  if (!url) urls.set(service, (url = signIcon(service).toDataURL()));
  return url;
}

const posts = new Map<Service, HTMLCanvasElement>();
/** The sign as it hangs in the street, on its post. */
export function signSprite(service: Service): HTMLCanvasElement {
  let sprite = posts.get(service);
  if (!sprite) {
    const pix = new Pix(27, 42);
    pix.rect(0, 0, 4, 42, "#2a1a1e");
    pix.rect(1, 1, 2, 40, "#8a5230");
    pix.rect(1, 1, 1, 40, "#c08850");
    pix.rect(3, 3, 24, 4, "#2a1a1e");
    pix.rect(3, 4, 23, 2, "#8a5230");
    for (const x of [9, 22]) pix.rect(x, 7, 1, 3, "#b8c4d4");
    board(pix, service, 6, 9);
    posts.set(service, (sprite = pix.toCanvas(true)));
  }
  return sprite;
}
let chair: HTMLCanvasElement | null = null;
/** A chair nobody sits on any more, and a cup beside it. */
export function chairSprite(): HTMLCanvasElement {
  if (chair) return chair;
  const pix = new Pix(24, 26);
  const [dark, wood, lit] = ["#2a1a1e", "#8a5230", "#c08850"];
  pix.rect(3, 0, 12, 14, dark); pix.rect(4, 1, 10, 12, wood); pix.rect(6, 3, 2, 9, dark); pix.rect(10, 3, 2, 9, dark); pix.rect(4, 1, 10, 1, lit);
  pix.rect(2, 13, 14, 5, dark); pix.rect(3, 14, 12, 3, wood); pix.rect(3, 14, 12, 1, lit);
  for (const x of [2, 13]) { pix.rect(x, 17, 3, 8, dark); pix.rect(x + 1, 17, 1, 7, wood); }
  pix.rect(17, 19, 7, 6, dark); pix.rect(18, 20, 4, 4, "#f0e6d8"); pix.rect(18, 20, 4, 1, "#a5693a");
  return (chair = pix.toCanvas(true));
}
/** Where the post stands: against the front of the shop, at the side of whoever keeps it. */
export const signSpot = (npc: { x: number; y: number }) => ({ x: npc.x + 1.1, y: npc.y - 0.4 });
