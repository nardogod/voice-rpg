import { useEffect, useState } from "react";
import { MAX_LEVEL } from "../content/config";
import { huntRate, short } from "../player/ledger";
import type { Lang, PlayerState } from "../types";

/** How the hunt is going: experience and gold by the hour, and how long to the next level. It shows only while there is a hunt. */
export function HuntPanel({ player, lang }: { player: PlayerState; lang: Lang }) {
  const pt = lang === "pt";
  const [, look] = useState(0);
  useEffect(() => { const timer = window.setInterval(() => look((n) => n + 1), 3000); return () => window.clearInterval(timer); }, []);
  const rate = huntRate(player, Date.now(), player.level >= MAX_LEVEL);
  const rested = player.progress.rested ?? 0;
  if (!rate && rested <= 0) return null;
  const wait = rate?.toLevel ? (rate.toLevel >= 60 ? `${Math.floor(rate.toLevel / 60)}h${rate.toLevel % 60 ? String(rate.toLevel % 60).padStart(2, "0") : ""}` : `${rate.toLevel} min`) : null;
  return (
    <div className="hunt-panel" data-testid="hunt-panel" title={pt ? "Média dos últimos 10 minutos. Some depois de 5 minutos sem lutar." : "Mean of the last 10 minutes. It goes away after 5 minutes without a fight."}>
      {rate ? (
        <>
          <span><b>{short(rate.xp)}</b> XP/h</span>
          <span><b>{short(rate.gold)}</b> {pt ? "ouro/h" : "gold/h"}</span>
          {wait ? <span>{pt ? "Nível" : "Level"} {player.level + 1} {pt ? "em" : "in"} <b>{wait}</b></span> : null}
        </>
      ) : null}
      {rested > 0 ? <span className="is-rested">{pt ? "Descansado: XP em dobro por mais" : "Rested: double XP for"} <b>{short(rested)}</b> XP</span> : null}
    </div>
  );
}
