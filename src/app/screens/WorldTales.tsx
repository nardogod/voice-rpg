import { growthOf } from "../../game/combat/might";
import { CRAWL_LIST } from "../../game/adventure/crawl";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { fighting } from "../../game/battle/state";
import { MONSTERS } from "../../game/content/data";
import { PLACES } from "../../game/content/places";
import { knows } from "../../game/adventure/mysteries";
import { getZoneAt, getZoneName } from "../../game/helpers";
import { openPage, useReading } from "../../game/ui/reading";
import type { PlayerState, ZoneId } from "../../game/types";
import type { App } from "../useGame";

const SHOWN_MS = 9000;
const levelsOf = (zone: ZoneId, { level, x, y }: PlayerState): string => {
  const def = CRAWL_LIST.find(({ id }) => id === zone);
  // In a dungeon it is about whoever stands in it, wherever else they live.
  const levels = def ? def.spawns.map(({ templateId }) => MONSTERS[templateId].level) : Object.values(MONSTERS).filter((tpl) => tpl.zone === zone).map((tpl) => tpl.level + growthOf(level, { uid: "", templateId: tpl.id, x, y }));
  if (levels.length === 0) return "";
  const [low, high] = [Math.min(...levels), Math.max(...levels)];
  return low === high ? String(low) : `${low}–${high}`;
};

/** The name of a place and why it is like that, the first time one sets foot in it. It goes by itself. */
function PlaceBanner({ app }: { app: App }) {
  const { game, lang, runAction } = app;
  const { player } = game;
  const zone = getZoneAt(player.x, player.y);
  const fresh = game.started && !player.dead && !fighting(game) && !game.hunt && !knows(player, `place:${zone}`);
  const [shown, setShown] = useState<ZoneId | null>(null);
  useEffect(() => {
    if (!fresh) return;
    // A step over a border and back is not a visit.
    const timer = window.setTimeout(() => { setShown(zone); runAction({ type: "saw_place", zone }); }, 700);
    return () => window.clearTimeout(timer);
  }, [fresh, zone]);
  useEffect(() => {
    if (!shown) return;
    const timer = window.setTimeout(() => setShown(null), SHOWN_MS);
    return () => window.clearTimeout(timer);
  }, [shown]);
  if (!shown) return null;
  const levels = levelsOf(shown, player);
  return (
    <button type="button" key={shown} className="place-banner" data-testid="place-banner" onClick={() => setShown(null)}>
      <strong>{getZoneName(shown, lang)}</strong>
      <span>{PLACES[shown][lang]}</span>
      {levels ? <small>{lang === "pt" ? "Criaturas de nível" : "Creatures of level"} {levels}</small> : null}
    </button>
  );
}

/** A stone, a book or a wall, read as a page, with what it means for the journey. */
function ReadingPage({ app }: { app: App }) {
  const page = useReading();
  const { player } = app.game;
  const pt = app.lang === "pt";
  useEffect(() => () => openPage(null), [player.x, player.y, app.game.started]);
  useEffect(() => {
    if (!page) return;
    const close = (event: KeyboardEvent) => { if (event.key === "Escape" || event.key === " " || event.key === "Enter") { event.preventDefault(); event.stopImmediatePropagation(); openPage(null); } };
    window.addEventListener("keydown", close, true);
    return () => window.removeEventListener("keydown", close, true);
  }, [page]);
  if (!page) return null;
  return (
    <div className="reading" role="dialog" aria-label={page.title} data-testid="reading">
      <strong>{page.title}</strong>
      <p>{page.text}</p>
      {page.sense ? <p className="reading-sense"><b>{pt ? "O que isso quer dizer" : "What it means"}</b>{page.sense}</p> : null}
      <div className="reading-foot">
        <small>{page.foot}</small>
        <button type="button" className="btn btn-primary btn-compact" data-testid="reading-close" onClick={() => openPage(null)}>{pt ? "Fechar" : "Close"}</button>
      </div>
    </div>
  );
}

export function WorldTales({ app }: { app: App }) {
  // On the page itself: the corners of the screen are moved about, and these two belong to the middle.
  return createPortal(<><PlaceBanner app={app} /><ReadingPage app={app} /></>, document.body);
}
