import { artsOf, OPENS, opensAt, PRICE, STYLES } from "../battle/arts";
import { artIcon, SHAPE_NAMES } from "../battle/look";
import { kit } from "../battle/state";
import { SpellIcon } from "../art/spellIcons";
import type { Lang, PlayerState } from "../types";

const PLACES = { pt: ["Ataque principal", "Ataque de área ou controle", "Defesa e movimento", "Suprema"], en: ["Main attack", "Area or control", "Defence and movement", "Ultimate"] };

/** Where a player decides how the calling is played: a whole style at once, or one spell for each place. */
export function ArtBook({ player, lang, fighting, onPick }: { player: PlayerState; lang: Lang; fighting: boolean; onPick: (picks: (number | undefined)[]) => void }) {
  const pt = lang === "pt";
  const worn = kit(player);
  const list = artsOf(player.branch);
  return (
    <div className="art-book" data-testid="art-book-window">
      <p className="muted">{fighting ? (pt ? "Termine a luta para trocar." : "Finish the fight to change.") : pt ? "Escolha um estilo pronto ou misture: uma magia para cada espaço. Trocar é grátis, fora de luta." : "Pick a ready style or mix: one spell for each place. Changing is free, out of a fight."}</p>
      <div className="art-styles">
        {STYLES[player.branch][lang].map((name, pick) => {
          const mine = list.filter((art) => art.pick === pick);
          const on = worn.slice(0, 4).every((art) => !art || art.pick === pick);
          return (
            <button key={name} type="button" className={`btn${on ? " btn-primary" : ""}`} data-testid={`style-${pick}`} disabled={fighting} onClick={() => onPick([pick, pick, pick, pick])}>
              <span className="art-row">{mine.map((art) => <SpellIcon key={art.id} spellId={artIcon(art)} size={24} />)}</span>
              {name}
            </button>
          );
        })}
      </div>
      {PLACES[lang].map((title, slot) => (
        <section key={title}>
          <h3 className="skill-section">{slot + 1}. {title} <small>{Math.max(1, Math.round(player.maxMana * PRICE[slot]))} MP</small></h3>
          <div className="art-choices">
            {list.filter((art) => art.slot === slot).map((art) => {
              const shut = player.level < opensAt(art);
              const on = worn[slot]?.id === art.id;
              return (
                <button key={art.id} type="button" className={`art-choice${on ? " is-on" : ""}${shut ? " is-shut" : ""}`} data-testid={`pick-${art.id}`} disabled={shut || fighting} aria-pressed={on} onClick={() => onPick(OPENS.map((_, i) => (i === slot ? art.pick : undefined)))}>
                  <SpellIcon spellId={artIcon(art)} size={36} />
                  <span>
                    <strong>{art.name}</strong>
                    <em>{shut ? `${pt ? "Nível" : "Level"} ${opensAt(art)}` : `${SHAPE_NAMES[art.shape][lang]} · ${art.wait} s`}</em>
                    <span>{art.text[lang]}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
