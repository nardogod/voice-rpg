import { wayToQuest } from "../../game/adventure/guide";
import { SHOPS } from "../../game/content/shops";
import type { ChangeEvent } from "react";
import { claimHunt, startHunt } from "../../game/adventure/dungeons";
import { CrawlMenu } from "../../game/ui/CrawlMenu";
import { DungeonWindow } from "../../game/ui/DungeonWindow";
import { JourneyModal } from "../../game/ui/Journey";
import { normalizeWorldSlug } from "../../game/online/multiplayer";
import { PixelText } from "../../game/art/pixelSvg";
import { SkillsWindow } from "../../game/ui/SkillsWindow";
import { tryLearnSpell } from "../../game/player/spells";
import { TalkWindow } from "../../game/ui/TalkWindow";
import { taleDue } from "../../game/adventure/lore";
import { TaleWindow } from "../../game/ui/TaleWindow";
import { WorldMap } from "../../game/ui/WorldMap";
import { GroupChest } from "../../game/ui/GroupChest";
import { useSideWindow } from "../hooks/useSideWindow";
import { useHuntReturn } from "../hooks/useHuntReturn";
import type { App } from "../useGame";
import { AccountWindow } from "./AccountWindow";

/** Windows over the map. */
export function Windows({ app }: { app: App }) {
  const {
    journeyTab, lang, game, journeyNotice, setJourneyNotice, talkTo, talkNotice, setTalkNotice, showMap, setShowMap,
    showWorldPicker, setShowWorldPicker, worldDraft, setWorldDraft, setWorldId, skillsTab, skillsNotice, gameRef,
    setGame, setSkillsNotice, showHunt, nowMs, setShowHunt, setNowMs, inVillage, openJourney, closeJourney, closeTalk, walkTo,
    openSkills, closeSkills, runAction, speak,
  } = app;
  useSideWindow(app);
  useHuntReturn(app);

  const tale = game.started && !game.activeMonsterUid ? taleDue(game.player) : null;

  return (
    <>
      {tale && !talkTo ? <TaleWindow key={tale.id} tale={tale} player={game.player} lang={lang} onSpeak={speak} onClose={() => runAction({ type: "tale_seen", id: tale.id })} /> : null}
      {journeyTab ? (
        <JourneyModal
          tab={journeyTab}
          lang={lang}
          player={game.player}
          quests={game.quests}
          inVillage={inVillage}
          notice={journeyNotice}
          onTab={openJourney}
          onClose={closeJourney}
          onAction={(action) => setJourneyNotice(runAction(action))}
          onHunt={() => { const way = wayToQuest(game.player, game.monsters); if (way && walkTo(way.target.x, way.target.y)) closeJourney(); else setJourneyNotice(lang === "pt" ? "Não há caminho até lá agora. Saia da luta ou da masmorra e tente de novo." : "There is no way there now. Leave the fight or the dungeon and try again."); }}
        />
      ) : null}
      {talkTo ? (
        <TalkWindow
          npcId={talkTo}
          lang={lang}
          player={game.player}
          notice={talkNotice}
          onAction={(action) => setTalkNotice(runAction(action))}
          onClose={closeTalk}
          onShop={() => { closeTalk(); const { service } = SHOPS[talkTo]!; if (service === "potions") app.openJourney("craft"); else app.openShop(talkTo, service); }}
        />
      ) : null}
      {showMap ? <WorldMap game={game} lang={lang} onAction={runAction} onWalk={(x, y) => { if (walkTo(x, y)) setShowMap(false); }} onVia={(to) => { runAction({ type: "via", to }); setShowMap(false); }} onClose={() => setShowMap(false)} /> : null}
      {showWorldPicker && (
        <div className="map-overlay">
          <div className="map-modal">
            <div className="map-head">
              <PixelText text={lang === "pt" ? "Mundo / Sala" : "World / Room"} />
              <button type="button" className="btn btn-compact" onClick={() => setShowWorldPicker(false)}>
                {lang === "pt" ? "Fechar" : "Close"}
              </button>
            </div>
            <label className="account-field">
              {lang === "pt" ? "Nome do mundo" : "World name"}
              <input
                className="cmd-input"
                data-testid="mmo-world-input"
                value={worldDraft}
                onChange={(e: ChangeEvent<HTMLInputElement>) => setWorldDraft(e.target.value)}
              />
            </label>
            <button
              type="button"
              className="btn btn-primary"
              data-testid="mmo-world-join"
              onClick={() => {
                const next = normalizeWorldSlug(worldDraft);
                setWorldId(next);
                setShowWorldPicker(false);
                const url = new URL(window.location.href);
                url.searchParams.set("mundo", next);
                window.history.replaceState({}, "", url);
              }}
            >
              {lang === "pt" ? "Entrar neste mundo" : "Join this world"}
            </button>
          </div>
        </div>
      )}
      <AccountWindow app={app} />
      <GroupChest player={game.player} lang={lang} now={nowMs} onRoll={(want, index, all) => runAction({ type: "roll", want, index, all })} />
      {skillsTab ? (
        <SkillsWindow
          focus={app.skillsFocus}
          tab={skillsTab}
          lang={lang}
          player={game.player}
          inVillage={inVillage}
          notice={skillsNotice}
          onTab={openSkills}
          onClose={closeSkills}
          onWear={(slot, tier, pick) => setSkillsNotice(runAction({ type: "choose_wear", slot, tier, pick }))}
          onPerk={(mastery, tier, pick) => setSkillsNotice(runAction({ type: "choose_perk", mastery, tier, pick }))}
          onAwaken={(level, pick) => setSkillsNotice(runAction({ type: "awaken", level, pick }))}
          onTraits={(traits) => setSkillsNotice(runAction({ type: "traits", traits }))}
          fighting={Object.keys(game.battle?.foes ?? {}).length > 0}
          onArts={(picks) => setSkillsNotice(runAction({ type: "set_arts", picks }))}
          onSpecial={(id, how) => setSkillsNotice(runAction({ type: `special_${how}`, id }))}
          onEvolve={(kind) => setSkillsNotice(runAction({ type: "evolve", kind }))}
          onRead={(itemQuery) => setSkillsNotice(runAction({ type: "use_item", itemQuery }))}
          onLearn={(spell) => {
            const result = tryLearnSpell(gameRef.current, spell.id, lang);
            gameRef.current = result.state;
            setGame(result.state);
            setSkillsNotice(result.message);
            speak(result.message);
          }}
        />
      ) : null}
      {app.showCrawls ? (
        <CrawlMenu
          game={game}
          lang={lang}
          openDoor={app.openDoor}
          party={Math.max(1, app.party.memberIds.length)}
          onClose={() => app.setShowCrawls(false)}
          onMap={() => { app.setShowCrawls(false); setShowMap(true); }}
          onAfk={() => { app.setShowCrawls(false); setShowHunt(true); }}
          onEnter={(keyId, grade) => {
            const said = runAction({ type: "crawl_enter", keyId, grade });
            if (gameRef.current.player.run) app.setShowCrawls(false);
            return said;
          }}
        />
      ) : null}
      {showHunt && (
        <DungeonWindow
          game={game}
          lang={lang}
          nowMs={nowMs}
          onClose={() => setShowHunt(false)}
          onGather={() => { setShowHunt(false); openJourney("gather"); }}
          onStart={(id, style, trip) => {
            const started = startHunt(gameRef.current, id, style, lang, Date.now(), trip);
            gameRef.current = started.state;
            setGame(started.state);
            setNowMs(Date.now());
            speak(started.message);
            return started.message;
          }}
          onClaim={() => {
            const claimed = claimHunt(gameRef.current, lang);
            gameRef.current = claimed.state;
            setGame(claimed.state);
            speak(claimed.message);
          }}
        />
      )}
    </>
  );
}
