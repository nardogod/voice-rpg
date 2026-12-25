import { useEffect } from "react";
import { STARTER_SPELL } from "../../game/content/data";
import { renderWorld } from "../../game/art/render";
import { bookOf } from "../../game/combat/paths";
import { SPELL_KEYS } from "../../game/ui/SpellBar";
import { hasLearnedSpell } from "../../game/player/spells";
import { npcNear } from "../../game/adventure/story";
import { WALK_KEYS } from "../shared";
import { isWide, windowInTheWay } from "./useWide";
import type { State } from "./useGameState";
import type { Actions } from "./useActions";
import type { Walking } from "./useWalking";
import type { Windows } from "./useWindows";

/** Keyboard and the drawing loop. */
export function useControls(app: State & Actions & Walking & Windows) {
  const {
    game, gameRef, openTalkRef, setShowMap, canvasRef, langRef, flashRef, fxRef, combatFxRef, peersRef, localSpeechRef,
    partyRef, heldWalk, drink, runAction, openJourney, closeJourney, journeyTab, skillsTab, closeSkills, openSkills,
  } = app;

  useEffect(() => {
    if (!game.started) return;
    const onKey = (e: globalThis.KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || e.ctrlKey || e.metaKey || e.altKey) return;
      if (windowInTheWay() && document.querySelector(".journey-overlay")) return;
      if (e.key === "Enter" && tag !== "BUTTON" && isWide() && !windowInTheWay()) {
        e.preventDefault();
        document.getElementById("command")?.focus();
        return;
      }
      const dir = WALK_KEYS[e.key.toLowerCase()];
      if (dir) {
        e.preventDefault();
        if (!e.repeat) heldWalk.press(dir);
      } else if (!e.repeat && !windowInTheWay()) {
        const { player } = gameRef.current;
        const spell = bookOf(player)[SPELL_KEYS.indexOf(e.key.toLowerCase())];
        if (spell) {
          if (hasLearnedSpell(player, spell.id)) runAction({ type: "spell", spell });
          return;
        }
        const hotkeys: Record<string, () => void> = {
          "1": () => runAction({ type: "attack" }),
          "2": () => runAction({ type: "spell", spell: STARTER_SPELL }),
          "5": () => drink("healHp"),
          "6": () => drink("healMana"),
          "7": () => runAction({ type: "flee" }),
          "8": () => runAction({ type: "use_item", itemQuery: "torch" }),
          // The same key closes the window it opened.
          j: () => (journeyTab === "story" ? closeJourney() : openJourney("story")),
          l: () => {
            const npc = npcNear(player.x, player.y);
            if (npc) openTalkRef.current(npc.id);
          },
          b: () => (journeyTab === "bestiary" ? closeJourney() : openJourney("bestiary")),
          i: () => (journeyTab === "items" ? closeJourney() : openJourney("items")),
          m: () => setShowMap(true),
          k: () => (skillsTab ? closeSkills() : openSkills("skills")),
        };
        hotkeys[e.key.toLowerCase()]?.();
      }
    };
    const onKeyUp = (e: globalThis.KeyboardEvent) => {
      const dir = WALK_KEYS[e.key.toLowerCase()];
      if (dir) heldWalk.release(dir);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", heldWalk.stop);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", heldWalk.stop);
    };
  }, [game.started, heldWalk, journeyTab, skillsTab, openJourney, runAction]);
  useEffect(() => heldWalk.stop, [heldWalk]);

  useEffect(() => {
    if (!game.started) return;
    let rafId = 0;

    const render = (now: number) => {
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext("2d");
        if (ctx) {
          const next = renderWorld(
            ctx,
            gameRef.current,
            langRef.current,
            now,
            flashRef.current,
            fxRef.current,
            combatFxRef.current,
            Object.values(peersRef.current),
            localSpeechRef.current,
            partyRef.current.memberIds,
          );
          flashRef.current = next.flashes;
          fxRef.current = next.fxList;
          combatFxRef.current = next.combatFx;
        }
      }
      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [game.started]);
}
