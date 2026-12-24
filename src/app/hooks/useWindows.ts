import { useCallback, useEffect } from "react";
import { markNewsSeen, newsSeen } from "../../game/content/news";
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
    setSkillsNotice, setSkillsTab, speak,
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
  /** Opens the talk and says the most pressing thing the person has to say. */
  const openTalk = (id: NpcId): string => {
    setTalkNotice("");
    setTalkTo(id);
    const text = talkEntries(gameRef.current.player, id, langRef.current)[0]?.text ?? "";
    playUiSfx();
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
  const openSkills = useCallback((tab: SkillsTab, notice = "") => {
    setSkillsNotice(notice);
    setSkillsTab(tab);
  }, []);
  const closeSkills = useCallback(() => setSkillsTab(null), []);

  return {
    switchMusic,
    openJourney,
    openSkills,
    openTalk,
    closeJourney,
    closeTalk,
    closeSkills,
  };
}

export type Windows = ReturnType<typeof useWindows>;
