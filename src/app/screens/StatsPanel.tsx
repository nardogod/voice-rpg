import { Shift } from "../../game/ui/Shift";
import { SkillIcon } from "../../game/art/spellIcons";
import { combatStats } from "../../game/combat/stats";
import type { App } from "../useGame";

/** Combat numbers and skills. */
export function StatsPanel({ app }: { app: App }) {
  const { game, lang, pulsedStats, openSkills } = app;

  return (
    <>
      {(() => {
        const stats = combatStats(game.player);
        return (
          <div className="stat-pills" aria-label={lang === "pt" ? "Atributos de combate" : "Combat stats"}>
            <div className={`stat-pill${pulsedStats.atk ? " stat-pill-pulse" : ""}`}><SkillIcon skillId="sword" size={16} /> ATK <Shift value={stats.atk} /></div>
            <div className={`stat-pill${pulsedStats.def ? " stat-pill-pulse" : ""}`}><SkillIcon skillId="shielding" size={16} /> DEF <Shift value={stats.def} /></div>
            <div className={`stat-pill${pulsedStats.mag ? " stat-pill-pulse" : ""}`}><SkillIcon skillId="magic" size={16} /> MAG <Shift value={stats.mag} /></div>
            <div className={`stat-pill${pulsedStats.arq ? " stat-pill-pulse" : ""}`}><SkillIcon skillId="distance" size={16} /> ARQ <Shift value={stats.arq} /></div>
          </div>
        );
      })()}
      <div className="skills-panel" data-testid="skills-panel">
        <button
          type="button"
          className="btn btn-compact skills-toggle"
          data-testid="skills-toggle"
          onClick={() => openSkills("skills")}
        >
          {lang === "pt" ? "Habilidades e Magias" : "Skills & Spells"}
        </button>
      </div>
    </>
  );
}
