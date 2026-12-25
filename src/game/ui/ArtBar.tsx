import { useEffect, useState } from "react";
import { PRICE } from "../battle/arts";
import { BREATH } from "../battle/engine";
import { artIcon, SHAPE_NAMES } from "../battle/look";
import { battleOf, kit } from "../battle/state";
import { OPENS } from "../battle/arts";
import { SpellIcon } from "../art/spellIcons";
import type { GameState, Lang } from "../types";

/** The five places of the free combat, with the wait of each one winding down over its picture. */
export function ArtBar({ game, lang, onCast, onAim, onBook }: { game: GameState; lang: Lang; onCast: (id: string) => void; onAim: (id: string | null) => void; onBook: () => void }) {
  const pt = lang === "pt";
  const [, tick] = useState(0);
  const { ready, breath, wanted } = battleOf(game);
  const now = Date.now();
  const running = breath > now || Object.values(ready).some((at) => at > now);
  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => tick((n) => n + 1), 100);
    return () => window.clearInterval(timer);
  }, [running]);
  return (
    <div className="art-bar" data-testid="art-bar">
      {kit(game.player).map((art, slot) => {
        if (!art) return <span key={slot} className="art-slot is-shut"><kbd>{slot + 1}</kbd><small>{pt ? "Nível" : "Level"} {OPENS[slot][0]}</small></span>;
        const cost = Math.max(1, Math.round(game.player.maxMana * PRICE[slot]));
        const rest = Math.max(0, (ready[art.id] ?? 0) - now);
        const pause = slot < 4 && art.shape !== "self" ? Math.max(0, breath - now) : 0;
        const share = Math.max(rest / (art.wait * 1000), pause > rest ? pause / BREATH : 0);
        return (
          <button key={slot} type="button" className={`art-slot${rest > 0 ? " is-waiting" : ""}${game.player.mana < cost ? " is-dry" : ""}${wanted === art.id ? " is-wanted" : ""}`} data-testid={`art-${slot + 1}`}
            title={`${art.name}: ${art.text[lang]} (${SHAPE_NAMES[art.shape][lang]}, ${cost} MP, ${art.wait} s)`} onClick={() => onCast(art.id)} onPointerEnter={() => onAim(art.id)} onPointerLeave={() => onAim(null)}>
            <kbd>{slot + 1}</kbd>
            <span className="art-face">
              <SpellIcon spellId={artIcon(art)} size={40} />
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
        <strong>{pt ? "Trocar" : "Change"}</strong>
        <small>{pt ? "estilo" : "style"}</small>
      </button>
    </div>
  );
}
