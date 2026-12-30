import { HuntPanel } from "../../game/ui/HuntPanel";
import { WonderCard } from "../../game/ui/WonderCard";
import { WorldTales } from "./WorldTales";
import { RiddleBar, ToilBar } from "../../game/ui/WanderBar";
import { GatherBar } from "../../game/ui/GatherBar";
import { CrawlBar } from "../../game/ui/CrawlBar";
import { FirstSteps } from "../../game/ui/FirstSteps";
import { GoalCard } from "../../game/ui/Journey";
import { LootBar, PortalBar } from "../../game/ui/LootBar";
import { portalMinutes, portalOpen, portalToDungeon } from "../../game/adventure/portal";
import { MiniMap } from "../../game/ui/MiniMap";
import { useHand, useUpright, useWide } from "../hooks/useWide";
import { HandScreen, TurnCard } from "./HandScreen";
import { useCloud } from "../hooks/useCloud";
import type { App } from "../useGame";
import { Header } from "./Header";
import { OnlinePanels } from "./OnlinePanels";
import { TradePanel } from "./TradePanel";
import { ChatPanel } from "./ChatPanel";
import { WorldView } from "./WorldView";
import { Bars } from "./Bars";
import { AllyCard } from "./AllyCard";
import { SituationBar } from "./SituationBar";
import { ActionBar } from "./ActionBar";
import { Controls } from "./Controls";
import { SpellPanel } from "./SpellPanel";
import { TrainBar } from "../../game/ui/TrainBar";
import { PierBar, ThingBar } from "../../game/ui/ThingBar";
import { VillageActions } from "./VillageActions";
import { GrowthToast } from "../../game/ui/GrowthToast";
import { VoicePanel } from "./VoicePanel";
import { LogPanel } from "./LogPanel";
import { GearPanel } from "./GearPanel";
import { StatsPanel } from "./StatsPanel";
import { BagPanel } from "./BagPanel";
import { ItemCard } from "./ItemCard";
import { Windows } from "./Windows";

/**
 * The whole game screen, put together from its panels. A phone stacks them in this order. A computer
 * fills the window: gear on the left, the world in the middle, the small map, voice and log on the right.
 */
export function GameScreen({ app }: { app: App }) {
  const { openDoor, peers, hudMinimized, voiceMinimized, game, lang, runAction, askToQuitCrawl, setShowMap, openJourney } = app;
  const wide = useWide();
  const cloud = useCloud();
  const [hand, upright] = [useHand(), useUpright()];

  return (
    <div className={`app-shell game-shell${!wide && hudMinimized && voiceMinimized ? " app-shell-compact" : ""}${hand ? " hand-shell" : ""}`}>
      {hand ? <HandScreen app={app} /> : <>
      <Header app={app} />
      <div className="game-notices">
        <OnlinePanels app={app} />
        <TradePanel app={app} />
      </div>
      {wide ? null : <ChatPanel app={app} />}
      <div className="game-columns">
        <div className="game-main">
          <div className="game-stage">
            <WorldView app={app} />
          </div>
          <Bars app={app} />
          <div className="game-notes">
            <LootBar player={game.player} fighting={app.inFight} lang={lang} onAction={runAction} />
            {portalOpen(game) && app.inVillage && !app.inFight ? <PortalBar minutes={portalMinutes(game)} dungeon={portalToDungeon(game)} lang={lang} onEnter={() => runAction({ type: "portal" })} /> : null}
            <CrawlBar onMenu={() => app.setShowCrawls(true)} openDoor={openDoor} friends={1 + Object.values(peers).filter((peer) => game.player.run?.group && peer.run === game.player.run.group).length} player={game.player} fighting={app.inFight} lang={lang} onEnter={(grade) => runAction({ type: "crawl_enter", grade })} onPutAway={() => runAction({ type: "crawl_put_away" })} onQuit={askToQuitCrawl} />
            <PierBar player={game.player} fighting={app.inFight} lang={lang} onAction={runAction} />
            <TrainBar player={game.player} fighting={app.inFight} lang={lang} onAction={runAction} />
            <ThingBar player={game.player} fighting={app.inFight} lang={lang} onAction={runAction} />
            <ToilBar player={game.player} lang={lang} onAction={runAction} />
            <RiddleBar player={game.player} fighting={app.inFight} lang={lang} onAction={runAction} />
            <GatherBar player={game.player} fighting={app.inFight} lang={lang} onStrike={() => runAction({ type: "strike" })} onStart={() => runAction({ type: "gather" })} onStop={() => runAction({ type: "stop_auto" })} />
          </div>
          <div className="corner-target">
            <SituationBar app={app} />
            <WorldTales app={app} />
            <AllyCard app={app} />
          </div>
          <div className="hotbar">
            {wide ? <ActionBar app={app} /> : null}
            <Controls app={app} />
            {wide ? null : <SpellPanel app={app} />}
          </div>
          {wide ? null : <VillageActions app={app} />}
        </div>
        <div className="game-side game-side-right">
          {wide ? (
            <div className="corner-map">
              <MiniMap game={game} peers={Object.values(peers)} lang={lang} onOpen={() => setShowMap(true)} />
              <FirstSteps player={game.player} lang={lang} onDone={() => runAction({ type: "first_step" })} onSkip={() => runAction({ type: "first_step", skip: true })} onOpen={(door) => app.openStep(door)} />
              <GoalCard player={game.player} quests={game.quests} lang={lang} onOpen={openJourney} onUse={(itemQuery) => runAction({ type: "use_item", itemQuery })} onFollow={(quest) => runAction({ type: "follow", quest, quiet: true })} />
              <HuntPanel player={game.player} lang={lang} />
            </div>
          ) : null}
          <div className="corner-talk">
            {wide ? <VillageActions app={app} /> : null}
            <VoicePanel app={app} />
            <LogPanel app={app} />
            {wide ? <ChatPanel app={app} /> : null}
          </div>
        </div>
        <div className={`game-side game-side-left${wide && !app.packOpen ? " is-shut" : ""}`} data-testid="pack">
          <GearPanel app={app} />
          <StatsPanel app={app} />
          <BagPanel app={app} />
        </div>
      </div>
      </>}
      {upright ? <TurnCard app={app} /> : null}
      <Windows app={app} />
      <WonderCard player={game.player} lang={lang} />
      <GrowthToast player={game.player} who={game.profileId} lang={lang} onOpen={(id) => { app.setSkillsFocus(id); app.openSkills(id ? "mastery" : "skills"); }} />
      {wide ? <ItemCard app={app} /> : null}
      {cloud.phase === "elsewhere" ? (
        <div className="map-overlay is-center account-elsewhere" data-testid="account-elsewhere">
          <div className="map-modal">
            <strong>{lang === "pt" ? "Sua conta foi aberta em outro aparelho" : "Your account was opened on another device"}</strong>
            <span className="muted">{lang === "pt" ? "Só um joga por vez, para um não apagar o progresso do outro." : "Only one plays at a time, so that one does not erase the progress of the other."}</span>
            <button type="button" className="btn btn-primary" data-testid="account-here" onClick={() => window.location.reload()}>
              {lang === "pt" ? "Continuar aqui" : "Continue here"}
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
