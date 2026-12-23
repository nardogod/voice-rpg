import { Pix } from "./pixelArt";
import { buildItemIcon } from "./itemIcons";
import type { ItemPalette, ItemShape } from "../types";

const OUTLINE = "#1b1424";
const ICON_SIZE = 16;

function centred(pix: Pix, rows: string[], colors: Record<string, string>): void {
  pix.stamp(rows, Math.floor((pix.w - rows[0].length) / 2), Math.floor((pix.h - rows.length) / 2), colors);
}

const SKILL_SHAPES: Record<string, [ItemShape, ItemPalette]> = {
  sword: ["sword", { primary: "#b9c6d3", secondary: "#8a5a36", accent: "#f2c84b" }],
  axe: ["axe", { primary: "#d98a4a", secondary: "#8a5a36", accent: "#ffe0a0" }],
  club: ["club", { primary: "#b98a5a", secondary: "#7a4f33", accent: "#e8e0d0" }],
  distance: ["bow", { primary: "#c98a45", secondary: "#8a5a36", accent: "#e8e0d0" }],
  shielding: ["shield", { primary: "#4f8fe8", secondary: "#c9d3de", accent: "#fff6dc" }],
};

export function buildSkillIcon(skillId: string): Pix {
  const known = SKILL_SHAPES[skillId];
  if (known) return buildItemIcon({ shape: known[0], palette: known[1], finish: known[0] === "shield" ? "metal" : undefined }).trimmed();
  const pix = new Pix(ICON_SIZE, ICON_SIZE);
  centred(
    pix,
    ["....w....", "....w....", "...wcc...", "...wcc...", "wwwwccccc", ".wwccccd.", "...ccd...", "...ccd...", "....d....", "....d...."],
    { w: "#efe2ff", c: "#b48cf2", d: "#7a55c0" },
  );
  return pix.outline(OUTLINE);
}

/** Points north; the d-pad turns it for the other directions. */
export function buildArrowIcon(): Pix {
  const pix = new Pix(10, 10);
  pix.stamp(["...ww...", "..wccw..", ".wccccw.", "wccccccw", "...cc...", "...cc...", "...cc...", "...cc..."], 1, 1, { w: "#fff6dc", c: "#f0dcb0" });
  return pix.outline(OUTLINE);
}
