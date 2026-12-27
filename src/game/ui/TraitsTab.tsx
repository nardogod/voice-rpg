import { gripOf, wayOf } from "../battle/ways";
import { perkText } from "../player/mastery";
import { TRAITS, TRAIT_MOST, buildTraits, buildsFor, suits, traitPoints, traitsLeft, traitsOf, type TraitId, type Traits } from "../player/traits";
import type { Lang, PlayerState } from "../types";

/** Where the points of the levels go: how this character plays, and not only what it casts. */
export function TraitsTab({ player, lang, fighting, onSet }: { player: PlayerState; lang: Lang; fighting: boolean; onSet: (traits: Traits) => void }) {
  const pt = lang === "pt";
  const has = traitsOf(player);
  const left = traitsLeft(player);
  const all = traitPoints(player);
  const way = wayOf(player);
  const grip = gripOf(player.equippedWeapon).tells[lang];
  const put = (id: TraitId, by: number) => onSet({ ...has, [id]: Math.max(0, Math.min(TRAIT_MOST, (has[id] ?? 0) + by)) });
  return (
    <div className="traits" data-testid="traits">
      {way ? <div className="journey-row trait-way" style={{ borderLeftColor: way.color }}><div className="journey-copy"><strong style={{ color: way.color }}>{pt ? "Seu jeito de jogar" : "How you play"}: {way.names[lang]}</strong><span>{way.rule[lang]}</span></div></div> : null}
      {grip ? <p className="faint">{pt ? "Sua arma" : "Your weapon"}: {grip}.</p> : null}
      <div className="art-points">
        <strong data-testid="trait-points">{pt ? `Pontos: ${left} de ${all}` : `Points: ${left} of ${all}`}</strong>
        <span className="muted">{pt ? `Um ponto por nível, até ${TRAIT_MOST} em cada. Mudar é grátis fora de luta.` : `One point for each level, up to ${TRAIT_MOST} in each. Changing is free outside a fight.`}</span>
        <button type="button" className="btn btn-compact" data-testid="trait-reset" disabled={fighting || left === all} onClick={() => onSet({})}>{pt ? "Devolver pontos" : "Take points back"}</button>
      </div>
      <div className="log-title">{pt ? "ESCOLHA UM ESTILO PRONTO" : "PICK A READY STYLE"}</div>
      <div className="trait-builds">
        {buildsFor(player.branch).map((build) => {
          const wanted = buildTraits(build, all);
          const on = all > 0 && TRAITS.every(({ id }) => (wanted[id] ?? 0) === (has[id] ?? 0));
          return (
            <button key={build.id} type="button" className={`btn${on ? " btn-primary" : ""}`} data-testid={`build-${build.id}`} aria-pressed={on} disabled={fighting || all === 0} onClick={() => onSet(wanted)}>
              <b>{build.names[lang]}{suits(player.branch, build) ? <i> ★</i> : null}</b>
              <span>{build.how[lang]}</span>
            </button>
          );
        })}
      </div>
      <div className="log-title">{pt ? "OU MONTE O SEU" : "OR BUILD YOUR OWN"}</div>
      {TRAITS.map(({ id, names, why, gives }) => {
        const n = has[id] ?? 0;
        return (
          <div key={id} className="journey-row trait" data-testid={`trait-${id}`}>
            <div className="journey-copy">
              <strong>{names[lang]} <b>{n}</b></strong>
              <span>{why[lang]}</span>
              <small>{gives.map((gift) => perkText({ kind: gift.kind, value: Math.round(gift.value * Math.max(1, n) * 10) / 10 }, lang).replace(/(\d)\.(\d)/g, pt ? "$1,$2" : "$1.$2")).join(" · ")}{n === 0 ? (pt ? " (por ponto)" : " (each point)") : ""}</small>
            </div>
            <button type="button" className="btn btn-compact" aria-label={`${names[lang]} -1`} disabled={fighting || n === 0} onClick={() => put(id, -1)}>−</button>
            <button type="button" className={`btn btn-compact${left > 0 && n < TRAIT_MOST ? " btn-primary" : ""}`} data-testid={`trait-${id}-more`} aria-label={`${names[lang]} +1`} disabled={fighting || left === 0 || n >= TRAIT_MOST} onClick={() => put(id, 1)}>+</button>
          </div>
        );
      })}
    </div>
  );
}
