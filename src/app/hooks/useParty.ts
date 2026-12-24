import { healThreat } from "../../game/adventure/groupLoot";
import { spellPower } from "../../game/art/fx";
import { useCallback, useRef } from "react";
import { canSpendAction, spendAction, startCombatTurn } from "../../game/combat/combat";
import { applyTaunt, planAid, receiveAid, TAUNT_HOLD_MS, TAUNT_MANA_COST, TAUNT_RADIUS, TAUNT_TURNS, tryCastExetaRes } from "../../game/combat/coop";
import { type ChatPacket, SPEECH_BUBBLE_MS } from "../../game/online/multiplayer";
import {
  acceptPartyInvite, declinePartyInvite, emptyPartyState, findMemberByName, inviteToParty, partyViewsFromWorld,
} from "../../game/online/party";
import { partySpell } from "../../game/content/partySpells";
import { POWER_WORDS } from "../../game/voice/powerWords";
import { playBlockedSfx, playHealSfx, playSkillUpSfx } from "../../game/audio/sfx";
import { trainMagic } from "../../game/player/skills";
import { EXTRA_TRAINER_SPELLS, hasLearnedSpell, unlearnedSpellMessage } from "../../game/player/spells";
import type { GameState } from "../../game/types";
import type { State } from "./useGameState";
import type { Feedback } from "./useFeedback";
import type { MonsterTurn } from "./useMonsterTurn";

/** Chat, party and the spells cast on friends. */
export function useParty(app: State & Feedback & MonsterTurn) {
  const {
    tauntedByRef, threatRef,
    langRef, onlineEnabledRef, mmoStatus, gameRef, playerIdRef, seenPacketsRef, setChatMessages, setChatOpen,
    localSpeechRef, peersRef, partyRef, setParty, aidReadyAtRef, setGame, runActionRef, lastTauntAtRef, tauntsRef,
    speak, nextPacketId, publishMmo, pushGameLog, pushFx, pushCombatFx, scheduleCounterattack,
  } = app;

  const sendWorldChat = useCallback(
    (raw: string): string => {
      const text = raw.trim().slice(0, 140);
      const curLang = langRef.current;
      if (!text) {
        return curLang === "pt" ? "Digite uma mensagem para o chat." : "Type a chat message.";
      }
      if (!onlineEnabledRef.current || mmoStatus !== "online") {
        const msg =
          curLang === "pt"
            ? "Chat mundial indisponível enquanto estiver offline."
            : "World chat is unavailable while offline.";
        speak(msg);
        return msg;
      }
      const player = gameRef.current.player;
      const packet: ChatPacket = {
        type: "chat",
        packetId: nextPacketId(),
        id: playerIdRef.current,
        name: gameRef.current.profileName,
        text,
        x: player.x,
        y: player.y,
        updatedAt: Date.now(),
      };
      seenPacketsRef.current.add(packet.packetId);
      setChatMessages((prev) => [...prev.slice(-39), packet]);
      setChatOpen(true);
      localSpeechRef.current = {
        text: packet.text,
        until: Date.now() + SPEECH_BUBBLE_MS,
        x: packet.x,
        y: packet.y,
      };
      publishMmo(packet);
      return curLang === "pt" ? `Você disse: ${text}` : `You said: ${text}`;
    },
    [mmoStatus, nextPacketId, publishMmo, speak],
  );

  const onlinePeers = useCallback(() => Object.values(peersRef.current), []);

  const invitePartyByName = useCallback(
    (name: string): string => {
      const curLang = langRef.current;
      const peer = findMemberByName(onlinePeers(), name);
      if (!peer) {
        const msg = curLang === "pt" ? `Nenhum jogador online chamado ${name}.` : `No online player named ${name}.`;
        speak(msg);
        return msg;
      }
      const invited = inviteToParty(
        partyRef.current,
        { fromId: playerIdRef.current, fromName: gameRef.current.profileName, toId: peer.id },
        onlinePeers().map((entry) => entry.id),
      );
      if (!invited.ok) {
        const msg = curLang === "pt" ? "Não foi possível convidar para o grupo." : "Could not invite that player to the party.";
        speak(msg);
        return msg;
      }
      partyRef.current = invited.party;
      setParty(invited.party);
      publishMmo({
        type: "party_invite",
        packetId: nextPacketId(),
        id: playerIdRef.current,
        fromName: gameRef.current.profileName,
        toId: peer.id,
        updatedAt: Date.now(),
      });
      const msg = curLang === "pt" ? `Convite de grupo enviado para ${peer.name}.` : `Party invite sent to ${peer.name}.`;
      speak(msg);
      return msg;
    },
    [nextPacketId, onlinePeers, publishMmo, speak],
  );

  const acceptParty = useCallback((): string => {
    const curLang = langRef.current;
    const invite = partyRef.current.pendingInvite;
    if (!invite) {
      const msg = curLang === "pt" ? "Nenhum convite de grupo pendente." : "No pending party invite.";
      speak(msg);
      return msg;
    }
    const accepted = acceptPartyInvite(partyRef.current, playerIdRef.current);
    partyRef.current = accepted.party;
    setParty(accepted.party);
    publishMmo({
      type: "party_accept",
      packetId: nextPacketId(),
      id: playerIdRef.current,
      toId: invite.fromId,
      memberIds: accepted.memberIds,
      updatedAt: Date.now(),
    });
    const msg = curLang === "pt" ? `Você entrou no grupo de ${invite.fromName}.` : `You joined ${invite.fromName}'s party.`;
    speak(msg);
    return msg;
  }, [nextPacketId, publishMmo, speak]);

  const declineParty = useCallback((): string => {
    const invite = partyRef.current.pendingInvite;
    const next = declinePartyInvite(partyRef.current);
    partyRef.current = next;
    setParty(next);
    if (invite) {
      publishMmo({
        type: "party_decline",
        packetId: nextPacketId(),
        id: playerIdRef.current,
        toId: invite.fromId,
        updatedAt: Date.now(),
      });
    }
    const msg = langRef.current === "pt" ? "Convite de grupo recusado." : "Party invite declined.";
    speak(msg);
    return msg;
  }, [nextPacketId, publishMmo, speak]);

  const leaveCurrentParty = useCallback((): string => {
    publishMmo({
      type: "party_leave",
      packetId: nextPacketId(),
      id: playerIdRef.current,
      updatedAt: Date.now(),
    });
    const next = emptyPartyState();
    partyRef.current = next;
    setParty(next);
    const msg = langRef.current === "pt" ? "Você saiu do grupo." : "You left the party.";
    speak(msg);
    return msg;
  }, [nextPacketId, publishMmo, speak]);

  /** Party spells: who they reach is worked out in coop.ts; here they are paid for, sent and shown. */
  const castPartySpell = useCallback(
    (spellId = "exura_sio", name?: string): string => {
      const curLang = langRef.current;
      const pt = curLang === "pt";
      const def = partySpell(spellId)!;
      const spName = pt ? def.spell.namePt : def.spell.name;
      const state = gameRef.current;
      const refuse = (msg: string) => {
        speak(msg);
        pushGameLog("blocked", msg);
        playBlockedSfx();
        return msg;
      };
      if (state.player.dead) return refuse(pt ? "Você está caído e não pode lançar magias." : "You are down and cannot cast.");
      if (state.hunt) return refuse(pt ? "Você está em uma masmorra AFK. Volte primeiro." : "You are in an AFK dungeon. Come back first.");
      if (!hasLearnedSpell(state.player, spellId)) return refuse(unlearnedSpellMessage(def.spell, state.player, curLang));
      const now = Date.now();
      const readyAt = aidReadyAtRef.current[spellId] ?? 0;
      const turn = state.activeMonsterUid ? (state.combatTurn ?? startCombatTurn(false, state.player)) : null;
      const gate = canSpendAction(turn, "spell");
      if (!gate.ok) {
        return refuse(gate.reason === "spelled"
          ? pt ? "Você já lançou uma magia neste turno." : "You already cast a spell this turn."
          : pt ? "Aguarde o contra-ataque do monstro." : "Wait for the monster counterattack.");
      }
      const members = partyViewsFromWorld(playerIdRef.current, state.player, state.profileName, partyRef.current, peersRef.current);
      const plan = planAid(state.player, playerIdRef.current, state.profileName, members, def, now, readyAt, name, Math.random());
      if (!plan.ok) {
        const seconds = Math.ceil((readyAt - now) / 1000);
        return refuse({
          vocation: pt ? `REGRA BLOQUEADA: ${spName} é de outro tipo de Curandeiro.` : `RULE BLOCKED: ${spName} belongs to another kind of Healer.`,
          mana: pt ? `SEM MANA! ${spName} precisa de ${def.spell.manaCost} MP.` : `NO MANA! ${spName} needs ${def.spell.manaCost} MP.`,
          wait: pt ? `${spName} ainda não está pronta. Espere ${seconds}s.` : `${spName} is not ready. Wait ${seconds}s.`,
          target: pt ? "Nenhum membro do grupo próximo." : "No party member nearby.",
          fallen: pt ? "Ninguém do grupo está caído por perto." : "Nobody in the party has fallen nearby.",
        }[plan.reason]);
      }
      aidReadyAtRef.current[spellId] = now + def.waitMs;
      const trained = trainMagic(plan.player, def.spell.manaCost, curLang);
      if (trained.advanced) playSkillUpSfx();
      let { player } = trained;
      let { effects } = state;
      pushFx(player.x, player.y - 1, POWER_WORDS[spellId], "#ffb03a");
      const fxKind = def.aid === "ward" ? "shield_wave" : def.aid === "bless" ? "blessing" : def.aid === "regen" ? "regen_sparkles" : "heal_sparkles";
      const label = { heal: `+${plan.amount}`, cleanse: `+${plan.amount}`, regen: `+${plan.amount}`, ward: pt ? "PROTEGIDO" : "PROTECTED", bless: pt ? "ABENÇOADO" : "BLESSED", revive: pt ? "DE PÉ!" : "RISE!", prism: `PRISMA ${plan.amount}%` }[def.aid];
      if (def.aid === "heal" || def.aid === "regen") threatRef.current = healThreat(threatRef.current, playerIdRef.current, plan.amount * plan.targets.length);
      for (const target of plan.targets) {
        pushCombatFx(fxKind, player.x, player.y, target.x, target.y, spellPower(def.spell));
        pushFx(target.x, target.y, label, "#16a34a");
        if (target.id === playerIdRef.current) {
          const mine = receiveAid(player, effects, def.aid, plan.amount);
          player = mine.player;
          effects = mine.effects;
          continue;
        }
        const packet = { packetId: nextPacketId(), id: playerIdRef.current, healerName: state.profileName, targetId: target.id, x: target.x, y: target.y, updatedAt: now };
        publishMmo(def.aid === "heal" ? { type: "party_heal", ...packet, amount: Math.max(1, plan.amount) } : { type: "party_aid", ...packet, aid: def.aid, amount: plan.amount });
      }
      const spent = turn ? spendAction(turn, "spell") : null;
      const next: GameState = { ...state, player, effects, combatTurn: spent ? { ...spent, autoAttack: false } : state.combatTurn };
      gameRef.current = next;
      setGame(next);
      for (const line of trained.messages) pushGameLog("system", line);
      if (spent?.waitingCounter && state.activeMonsterUid) scheduleCounterattack(state.activeMonsterUid, curLang);
      playHealSfx();
      const who = plan.targets.map((target) => (target.id === playerIdRef.current ? (pt ? "você" : "you") : target.name)).join(", ");
      const msg = `${spName} → ${who}: ${label} (-${def.spell.manaCost} MP).`;
      pushGameLog("loot", msg);
      speak(pt ? `${spName} em ${who}.` : `${spName} on ${who}.`);
      return msg;
    },
    [nextPacketId, publishMmo, pushCombatFx, pushFx, pushGameLog, scheduleCounterattack, speak],
  );

  /** Giving up costs the key and the loot, so it has to be said twice. */
  const quitAskedRef = useRef(0);
  const askToQuitCrawl = useCallback((): string => {
    const { player, activeMonsterUid } = gameRef.current;
    const costly = player.run?.sealed && player.run.alive.length > 0 && !activeMonsterUid;
    if (costly && Date.now() - quitAskedRef.current > 15_000) {
      quitAskedRef.current = Date.now();
      const msg = langRef.current === "pt" ? "Desistir perde a chave e tudo o que está no baú. Repita para confirmar." : "Giving up loses the key and everything in the chest. Repeat to confirm.";
      speak(msg);
      pushGameLog("system", msg);
      return msg;
    }
    quitAskedRef.current = 0;
    return runActionRef.current({ type: "crawl_quit" });
  }, [pushGameLog, speak]);

  const castExetaRes = useCallback((): string => {
    const curLang = langRef.current;
    if (!hasLearnedSpell(gameRef.current.player, "exeta_res")) {
      const tauntSpell = EXTRA_TRAINER_SPELLS.find((entry) => entry.spell.id === "exeta_res")!.spell;
      const msg = unlearnedSpellMessage(tauntSpell, gameRef.current.player, curLang);
      speak(msg);
      pushGameLog("blocked", msg);
      return msg;
    }
    const result = tryCastExetaRes(gameRef.current.player, Date.now(), lastTauntAtRef.current);
    if (!result.ok) {
      const msg =
        result.reason === "vocation"
          ? curLang === "pt"
            ? "REGRA BLOQUEADA: Exeta Res é exclusiva do Guardião."
            : "RULE BLOCKED: Exeta Res is Guardian-only."
          : result.reason === "cooldown"
            ? curLang === "pt"
              ? "Exeta Res ainda está em recarga."
              : "Exeta Res is still on cooldown."
            : curLang === "pt"
              ? `SEM MANA! Exeta Res precisa de ${TAUNT_MANA_COST} MP.`
              : `NO MANA! Exeta Res needs ${TAUNT_MANA_COST} MP.`;
      speak(msg);
      pushGameLog("blocked", msg);
      return msg;
    }
    lastTauntAtRef.current = Date.now();
    const trainedTaunt = trainMagic(result.player, TAUNT_MANA_COST, curLang);
    if (trainedTaunt.advanced) playSkillUpSfx();
    const next: GameState = { ...gameRef.current, player: trainedTaunt.player };
    gameRef.current = next;
    setGame(next);
    if (trainedTaunt.messages.length > 0) {
      for (const line of trainedTaunt.messages) pushGameLog("system", line);
    }
    tauntedByRef.current = { id: playerIdRef.current, until: Date.now() + TAUNT_HOLD_MS };
    tauntsRef.current = applyTaunt(tauntsRef.current, {
      guardianId: playerIdRef.current,
      x: result.player.x,
      y: result.player.y,
      turnsLeft: TAUNT_TURNS,
      radius: TAUNT_RADIUS,
    });
    publishMmo({
      type: "taunt",
      packetId: nextPacketId(),
      id: playerIdRef.current,
      x: result.player.x,
      y: result.player.y,
      radius: TAUNT_RADIUS,
      turns: TAUNT_TURNS,
      updatedAt: Date.now(),
    });
    pushCombatFx("shield_wave", result.player.x, result.player.y, result.player.x, result.player.y);
    pushFx(result.player.x, result.player.y, "EXETA RES", "#f5c542");
    const msg =
      curLang === "pt"
        ? `Você provocou os monstros próximos com Exeta Res (-${TAUNT_MANA_COST} MP).`
        : `You taunted nearby monsters with Exeta Res (-${TAUNT_MANA_COST} MP).`;
    pushGameLog("combat", msg);
    speak(msg);
    return msg;
  }, [nextPacketId, publishMmo, pushCombatFx, pushFx, pushGameLog, speak]);

  return {
    onlinePeers,
    sendWorldChat,
    invitePartyByName,
    acceptParty,
    declineParty,
    leaveCurrentParty,
    castPartySpell,
    castExetaRes,
    askToQuitCrawl,
  };
}

export type Party = ReturnType<typeof useParty>;
