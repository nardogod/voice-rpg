import { useCallback, useState } from "react";
import { createHeldWalk } from "../../game/ui/heldWalk";
import { quickPotion } from "../../game/helpers";
import { PixSvg } from "../../game/art/pixelSvg";
import { unlockAudio } from "../../game/audio/sfx";
import { windowInTheWay } from "./useWide";
import type { Direction } from "../../game/types";
import { ARROW } from "../shared";
import type { State } from "./useGameState";
import type { Actions } from "./useActions";

/** Holding a direction down and walking by itself. */
export function useWalking(app: State & Actions) {
  const { runActionRef, gameRef, lang, autoWalkRef, autoWalkTimerRef, runAction } = app;

  runActionRef.current = runAction;

  const [heldWalk] = useState(() =>
    createHeldWalk((dir, repeat) => {
      if (repeat && windowInTheWay()) return false;
      runActionRef.current({ type: "move", dir, steps: 1, quiet: repeat });
      // A fight takes over the controls: from there on, one press is one step.
      return !gameRef.current.activeMonsterUid && !gameRef.current.player.dead;
    }),
  );
  const walkButton = (dir: Direction, pt: string, en: string) => (
    <button
      type="button"
      className="btn"
      aria-label={lang === "pt" ? pt : en}
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        unlockAudio();
        heldWalk.press(dir);
      }}
      onPointerUp={() => heldWalk.release(dir)}
      onPointerLeave={() => heldWalk.release(dir)}
      onPointerCancel={() => heldWalk.release(dir)}
      onContextMenu={(e) => e.preventDefault()}
      onClick={(e) => {
        // Pointers already walked; this is the keyboard or a screen reader.
        if (e.detail === 0) runAction({ type: "move", dir, steps: 1 });
      }}
    >
      <PixSvg pix={ARROW} className={`dpad-arrow is-${dir}`} />
    </button>
  );

  const drink = useCallback(
    (restores: "healHp" | "healMana") => runAction({ type: "use_item", itemQuery: quickPotion(gameRef.current.player, restores).item.name }),
    [runAction],
  );

  const stopAutoWalk = useCallback(() => {
    autoWalkRef.current = null;
    if (autoWalkTimerRef.current !== null) {
      window.clearTimeout(autoWalkTimerRef.current);
      autoWalkTimerRef.current = null;
    }
  }, []);

  const scheduleAutoWalkStep = useCallback(() => {
    if (autoWalkTimerRef.current !== null) {
      window.clearTimeout(autoWalkTimerRef.current);
    }
    autoWalkTimerRef.current = window.setTimeout(() => {
      autoWalkTimerRef.current = null;
      const walk = autoWalkRef.current;
      if (!walk) return;
      const before = gameRef.current;
      runActionRef.current({ type: "move", dir: walk.dir, steps: 1 });
      const after = gameRef.current;
      const moved = after.player.x !== before.player.x || after.player.y !== before.player.y;
      if (!moved || after.player.dead || after.activeMonsterUid) {
        stopAutoWalk();
        return;
      }
      if (walk.remaining !== null) {
        walk.remaining -= 1;
        if (walk.remaining <= 0) {
          stopAutoWalk();
          return;
        }
      }
      scheduleAutoWalkStep();
    }, 280);
  }, [stopAutoWalk]);

  return {
    stopAutoWalk,
    scheduleAutoWalkStep,
    heldWalk,
    drink,
    walkButton,
  };
}

export type Walking = ReturnType<typeof useWalking>;
