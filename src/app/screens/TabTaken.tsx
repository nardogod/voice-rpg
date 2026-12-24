import { useEffect } from "react";
import { playMusic } from "../../game/audio/music";

/** What is left in a tab when the game goes on in a newer one. */
export function TabTaken() {
  useEffect(() => {
    playMusic(null);
    window.speechSynthesis?.cancel();
  }, []);
  const pt = !navigator.language || navigator.language.toLowerCase().startsWith("pt");
  return (
    <div className="map-overlay is-center account-elsewhere" data-testid="tab-taken">
      <div className="map-modal">
        <strong>{pt ? "O jogo foi aberto em outra aba" : "The game was opened in another tab"}</strong>
        <span className="muted">{pt ? "Só uma aba joga por vez, para uma não apagar o progresso da outra. O que você fez aqui está salvo." : "Only one tab plays at a time, so that one does not erase the progress of the other. What you did here is saved."}</span>
        <button type="button" className="btn btn-primary" data-testid="tab-here" onClick={() => window.location.reload()}>
          {pt ? "Continuar aqui" : "Continue here"}
        </button>
      </div>
    </div>
  );
}
