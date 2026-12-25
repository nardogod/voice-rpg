import { useEffect } from "react";
import { PixelText } from "../art/pixelSvg";
import { taleText } from "../adventure/lore";
import type { Tale } from "../content/lore";
import type { Lang, PlayerState } from "../types";

/** A moment of the story, told in full over the game. */
export function TaleWindow({ tale, player, lang, onSpeak, onClose }: { tale: Tale; player: PlayerState; lang: Lang; onSpeak: (text: string) => void; onClose: () => void }) {
  const parts = taleText(player, tale, lang);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" || event.key === "Enter") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div className="map-overlay is-center tale-overlay">
      <div className={`map-modal tale-modal is-${tale.id}`} data-testid={`tale-${tale.id}`}>
        <span className="tale-act">{tale.act[lang]}</span>
        <PixelText text={tale.title[lang]} />
        {parts.map((part, i) => (
          <p key={i} className={tale.own && i === parts.length - 1 ? "is-own" : undefined}>{part}</p>
        ))}
        <div className="tale-foot">
          <button type="button" className="btn btn-compact" onClick={() => onSpeak(parts.join(" "))}>{lang === "pt" ? "Ouvir" : "Listen"}</button>
          <button type="button" className="btn btn-primary" data-testid="tale-close" onClick={onClose}>{lang === "pt" ? "Continuar" : "Go on"}</button>
        </div>
      </div>
    </div>
  );
}
