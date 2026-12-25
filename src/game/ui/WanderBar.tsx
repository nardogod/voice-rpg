import { useEffect, useState } from "react";
import { chestNear, riddleOf, riddleText } from "../adventure/explore";
import { TOIL_MAX_MS, toilRate, toilUnits } from "../player/gathering";
import { MATERIALS } from "../player/progress";
import type { GameAction, Lang, PlayerState } from "../types";

/** While the character gathers alone: how much so far, and the way back. */
export function ToilBar({ player, lang, onAction }: { player: PlayerState; lang: Lang; onAction: (action: GameAction) => void }) {
  const pt = lang === "pt";
  const [, tick] = useState(0);
  const { toil } = player.progress;
  useEffect(() => {
    if (!toil) return;
    const timer = window.setInterval(() => tick((n) => n + 1), 5000);
    return () => window.clearInterval(timer);
  }, [toil]);
  if (!toil) return null;
  const full = Date.now() - toil.since >= TOIL_MAX_MS;
  return (
    <div className="crawl-bar" data-testid="toil-bar">
      <strong>
        {pt ? "Coletando sozinho" : "Gathering alone"}: {toilUnits(player)} {MATERIALS[toil.material][pt ? "namePt" : "name"]}{" "}
        <span className="muted">{full ? (pt ? "A noite acabou: pode chamar de volta." : "The night is over: call it back.") : pt ? `cerca de ${toilRate(player, toil.material)} por hora` : `about ${toilRate(player, toil.material)} an hour`}</span>
      </strong>
      <button type="button" className="btn btn-primary btn-compact" data-testid="toil-end" onClick={() => onAction({ type: "toil_end" })}>{pt ? "Chamar de volta" : "Call back"}</button>
    </div>
  );
}

/** The riddle in hand, once one is near the place it speaks of. */
export function RiddleBar({ player, fighting, lang, onAction }: { player: PlayerState; fighting: boolean; lang: Lang; onAction: (action: GameAction) => void }) {
  const pt = lang === "pt";
  const spot = riddleOf(player);
  if (!spot || fighting || player.dead || Math.hypot(spot.x - player.x, spot.y - player.y) > 9) return null;
  return (
    <div className="crawl-bar" data-testid="riddle-bar">
      <strong>{riddleText(spot, lang)}{chestNear(player) ? <span className="muted"> {pt ? "A terra aqui está fofa." : "The earth here is loose."}</span> : null}</strong>
      <button type="button" className="btn btn-primary btn-compact" data-testid="dig-chest" onClick={() => onAction({ type: "dig_chest" })}>{pt ? "Cavar" : "Dig"}</button>
    </div>
  );
}
