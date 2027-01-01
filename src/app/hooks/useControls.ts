import { handDeed } from "../deeds";
import { useEffect } from "react";
import { scene, setPicture } from "../look";
import { mouseSpot } from "../pointer";
import { renderDeep, renderWorld } from "../../game/art/render";
import { specials } from "../../game/battle/state";
import { barHand, barOf, keyName, spokenKit } from "../../game/player/hotbar";
import { choose, chosen, nextFriend } from "../../game/online/chosen";
import { npcNear } from "../../game/adventure/story";
import { WALK_KEYS } from "../shared";
import { covered, isTouch, isWide, windowInTheWay } from "./useWide";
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
      // F5 is a slot like the others: it must not reload the game in the middle of a fight. Ctrl+F5 still does.
      if (/^f\d+$/i.test(e.key) && barHand.press && barOf(gameRef.current.player).keys.includes(keyName(e) ?? "")) e.preventDefault();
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
        // The keys of the bar come first; the old letters still work when no slot has taken them.
        const { keys } = barOf(player);
        const pressed = keyName(e) ?? "";
        const slot = keys.includes(pressed) ? keys.indexOf(pressed) : keys.indexOf(pressed.replace("shift+", ""));
        if (slot >= 0 && barHand.press) { e.preventDefault(); return barHand.press(slot, true); }
        const rare = ["z", "x", "n"].indexOf(e.key.toLowerCase());
        const art = rare >= 0 ? specials(player)[rare] : spokenKit(player)[Number(e.key) - 1];
        if (art) return void runAction({ type: "art", id: art.id, at: mouseSpot() });
        const next = () => { e.preventDefault(); runAction({ type: "aim", next: true }); };
        const hotkeys: Record<string, () => void> = {
          tab: next,
          " ": () => { e.preventDefault(); runAction(player.dig ? { type: "strike" } : handDeed(gameRef.current) ?? { type: "aim", near: true }); },
          q: () => drink("healHp"),
          e: () => drink("healMana"),
          f: () => runAction({ type: "chase_mode" }),
          u: () => runAction({ type: "surge" }),
          y: () => { if (player.branch === "curse") runAction({ type: "veil" }); },
          g: () => runAction({ type: "guard_mode" }),
          t: () => runAction({ type: "use_item", itemQuery: "torch" }),
          // The same key closes the window it opened.
          // Friends: C goes from one to the next, R walks after the one chosen, Esc lets go.
          c: () => choose({ friend: nextFriend(partyRef.current.memberIds.filter((id) => id !== app.playerIdRef.current && peersRef.current[id]), chosen().friend) }),
          r: () => { const { friend, follow } = chosen(); choose({ follow: follow ? null : friend }); },
          escape: () => choose({ friend: null, follow: null }),
          v: () => app.setPackOpen((open) => !open),
          j: () => (journeyTab === "story" ? closeJourney() : openJourney("story")),
          l: () => {
            const npc = npcNear(player.x, player.y);
            if (npc) openTalkRef.current(npc.id);
          },
          b: () => (journeyTab === "bestiary" ? closeJourney() : openJourney("bestiary")),
          i: () => (journeyTab === "items" ? closeJourney() : openJourney("items")),
          m: () => setShowMap(true),
          h: () => app.setShowHunt(true),
          p: () => app.setShowCrawls((open) => !open),
          k: () => (skillsTab ? closeSkills() : openSkills("spells")),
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
    let [rafId, drawnAt] = [0, 0];

    const render = (now: number) => {
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext("2d");
        if (ctx) {
          const { world } = scene;
          if (world) {
            // A phone draws at a steady pace, and hardly at all behind a window that covers the game.
            const gap = Math.max(world.gap, isTouch() && covered() ? 240 : 0);
            if (gap > 0 && now - drawnAt < gap - 5) { rafId = requestAnimationFrame(render); return; }
            drawnAt = now;
            try {
              const next = renderDeep(world, ctx, gameRef.current, langRef.current, now, fxRef.current, combatFxRef.current, Object.values(peersRef.current), localSpeechRef.current, partyRef.current.memberIds);
              fxRef.current = next.fxList;
              combatFxRef.current = next.combatFx;
            } catch (error) {
              // Whatever goes wrong in the scene, the game goes on in the classic picture.
              console.error(error);
              setPicture("classic", false);
            }
            rafId = requestAnimationFrame(render);
            return;
          }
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
