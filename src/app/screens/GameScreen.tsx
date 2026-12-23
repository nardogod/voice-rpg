import { GatherBar } from "../../game/ui/GatherBar";
import { CrawlBar } from "../../game/ui/CrawlBar";
import type { App } from "../useGame";
import { Header } from "./Header";
import { OnlinePanels } from "./OnlinePanels";
import { TradePanel } from "./TradePanel";
import { ChatPanel } from "./ChatPanel";
import { WorldView } from "./WorldView";
import { Bars } from "./Bars";
import { SituationBar } from "./SituationBar";
import { Controls } from "./Controls";
import { SpellPanel } from "./SpellPanel";
import { VillageActions } from "./VillageActions";
import { VoicePanel } from "./VoicePanel";
import { LogPanel } from "./LogPanel";
import { GearPanel } from "./GearPanel";
import { StatsPanel } from "./StatsPanel";
import { BagPanel } from "./BagPanel";
import { Windows } from "./Windows";

/** The whole game screen, put together from its panels. */
export function GameScreen({ app }: { app: App }) {
  const { openDoor, peers, hudMinimized, voiceMinimized, game, lang, activeMonster, runAction, askToQuitCrawl } = app;

  return (
    <div className={`app-shell game-shell${hudMinimized && voiceMinimized ? " app-shell-compact" : ""}`}>
      <Header app={app} />
      <OnlinePanels app={app} />
      <TradePanel app={app} />
      <ChatPanel app={app} />
      <div className="game-columns">
        <div className="game-main">
          <WorldView app={app} />
          <Bars app={app} />
          <CrawlBar openDoor={openDoor} friends={1 + Object.values(peers).filter((peer) => game.player.run?.group && peer.run === game.player.run.group).length} player={game.player} fighting={Boolean(activeMonster)} lang={lang} onEnter={() => runAction({ type: "crawl_enter" })} onQuit={askToQuitCrawl} />
          <GatherBar player={game.player} fighting={Boolean(activeMonster)} lang={lang} onStart={() => runAction({ type: "gather" })} onStop={() => runAction({ type: "stop_auto" })} />
          <SituationBar app={app} />
          <Controls app={app} />
          <SpellPanel app={app} />
          <VillageActions app={app} />
        </div>
        <div className="game-side game-side-right">
          <VoicePanel app={app} />
          <LogPanel app={app} />
        </div>
        <div className="game-side game-side-left">
          <GearPanel app={app} />
          <StatsPanel app={app} />
          <BagPanel app={app} />
        </div>
      </div>
      <Windows app={app} />
    </div>
  );
}
