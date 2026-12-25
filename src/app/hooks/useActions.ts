import { useCallback } from "react";
import { flushSync } from "react-dom";
import { playBattleStartSfx } from "../../game/audio/sfx";
import { findNpc } from "../../game/adventure/story";
import type { GameAction, GameState } from "../../game/types";
import type { NpcId } from "../../game/content/world";
import { type ActionApp, createContext } from "../actions/context";
import { performAction } from "../actions/perform";
import { goOn } from "../nextFoe";
import { tradeLockedMessage } from "../shared";

/** Runs one action of the player: the rules answer in actions/, and this shows and announces the result. */
export function useActions(app: ActionApp) {
  const { langRef, tradeRef, gameRef, setGame, setTalkTo, openTalkRef, autoAttackTimerRef, runActionRef } = app;
  const { speak, pushFx, pushFlash, pushCombatFx, presentLevelUp, publishMonsterChanges, scheduleCounterattack } = app;

  const runAction = useCallback(
    (action: GameAction): string => {
      const curLang = langRef.current;
      if (tradeRef.current?.myConfirmed) return tradeLockedMessage(curLang);
      let spoken = "";
      let bumped = null as NpcId | null;
      const prevMonsterUid = gameRef.current.activeMonsterUid;
      const monstersBefore = gameRef.current.monsters.map((monster) => ({ ...monster }));
      const sounds: (() => void)[] = [];

      flushSync(() => {
        setGame((prev: GameState) => {
          sounds.length = 0;
          const ctx = createContext(app, prev, curLang, (play) => sounds.push(play));
          const { state: next, line } = goOn(prev, performAction(ctx, action), curLang);
          spoken = [ctx.spoken, line].filter(Boolean).join(" ");
          bumped = ctx.bumped;
          gameRef.current = next;
          return next;
        });
      });

      for (const play of sounds) play();
      if (!prevMonsterUid && gameRef.current.activeMonsterUid) {
        playBattleStartSfx();
        setTalkTo(null);
      }
      if (bumped && !gameRef.current.activeMonsterUid) {
        const text = openTalkRef.current(bumped);
        const npc = findNpc(bumped);
        if (!spoken) return text || (curLang === "pt" ? npc?.namePt : npc?.name) || bumped;
      }

      if (spoken) speak(spoken);
      publishMonsterChanges(monstersBefore);

      const turn = gameRef.current.combatTurn;
      if (
        (action.type === "auto_attack" || action.type === "attack") &&
        turn?.autoAttack &&
        turn.actionsLeft > 0 &&
        !turn.waitingCounter &&
        gameRef.current.activeMonsterUid
      ) {
        if (autoAttackTimerRef.current !== null) window.clearTimeout(autoAttackTimerRef.current);
        autoAttackTimerRef.current = window.setTimeout(() => {
          autoAttackTimerRef.current = null;
          if (gameRef.current.combatTurn?.autoAttack && gameRef.current.activeMonsterUid) {
            runActionRef.current({ type: "attack" });
          }
        }, 60);
      }
      return spoken;
    },
    [pushFx, pushFlash, pushCombatFx, presentLevelUp, scheduleCounterattack, speak, publishMonsterChanges],
  );

  return { runAction };
}

export type Actions = ReturnType<typeof useActions>;
