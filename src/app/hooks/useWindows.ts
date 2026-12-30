import type { StepDoor } from "../../game/player/firstSteps";
import { useCallback, useEffect } from "react";
import { markNewsSeen, newsSeen } from "../../game/content/news";
import { SERVICE_TAB, SHOPS, type Service } from "../../game/content/shops";
import { isWide } from "./useWide";
import type { NpcId } from "../../game/content/data";
import { saveMusicPreference } from "../../game/audio/music";
import { playUiSfx, unlockAudio } from "../../game/audio/sfx";
import type { SkillsTab } from "../../game/ui/SkillsWindow";
import { talkEntries } from "../../game/adventure/story";
import type { JourneyTab } from "../../game/types";
import type { State } from "./useGameState";
import type { Feedback } from "./useFeedback";

/** Opening and closing the windows over the map. */
export function useWindows(app: State & Feedback) {
  const {
    setJourneyNotice, setJourneyTab, setTalkNotice, setTalkTo, gameRef, langRef, openTalkRef, setMusicEnabledState,
    setSkillsNotice, setSkillsTab, speak, setShowMap, runActionRef, hudMinimizedRef, setHudMinimized, setHudContainer, bagOpenRef, setBagOpen,
  } = app;

  const openJourney = useCallback((tab: JourneyTab) => {
    setJourneyNotice("");
    setJourneyTab(tab);
  }, []);
  // What changed shows once to whoever already had a character, and stays in the menu.
  const { started } = app.game;
  useEffect(() => {
    if (!started || newsSeen()) return;
    markNewsSeen();
    if (gameRef.current.player.level > 1) openJourney("news");
  }, [started]);
  const openSkills = useCallback((tab: SkillsTab, notice = "") => {
    setSkillsNotice(notice);
    setSkillsTab(tab);
  }, []);
  /** Where a step of the tutorial is done. */
  const openStep = (door: StepDoor) => {
    if ("journey" in door) openJourney(door.journey);
    else if ("spells" in door) openSkills("spells");
    else if ("map" in door) setShowMap(true);
    else { app.setPackOpen(true); setHudContainer("bag"); bagOpenRef.current = true; setBagOpen(true); }
  };
  /** Whoever keeps a shop goes straight to business. */
  const openShop = (id: NpcId, service: Service) => {
    const tab = SERVICE_TAB[service];
    if (tab) openJourney(tab);
    else if (service === "spells") {
      openSkills("spells");
      // What only Elias sells is further down the page.
      window.setTimeout(() => document.getElementById("rare-spells")?.scrollIntoView({ block: "start" }), 80);
    }
    else if (service === "charts") setShowMap(true);
    else if (service === "heal") { setTalkTo(id); setTalkNotice(runActionRef.current({ type: "rest" })); }
    else if (service === "potions" || service === "looks") setTalkTo(id);
    else if (service === "depot") {
      hudMinimizedRef.current = false;
      setHudMinimized(false);
      setHudContainer("depot");
      bagOpenRef.current = true;
      setBagOpen(true);
      // On a computer the Depot is always in sight; a phone has to be told where to look.
      if (!isWide()) { setTalkTo(id); setTalkNotice(langRef.current === "pt" ? "O Depot está aberto no seu inventário." : "The Depot is open in your inventory."); }
    }
  };
  /** Opens the talk and says the most pressing thing the person has to say. */
  const openTalk = (id: NpcId): string => {
    setTalkNotice("");
    playUiSfx();
    const shop = SHOPS[id];
    // Work to offer or to receive goes first; the shop is one button away.
    const [first] = talkEntries(gameRef.current.player, id, langRef.current);
    if (shop && (!first || first.status === "active")) {
      openShop(id, shop.service);
      // Healing already says how it went.
      if (shop.service === "heal") return shop.says[langRef.current];
      speak(shop.says[langRef.current]);
      return shop.says[langRef.current];
    }
    setTalkTo(id);
    const text = first?.text ?? "";
    if (text) speak(text);
    return text;
  };
  openTalkRef.current = openTalk;
  const closeTalk = useCallback(() => setTalkTo(null), []);
  const switchMusic = useCallback((on: boolean) => {
    unlockAudio();
    setMusicEnabledState(on);
    saveMusicPreference(on);
  }, []);
  const closeJourney = useCallback(() => setJourneyTab(null), []);
  const closeSkills = useCallback(() => setSkillsTab(null), []);

  return {
    switchMusic,
    openJourney,
    openSkills,
    openTalk,
    openStep,
    openShop,
    closeJourney,
    closeTalk,
    closeSkills,
  };
}

export type Windows = ReturnType<typeof useWindows>;
