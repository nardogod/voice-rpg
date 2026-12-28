import { CRAWLS, doorMs, beaten, defOf, doorBeside, dungeonOf, isCleared, type OpenDoor, keysOf, roomNumber, secondsLeft } from "../adventure/crawl";
import { GRADE_LEVELS, RULES, bestGrade, gradeFor, markGrade, openGrade, parMs, richer, rulesOf } from "../adventure/grades";
import { useState } from "react";
import type { Lang, PlayerState } from "../types";

const clock = (ms: number, pt: boolean): string => (ms <= 0 ? (pt ? "sem a peça extra" : "no extra piece") : `${pt ? "peça extra por" : "extra piece for"} ${Math.floor(ms / 60_000)}:${String(Math.floor((ms % 60_000) / 1000)).padStart(2, "0")}`);
/** At the door: what it takes to go in. Inside: the room, what is left and what waits in the chest. */
export function CrawlBar({ player, fighting, lang, openDoor, friends, onEnter, onQuit, onPutAway, onMenu }: { onMenu: () => void; onPutAway: () => void; openDoor: OpenDoor | null; friends: number; player: PlayerState; fighting: boolean; lang: Lang; onEnter: (grade: number) => void; onQuit: () => void }) {
  const pt = lang === "pt";
  const { run } = player;
  const [, look] = useState(0);
  if (!run) {
    // A friend's open door calls from anywhere.
    const calls = openDoor && Date.now() < openDoor.openedAt + doorMs(CRAWLS[openDoor.crawl]) ? openDoor : null;
    const inHand = player.picking ? dungeonOf(player.picking) : null;
    const def = doorBeside(player) ?? inHand ?? (calls ? CRAWLS[calls.crawl] : null);
    if (player.dead || fighting || !def) return null;
    const keys = keysOf(player, def);
    const friend = calls && calls.crawl === def.id ? calls.hostName : null;
    const most = friend || keys === 0 ? 0 : openGrade(player, def.id, def.level);
    const grade = friend ? calls!.grade ?? 0 : keys === 0 ? 0 : gradeFor(player, def.id, def.level);
    const rules = friend ? calls!.rules ?? [] : rulesOf(def.id, grade);
    const more = richer(grade);
    const pick = (to: number) => { markGrade(def.id, Math.max(0, Math.min(most, to))); look((n) => n + 1); };
    return (
      <div className="crawl-bar" data-testid="crawl-door">
        <strong>
          {def.names[lang]} <span className="muted">{pt ? `Nível ${def.level + grade * GRADE_LEVELS} · ${def.people === 1 ? "1 pessoa" : `até ${def.people} pessoas`}` : `Level ${def.level + grade * GRADE_LEVELS} · ${def.people === 1 ? "1 person" : `up to ${def.people}`}`}</span>
        </strong>
        <button type="button" className="btn btn-primary btn-compact" disabled={keys === 0 && !friend} data-testid="crawl-enter" onClick={() => onEnter(grade)}>
          {friend ? (pt ? `Entrar com ${friend}` : `Follow ${friend}`) : keys > 0 ? (pt ? `Entrar (chaves: ${keys})` : `Enter (keys: ${keys})`) : pt ? "Falta a chave" : "Key needed"}
        </button>
        <button type="button" className="btn btn-compact" data-testid="crawl-details" onClick={onMenu}>{pt ? "Ver masmorras" : "See dungeons"}</button>
        {inHand === def && !doorBeside(player) ? <button type="button" className="btn btn-compact" data-testid="crawl-put-away" onClick={onPutAway}>{pt ? "Guardar a chave" : "Put the key away"}</button> : null}
        {most > 0 || grade > 0 ? (
          <div className="grade-pick" data-testid="grade-pick">
            <div className="grade-row">
              {most > 0 ? <button type="button" className="btn btn-compact" data-testid="grade-less" disabled={grade <= 0} aria-label={pt ? "Mais fácil" : "Easier"} onClick={() => pick(grade - 1)}>−</button> : null}
              <output data-testid="grade">{grade === 0 ? (pt ? "Normal" : "Usual") : `${pt ? "Grau" : "Grade"} ${grade}`}</output>
              {most > 0 ? <button type="button" className="btn btn-compact" data-testid="grade-more" disabled={grade >= most} aria-label={pt ? "Mais difícil" : "Harder"} onClick={() => pick(grade + 1)}>+</button> : null}
              {most > 1 && grade < most ? <button type="button" className="btn btn-compact" data-testid="grade-most" onClick={() => pick(most)}>{pt ? `Máximo: ${most}` : `Highest: ${most}`}</button> : null}
              <span className="muted">{pt ? "Seu recorde" : "Your best"}: {bestGrade(player, def.id)}</span>
            </div>
            {grade > 0 ? (
              <ul className="grade-rules">
                {rules.map((id) => <li key={id}><b>{RULES[id].name[lang]}.</b> {RULES[id].text[lang]}</li>)}
                <li className="muted">{pt ? `Baú: +${Math.round((more.gold - 1) * 100)}% de ouro, +${Math.round((more.materials - 1) * 100)}% de materiais${more.pieces > 0 ? `, +${more.pieces} ${more.pieces === 1 ? "peça" : "peças"}` : ""}. Em até ${parMs(def.people) / 60_000} min, mais uma peça.` : `Chest: +${Math.round((more.gold - 1) * 100)}% gold, +${Math.round((more.materials - 1) * 100)}% materials${more.pieces > 0 ? `, +${more.pieces} ${more.pieces === 1 ? "piece" : "pieces"}` : ""}. Within ${parMs(def.people) / 60_000} min, one piece more.`}</li>
              </ul>
            ) : null}
          </div>
        ) : null}
      </div>
    );
  }
  const def = defOf(player);
  const seconds = secondsLeft(player, Date.now());
  const done = beaten(player);
  const items = Object.values(run.loot).reduce((sum, qty) => sum + qty, 0);
  const golden = pt ? "100% dá baú dourado" : "100% gives a golden chest";
  const status = isCleared(player)
    ? done >= 100
      ? pt ? "Vá até o baú dourado" : "Go to the golden chest"
      : pt ? `Baú aberto. ${golden}` : `Chest open. ${golden}`
    : done >= 100
      ? pt ? "Baú dourado garantido" : "Golden chest secured"
      : done >= def.opensAt
        ? pt ? `Chefe aberto. ${golden}` : `Boss open. ${golden}`
        : pt ? `Chefe abre com ${def.opensAt}%. ${golden}` : `Boss opens at ${def.opensAt}%. ${golden}`;
  return (
    <div className="crawl-bar" data-testid="crawl-bar">
      <strong>
        {run.grade ? `${pt ? "Grau" : "Grade"} ${run.grade} · ` : ""}{pt ? "Sala" : "Room"} {roomNumber(player)}/{def.rooms} · {done}%{run.group ? ` · ${friends} ${pt ? (friends === 1 ? "pessoa" : "pessoas") : friends === 1 ? "person" : "people"}` : ""} <span className="muted">{status}</span>
      </strong>
      <div className={`crawl-track${done >= 100 ? " is-golden" : ""}`} role="progressbar" aria-valuenow={done} aria-valuemin={0} aria-valuemax={100}>
        <i style={{ width: `${done}%` }} />
        <b style={{ left: `${def.opensAt}%` }} />
      </div>
      {run.sealed ? (
        <span className="muted">
          {pt ? "Baú" : "Chest"}: {run.gold} {pt ? "ouro" : "gold"}, {items} {pt ? (items === 1 ? "item" : "itens") : items === 1 ? "item" : "items"}
        </span>
      ) : (
        <strong className="crawl-clock">{pt ? `Porta fecha em ${seconds}s` : `Door shuts in ${seconds}s`}</strong>
      )}
      {run.rules?.length || run.grade ? <span className="muted">{(run.rules ?? []).map((id) => RULES[id].name[lang]).join(", ")}{run.sealed && !isCleared(player) ? `${run.rules?.length ? " · " : ""}${clock(run.enteredAt + doorMs(def) + parMs(def.people) - Date.now(), pt)}` : ""}</span> : null}
      {!fighting && !isCleared(player) ? (
        <button type="button" className="btn btn-compact" data-testid="crawl-quit" onClick={onQuit}>
          {run.sealed ? (pt ? "Desistir" : "Give up") : pt ? "Sair" : "Leave"}
        </button>
      ) : null}
    </div>
  );
}
