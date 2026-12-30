import { useEffect } from "react";
import { playWorkSfx } from "../../game/audio/artSfx";
import { playSkillUpSfx } from "../../game/audio/sfx";
import { show3d } from "../../game/battle/stage";
import { fighting } from "../../game/battle/state";
import { nextLevel } from "../../game/player/nextLevel";
import { SKILL_LABELS } from "../../game/player/skills";
import { TRAIN_AWAY_MS, TRAIN_BEAT, dummyNear, settleTraining, spanText } from "../../game/player/training";
import type { GameState } from "../../game/types";
import type { Feedback } from "./useFeedback";
import type { State } from "./useGameState";

/** The count is written this often; a level gained is written at once. */
const WRITE_MS = 15_000;
/** Away for longer than this, one is told what came of it. */
const AWAY_MS = 90_000;

/** Goes on striking the straw man, and counts what was learnt while the game was closed. */
export function useTraining(app: State & Feedback) {
  const { game, gameRef, setGame, langRef, pushFx, speak, notify } = app;
  const { train } = game.player.progress;
  const busy = train !== undefined && game.started;

  useEffect(() => {
    if (!busy) return;
    const look = () => {
      const { current } = gameRef;
      const { player } = current;
      const now = Date.now();
      const { train: work } = player.progress;
      if (!work) return;
      const lang = langRef.current;
      const seen = settleTraining(player, lang, now);
      const over = seen.ended || fighting(current) || Boolean(current.hunt || player.run || player.progress.toil);
      const long = now - work.at > AWAY_MS;
      if (over || seen.to > seen.from || now - work.at >= WRITE_MS) {
        const pt = lang === "pt";
        const name = SKILL_LABELS[work.skill][lang];
        const news = long
          ? [`${pt ? `Você treinou ${name} por ${spanText(seen.ms)}` : `You trained ${name} for ${spanText(seen.ms)}`}: ${seen.to > seen.from ? `${seen.from} → ${seen.to}` : pt ? `ainda no ${seen.to}` : `still at ${seen.to}`}.${now - work.at > TRAIN_AWAY_MS ? (pt ? " Longe do jogo, o treino vale por até 12 horas." : " Away from the game it counts for up to 12 hours.") : ""}`]
          : seen.messages;
        setGame((prev: GameState) => {
          // Counted again on what is true now, so that a blow or a spell in between is not lost.
          const done = settleTraining(prev.player, lang, now);
          let { player: after } = done;
          if (over && after.progress.train) { const { train: _over, ...progress } = after.progress; after = { ...after, progress }; }
          let { logs, nextLogId } = prev;
          for (const text of news) logs = [{ id: nextLogId++, kind: "narrator" as const, text }, ...logs].slice(0, 40);
          const next: GameState = { ...prev, player: after, logs, nextLogId };
          gameRef.current = next;
          return next;
        });
        if (seen.to > seen.from) playSkillUpSfx();
        if (long) notify(news.join(" ")); else if (news.length > 0) speak(news.join(" "));
      }
      if (over || document.hidden) return;
      const dummy = dummyNear(player);
      if (!dummy) return;
      const from = { x: player.x, y: player.y };
      const { skill } = work;
      if (skill === "magic" || skill === "distance") {
        const color = skill === "magic" ? "#9a8aff" : "#ffe9b0";
        const element = skill === "magic" ? "energy" : "physical";
        show3d([{ kind: "swing", to: dummy }, { kind: "bolt", from, to: dummy, element, color, ms: 160 }]);
        window.setTimeout(() => show3d([{ kind: "burst", ...dummy, element, color, size: 0.6 }]), 160);
      } else show3d([{ kind: "work", ...dummy, trade: "straw", color: "#e4c878" }]);
      playWorkSfx("woodcutting");
      const [worth] = nextLevel(player, skill, lang);
      if (worth && worth.id !== "share" && worth.id !== "block") pushFx(dummy.x, dummy.y, worth.now, "#ffe9b0");
    };
    look();
    const timer = window.setInterval(look, TRAIN_BEAT);
    return () => window.clearInterval(timer);
  }, [busy, train?.skill, train?.x, train?.y]);
}
