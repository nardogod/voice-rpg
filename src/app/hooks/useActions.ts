import { useCallback } from "react";
import { flushSync } from "react-dom";
import { findNpc } from "../../game/adventure/story";
import type { GameAction, GameState } from "../../game/types";
import type { NpcId } from "../../game/content/world";
import { type ActionApp, createContext } from "../actions/context";
import { performAction } from "../actions/perform";
import { tradeLockedMessage } from "../shared";

/** Runs one action of the player: the rules answer in actions/, and this shows and announces the result. */
export function useActions(app: ActionApp) {
  const { langRef, tradeRef, gameRef, setGame, setTalkTo, openTalkRef, speak } = app;

  const runAction = useCallback(
    (action: GameAction): string => {
      const curLang = langRef.current;
      if (tradeRef.current?.myConfirmed) return tradeLockedMessage(curLang);
      let spoken = "";
      let bumped = null as NpcId | null;
      const prevMonsterUid = gameRef.current.activeMonsterUid;
      const sounds: (() => void)[] = [];

      flushSync(() => {
        setGame((prev: GameState) => {
          sounds.length = 0;
          const ctx = createContext(app, prev, curLang, (play) => sounds.push(play));
          const next = performAction(ctx, action);
          spoken = ctx.spoken;
          bumped = ctx.bumped;
          gameRef.current = next;
          return next;
        });
      });

      for (const play of sounds) play();
      if (!prevMonsterUid && gameRef.current.activeMonsterUid) setTalkTo(null);
      if (bumped && !gameRef.current.activeMonsterUid) {
        const text = openTalkRef.current(bumped);
        const npc = findNpc(bumped);
        if (!spoken) return text || (curLang === "pt" ? npc?.namePt : npc?.name) || bumped;
      }

      if (spoken) speak(spoken);
      return spoken;
    },
    [speak],
  );

  return { runAction };
}

export type Actions = ReturnType<typeof useActions>;
