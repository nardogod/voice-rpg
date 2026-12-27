import { VOCATIONS } from "../../game/content/data";
import type { App } from "../useGame";

/** Who is online, invitations and the party. */
export function OnlinePanels({ app }: { app: App }) {
  const {
    inviteToast, showOnlineList, game, lang, peers, party, playerIdRef, incomingTrade, voc,
    inviteById, onlinePeers, setShowOnlineList, acceptParty, declineParty, requestTrade, acceptTrade, cancelCurrentTrade,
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
    </>
  );
}
