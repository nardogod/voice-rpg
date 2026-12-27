import { blessingsOf, battleOf, formOf } from "../../game/battle/state";
import { useCallback } from "react";
import { outsideOf } from "../../game/adventure/crawl";
import { fxDuration } from "../../game/art/fx";
import { type MultiplayerTransport, presenceFromPlayer } from "../../game/online/multiplayer";
import { playLevelUpSfx, resumeAudioContext } from "../../game/audio/sfx";
import { formatLevelUpSummary, levelUpDelta } from "../../game/combat/stats";
import { bothConfirmed, executeTradeSwap, type TradeSession } from "../../game/online/trade";
import type { CombatFxKind, FloatingFx, GameState, Lang, LogEntry, PlayerState } from "../../game/types";
import type { State } from "./useGameState";

let noticeTimer = 0;

/** How the game answers: voice, effects on the map, the log and messages to other players. */
export function useFeedback(app: State) {
  const {
    ttsEnabled, speakGenRef, langRef, ttsFallbackRef, speakingRef, fxRef, fxIdRef, flashRef, packetSeqRef, playerIdRef,
    onlineEnabledRef, transportRef, cancelTradeTimerRef, tradeRef, setTrade, gameRef, setGame, completedTradesRef,
    combatFxRef, setLevelUpBanner, setPulsedStats, setInviteToast,
  } = app;

  const speak = useCallback(
    (text: string) => {
      // iOS Safari switches the audio session for speechSynthesis and kills webkitSpeechRecognition.
      // Keep the narrator off while hands-free listening is active unless the player turns it on.
      if (!ttsEnabled) return;
      if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
      try {
        const speakGen = ++speakGenRef.current;
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(text);
        utter.lang = langRef.current === "pt" ? "pt-BR" : "en-US";
        utter.rate = 1.06;
        utter.volume = 1;

        const finishSpeech = () => {
          if (speakGen !== speakGenRef.current) return;
          if (ttsFallbackRef.current !== null) {
            window.clearTimeout(ttsFallbackRef.current);
            ttsFallbackRef.current = null;
          }
          speakingRef.current = false;
        };

        utter.onstart = () => {
          speakingRef.current = true;
        };
        utter.onend = finishSpeech;
        utter.onerror = finishSpeech;
        ttsFallbackRef.current = window.setTimeout(
          finishSpeech,
          Math.max(1400, text.length * 90),
        );
        window.speechSynthesis.speak(utter);
        resumeAudioContext();
      } catch {
        speakingRef.current = false;
      }
    },
    [ttsEnabled],
  );

  const pushFx = useCallback((x: number, y: number, text: string, color: string, splat?: FloatingFx["splat"]) => {
    // Stains do not climb over each other: each takes the next free place on the body.
    const near = splat ? fxRef.current.filter((fx) => fx.splat && Math.abs(fx.x - x) < 0.6 && Math.abs(fx.y - y) < 0.6 && Date.now() - fx.bornAt < 1000) : [];
    const seat = [0, 1, 2, 3].find((n) => !near.some((fx) => fx.seat === n)) ?? fxIdRef.current % 4;
    fxRef.current.push({
      ...(splat ? { splat, seat } : {}),
      id: fxIdRef.current++,
      x,
      y,
      text,
      color,
      bornAt: Date.now(),
      durationMs: splat ? 1250 : 1150,
    });
  }, []);

  const pushFlash = useCallback((x: number, y: number, color: string) => {
    flashRef.current.push({
      id: fxIdRef.current++,
      x,
      y,
      color,
      bornAt: Date.now(),
      durationMs: 360,
    });
  }, []);

  const nextPacketId = useCallback(() => {
    packetSeqRef.current += 1;
    return `${playerIdRef.current}-${Date.now()}-${packetSeqRef.current}`;
  }, []);

  const publishMmo = useCallback((message: Parameters<MultiplayerTransport["publish"]>[0]): boolean => {
    if (!onlineEnabledRef.current) return false;
    return transportRef.current?.publish(message) ?? false;
  }, []);

  const closeTrade = useCallback(() => {
    if (cancelTradeTimerRef.current !== null) {
      window.clearTimeout(cancelTradeTimerRef.current);
      cancelTradeTimerRef.current = null;
    }
    tradeRef.current = null;
    setTrade(null);
  }, []);

  const publishPresence = useCallback(() => {
    const state = gameRef.current;
    if (!state.started) return;
    publishMmo(
      // Friends see somebody in a dungeon waiting at its door.
      presenceFromPlayer(state.player.run ? state.player.run.group ? state.player : { ...state.player, ...outsideOf(state.player) } : state.player, {
        id: playerIdRef.current,
        name: state.profileName,
        afk: state.hunt !== null,
        form: formOf(battleOf(state), Date.now()) ? battleOf(state).form?.id : undefined,
        auras: blessingsOf(battleOf(state), Date.now()),
      }),
    );
  }, [publishMmo]);

  const pushGameLog = useCallback((kind: LogEntry["kind"], text: string) => {
    setGame((prev) => {
      const next: GameState = {
        ...prev,
        logs: [{ id: prev.nextLogId, kind, text }, ...prev.logs].slice(0, 40),
        nextLogId: prev.nextLogId + 1,
      };
      gameRef.current = next;
      return next;
    });
  }, []);

  const finishTradeIfReady = useCallback(
    (session: TradeSession) => {
      if (!bothConfirmed(session) || completedTradesRef.current.has(session.tradeId)) return;
      const result = executeTradeSwap(gameRef.current.player, session.myOffer, session.theirOffer);
      if (!result.ok) {
        publishMmo({
          type: "trade_cancel",
          packetId: nextPacketId(),
          id: playerIdRef.current,
          tradeId: session.tradeId,
          updatedAt: Date.now(),
        });
        closeTrade();
        const msg =
          langRef.current === "pt"
            ? "Troca cancelada: Cap ou itens insuficientes. Nada foi perdido."
            : "Trade cancelled: not enough Cap or items. Nothing was lost.";
        pushGameLog("blocked", msg);
        speak(msg);
        return;
      }
      completedTradesRef.current.add(session.tradeId);
      const next: GameState = {
        ...gameRef.current,
        player: result.player,
        logs: [
          {
            id: gameRef.current.nextLogId,
            kind: "loot" as const,
            text:
              langRef.current === "pt"
                ? `Troca concluída com ${session.partnerName}.`
                : `Trade completed with ${session.partnerName}.`,
          },
          ...gameRef.current.logs,
        ].slice(0, 40),
        nextLogId: gameRef.current.nextLogId + 1,
      };
      gameRef.current = next;
      setGame(next);
      closeTrade();
      speak(langRef.current === "pt" ? `Troca concluída com ${session.partnerName}.` : `Trade completed with ${session.partnerName}.`);
    },
    [closeTrade, nextPacketId, publishMmo, pushGameLog, speak],
  );

  const pushCombatFx = useCallback(
    (kind: CombatFxKind, fromX: number, fromY: number, toX: number, toY: number, power = 0, durationMs = fxDuration(kind, power)) => {
      combatFxRef.current.push({
        id: fxIdRef.current++,
        kind,
        fromX,
        fromY,
        toX,
        toY,
        bornAt: Date.now(),
        durationMs,
        power,
      });
      publishMmo({
        type: "fx",
        packetId: nextPacketId(),
        id: nextPacketId(),
        attackerId: playerIdRef.current,
        fromX,
        fromY,
        toX,
        toY,
        kind,
        power,
        damage: 0,
        updatedAt: Date.now(),
      });
    },
    [nextPacketId, publishMmo],
  );

  const presentLevelUp = useCallback(
    (player: PlayerState, fromLevel: number, toLevel: number, curLang: Lang) => {
      if (toLevel <= fromLevel) return;
      const delta = levelUpDelta(player, fromLevel, toLevel);
      const summary = formatLevelUpSummary(delta, curLang);
      setLevelUpBanner(summary);
      setPulsedStats({
        atk: delta.atk > 0,
        def: delta.def > 0,
        mag: delta.mag > 0,
        arq: delta.arq > 0,
      });
      window.setTimeout(() => {
        setPulsedStats({ atk: false, def: false, mag: false, arq: false });
      }, 1200);
      window.setTimeout(() => setLevelUpBanner(""), 4200);
      pushFx(player.x, player.y, "LEVEL UP!", "#fbbf24");
      pushCombatFx("level_up", player.x, player.y, player.x, player.y);
      playLevelUpSfx();
    },
    [pushCombatFx, pushFx],
  );

  /** Says something that has to be seen: the narrator is off for most people. */
  const notify = (text: string): string => {
    setInviteToast(text);
    window.clearTimeout(noticeTimer);
    noticeTimer = window.setTimeout(() => setInviteToast(""), 5000);
    speak(text);
    return text;
  };

  return {
    notify,
    presentLevelUp,
    pushCombatFx,
    pushFx,
    speak,
    publishMmo,
    nextPacketId,
    closeTrade,
    finishTradeIfReady,
    publishPresence,
    pushFlash,
    pushGameLog,
  };
}

export type Feedback = ReturnType<typeof useFeedback>;
