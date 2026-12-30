import { fleshOf } from "../../game/art/figures/tones";
import { useState, type ChangeEvent } from "react";
import { BRANCHES, VOCATIONS } from "../../game/content/data";
import { CharacterPortrait, PixelText } from "../../game/art/pixelSvg";
import { createCharacterProfile, listProfiles, renameAccount, renameProfile, switchCharacterProfile } from "../../game/player/profiles";
import { freezeSaves } from "../../game/player/storage";
import { exportCurrentSaveCode, importSaveCode } from "../../game/player/saveCode";
import type { BranchId, VocationId } from "../../game/types";
import { cloudReady, leaveAccount, pushSave } from "../../game/online/cloud";
import { BodyPick } from "../../game/ui/BodyPick";
import { useCloud } from "../hooks/useCloud";
import { EraseCharacter } from "./EraseCharacter";
import type { App } from "../useGame";

/** Account, characters and the save code. */
export function AccountWindow({ app }: { app: App }) {
  const {
    showAccount, lang, setShowAccount, accountDraft, setAccountDraft, gameRef, setGame, profileDraft, setProfileDraft,
    showCreateForm, setShowCreateForm, newProfileName, setNewProfileName, newProfileBranch, setNewProfileVoc,
    setNewProfileBranch, newProfileVoc, setExportedSaveCode, setSaveCodeDraft, exportedSaveCode, saveCodeDraft, speak,
  } = app;

  const cloud = useCloud();
  const [girl, setGirl] = useState(false);
  const [tone, setTone] = useState<number | undefined>(undefined);
  const look = (change: { girl?: boolean; tone?: number }) => { const state = { ...gameRef.current, player: { ...gameRef.current.player, ...change } }; gameRef.current = state; setGame(state); };
  const [, redraw] = useState(0);

  return showAccount && (
    <div className="map-overlay">
      <div className="map-modal account-modal">
        <div className="map-head">
          <PixelText text={lang === "pt" ? "Conta / Personagens" : "Account / Characters"} />
          <button type="button" className="btn btn-compact" onClick={() => setShowAccount(false)}>
            {lang === "pt" ? "Fechar" : "Close"}
          </button>
        </div>
        {cloudReady() ? (
          <div className="account-create">
            <span>
              {cloud.phase === "out"
                ? lang === "pt" ? "Sem conta: o personagem está só neste aparelho." : "No account: the character is only on this device."
                : <>{lang === "pt" ? "Conta" : "Account"}: <strong>{cloud.name}</strong> · {cloud.safe ? (lang === "pt" ? "progresso salvo" : "progress saved") : lang === "pt" ? "sem conexão, ainda não salvo" : "offline, not saved yet"}</>}
            </span>
            <button
              type="button"
              className="btn"
              data-testid="account-leave"
              onClick={async () => {
                if (cloud.phase === "out") window.location.reload();
                else if (await leaveAccount()) {
                  freezeSaves();
                  window.location.reload();
                }
                else speak(lang === "pt" ? "Sem conexão. Saia quando o progresso estiver salvo." : "Offline. Leave once the progress is saved.");
              }}
            >
              {cloud.phase === "out" ? (lang === "pt" ? "Entrar ou criar conta" : "Log in or create an account") : lang === "pt" ? "Sair da conta" : "Log Out"}
            </button>
          </div>
        ) : null}
        {cloudReady() ? null : (
          <>
        <label className="account-field">
          {lang === "pt" ? "Nome da conta" : "Account name"}
          <input
            className="cmd-input"
            value={accountDraft}
            onChange={(e: ChangeEvent<HTMLInputElement>) => setAccountDraft(e.target.value)}
          />
        </label>
        <button
          type="button"
          className="btn"
          onClick={() => {
            const next = renameAccount(gameRef.current, accountDraft);
            gameRef.current = next;
            setGame(next);
          }}
        >
          {lang === "pt" ? "Salvar conta" : "Save account"}
        </button>
          </>
        )}
        <label className="account-field">
          {lang === "pt" ? "Nome do personagem ativo" : "Active character name"}
          <input
            className="cmd-input"
            value={profileDraft}
            onChange={(e: ChangeEvent<HTMLInputElement>) => setProfileDraft(e.target.value)}
          />
        </label>
        <button
          type="button"
          className="btn"
          onClick={() => {
            const next = renameProfile(gameRef.current, profileDraft);
            gameRef.current = next;
            setGame(next);
          }}
        >
          {lang === "pt" ? "Salvar personagem" : "Save character"}
        </button>
        <div className="account-field" data-testid="account-looks">
          {lang === "pt" ? "Aparência" : "Looks"}
          <CharacterPortrait equipment={gameRef.current.player.equipment} body={fleshOf(gameRef.current.player)} />
          <BodyPick
            girl={gameRef.current.player.girl === true}
            lang={lang}
            tone={gameRef.current.player.tone}
            onPick={(next) => look({ girl: next })}
            onTone={(next) => look({ tone: next })}
          />
        </div>
        <div className="character-roster" data-testid="account-roster">
          {listProfiles().map((profile) => (
            <div key={profile.id} className={`roster-card${profile.active ? " is-active" : ""}`}>
              <div>
                <strong>{profile.name}</strong>
                <div className="roster-badge">
                  {lang === "pt" ? VOCATIONS[profile.vocation].namePt : VOCATIONS[profile.vocation].name} ·{" "}
                  {lang === "pt" ? BRANCHES[profile.branch].namePt : BRANCHES[profile.branch].name}
                </div>
                <div className="faint">Nv.{profile.level}</div>
              </div>
              <button
                type="button"
                className="btn btn-primary"
                data-testid={`select-${profile.id}`}
                onClick={() => {
                  const result = switchCharacterProfile(gameRef.current, profile.id, lang);
                  gameRef.current = result.state;
                  setGame(result.state);
                  setProfileDraft(result.state.profileName);
                  speak(result.message);
                }}
              >
                {lang === "pt" ? "Selecionar" : "Select"}
              </button>
              <EraseCharacter
                profile={profile}
                lang={lang}
                onErased={() => {
                  if (profile.id !== gameRef.current.profileId) return redraw((n) => n + 1);
                  // The one in play is gone: nothing may write it back before the page opens anew.
                  freezeSaves();
                  void pushSave().finally(() => window.location.reload());
                }}
              />
            </div>
          ))}
        </div>
        {!showCreateForm ? (
          <button
            type="button"
            className="btn btn-primary"
            data-testid="account-create-toggle"
            onClick={() => setShowCreateForm(true)}
          >
            {lang === "pt" ? "+ Criar Novo Personagem" : "+ Create New Character"}
          </button>
        ) : (
          <div className="account-create" data-testid="account-create-form">
            <strong>{lang === "pt" ? "Novo personagem" : "New character"}</strong>
            <input
              className="cmd-input"
              data-testid="account-name-input"
              placeholder={lang === "pt" ? "Nome" : "Name"}
              value={newProfileName}
              onChange={(e: ChangeEvent<HTMLInputElement>) => setNewProfileName(e.target.value)}
            />
            <BodyPick girl={girl} tone={tone} lang={lang} onPick={setGirl} onTone={setTone} />
            <div className="account-picks" data-testid="create-branch-picks">
              {(
                [
                  ["knight", "guardian"],
                  ["knight", "berserker"],
                  ["mage", "elemental"],
                  ["mage", "curse"],
                  ["healer", "classic"],
                  ["healer", "naturalist"],
                  ["archer", "assassin"],
                  ["archer", "hunter"],
                ] as Array<[VocationId, BranchId]>
              ).map(([vocation, branchId]) => (
                <button
                  key={branchId}
                  type="button"
                  className={`btn btn-compact${newProfileBranch === branchId ? " is-active" : ""}`}
                  onClick={() => {
                    setNewProfileVoc(vocation);
                    setNewProfileBranch(branchId);
                  }}
                >
                  {lang === "pt" ? VOCATIONS[vocation].namePt : VOCATIONS[vocation].name}{" "}
                  {lang === "pt" ? BRANCHES[branchId].namePt : BRANCHES[branchId].name}
                </button>
              ))}
            </div>
            <button
              type="button"
              className="btn btn-primary"
              data-testid="account-create-submit"
              onClick={() => {
                const result = createCharacterProfile(gameRef.current, {
                  name: newProfileName,
                  vocation: newProfileVoc,
                  branch: newProfileBranch,
                  lang,
                  girl,
                  tone,
                });
                if (!result.ok) {
                  speak(result.message);
                  return;
                }
                gameRef.current = result.state;
                setGame(result.state);
                setProfileDraft(result.state.profileName);
                setNewProfileName("");
                setShowCreateForm(false);
                speak(result.message);
              }}
            >
              {lang === "pt" ? "Criar personagem" : "Create character"}
            </button>
            <button type="button" className="btn" onClick={() => setShowCreateForm(false)}>
              {lang === "pt" ? "Cancelar" : "Cancel"}
            </button>
          </div>
        )}
        <div className="account-create">
          <strong>{lang === "pt" ? "Exportar / Importar Código de Save" : "Export / Import Save Code"}</strong>
          <button
            type="button"
            className="btn"
            data-testid="save-export"
            onClick={() => {
              const code = exportCurrentSaveCode(gameRef.current);
              setExportedSaveCode(code);
              setSaveCodeDraft(code);
            }}
          >
            {lang === "pt" ? "Exportar código" : "Export code"}
          </button>
          {exportedSaveCode ? (
            <textarea className="save-code" readOnly value={exportedSaveCode} />
          ) : null}
          <textarea
            className="save-code"
            data-testid="save-import-input"
            placeholder={lang === "pt" ? "Cole o código de save aqui" : "Paste the save code here"}
            value={saveCodeDraft}
            onChange={(e) => setSaveCodeDraft(e.target.value)}
          />
          <button
            type="button"
            className="btn btn-primary"
            data-testid="save-import"
            onClick={() => {
              const result = importSaveCode(gameRef.current, saveCodeDraft, lang);
              gameRef.current = result.state;
              setGame(result.state);
              setProfileDraft(result.state.profileName);
              speak(result.message);
            }}
          >
            {lang === "pt" ? "Importar código" : "Import code"}
          </button>
        </div>
      </div>
    </div>
  );
}
