import { fighting } from "../../game/battle/state";
import { useEffect } from "react";
import { playSkillUpSfx, playStepSfx } from "../../game/audio/sfx";
import { gatherOnce, nodeOf, unitMs } from "../../game/player/gathering";
import type { GameState, LogEntry } from "../../game/types";
import type { Feedback } from "./useFeedback";
import type { State } from "./useGameState";

/** Goes on working the spot, one unit at a time, until the spot is spent or something calls the player away. */
export function useGathering(app: State & Feedback) {
  const { game, gameRef, setGame, langRef, pushFx, speak } = app;
  const { dig } = game.player;
  const pace = dig ? unitMs(game.player, nodeOf(dig.node)) : 0;

  useEffect(() => {
    if (pace === 0) return;
    const timer = window.setInterval(() => {
      const { current } = gameRef;
      const { player } = current;
      if (!player.dig) return;
      const node = nodeOf(player.dig.node);
      const work = gatherOnce(player, fighting(current), langRef.current);
      const news = [...work.lines, ...(work.done ? [work.done] : [])];
      setGame((prev: GameState) => {
        let { logs, nextLogId } = prev;
        for (const text of news) logs = [{ id: nextLogId++, kind: "loot" as const, text } satisfies LogEntry, ...logs].slice(0, 30);
        const { dig: _dig, ...rest } = prev.player;
        const next: GameState = { ...prev, player: { ...rest, dig: work.player.dig, spent: work.player.spent, progress: work.player.progress }, logs, nextLogId };
        if (!next.player.dig) delete next.player.dig;
        gameRef.current = next;
        return next;
      });
      if (work.got > 0) {
        pushFx(node.x, node.y, `+${work.got}`, "#7be08a");
        playStepSfx();
      }
      if (work.lines.length > 0) playSkillUpSfx();
      if (news.length > 0) speak(news.join(" "));
    }, pace);
    return () => window.clearInterval(timer);
  }, [pace]);
}
