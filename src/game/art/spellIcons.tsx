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
export function ArtIcon({ id, size = 40 }: { id: string; size?: number }) {
  const src = paintArt(BEAST_ICONS[id] ?? id);
  return src ? <img className="art-icon" src={src} width={size} height={size} alt="" draggable={false} data-testid={`art-icon-${id}`} /> : <SpellIcon spellId={artIcon(ARTS[id])} size={size} />;
}
