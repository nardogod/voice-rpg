import { useEffect, useRef, useState } from "react";
import { gains, levelsOf, type Gain, type GrowId } from "../player/growth";
import { armOfTrail } from "../player/mastery";
import type { Lang, PlayerState } from "../types";
import { OpeningIcon } from "./GrowthRoad";

const SHOWN_MS = 6500;
/** Says out loud that something went up, and what for. A click opens it on the board. */
export function GrowthToast({ player, who, lang, onOpen }: { player: PlayerState; who: string; lang: Lang; onOpen: (id: GrowId | null) => void }) {
  const pt = lang === "pt";
  const seen = useRef<{ who: string; levels: Record<string, number> } | null>(null);
  const [queue, setQueue] = useState<Gain[]>([]);
  const { callings, mastery, trades, crafts, craftXp } = player.progress;
  useEffect(() => {
    const levels = levelsOf(player);
    const before = seen.current;
    seen.current = { who, levels };
    // Somebody else's levels are no news.
    if (!before || before.who !== who) { setQueue([]); return; }
    const fresh = gains(before.levels, player, lang);
    // A save that has just been read brings everything at once.
    if (fresh.length > 0 && fresh.length <= 4) setQueue((now) => [...now.filter((entry) => !fresh.some(({ id }) => id === entry.id)), ...fresh].slice(-4));
    // Only what is made of levels matters here.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [who, lang, callings, mastery, trades, crafts, craftXp, player.skills]);
  const first = queue[0];
  const key = first ? `${first.id}${first.level}` : "";
  useEffect(() => {
    if (!key) return;
    const timer = window.setTimeout(() => setQueue((now) => now.slice(1)), SHOWN_MS);
    return () => window.clearTimeout(timer);
  }, [key]);
  if (!first) return null;
  return (
    <button key={key} type="button" className="growth-toast" data-testid="growth-toast" onClick={() => { setQueue((now) => now.slice(1)); onOpen(first.id.startsWith("skill:") ? null : first.id.startsWith("calling:") ? armOfTrail(player) : (first.id as GrowId)); }}>
      <strong>{first.name} <b>{first.level}</b></strong>
      <span className="growth-each">{first.each}</span>
      {first.opens.slice(0, 4).map((opening) => <span key={opening.text} className="growth-open"><OpeningIcon opening={opening} size={24} />{pt ? "Novo: " : "New: "}{opening.text}</span>)}
      {first.opens.length > 4 ? <small>{pt ? `e mais ${first.opens.length - 4}` : `and ${first.opens.length - 4} more`}</small> : null}
      {first.next ? <small>{first.next}</small> : null}
    </button>
  );
}
