import { lens } from "./lens";
import { ART_SCALE, Pix, lighter } from "./pixelArt";

/** 5x7 capitals: one hex byte per column, lowest bit on top. Empty side columns are trimmed. */
const GLYPHS: Record<string, string> = {
  "!": "00005F0000", "'": "0005030000", "(": "001C224100", ")": "0041221C00", "+": "08083E0808", ",": "0050300000",
  "-": "0808080808", ".": "0060600000", "/": "2010080402", ":": "0036360000", "?": "0201510906", "×": "2214081422",
  "0": "3E5149453E", "1": "00427F4000", "2": "4261514946", "3": "2141454B31", "4": "1814127F10",
  "5": "2745454539", "6": "3C4A494930", "7": "0171090503", "8": "3649494936", "9": "064949291E",
  A: "7E1111117E", B: "7F49494936", C: "3E41414122", D: "7F4141221C", E: "7F49494941", F: "7F09090901",
  G: "3E4149497A", H: "7F0808087F", I: "00417F4100", J: "2040413F01", K: "7F08142241", L: "7F40404040",
  M: "7F020C027F", N: "7F0408107F", O: "3E4141413E", P: "7F09090906", Q: "3E4151215E", R: "7F09192946",
  S: "4649494931", T: "01017F0101", U: "3F4040403F", V: "1F2040201F", W: "3F4038403F", X: "6314081463",
  Y: "0708700807", Z: "6151494543",
};

/** Combining accents, relative to the letter's centre column and top row. */
const ACCENTS: Record<string, [number, number][]> = {
  "\u0301": [[1, -3], [0, -2]],
  "\u0300": [[-1, -3], [0, -2]],
  "\u0302": [[-1, -2], [0, -3], [1, -2]],
  "\u0303": [[-2, -2], [-1, -3], [0, -2], [1, -3]],
  "\u0327": [[1, 7], [0, 8]],
};

const TOP = 4;
export const TEXT_HEIGHT = 14;

export function textPix(text: string, color: string, outline = "#1b1424"): Pix {
  const dots: [number, number][] = [];
  let cursor = 1;
  let center = 1;
  for (const char of text.normalize("NFD").toUpperCase()) {
    const accent = ACCENTS[char];
    if (accent) {
      for (const [dx, y] of accent) dots.push([center + dx, y]);
      continue;
    }
    const glyph = GLYPHS[char];
    if (!glyph) {
      if (char === " ") cursor += 3;
      continue;
    }
    const columns = (glyph.match(/../g) ?? []).map((hex) => parseInt(hex, 16));
    while (columns[0] === 0) columns.shift();
    while (columns[columns.length - 1] === 0) columns.pop();
    center = cursor + Math.floor(columns.length / 2);
    columns.forEach((bits, x) => {
      for (let y = 0; y < 7; y += 1) if (bits & (1 << y)) dots.push([cursor + x, y]);
    });
    cursor += columns.length + 1;
  }
  const pix = new Pix(Math.max(3, cursor + 1), TEXT_HEIGHT);
  const shine = lighter(color, 0.45);
  for (const [x, y] of dots) pix.set(x, y + TOP, y < 3 ? shine : color);
  return pix.outline(outline);
}

const cache = new Map<string, HTMLCanvasElement>();

/** Draws centred on `x`, with the top of the capitals at `y`, kept inside the canvas. */
export function drawPixelText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  color: string,
  scale = ART_SCALE,
): void {
  if (lens.deep) {
    // Over the carved world the letters are smooth, with a dark edge.
    ctx.save();
    ctx.font = `800 ${Math.round(4 + scale * 3.4)}px "Segoe UI", system-ui, sans-serif`;
    ctx.textAlign = "center"; ctx.textBaseline = "top"; ctx.lineJoin = "round";
    ctx.lineWidth = 3; ctx.strokeStyle = "rgba(14, 9, 8, 0.9)"; ctx.fillStyle = color;
    ctx.strokeText(text, x, y); ctx.fillText(text, x, y);
    ctx.restore();
    return;
  }
  const key = `${color}|${text}`;
  let canvas = cache.get(key);
  if (!canvas) {
    if (cache.size > 200) cache.clear();
    canvas = textPix(text, color).toCanvas();
    cache.set(key, canvas);
  }
  const width = canvas.width * scale;
  // Callers may draw in world coordinates: keep the text inside the part that is on show.
  const view = ctx.getTransform();
  const start = -view.e / view.a;
  const left = Math.max(start, Math.min(start + ctx.canvas.width / view.a - width, Math.round(x - width / 2)));
  ctx.drawImage(canvas, left, Math.round(y) - TOP * scale, width, canvas.height * scale);
}
