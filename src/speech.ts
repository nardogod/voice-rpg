import { pickGuess } from "./game/powerWords";

export interface SpeechRecognitionResultItem {
  readonly transcript: string;
}

/** How many guesses to ask for. Some phones give only one, whatever is asked. */
export const SPEECH_GUESSES = 5;

export interface SpeechRecognitionResultListLike {
  readonly length: number;
  [index: number]: {
    readonly isFinal: boolean;
    readonly length: number;
    [index: number]: SpeechRecognitionResultItem;
  };
}

export interface SpeechRecognitionEventLike {
  readonly resultIndex: number;
  readonly results: SpeechRecognitionResultListLike;
}

export interface SpeechRecognitionErrorEventLike {
  readonly error: string;
}

export interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  onresult: ((e: SpeechRecognitionEventLike) => void) | null;
  onerror: ((e: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  onstart: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

export type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

export function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

export function getSpeechRecognitionApiName(): string | null {
  if (typeof window === "undefined") return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  if (win.SpeechRecognition) return "SpeechRecognition";
  if (win.webkitSpeechRecognition) return "webkitSpeechRecognition";
  return null;
}

export function isSpeechSynthesisAvailable(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

export function pickSpeechVoice(lang: "pt" | "en"): SpeechSynthesisVoice | null {
  if (!isSpeechSynthesisAvailable()) return null;
  const voices = window.speechSynthesis.getVoices();
  const prefix = lang === "pt" ? "pt" : "en";
  return (
    voices.find((voice) => voice.lang.toLowerCase().startsWith(prefix)) ??
    voices[0] ??
    null
  );
}

export function speakDiagnosticPhrase(
  text: string,
  lang: "pt" | "en",
): { ok: boolean; voiceName: string } {
  if (!isSpeechSynthesisAvailable()) {
    return { ok: false, voiceName: "" };
  }
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = lang === "pt" ? "pt-BR" : "en-US";
    utter.rate = 1.04;
    utter.volume = 1;
    const voice = pickSpeechVoice(lang);
    if (voice) utter.voice = voice;
    window.speechSynthesis.speak(utter);
    return { ok: true, voiceName: voice?.name || utter.lang };
  } catch {
    return { ok: false, voiceName: "" };
  }
}

export function collectTranscript(event: SpeechRecognitionEventLike): {
  interim: string;
  finalText: string;
} {
  const interimPieces: string[] = [];
  const finalPieces: string[] = [];
  for (let i = 0; i < event.results.length; i++) {
    const result = event.results[i];
    const piece = bestGuess(result);
    if (!piece) continue;
    if (result?.isFinal) finalPieces.push(piece);
    else interimPieces.push(piece);
  }
  return {
    interim: interimPieces.join(" ").replace(/\s+/g, " ").trim(),
    finalText: finalPieces.join(" ").replace(/\s+/g, " ").trim(),
  };
}

/** Every guess for one phrase goes through here; a power word wins over the browser's first choice. */
function bestGuess(result: SpeechRecognitionResultListLike[number] | undefined): string {
  if (!result) return "";
  return pickGuess(Array.from({ length: Math.max(1, result.length || 0) }, (_, i) => (result[i]?.transcript ?? "").trim()).filter(Boolean));
}

export function normalizeSpeechCursorText(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[.,!?;:¡¿"'«»“”‘’ºª°#_()\-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function buildContinuousTranscript(event: SpeechRecognitionEventLike): {
  full: string;
  latestIsFinal: boolean;
} {
  const pieces: string[] = [];
  let latestIsFinal = false;
  for (let i = 0; i < event.results.length; i++) {
    const result = event.results[i];
    const piece = bestGuess(result);
    if (!piece) continue;
    pieces.push(piece);
    latestIsFinal = Boolean(result?.isFinal);
  }
  return {
    full: pieces.join(" ").replace(/\s+/g, " ").trim(),
    latestIsFinal,
  };
}

function extractUnconsumedTail(fullTranscript: string, consumedNorm: string): string {
  const full = fullTranscript.trim();
  if (!full) return "";
  if (!consumedNorm) return full;

  const fullNorm = normalizeSpeechCursorText(full);
  if (!fullNorm || fullNorm === consumedNorm) return "";

  const consumedTokens = consumedNorm.split(" ").filter(Boolean);
  const rawTokens = full.split(/\s+/).filter(Boolean);
  const rawNormTokens = rawTokens.map((token) => normalizeSpeechCursorText(token));

  if (
    consumedTokens.length > 0 &&
    rawNormTokens.length >= consumedTokens.length &&
    consumedTokens.every((token, index) => rawNormTokens[index] === token)
  ) {
    return rawTokens.slice(consumedTokens.length).join(" ").trim();
  }

  if (fullNorm.startsWith(`${consumedNorm} `)) {
    const consumedCount = consumedTokens.length;
    return rawTokens.slice(consumedCount).join(" ").trim();
  }

  return "";
}

export interface ContinuousSpeechCursor {
  observe: (fullTranscript: string) => string;
  consume: (fullTranscript: string) => void;
  peekConsumed: () => string;
  reset: () => void;
}

export function createContinuousSpeechCursor(): ContinuousSpeechCursor {
  let consumedRaw = "";
  let consumedNorm = "";

  return {
    observe(fullTranscript: string) {
      const full = fullTranscript.trim();
      const fullNorm = normalizeSpeechCursorText(full);
      if (
        consumedNorm &&
        fullNorm &&
        fullNorm !== consumedNorm &&
        !fullNorm.startsWith(`${consumedNorm} `) &&
        !fullNorm.startsWith(consumedNorm)
      ) {
        // iOS Safari sometimes resets or rewrites the recognition buffer.
        // If the new transcript no longer starts with what we already consumed,
        // treat it as a fresh utterance so the cursor cannot get stuck returning "".
        consumedRaw = "";
        consumedNorm = "";
        return full;
      }
      return extractUnconsumedTail(full, consumedNorm);
    },
    consume(fullTranscript: string) {
      const next = fullTranscript.trim();
      consumedRaw = next;
      consumedNorm = normalizeSpeechCursorText(next);
    },
    peekConsumed() {
      return consumedRaw;
    },
    reset() {
      consumedRaw = "";
      consumedNorm = "";
    },
  };
}

export interface SpeechTurn {
  note: (text: string) => void;
  take: () => string | null;
  peek: () => string;
  reset: () => void;
}

export function createSpeechTurn(): SpeechTurn {
  let heard = "";
  let dispatched = false;
  return {
    note(text: string) {
      const next = text.trim();
      if (next) heard = next;
    },
    take() {
      if (dispatched) return null;
      const text = heard.trim();
      if (!text) return null;
      dispatched = true;
      return text;
    },
    peek() {
      return heard.trim();
    },
    reset() {
      heard = "";
      dispatched = false;
    },
  };
}

export function speechErrorDiagnostic(
  error: string,
  lang: "pt" | "en",
): { code: string; reason: string } {
  const code = error || "unknown";
  if (code === "not-allowed" || code === "NotAllowedError") {
    return {
      code,
      reason:
        lang === "pt"
          ? "Permissão do microfone negada. Ative o microfone nas configurações do navegador e tente de novo."
          : "Microphone permission denied. Enable the microphone in the browser settings and try again.",
    };
  }
  if (code === "service-not-allowed") {
    return {
      code,
      reason:
        lang === "pt"
          ? "O serviço de reconhecimento de voz foi bloqueado neste navegador ou contexto."
          : "Speech recognition service is blocked in this browser or context.",
    };
  }
  if (code === "no-speech") {
    return {
      code,
      reason:
        lang === "pt"
          ? "Nenhuma fala detectada. Toque em Testar Mic e fale alguma coisa."
          : "No speech detected. Tap Test Mic and say something.",
    };
  }
  if (code === "audio-capture") {
    return {
      code,
      reason:
        lang === "pt"
          ? "Não foi possível capturar o áudio do microfone."
          : "Could not capture microphone audio.",
    };
  }
  if (code === "network") {
    return {
      code,
      reason:
        lang === "pt"
          ? "Erro de rede no reconhecimento de voz."
          : "Network error during speech recognition.",
    };
  }
  if (code === "aborted") {
    return {
      code,
      reason: lang === "pt" ? "Teste de microfone interrompido." : "Microphone test stopped.",
    };
  }
  return {
    code,
    reason:
      lang === "pt"
        ? `Erro no microfone (${code}).`
        : `Microphone error (${code}).`,
  };
}

export function speechErrorMessage(error: string, lang: "pt" | "en"): string {
  if (error === "aborted") return "";
  const diagnostic = speechErrorDiagnostic(error, lang);
  if (error === "not-allowed" || error === "service-not-allowed" || error === "NotAllowedError") {
    return lang === "pt"
      ? `${diagnostic.reason} Toque em Ativar Voz de novo.`
      : `${diagnostic.reason} Tap Start Hands-Free Voice again.`;
  }
  if (error === "no-speech") {
    return lang === "pt"
      ? "Nenhuma fala detectada. Toque em Ativar Voz e tente de novo."
      : "No speech detected. Tap Start Hands-Free Voice and try again.";
  }
  if (error === "network") {
    return lang === "pt"
      ? "Erro de rede no reconhecimento de voz. Tente de novo."
      : "Network error during speech recognition. Try again.";
  }
  if (error === "audio-capture") {
    return diagnostic.reason;
  }
  return lang === "pt"
    ? `Erro no microfone (${diagnostic.code}). Use o campo de comando se o Safari bloquear a voz.`
    : `Microphone error (${diagnostic.code}). Use the command box if Safari blocks voice.`;
}
