import { fighting } from "../../game/battle/state";
import { useCallback } from "react";
import { TRADE_PROTOCOL } from "../../game/online/multiplayer";
import { findMemberByName } from "../../game/online/party";
import { addOfferStack, confirmLocal, executeTradeSwap, openTrade, pendingTrade, setLocalOffer } from "../../game/online/trade";
import { TRADE_CANCEL_TIMEOUT_MS } from "../shared";
import type { State } from "./useGameState";
import type { Feedback } from "./useFeedback";
import type { Walking } from "./useWalking";
import type { Party } from "./useParty";

/** Trading between two players. */
export function useTrade(app: State & Feedback & Walking & Party) {
  const {
    peersRef, langRef, tradeRef, setTrade, playerIdRef, gameRef, incomingTrade, setIncomingTrade, cancelTradeTimerRef,
    setShowAccount, setShowHunt, setJourneyTab, setSkillsTab, onlinePeers, speak, nextPacketId, publishMmo, closeTrade,
    pushGameLog, finishTradeIfReady, stopAutoWalk,
  } = app;

  const requestTrade = useCallback(
    (name: string, id?: string): string => {
      const curLang = langRef.current;
      const peer = (id && peersRef.current[id]) || findMemberByName(onlinePeers(), name);
      if (!peer) {
        const msg = curLang === "pt" ? `Nenhum jogador online chamado ${name}.` : `No online player named ${name}.`;
        speak(msg);
        return msg;
      }
      if (tradeRef.current) {
        const msg = curLang === "pt" ? "Cancele a troca atual primeiro." : "Cancel the current trade first.";
        speak(msg);
        return msg;
      }
      const tradeId = nextPacketId();
      const session = pendingTrade(tradeId, peer.id, peer.name);
      tradeRef.current = session;
      setTrade(session);
      publishMmo({
        type: "trade_request",
        packetId: nextPacketId(),
        id: playerIdRef.current,
        fromName: gameRef.current.profileName,
        toId: peer.id,
        tradeId,
        protocol: TRADE_PROTOCOL,
        updatedAt: Date.now(),
      });
      const msg = curLang === "pt" ? `Pedido de troca enviado para ${peer.name}.` : `Trade request sent to ${peer.name}.`;
      speak(msg);
      return msg;
    },
    [nextPacketId, onlinePeers, publishMmo, speak],
  );

  const acceptTrade = useCallback((): string => {
    const incoming = incomingTrade;
    if (!incoming) {
      const msg = langRef.current === "pt" ? "Nenhum pedido de troca pendente." : "No pending trade request.";
      speak(msg);
      return msg;
    }
    if (tradeRef.current) {
      const msg = langRef.current === "pt" ? "Cancele a troca atual primeiro." : "Cancel the current trade first.";
      speak(msg);
      return msg;
    }
    const session = openTrade(incoming.tradeId, incoming.fromId, incoming.fromName);
    tradeRef.current = session;
    setTrade(session);
    setIncomingTrade(null);
    publishMmo({
      type: "trade_accept",
      packetId: nextPacketId(),
      id: playerIdRef.current,
      toId: incoming.fromId,
      tradeId: incoming.tradeId,
      protocol: TRADE_PROTOCOL,
      updatedAt: Date.now(),
    });
    const msg = langRef.current === "pt" ? `Troca aberta com ${incoming.fromName}.` : `Trade opened with ${incoming.fromName}.`;
    speak(msg);
    return msg;
  }, [incomingTrade, nextPacketId, publishMmo, speak]);

  const cancelCurrentTrade = useCallback((): string => {
    const current = tradeRef.current;
    if (current) {
      publishMmo({
        type: "trade_cancel",
        packetId: nextPacketId(),
        id: playerIdRef.current,
        tradeId: current.tradeId,
        updatedAt: Date.now(),
      });
      if (current.myConfirmed) {
        // The partner may have completed on our confirm. Their confirm or cancel settles it.
        if (!current.cancelling) {
          const next = { ...current, cancelling: true };
          tradeRef.current = next;
          setTrade(next);
          cancelTradeTimerRef.current = window.setTimeout(() => {
            cancelTradeTimerRef.current = null;
            if (tradeRef.current?.tradeId !== current.tradeId) return;
            closeTrade();
            const msg =
              langRef.current === "pt"
                ? `${current.partnerName} não respondeu. Troca encerrada.`
                : `${current.partnerName} did not answer. Trade closed.`;
            pushGameLog("system", msg);
            speak(msg);
          }, TRADE_CANCEL_TIMEOUT_MS);
        }
        const msg =
          langRef.current === "pt"
            ? `Cancelando a troca com ${current.partnerName}...`
            : `Cancelling the trade with ${current.partnerName}...`;
        speak(msg);
        return msg;
      }
    } else if (incomingTrade) {
      publishMmo({
        type: "trade_decline",
        packetId: nextPacketId(),
        id: playerIdRef.current,
        toId: incomingTrade.fromId,
        tradeId: incomingTrade.tradeId,
        updatedAt: Date.now(),
      });
    }
    closeTrade();
    setIncomingTrade(null);
    const msg = langRef.current === "pt" ? "Troca cancelada. Nenhum item foi perdido." : "Trade cancelled. No items were lost.";
    speak(msg);
    return msg;
  }, [closeTrade, incomingTrade, nextPacketId, publishMmo, pushGameLog, speak]);

  const updateLocalTradeOffer = useCallback(
    (itemId: string, delta: number) => {
      const current = tradeRef.current;
      if (!current || current.status !== "open") return;
      const owned = gameRef.current.player.inventory.find((entry) => entry.item.id === itemId)?.qty ?? 0;
      const nextOffer = addOfferStack(current.myOffer, itemId, delta, owned);
      const next = setLocalOffer(current, nextOffer);
      if (next === current) return;
      tradeRef.current = next;
      setTrade(next);
      publishMmo({
        type: "trade_offer",
        packetId: nextPacketId(),
        id: playerIdRef.current,
        tradeId: current.tradeId,
        stacks: next.myOffer.stacks,
        rev: next.myRev,
        updatedAt: Date.now(),
      });
    },
    [nextPacketId, publishMmo],
  );

  const confirmCurrentTrade = useCallback((): string => {
    const current = tradeRef.current;
    if (!current || current.status !== "open") {
      const msg = langRef.current === "pt" ? "Nenhuma troca aberta." : "No open trade.";
      speak(msg);
      return msg;
    }
    if (current.cancelling) {
      return langRef.current === "pt" ? "A troca está sendo cancelada." : "The trade is being cancelled.";
    }
    if (current.myConfirmed) {
      return langRef.current === "pt" ? "Você já confirmou a troca." : "You already confirmed the trade.";
    }
    const reject = (pt: string, en: string): string => {
      const msg = langRef.current === "pt" ? pt : en;
      pushGameLog("blocked", msg);
      speak(msg);
      return msg;
    };
    const state = gameRef.current;
    if (state.player.dead || fighting(state) || state.hunt) {
      return reject(
        "Termine o combate ou a caça antes de confirmar a troca.",
        "Finish the fight or hunt before confirming the trade.",
      );
    }
    if (!executeTradeSwap(state.player, current.myOffer, current.theirOffer).ok) {
      return reject("Cap ou itens insuficientes para esta troca.", "Not enough Cap or items for this trade.");
    }
    const sent = publishMmo({
      type: "trade_confirm",
      packetId: nextPacketId(),
      id: playerIdRef.current,
      tradeId: current.tradeId,
      senderRev: current.myRev,
      receiverRev: current.theirRev,
      updatedAt: Date.now(),
    });
    if (!sent) {
      return reject("Sem conexão. Confirme de novo quando voltar.", "Offline. Confirm again once reconnected.");
    }
    const next = confirmLocal(current);
    tradeRef.current = next;
    setTrade(next);
    // Inventory stays locked until the trade settles, so close panels that can change it.
    stopAutoWalk();
    setShowAccount(false);
    setShowHunt(false);
    app.setShowCrawls(false);
    setJourneyTab(null);
    setSkillsTab(null);
    finishTradeIfReady(next);
    const msg = langRef.current === "pt" ? "Você confirmou a troca." : "You confirmed the trade.";
    speak(msg);
    return msg;
  }, [finishTradeIfReady, nextPacketId, publishMmo, pushGameLog, speak, stopAutoWalk]);

  return {
    requestTrade,
    acceptTrade,
    cancelCurrentTrade,
    confirmCurrentTrade,
    updateLocalTradeOffer,
  };
}

export type Trade = ReturnType<typeof useTrade>;
