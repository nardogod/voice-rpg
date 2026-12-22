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

export function collectTranscript(event: SpeechRecognitionEventLike): {
  interim: string;
  finalText: string;
} {
  let interim = "";
  let finalText = "";
  for (let i = 0; i < event.results.length; i++) {
    const result = event.results[i];
    const piece = result[0]?.transcript ?? "";
    if (result.isFinal) finalText += piece;
    else interim += piece;
  }
  return { interim: interim.trim(), finalText: finalText.trim() };
}

export function speechErrorMessage(error: string, lang: "pt" | "en"): string {
  if (error === "not-allowed" || error === "service-not-allowed" || error === "NotAllowedError") {
    return lang === "pt"
      ? "Permissão do microfone negada. Ative o microfone nas configurações do Safari e toque em Falar Comando de novo."
      : "Microphone permission denied. Enable the microphone in Safari settings and tap Speak Command again.";
  }
  if (error === "no-speech") {
    return lang === "pt"
      ? "Nenhuma fala detectada. Toque em Falar Comando e tente de novo."
      : "No speech detected. Tap Speak Command and try again.";
  }
  if (error === "audio-capture") {
    return lang === "pt"
      ? "Não foi possível capturar o áudio do microfone."
      : "Could not capture microphone audio.";
  }
  if (error === "network") {
    return lang === "pt"
      ? "Erro de rede no reconhecimento de voz. Tente de novo."
      : "Network error during speech recognition. Try again.";
  }
  if (error === "aborted") {
    return "";
  }
  return lang === "pt"
    ? `Erro no microfone (${error}). Use o campo de comando se o Safari bloquear a voz.`
    : `Microphone error (${error}). Use the command box if Safari blocks voice.`;
}
