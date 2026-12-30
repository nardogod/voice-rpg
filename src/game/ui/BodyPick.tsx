import { TONES } from "../art/figures/tones";
import type { Lang } from "../types";

const css = (color: number) => `#${color.toString(16).padStart(6, "0")}`;
/** A boy or a girl, and the colour of the skin. It changes the picture and nothing else. */
export function BodyPick({ girl, tone, lang, onPick, onTone }: { girl: boolean; tone?: number; lang: Lang; onPick: (girl: boolean) => void; onTone: (tone: number) => void }) {
  const pt = lang === "pt";
  const names = pt ? ["Menino", "Menina"] : ["Boy", "Girl"];
  return (
    <div className="body-pick" role="group" aria-label={pt ? "Aparência" : "Looks"}>
      {[false, true].map((value, i) => (
        <button key={names[i]} type="button" className={`btn btn-compact${girl === value ? " is-active" : ""}`} aria-pressed={girl === value} data-testid={value ? "body-girl" : "body-boy"} onClick={() => onPick(value)}>
          {names[i]}
        </button>
      ))}
      <span className="tone-pick" role="group" aria-label={pt ? "Cor da pele" : "Skin colour"}>
        {TONES.map((ramp, i) => (
          <button key={ramp[2]} type="button" className={`tone${(tone ?? 1) === i ? " is-active" : ""}`} style={{ background: css(ramp[2]) }} aria-pressed={(tone ?? 1) === i} aria-label={`${pt ? "Pele" : "Skin"} ${i + 1}`} title={`${pt ? "Pele" : "Skin"} ${i + 1}`} data-testid={`tone-${i}`} onClick={() => onTone(i)} />
        ))}
      </span>
    </div>
  );
}
