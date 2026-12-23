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
