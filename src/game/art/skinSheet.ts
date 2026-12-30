import type { Direction } from "../types";
import type { Pose } from "./figures/dress";
import type { Ramp } from "./figures/brush";
import { TONES } from "./figures/tones";
import { pictureOf, wholeCanvas } from "./sprite";

/**
 * The skins of Jacinto for the drawn world: one sheet for each skin and each body, eight poses across and three ways down
 * (west is east in a mirror). The last row has the outfit in parts, for the window: alone, with one addon, with the other
 * and whole, from the front and from behind. A second sheet, black and white, tells which dots are bare skin, to be given its colour here.
 */
export const CELL = 128;
export const POSES: Pose[] = ["idle", "breathe", "stepA", "stepB", "swing0", "swing1", "swing2", "swing3"];
const ROWS: Direction[] = ["south", "east", "north"];
/** The colour of the skin on the sheets. */
const DRAWN = TONES[1][2];
const parts = (color: number) => [color >> 16, (color >> 8) & 255, color & 255];

interface Sheet { data: Uint8ClampedArray; bare: Uint8ClampedArray; w: number }
const sheets = new Map<string, Sheet | "coming" | "missing">();
const cells = new Map<string, HTMLCanvasElement>();
export const sheetName = (costume: string, girl: boolean): string => `${costume.replace("skin_", "")}_${girl ? "f" : "m"}`;

const picture = (file: string): Promise<{ data: Uint8ClampedArray; w: number }> => new Promise((done, fail) => {
  const image = new Image();
  image.onload = () => {
    const canvas = document.createElement("canvas");
    [canvas.width, canvas.height] = [image.width, image.height];
    canvas.getContext("2d")?.drawImage(image, 0, 0);
    const seen = pictureOf(canvas);
    if (seen) done({ data: seen.data, w: seen.w }); else fail(new Error("no picture"));
  };
  image.onerror = fail;
  image.src = `${import.meta.env?.BASE_URL ?? "/"}skins/${file}.png`;
});
const ears = new Set<() => void>();
/** Tells a window that a sheet has arrived. */
export const onSheet = (ear: () => void): (() => void) => { ears.add(ear); return () => ears.delete(ear); };
function fetchSheet(name: string): Sheet | null {
  const known = sheets.get(name);
  if (known) return typeof known === "string" ? null : known;
  sheets.set(name, "coming");
  Promise.all([picture(name), picture(`${name}_skin`)])
    .then(([{ data, w }, { data: bare }]) => { sheets.set(name, { data, bare, w }); for (const ear of ears) ear(); })
    .catch(() => sheets.set(name, "missing"));
  return null;
}

/** Somebody in a skin (`part`: 0 for the outfit alone, 1 and 2 with that addon, 3 whole), or nothing while the sheet is on its way. */
export function skinSprite(costume: string, girl: boolean, facing: Direction, pose: Pose, skin?: Ramp, part = 3): HTMLCanvasElement | null {
  const name = sheetName(costume, girl);
  const key = `${name}|${facing}|${pose}|${skin?.[2] ?? ""}|${part}`;
  const known = cells.get(key);
  if (known) return known;
  const sheet = fetchSheet(name);
  if (!sheet) return null;
  const west = facing === "west";
  const [left, top] = part < 3 ? [(part + (facing === "north" ? 4 : 0)) * CELL, 3 * CELL] : [POSES.indexOf(pose) * CELL, ROWS.indexOf(west ? "east" : facing) * CELL];
  const data = new Uint8ClampedArray(CELL * CELL * 4);
  const shift = skin ? parts(skin[2]).map((part, i) => part / parts(DRAWN)[i]) : null;
  for (let y = 0; y < CELL; y += 1) for (let x = 0; x < CELL; x += 1) {
    const from = ((top + y) * sheet.w + left + (west ? CELL - 1 - x : x)) * 4;
    const to = (y * CELL + x) * 4;
    const bare = shift && sheet.bare[from] > 128;
    for (let i = 0; i < 3; i += 1) data[to + i] = sheet.data[from + i] * (bare ? shift[i] : 1);
    data[to + 3] = sheet.data[from + 3];
  }
  const canvas = wholeCanvas({ data, w: CELL, h: CELL }, 48);
  if (cells.size > 300) cells.clear();
  cells.set(key, canvas);
  return canvas;
}
