import type { ReactNode } from "react";
import type { SkillId } from "./types";

export const GAME_SPELL_IDS = [
  "exura",
  "shield_slam",
  "guard",
  "heavy_strike",
  "bleed",
  "fireball",
  "energy_beam",
  "poison",
  "blind",
  "exura_heal",
  "greater_heal",
  "thorn_lash",
  "regrowth",
  "precision_shot",
  "aimed_shot",
  "double_shot",
  "snare",
  "exura_sio",
  "exeta_res",
] as const;

export type GameSpellId = (typeof GAME_SPELL_IDS)[number];

function Svg({
  id,
  size,
  children,
}: {
  id: string;
  size: number;
  children: ReactNode;
}) {
  return (
    <svg
      className="spell-icon"
      data-testid={`spell-icon-${id}`}
      data-spell-icon={id}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

export function spellIconMarkup(spellId: string): string {
  return SPELL_MARKUP[spellId] ?? "";
}

const SPELL_MARKUP: Record<string, string> = {
  exura: "cross-spark",
  shield_slam: "slam-shield",
  guard: "guard-wall",
  heavy_strike: "heavy-axe",
  bleed: "bleed-drop",
  fireball: "fireball",
  energy_beam: "arcane-bolt",
  poison: "toxic-flask",
  blind: "blind-eye",
  exura_heal: "heal-plus",
  greater_heal: "gold-halo",
  thorn_lash: "thorns",
  regrowth: "leaf-heal",
  precision_shot: "sniper-arrow",
  aimed_shot: "aimed-bow",
  double_shot: "double-arrow",
  snare: "hunter-trap",
  exura_sio: "heart-beam",
  exeta_res: "roar-shield",
};

export function SpellIcon({ spellId, size = 22 }: { spellId: string; size?: number }) {
  switch (spellId) {
    case "exura":
      return (
        <Svg id={spellId} size={size}>
          <circle cx="12" cy="12" r="10" fill="#14532d" />
          <path d="M11 5h2v6h6v2h-6v6h-2v-6H5v-2h6z" fill="#4ade80" />
          <circle cx="18" cy="6" r="1.4" fill="#bbf7d0" />
          <circle cx="6.5" cy="17.5" r="1.1" fill="#86efac" />
        </Svg>
      );
    case "exura_heal":
      return (
        <Svg id={spellId} size={size}>
          <rect x="3" y="3" width="18" height="18" rx="4" fill="#166534" />
          <path d="M11 6h2v5h5v2h-5v5h-2v-5H6v-2h5z" fill="#86efac" />
        </Svg>
      );
    case "greater_heal":
      return (
        <Svg id={spellId} size={size}>
          <circle cx="12" cy="12" r="9" fill="none" stroke="#fbbf24" strokeWidth="2.2" />
          <circle cx="12" cy="12" r="5.5" fill="#f59e0b" />
          <path d="M11 8h2v3h3v2h-3v3h-2v-3H8v-2h3z" fill="#fff7d6" />
        </Svg>
      );
    case "exura_sio":
      return (
        <Svg id={spellId} size={size}>
          <path d="M12 20s-7-4.4-7-9.2C5 8 6.8 6.4 9 6.4c1.3 0 2.4.6 3 1.6.6-1 1.7-1.6 3-1.6 2.2 0 4 1.6 4 4.4C19 15.6 12 20 12 20z" fill="#10b981" />
          <path d="M4 12h4l2-3 3 6 2-3h5" fill="none" stroke="#a7f3d0" strokeWidth="1.4" />
        </Svg>
      );
    case "exeta_res":
      return (
        <Svg id={spellId} size={size}>
          <path d="M12 3l8 3v6c0 5-3.4 8.2-8 10-4.6-1.8-8-5-8-10V6l8-3z" fill="#f59e0b" stroke="#fde68a" />
          <path d="M8 11c1.2-2 2.6-3 4-3s2.8 1 4 3" fill="none" stroke="#78350f" strokeWidth="1.4" />
          <circle cx="9.2" cy="12.2" r="1" fill="#78350f" />
          <circle cx="14.8" cy="12.2" r="1" fill="#78350f" />
          <path d="M9 15.2c1 .8 2 .8 3 0s2-.8 3 0" fill="none" stroke="#78350f" strokeWidth="1.2" />
        </Svg>
      );
    case "fireball":
      return (
        <Svg id={spellId} size={size}>
          <circle cx="12" cy="13" r="6.2" fill="#f97316" />
          <circle cx="12" cy="13" r="3.2" fill="#fde68a" />
          <path d="M12 3c1.4 2.4.4 3.8-.4 5.2 2.2-.4 4.2.4 5.2 2.2-3.4-.2-6.2 1.2-7.6 3.4C8.2 10.4 9.4 6.6 12 3z" fill="#ef4444" />
        </Svg>
      );
    case "energy_beam":
      return (
        <Svg id={spellId} size={size}>
          <path d="M4 18L14 4l2 2-3 5h5L8 20l-1.4-1.6 3.2-4.2H5z" fill="#818cf8" />
          <path d="M13 6l2 1.4-2.2 3.2h3.4L12 16" fill="none" stroke="#67e8f9" strokeWidth="1.2" />
        </Svg>
      );
    case "poison":
      return (
        <Svg id={spellId} size={size}>
          <path d="M9 3h6v3l2 3v9a3 3 0 01-3 3h-4a3 3 0 01-3-3V9l2-3V3z" fill="#6d28d9" />
          <circle cx="12" cy="14" r="3.2" fill="#c4b5fd" />
          <circle cx="10.8" cy="13.4" r="0.7" fill="#4c1d95" />
          <circle cx="13.2" cy="13.4" r="0.7" fill="#4c1d95" />
          <path d="M10.6 15.6c.8.6 2 .6 2.8 0" stroke="#4c1d95" strokeWidth="0.8" fill="none" />
        </Svg>
      );
    case "blind":
      return (
        <Svg id={spellId} size={size}>
          <ellipse cx="12" cy="12" rx="9" ry="5.5" fill="#4c1d95" />
          <circle cx="12" cy="12" r="2.6" fill="#c4b5fd" />
          <path d="M5 6l14 12" stroke="#f5d0fe" strokeWidth="1.8" />
        </Svg>
      );
    case "shield_slam":
      return (
        <Svg id={spellId} size={size}>
          <path d="M12 3l7 2.6v6.2c0 4.4-3 7.2-7 8.8-4-1.6-7-4.4-7-8.8V5.6L12 3z" fill="#2563eb" />
          <path d="M7 16l10-8" stroke="#dbeafe" strokeWidth="2" />
          <path d="M15 7l3 1-1 3" fill="#93c5fd" />
        </Svg>
      );
    case "guard":
      return (
        <Svg id={spellId} size={size}>
          <path d="M12 3l8 3v7c0 5-3.5 8-8 10-4.5-2-8-5-8-10V6l8-3z" fill="#1d4ed8" />
          <path d="M12 7v10M8 12h8" stroke="#bfdbfe" strokeWidth="1.6" />
        </Svg>
      );
    case "heavy_strike":
      return (
        <Svg id={spellId} size={size}>
          <path d="M13 3h3v12h-3z" fill="#fdba74" />
          <path d="M6 5h8v6c-3.2 0-5.4 1.2-7.4 3.4V5z" fill="#ea580c" />
          <path d="M5 18h14" stroke="#fed7aa" strokeWidth="1.6" />
        </Svg>
      );
    case "bleed":
      return (
        <Svg id={spellId} size={size}>
          <path d="M12 3c3.4 4.6 6 7.4 6 10.4A6 6 0 016 13.4C6 10.4 8.6 7.6 12 3z" fill="#dc2626" />
          <path d="M8 16c1.4 2 6.6 2 8 0" stroke="#fecaca" strokeWidth="1.2" fill="none" />
        </Svg>
      );
    case "thorn_lash":
      return (
        <Svg id={spellId} size={size}>
          <path d="M5 19c4-8 6-12 14-15" stroke="#166534" strokeWidth="2" fill="none" />
          <path d="M9 12l-3-1 2 3M13 8l-2-3 3 1M16 6l2-2v3" stroke="#4ade80" strokeWidth="1.3" fill="none" />
        </Svg>
      );
    case "regrowth":
      return (
        <Svg id={spellId} size={size}>
          <path d="M12 20V10" stroke="#166534" strokeWidth="1.8" />
          <path d="M12 12c-4-1-6-4-6-7 4 0 6 2 6 7z" fill="#22c55e" />
          <path d="M12 11c4-1 6-4 6-7-4 0-6 2-6 7z" fill="#86efac" />
        </Svg>
      );
    case "precision_shot":
      return (
        <Svg id={spellId} size={size}>
          <path d="M4 12h12" stroke="#facc15" strokeWidth="2" />
          <path d="M14 8l6 4-6 4z" fill="#fde047" />
          <circle cx="7" cy="12" r="2.2" fill="none" stroke="#fef08a" strokeWidth="1.2" />
        </Svg>
      );
    case "aimed_shot":
      return (
        <Svg id={spellId} size={size}>
          <path d="M7 4c6 3 6 13 0 16" stroke="#fbbf24" strokeWidth="1.6" fill="none" />
          <path d="M7 12h11" stroke="#fde68a" strokeWidth="1.6" />
          <circle cx="18" cy="12" r="1.5" fill="#f59e0b" />
        </Svg>
      );
    case "double_shot":
      return (
        <Svg id={spellId} size={size}>
          <path d="M3 9h13l3 2-3 2H3z" fill="#eab308" />
          <path d="M3 14h13l3 2-3 2H3z" fill="#ca8a04" />
        </Svg>
      );
    case "snare":
      return (
        <Svg id={spellId} size={size}>
          <rect x="4" y="14" width="16" height="5" rx="1" fill="#a16207" />
          <path d="M7 14V9l5-4 5 4v5" fill="none" stroke="#facc15" strokeWidth="1.6" />
          <path d="M9 14v-3h6v3" fill="#854d0e" />
        </Svg>
      );
    default:
      return (
        <Svg id={spellId || "unknown"} size={size}>
          <circle cx="12" cy="12" r="9" fill="#334155" />
          <path d="M12 6v12M6 12h12" stroke="#e2e8f0" strokeWidth="1.6" />
        </Svg>
      );
  }
}

export function SkillIcon({ skillId, size = 18 }: { skillId: SkillId; size?: number }) {
  const common = { width: size, height: size, viewBox: "0 0 24 24", "aria-hidden": true as const, className: "skill-icon" };
  switch (skillId) {
    case "sword":
      return (
        <svg {...common} data-testid="skill-icon-sword">
          <path d="M11 3h2v12h3v2h-3v4h-2v-4H8v-2h3z" fill="#cbd5e1" />
        </svg>
      );
    case "axe":
      return (
        <svg {...common} data-testid="skill-icon-axe">
          <path d="M13 3h3v18h-3z" fill="#a8a29e" />
          <path d="M6 5h8v7c-3.4 0-5.6 1.2-8 3.4V5z" fill="#f97316" />
        </svg>
      );
    case "club":
      return (
        <svg {...common} data-testid="skill-icon-club">
          <path d="M10 13h4v8h-4z" fill="#a16207" />
          <path d="M8 5c0-2 1.8-3 4-3s4 1 4 3v8H8V5z" fill="#d6d3d1" />
        </svg>
      );
    case "distance":
      return (
        <svg {...common} data-testid="skill-icon-distance">
          <path d="M7 4c6 3 6 13 0 16" stroke="#facc15" strokeWidth="1.8" fill="none" />
          <path d="M7 12h12" stroke="#fde68a" strokeWidth="1.6" />
        </svg>
      );
    case "shielding":
      return (
        <svg {...common} data-testid="skill-icon-shielding">
          <path d="M12 3l8 3v7c0 5-3.5 8-8 10-4.5-2-8-5-8-10V6l8-3z" fill="#60a5fa" />
        </svg>
      );
    case "magic":
      return (
        <svg {...common} data-testid="skill-icon-magic">
          <path d="M12 3l2.2 5.6L20 11l-5.8 2.4L12 19l-2.2-5.6L4 11l5.8-2.4z" fill="#c4b5fd" />
        </svg>
      );
  }
}
