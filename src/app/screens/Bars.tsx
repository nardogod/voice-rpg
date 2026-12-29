import { Shift } from "../../game/ui/Shift";
import { forceOf, standing, trailName } from "../../game/player/calling";
import type { App } from "../useGame";

/** Health, mana and experience. */
export function Bars({ app }: { app: App }) {
  const { game, hpPct, mpPct, xpPct } = app;

  const pt = app.lang === "pt";
  const mastery = standing(game.player);
  const { damage, hurt } = forceOf(game.player);

  return (
    <div className="bars">
      <div>
        <div className="bar-label">
          <span>HP</span>
          <span>
            {game.player.hp}/<Shift value={game.player.maxHp} />
            {game.player.overheal ? <b className="grey-life" data-testid="grey-life"> +{game.player.overheal}</b> : null}
          </span>
        </div>
        <div className="bar-track">
          <div className="bar-fill bar-hp" style={{ width: `${hpPct}%` }} />
          {game.player.overheal ? <div className="bar-grey" style={{ width: `${Math.min(100, (game.player.overheal / game.player.maxHp) * 100)}%` }} /> : null}
        </div>
      </div>
      <div>
        <div className="bar-label">
          <span>MP</span>
          <span>
            {game.player.mana}/<Shift value={game.player.maxMana} />
          </span>
        </div>
        <div className="bar-track">
          <div className="bar-fill bar-mp" style={{ width: `${mpPct}%` }} />
        </div>
      </div>
      <div>
        <div className="bar-label">
          <span>XP</span>
          <span>
            {game.player.xp}/{game.player.nextXp}
          </span>
        </div>
        <div className="bar-track">
          <div className="bar-fill bar-xp" style={{ width: `${xpPct}%` }} />
        </div>
      </div>
      <button type="button" className={`mastery-bar${hurt > 0 ? " is-green" : ""}`} data-testid="mastery-bar" title={pt ? "Maestria da trilha: sobe com toda a experiência ganha nela" : "Mastery of the trail: grows with all the experience earned on it"} onClick={() => app.openSkills("mastery")}>
        <span className="bar-label">
          <span>{trailName(game.player, app.lang)} {mastery.level}</span>
          <span>{hurt > 0 ? (pt ? `Força ${damage}%` : `Strength ${damage}%`) : pt ? "Força total" : "Full strength"}</span>
        </span>
        <span className="bar-track">
          <span className="bar-fill bar-mastery" style={{ width: `${mastery.next ? Math.round((mastery.xp / mastery.next) * 100) : 100}%` }} />
        </span>
      </button>
    </div>
  );
}
