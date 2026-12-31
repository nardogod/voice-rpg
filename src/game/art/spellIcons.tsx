import { WEAR_ICONS } from "../battle/pieces";
import { mixOf } from "../battle/ascend";
import { paintArt } from "./artIcons";
import { ARTS } from "../battle/arts";
import { BEAST_ICONS } from "../battle/beastArts";
import { artIcon } from "../battle/look";
import { buildSkillIcon } from "./pixelIcons";
import { buildSpellIcon, buildUnknownSpellIcon } from "./spellArt";
import { PixSvg } from "./pixelSvg";
import type { SkillId } from "../types";

export function SpellIcon({ spellId, size = 22, unknown = false }: { spellId: string; size?: number; unknown?: boolean }) {
  const id = spellId || "unknown";
  return (
    <PixSvg
      pix={unknown ? buildUnknownSpellIcon() : buildSpellIcon(id)}
      className="spell-icon"
      data-testid={`spell-icon-${id}`}
      data-spell-icon={id}
      width={size}
      height={size}
    />
  );
}

export function SkillIcon({ skillId, size = 18 }: { skillId: SkillId; size?: number }) {
  return (
    <PixSvg
      pix={buildSkillIcon(skillId)}
      className="skill-icon"
      data-testid={`skill-icon-${skillId}`}
      width={size}
      height={size}
    />
  );
}

/** The painted picture of a spell of the bar. */
/** How far the colours of the picture turn for the second degree, for a filter. */
function turnOf(id: string): string {
  const hue = (hex: string) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255); const [max, min] = [Math.max(r, g, b), Math.min(r, g, b)]; const d = max - min; return { h: d === 0 ? 0 : 60 * (max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4), s: max === 0 ? 0 : d / max }; };
  const [from, to] = [hue(ARTS[id].color), hue(mixOf(ARTS[id])[1])];
  return from.s < 0.25 ? `sepia(1) saturate(4) hue-rotate(${Math.round(to.h - 40)}deg)` : `hue-rotate(${Math.round(to.h - from.h)}deg) saturate(1.35)`;
}
export function ArtIcon({ id, size = 40, two = false }: { id: string; size?: number; two?: boolean }) {
  const src = paintArt(WEAR_ICONS[id] ?? BEAST_ICONS[id] ?? id);
  return src ? <img className={`art-icon${two ? " is-two" : ""}`} style={two ? { filter: turnOf(id) } : undefined} src={src} width={size} height={size} alt="" draggable={false} data-testid={`art-icon-${id}`} /> : <SpellIcon spellId={artIcon(ARTS[id])} size={size} />;
}
