import type { Lang } from "../types";

/** A boy or a girl. It changes the picture and nothing else. */
export function BodyPick({ girl, lang, onPick }: { girl: boolean; lang: Lang; onPick: (girl: boolean) => void }) {
  const names = lang === "pt" ? ["Menino", "Menina"] : ["Boy", "Girl"];
  return (
    <div className="body-pick" role="group" aria-label={lang === "pt" ? "Aparência" : "Looks"}>
      {[false, true].map((value, i) => (
        <button key={names[i]} type="button" className={`btn btn-compact${girl === value ? " is-active" : ""}`} aria-pressed={girl === value} data-testid={value ? "body-girl" : "body-boy"} onClick={() => onPick(value)}>
          {names[i]}
        </button>
      ))}
    </div>
  );
}
