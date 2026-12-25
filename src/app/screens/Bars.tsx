import { Shift } from "../../game/ui/Shift";
import type { App } from "../useGame";

/** Health, mana and experience. */
export function Bars({ app }: { app: App }) {
  const { game, hpPct, mpPct, xpPct } = app;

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
    </div>
  );
}
