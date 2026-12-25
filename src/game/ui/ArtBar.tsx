import { useEffect, useState } from "react";
import { HEAL_SLOT, OPENS, PLACES, PRICE } from "../battle/arts";
import { BREATH } from "../battle/engine";
import { SHAPE_NAMES } from "../battle/look";
import { artPoints, battleOf, kit } from "../battle/state";
import { ITEMS } from "../content/data";
import { ItemIcon } from "../art/icons";
import { ArtIcon, SpellIcon } from "../art/spellIcons";
import type { GameState, Lang } from "../types";

/** The nine keys of the free combat, with the wait of each one winding down over its picture. */
export function ArtBar({ game, lang, onCast, onAim, onBook, onChase }: { game: GameState; lang: Lang; onCast: (id: string) => void; onAim: (id: string | null) => void; onBook: () => void; onChase: () => void }) {
  const pt = lang === "pt";
  const [, tick] = useState(0);
  const { ready, breath, wanted } = battleOf(game);
  const now = Date.now();
  const points = artPoints(game.player).left;
  const running = breath > now || Object.values(ready).some((at) => at > now);
  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => tick((n) => n + 1), 100);
    return () => window.clearInterval(timer);
  }, [running]);
  return (
    <div className="art-bar" data-testid="art-bar">
      {kit(game.player).map((art, slot) => {
        if (!art) return <span key={slot} className="art-slot is-shut"><kbd>{slot + 1}</kbd><small>{pt ? "Nível" : "Level"} {OPENS[PLACES[slot]]}</small></span>;
        const cost = Math.max(1, Math.round(game.player.maxMana * PRICE[art.slot]));
        const rest = Math.max(0, (ready[art.id] ?? 0) - now);
        const pause = art.slot !== HEAL_SLOT && art.shape !== "self" ? Math.max(0, breath - now) : 0;
        const share = Math.max(rest / (art.wait * 1000), pause > rest ? pause / BREATH : 0);
        return (
          <button key={slot} type="button" className={`art-slot${rest > 0 ? " is-waiting" : ""}${game.player.mana < cost ? " is-dry" : ""}${wanted === art.id ? " is-wanted" : ""}`} data-testid={`art-${slot + 1}`}
            title={`${art.name}: ${art.text[lang]} (${SHAPE_NAMES[art.shape][lang]}, ${cost} MP, ${art.wait} s)`} onClick={() => onCast(art.id)} onPointerEnter={() => onAim(art.id)} onPointerLeave={() => onAim(null)}>
            <kbd>{slot + 1}</kbd>
            <span className="art-face">
              <ArtIcon id={art.id} size={40} />
              {share > 0 ? <i style={{ height: `${Math.min(1, share) * 100}%` }} /> : null}
              {rest > 950 ? <b>{Math.ceil(rest / 1000)}</b> : null}
            </span>
            <strong>{art.name}</strong>
            <small>{cost} MP</small>
          </button>
        );
      })}
      <button type="button" className="art-slot is-book" data-testid="art-book" onClick={onBook}>
        <kbd>K</kbd>
        <span className="art-face"><SpellIcon spellId="inner_well" size={40} /></span>
        <strong>{pt ? "Trilha" : "Trail"}</strong>
        <small className={points > 0 ? "has-points" : ""}>{points > 0 ? `${points} ${points === 1 ? (pt ? "ponto" : "point") : pt ? "pontos" : "points"}` : pt ? "magias" : "spells"}</small>
      </button>
      <button type="button" className={`art-slot is-chase${game.player.progress.stand ? "" : " is-on"}`} data-testid="chase-mode" aria-pressed={!game.player.progress.stand} title={pt ? "Seguir o alvo ou lutar parado" : "Follow the target or stand and fight"} onClick={onChase}>
        <kbd>F</kbd>
        <span className="art-face"><ItemIcon item={ITEMS.leather_boots} size={36} /></span>
        <strong>{pt ? "Seguir" : "Follow"}</strong>
        <small>{game.player.progress.stand ? (pt ? "não" : "off") : pt ? "sim" : "on"}</small>
      </button>
    </div>
  );
}
