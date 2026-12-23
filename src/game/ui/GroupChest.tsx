import { fits } from "../adventure/groupLoot";
import { ItemIcon } from "../art/icons";
import { MAKE_NAMES } from "../combat/weapons";
import { ITEMS } from "../content/data";
import type { Lang, PlayerState } from "../types";

/** The group's chest: each item is wanted or passed by each one, and luck decides among those who can use it. */
export function GroupChest({ player, lang, now, onRoll }: { player: PlayerState; lang: Lang; now: number; onRoll: (want: boolean, index?: number, all?: boolean) => void }) {
  const pt = lang === "pt";
  const rolls = player.run?.rolls;
  if (!rolls) return null;
  const next = rolls.mine.indexOf(null);
  const seconds = Math.max(0, Math.ceil((rolls.until - now) / 1000));
  return (
    <div className="map-overlay">
      <div className="map-modal journey-modal" data-testid="group-chest">
        <div className="map-head">
          <strong className="pixel-title">{rolls.prize.golden ? (pt ? "Baú dourado" : "Golden chest") : pt ? "Baú do grupo" : "Group chest"}</strong>
          <span className="crawl-clock">{seconds}s</span>
        </div>
        <div className="journey-notice">
          {pt ? `${rolls.prize.gold} de ouro divididos por todos. Para cada item, diga "quero" ou "passo".` : `${rolls.prize.gold} gold, split by everybody. For each item, say "want" or "pass".`}
        </div>
        <div className="journey-list">
          {rolls.prize.items.map(({ id, qty }, index) => {
            const item = ITEMS[id];
            const mine = rolls.mine[index];
            const able = fits(player, id);
            return (
              <div key={`${id}-${index}`} className={`journey-row is-slim${index === next ? " is-active" : ""}`} data-testid={`roll-${id}`}>
                <ItemIcon item={item} size={36} />
                <div className="journey-copy">
                  <strong>
                    {pt ? item.namePt : item.name}
                    {qty > 1 ? ` x${qty}` : ""}
                  </strong>
                  <span className={`journey-reward${able ? "" : " is-missing"}`}>
                    {item.make ? `${MAKE_NAMES[item.make][lang]} · ` : ""}
                    {able ? (pt ? "Serve para você" : "Fits you") : pt ? "Não é da sua classe: só ganha se ninguém que usa quiser" : "Not for your class: yours only if nobody who can use it wants it"}
                  </span>
                </div>
                <button type="button" className={`btn btn-compact${mine === true ? " btn-primary" : ""}`} data-testid={`want-${index}`} onClick={() => onRoll(true, index)}>
                  {pt ? "Quero" : "Want"}
                </button>
                <button type="button" className={`btn btn-compact${mine === false ? " btn-primary" : ""}`} data-testid={`pass-${index}`} onClick={() => onRoll(false, index)}>
                  {pt ? "Passo" : "Pass"}
                </button>
              </div>
            );
          })}
        </div>
        {next < 0 ? <div className="faint">{pt ? "Esperando os outros responderem." : "Waiting for the others."}</div> : null}
      </div>
    </div>
  );
}
