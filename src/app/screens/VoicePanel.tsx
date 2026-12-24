import type { ChangeEvent, KeyboardEvent } from "react";
import { TEST_ALLOW_VOCATION_SWITCH } from "../../game/content/config";
import { formatDeathReport } from "../../game/player/death";
import { dungeonById, formatHuntClock, huntIsOver, huntRemainingMs } from "../../game/adventure/dungeons";
import { HuntReportCard } from "../../game/ui/DungeonWindow";
import { isNearTile } from "../../game/helpers";
import { describeParsedOutcome, getVoiceOptions } from "../../game/voice/options";
import { unlockAudio } from "../../game/audio/sfx";
import { VoiceDiagnostic } from "../../game/ui/VoiceDiagnostic";
import { isWide, useWide } from "../hooks/useWide";
import type { App } from "../useGame";

/** Microphone, typing and the options to say. */
export function VoicePanel({ app }: { app: App }) {
  const {
    voiceMinimized: folded, lang, listening, handsFree, voiceMinimizedRef, setVoiceMinimized, cmdText, setCmdText,
    setVoiceStatus, interimHeard, voiceStatus, lastHeard, micNote, game, showMap, bagOpen, hudMinimized, needsMicTap,
    nowMs, toggleMic, pauseGameMicForDiagnostic, resumeMicFromDiagnostic, startGameMic, parseAndExecuteCommand,
    activeMonster, inVillage,
  } = app;
  const wide = useWide();
  const voiceMinimized = folded && !wide;

  return (
    <div className={`panel voice-panel${voiceMinimized ? " voice-panel-min" : ""}`}>
      {voiceMinimized ? (
        <div className="voice-min-bar">
          <span className="voice-min-title">{lang === "pt" ? "Voz & Opções" : "Voice & Options"}</span>
          <button
            type="button"
            className={`voice-mic-pill${listening || handsFree ? " is-listening" : ""}`}
            onClick={toggleMic}
          >
            {listening || handsFree
              ? lang === "pt"
                ? "Mic ON"
                : "Mic ON"
              : "Mic"}
          </button>
          <button
            type="button"
            className="tibia-min-toggle"
            onClick={() => {
              voiceMinimizedRef.current = false;
              setVoiceMinimized(false);
            }}
          >
            {lang === "pt" ? "▸ Expandir" : "▸ Expand"}
          </button>
        </div>
      ) : (
        <div className="voice-panel-toolbar">
          <button
            type="button"
            className="tibia-min-toggle"
            onClick={() => {
              voiceMinimizedRef.current = true;
              setVoiceMinimized(true);
            }}
          >
            {lang === "pt" ? "▾ Minimizar" : "▾ Minimize"}
          </button>
        </div>
      )}
      <div className="voice-panel-body">
      <div className="btn-row">
        <button
          type="button"
          className={`btn btn-primary btn-listen${listening ? " is-listening" : ""}`}
          onClick={toggleMic}
        >
          {listening || handsFree
            ? lang === "pt"
              ? "Mãos Livres Ativo (toque para parar)"
              : "Hands-Free On (tap to stop)"
            : lang === "pt"
              ? "Ativar Voz (Mãos Livres)"
              : "Start Hands-Free Voice"}
        </button>

        <VoiceDiagnostic
          lang={lang}
          onBeforeMicTest={pauseGameMicForDiagnostic}
          onCloseAndStartMic={resumeMicFromDiagnostic}
        />

        <button
          type="button"
          className="btn btn-vorpal"
          onClick={() =>
            parseAndExecuteCommand(
              lang === "pt" ? "atacar com Espada Vorpal" : "attack with Vorpal Sword",
            )
          }
        >
          {lang === "pt" ? "Testar: Espada Vorpal" : "Test: Vorpal Sword"}
        </button>
      </div>

      <div className="cmd-row">
        <input
          id="command"
          className="cmd-input"
          type="text"
          value={cmdText}
          onChange={(e: ChangeEvent<HTMLInputElement>) => setCmdText(e.target.value)}
          onKeyDown={(e: KeyboardEvent<HTMLInputElement>) => {
            if (e.key === "Enter" && cmdText.trim()) {
              unlockAudio();
              const heard = cmdText.trim();
              const outcome = parseAndExecuteCommand(heard);
              setVoiceStatus(describeParsedOutcome(heard, outcome, lang));
              setCmdText("");
            }
            // On a computer Enter sends and gives the keys back to the game.
            if ((e.key === "Enter" || e.key === "Escape") && isWide()) e.currentTarget.blur();
          }}
          placeholder={
            lang === "pt"
              ? 'Ex: "leste 3", "bola de fogo", "atacar com Espada Vorpal"'
              : 'e.g. "east 3", "fireball", "attack with Vorpal Sword"'
          }
        />
        <button
          type="button"
          className="btn"
          onClick={() => {
            if (cmdText.trim()) {
              unlockAudio();
              const heard = cmdText.trim();
              const outcome = parseAndExecuteCommand(heard);
              setVoiceStatus(describeParsedOutcome(heard, outcome, lang));
              setCmdText("");
            }
          }}
        >
          {lang === "pt" ? "Enviar" : "Run"}
        </button>
      </div>

      {listening && (
        <div className="interim">
          {interimHeard
            ? `${lang === "pt" ? "Ouvindo:" : "Listening:"} "${interimHeard}"`
            : lang === "pt"
              ? "Ouvindo... fale um comando ou um número."
              : "Listening... speak a command or a number."}
        </div>
      )}
      {voiceStatus && <div className="heard">{voiceStatus}</div>}
      {!voiceStatus && !listening && lastHeard && (
        <div className="heard">
          {lang === "pt" ? "Voz reconhecida:" : "Heard:"} "{lastHeard}"
        </div>
      )}
      {(listening || handsFree) && (
        <div className="mic-note">
          {lang === "pt"
            ? "Mãos livres ativo — fale 1 a 6 ou um comando sem tocar na tela."
            : "Hands-free is on — say 1 to 6 or a command without touching the screen."}
        </div>
      )}
      {micNote && <div className="mic-note">{micNote}</div>}

      <div className="voice-options">
        <div className="log-title">
          {activeMonster
            ? lang === "pt"
              ? "OPÇÕES DE COMBATE — DIGA O NÚMERO"
              : "COMBAT OPTIONS — SAY THE NUMBER"
            : lang === "pt"
              ? "OPÇÕES — DIGA O NÚMERO OU A DIREÇÃO"
              : "OPTIONS — SAY THE NUMBER OR DIRECTION"}
        </div>
        {!activeMonster && inVillage ? (
          <div className="voice-hint">
            {lang === "pt"
              ? TEST_ALLOW_VOCATION_SWITCH
                ? 'Vila: "abrir depot", "mestre de magias", "mudar para mago", "escolher berserker", "habilidades".'
                : 'Vila: "abrir depot", "mestre de magias", "aprender bola de fogo", "habilidades".'
              : TEST_ALLOW_VOCATION_SWITCH
                ? 'Village: "open depot", "spell trainer", "switch to mage", "choose berserker", "skills".'
                : 'Village: "open depot", "spell trainer", "learn fireball", "skills".'}
          </div>
        ) : null}
        <div className="voice-option-grid">
          {getVoiceOptions({
            lang,
            vocation: game.player.vocation,
            branch: game.player.branch,
            learnedSpells: game.player.learnedSpells,
            inCombat: Boolean(activeMonster),
            mapOpen: showMap,
            nearFountain: isNearTile(game.player.x, game.player.y, "fountain"),
            nearMerchant: isNearTile(game.player.x, game.player.y, "merchant"),
            inVillage,
            bagOpen,
            hudMinimized,
          })
            // Nothing folds on a computer, so that option has no use there.
            .filter((option) => !wide || Boolean(activeMonster) || option.n !== 2)
            .map((option) => (
            <button
              key={option.n}
              type="button"
              className="btn voice-option"
              onClick={() => {
                unlockAudio();
                const outcome = parseAndExecuteCommand(option.say);
                setVoiceStatus(
                  describeParsedOutcome(option.say, outcome, lang),
                );
              }}
            >
              <span className="voice-option-n">{option.n}</span>
              <span>{option.label}</span>
            </button>
          ))}
        </div>
      </div>
      </div>

      {needsMicTap && (
        <button type="button" className="btn btn-primary mic-rearm" onClick={() => startGameMic(true)}>
          {lang === "pt"
            ? "Microfone pausado pelo Safari — toque 1 vez para continuar"
            : "Safari paused the microphone — tap once to continue"}
        </button>
      )}

      {game.hunt && (
        <div className="hunt-banner">
          <strong>{lang === "pt" ? "Masmorra AFK" : "AFK Dungeon"}</strong>
          <div>
            {lang === "pt" ? dungeonById(game.hunt.dungeon).namePt : dungeonById(game.hunt.dungeon).name} ·{" "}
            {huntIsOver(game.hunt, nowMs)
              ? lang === "pt"
                ? "pronta para resgatar"
                : "ready to claim"
              : formatHuntClock(huntRemainingMs(game.hunt, nowMs))}
          </div>
          <div className="hunt-bar">
            <div
              className="hunt-bar-fill"
              style={{
                width: `${Math.min(
                  100,
                  ((nowMs - game.hunt.startedAt) / Math.max(1, game.hunt.endsAt - game.hunt.startedAt)) * 100,
                )}%`,
              }}
            />
          </div>
        </div>
      )}
      <HuntReportCard game={game} lang={lang} />
      {game.deathReport && (
        <div className="death-report">
          <strong>{lang === "pt" ? "Relatório de morte" : "Death report"}</strong>
          <div>{formatDeathReport(game.deathReport, lang)}</div>
        </div>
      )}
    </div>
  );
}
