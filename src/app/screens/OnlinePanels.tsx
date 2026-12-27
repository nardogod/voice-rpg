import { canCastExuraSio } from "../../game/combat/coop";
import { VOCATIONS } from "../../game/content/data";
import { partyViewsFromWorld } from "../../game/online/party";
import { POWER_WORDS } from "../../game/voice/powerWords";
import { SkillIcon, SpellIcon } from "../../game/art/spellIcons";
import type { App } from "../useGame";

/** Who is online, invitations and the party. */
export function OnlinePanels({ app }: { app: App }) {
  const {
    inviteToast, showOnlineList, game, lang, peers, party, playerIdRef, incomingTrade, voc,
    inviteById, onlinePeers, setShowOnlineList, acceptParty, declineParty, castPartySpell, leaveCurrentParty, requestTrade, acceptTrade, cancelCurrentTrade,
  } = app;

  return (
    <>
      {inviteToast ? <div className="mmo-toast" role="status" data-testid="mmo-toast">{inviteToast}</div> : null}
      {showOnlineList ? (
        <div className="mmo-drawer" data-testid="mmo-online-list">
          <div className="mmo-peer">
            {game.profileName} · {lang === "pt" ? voc.namePt : voc.name} · Lv.{game.player.level}
            <button type="button" className="btn btn-compact" onClick={() => setShowOnlineList(false)}>{lang === "pt" ? "Fechar" : "Close"}</button>
          </div>
          {Object.keys(peers).length === 0 ? <div className="mmo-peer">{lang === "pt" ? "Ninguém mais online neste mundo." : "Nobody else online in this world."}</div> : null}
          {onlinePeers().map((peer) => (
            <div key={peer.id} className="mmo-peer">
              <div>
                {peer.name} · {lang === "pt" ? VOCATIONS[peer.vocation].namePt : VOCATIONS[peer.vocation].name} · Lv.{peer.level} · {lang === "pt" ? "a" : ""} {Math.round(Math.hypot(peer.x - game.player.x, peer.y - game.player.y))} {lang === "pt" ? "passos" : "steps away"}{party.memberIds.includes(peer.id) ? (lang === "pt" ? " · no seu grupo" : " · in your party") : ""}
              </div>
              <div className="mmo-peer-actions">
                <button
                  type="button"
                  className="btn btn-compact"
                  data-testid={`party-invite-${peer.id}`}
                  onClick={() => inviteById(peer.id)}
                >
                  {lang === "pt" ? "Convidar para o grupo" : "Invite to party"}
                </button>
                <button
                  type="button"
                  className="btn btn-compact"
                  data-testid={`trade-invite-${peer.id}`}
                  onClick={() => requestTrade(peer.name, peer.id)}
                >
                  {lang === "pt" ? "Trocar" : "Trade"}
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : null}
      {party.pendingInvite && party.pendingInvite.toId === playerIdRef.current ? (
        <div className="party-toast" data-testid="party-invite-toast">
          <span>
            {lang === "pt"
              ? `${party.pendingInvite.fromName} convidou você para o grupo.`
              : `${party.pendingInvite.fromName} invited you to the party.`}
          </span>
          <button type="button" className="btn btn-compact" data-testid="party-accept" onClick={() => acceptParty()}>
            {lang === "pt" ? "Aceitar" : "Accept"}
          </button>
          <button type="button" className="btn btn-compact" data-testid="party-decline" onClick={() => declineParty()}>
            {lang === "pt" ? "Recusar" : "Decline"}
          </button>
        </div>
      ) : null}
      {incomingTrade ? (
        <div className="party-toast" data-testid="trade-invite-toast">
          <span>
            {lang === "pt" ? `${incomingTrade.fromName} quer trocar com você.` : `${incomingTrade.fromName} wants to trade.`}
          </span>
          <button type="button" className="btn btn-compact" data-testid="trade-accept" onClick={() => acceptTrade()}>
            {lang === "pt" ? "Aceitar" : "Accept"}
          </button>
          <button type="button" className="btn btn-compact" data-testid="trade-decline" onClick={() => cancelCurrentTrade()}>
            {lang === "pt" ? "Recusar" : "Decline"}
          </button>
        </div>
      ) : null}
      {party.memberIds.length >= 2 ? (
        <div className="party-hud" data-testid="party-hud">
          {partyViewsFromWorld(playerIdRef.current, game.player, game.profileName, party, peers).map((member) => (
            <div key={member.id} className="party-member" data-testid={`party-member-${member.id}`}>
              <span>
                <SkillIcon skillId={member.vocation === "knight" ? "shielding" : member.vocation === "archer" ? "distance" : "magic"} />{" "}
                {member.name}
              </span>
              <div className="party-hp">
                <div className="party-hp-fill" style={{ width: `${Math.max(0, Math.min(100, (member.hp / Math.max(1, member.maxHp)) * 100))}%` }} />
              </div>
              {canCastExuraSio(game.player) && member.id !== playerIdRef.current ? (
                <button
                  type="button"
                  className="btn btn-compact"
                  data-testid={`party-sio-${member.id}`}
                  onClick={() => castPartySpell("exura_sio", member.name)}
                >
                  <SpellIcon spellId="exura_sio" size={16} /> {POWER_WORDS.exura_sio}
                </button>
              ) : null}
            </div>
          ))}
          <button type="button" className="btn btn-compact" data-testid="party-leave" onClick={() => leaveCurrentParty()}>
            {lang === "pt" ? "Sair do Grupo" : "Leave Party"}
          </button>
        </div>
      ) : null}
    </>
  );
}
