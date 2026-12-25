import { addPiece } from "../../game/adventure/explore";
import { gainXp } from "../../game/adventure/story";
import { showWork } from "../../game/battle/stage";
import { LINES, LINE_IDS } from "../../game/content/tiers";
import { MATERIALS } from "../../game/player/progress";
import { fighting } from "../../game/battle/state";
import { useEffect } from "react";
import { playWorkSfx } from "../../game/audio/artSfx";
import { playSkillUpSfx } from "../../game/audio/sfx";
import { gatherOnce, nodeOf, unitMs } from "../../game/player/gathering";
import type { GameState, LogEntry } from "../../game/types";
import type { Feedback } from "./useFeedback";
import type { State } from "./useGameState";

/** Goes on working the spot, one unit at a time, until the spot is spent or something calls the player away. */
export function useGathering(app: State & Feedback) {
  const { game, gameRef, setGame, langRef, pushFx, presentLevelUp, speak } = app;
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
      let after = work.player;
      if (work.find === "piece") { const piece = addPiece(after, Math.random, langRef.current); after = piece.player; news.push(piece.line); }
      else if (work.find) { const { materials } = after.progress; after = { ...after, progress: { ...after.progress, materials: { ...materials, [work.find]: (materials[work.find] ?? 0) + 1 } } }; news.push(`${langRef.current === "pt" ? "Achado" : "A find"}: 1 ${MATERIALS[work.find][langRef.current === "pt" ? "namePt" : "name"]}!`); }
      if (work.got > 0) {
        // Every unit is worth a little for the character too: one can grow without ever drawing a blade.
        const grown = gainXp(after, Math.max(1, Math.round((node.needs / 4 + 2) * work.got)), langRef.current);
        if (grown.player.level > after.level) presentLevelUp(grown.player, after.level, grown.player.level, langRef.current);
        after = grown.player;
        showWork({ kind: "work", x: node.x, y: node.y, trade: node.trade, color: LINES[LINE_IDS.find((line) => LINES[line].trade === node.trade)!].raw.find((entry) => entry.id === node.material)!.palette.accent, last: work.done !== null });
      }
      setGame((prev: GameState) => {
        let { logs, nextLogId } = prev;
        for (const text of news) logs = [{ id: nextLogId++, kind: "loot" as const, text } satisfies LogEntry, ...logs].slice(0, 30);
        const { dig: _dig, ...rest } = prev.player;
        const { level, xp, nextXp, maxHp, maxMana } = after;
        const next: GameState = { ...prev, player: { ...rest, level, xp, nextXp, maxHp, maxMana, dig: after.dig, spent: after.spent, progress: after.progress }, logs, nextLogId };
        if (!next.player.dig) delete next.player.dig;
        gameRef.current = next;
        return next;
      });
      if (work.got > 0) {
        pushFx(node.x, node.y, `+${work.got}`, "#7be08a");
        playWorkSfx(node.trade, false, work.done !== null);
      }
      if (work.lines.length > 0) playSkillUpSfx();
      if (news.length > 0) speak(news.join(" "));
    }, pace);
    return () => window.clearInterval(timer);
  }, [pace]);

  // Between one unit and the next the tool keeps coming down.
  useEffect(() => {
    if (pace === 0) return;
    const timer = window.setInterval(() => {
      const { dig: at } = gameRef.current.player;
      if (!at) return;
      const node = nodeOf(at.node);
      const pale = LINES[LINE_IDS.find((line) => LINES[line].trade === node.trade)!].raw.find((entry) => entry.id === node.material)!.palette.accent;
      showWork({ kind: "work", x: node.x, y: node.y, trade: node.trade, color: pale });
      playWorkSfx(node.trade);
    }, beatOf(pace));
    return () => window.clearInterval(timer);
  }, [pace]);
}

/** Three blows for each unit, and never faster than an arm. */
const beatOf = (pace: number): number => Math.max(520, Math.round(pace / 3));
