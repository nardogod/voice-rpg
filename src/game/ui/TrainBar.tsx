import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { isle } from "../adventure/home";
import { familiesOf, trailIn } from "../player/calling";
import { SKILL_IDS, SKILL_LABELS, armSkill, skillOfFamily, skillProgressPct, skillRate } from "../player/skills";
import { dummyNear, inYard, settleTraining, spanText, trainLeft, yardHome } from "../player/training";
import type { GameAction, Lang, PlayerState, SkillId } from "../types";
import { SkillIcon } from "../art/spellIcons";
import { NextLevel } from "./NextLevel";
import { PixelText } from "../art/pixelSvg";

type Act = (action: GameAction) => void;

/** In the training yard: what is being learnt, the choice of what to learn, and the boat back. */
export function TrainBar({ player: kept, fighting, lang, onAction }: { player: PlayerState; fighting: boolean; lang: Lang; onAction: Act }) {
  const pt = lang === "pt";
  const [open, setOpen] = useState(false);
  const [, tick] = useState(0);
  const { train } = kept.progress;
  const here = inYard(kept);
  useEffect(() => {
    if (!train) return;
    const timer = window.setInterval(() => tick((n) => n + 1), 1000);
    return () => window.clearInterval(timer);
  }, [Boolean(train)]);
  if (!here || fighting || kept.dead) return null;
  // The bar moves with every blow; the save is written now and then.
  const player = train ? settleTraining(kept, lang).player : kept;
  const near = dummyNear(player);
  const { names } = isle(yardHome(player));
  return (
    <div className="crawl-bar train-bar" data-testid="train-bar">
      {train ? (
        <>
          <strong>
            {pt ? "Treinando" : "Training"} {SKILL_LABELS[train.skill][lang]} {player.skills[train.skill].level}{" "}
            <span className="muted" data-testid="train-left">{skillProgressPct(player, train.skill)}% · {pt ? "sobe em" : "next in"} {spanText(trainLeft(player, train.skill))}</span>
          </strong>
          <span className="bar-track"><span className="bar-fill bar-skill" style={{ width: `${skillProgressPct(player, train.skill)}%` }} /></span>
        </>
      ) : <strong>{near ? (pt ? "Boneco de treino" : "Straw man") : pt ? "Chegue perto de um boneco para treinar" : "Walk up to a straw man to train"}</strong>}
      {near ? <button type="button" className="btn btn-primary btn-compact" data-testid="train-open" onClick={() => setOpen(true)}>{train ? (pt ? "Trocar treino" : "Change training") : pt ? "Escolher treino" : "Choose training"}</button> : null}
      {train ? <button type="button" className="btn btn-compact" data-testid="train-stop" onClick={() => onAction({ type: "train_end" })}>{pt ? "Parar" : "Stop"}</button> : null}
      <button type="button" className="btn btn-compact" data-testid="yard-leave" onClick={() => onAction({ type: "yard_leave" })}>{pt ? "Voltar ao píer" : "Back to the pier"} · {names[lang]}</button>
      {open && near ? createPortal(<TrainWindow player={player} lang={lang} onClose={() => setOpen(false)} onPick={(skill) => { onAction({ type: "train", skill }); setOpen(false); }} />, document.body) : null}
    </div>
  );
}

function TrainWindow({ player, lang, onClose, onPick }: { player: PlayerState; lang: Lang; onClose: () => void; onPick: (skill: SkillId) => void }) {
  const pt = lang === "pt";
  useEffect(() => {
    const onKey = (event: globalThis.KeyboardEvent) => { if (event.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  const mine = armSkill(player);
  const uses = [...familiesOf(player.branch, trailIn(player)).map(skillOfFamily), ...(player.equipment.shield ? ["shielding"] : [])];
  // What this trail lives by comes first.
  const order = [...SKILL_IDS].sort((a, b) => worth(b) - worth(a));
  function worth(id: SkillId): number { return id === mine ? 3 : id === "magic" ? 2 : uses.includes(id) ? 1 : 0; }
  return (
    <div className="map-overlay">
      <div className="map-modal journey-modal" data-testid="train-window">
        <div className="map-head">
          <PixelText text={pt ? "Treino" : "Training"} />
          <button type="button" className="btn btn-compact" onClick={onClose}>{pt ? "Fechar" : "Close"}</button>
        </div>
        <p className="muted">{pt ? "Mesma conta do Tibia, 3 vezes mais rápida. Pode fechar o jogo: o treino segue por até 12 horas e você vê o resultado quando voltar." : "The same sums as Tibia, 3 times as fast. You can close the game: it goes on for up to 12 hours, and you see what came of it when you return."}</p>
        <div className="journey-list">
          {order.map((id) => {
            const on = player.progress.train?.skill === id;
            return (
              <div key={id} className={`skill-row${on ? " is-active" : ""}`} data-testid={`train-row-${id}`}>
                <div className="skill-label"><span><SkillIcon skillId={id} />{SKILL_LABELS[id][lang]}</span><strong>{player.skills[id].level}</strong></div>
                <NextLevel player={player} what={id} lang={lang} />
                <div className="skill-label">
                  <small>{pt ? "Próximo nível em" : "Next level in"} {spanText(trainLeft(player, id))}{worth(id) === 0 ? (pt ? " · sua trilha não usa" : " · your trail does not use it") : skillRate(player.vocation, id) >= 1.4 ? (pt ? " · lento para a sua classe" : " · slow for your calling") : ""}</small>
                  <button type="button" className={`btn btn-compact${worth(id) > 0 ? " btn-primary" : ""}`} data-testid={`train-${id}`} disabled={on} onClick={() => onPick(id)}>{on ? (pt ? "Treinando" : "Training") : pt ? "Treinar" : "Train"}</button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
