export interface SpeechRecognitionResultItem {
  readonly transcript: string;
}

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
    const piece = (result?.[0]?.transcript ?? "").trim();
    if (!piece) continue;
    if (result?.isFinal) finalPieces.push(piece);
    else interimPieces.push(piece);
  }
  return {
    interim: interimPieces.join(" ").replace(/\s+/g, " ").trim(),
    finalText: finalPieces.join(" ").replace(/\s+/g, " ").trim(),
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
      ? `${diagnostic.reason} Toque em Falar Comando de novo.`
      : `${diagnostic.reason} Tap Speak Command again.`;
  }
  if (error === "no-speech") {
    return lang === "pt"
      ? "Nenhuma fala detectada. Toque em Falar Comando e tente de novo."
      : "No speech detected. Tap Speak Command and try again.";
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
