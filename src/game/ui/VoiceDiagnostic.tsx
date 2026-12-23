import { useCallback, useEffect, useRef, useState } from "react";
import type { Lang } from "../types";
import { POWER_WORDS, hearPower } from "../voice/powerWords";
import {
  SPEECH_GUESSES,
  collectTranscript,
  getSpeechRecognitionApiName,
  getSpeechRecognitionCtor,
  isSpeechSynthesisAvailable,
  pickSpeechVoice,
  speakDiagnosticPhrase,
  speechErrorDiagnostic,
  type SpeechRecognitionLike,
} from "../voice/speech";
import { unlockAudio } from "../audio/sfx";

type MicState = "idle" | "listening" | "ok" | "error" | "unsupported";

/** The power words the game takes from what was heard. */
function spokenSpell(heard: string): string | null {
  const power = hearPower(heard);
  if (!power) return null;
  return Object.values(POWER_WORDS).find((words) => hearPower(words)?.root === power.root && hearPower(words)?.tier === power.tier) ?? null;
}

interface VoiceDiagnosticProps {
  lang: Lang;
  onBeforeMicTest?: () => void;
  onCloseAndStartMic?: (micAuthorized: boolean) => void;
}

export function VoiceDiagnostic({
  lang,
  onBeforeMicTest,
  onCloseAndStartMic,
}: VoiceDiagnosticProps) {
  const [open, setOpen] = useState(false);
  const [ttsOk, setTtsOk] = useState<boolean | null>(null);
  const [ttsVoice, setTtsVoice] = useState("");
  const [apiName, setApiName] = useState<string | null>(null);
  const [micState, setMicState] = useState<MicState>("idle");
  const [interim, setInterim] = useState("");
  const [heard, setHeard] = useState("");
  const [errorCode, setErrorCode] = useState("");
  const [errorReason, setErrorReason] = useState("");

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const heardRef = useRef("");
  const langRef = useRef(lang);
  const micAuthorizedRef = useRef(false);

  useEffect(() => {
    langRef.current = lang;
  }, [lang]);

  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.abort();
      } catch {
        // Recognition may already be idle
      }
    };
  }, []);

  const stopMic = useCallback(() => {
    try {
      recognitionRef.current?.stop();
    } catch {
      // Recognition may already be idle
    }
    setMicState((prev) => (prev === "listening" ? "idle" : prev));
    setInterim("");
  }, []);

  const closeCard = useCallback(() => {
    const micAuthorized = micAuthorizedRef.current;
    stopMic();
    try {
      recognitionRef.current?.abort();
    } catch {
      // ignore
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setOpen(false);
    setInterim("");
    // iOS Safari: this close tap is a fresh user gesture, so the game mic can start here.
    onCloseAndStartMic?.(micAuthorized);
  }, [onCloseAndStartMic, stopMic]);

  const runTtsTest = useCallback(() => {
    const curLang = langRef.current;
    const phrase =
      curLang === "pt"
        ? "Teste de voz ok! Agora diga algo para testar o microfone."
        : "Voice test working! Now say something to test the microphone.";

    if (!isSpeechSynthesisAvailable()) {
      setTtsOk(false);
      setTtsVoice("");
      return;
    }

    const result = speakDiagnosticPhrase(phrase, curLang);
    setTtsOk(result.ok);
    setTtsVoice(result.voiceName);

    if (!result.voiceName || result.voiceName === (curLang === "pt" ? "pt-BR" : "en-US")) {
      window.setTimeout(() => {
        const voice = pickSpeechVoice(curLang);
        if (voice) setTtsVoice(voice.name);
      }, 250);
    }
  }, []);

  const startVoiceTest = useCallback(() => {
    unlockAudio();
    onBeforeMicTest?.();
    stopMic();
    setOpen(true);
    setHeard("");
    setInterim("");
    setErrorCode("");
    setErrorReason("");
    setMicState("idle");
    setApiName(getSpeechRecognitionApiName());
    micAuthorizedRef.current = false;
    runTtsTest();
  }, [onBeforeMicTest, runTtsTest, stopMic]);

  // iOS Safari: start recognition synchronously in this tap. Do not await getUserMedia.
  const startMicTest = useCallback(() => {
    if (micState === "listening") {
      stopMic();
      return;
    }
    onBeforeMicTest?.();
    const Ctor = getSpeechRecognitionCtor();
    const api = getSpeechRecognitionApiName();
    setApiName(api);
    if (!Ctor) {
      setMicState("unsupported");
      setErrorCode("unsupported");
      setErrorReason(
        langRef.current === "pt"
          ? "Este navegador não expõe SpeechRecognition nem webkitSpeechRecognition."
          : "This browser does not expose SpeechRecognition or webkitSpeechRecognition.",
      );
      return;
    }

    try {
      const rec = recognitionRef.current ?? new Ctor();
      rec.lang = langRef.current === "pt" ? "pt-BR" : "en-US";
      rec.interimResults = true;
      rec.continuous = false;
      rec.maxAlternatives = SPEECH_GUESSES;
      heardRef.current = "";

      rec.onstart = () => {
        micAuthorizedRef.current = true;
        setMicState("listening");
        setErrorCode("");
        setErrorReason("");
      };

      rec.onresult = (event) => {
        const { interim: liveInterim, finalText } = collectTranscript(event);
        const live = finalText || liveInterim;
        if (live) {
          heardRef.current = live;
          setInterim(live);
        }
        if (finalText) {
          setHeard(finalText);
          setInterim("");
          setMicState("ok");
        }
      };

      rec.onerror = (event) => {
        const diagnostic = speechErrorDiagnostic(event.error, langRef.current);
        setMicState("error");
        setInterim("");
        setErrorCode(diagnostic.code);
        setErrorReason(diagnostic.reason);
      };

      rec.onend = () => {
        const leftover = heardRef.current.trim();
        setInterim("");
        setMicState((prev) => {
          if (prev === "error" || prev === "unsupported") return prev;
          if (leftover) {
            setHeard(leftover);
            return "ok";
          }
          return prev === "listening" ? "idle" : prev;
        });
      };

      recognitionRef.current = rec;
      setHeard("");
      setInterim("");
      setErrorCode("");
      setErrorReason("");
      setMicState("listening");
      rec.start();
    } catch (err) {
      const name = err instanceof Error ? err.name : "start-failed";
      const diagnostic = speechErrorDiagnostic(name, langRef.current);
      setMicState("error");
      setErrorCode(diagnostic.code);
      setErrorReason(
        langRef.current === "pt"
          ? "Não foi possível iniciar o microfone. Toque em Testar Mic de novo."
          : "Could not start the microphone. Tap Test Mic again.",
      );
    }
  }, [micState, onBeforeMicTest, stopMic]);

  const micLabel = (() => {
    if (micState === "listening") {
      return lang === "pt" ? "Ouvindo..." : "Listening...";
    }
    if (micState === "ok") {
      return lang === "pt" ? `Microfone OK — ouvi: "${heard}"` : `Microphone OK — heard: "${heard}"`;
    }
    if (micState === "unsupported" || micState === "error") {
      return `${errorCode}: ${errorReason}`;
    }
    return lang === "pt"
      ? "Toque em Testar Mic e fale alguma coisa."
      : "Tap Test Mic and say something.";
  })();

  return (
    <div className="voice-diag">
      <button type="button" className="btn btn-voice-test" onClick={startVoiceTest}>
        {lang === "pt" ? "Testar Voz" : "Test Voice"}
      </button>

      {open && (
        <div className="diag-card" role="status" aria-live="polite">
          <div className="diag-head">
            <strong>{lang === "pt" ? "Diagnóstico de voz" : "Voice diagnostic"}</strong>
            <button type="button" className="btn btn-compact" onClick={closeCard}>
              {lang === "pt" ? "Fechar" : "Close"}
            </button>
          </div>

          <div className={ttsOk === false ? "diag-row diag-err" : "diag-row"}>
            TTS:{" "}
            {ttsOk === null
              ? lang === "pt"
                ? "testando..."
                : "testing..."
              : ttsOk
                ? `OK${ttsVoice ? ` · ${ttsVoice}` : ""}`
                : lang === "pt"
                  ? "indisponível"
                  : "unavailable"}
          </div>

          <div className={apiName ? "diag-row diag-ok" : "diag-row diag-err"}>
            {lang === "pt" ? "API de fala:" : "Speech API:"}{" "}
            {apiName
              ? `${apiName} ${lang === "pt" ? "disponível" : "supported"}`
              : lang === "pt"
                ? "não suportada"
                : "not supported"}
          </div>

          <div
            className={
              micState === "ok"
                ? "diag-row diag-ok"
                : micState === "error" || micState === "unsupported"
                  ? "diag-row diag-err"
                  : "diag-row"
            }
          >
            {lang === "pt" ? "Microfone:" : "Microphone:"} {micLabel}
          </div>

          {micState === "listening" && (
            <div className="interim">
              {interim
                ? `${lang === "pt" ? "Ouvindo:" : "Listening:"} "${interim}"`
                : lang === "pt"
                  ? "Ouvindo... fale agora."
                  : "Listening... speak now."}
            </div>
          )}

          {micState === "ok" && heard ? (
            <div className="diag-row">
              {lang === "pt" ? "Magia:" : "Spell:"} {spokenSpell(heard) ?? (lang === "pt" ? "nenhuma reconhecida" : "none recognized")}
            </div>
          ) : null}

          <div className="btn-row">
            <button
              type="button"
              className="btn btn-primary"
              onClick={startMicTest}
              disabled={micState === "listening"}
            >
              {micState === "listening"
                ? lang === "pt"
                  ? "Ouvindo..."
                  : "Listening..."
                : lang === "pt"
                  ? "Testar Mic"
                  : "Test Mic"}
            </button>
            {micState === "listening" && (
              <button type="button" className="btn" onClick={stopMic}>
                {lang === "pt" ? "Parar" : "Stop"}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
