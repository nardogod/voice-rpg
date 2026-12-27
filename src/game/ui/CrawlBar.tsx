import { CRAWLS, doorMs, beaten, defOf, doorBeside, isCleared, type OpenDoor, keysOf, roomNumber, secondsLeft } from "../adventure/crawl";
import type { Lang, PlayerState } from "../types";

/** At the door: what it takes to go in. Inside: the room, what is left and what waits in the chest. */
export function CrawlBar({ player, fighting, lang, openDoor, friends, onEnter, onQuit }: { openDoor: OpenDoor | null; friends: number; player: PlayerState; fighting: boolean; lang: Lang; onEnter: () => void; onQuit: () => void }) {
  const pt = lang === "pt";
  const { run } = player;
  if (!run) {
    // A friend's open door calls from anywhere.
    const calls = openDoor && Date.now() < openDoor.openedAt + doorMs(CRAWLS[openDoor.crawl]) ? openDoor : null;
    const def = doorBeside(player) ?? (calls ? CRAWLS[calls.crawl] : null);
    if (player.dead || fighting || !def) return null;
    const keys = keysOf(player, def);
    const friend = calls && calls.crawl === def.id ? calls.hostName : null;
    return (
      <div className="crawl-bar" data-testid="crawl-door">
        <strong>
          {def.names[lang]} <span className="muted">{pt ? `Nível ${def.level} · ${def.people === 1 ? "1 pessoa" : `até ${def.people} pessoas`}` : `Level ${def.level} · ${def.people === 1 ? "1 person" : `up to ${def.people}`}`}</span>
        </strong>
        <button type="button" className="btn btn-primary btn-compact" disabled={keys === 0 && !friend} data-testid="crawl-enter" onClick={onEnter}>
          {friend ? (pt ? `Entrar com ${friend}` : `Follow ${friend}`) : keys > 0 ? (pt ? `Entrar (chaves: ${keys})` : `Enter (keys: ${keys})`) : pt ? "Falta a chave" : "Key needed"}
        </button>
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
        {pt ? "Sala" : "Room"} {roomNumber(player)}/{def.rooms} · {done}%{run.group ? ` · ${friends} ${pt ? (friends === 1 ? "pessoa" : "pessoas") : friends === 1 ? "person" : "people"}` : ""} <span className="muted">{status}</span>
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
      {!fighting && !isCleared(player) ? (
        <button type="button" className="btn btn-compact" data-testid="crawl-quit" onClick={onQuit}>
          {run.sealed ? (pt ? "Desistir" : "Give up") : pt ? "Sair" : "Leave"}
        </button>
      ) : null}
    </div>
  );
}
