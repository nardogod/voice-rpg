import { useMemo, type SVGProps } from "react";
import type { Pix } from "./pixelArt";
import { textPix } from "./pixelFont";
import { buildCharacter } from "./pixelSprites";
import { solidUrl } from "./solid";
import type { EquipmentState } from "../types";

/** One path per colour, with horizontal runs merged. */
export function pixPaths(pix: Pix): [color: string, path: string][] {
  const paths = new Map<string, string>();
  for (let y = 0; y < pix.h; y += 1) {
    for (let x = 0; x < pix.w; ) {
      const color = pix.get(x, y);
      let run = 1;
      while (x + run < pix.w && pix.get(x + run, y) === color) run += 1;
      if (color) paths.set(color, `${paths.get(color) ?? ""}M${x} ${y}h${run}v1h-${run}z`);
      x += run;
    }
  }
  return [...paths];
}

export function PixSvg({ pix, ...props }: { pix: Pix } & SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox={`0 0 ${pix.w} ${pix.h}`} shapeRendering="crispEdges" aria-hidden="true" {...props}>
      {pixPaths(pix).map(([color, path]) => (
        <path key={color} d={path} fill={color} />
      ))}
    </svg>
  );
}

/** Heading in the pixel font. Screen readers get the original text. */
export function PixelText({ text, color = "#f4d58a", scale = 2 }: { text: string; color?: string; scale?: number }) {
  const pix = textPix(text, color);
  return (
    <span className="pixel-text" role="img" aria-label={text}>
      <PixSvg pix={pix} width={pix.w * scale} />
    </span>
  );
}

export function CharacterPortrait({ equipment }: { equipment: EquipmentState }) {
  const url = useMemo(() => solidUrl(buildCharacter(equipment, "south", "idle")), [equipment]);
  return <img src={url} className="character-portrait" width={60} height={72} alt="" draggable={false} />;
}
