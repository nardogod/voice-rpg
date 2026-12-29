import { useEffect } from "react";
import { FIRST_STEPS, firstStep, type StepDoor } from "../player/firstSteps";
import { PrizeRow } from "./PrizeRow";
import type { Lang, PlayerState } from "../types";

/** The tutorial: one small card with what to do, where it is, and what it pays. */
export function FirstSteps({ player, lang, small, onDone, onSkip, onOpen }: { player: PlayerState; lang: Lang; small?: boolean; onDone: () => void; onSkip: () => void; onOpen: (door: StepDoor) => void }) {
  const step = firstStep(player);
  const done = step?.done(player) === true;
  const id = step?.id;
  useEffect(() => { if (done) onDone(); }, [done, id]);
  if (!step || player.dead) return null;
  const pt = lang === "pt";
  return (
    <section className={`first-steps${small ? " is-small" : ""}`} data-testid="first-steps" data-step={step.id}>
      <header><b>{pt ? "Primeiros passos" : "First steps"} {player.progress.first! + 1}/{FIRST_STEPS.length}</b><button type="button" data-testid="first-skip" onClick={onSkip}>{pt ? "Pular" : "Skip"}</button></header>
      <strong>{step.title(player)[lang]}</strong>
      <p>{small ? step.how[lang].replace(/ \([A-Z]\)/g, "") : step.how[lang]}</p>
      <PrizeRow prize={step.prize(player)} lang={lang} />
      <button type="button" className="btn btn-primary btn-compact" data-testid="first-open" onClick={() => onOpen(step.open)}>{step.door[lang]}</button>
    </section>
  );
}
