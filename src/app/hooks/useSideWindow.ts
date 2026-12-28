import { useEffect, useRef } from "react";
import type { App } from "../useGame";
import { isWide } from "./useWide";

/** On a computer the windows share the left side: opening one closes the one that was there. */
export function useSideWindow(app: App): void {
  const { journeyTab, skillsTab, talkTo, showHunt, showCrawls, setShowCrawls, showAccount, closeJourney, closeSkills, closeTalk, setShowHunt, setShowAccount } = app;
  const open: Record<string, boolean> = { journey: Boolean(journeyTab), skills: Boolean(skillsTab), talk: Boolean(talkTo), hunt: showHunt, crawls: showCrawls, account: showAccount };
  const close: Record<string, () => void> = { journey: closeJourney, skills: closeSkills, talk: closeTalk, hunt: () => setShowHunt(false), crawls: () => setShowCrawls(false), account: () => setShowAccount(false) };
  const before = useRef(open);

  useEffect(() => {
    const fresh = Object.keys(open).find((id) => open[id] && !before.current[id]);
    before.current = open;
    if (fresh && isWide()) for (const id of Object.keys(open)) if (id !== fresh && open[id]) close[id]();
  });

  useEffect(() => {
    // Journey, skills and talk already listen to Esc by themselves.
    if (!showHunt && !showCrawls && !showAccount) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setShowHunt(false);
      setShowCrawls(false);
      setShowAccount(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [showHunt, showCrawls, showAccount]);
}
