import { useState } from "react";
import { eraseProfile, mustSpell, sameName, type ProfileSummary } from "../../game/player/profiles";
import { pushSave } from "../../game/online/cloud";
import type { Lang } from "../../game/types";

/** Erasing a character for good. It asks once, and asks for the name of whoever has come a long way. */
export function EraseCharacter({ profile, lang, onErased }: { profile: ProfileSummary; lang: Lang; onErased: () => void }) {
  const [asking, setAsking] = useState(false);
  const [typed, setTyped] = useState("");
  const pt = lang === "pt";
  if (!asking) {
    return (
      <button type="button" className="btn btn-compact" data-testid={`erase-${profile.id}`} aria-label={`${pt ? "Apagar" : "Delete"} ${profile.name}`} onClick={() => { setTyped(""); setAsking(true); }}>
        {pt ? "Apagar" : "Delete"}
      </button>
    );
  }
  const spell = mustSpell(profile);
  return (
    <div className="erase-ask" data-testid="erase-ask">
      <strong>{pt ? `Apagar ${profile.name}, nível ${profile.level}?` : `Delete ${profile.name}, level ${profile.level}?`}</strong>
      <span className="muted">{pt ? "Some tudo o que é dele: itens, ouro, depósito e progresso. Não dá para desfazer." : "Everything of theirs goes: items, gold, depot and progress. It cannot be undone."}</span>
      {spell ? (
        <label className="account-field">
          {pt ? "Digite o nome do personagem para confirmar" : "Type the name of the character to confirm"}
          <input className="cmd-input" data-testid="erase-name" value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" />
        </label>
      ) : null}
      <div className="erase-row">
        <button type="button" className="btn" data-testid="erase-cancel" onClick={() => setAsking(false)}>{pt ? "Cancelar" : "Cancel"}</button>
        <button
          type="button"
          className="btn btn-erase"
          data-testid="erase-confirm"
          disabled={spell && !sameName(typed, profile.name)}
          onClick={() => {
            if (!eraseProfile(profile.id)) return;
            setAsking(false);
            onErased();
            void pushSave();
          }}
        >
          {pt ? "Apagar para sempre" : "Delete for good"}
        </button>
      </div>
    </div>
  );
}
