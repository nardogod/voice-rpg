import { AWAKENINGS, awakeOf } from "../player/awaken";
import { gripOf, wayOf } from "../battle/ways";
import { perkText } from "../player/mastery";
import { GRIT_STRIKES } from "../battle/might";
import { shieldTrail } from "../combat/shieldArm";
import { TRAITS, TRAIT_EACH, buildTraits, buildsFor, suits, traitPoints, traitsLeft, traitsOf, type TraitId, type Traits } from "../player/traits";
import type { Lang, PlayerState } from "../types";

/** Where the points of the levels go: how this character plays, and not only what it casts. */
export function TraitsTab({ player, lang, fighting, onSet, onAwaken }: { player: PlayerState; lang: Lang; fighting: boolean; onSet: (traits: Traits) => void; onAwaken: (level: number, pick: number) => void }) {
  const pt = lang === "pt";
  const has = traitsOf(player);
  const left = traitsLeft(player);
  const all = traitPoints(player);
  const way = wayOf(player);
  const grip = gripOf(player.equippedWeapon).tells[lang];
  const put = (id: TraitId, by: number) => onSet({ ...has, [id]: Math.max(0, (has[id] ?? 0) + Math.min(by, left)) });
  return (
    <div className="traits" data-testid="traits">
      {way ? <div className="journey-row trait-way" style={{ borderLeftColor: way.color }}><div className="journey-copy"><strong style={{ color: way.color }}>{pt ? "Seu jeito de jogar" : "How you play"}: {way.names[lang]}</strong><span>{way.rule[lang]}</span></div></div> : null}
      {grip ? <p className="faint">{pt ? "Sua arma" : "Your weapon"}: {grip}.</p> : null}
      <div className="art-points">
        <strong data-testid="trait-points">{pt ? `Pontos: ${left} de ${all}` : `Points: ${left} of ${all}`}</strong>
        <span className="muted">{pt ? `${TRAIT_EACH} pontos por nível, sem limite em nenhum. Morrer não tira pontos. Mudar é grátis fora de luta.` : `${TRAIT_EACH} points for each level, with no limit in any. Dying takes none away. Changing is free outside a fight.`}</span>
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
      {TRAITS.map(({ id, names, why, tells }) => {
        const n = has[id] ?? 0;
        return (
          <div key={id} className="journey-row trait" data-testid={`trait-${id}`}>
            <div className="journey-copy">
              <strong>{names[lang]} <b>{n}</b></strong>
              <span>{why[lang]}{id === "grit" && shieldTrail(player) ? (pt ? " No Escudo, dá também um pouco de dano." : " With the Shield, a little damage too.") : ""}</span>
              <small>{tells(Math.max(1, n), pt)}{id === "grit" && shieldTrail(player) ? ` · +${(Math.max(1, n) * GRIT_STRIKES).toFixed(1).replace(".", pt ? "," : ".")}% ${pt ? "de dano" : "damage"}` : ""}{n === 0 ? (pt ? " (por ponto)" : " (each point)") : ""}</small>
            </div>
            <button type="button" className="btn btn-compact" aria-label={`${names[lang]} -1`} disabled={fighting || n === 0} onClick={() => put(id, -1)}>−</button>
<button type="button" className={`btn btn-compact${left > 0 ? " btn-primary" : ""}`} data-testid={`trait-${id}-more`} aria-label={`${names[lang]} +1`} disabled={fighting || left === 0} onClick={() => put(id, 1)}>+</button>
            <button type="button" className="btn btn-compact trait-ten" data-testid={`trait-${id}-ten`} aria-label={`${names[lang]} +10`} disabled={fighting || left < 2} onClick={() => put(id, 10)}>+10</button>
          </div>
        );
      })}
      <div className="log-title">{pt ? "DESPERTARES" : "AWAKENINGS"}</div>
      <p className="faint">{pt ? "Do nível 40 em diante, a cada dez níveis você escolhe um de três. Pode trocar quando quiser, fora de luta." : "From level 40 on, every ten levels you choose one of three. You can change it whenever you like, outside a fight."}</p>
      {AWAKENINGS.map(({ level, title, ways }) => player.level + 10 < level ? null : (
        <div key={level} className="awakening" data-testid={`awaken-${level}`}>
          <strong>{level} · {title[lang]}</strong>
          <div className="trait-builds">
            {ways.map((way, i) => { const on = player.level >= level && awakeOf(player)[level] === i; return (
              <button key={way.names.en} type="button" className={`btn${on ? " btn-primary" : ""}`} data-testid={`awaken-${level}-${i}`} aria-pressed={on} disabled={fighting || player.level < level} onClick={() => onAwaken(level, i)}>
                <b>{way.names[lang]}</b>
                <span>{way.gives.map((gift) => perkText(gift, lang)).join(" · ")}</span>
              </button>
            ); })}
          </div>
        </div>
      ))}
    </div>
  );
}
