import { ArtIcon } from "../art/spellIcons";
import { ARTS } from "../battle/arts";
import { askOf, degreeText, mixOf, stemOf } from "../battle/ascend";
import { TRADES_FOR, marksOf, sealsOf } from "../adventure/coffers";
import { ELEMENT_NAMES } from "../combat/elements";
import { anvilArts, isTwo, shortFor } from "../player/anvil";
import { MATERIALS } from "../player/progress";
import type { GameAction, Lang, MaterialId, PlayerState } from "../types";

/** What the second degree makes of a spell, for the book and for the anvil. */
export const twoText = (id: string, lang: Lang): string => degreeText(ARTS[id], lang, (element) => ELEMENT_NAMES[element][lang]);

/** Bento's anvil: every spell of the trail, what it would become and what is missing. */
export function ColdAnvil({ player, lang, onAction }: { player: PlayerState; lang: Lang; onAction: (action: GameAction) => void }) {
  const pt = lang === "pt";
  const list = anvilArts(player);
  return (
    <section className="talk-quest cold-anvil" data-testid="cold-anvil">
      <div className="talk-title">{pt ? "Bigorna fria" : "The cold anvil"} · {TRADES_FOR.seal.name[lang]}: {sealsOf(player)}</div>
      <p className="talk-text">{pt ? "Aqui uma magia vira de nível II: muda de cor, bate 30% mais forte e passa a ter dois elementos. Quem não ataca aprende um efeito novo." : "Here a spell becomes degree II: it changes colour, hits 30% harder and is made of two elements. One that does not strike learns something new."}</p>
      <small className="muted">{pt ? `Os Lacres vêm de Greta, na Vila: ${TRADES_FOR.seal.marks} Marcas de Caça cada um. Você tem ${marksOf(player)} marcas.` : `Seals come from Greta, in the Vale: ${TRADES_FOR.seal.marks} Hunt Marks each. You have ${marksOf(player)} marks.`}</small>
      {list.map((art) => {
        const done = isTwo(player, art.id);
        const ask = askOf(art.id);
        const short = done ? [] : shortFor(player, art.id, lang);
        return (
          <div key={art.id} className="anvil-row" data-testid={`anvil-${art.id}`} style={{ borderLeftColor: mixOf(ARTS[art.id])[1] }}>
            <span className="anvil-faces"><ArtIcon id={art.id} size={34} /><i aria-hidden="true">→</i><ArtIcon id={art.id} size={40} two /></span>
            <span className="anvil-copy">
              <strong>{art.name} II</strong>
              <span>{twoText(art.id, lang)}</span>
              {done ? null : <small>{ask.seals} {TRADES_FOR.seal.name[lang]} · {ask.gold}g · {(Object.entries(ask.materials) as [MaterialId, number][]).map(([what, much]) => `${much} ${MATERIALS[what][pt ? "namePt" : "name"]}`).join(" · ")}</small>}
              {short.length > 0 ? <small className="is-short">{pt ? "Falta" : "Missing"}: {short.join(", ")}</small> : null}
            </span>
            {done ? <b className="anvil-done">{pt ? "Pronta" : "Done"}</b> : <button type="button" className="btn btn-primary btn-compact" data-testid={`ascend-${stemOf(art.id)}`} disabled={short.length > 0} onClick={() => onAction({ type: "ascend", art: art.id })}>{pt ? "Forjar" : "Forge"}</button>}
          </div>
        );
      })}
    </section>
  );
}
