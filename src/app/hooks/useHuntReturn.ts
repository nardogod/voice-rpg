import { useEffect, useRef } from "react";
import { huntIsOver } from "../../game/adventure/dungeons";
import type { App } from "../useGame";
import { windowInTheWay } from "./useWide";

/** Away from the page for this long counts as having left it. A phone seldom closes one: it only puts it aside. */
const LEFT = 60_000;
/**
 * Whoever comes back finds the report open: when the game opens with the character out, when the page is taken up
 * again, and when the journey ends. Once each time: closed, it stays closed.
 */
export function useHuntReturn(app: App): void {
  const { game, nowMs, showHunt, setShowHunt, setNowMs } = app;
  const { hunt, started } = game;
  const told = useRef("");
  const over = hunt ? huntIsOver(hunt, nowMs) : false;
  useEffect(() => {
    if (!started || !hunt) return;
    const key = `${hunt.id}${over}`;
    if (told.current === key) return;
    // Sent a moment ago, from this very page: the window is there already.
    if (showHunt || (!over && Date.now() - hunt.startedAt < LEFT)) { told.current = key; return; }
    if (windowInTheWay()) return;
    told.current = key;
    setShowHunt(true);
  }, [started, hunt, over, showHunt, nowMs, setShowHunt]);
  useEffect(() => {
    let since = 0;
    const turn = () => {
      if (document.hidden) { since = Date.now(); return; }
      setNowMs(Date.now());
      if (since > 0 && Date.now() - since > LEFT) told.current = "";
    };
    document.addEventListener("visibilitychange", turn);
    return () => document.removeEventListener("visibilitychange", turn);
  }, [setNowMs]);
}
