import { ALTARS, OFFERING } from "../content/mysteries";
import { describe, isSpent, thingBeside } from "../adventure/mysteries";
import { MATERIALS } from "../player/progress";
import type { GameAction, Lang, MaterialId, PlayerState } from "../types";

const VERB = { lever: { pt: "Puxar", en: "Pull" }, hoard: { pt: "Abrir", en: "Open" } };

/** Beside a lever, an altar, a book or a chest of the mysteries: what it is and what can be done. */
export function ThingBar({ player, fighting, lang, onAction }: { player: PlayerState; fighting: boolean; lang: Lang; onAction: (action: GameAction) => void }) {
  const thing = thingBeside(player);
  if (!thing || fighting || player.dead) return null;
  const spent = isSpent(player, thing);
  // All that is carried in the right amount is offered, not only what would fit.
  const gifts = thing.kind === "altar" && !spent ? (Object.keys(player.progress.materials) as MaterialId[]).filter((id) => (player.progress.materials[id] ?? 0) >= OFFERING) : [];
  const words = thing.kind === "writing" ? describe(player, thing, lang) : spent || thing.kind !== "altar" ? thing.name[lang] : `${thing.name[lang]}. ${lang === "pt" ? `Aceita ${OFFERING} de um material.` : `It takes ${OFFERING} of one material.`}${gifts.length === 0 ? (lang === "pt" ? " Você não carrega nada que sirva." : " You carry nothing to give.") : ""}`;
  return (
    <div className="crawl-bar thing-bar" data-testid="thing-bar">
      <strong>{words}{spent && thing.kind === "altar" ? ` · ${ALTARS.filter((altar) => isSpent(player, altar)).length}/${ALTARS.length}` : ""}</strong>
      {!spent && (thing.kind === "lever" || thing.kind === "hoard") ? (
        <button type="button" className="btn btn-primary btn-compact" data-testid="thing-use" onClick={() => onAction({ type: "touch" })}>{VERB[thing.kind][lang]}</button>
      ) : null}
      {gifts.map((id) => (
        <button key={id} type="button" className="btn btn-compact" onClick={() => onAction({ type: "touch", material: id })}>{MATERIALS[id][lang === "pt" ? "namePt" : "name"]}</button>
      ))}
    </div>
  );
}
