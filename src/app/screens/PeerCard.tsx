import { VOCATIONS } from "../../game/content/data";
import type { App } from "../useGame";

/** Who is that? Opens with a click on another player, and invites exactly that one. */
export function PeerCard({ app }: { app: App }) {
  const { peerCard, setPeerCard, peers, party, lang, inviteById, requestTrade } = app;
  const pt = lang === "pt";
  const peer = peerCard ? peers[peerCard] : undefined;
  if (!peer) return null;
  const close = () => setPeerCard(null);
  const mate = party.memberIds.includes(peer.id);
  return (
    <div className="peer-card" data-testid="peer-card" onPointerDown={(event) => event.stopPropagation()} onClick={(event) => event.stopPropagation()}>
      <strong>{peer.name}</strong>
      <span>{pt ? VOCATIONS[peer.vocation].namePt : VOCATIONS[peer.vocation].name} · {pt ? "Nível" : "Level"} {peer.level}{mate ? (pt ? " · no seu grupo" : " · in your party") : ""}</span>
      <div>
        <button type="button" className="btn btn-primary btn-compact" data-testid="peer-invite" onClick={() => { inviteById(peer.id); close(); }}>{mate ? (pt ? "Convidar de novo" : "Invite again") : pt ? "Convidar para o grupo" : "Invite to party"}</button>
        <button type="button" className="btn btn-compact" onClick={() => { requestTrade(peer.name, peer.id); close(); }}>{pt ? "Trocar" : "Trade"}</button>
        <button type="button" className="btn btn-compact" onClick={close}>{pt ? "Fechar" : "Close"}</button>
      </div>
    </div>
  );
}
