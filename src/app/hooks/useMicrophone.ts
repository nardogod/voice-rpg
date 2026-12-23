import { useCallback } from "react";
import { resumeAudioContext, unlockAudio } from "../../game/audio/sfx";
import { buildContinuousTranscript, getSpeechRecognitionCtor, SPEECH_GUESSES, speechErrorMessage } from "../../game/voice/speech";
import type { State } from "./useGameState";
import type { Loop } from "./useGameLoop";
import type { Commands } from "./useCommands";

/** The microphone: hands-free listening, restarts and the diagnostic. */
export function useMicrophone(app: State & Loop & Commands) {
  const {
    clearSilenceTimer, clearRestartTimer, recognitionRef, setListening, setInterimHeard, userStoppedMicRef,
    handsFreeRef, setHandsFree, needsMicTapRef, setNeedsMicTap, diagnosticOpenRef, gameRef, speakingRef, setMicNote,
    langRef, pausedForSpeechRef, quietRestartTriedRef, speechCursorRef, latestFullTranscriptRef, latestTailRef,
    silenceTimerRef, setLastHeard, startGameMicRef, needsMicTap, listening, commandDebounceMs, consumeCurrentTail,
  } = app;

  const stopListening = useCallback(() => {
    clearSilenceTimer();
    try {
      recognitionRef.current?.stop();
    } catch {
      // Recognition may already be idle
    }
    setListening(false);
    setInterimHeard("");
  }, [clearSilenceTimer]);

  const stopHandsFree = useCallback(() => {
    userStoppedMicRef.current = true;
    handsFreeRef.current = false;
    setHandsFree(false);
    needsMicTapRef.current = false;
    setNeedsMicTap(false);
    clearRestartTimer();
    stopListening();
  }, [clearRestartTimer, stopListening]);

  const pauseGameMicForDiagnostic = useCallback(() => {
    diagnosticOpenRef.current = true;
    clearSilenceTimer();
    clearRestartTimer();
    try {
      recognitionRef.current?.abort();
    } catch {
      // Recognition may already be idle
    }
    setListening(false);
    setInterimHeard("");
  }, [clearRestartTimer, clearSilenceTimer]);

  // iOS Safari: start webkitSpeechRecognition synchronously inside the tap handler.
  // Do not await getUserMedia first — that loses the user-gesture and can contend for the mic.
  const startGameMic = useCallback(
    (fromUserGesture = false) => {
      if (!gameRef.current.started) return;
      if (diagnosticOpenRef.current || speakingRef.current) return;

      const Ctor = getSpeechRecognitionCtor();
      if (!Ctor) {
        setMicNote(
          langRef.current === "pt"
            ? "Este navegador não suporta reconhecimento de voz. Use o campo de comando ou o ditado do teclado."
            : "This browser does not support speech recognition. Use the command box or keyboard dictation.",
        );
        return;
      }

      userStoppedMicRef.current = false;
      handsFreeRef.current = true;
      setHandsFree(true);
      needsMicTapRef.current = false;
      setNeedsMicTap(false);
      pausedForSpeechRef.current = false;
      if (fromUserGesture) {
        quietRestartTriedRef.current = false;
      }
      speechCursorRef.current.reset();
      latestFullTranscriptRef.current = "";
      latestTailRef.current = "";

      try {
        if (typeof window !== "undefined" && "speechSynthesis" in window) {
          window.speechSynthesis.cancel();
        }
        try {
          recognitionRef.current?.abort();
        } catch {
          // Previous session may already be idle
        }
        const rec = new Ctor();
        rec.lang = langRef.current === "pt" ? "pt-BR" : "en-US";
        rec.interimResults = true;
        rec.continuous = true;
        rec.maxAlternatives = SPEECH_GUESSES;
        clearSilenceTimer();

        const scheduleTailDecision = (latestIsFinal: boolean) => {
          const tail = latestTailRef.current;
          if (!tail) return;
          clearSilenceTimer();
          const actionableDelay = commandDebounceMs(tail);
          if (latestIsFinal && actionableDelay !== null) {
            consumeCurrentTail("execute");
            return;
          }
          const delay = actionableDelay ?? 1100;
          silenceTimerRef.current = window.setTimeout(() => {
            silenceTimerRef.current = null;
            const currentTail = speechCursorRef.current.observe(latestFullTranscriptRef.current);
            latestTailRef.current = currentTail;
            if (!currentTail) return;
            if (commandDebounceMs(currentTail) !== null) {
              consumeCurrentTail("execute");
            } else {
              consumeCurrentTail("reject");
            }
          }, delay);
        };

        rec.onstart = () => {
          setListening(true);
          setMicNote("");
          needsMicTapRef.current = false;
          setNeedsMicTap(false);
        };

        rec.onresult = (e) => {
          const { full, latestIsFinal } = buildContinuousTranscript(e);
          if (!full) return;
          latestFullTranscriptRef.current = full;
          const tail = speechCursorRef.current.observe(full);
          latestTailRef.current = tail;
          setInterimHeard(tail || full);
          if (tail) setLastHeard(tail);
          scheduleTailDecision(latestIsFinal);
        };

        rec.onerror = (e) => {
          clearSilenceTimer();
          const permissionBlocked =
            e.error === "not-allowed" ||
            e.error === "service-not-allowed" ||
            e.error === "NotAllowedError";
          if (permissionBlocked || e.error === "audio-capture") {
            clearRestartTimer();
            setListening(false);
            setInterimHeard("");
            const message = speechErrorMessage(e.error, langRef.current);
            if (!fromUserGesture && handsFreeRef.current) {
              needsMicTapRef.current = true;
              setNeedsMicTap(true);
              setMicNote(
                langRef.current === "pt"
                  ? "Microfone pausado pelo Safari — toque 1 vez para continuar"
                  : "Safari paused the microphone — tap once to continue",
              );
              return;
            }
            handsFreeRef.current = false;
            setHandsFree(false);
            needsMicTapRef.current = false;
            setNeedsMicTap(false);
            if (message) setMicNote(message);
            return;
          }
          if (e.error === "aborted" || e.error === "no-speech") {
            return;
          }
          const message = speechErrorMessage(e.error, langRef.current);
          if (message) setMicNote(message);
        };

        rec.onend = () => {
          resumeAudioContext();
          clearSilenceTimer();
          setListening(false);
          setInterimHeard("");
          if (
            !handsFreeRef.current ||
            needsMicTapRef.current ||
            userStoppedMicRef.current ||
            diagnosticOpenRef.current
          ) {
            return;
          }
          if (!quietRestartTriedRef.current) {
            quietRestartTriedRef.current = true;
            startGameMicRef.current(false);
            return;
          }
          needsMicTapRef.current = true;
          setNeedsMicTap(true);
          setMicNote(
            langRef.current === "pt"
              ? "Microfone pausado pelo Safari — toque 1 vez para continuar"
              : "Safari paused the microphone — tap once to continue",
          );
        };

        recognitionRef.current = rec;
        setMicNote("");
        setInterimHeard("");
        setListening(true);
        rec.start();
        resumeAudioContext();
      } catch (err) {
        setListening(false);
        const name = err instanceof Error ? err.name : "";
        if (name === "InvalidStateError" && recognitionRef.current) {
          try {
            recognitionRef.current.stop();
          } catch {
            // ignore
          }
        }
        if (!fromUserGesture && handsFreeRef.current) {
          needsMicTapRef.current = true;
          setNeedsMicTap(true);
          setMicNote(
            langRef.current === "pt"
              ? "Microfone pausado pelo Safari — toque 1 vez para continuar"
              : "Safari paused the microphone — tap once to continue",
          );
          return;
        }
        handsFreeRef.current = false;
        setHandsFree(false);
        setMicNote(
          langRef.current === "pt"
            ? "Não foi possível iniciar o microfone. Toque em Ativar Voz de novo."
            : "Could not start the microphone. Tap Start Hands-Free Voice again.",
        );
      }
    },
    [clearSilenceTimer, commandDebounceMs, consumeCurrentTail],
  );

  startGameMicRef.current = startGameMic;

  const resumeMicFromDiagnostic = useCallback(
    (micAuthorized: boolean) => {
      diagnosticOpenRef.current = false;
      if ((micAuthorized || handsFreeRef.current) && !needsMicTapRef.current) {
        startGameMic(true);
      }
    },
    [startGameMic],
  );

  const toggleMic = useCallback(() => {
    unlockAudio();
    if (needsMicTap) {
      startGameMic(true);
      return;
    }
    if (handsFreeRef.current || listening) {
      stopHandsFree();
      return;
    }
    startGameMic(true);
  }, [listening, needsMicTap, startGameMic, stopHandsFree]);

  return {
    toggleMic,
    pauseGameMicForDiagnostic,
    resumeMicFromDiagnostic,
    startGameMic,
  };
}

export type Microphone = ReturnType<typeof useMicrophone>;
