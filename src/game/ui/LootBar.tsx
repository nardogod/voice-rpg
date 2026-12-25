import { useState } from "react";
import { ItemIcon } from "../art/icons";
import { equipBlock } from "../combat/weapons";
import { canCarry, stackWeight } from "../player/capacity";
import { groundHere } from "../player/ground";
import type { GameAction, Lang, PlayerState } from "../types";
import { conciseItemStats } from "./TibiaHud";

/** What lies here: take it all with one tap, or choose. */
export function LootBar({ player, fighting, lang, onAction }: { player: PlayerState; fighting: boolean; lang: Lang; onAction: (action: GameAction) => void }) {
  const pt = lang === "pt";
  // Closed it is one line, so the arrows below hardly move after a fight.
  const [open, setOpen] = useState(false);
  const rows = groundHere(player);
  if (rows.length === 0 || fighting || player.dead) return null;
  return (
    <div className="crawl-bar loot-bar" data-testid="loot-bar">
      <span className="loot-icons" title={pt ? "Loot no chão, por até 10 minutos" : "Loot on the ground, for up to 10 minutes"}>
        {rows.slice(0, 4).map(({ item }) => <ItemIcon key={item.id} item={item} size={24} />)}
        {rows.length > 4 ? <b>+{rows.length - 4}</b> : null}
      </span>
      <span className="loot-all">
        <button type="button" className="btn btn-primary btn-compact" data-testid="loot-all" onClick={() => onAction({ type: "loot_take" })}>{pt ? "Pegar tudo" : "Take all"}</button>
        <button type="button" className={`btn btn-compact${open ? " is-active" : ""}`} aria-expanded={open} data-testid="loot-open" onClick={() => setOpen(!open)}>{pt ? "Escolher" : "Choose"}</button>
      </span>
      {open ? <div className="loot-rows">
        {rows.map(({ item, qty }) => {
          const wrong = equipBlock(player, item, lang) !== null;
          return (
            <div key={item.id} className="loot-row" data-testid={`loot-${item.id}`}>
              <ItemIcon item={item} size={30} />
              <span className="loot-copy">
                <b>{pt ? item.namePt : item.name}{qty > 1 ? ` x${qty}` : ""}</b>
                <small className={canCarry(player, item) ? undefined : "is-missing"}>{conciseItemStats(item)} · {stackWeight(item, qty)} oz{wrong ? (pt ? " · não serve para você" : " · not for you") : ""}</small>
              </span>
              <button type="button" className="btn btn-primary btn-compact" onClick={() => onAction({ type: "loot_take", itemQuery: item.name })}>{pt ? "Pegar" : "Take"}</button>
              <button type="button" className="btn btn-compact" aria-label={pt ? `Deixar ${item.namePt}` : `Leave ${item.name}`} onClick={() => onAction({ type: "loot_leave", itemQuery: item.name })}>×</button>
            </div>
          );
        })}
        <button type="button" className="btn btn-compact" data-testid="loot-leave" onClick={() => onAction({ type: "loot_leave" })}>{pt ? "Deixar tudo" : "Leave all"}</button>
      </div> : null}
    </div>
  );
}

/** In the village, while the portal of the spell home is open. */
export function PortalBar({ minutes, dungeon, lang, onEnter }: { minutes: number; dungeon: boolean; lang: Lang; onEnter: () => void }) {
  const pt = lang === "pt";
  return (
    <div className="crawl-bar" data-testid="portal-bar">
      <strong>{pt ? "Portal aberto" : "Portal open"} <span className="muted">{pt ? `fecha em ${minutes} min` : `closes in ${minutes} min`}</span></strong>
      <button type="button" className="btn btn-primary btn-compact" data-testid="portal-enter" onClick={onEnter}>
        {dungeon ? (pt ? "Voltar à masmorra" : "Back to the dungeon") : pt ? "Voltar pelo portal" : "Go back"}
      </button>
    </div>
  );
}
