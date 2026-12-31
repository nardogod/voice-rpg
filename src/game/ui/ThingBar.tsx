import { ISLES, fare, pierNear } from "../adventure/home";
import { ALTARS, OFFERING } from "../content/mysteries";
import type { Thing } from "../content/mysteries";
import { isSolved, isSpent, leverClue, leversDown, thingBeside } from "../adventure/mysteries";
import { MATERIALS } from "../player/progress";
import { cofferWait } from "../adventure/coffers";
import type { GameAction, Lang, MaterialId, PlayerState } from "../types";

const VERB: Partial<Record<Thing["kind"], Record<Lang, string>>> = {
  lever: { pt: "Puxar", en: "Pull" }, hoard: { pt: "Abrir", en: "Open" }, coffer: { pt: "Abrir", en: "Open" }, brazier: { pt: "Mexer no fogo", en: "Stir the fire" }, bell: { pt: "Tocar", en: "Ring" }, slab: { pt: "Ler", en: "Read" }, stone: { pt: "Tocar", en: "Touch" }, rift: { pt: "Atravessar", en: "Cross over" },
};
/** These can be used as often as one likes. */
const AGAIN = new Set<Thing["kind"]>(["brazier", "bell", "slab", "rift"]);

/** Beside a lever, an altar, a book or a chest of the mysteries: what it is and what can be done. */
export function ThingBar({ player, fighting, lang, onAction }: { player: PlayerState; fighting: boolean; lang: Lang; onAction: (action: GameAction) => void }) {
  const thing = thingBeside(player);
  // What is written opens as a page: it has a button and a key of its own.
  if (!thing || thing.kind === "writing" || fighting || player.dead) return null;
  const spent = isSpent(player, thing);
  // All that is carried in the right amount is offered, not only what would fit.
  const gifts = thing.kind === "altar" && !spent ? (Object.keys(player.progress.materials) as MaterialId[]).filter((id) => (player.progress.materials[id] ?? 0) >= OFFERING) : [];
  const words = spent || thing.kind !== "altar" ? thing.name[lang] : `${thing.name[lang]}. ${lang === "pt" ? `Aceita ${OFFERING} de um material.` : `It takes ${OFFERING} of one material.`}${gifts.length === 0 ? (lang === "pt" ? " Você não carrega nada que sirva." : " You carry nothing to give.") : ""}`;
  return (
    <div className="crawl-bar thing-bar" data-testid="thing-bar">
      <strong>{words}{thing.kind === "coffer" ? ` · ${cofferWait(player, thing, Date.now(), lang) ?? (lang === "pt" ? "destrancado" : "unlocked")}` : ""}{spent && thing.kind === "altar" ? ` · ${ALTARS.filter((altar) => isSpent(player, altar)).length}/${ALTARS.length}` : ""}{thing.kind === "lever" && !isSolved(player, "pyramid") ? ` · ${leversDown(player).length}/4. ${leverClue(player, lang)}.` : ""}</strong>
      {thing.kind === "device" && !spent ? <button type="button" className="btn btn-primary btn-compact" data-testid="thing-use" onClick={() => onAction({ type: "touch" })}>{thing.verb[lang]}</button> : null}
      {VERB[thing.kind] && (AGAIN.has(thing.kind) ? thing.kind !== "rift" || spent : !spent) ? (
        <button type="button" className="btn btn-primary btn-compact" data-testid="thing-use" onClick={() => onAction({ type: "touch" })}>{VERB[thing.kind]![lang]}</button>
      ) : null}
      {gifts.map((id) => (
        <button key={id} type="button" className="btn btn-compact" onClick={() => onAction({ type: "touch", material: id })}>{MATERIALS[id][lang === "pt" ? "namePt" : "name"]}</button>
      ))}
    </div>
  );
}

/** At the end of a pier: where the ship goes, for how much, and how hard it is over there. */
export function PierBar({ player, fighting, lang, onAction }: { player: PlayerState; fighting: boolean; lang: Lang; onAction: (action: GameAction) => void }) {
  const here = pierNear(player);
  if (!here || fighting || player.dead) return null;
  return (
    <div className="crawl-bar thing-bar" data-testid="pier-bar">
      <button type="button" className="btn btn-compact yard-go" data-testid="yard-go" onClick={() => onAction({ type: "yard_go" })}>{lang === "pt" ? "Área de Treino · grátis" : "Training Yard · free"}</button>
      <strong>{lang === "pt" ? "Barco para" : "Boat to"}</strong>
      {ISLES.filter(({ id }) => id !== here.id).sort((a, b) => parseInt(a.level, 10) - parseInt(b.level, 10)).map(({ id, names, level }) => (
        <button key={id} type="button" className="btn btn-primary btn-compact" data-testid={`sail-${id}`} onClick={() => onAction({ type: "sail", to: id })}>
          {names[lang]} · {lang === "pt" ? "Nv" : "Lv"} {level} · {fare(here.id, id)}g
        </button>
      ))}
    </div>
  );
}
