import { useState } from "react";
import { NAME_PIECES } from "../content/mysteries";
import { CHRONICLES, CHRONICLE_GROUPS, ORIGINS, TALES, type Tale } from "../content/lore";
import { chronicleOpen, chronicleSecret, isTold, taleText } from "../adventure/lore";
import { nameRead } from "../adventure/mysteries";
import { questById } from "../adventure/story";
import { LOST_PAGES, hasFound } from "../adventure/explore";
import { PAGES } from "../content/pages";
import type { Lang, PlayerState } from "../types";

/** Who everybody is and what they want, as far as this character has found out. */
export function ChronicleTab({ player, lang }: { player: PlayerState; lang: Lang }) {
  const pt = lang === "pt";
  const [open, setOpen] = useState<string | null>(null);
  const origin = ORIGINS[player.branch];
  const read = nameRead(player);
  const known = CHRONICLES.filter((entry) => chronicleOpen(player, entry));
  const told = TALES.filter((tale) => isTold(player, tale));
  const searching = player.progress.story[questById("torn_page")!.id] === "done" || read.length > 0;
  const pages = LOST_PAGES.filter((spot) => hasFound(player, spot.id));
  const moment = (tale: Tale) => (
    <div key={tale.id} className="journey-row chronicle">
      <div className="journey-copy">
        <button type="button" className="chronicle-title" aria-expanded={open === tale.id} onClick={() => setOpen(open === tale.id ? null : tale.id)}>{tale.title[lang]}</button>
        {open === tale.id ? taleText(player, tale, lang).map((part, i) => <p key={i}>{part}</p>) : null}
      </div>
    </div>
  );
  return (
    <>
      <div className="journey-row chronicle is-own">
        <div className="journey-copy">
          <strong>{origin.title[lang]}</strong>
          <p>{origin.why[lang]}</p>
        </div>
      </div>
      {searching ? (
        <div className="journey-row chronicle" data-testid="name-pieces">
          <div className="journey-copy">
            <strong>{pt ? "O nome do rei" : "The king's name"}</strong>
            <span className="name-pieces">{NAME_PIECES.map((piece) => <b key={piece} className={read.includes(piece) ? "is-read" : undefined}>{read.includes(piece) ? piece : "?"}</b>)}</span>
            <p>{read.length === 4 ? (pt ? "Fira o rei na cidadela até ele cansar, e diga o nome em voz alta." : "Wound the king in the citadel until he tires, and say the name aloud.") : pt ? "Há uma laje riscada em cada ilha: na cripta do Vale, no fundo da pirâmide, no Templo do Eclipse e no Recife Seco." : "There is a scratched slab on each isle: in the crypt of the Vale, at the bottom of the pyramid, in the Temple of the Eclipse and on the Dry Reef."}</p>
          </div>
        </div>
      ) : null}
      {(Object.keys(CHRONICLE_GROUPS) as (keyof typeof CHRONICLE_GROUPS)[]).map((group) => {
        const all = CHRONICLES.filter((entry) => entry.group === group);
        return (
          <div key={group}>
            <div className="log-title">{CHRONICLE_GROUPS[group][lang]} · {all.filter((entry) => known.includes(entry)).length}/{all.length}</div>
            {all.filter((entry) => known.includes(entry)).map((entry) => (
              <div key={entry.id} className="journey-row chronicle">
                <div className="journey-copy">
                  <strong>{entry.name[lang]}</strong>
                  <p>{entry.text[lang]}</p>
                  {chronicleSecret(player, entry) ? <p className="is-secret">{entry.secret!.text[lang]}</p> : null}
                </div>
              </div>
            ))}
          </div>
        );
      })}
      {pages.length > 0 ? (
        <div className="journey-row chronicle" data-testid="lost-pages">
          <div className="journey-copy">
            <strong>{pt ? "O diário perdido" : "The lost diary"} · {pages.length}/{LOST_PAGES.length}</strong>
            {pages.map((spot) => <p key={spot.id}>{spot.page + 1}. {PAGES[spot.page][lang]}</p>)}
          </div>
        </div>
      ) : null}
      {told.length > 0 ? <div className="log-title">{pt ? "MOMENTOS" : "MOMENTS"}</div> : null}
      {told.map(moment)}
    </>
  );
}
