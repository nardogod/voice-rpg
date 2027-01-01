import { seeFriends } from "../../game/player/catchUp";
import { openDay, wakeUp } from "../../game/player/daily";
import { fighting } from "../../game/battle/state";
import { useCallback, useEffect, useRef } from "react";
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
import { isCityZone } from "../../game/helpers";
import { worldNow } from "../../game/online/sharedWorld";
import { REST_TICKS } from "../shared";
import { REST_EVERY, REST_EVERY_TOWN, restPlayer } from "../../game/player/rest";
import type { State } from "./useGameState";

/** What runs by itself: saving, music, resting, wandering monsters and clocks. */
export function useGameLoop(app: State) {
  const {
    silenceTimerRef, userStoppedMicRef, restartTimerRef, counterTimerRef, monsterActionTimerRef, autoWalkTimerRef, autoAttackTimerRef,
    ttsFallbackRef, recognitionRef, gameRef, game, langRef, lang, setMicNote, showMapRef, showMap,
    bagOpenRef, bagOpen, hudMinimizedRef, hudMinimized, voiceMinimizedRef, voiceMinimized, lastSavedRef,
    heldMonstersRef, setGame, peersRef, partyRef, worldIdRef, worldId, onlineEnabledRef, onlineEnabled, peers, setNowMs,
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

  const saveTimerRef = useRef<number | null>(null);
  useEffect(() => {
    // Monsters stroll all the time, and the fight changes ten times a second: neither is part of the save.
    const { monsters: _monsters, battle: _battle, ...saved } = game;
    const last = lastSavedRef.current;
    if (last && (Object.keys(saved) as (keyof typeof saved)[]).every((key) => last[key] === saved[key])) return;
    lastSavedRef.current = game;
    if (saveTimerRef.current !== null) return;
    saveTimerRef.current = window.setTimeout(() => {
      saveTimerRef.current = null;
      saveGameProgress(gameRef.current);
    }, fighting(game) ? 1500 : 60);
  }, [game]);
  useEffect(() => {
    // Closing the page in the middle of a wait loses nothing.
    const now = () => { if (saveTimerRef.current !== null) saveGameProgress(gameRef.current); };
    window.addEventListener("pagehide", now);
    return () => window.removeEventListener("pagehide", now);
  }, []);

  useEffect(() => {
    if (!game.started) return;
    let ticks = 0;
    let rested = Date.now();
    const timer = window.setInterval(() => {
      if (document.hidden) return;
      ticks += 1;
      const now = Date.now();
      for (const [uid, until] of heldMonstersRef.current) if (until < now) heldMonstersRef.current.delete(uid);
      // A fight starts the wait again: nobody gets up healed from it.
      const { player: who } = gameRef.current;
      if (fighting(gameRef.current) || who.dead) rested = now;
      const resting = now - rested >= (isCityZone(who.x, who.y) ? REST_EVERY_TOWN : REST_EVERY);
      if (resting) rested = now;
      setGame((prev) => {
        // The ones an area spell brought into the fight neither rest nor stroll.
        const held = new Set([...heldMonstersRef.current.keys(), ...Object.keys(prev.battle?.foes ?? {})]);
        if (prev.activeMonsterUid) held.add(prev.activeMonsterUid);
        const others = Object.values(peersRef.current);
        const calm = ticks % REST_TICKS === 0 ? restMonsters(prev.monsters, held) : prev.monsters;
        const monsters = wanderMonsters(calm, { now: worldNow(), player: prev.player, others, held });
        const player = resting && !fighting(prev) ? restPlayer(prev.player, isCityZone(prev.player.x, prev.player.y)) : prev.player;
        if (monsters === prev.monsters && player === prev.player) return prev;
        const next: GameState = { ...prev, monsters, player };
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

  // The day, and the rest gathered since this character was last here.
  useEffect(() => {
    if (!game.started) return;
    const look = () => setGame((prev) => {
      if (!prev.started) return prev;
      // The rest of a hunt is paid when the character is called back (dungeons.ts), and training is no rest.
      const woke = prev.hunt || prev.player.progress.train ? { player: { ...prev.player, progress: { ...prev.player.progress, seenAt: Date.now() } }, gained: 0 } : wakeUp(prev.player);
      const player = openDay(seeFriends(woke.player, Object.values(peersRef.current).map(({ id, name, level }) => ({ name, level, party: partyRef.current.memberIds.includes(id) }))));
      const pt = langRef.current === "pt";
      const said = woke.gained > 0 ? (pt ? `Você descansou: as próximas criaturas dão o dobro de experiência, até ${player.progress.rested} XP a mais.` : `You are rested: the next creatures give double experience, up to ${player.progress.rested} XP.`) : "";
      const next: GameState = { ...prev, player, ...(said ? { logs: [{ id: prev.nextLogId, kind: "narrator" as const, text: said }, ...prev.logs].slice(0, 40), nextLogId: prev.nextLogId + 1 } : {}) };
      gameRef.current = next;
      return next;
    });
    look();
    const timer = window.setInterval(look, 60_000);
    return () => window.clearInterval(timer);
  }, [game.started, game.profileId]);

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
  const fading = Boolean(game.player.overheal) && !fighting(game);
  useEffect(() => {
    if (!fading) return;
    const timer = window.setInterval(() => {
      setGame((prev) => {
        if (fighting(prev) || !prev.player.overheal) return prev;
        const next = { ...prev, player: fadeOverheal(prev.player, OVERHEAL_FADE_IDLE) };
        gameRef.current = next;
        return next;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [fading]);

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
