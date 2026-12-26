import { useState } from "react";
import { ItemIcon, MaterialIcon } from "../art/icons";
import { ArtIcon } from "../art/spellIcons";
import { ITEMS } from "../content/data";
import type { Milestone, Opening } from "../player/growth";
import type { Lang } from "../types";

export function OpeningIcon({ opening, size }: { opening: Opening; size: number }) {
  const { icon } = opening;
  if (!icon) return <i className="road-dot" aria-hidden="true">★</i>;
  return "item" in icon ? <ItemIcon item={ITEMS[icon.item]} size={size} /> : "material" in icon ? <MaterialIcon id={icon.material} size={size} /> : <ArtIcon id={icon.art} size={size} />;
}

/** The road ahead: what each level opens, with what is already open folded away. */
export function GrowthRoad({ steps, level, lang }: { steps: Milestone[]; level: number; lang: Lang }) {
  const pt = lang === "pt";
  const [all, setAll] = useState(false);
  const done = steps.filter((step) => step.level <= level);
  const ahead = steps.filter((step) => step.level > level);
  const shown = [...(all ? done : done.slice(-1)), ...ahead];
  return (
    <div className="road" data-testid="growth-road">
      {done.length > 1 ? (
        <button type="button" className="btn btn-compact" data-testid="road-all" onClick={() => setAll(!all)}>{all ? (pt ? "Esconder o que já abriu" : "Hide what is open") : pt ? `Ver o que já abriu (${done.length})` : `See what is open (${done.length})`}</button>
      ) : null}
      {shown.map((step) => {
        const open = step.level <= level;
        const next = step === ahead[0];
        return (
          <div key={step.level} className={`road-step${open ? " is-open" : next ? " is-next" : ""}`} data-testid={`road-${step.level}`}>
            <b>{open ? "✓" : ""}{step.level}</b>
            <div>
              {step.opens.map((opening) => <span key={opening.text}><OpeningIcon opening={opening} size={22} />{opening.text}</span>)}
              {next ? <small>{pt ? (step.level - level === 1 ? "No próximo nível" : `Faltam ${step.level - level} níveis`) : step.level - level === 1 ? "With the next level" : `${step.level - level} levels to go`}</small> : null}
            </div>
          </div>
        );
      })}
    </div>
  );
}
