import { chosen } from "../../game/online/chosen";
import { shareAid } from "../../game/combat/coop";
import { lookAround } from "../../game/adventure/explore";
import { RITE_AT, echoDrop, riteStep } from "../../game/adventure/story";
import { useCallback, useEffect, useRef } from "react";
import { flushSync } from "react-dom";
import { TAUNT, pulse, type Env, type Happening } from "../../game/battle/engine";
import { battleOf, lasts } from "../../game/battle/state";
import { artFxKind, artPower } from "../../game/battle/look";
import { show3d } from "../../game/battle/stage";
import { markElement } from "../../game/art/elementFx";
import { playAttackSfx, playBattleStartSfx, playBlockedSfx, playShieldSfx, playDeathSfx, playEnemyHitSfx, playSkillUpSfx, playStepSfx, playTauntSfx, playVictorySfx } from "../../game/audio/sfx";
import { playArtSfx } from "../../game/audio/artSfx";
import { applyDeathPenalty, formatDeathReport } from "../../game/player/death";
import { isCrawlMonster } from "../../game/adventure/crawl";
import { KIN_FORCE, kinOf, levelFor, rally } from "../../game/combat/might";
import { MONSTERS } from "../../game/content/data";
import { getZoneAt } from "../../game/helpers";
import { finishAfter } from "../../game/online/multiplayer";
import { partyViewsFromWorld } from "../../game/online/party";
import type { GameState, LogEntry, MapMonster } from "../../game/types";
import type { State } from "./useGameState";
import type { Feedback } from "./useFeedback";
import type { MonsterLife } from "./useMonsterLife";
import type { SharedWorld } from "./useSharedWorld";

const PULSE_MS = 100;
/** Blows go to the friends in handfuls, not one by one. */
const TELL_MS = 400;

/** The free combat on the screen: its clock, what it shows, what it sounds like and what friends hear of it. */
export function useBattle(app: State & Feedback & SharedWorld & MonsterLife) {
  const { game, gameRef, setGame, langRef, peersRef, partyRef, playerIdRef, handleVictory, presentLevelUp, pushFx, pushFlash, pushCombatFx, speak, publishMonsterChanges, publishMmo, nextPacketId, toldRef, contributorsRef, tellShow, isTheirs, tauntedByRef, calledRef, claimsRef } = app;
  const swungRef = useRef(0);

  /** The rules the engine asks the game about. `lines` collects what the victories have to say. */
  const battleEnv = useCallback((lines: string[]): Env => ({
    lang: langRef.current,
    random: Math.random,
    others: (uid) => { const { run } = gameRef.current.player; const target = run?.group ? run.targets?.[uid] : undefined; return Boolean(run?.group && target && target !== "me") || (!run && isTheirs(uid)); },
    mates: () => { const { x, y, run } = gameRef.current.player; return run ? [] : partyRef.current.memberIds.flatMap((id) => { const peer = id === playerIdRef.current ? undefined : peersRef.current[id]; return peer && !peer.afk && Math.abs(peer.x - x) <= 12 && Math.abs(peer.y - y) <= 10 ? [peer.level] : []; }); },
    tied: () => chosen().follow !== null,
    fell: (state, monster) => {
      const won = handleVictory(state.player, monster, state.monsters, state.quests, langRef.current);
      let { logs, nextLogId } = state;
      for (const text of won.lootLines) logs = [{ id: nextLogId++, kind: "loot" as const, text }, ...logs].slice(0, 30);
      lines.push(...won.lootLines.slice(1));
      if (won.leveledUp) presentLevelUp(won.player, won.fromLevel, won.toLevel, langRef.current);
      playVictorySfx(won.leveledUp);
      return { ...state, player: won.player, monsters: won.monsters, quests: won.quests, logs, nextLogId };
    },
  }), [handleVictory, presentLevelUp]);

  /** The last band somebody was told about. */
  const warned = useRef("");
  /** Writes into the state what the fight has to say, and pays the price of a defeat. */
  const settleBattle = useCallback((state: GameState, out: Happening[], lines: string[]): GameState => {
    let next = state;
    const log = (kind: LogEntry["kind"], text: string) => { next = { ...next, logs: [{ id: next.nextLogId, kind, text }, ...next.logs].slice(0, 30), nextLogId: next.nextLogId + 1 }; };
    for (const event of out) {
      if (event.kind === "log") log(event.tone, event.text);
      else if (event.kind === "cast" && event.art.id === "vita") {
        const step = riteStep(next.player, langRef.current);
        if (step) { next = { ...next, player: step.player }; lines.push(step.line); log("narrator", step.line); out.push({ kind: "burst", x: RITE_AT.x, y: RITE_AT.y, element: "holy", color: "#6fe08a", size: 3 }); }
      } else if (event.kind === "start") {
        // It grows to face the friends beside the player.
        const monster = next.monsters.find((entry) => entry.uid === event.uid);
        if (!monster) continue;
        if (kinOf(monster) && warned.current !== `${monster.templateId}${getZoneAt(monster.x, monster.y)}`) {
          warned.current = `${monster.templateId}${getZoneAt(monster.x, monster.y)}`;
          const { name, namePt } = MONSTERS[monster.templateId];
          log("combat", langRef.current === "pt" ? `Aqui mora um bando de ${namePt}: juntos, batem ${KIN_FORCE * 100}% mais forte.` : `A band of ${name} lives here: together they hit ${KIN_FORCE * 100}% harder.`);
        }
        const friends = partyRef.current.memberIds.filter((id) => id !== playerIdRef.current).flatMap((id) => (peersRef.current[id] ? [peersRef.current[id]] : []));
        const people = 1 + friends.filter((peer) => Math.abs(peer.x - monster.x) <= 9 && Math.abs(peer.y - monster.y) <= 7).length;
        const grown: MapMonster = isCrawlMonster(monster.uid) || monster.uid.includes("~") ? monster : rally(monster, people);
        if (grown !== monster) next = { ...next, monsters: next.monsters.map((entry) => (entry.uid === grown.uid ? grown : entry)) };
      } else if (event.kind === "dead") {
        const { state: fallen, report } = applyDeathPenalty(next);
        next = { ...fallen, activeMonsterUid: null };
        const text = formatDeathReport(report, langRef.current);
        lines.push(text);
        log("narrator", text);
      }
    }
    return next;
  }, []);

  /** Pictures and sounds. */
  const showBattle = useCallback((out: Happening[], player: GameState["player"]) => {
    show3d(out);
    tellShow(out);
    let rang = "";
    const ring = (what: string, play: () => void) => { if (rang.includes(what)) return; rang += what; play(); };
    for (const event of out) {
      if (event.kind === "number") pushFx(event.x, event.y, event.text, event.color, event.splat);
      else if (event.kind === "burst") {
        if (event.uid) markElement(event.uid, event.element);
        if (event.uid) pushFlash(event.x, event.y, event.color);
      } else if (event.kind === "cast") {
        const { art } = event;
        const foe = gameRef.current.monsters.find((monster) => monster.uid === gameRef.current.activeMonsterUid);
        const at = ["self", "around", "ally", "back"].includes(art.shape) || !foe ? player : foe;
        pushCombatFx(artFxKind(art), player.x, player.y, at.x, at.y, artPower(art));
        pushFx(player.x, player.y - 1, art.name, "#ffe27a");
        ring("spell", () => playArtSfx(art));
      } else if (event.kind === "taunt") {
        pushCombatFx("shield_wave", player.x, player.y, player.x, player.y);
        pushFx(player.x, player.y - 1, "EXETA RES", "#ffcf4a");
        ring("spell", playTauntSfx);
        const until = Date.now() + TAUNT.hold;
        tauntedByRef.current = { id: playerIdRef.current, until };
        for (const { uid } of event.foes) { claimsRef.current.delete(uid); calledRef.current.set(uid, until); }
        publishMmo({ type: "taunt", packetId: nextPacketId(), id: playerIdRef.current, x: player.x, y: player.y, radius: event.reach, foes: event.foes.map(({ uid }) => uid).slice(0, 24), updatedAt: Date.now() });
      } else if (event.kind === "swing") { swungRef.current = performance.now(); ring("swing", playAttackSfx); }
      else if (event.kind === "sound") {
        if (event.what === "hurt") ring("hurt", playEnemyHitSfx);
        else if (event.what === "skill") ring("skill", playSkillUpSfx);
        else if (event.what === "blocked") ring("no", playBlockedSfx);
        else if (event.what === "block") ring("block", playShieldSfx);
        else if (event.what === "step") ring("step", playStepSfx);
      } else if (event.kind === "aid" && event.reach > 0) {
        const state = gameRef.current;
        const mates = partyViewsFromWorld(playerIdRef.current, state.player, state.profileName, partyRef.current, peersRef.current);
        for (const { friend, amount, gifts } of shareAid(event, playerIdRef.current, player, mates)) {
          const packet = { packetId: nextPacketId(), id: playerIdRef.current, healerName: state.profileName, targetId: friend.id, x: friend.x, y: friend.y, updatedAt: Date.now() };
          if (amount > 0) { publishMmo({ type: "party_heal", ...packet, amount }); pushFx(friend.x, friend.y, String(amount), "#16a34a", "heal"); }
          const boon: Happening = { kind: "boon", to: friend.id, x: friend.x, y: friend.y, gifts: gifts.map(([aid]) => aid), heal: amount > 0 };
          // What a holy ground gives twice a second is not shown each time.
          if (!gifts.some(([, seconds]) => seconds < 2)) { show3d([boon]); tellShow([boon]); }
          for (const [aid, seconds] of gifts) publishMmo({ type: "party_aid", ...packet, packetId: nextPacketId(), aid, amount: 0, seconds });
        }
      } else if (event.kind === "start") ring("start", playBattleStartSfx);
      else if (event.kind === "dead") ring("dead", playDeathSfx);
    }
  }, [pushFx, pushFlash, pushCombatFx, publishMmo, nextPacketId, tellShow]);

  // The clocks below must never start again with a new drawing: in a fight the screen is drawn all the time, and one that
  // counts to 400 would never get there. So they read what they need from here.
  const latest = useRef({ battleEnv, settleBattle, showBattle, speak, publishMonsterChanges });
  latest.current = { battleEnv, settleBattle, showBattle, speak, publishMonsterChanges };

  useEffect(() => {
    if (!game.started) return;
    const timer = window.setInterval(() => {
      const { battleEnv, settleBattle, showBattle, speak } = latest.current;
      const before = gameRef.current;
      if (before.player.dead) return;
      // A character who has never looked around opens the map where he stands.
      if (!before.player.progress.charted) {
        const first = lookAround(before.player, "pt");
        if (first) { gameRef.current = { ...before, player: first.player }; setGame(gameRef.current); }
        return;
      }
      // Asked first on the side: most of the time nobody is near and the screen can rest.
      const lines: string[] = [];
      let shown: Happening[] = [];
      let changed = false;
      const work = (prev: GameState): GameState => {
        lines.length = 0;
        const { state, out } = pulse(prev, Date.now(), battleEnv(lines));
        if (state === prev) return prev;
        changed = true;
        shown = out;
        const next = settleBattle(state, out, lines);
        gameRef.current = next;
        return next;
      };
      if (!stirs(before)) return;
      flushSync(() => setGame(work));
      if (!changed) return;
      showBattle(shown, gameRef.current.player);
      if (lines.length > 0) speak(lines.join(" "));
    }, PULSE_MS);
    return () => window.clearInterval(timer);
  }, [game.started]);

  // What changed among the monsters since the friends last heard of it.
  useEffect(() => {
    if (!game.started) return;
    toldRef.current = gameRef.current.monsters;
    const empty = new Map<string, number>();
    const timer = window.setInterval(() => {
      const { battleEnv, speak, publishMonsterChanges } = latest.current;
      if (gameRef.current.monsters !== toldRef.current) publishMonsterChanges();
      // At zero by the blows of two people at once: somebody has to be the last.
      const now = Date.now();
      const spent = gameRef.current.monsters.filter((monster) => monster.hp <= 0);
      for (const uid of empty.keys()) if (!spent.some((monster) => monster.uid === uid)) empty.delete(uid);
      if (gameRef.current.player.dead) return;
      for (const { uid } of spent) {
        const since = empty.get(uid) ?? now;
        empty.set(uid, since);
        const wait = finishAfter(contributorsRef.current[uid] ?? [], playerIdRef.current);
        if (wait === null || now - since < wait) continue;
        const lines: string[] = [];
        flushSync(() => setGame((prev) => {
          const monster = prev.monsters.find((entry) => entry.uid === uid && entry.hp <= 0);
          if (!monster) return prev;
          lines.length = 0;
          // A victory shared with a friend counts for the errand of the great state as well.
          const echo = lasts(battleOf(prev).buffs.surge, now) ? echoDrop(prev.player, langRef.current) : null;
          if (echo) lines.push(`+1 ${echo.line}`);
          const won = battleEnv(lines).fell(echo ? { ...prev, player: echo.player } : prev, monster);
          gameRef.current = { ...won, activeMonsterUid: won.activeMonsterUid === uid ? null : won.activeMonsterUid };
          return gameRef.current;
        }));
        if (lines.length > 0) speak(lines.join(" "));
      }
    }, TELL_MS);
    return () => window.clearInterval(timer);
  }, [game.started]);

  return { battleEnv, settleBattle, showBattle, swungRef };
}

/** Whether the engine has anything to do: a fight, something in the air, or a monster close enough to see the player. */
function stirs(state: GameState): boolean {
  const b = battleOf(state);
  if (Object.keys(b.foes).length > 0 || b.zones.length > 0 || b.coming.length > 0 || b.pets.length > 0 || b.wanted || b.chase || b.dot || (b.buffs.regen ?? 0) > Date.now() || ((b.buffs.flow ?? 0) > Date.now() && state.player.hp < state.player.maxHp)) return true;
  const { x, y } = state.player;
  return state.monsters.some((m) => Math.abs(m.x - x) <= 7 && Math.abs(m.y - y) <= 7 && m.hp > 0 && state.player.level < levelFor(state.player.level, m) + 7);
}

export type BattleHook = ReturnType<typeof useBattle>;
