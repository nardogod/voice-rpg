import { inHand } from "../../game/combat/shieldArm";
import { setAimMode, useAimMode } from "../pointer";
import { deepAble, setPicture, setQuality, usePicture, useQuality } from "../look";
import { goldFromStacks } from "../../game/player/coins";
import { placeName } from "../../game/helpers";
import { isNight } from "../../game/player/night";
import { skyName } from "../../game/player/light";
import { inviteUrlForWorld } from "../../game/online/multiplayer";
import { setSfxEnabled, unlockAudio } from "../../game/audio/sfx";
import { formatHuntClock, huntIsOver, huntRemainingMs } from "../../game/adventure/dungeons";
import type { Lang } from "../../game/types";
import { useWide } from "../hooks/useWide";
import type { App } from "../useGame";

/** Name, place and the menu. */
export function Header({ app }: { app: App }) {
  const {
    game, lang, setShowMap, setChatOpen, showMenu, setShowMenu, mmoStatus, setAccountDraft, setProfileDraft,
    setShowAccount, setShowHunt, setLang, setTtsEnabled, ttsEnabled, setSfxEnabledState, sfxEnabled, musicEnabled,
    setOnlineEnabled, setWorldDraft, worldId, setShowWorldPicker, setShowOnlineList, peers, setInviteToast, voc, branch,
    switchMusic, openJourney, openSkills,
    runAction,
  } = app;
  const wide = useWide();
  const picture = usePicture();
  const quality = useQuality();
  const aim = useAimMode();

  return (
    <>
      <div className="header-bar">
        <div className="header-info">
          <div className="header-title">
            {game.profileName} · {lang === "pt" ? voc.namePt : voc.name} · {lang === "pt" ? branch.namePt : branch.name} Lv.
            {game.player.level}
          </div>
          <div className="muted">
            {placeName(game.player.x, game.player.y, lang)} · {skyName(Date.now(), lang)}{isNight(Date.now()) ? (lang === "pt" ? " (+35% XP)" : " (+35% XP)") : ""} ·{" "}
            {inHand(game.player)
              ? lang === "pt"
                ? inHand(game.player)!.namePt
                : inHand(game.player)!.name
              : lang === "pt"
                ? "Mãos"
                : "Fists"}
            {game.player.equippedRing
              ? ` · ${lang === "pt" ? game.player.equippedRing.namePt : game.player.equippedRing.name}`
              : ""}
            {" · "}
            {goldFromStacks(game.player.inventory)}g
          </div>
        </div>

        <div className="header-actions">
          {wide ? (
            <>
              <button type="button" className={`btn btn-compact${app.packOpen ? " is-active" : ""}`} data-testid="pack-toggle" onClick={() => app.setPackOpen((open) => !open)}>
                {lang === "pt" ? "Bolsa" : "Bag"} <kbd>V</kbd>
              </button>
              <button type="button" className="btn btn-compact" onClick={() => openJourney("story")}>
                {lang === "pt" ? "Jornada" : "Journey"} <kbd>J</kbd>
              </button>
              <button type="button" className="btn btn-compact" onClick={() => openSkills("skills")}>
                {lang === "pt" ? "Habilidades" : "Skills"} <kbd>K</kbd>
              </button>
              <button type="button" className="btn btn-compact" onClick={() => openJourney("items")}>
                {lang === "pt" ? "Itens" : "Items"} <kbd>I</kbd>
              </button>
              <button type="button" className="btn btn-compact" onClick={() => openJourney("bestiary")}>
                {lang === "pt" ? "Bestiário" : "Bestiary"} <kbd>B</kbd>
              </button>
              <button type="button" className="btn btn-compact" data-testid="open-party" onClick={() => setShowOnlineList((value) => !value)}>
                {lang === "pt" ? "Jogadores" : "Players"} <kbd>{1 + Object.keys(peers).length}</kbd>
              </button>
              <button type="button" className="btn btn-compact" data-testid="open-crawls" onClick={() => app.setShowCrawls(true)}>
                {lang === "pt" ? "Masmorras" : "Dungeons"} <kbd>P</kbd>
              </button>
              <button type="button" className={`btn btn-compact${game.hunt && huntIsOver(game.hunt, app.nowMs) ? " btn-primary" : ""}`} data-testid="open-hunt" onClick={() => setShowHunt(true)}>
                {lang === "pt" ? "Caça AFK" : "AFK Hunt"} {game.hunt ? <span className="hunt-left">{huntIsOver(game.hunt, app.nowMs) ? (lang === "pt" ? "pronta" : "ready") : formatHuntClock(huntRemainingMs(game.hunt, app.nowMs))}</span> : null} <kbd>H</kbd>
              </button>
            </>
          ) : null}
          <button type="button" className="btn btn-compact" onClick={() => setShowMap((v) => !v)}>
            {lang === "pt" ? "Mapa" : "Map"} {wide ? <kbd>M</kbd> : null}
          </button>
          <button
            type="button"
            className="btn btn-compact"
            data-testid="mmo-chat-toggle"
            onClick={() => setChatOpen((value) => !value)}
          >
            Chat
          </button>
          {wide && document.fullscreenEnabled ? (
            <button
              type="button"
              className="btn btn-compact"
              data-testid="fullscreen"
              onClick={() => void (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => undefined)}
            >
              {lang === "pt" ? "Tela Cheia" : "Full Screen"}
            </button>
          ) : null}
          <button
            type="button"
            className={`btn btn-compact${showMenu ? " is-active" : ""}`}
            data-testid="menu-toggle"
            aria-expanded={showMenu}
            onClick={() => setShowMenu((open) => !open)}
          >
            <span className={`status-dot is-${mmoStatus}`} />
            Menu
          </button>
        </div>
      </div>
      {showMenu ? (
        <div className="game-menu" data-testid="mmo-bar">
          <button
            type="button"
            className="btn btn-compact"
            onClick={() => {
              setAccountDraft(game.accountName);
              setProfileDraft(game.profileName);
              setShowAccount(true);
            }}
          >
            {lang === "pt" ? "Conta" : "Account"}
          </button>
          <button type="button" className="btn btn-compact" data-testid="menu-crawls" onClick={() => { app.setShowCrawls(true); setShowMenu(false); }}>
            {lang === "pt" ? "Masmorras" : "Dungeons"}
          </button>
          <button type="button" className="btn btn-compact" onClick={() => setShowHunt(true)}>
            {lang === "pt" ? "Caça AFK" : "AFK Hunt"}
          </button>
          <button type="button" className="btn btn-compact" data-testid="open-news" onClick={() => openJourney("news")}>
            {lang === "pt" ? "Novidades" : "News"}
          </button>
          <button
            type="button"
            className="btn btn-compact"
            onClick={() => setLang((l: Lang) => (l === "pt" ? "en" : "pt"))}
          >
            {lang === "pt" ? "PT-BR" : "EN"}
          </button>
          <button type="button" className="btn btn-compact" onClick={() => setTtsEnabled((v) => !v)}>
            {ttsEnabled
              ? lang === "pt"
                ? "Narrador: ON"
                : "Narrator: ON"
              : lang === "pt"
                ? "Narrador: OFF"
                : "Narrator: OFF"}
          </button>
          <button
            type="button"
            className="btn btn-compact"
            onClick={() => {
              unlockAudio();
              setSfxEnabledState((v) => {
                const next = !v;
                setSfxEnabled(next);
                return next;
              });
            }}
          >
            {sfxEnabled ? "SFX: ON" : "SFX: OFF"}
          </button>
          {deepAble() ? (
            <button type="button" className="btn btn-compact" data-testid="picture-toggle" onClick={() => setPicture(picture === "deep" ? "classic" : "deep")}>
              {lang === "pt" ? "Visual" : "Look"}: {picture === "deep" ? "3D" : lang === "pt" ? "Clássico" : "Classic"}
            </button>
          ) : null}
          {picture === "deep" ? (
            <button type="button" className="btn btn-compact" data-testid="quality-toggle" onClick={() => setQuality(quality === "auto" ? "light" : quality === "light" ? "high" : "auto")}>
              {lang === "pt" ? "Gráficos" : "Graphics"}: {quality === "auto" ? (lang === "pt" ? "automático" : "automatic") : quality === "light" ? (lang === "pt" ? "leve" : "light") : lang === "pt" ? "bonito" : "fine"}
            </button>
          ) : null}
          <button type="button" className="btn btn-compact" data-testid="aim-toggle" onClick={() => setAimMode(aim === "mouse" ? "target" : "mouse")}>
            {lang === "pt" ? "Mira" : "Aim"}: {aim === "mouse" ? "mouse" : lang === "pt" ? "alvo" : "target"}
          </button>
          <button type="button" className="btn btn-compact" data-testid="automana-toggle" onClick={() => runAction({ type: "auto_mana" })}>
            {lang === "pt" ? "Mana automática" : "Auto mana"}: {game.player.progress.autoMana === false ? "OFF" : "ON"}
          </button>
          <button type="button" className="btn btn-compact" data-testid="music-toggle" onClick={() => switchMusic(!musicEnabled)}>
            {lang === "pt" ? "Música" : "Music"}: {musicEnabled ? "ON" : "OFF"}
          </button>
          <button
            type="button"
            className="btn btn-compact mmo-status"
            data-testid="mmo-status"
            onClick={() => setOnlineEnabled((value) => !value)}
          >
            <span className={`status-dot is-${mmoStatus}`} />
            {mmoStatus === "online"
              ? "Online"
              : mmoStatus === "connecting"
                ? lang === "pt"
                  ? "Conectando..."
                  : "Connecting..."
                : "Offline"}
          </button>
          <button
            type="button"
            className="btn btn-compact"
            data-testid="mmo-world"
            onClick={() => {
              setWorldDraft(worldId);
              setShowWorldPicker(true);
            }}
          >
            {worldId}
          </button>
          <button
            type="button"
            className="btn btn-compact"
            data-testid="mmo-online-count"
            onClick={() => setShowOnlineList((value) => !value)}
          >
            Online ({1 + Object.keys(peers).length})
          </button>
          <button
            type="button"
            className="btn btn-compact"
            data-testid="mmo-invite"
            onClick={async () => {
              const url = inviteUrlForWorld(worldId);
              try {
                await navigator.clipboard.writeText(url);
                setInviteToast(lang === "pt" ? "Convite copiado!" : "Invite copied!");
              } catch {
                setInviteToast(url);
              }
              window.setTimeout(() => setInviteToast(""), 2200);
            }}
          >
            {lang === "pt" ? "Convidar" : "Invite"}
          </button>
        </div>
      ) : null}
    </>
  );
}
