import { useCallback } from "react";
import { goOn } from "../nextFoe";
import { othersAnswer } from "../../game/combat/area";
import { flushSync } from "react-dom";
import { startCombatTurn } from "../../game/combat/combat";
import { shouldSkipCounterattack, tauntAggroPoint, tickTaunts } from "../../game/combat/coop";
import { applyDeathPenalty, formatDeathReport } from "../../game/player/death";
import { markElement } from "../../game/art/elementFx";
import { randInt } from "../../game/helpers";
import { executeMonsterAction, MONSTER_ACTION_GAP_MS, type MonsterActionResult } from "../../game/combat/monsterTurn";
import { playDeathSfx, playEnemyHitSfx, playVictorySfx } from "../../game/audio/sfx";
import type { GameState, Lang, LogEntry, MapMonster, PlayerState } from "../../game/types";
import type { RemotePeer } from "../../game/online/multiplayer";
import { decayControlEffects, effectsAfterFight, EMPTY_EFFECTS, tickCombatEffects, tickCooldowns } from "../../game/combat/vocations";
import { SPLAT_COLORS } from "../shared";
import type { State } from "./useGameState";
import type { Feedback } from "./useFeedback";
import type { MonsterLife } from "./useMonsterLife";

/** The friend a monster of the group is after, when it is not this player. */
function aimedElsewhere(player: PlayerState, uid: string, peers: Record<string, RemotePeer>): string | undefined {
  const target = player.run?.group ? player.run.targets?.[uid] : undefined;
  return target && target !== "me" ? (peers[target]?.name ?? "?") : undefined;
}

/** The monster's side of a round, one beat at a time. */
export function useMonsterTurn(app: State & Feedback & MonsterLife) {
  const {
    counterTimerRef, gameRef, setGame, tauntsRef, peersRef, playerIdRef, autoAttackTimerRef, runActionRef,
    monsterActionTimerRef, pushFx, pushCombatFx, presentLevelUp, pushFlash, speak, handleVictory, publishMonsterChanges,
  } = app;

  const scheduleCounterattack = useCallback(
    (monsterUid: string, curLang: Lang) => {
      if (counterTimerRef.current !== null) {
        window.clearTimeout(counterTimerRef.current);
      }
      /** Shows what a thorn shield gave back and, when it was the last blow, collects the victory. */
      const settleThorns = (state: GameState, result: MonsterActionResult): { state: GameState; note: string } => {
        if (!result.thorns && !result.cursed) return { state, note: "" };
        const { monster } = result;
        if (result.cursed) {
          pushFx(monster.x, monster.y, `-${result.cursed}`, SPLAT_COLORS.death);
          pushCombatFx("sigil", monster.x, monster.y, monster.x, monster.y);
          markElement(monster.uid, "death");
        }
        if (result.thorns) pushFx(monster.x, monster.y, `-${result.thorns}`, SPLAT_COLORS.earth);
        if (result.thorns) {
          pushCombatFx("poison_bubbles", monster.x, monster.y, monster.x, monster.y);
          markElement(monster.uid, "earth");
        }
        if (monster.hp > 0) return { state, note: "" };
        const victory = handleVictory(state.player, monster, state.monsters, state.quests, curLang);
        let { logs, nextLogId } = state;
        for (const text of victory.lootLines) logs = [{ id: nextLogId++, kind: "loot" as const, text }, ...logs].slice(0, 30);
        playVictorySfx(victory.leveledUp);
        if (victory.leveledUp) presentLevelUp(victory.player, victory.fromLevel, victory.toLevel, curLang);
        return {
          state: {
            ...state,
            player: victory.player,
            monsters: victory.monsters,
            quests: victory.quests,
            activeMonsterUid: null,
            combatTurn: null,
            effects: effectsAfterFight(state.effects),
            logs,
            nextLogId,
          },
          note: victory.lootLines.join(" "),
        };
      };
      counterTimerRef.current = window.setTimeout(() => {
        counterTimerRef.current = null;
        let counterVoice = "";
        const monstersBefore = gameRef.current.monsters;
        flushSync(() => {
          setGame((prev: GameState) => {
            if (prev.player.dead || prev.activeMonsterUid !== monsterUid) {
              gameRef.current = prev;
              return prev;
            }
            const ticked = tickCombatEffects(prev, curLang);
            if (ticked.state.player.hp > prev.player.hp) {
              pushCombatFx(
                "regen_sparkles",
                ticked.state.player.x,
                ticked.state.player.y,
                ticked.state.player.x,
                ticked.state.player.y,
              );
            }
            const tickingMonster = prev.monsters.find((m: MapMonster) => m.uid === monsterUid);
            if (tickingMonster && prev.effects.poisonTicks > 0) {
              pushCombatFx("poison_bubbles", tickingMonster.x, tickingMonster.y, tickingMonster.x, tickingMonster.y);
            }
            if (tickingMonster && prev.effects.bleedTicks > 0) {
              pushCombatFx("bleed_slash", prev.player.x, prev.player.y, tickingMonster.x, tickingMonster.y);
            }
            let working = ticked.state;
            let nextLogId = working.nextLogId;
            let nextLogs: LogEntry[] = working.logs;
            for (const note of ticked.notes) {
              const entry: LogEntry = { id: nextLogId++, kind: "combat", text: note };
              nextLogs = [entry, ...nextLogs].slice(0, 30);
            }
            working = { ...working, logs: nextLogs, nextLogId };
            const monster = working.monsters.find((m: MapMonster) => m.uid === monsterUid);
            if (!monster || monster.hp <= 0) {
              if (monster && monster.hp <= 0) {
                const victory = handleVictory(
                  working.player,
                  monster,
                  working.monsters,
                  working.quests,
                  curLang,
                );
                let lootLogs: LogEntry[] = nextLogs;
                for (const line of victory.lootLines) {
                  const entry: LogEntry = { id: nextLogId++, kind: "loot", text: line };
                  lootLogs = [entry, ...lootLogs].slice(0, 30);
                }
                counterVoice = [...ticked.notes, ...victory.lootLines].join(" ");
                playVictorySfx(victory.leveledUp);
                if (victory.leveledUp) {
                  presentLevelUp(victory.player, victory.fromLevel, victory.toLevel, curLang);
                }
                const next: GameState = {
                  ...working,
                  player: victory.player,
                  monsters: victory.monsters,
                  quests: victory.quests,
                  activeMonsterUid: null,
                  combatTurn: null,
                  effects: effectsAfterFight(working.effects),
                  logs: lootLogs,
                  nextLogId,
                };
                const kept = goOn(prev, next, curLang);
                counterVoice += ` ${kept.line}`;
                gameRef.current = kept.state;
                return kept.state;
              }
              gameRef.current = working;
              return working;
            }
            const autoAttack = Boolean(working.combatTurn?.autoAttack);
            const runBeat = (actionIndex: number, beatState: GameState, notes: string[]) => {
              const live = beatState.monsters.find((m: MapMonster) => m.uid === monsterUid);
              if (!live) return beatState;
              const guardianPeer = tauntsRef.current[0] ? peersRef.current[tauntsRef.current[0].guardianId] : null;
              const aggro = tauntAggroPoint(
                beatState.player,
                playerIdRef.current,
                live,
                tauntsRef.current,
                guardianPeer,
              );
              const skipTaunt = shouldSkipCounterattack(playerIdRef.current, live, tauntsRef.current);
              const result = executeMonsterAction({
                player: beatState.player,
                monster: live,
                monsters: beatState.monsters,
                actionIndex,
                effects: beatState.effects,
                skipTaunt,
                aimedAt: aimedElsewhere(gameRef.current.player, live.uid, peersRef.current),
                aggro,
                lang: curLang,
                rollAtk: randInt,
              });
              if (result.dmg > 0) {
                pushFx(result.player.x, result.player.y, `-${result.dmg}`, "#dc2626");
                pushFlash(result.player.x, result.player.y, "#dc2626");
              }
              let deadState: GameState = {
                ...beatState,
                player: result.player,
                monsters: result.monsters.length > 0 ? result.monsters : beatState.monsters,
              };
              let deathNote = "";
              if (result.player.dead) {
                const penalty = applyDeathPenalty(deadState);
                deadState = penalty.state;
                deathNote = formatDeathReport(penalty.report, curLang);
              }
              const finished = result.player.dead || actionIndex >= 1;
              if (result.player.dead) {
                tauntsRef.current = tickTaunts(tauntsRef.current);
              }
              let logs = beatState.logs;
              let logId = beatState.nextLogId;
              logs = [{ id: logId++, kind: "combat" as const, text: result.text }, ...logs].slice(0, 30);
              if (deathNote) logs = [{ id: logId++, kind: "narrator" as const, text: deathNote }, ...logs].slice(0, 30);
              const nextEffects = finished ? decayControlEffects(result.effects) : result.effects;
              const next: GameState = {
                ...deadState,
                activeMonsterUid: result.player.dead ? null : beatState.activeMonsterUid,
                combatTurn: result.player.dead
                  ? null
                  : finished
                    ? startCombatTurn(autoAttack, beatState.player, nextEffects.slowTicks > 0, nextEffects.hasteTicks > 0)
                    : { ...(beatState.combatTurn ?? startCombatTurn(autoAttack, beatState.player)), actionsLeft: 0, waitingCounter: true },
                effects: result.player.dead ? { ...EMPTY_EFFECTS, cooldowns: nextEffects.cooldowns } : nextEffects,
                logs,
                nextLogId: logId,
              };
              const settled = settleThorns(next, result);
              counterVoice = [...notes, result.text, deathNote, settled.note].filter(Boolean).join(" ");
              return settled.state;
            };
            const first = goOn(prev, runBeat(0, working, ticked.notes), curLang);
            const afterFirst = first.state;
            if (first.line) counterVoice += ` ${first.line}`;
            gameRef.current = afterFirst;
            return afterFirst;
          });
        });
        // Poison and bleed tick here, outside runAction.
        publishMonsterChanges(monstersBefore);
        if (counterVoice) {
          playEnemyHitSfx();
          if (gameRef.current.player.dead) {
            playDeathSfx();
          }
          speak(counterVoice);
        }
        const continueAuto = () => {
          const turn = gameRef.current.combatTurn;
          if (
            turn?.autoAttack &&
            gameRef.current.activeMonsterUid &&
            !gameRef.current.player.dead
          ) {
            if (autoAttackTimerRef.current !== null) {
              window.clearTimeout(autoAttackTimerRef.current);
            }
            autoAttackTimerRef.current = window.setTimeout(() => {
              autoAttackTimerRef.current = null;
              if (!gameRef.current.combatTurn?.autoAttack || !gameRef.current.activeMonsterUid) return;
              runActionRef.current({ type: "attack" });
              if (
                gameRef.current.combatTurn?.autoAttack &&
                (gameRef.current.combatTurn.actionsLeft ?? 0) > 0 &&
                gameRef.current.activeMonsterUid
              ) {
                runActionRef.current({ type: "attack" });
              }
            }, 80);
          }
        };
        if (gameRef.current.player.dead || !gameRef.current.activeMonsterUid) {
          continueAuto();
          return;
        }
        monsterActionTimerRef.current = window.setTimeout(() => {
          monsterActionTimerRef.current = null;
          let secondVoice = "";
          const beforeSecond = gameRef.current.monsters;
          flushSync(() => {
            setGame((prev: GameState) => {
              if (prev.player.dead || prev.activeMonsterUid !== monsterUid) {
                gameRef.current = prev;
                return prev;
              }
              const live = prev.monsters.find((m: MapMonster) => m.uid === monsterUid);
              if (!live || live.hp <= 0) {
                gameRef.current = prev;
                return prev;
              }
              const guardianPeer = tauntsRef.current[0] ? peersRef.current[tauntsRef.current[0].guardianId] : null;
              const aggro = tauntAggroPoint(prev.player, playerIdRef.current, live, tauntsRef.current, guardianPeer);
              const skipTaunt = shouldSkipCounterattack(playerIdRef.current, live, tauntsRef.current);
              const result = executeMonsterAction({
                player: prev.player,
                monster: live,
                monsters: prev.monsters,
                actionIndex: 1,
                effects: prev.effects,
                skipTaunt,
                aimedAt: aimedElsewhere(gameRef.current.player, live.uid, peersRef.current),
                aggro,
                lang: curLang,
                rollAtk: randInt,
              });
              if (result.dmg > 0) {
                pushFx(result.player.x, result.player.y, `-${result.dmg}`, "#dc2626");
                pushFlash(result.player.x, result.player.y, "#dc2626");
              }
              let deadState: GameState = {
                ...prev,
                player: result.player,
                monsters: result.monsters.length > 0 ? result.monsters : prev.monsters,
              };
              let deathNote = "";
              if (result.player.dead) {
                const penalty = applyDeathPenalty(deadState);
                deadState = penalty.state;
                deathNote = formatDeathReport(penalty.report, curLang);
              }
              tauntsRef.current = tickTaunts(tauntsRef.current);
              let logs = prev.logs;
              let logId = prev.nextLogId;
              logs = [{ id: logId++, kind: "combat" as const, text: result.text }, ...logs].slice(0, 30);
              if (deathNote) logs = [{ id: logId++, kind: "narrator" as const, text: deathNote }, ...logs].slice(0, 30);
              const next: GameState = {
                ...deadState,
                activeMonsterUid: result.player.dead ? null : prev.activeMonsterUid,
                combatTurn: result.player.dead ? null : startCombatTurn(Boolean(prev.combatTurn?.autoAttack), prev.player, result.effects.slowTicks > 1, result.effects.hasteTicks > 1),
                effects: result.player.dead ? { ...EMPTY_EFFECTS, cooldowns: tickCooldowns(result.effects.cooldowns) } : decayControlEffects(result.effects),
                logs,
                nextLogId: logId,
              };
              const settled = settleThorns(next, result);
              const kept = goOn(prev, settled.state, curLang);
              // The ones hurt by an area spell come over and strike as well.
              const answer = kept.line ? { state: kept.state, lines: [], hits: [] } : othersAnswer(kept.state, curLang, randInt);
              let final = answer.state;
              for (const { dmg, from } of answer.hits) {
                pushCombatFx("slash", from.x, from.y, final.player.x, final.player.y);
                pushFx(final.player.x, final.player.y, `-${dmg}`, "#dc2626");
                pushFlash(final.player.x, final.player.y, "#dc2626");
              }
              const tail = [...answer.lines];
              if (final.player.dead) {
                const penalty = applyDeathPenalty(final);
                tail.push(formatDeathReport(penalty.report, curLang));
                final = { ...penalty.state, activeMonsterUid: null, combatTurn: null, roused: undefined, effects: { ...EMPTY_EFFECTS, cooldowns: final.effects.cooldowns } };
              }
              for (const text of tail) final = { ...final, logs: [{ id: final.nextLogId, kind: "combat" as const, text }, ...final.logs].slice(0, 30), nextLogId: final.nextLogId + 1 };
              secondVoice = [result.text, deathNote, settled.note, kept.line, ...tail].filter(Boolean).join(" ");
              gameRef.current = final;
              return final;
            });
          });
          publishMonsterChanges(beforeSecond);
          if (secondVoice) {
            playEnemyHitSfx();
            if (gameRef.current.player.dead) playDeathSfx();
            speak(secondVoice);
          }
          continueAuto();
        }, MONSTER_ACTION_GAP_MS);
      }, 1300);
    },
    [publishMonsterChanges, pushCombatFx, speak],
  );

  return {
    scheduleCounterattack,
  };
}

export type MonsterTurn = ReturnType<typeof useMonsterTurn>;
