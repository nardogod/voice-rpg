import { useCallback, useEffect } from "react";
import { IDLE_TURN_MS, tickCooldowns } from "../../game/combat/vocations";
import { secondsLeft } from "../../game/adventure/crawl";
import { MONSTERS } from "../../game/content/data";
import { getZoneAt } from "../../game/helpers";
import { saveOnlinePreference } from "../../game/online/multiplayer";
import { playMusic, setMusicEnabled, setMusicQuiet, trackFor } from "../../game/audio/music";
import { fadeOverheal, OVERHEAL_FADE_IDLE } from "../../game/combat/overheal";
import { setSfxEnabled, unlockAudio } from "../../game/audio/sfx";
import { saveGameProgress, saveHudMinimized, saveVoiceMinimized } from "../../game/player/storage";
import type { GameState } from "../../game/types";
import { restMonsters, WANDER_TICK_MS, wanderMonsters } from "../../game/combat/wander";
import { REST_TICKS } from "../shared";
import type { State } from "./useGameState";

/** What runs by itself: saving, music, resting, wandering monsters and clocks. */
export function useGameLoop(app: State) {
  const {
    silenceTimerRef, userStoppedMicRef, restartTimerRef, counterTimerRef, monsterActionTimerRef, autoWalkTimerRef, autoAttackTimerRef,
    respawnTimersRef, ttsFallbackRef, recognitionRef, gameRef, game, langRef, lang, setMicNote, showMapRef, showMap,
    bagOpenRef, bagOpen, hudMinimizedRef, hudMinimized, voiceMinimizedRef, voiceMinimized, lastSavedRef,
    heldMonstersRef, setGame, peersRef, worldIdRef, worldId, onlineEnabledRef, onlineEnabled, peers, setNowMs,
    runActionRef, sfxEnabled, musicEnabled, listening,
  } = app;

  const clearSilenceTimer = useCallback(() => {
    if (silenceTimerRef.current !== null) {
      window.clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
  }, []);

  const clearRestartTimer = useCallback(() => {
    if (restartTimerRef.current !== null) {
      window.clearTimeout(restartTimerRef.current);
      restartTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      if (counterTimerRef.current !== null) {
        window.clearTimeout(counterTimerRef.current);
      }
      if (monsterActionTimerRef.current !== null) {
        window.clearTimeout(monsterActionTimerRef.current);
      }
      if (autoWalkTimerRef.current !== null) {
        window.clearTimeout(autoWalkTimerRef.current);
      }
      if (autoAttackTimerRef.current !== null) {
        window.clearTimeout(autoAttackTimerRef.current);
      }
      for (const timerId of respawnTimersRef.current) {
        window.clearTimeout(timerId);
      }
      respawnTimersRef.current = [];
      if (silenceTimerRef.current !== null) {
        window.clearTimeout(silenceTimerRef.current);
      }
      if (restartTimerRef.current !== null) {
        window.clearTimeout(restartTimerRef.current);
      }
      if (ttsFallbackRef.current !== null) {
        window.clearTimeout(ttsFallbackRef.current);
      }
      // Or it would start listening again by itself when it hears the end.
      userStoppedMicRef.current = true;
      recognitionRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    gameRef.current = game;
  }, [game]);

  useEffect(() => {
    langRef.current = lang;
    setMicNote("");
  }, [lang]);

  useEffect(() => {
    showMapRef.current = showMap;
  }, [showMap]);

  useEffect(() => {
    bagOpenRef.current = bagOpen;
  }, [bagOpen]);

  useEffect(() => {
    hudMinimizedRef.current = hudMinimized;
    saveHudMinimized(hudMinimized);
  }, [hudMinimized]);

  useEffect(() => {
    voiceMinimizedRef.current = voiceMinimized;
    saveVoiceMinimized(voiceMinimized);
  }, [voiceMinimized]);

  useEffect(() => {
    // Monsters stroll all the time and are not part of the save.
    const { monsters: _monsters, ...saved } = game;
    const last = lastSavedRef.current;
    if (last && (Object.keys(saved) as (keyof typeof saved)[]).every((key) => last[key] === saved[key])) return;
    lastSavedRef.current = game;
    saveGameProgress(game);
  }, [game]);

  useEffect(() => {
    if (!game.started) return;
    let ticks = 0;
    const timer = window.setInterval(() => {
      if (document.hidden) return;
      ticks += 1;
      const now = Date.now();
      for (const [uid, until] of heldMonstersRef.current) if (until < now) heldMonstersRef.current.delete(uid);
      setGame((prev) => {
        // The ones an area spell brought into the fight neither rest nor stroll.
        const held = new Set([...heldMonstersRef.current.keys(), ...(prev.roused ?? [])]);
        if (prev.activeMonsterUid) held.add(prev.activeMonsterUid);
        const others = Object.values(peersRef.current);
        const rested = ticks % REST_TICKS === 0 ? restMonsters(prev.monsters, held) : prev.monsters;
        const monsters = wanderMonsters(rested, { now, player: prev.player, others, held });
        const { player } = prev;
        const resting = ticks % REST_TICKS === 0 && !prev.activeMonsterUid && !player.dead && (player.hp < player.maxHp || player.mana < player.maxMana);
        if (monsters === prev.monsters && !resting) return prev;
        const next: GameState = {
          ...prev,
          monsters,
          player: resting
            ? {
                ...player,
                hp: Math.min(player.maxHp, player.hp + 1 + Math.floor(player.level / 4)),
                mana: Math.min(player.maxMana, player.mana + 1 + Math.floor(player.level / 4)),
              }
            : player,
        };
        gameRef.current = next;
        return next;
      });
    }, WANDER_TICK_MS);
    return () => window.clearInterval(timer);
  }, [game.started]);

  useEffect(() => {
    worldIdRef.current = worldId;
  }, [worldId]);

  useEffect(() => {
    onlineEnabledRef.current = onlineEnabled;
    saveOnlinePreference(onlineEnabled);
  }, [onlineEnabled]);

  useEffect(() => {
    peersRef.current = peers;
  }, [peers]);

  // The dungeon door: a countdown on the screen, and then it shuts.
  const doorOpen = Boolean(game.player.run && !game.player.run.sealed);
  useEffect(() => {
    if (!doorOpen) return;
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
      if (secondsLeft(gameRef.current.player, Date.now()) === 0) runActionRef.current({ type: "crawl_seal" });
    }, 250);
    return () => window.clearInterval(timer);
  }, [doorOpen]);

  // Grey life drains by itself while nobody is fighting; in a fight it drains by rounds.
  const fading = Boolean(game.player.overheal) && !game.activeMonsterUid;
  useEffect(() => {
    if (!fading) return;
    const timer = window.setInterval(() => {
      setGame((prev) => {
        if (prev.activeMonsterUid || !prev.player.overheal) return prev;
        const next = { ...prev, player: fadeOverheal(prev.player, OVERHEAL_FADE_IDLE) };
        gameRef.current = next;
        return next;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [fading]);

  // Spells go on recharging between fights, one turn at a time.
  const recharging = game.started && !game.activeMonsterUid && Object.keys(game.effects.cooldowns).length > 0;
  useEffect(() => {
    if (!recharging) return;
    const timer = window.setInterval(() => {
      setGame((prev) => {
        if (prev.activeMonsterUid) return prev;
        const next = { ...prev, effects: { ...prev.effects, cooldowns: tickCooldowns(prev.effects.cooldowns) } };
        gameRef.current = next;
        return next;
      });
    }, IDLE_TURN_MS);
    return () => window.clearInterval(timer);
  }, [recharging]);

  useEffect(() => {
    if (!game.hunt) return;
    const timer = window.setInterval(() => setNowMs(Date.now()), 500);
    return () => window.clearInterval(timer);
  }, [game.hunt]);

  useEffect(() => {
    setSfxEnabled(sfxEnabled);
  }, [sfxEnabled]);

  const facingBoss = Boolean(MONSTERS[game.monsters.find((monster) => monster.uid === game.activeMonsterUid)?.templateId ?? ""]?.boss);
  const musicTrack = game.started ? trackFor(getZoneAt(game.player.x, game.player.y), facingBoss) : "village";
  useEffect(() => playMusic(musicTrack), [musicTrack]);
  useEffect(() => setMusicEnabled(musicEnabled), [musicEnabled]);
  useEffect(() => setMusicQuiet(listening), [listening]);
  useEffect(() => () => playMusic(null), []);

  useEffect(() => {
    const unlock = () => unlockAudio();
    window.addEventListener("pointerdown", unlock);
    window.addEventListener("touchstart", unlock, { passive: true });
    window.addEventListener("click", unlock);
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("touchstart", unlock);
      window.removeEventListener("click", unlock);
    };
  }, []);

  return {
    clearSilenceTimer,
    clearRestartTimer,
  };
}

export type Loop = ReturnType<typeof useGameLoop>;
