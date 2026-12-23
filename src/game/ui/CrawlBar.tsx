import { CRAWL, besideDoor, isCleared, keysOf, monstersLeft, roomNumber, secondsLeft } from "../adventure/crawl";
import type { Lang, PlayerState } from "../types";

/** At the door: what it takes to go in. Inside: the room, what is left and what waits in the chest. */
export function CrawlBar({ player, fighting, lang, onEnter, onQuit }: { player: PlayerState; fighting: boolean; lang: Lang; onEnter: () => void; onQuit: () => void }) {
  const pt = lang === "pt";
  const { run } = player;
  if (!run) {
    if (player.dead || fighting || !besideDoor(player)) return null;
    const keys = keysOf(player);
    return (
      <div className="crawl-bar" data-testid="crawl-door">
        <strong>
          {CRAWL.names[lang]} <span className="muted">{pt ? `Nível ${CRAWL.level} · 1 pessoa` : `Level ${CRAWL.level} · 1 person`}</span>
        </strong>
        <button type="button" className="btn btn-primary btn-compact" disabled={keys === 0} data-testid="crawl-enter" onClick={onEnter}>
          {keys > 0 ? (pt ? `Entrar (chaves: ${keys})` : `Enter (keys: ${keys})`) : pt ? "Falta a chave" : "Key needed"}
        </button>
      </div>
    );
  }
  const seconds = secondsLeft(player, Date.now());
  const left = monstersLeft(player);
  const items = Object.values(run.loot).reduce((sum, qty) => sum + qty, 0);
  const status = isCleared(player)
    ? pt ? "Vá até o baú" : "Go to the chest"
    : left > 0
      ? pt ? `${left === 1 ? "Falta" : "Faltam"} ${left} nesta sala` : `${left} left in this room`
      : pt ? "Porta a leste aberta" : "East door open";
  return (
    <div className="crawl-bar" data-testid="crawl-bar">
      <strong>
        {pt ? "Sala" : "Room"} {roomNumber(player)}/{CRAWL.rooms} <span className="muted">{status}</span>
      </strong>
      {run.sealed ? (
        <span className="muted">
          {pt ? "Baú" : "Chest"}: {run.gold} {pt ? "ouro" : "gold"}, {items} {pt ? (items === 1 ? "item" : "itens") : items === 1 ? "item" : "items"}
        </span>
      ) : (
        <strong className="crawl-clock">{pt ? `Porta fecha em ${seconds}s` : `Door shuts in ${seconds}s`}</strong>
      )}
      {!fighting && !isCleared(player) ? (
        <button type="button" className="btn btn-compact" data-testid="crawl-quit" onClick={onQuit}>
          {run.sealed ? (pt ? "Desistir" : "Give up") : pt ? "Sair" : "Leave"}
        </button>
      ) : null}
    </div>
  );
}
