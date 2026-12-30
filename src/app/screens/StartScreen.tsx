import { fleshOf } from "../../game/art/figures/tones";
import { fillScreen } from "../full";
import { isTouch } from "../hooks/useWide";
import { useState, type ChangeEvent } from "react";
import { TEST_ALLOW_VOCATION_SWITCH } from "../../game/content/config";
import { STYLES } from "../../game/battle/arts";
import { BRANCHES, VOCATIONS } from "../../game/content/data";
import { createStarterEquipment } from "../../game/helpers";
import { ORIGINS } from "../../game/content/lore";
import { CharacterPortrait, PixelText } from "../../game/art/pixelSvg";
import { createNamedCharacter, listProfiles, playSavedProfile, rosterScreenMode } from "../../game/player/profiles";
import { unlockAudio } from "../../game/audio/sfx";
import { BodyPick } from "../../game/ui/BodyPick";
import { TitleScene } from "../../game/ui/TitleScene";
import type { BranchId, GameState, Lang, VocationDef, VocationId } from "../../game/types";
import { VoiceDiagnostic } from "../../game/ui/VoiceDiagnostic";
import { useCloud } from "../hooks/useCloud";
import { AccountDoor } from "./AccountDoor";
import { EraseCharacter } from "./EraseCharacter";
import type { App } from "../useGame";

/** Choosing or creating a character. */
export function StartScreen({ app }: { app: App }) {
  const {
    clearCombatTimers, goneRef, exploreStepsRef, gameRef, setGame, setBagOpen, bagOpenRef, setHudContainer,
    setHudSelection, starterName, lang, setStarterError, setShowCreateForm, showCreateForm, setLang, setStarterName,
    starterError, starterBranch, setStarterBranch, speak, pauseGameMicForDiagnostic, resumeMicFromDiagnostic,
  } = app;

  const vocList: VocationDef[] = [
    VOCATIONS.knight,
    VOCATIONS.mage,
    VOCATIONS.healer,
    VOCATIONS.archer,
  ];

  const enterGame = (fresh: GameState) => {
    // The tap that starts the game is the one moment a phone lets it take the whole screen.
    if (isTouch()) void fillScreen();
    unlockAudio();
    clearCombatTimers();
    goneRef.current.clear();
    exploreStepsRef.current = 0;
    gameRef.current = fresh;
    setGame(fresh);
    setBagOpen(true);
    bagOpenRef.current = true;
    setHudContainer("bag");
    setHudSelection(null);
    speak(fresh.logs[0]?.text ?? "");
  };

  const startNamed = (vocation: VocationId, branchId: BranchId) => {
    const result = createNamedCharacter(gameRef.current, {
      name: starterName,
      vocation,
      branch: branchId,
      lang,
      girl,
      tone,
    });
    if (!result.ok) {
      setStarterError(result.message);
      speak(result.message);
      return;
    }
    setStarterError("");
    setShowCreateForm(false);
    enterGame(result.state);
  };

  const cloud = useCloud();
  const [girl, setGirl] = useState(false);
  const [tone, setTone] = useState<number | undefined>(undefined);
  const [, redraw] = useState(0);
  const profiles = listProfiles();
  const screenMode = rosterScreenMode(profiles.length, showCreateForm);

  return (
    <div className="app-shell">
      <div>
        <h1 className="title">
          <TitleScene lang={lang} />
        </h1>
        <p className="caption">
          {TEST_ALLOW_VOCATION_SWITCH
            ? lang === "pt"
              ? "Escolha uma vocação e uma especialização. No Modo Teste, troque de vocação na Vila Segura."
              : "Pick a vocation and a specialization. In Test Mode, switch vocations inside Safe Village."
            : lang === "pt"
              ? "Escolha uma vocação e uma especialização. A vocação fica permanente. Para outra classe, crie outro personagem em Conta."
              : "Pick a vocation and a specialization. The vocation stays permanent. Create another character in Account to play another class."}
        </p>
      </div>
      <div className="row-end picker-tools">
        <VoiceDiagnostic
          lang={lang}
          onBeforeMicTest={pauseGameMicForDiagnostic}
          onCloseAndStartMic={resumeMicFromDiagnostic}
        />
        <button
          type="button"
          className="btn btn-compact"
          onClick={() => setLang((l: Lang) => (l === "pt" ? "en" : "pt"))}
        >
          {lang === "pt" ? "Idioma: PT-BR" : "Language: EN"}
        </button>
      </div>

      <AccountDoor lang={lang} />

      {cloud.phase === "opening" ? (
        <div className="panel" data-testid="account-opening">
          {lang === "pt" ? `Abrindo a conta de ${cloud.name}...` : `Opening the account of ${cloud.name}...`}
        </div>
      ) : screenMode === "roster" ? (
        <div className="character-roster" data-testid="character-roster">
          {profiles.map((profile) => (
            <div key={profile.id} className="roster-card" data-testid={`roster-${profile.id}`}>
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
                data-testid={`play-${profile.id}`}
                onClick={() => {
                  const result = playSavedProfile(profile.id, lang);
                  if (result.ok && result.state) enterGame(result.state);
                }}
              >
                {lang === "pt" ? "Jogar" : "Play"}
              </button>
              <EraseCharacter profile={profile} lang={lang} onErased={() => redraw((n) => n + 1)} />
            </div>
          ))}
          <button
            type="button"
            className="btn btn-primary"
            data-testid="create-character-toggle"
            onClick={() => setShowCreateForm(true)}
          >
            {lang === "pt" ? "+ Criar Novo Personagem" : "+ Create New Character"}
          </button>
        </div>
      ) : (
        <div className="character-create" data-testid="character-create">
          <label className="account-field">
            {lang === "pt" ? "Nome do personagem" : "Character name"}
            <input
              className="cmd-input"
              data-testid="character-name-input"
              value={starterName}
              onChange={(e: ChangeEvent<HTMLInputElement>) => {
                setStarterName(e.target.value);
                setStarterError("");
              }}
              placeholder={lang === "pt" ? "Digite um nome" : "Enter a name"}
            />
          </label>
          {starterError ? (
            <div className="create-error" data-testid="character-name-error">
              {starterError}
            </div>
          ) : null}
          {profiles.length > 0 ? (
            <button type="button" className="btn" onClick={() => setShowCreateForm(false)}>
              {lang === "pt" ? "Voltar ao roster" : "Back to roster"}
            </button>
          ) : null}
          <BodyPick girl={girl} tone={tone} lang={lang} onPick={setGirl} onTone={setTone} />
          <div className="voc-grid">
            {vocList.map((v: VocationDef) => (
              <div key={v.id} className="voc-card">
                <div>
                  <div className="voc-faces">
                    {v.branches.map((branch) => {
                      const gear = createStarterEquipment(v, BRANCHES[branch].starterWeapon);
                      return <CharacterPortrait key={branch} equipment={branch === "berserker" ? { ...gear, shield: null } : gear} body={fleshOf({ branch, girl, tone })} />;
                    })}
                  </div>
                  <div className="voc-name">
                    <PixelText text={lang === "pt" ? v.namePt : v.name} />
                  </div>
                  <div className="muted">
                    HP {v.maxHp} · MP {v.maxMana}
                  </div>
                  <div className="faint">{lang === "pt" ? v.summaryPt : v.summary}</div>
                </div>
                <div className="branch-list">
                  {v.branches.map((branchId) => {
                    const spec = BRANCHES[branchId];
                    return (
                      <button
                        key={branchId}
                        type="button"
                        className={`btn btn-primary btn-play branch-play${starterBranch === branchId ? " is-active" : ""}`}
                        data-testid={`start-${branchId}`}
                        onClick={() => {
                          setStarterBranch(branchId);
                          startNamed(v.id, branchId);
                        }}
                      >
                        <span>{lang === "pt" ? spec.namePt : spec.name}</span>
                        <span className="origin-line">{ORIGINS[branchId].title[lang]}</span>
                        <span className="faint">
                          {lang === "pt" ? spec.starterWeapon.namePt : spec.starterWeapon.name}
                          {" · "}
                          {STYLES[branchId][lang].join(" / ")}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
