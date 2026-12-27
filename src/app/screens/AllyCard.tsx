import { VOCATIONS } from "../../game/content/data";
import { SpellIcon } from "../../game/art/spellIcons";
import { canCastExuraSio } from "../../game/combat/coop";
import { hasLearnedSpell } from "../../game/player/spells";
import { choose, useChosen } from "../../game/online/chosen";
import { POWER_WORDS } from "../../game/voice/powerWords";
import type { App } from "../useGame";

/** The friend under the hand of the player: how they are, and what can be done for them. */
export function AllyCard({ app }: { app: App }) {
  const { peers, party, lang, game, requestTrade, castPartySpell } = app;
  const { friend, follow } = useChosen();
  const pt = lang === "pt";
  const peer = friend ? peers[friend] : undefined;
  if (!peer) return null;
  const mate = party.memberIds.includes(peer.id);
  const healer = canCastExuraSio(game.player);
  const life = Math.max(0, Math.min(100, (peer.hp / Math.max(1, peer.maxHp)) * 100));
  return (
    <div className="ally-card" data-testid="ally-card" onPointerDown={(event) => event.stopPropagation()} onClick={(event) => event.stopPropagation()}>
      <div className="ally-who">
        <strong>{peer.name}</strong>
        <span>{pt ? VOCATIONS[peer.vocation].namePt : VOCATIONS[peer.vocation].name} · {pt ? "Nv" : "Lv"} {peer.level}</span>
        <button type="button" className="ally-close" aria-label={pt ? "Soltar" : "Let go"} title="Esc" data-testid="ally-close" onClick={() => choose({ friend: null })}>×</button>
      </div>
      <span className={`ally-life${life < 35 ? " is-low" : ""}`}><i style={{ width: `${life}%` }} /><b>{Math.max(0, peer.hp)}/{peer.maxHp}</b></span>
      <div className="ally-does">
        <button type="button" className={`btn btn-compact${follow === peer.id ? " is-active" : ""}`} data-testid="ally-follow" onClick={() => choose({ follow: follow === peer.id ? null : peer.id })}>{follow === peer.id ? (pt ? "Parar de seguir" : "Stop following") : pt ? "Seguir" : "Follow"} <kbd>R</kbd></button>
        {healer && mate && hasLearnedSpell(game.player, "exura_sio") ? <button type="button" className="btn btn-compact" data-testid="ally-heal" onClick={() => castPartySpell("exura_sio", peer.name)}><SpellIcon spellId="exura_sio" size={18} /> {POWER_WORDS.exura_sio}</button> : null}
        <button type="button" className="btn btn-compact" onClick={() => requestTrade(peer.name, peer.id)}>{pt ? "Trocar" : "Trade"}</button>
      </div>
      {healer && mate ? <small>{pt ? "Suas magias de apoio vão para este amigo." : "Your helping spells go to this friend."}</small> : null}
    </div>
  );
}
