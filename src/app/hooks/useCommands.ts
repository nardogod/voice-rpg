import { fighting } from "../../game/battle/state";
import { spokenKit } from "../../game/player/hotbar";
import { groundHere } from "../../game/player/ground";
import { useCallback } from "react";
import { claimHunt } from "../../game/adventure/dungeons";
import { isCityZone, isNearTile, normalizeText, ownedEntries } from "../../game/helpers";
import { describeParsedOutcome } from "../../game/voice/options";
import { parseCommand, parseNumberedOption } from "../../game/voice/parser";
import { nextGoal } from "../../game/player/progress";
import { listTrainerLines, tryLearnSpell } from "../../game/player/spells";
import { findNpc, npcNear, fateOptions, talkEntries } from "../../game/adventure/story";
import { tradeLockedMessage } from "../shared";
import type { State } from "./useGameState";
import type { Feedback } from "./useFeedback";
import type { Actions } from "./useActions";
import type { Walking } from "./useWalking";
import type { Party } from "./useParty";
import type { Trade } from "./useTrade";
import type { Windows } from "./useWindows";

/** From words to actions: what was heard or typed, and how long to wait for the rest of it. */
export function useCommands(app: State & Feedback & Actions & Walking & Party & Trade & Windows) {
  const {
    gameRef, langRef, showMapRef, bagOpenRef, hudMinimizedRef, tradeRef, autoAttackTimerRef, autoWalkRef, setShowMap,
    openTalkRef, setTalkTo, setTalkNotice, setGame, setShowAccount, setAccountDraft, setProfileDraft, setShowHunt,
    voiceMinimizedRef, setVoiceMinimized, setHudMinimized, setBagOpen, setHudContainer, parseAndExecuteCommandRef,
    setLastHeard, setVoiceStatus, latestFullTranscriptRef, speechCursorRef, latestTailRef, speak, stopAutoWalk,
    scheduleAutoWalkStep, runAction, sendWorldChat, invitePartyByName, acceptParty, declineParty, leaveCurrentParty,
    castPartySpell, castExetaRes, askToQuitCrawl, requestTrade, acceptTrade, cancelCurrentTrade, confirmCurrentTrade,
    switchMusic, openJourney, openSkills,
  } = app;

  const parseAndExecuteCommand = useCallback(
    (rawInput: string): string => {
      const state = gameRef.current;
      const heard = parseCommand(rawInput, {
        lang: langRef.current,
        vocation: state.player.vocation,
        branch: state.player.branch,
        inventory: ownedEntries(state.player),
        inCombat: Boolean(state.activeMonsterUid) || fighting(state),
        arts: spokenKit(state.player).map((art) => art?.id ?? null),
        mapOpen: showMapRef.current,
        bagOpen: bagOpenRef.current,
        hudMinimized: hudMinimizedRef.current,
        nearFountain: isNearTile(state.player.x, state.player.y, "fountain"),
        nearMerchant: isNearTile(state.player.x, state.player.y, "merchant"),
        inVillage: isCityZone(state.player.x, state.player.y),
        rolling: Boolean(state.player.run?.rolls),
        loot: groundHere(state.player).length > 0,
      });
      // "Norte três" is three steps, one after another, and not a jump.
      const parsed = heard?.type === "move" && heard.steps > 1 ? { type: "auto_walk" as const, dir: heard.dir, steps: heard.steps } : heard;
      if (!parsed) {
        return langRef.current === "pt" ? "Comando vazio" : "Empty command";
      }
      const curLang = langRef.current;
      if (tradeRef.current?.myConfirmed && !parsed.type.startsWith("trade_") && parsed.type !== "world_chat") {
        const msg = tradeLockedMessage(curLang);
        speak(msg);
        return msg;
      }
      if (parsed.type !== "auto_walk") {
        stopAutoWalk();
      }
      if (parsed.type === "stop_auto") {
        stopAutoWalk();
        if (autoAttackTimerRef.current !== null) {
          window.clearTimeout(autoAttackTimerRef.current);
          autoAttackTimerRef.current = null;
        }
        return runAction({ type: "stop_auto" });
      }
      if (parsed.type === "auto_walk") {
        stopAutoWalk();
        autoWalkRef.current = { dir: parsed.dir, remaining: parsed.steps };
        const before = gameRef.current;
        const outcome = runAction({ type: "move", dir: parsed.dir, steps: 1 });
        const after = gameRef.current;
        const moved = after.player.x !== before.player.x || after.player.y !== before.player.y;
        if (!moved || after.player.dead) {
          stopAutoWalk();
          return outcome;
        }
        if (autoWalkRef.current?.remaining !== null && autoWalkRef.current) {
          autoWalkRef.current.remaining -= 1;
          if ((autoWalkRef.current.remaining ?? 0) <= 0) {
            stopAutoWalk();
            return outcome;
          }
        }
        scheduleAutoWalkStep();
        return (
          outcome ||
          (curLang === "pt"
            ? `Correndo para ${parsed.dir === "north" ? "o norte" : parsed.dir === "south" ? "o sul" : parsed.dir === "east" ? "o leste" : "o oeste"}. Diga "para" para parar.`
            : `Running ${parsed.dir}. Say "stop" to halt.`)
        );
      }
      if (parsed.type === "map_close") {
        showMapRef.current = false;
        setShowMap(false);
        const msg = curLang === "pt" ? "Mapa fechado." : "Map closed.";
        speak(msg);
        return msg;
      }
      if (parsed.type === "map_open") {
        showMapRef.current = true;
        setShowMap(true);
        const msg = curLang === "pt" ? "Mapa do mundo aberto." : "World map opened.";
        speak(msg);
        return msg;
      }
      if (parsed.type === "world_chat") {
        return sendWorldChat(parsed.message);
      }
      if (parsed.type === "party_invite") return invitePartyByName(parsed.name);
      if (parsed.type === "party_accept") return acceptParty();
      if (parsed.type === "party_decline") return declineParty();
      if (parsed.type === "party_leave") return leaveCurrentParty();
      if (parsed.type === "exura_sio") return castPartySpell(parsed.spellId, parsed.name);
      if (parsed.type === "exeta_res") return castExetaRes();
      if (parsed.type === "crawl_quit") return askToQuitCrawl();
      if (parsed.type === "trade_request") return requestTrade(parsed.name);
      if (parsed.type === "trade_accept") return acceptTrade();
      if (parsed.type === "trade_decline" || parsed.type === "trade_cancel") return cancelCurrentTrade();
      if (parsed.type === "trade_confirm") return confirmCurrentTrade();
      if (parsed.type === "music_set") {
        switchMusic(parsed.on);
        return curLang === "pt" ? `Música ${parsed.on ? "ligada" : "desligada"}.` : `Music ${parsed.on ? "on" : "off"}.`;
      }
      if (parsed.type === "npc_talk" || parsed.type === "quest_next") {
        const { player } = gameRef.current;
        const near = npcNear(player.x, player.y);
        const asked = parsed.type === "npc_talk" && parsed.query ? findNpc(parsed.query, near) : near;
        const pt = curLang === "pt";
        if (fighting(gameRef.current) || !near || !asked || Math.max(Math.abs(asked.x - player.x), Math.abs(asked.y - player.y)) > 1) {
          const who = asked ? (pt ? asked.namePt : asked.name) : pt ? "alguém" : "somebody";
          const msg = pt ? `Chegue perto de ${who} para conversar.` : `Walk up to ${who} to talk.`;
          speak(msg);
          return msg;
        }
        if (parsed.type === "npc_talk") return openTalkRef.current(asked.id) || (pt ? asked.namePt : asked.name);
        const entry = talkEntries(player, asked.id, curLang).find((row) => row.status !== "active");
        // A decision is heard in full before it is made.
        if (entry?.status === "ready" && fateOptions(player, entry.quest.id).length > 0) return openTalkRef.current(asked.id) || asked.namePt;
        if (!entry) return openTalkRef.current(asked.id) || (pt ? asked.namePt : asked.name);
        const outcome = runAction({ type: entry.status === "ready" ? "quest_deliver" : "quest_accept", questId: entry.quest.id });
        setTalkTo(asked.id);
        setTalkNotice(outcome);
        return outcome;
      }
      if (parsed.type === "fate_pick") {
        const { player } = gameRef.current;
        const near = npcNear(player.x, player.y);
        const entry = near ? talkEntries(player, near.id, curLang).find((row) => row.status === "ready" && fateOptions(player, row.quest.id).length > 0) : undefined;
        const option = entry ? fateOptions(player, entry.quest.id)[parsed.way] : undefined;
        if (!near || !entry || !option) { const msg = curLang === "pt" ? "Não há nada para decidir aqui." : "There is nothing to decide here."; speak(msg); return msg; }
        const outcome = runAction({ type: "quest_deliver", questId: entry.quest.id, pick: option.id });
        setTalkTo(near.id);
        setTalkNotice(outcome);
        return outcome;
      }
      if (parsed.type === "journey_open") {
        openJourney(parsed.tab);
        const goal = nextGoal(gameRef.current.player, gameRef.current.quests, curLang);
        speak(goal.title);
        return goal.title;
      }
      if (parsed.type === "spell_trainer_open") {
        if (!isCityZone(gameRef.current.player.x, gameRef.current.player.y)) {
          const msg =
            curLang === "pt"
              ? "O Mestre de Magias só ensina na Vila Segura."
              : "The Spell Trainer only teaches in a city.";
          speak(msg);
          return msg;
        }
        openSkills("spells");
        const lines = listTrainerLines(gameRef.current.player, curLang);
        const msg =
          (curLang === "pt" ? "Mestre de Magias: " : "Spell Trainer: ") + lines.join(" · ");
        speak(msg);
        return msg;
      }
      if (parsed.type === "learn_spell") {
        const result = tryLearnSpell(gameRef.current, parsed.query, curLang);
        gameRef.current = result.state;
        setGame(result.state);
        if (result.ok) openSkills("spells", result.message);
        speak(result.message);
        return result.message;
      }
      if (parsed.type === "skills_open") {
        openSkills(parsed.tab ?? "skills");
        const msg = curLang === "pt" ? "Habilidades abertas." : "Skills opened.";
        speak(msg);
        return msg;
      }
      if (parsed.type === "account_open") {
        setShowAccount(true);
        setAccountDraft(gameRef.current.accountName);
        setProfileDraft(gameRef.current.profileName);
        const msg = curLang === "pt" ? "Conta e personagens abertos." : "Account and characters opened.";
        speak(msg);
        return msg;
      }
      if (parsed.type === "crawls_open") {
        app.setShowCrawls(true);
        const msg = curLang === "pt" ? "Masmorras abertas." : "Dungeons opened.";
        speak(msg);
        return msg;
      }
      if (parsed.type === "hunt_open") {
        setShowHunt(true);
        const msg = curLang === "pt" ? "Caça AFK aberta." : "AFK hunt opened.";
        speak(msg);
        return msg;
      }
      if (parsed.type === "hunt_claim") {
        const claimed = claimHunt(gameRef.current, curLang);
        gameRef.current = claimed.state;
        setGame(claimed.state);
        setShowHunt(true);
        speak(claimed.message);
        return claimed.message;
      }
      if (parsed.type === "voice_minimize") {
        voiceMinimizedRef.current = true;
        setVoiceMinimized(true);
        const msg = curLang === "pt" ? "Painel de voz minimizado." : "Voice panel minimized.";
        speak(msg);
        return msg;
      }
      if (parsed.type === "voice_expand") {
        voiceMinimizedRef.current = false;
        setVoiceMinimized(false);
        const msg = curLang === "pt" ? "Painel de voz expandido." : "Voice panel expanded.";
        speak(msg);
        return msg;
      }
      if (parsed.type === "hud_minimize" || parsed.type === "bag_close") {
        hudMinimizedRef.current = true;
        setHudMinimized(true);
        const msg = curLang === "pt" ? "Painel de itens minimizado." : "Item panel minimized.";
        speak(msg);
        return msg;
      }
      if (parsed.type === "hud_expand" || parsed.type === "bag_open") {
        hudMinimizedRef.current = false;
        setHudMinimized(false);
        bagOpenRef.current = true;
        setBagOpen(true);
        setHudContainer("bag");
        const msg = curLang === "pt" ? "Painel de itens expandido." : "Item panel expanded.";
        speak(msg);
        return msg;
      }
      if (parsed.type === "craft_open") {
        hudMinimizedRef.current = false;
        setHudMinimized(false);
        bagOpenRef.current = true;
        setBagOpen(true);
        setHudContainer("craft");
        const msg = curLang === "pt" ? "Bolsa de criação aberta." : "Crafting bag opened.";
        speak(msg);
        return msg;
      }
      if (parsed.type === "bag_toggle") {
        if (hudMinimizedRef.current) {
          hudMinimizedRef.current = false;
          setHudMinimized(false);
          bagOpenRef.current = true;
          setBagOpen(true);
          setHudContainer("bag");
          const msg = curLang === "pt" ? "Painel de itens expandido." : "Item panel expanded.";
          speak(msg);
          return msg;
        }
        const nextOpen = !bagOpenRef.current;
        bagOpenRef.current = nextOpen;
        setBagOpen(nextOpen);
        if (nextOpen) setHudContainer("bag");
        const msg = nextOpen
          ? curLang === "pt"
            ? "Bolsa aberta."
            : "Bag opened."
          : curLang === "pt"
            ? "Bolsa fechada."
            : "Bag closed.";
        speak(msg);
        return msg;
      }
      const revealDepot = () => {
        hudMinimizedRef.current = false;
        setHudMinimized(false);
        setHudContainer("depot");
        setBagOpen(true);
        bagOpenRef.current = true;
      };
      if (parsed.type === "depot_open") {
        if (!isCityZone(state.player.x, state.player.y)) {
          const blocked = runAction({
            type: "blocked",
            reason:
              curLang === "pt"
                ? "REGRA BLOQUEADA: O Depot só pode ser usado dentro da cidade."
                : "RULE BLOCKED: The Depot can only be used inside the city.",
          });
          return blocked;
        }
        revealDepot();
        const msg = curLang === "pt" ? "Depot da cidade aberto." : "City Depot opened.";
        speak(msg);
        return msg;
      }
      if (
        parsed.type === "depot_deposit" ||
        parsed.type === "depot_withdraw" ||
        parsed.type === "depot_deposit_coins" ||
        parsed.type === "depot_withdraw_coins" ||
        parsed.type === "depot_deposit_all" ||
        parsed.type === "depot_store"
      ) {
        const outcome = runAction(parsed);
        if (isCityZone(gameRef.current.player.x, gameRef.current.player.y) && !/BLOQUEAD|BLOCKED/i.test(outcome)) {
          revealDepot();
        }
        return outcome;
      }
      const outcome = runAction(parsed.type === "art" ? { ...parsed, spoken: true } : parsed);
      if (outcome) return outcome;
      if (parsed.type === "blocked") return parsed.reason;
      // Some orders are done without a word: the picture answers.
      return curLang === "pt" ? "Feito" : "Done";
    },
    [
      runAction,
      scheduleAutoWalkStep,
      speak,
      stopAutoWalk,
      sendWorldChat,
      invitePartyByName,
      acceptParty,
      declineParty,
      leaveCurrentParty,
      castPartySpell,
      castExetaRes,
      askToQuitCrawl,
      requestTrade,
      acceptTrade,
      cancelCurrentTrade,
      confirmCurrentTrade,
    ],
  );

  parseAndExecuteCommandRef.current = parseAndExecuteCommand;

  const dispatchHeardCommand = useCallback((heard: string) => {
    const outcome = parseAndExecuteCommandRef.current(heard);
    setLastHeard(heard);
    setVoiceStatus(describeParsedOutcome(heard, outcome, langRef.current));
  }, []);

  const commandDebounceMs = useCallback((tail: string): number | null => {
    const state = gameRef.current;
    const ctx = {
      lang: langRef.current,
      vocation: state.player.vocation,
      branch: state.player.branch,
      inventory: ownedEntries(state.player),
      inCombat: Boolean(state.activeMonsterUid) || fighting(state),
        arts: spokenKit(state.player).map((art) => art?.id ?? null),
      mapOpen: showMapRef.current,
      bagOpen: bagOpenRef.current,
      hudMinimized: hudMinimizedRef.current,
      nearFountain: isNearTile(state.player.x, state.player.y, "fountain"),
      nearMerchant: isNearTile(state.player.x, state.player.y, "merchant"),
      inVillage: isCityZone(state.player.x, state.player.y),
        rolling: Boolean(state.player.run?.rolls),
        loot: groundHere(state.player).length > 0,
    };
    const parsed = parseCommand(tail, ctx);
    if (!parsed || parsed.type === "blocked") return null;
    // A spell of the bar is one word: it goes at once.
    if (parsed.type === "art" || parsed.type === "aim") return 60;
    const norm = normalizeText(tail);
    const numbered = parseNumberedOption(norm);
    if (numbered && numbered.steps === 1 && !/\b(passos?|steps?)\b/.test(norm)) {
      return 350;
    }
    if (
      parsed.type === "attack" ||
      parsed.type === "spell" ||
      parsed.type === "flee" ||
      parsed.type === "recall" ||
      parsed.type === "portal" ||
      parsed.type === "touch" ||
      parsed.type === "sail" ||
      parsed.type === "yard_go" ||
      parsed.type === "yard_leave" ||
      parsed.type === "train" ||
      parsed.type === "train_end" ||
      parsed.type === "via" ||
      parsed.type === "speak_name" ||
      ((parsed.type === "loot_take" || parsed.type === "loot_leave") && /\b(?:tudo|all)$/.test(norm)) ||
      parsed.type === "crawl_enter" ||
      parsed.type === "use_item" ||
      parsed.type === "map_open" ||
      parsed.type === "map_close" ||
      parsed.type === "bag_open" ||
      parsed.type === "craft_open" ||
      parsed.type === "bag_close" ||
      parsed.type === "bag_toggle" ||
      parsed.type === "hud_minimize" ||
      parsed.type === "hud_expand" ||
      parsed.type === "voice_minimize" ||
      parsed.type === "voice_expand" ||
      parsed.type === "depot_open" ||
      parsed.type === "depot_deposit" ||
      parsed.type === "depot_withdraw" ||
      parsed.type === "depot_deposit_coins" ||
      parsed.type === "depot_withdraw_coins" ||
      parsed.type === "depot_deposit_all" ||
      parsed.type === "depot_store" ||
      parsed.type === "equip_item" ||
      parsed.type === "unequip_item" ||
      parsed.type === "recover_gravestone" ||
      parsed.type === "kaitar" ||
      parsed.type === "auto_attack" ||
      parsed.type === "stop_auto" ||
      parsed.type === "auto_walk" ||
      parsed.type === "end_turn"
    ) {
      return 350;
    }
    if (parsed.type === "exura_sio") return 800;
    if (parsed.type === "move") return 550;
    return 350;
  }, []);

  const consumeCurrentTail = useCallback(
    (mode: "execute" | "reject") => {
      const full = latestFullTranscriptRef.current;
      const tail = speechCursorRef.current.observe(full) || latestTailRef.current;
      if (!tail) return;
      speechCursorRef.current.consume(full);
      latestTailRef.current = "";
      if (mode === "execute") {
        dispatchHeardCommand(tail);
        return;
      }
      setLastHeard(tail);
      setVoiceStatus(
        langRef.current === "pt" ? `Não reconhecido: "${tail}"` : `Unrecognized: "${tail}"`,
      );
    },
    [dispatchHeardCommand],
  );

  return {
    commandDebounceMs,
    consumeCurrentTail,
    parseAndExecuteCommand,
  };
}

export type Commands = ReturnType<typeof useCommands>;
