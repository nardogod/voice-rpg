import { useState } from "react";
import { caseSolved, openCases } from "../adventure/cases";
import type { Case } from "../content/cases";
import type { GameAction, Lang, PlayerState } from "../types";

/** One case: a few sentences with holes in them. */
function CaseSheet({ entry, player, lang, onAction }: { entry: Case; player: PlayerState; lang: Lang; onAction: (action: GameAction) => void }) {
  const pt = lang === "pt";
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const solved = caseSolved(player, entry.id);
  return (
    <div className={`journey-row chronicle case${solved ? " is-solved" : ""}`} data-testid={`case-${entry.id}`}>
      <div className="journey-copy">
        <strong>{entry.title[lang]}</strong>
        {solved ? null : <p className="muted">{entry.intro[lang]}</p>}
        <p className="case-text">
          {entry.text[lang].split(/(\{\w+\})/).map((part, i) => {
            const blank = entry.blanks[part.slice(1, -1)];
            if (!blank || !part.startsWith("{")) return part;
            const key = part.slice(1, -1);
            if (solved) return <b key={i}>{blank.options[blank.answer][lang]}</b>;
            return (
              <select key={i} data-testid={`blank-${entry.id}-${key}`} aria-label={pt ? "Lacuna" : "Blank"} value={answers[key] ?? ""} onChange={(event) => setAnswers({ ...answers, [key]: event.target.value })}>
                <option value="">______</option>
                {Object.entries(blank.options).map(([id, text]) => <option key={id} value={id}>{text[lang]}</option>)}
              </select>
            );
          })}
        </p>
        {solved ? <p className="is-secret">{entry.solved[lang]}</p> : (
          <button type="button" className="btn btn-primary btn-compact" data-testid={`solve-${entry.id}`} disabled={Object.keys(entry.blanks).some((key) => !answers[key])} onClick={() => onAction({ type: "case_solve", id: entry.id, answers })}>{pt ? "É isto" : "This is it"}</button>
        )}
      </div>
    </div>
  );
}

export function CaseBoard({ player, lang, onAction }: { player: PlayerState; lang: Lang; onAction: (action: GameAction) => void }) {
  const cases = openCases(player);
  if (cases.length === 0) return null;
  return (
    <>
      <div className="log-title">{lang === "pt" ? "CASOS" : "CASES"} · {cases.filter((entry) => caseSolved(player, entry.id)).length}/{cases.length}</div>
      {cases.map((entry) => <CaseSheet key={entry.id} entry={entry} player={player} lang={lang} onAction={onAction} />)}
    </>
  );
}
