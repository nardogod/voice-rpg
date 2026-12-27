import { useEffect, useSyncExternalStore } from "react";
import { cardNow, closeCard, onWonder, wonderColor } from "../battle/wonders";
import { ItemIcon } from "../art/icons";
import { ITEMS } from "../content/data";
import { giftLines } from "../player/mastery";
import type { Lang, PlayerState } from "../types";
import { conciseItemStats } from "./TibiaHud";

/** The card of a rare find: what it is and what it does, for a few seconds. */
export function WonderCard({ player, lang }: { player: PlayerState; lang: Lang }) {
  const wonder = useSyncExternalStore(onWonder, cardNow);
  const id = wonder?.id;
  useEffect(() => {
    if (!id) return;
    const timer = window.setTimeout(closeCard, wonder?.great ? 7000 : 3600);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);
  if (!wonder) return null;
  const pt = lang === "pt";
  const item = ITEMS[wonder.itemId];
  const key = item.visual.shape === "key";
  const stats = conciseItemStats(item);
  return (
    <button key={wonder.id} type="button" className={`wonder-card${wonder.great ? " is-great" : ""}`} style={{ "--tint": wonderColor(wonder) } as React.CSSProperties} data-testid="wonder-card" onClick={closeCard}>
      <span className="wonder-icon"><ItemIcon item={item} size={wonder.great ? 52 : 36} /></span>
      <span className="wonder-copy">
        <small>{wonder.by ? (pt ? `${wonder.by} achou` : `${wonder.by} found`) : key ? (pt ? "Chave de masmorra" : "Dungeon key") : wonder.great ? (pt ? "Achado raríssimo" : "A very rare find") : pt ? "Achado raro" : "A rare find"}</small>
        <strong>{pt ? item.namePt : item.name}</strong>
        {wonder.great && !wonder.by ? <em>{[stats, ...giftLines(player, item, lang)].filter(Boolean).slice(0, 3).join(" · ")}</em> : key && !wonder.by ? <em>{pt ? "Use na bolsa: leva direto para lá" : "Use it from the bag: it takes you there"}</em> : null}
      </span>
    </button>
  );
}
