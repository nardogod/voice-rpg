import { useEffect, useState } from "react";
import { textOf, HEAL_SLOT, OPENS, PLACES, PRICE } from "../battle/arts";
import { BREATH } from "../battle/engine";
import { shapeName } from "../battle/look";
import { blockChance } from "../battle/might";
import { artPoints, battleOf, guarding, specials } from "../battle/state";
import { ITEMS } from "../content/data";
import { spokenKit } from "../player/hotbar";
import { ItemIcon } from "../art/icons";
import { ArtIcon, SpellIcon } from "../art/spellIcons";
import type { GameState, Lang } from "../types";

const KEYS: Record<number, string> = { 9: "Z", 10: "X", 11: "N" };
/** The nine keys of the free combat, with the wait of each one winding down over its picture. */
export function ArtBar({ game, lang, onCast, onAim, onBook, onChase, onGuard }: { game: GameState; lang: Lang; onCast: (id: string) => void; onAim: (id: string | null) => void; onBook: () => void; onChase: () => void; onGuard: () => void }) {
  const pt = lang === "pt";
  const [, tick] = useState(0);
  const { ready, breath, wanted } = battleOf(game);
  const now = Date.now();
  const { stand } = game.player.progress;
  const guard = guarding(game.player);
  const { shield } = game.player.equipment;
  const points = artPoints(game.player).left;
  const running = breath > now || Object.values(ready).some((at) => at > now);
  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => tick((n) => n + 1), 100);
    return () => window.clearInterval(timer);
  }, [running]);
  return (
    <div className="art-bar" data-testid="art-bar">
      {[...spokenKit(game.player), ...specials(game.player)].map((art, slot) => {
        const key = KEYS[slot] ?? String(slot + 1);
        // The two rare places only show once there is something to put there.
        if (!art && slot > HEAL_SLOT) return null;
        if (!art && game.player.shape) return <span key={slot} className="art-slot is-shut"><kbd>{key}</kbd></span>;
        if (!art) return <span key={slot} className="art-slot is-shut"><kbd>{key}</kbd><small>{pt ? "Nível" : "Level"} {OPENS[PLACES[slot]]}</small></span>;
        const cost = Math.max(1, Math.round(game.player.maxMana * PRICE[art.slot]));
        const rest = Math.max(0, (ready[art.id] ?? 0) - now);
        const pause = art.slot !== HEAL_SLOT && art.shape !== "self" ? Math.max(0, breath - now) : 0;
        const share = Math.max(rest / (art.wait * 1000), pause > rest ? pause / BREATH : 0);
        return (
          <button key={slot} type="button" className={`art-slot${art.slot > HEAL_SLOT ? " is-rare" : ""}${rest > 0 ? " is-waiting" : ""}${game.player.mana < cost ? " is-dry" : ""}${wanted === art.id ? " is-wanted" : ""}`} data-testid={`art-${slot + 1}`}
            title={`${art.name}: ${textOf(art, lang)} (${shapeName(art, lang)}, ${cost} MP, ${art.wait} s)`} onClick={() => onCast(art.id)} onPointerEnter={() => onAim(art.id)} onPointerLeave={() => onAim(null)}>
            <kbd>{key}</kbd>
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
      <div className="art-modes">
        <button type="button" className={`art-mode${stand ? "" : " is-on"}`} data-testid="chase-mode" aria-pressed={!stand} title={pt ? "Seguir o alvo ou lutar parado (F)" : "Follow the target or stand and fight (F)"} onClick={onChase}>
          <kbd>F</kbd><ItemIcon item={ITEMS.leather_boots} size={24} /><small>{pt ? "Seguir" : "Follow"}</small>
        </button>
        <button type="button" className={`art-mode${guard ? " is-on" : ""}${shield ? "" : " is-dry"}`} data-testid="guard-mode" aria-pressed={guard}
          title={pt ? `Guarda (G): bloqueia ${Math.round(blockChance(game.player, true) * 100)}% dos golpes, sofre 20% menos, bate 40% menos. Treina escudo 3 vezes mais rápido.` : `Guard (G): blocks ${Math.round(blockChance(game.player, true) * 100)}% of blows, takes 20% less, hits 40% softer. The shield is learned 3 times faster.`} onClick={onGuard}>
          <kbd>G</kbd><ItemIcon item={shield ?? ITEMS.wooden_shield} size={24} /><small>{pt ? "Guarda" : "Guard"}</small>
        </button>
      </div>
    </div>
  );
}
