import { celebrate } from "../../game/battle/wonders";
import { agree } from "../../game/online/spoils";
import { lengthText } from "../../game/battle/arts";
import { flushSync } from "react-dom";
import { stage } from "../../game/battle/stage";
import { choose, chosen } from "../../game/online/chosen";
import { dropScene } from "../../game/online/sharedWorld";
import { blessingsOf, battleOf, withAid } from "../../game/battle/state";
import { isCrawlMonster } from "../../game/adventure/crawl";
import { useCloud } from "./useCloud";
import { fxDuration } from "../../game/art/fx";
import { addThreat, healThreat } from "../../game/adventure/groupLoot";
import { TAUNT } from "../../game/battle/engine";
import { CLAIM_MS } from "../../game/online/sharedWorld";
import { useEffect } from "react";
import { applyHealToPlayer, receiveAid } from "../../game/combat/coop";
import {
  applyRemoteMonsterHit, applySharedXp, createMqttTransport, heardNow, PRESENCE_HEARTBEAT_MS, pruneStalePeers, type RemotePeer,
  shouldAwardSharedXp, SPEECH_BUBBLE_MS,
} from "../../game/online/multiplayer";
import { applyPartyRoster, declinePartyInvite, leaveParty, nearbyPartyCount, partyXpWithBonus, receivePartyInvite } from "../../game/online/party";
import { playHealSfx } from "../../game/audio/sfx";
import { confirmRemote, setRemoteOffer } from "../../game/online/trade";
import type { GameState, LogEntry } from "../../game/types";
import type { State } from "./useGameState";
import type { Feedback } from "./useFeedback";

/** The connection to the room: what arrives from other players and what is announced to them. */
export function useOnline(app: State & Feedback) {
  const {
    crawlInboxRef, sharedInboxRef, claimsRef, goneRef, turnsRef, threatRef, tauntedByRef, runActionRef,
    game, onlineEnabled, transportRef, setMmoStatus, setPeers, peersRef, playerIdRef, seenPacketsRef, pendingSpeechRef,
    setChatMessages, setChatOpen, localSpeechRef, combatFxRef, fxIdRef, fxRef, contributorsRef, heldMonstersRef,
    setGame, gameRef, creditedKillsRef, partyRef, langRef, setParty, calledRef, setIncomingTrade, tradeRef, setTrade,
    worldId, mmoStatus, peers, chatMessages, party, trade, presentLevelUp, pushCombatFx, pushFx, speak, publishMmo,
    nextPacketId, toldRef, felledRef, notify, closeTrade, finishTradeIfReady, publishPresence,
  } = app;

  // Once another device has the account, the character here leaves the world: it would stand there as a double.
  const away = useCloud().phase === "elsewhere";

  useEffect(() => {
    if (!game.started || !onlineEnabled || away) {
      transportRef.current?.disconnect();
      transportRef.current = null;
      setMmoStatus("offline");
      setPeers({});
      peersRef.current = {};
      return;
    }

    const transport = createMqttTransport(playerIdRef.current);
    transportRef.current = transport;
    transport.onStatus((status) => setMmoStatus(status));
    // What friends do counts at once: left for later, the fight on this screen goes on without it and it comes seconds late.
    const setNow: typeof setGame = (change) => flushSync(() => setGame(change));
    transport.onMessage((message) => {
      if (seenPacketsRef.current.has(message.packetId)) return;
      seenPacketsRef.current.add(message.packetId);
      if (seenPacketsRef.current.size > 400) {
        seenPacketsRef.current = new Set([...seenPacketsRef.current].slice(-200));
      }

      if (message.type === "presence") {
        if (message.id === playerIdRef.current) return;
        const pending = pendingSpeechRef.current[message.id];
        setPeers((prev) => {
          const current = prev[message.id];
          const next = {
            ...prev,
            [message.id]: {
              ...current,
              // Timed by this computer's clock: the other one may be minutes off, and would keep vanishing from the list.
              ...heardNow(message),
              speech: pending && pending.until > Date.now() ? pending.text : current?.speech,
              speechUntil: pending && pending.until > Date.now() ? pending.until : current?.speechUntil,
            },
          };
          peersRef.current = next;
          return next;
        });
        return;
      }

      if (message.type === "gone" || message.type === "scene" || message.type === "show") { sharedInboxRef.current(message); return; }

      if (message.type === "crawl") {
        if (message.id !== playerIdRef.current) crawlInboxRef.current(message);
        return;
      }

      if (message.type === "leave") {
        if (message.id === playerIdRef.current) return;
        setPeers((prev) => {
          const next = { ...prev };
          delete next[message.id];
          if (chosen().friend === message.id) choose({ friend: null });
          dropScene(message.id);
          peersRef.current = next;
          return next;
        });
        return;
      }

      if (message.type === "chat" && message.find) {
        if (message.id === playerIdRef.current) return;
        setChatMessages((prev) => [...prev.slice(-39), message]);
        celebrate(message.find, message, true, message.name);
        return;
      }

      if (message.type === "chat") {
        setChatMessages((prev) => [...prev.slice(-39), message]);
        setChatOpen(true);
        if (message.id === playerIdRef.current) {
          localSpeechRef.current = {
            text: message.text,
            until: Date.now() + SPEECH_BUBBLE_MS,
            x: message.x,
            y: message.y,
          };
          return;
        }
        const speechUntil = Date.now() + SPEECH_BUBBLE_MS;
        pendingSpeechRef.current[message.id] = { text: message.text, until: speechUntil };
        setPeers((prev) => {
          const current = prev[message.id];
          if (!current) return prev;
          const next = {
            ...prev,
            [message.id]: {
              ...current,
              speech: message.text,
              speechUntil,
              x: message.x,
              y: message.y,
            },
          };
          peersRef.current = next;
          return next;
        });
        return;
      }

      if (message.type === "fx") {
        if (message.attackerId === playerIdRef.current) return;
        combatFxRef.current.push({
          id: fxIdRef.current++,
          kind: message.kind,
          fromX: message.fromX,
          fromY: message.fromY,
          toX: message.toX,
          toY: message.toY,
          bornAt: Date.now(),
          durationMs: fxDuration(message.kind, message.power ?? 0),
          power: message.power ?? 0,
        });
        if (message.damage > 0) {
          fxRef.current.push({
            id: fxIdRef.current++,
            x: message.toX,
            y: message.toY,
            text: `-${message.damage}`,
            color: "#f87171",
            bornAt: Date.now(),
            durationMs: 1150,
          });
        }
        return;
      }

      if (message.type === "monster_hit") {
        if (message.attackerId === playerIdRef.current) return;
        const bucket = contributorsRef.current[message.uid] ?? new Set<string>();
        bucket.add(message.attackerId);
        contributorsRef.current[message.uid] = bucket;
        if (isCrawlMonster(message.uid)) threatRef.current = addThreat(threatRef.current, message.uid, message.attackerId, message.damage, peersRef.current[message.attackerId]?.branch);
        heldMonstersRef.current.set(message.uid, Date.now() + 8000);
        // The one it is after knows best where it stands.
        const mine = Boolean(battleOf(gameRef.current).foes[message.uid]) && (claimsRef.current.get(message.uid)?.until ?? 0) < Date.now();
        toldRef.current = applyRemoteMonsterHit(toldRef.current, message);
        setNow((prev) => {
          const here = mine ? prev.monsters.find((monster) => monster.uid === message.uid) : undefined;
          const next = { ...prev, monsters: applyRemoteMonsterHit(prev.monsters, here ? { ...message, x: here.x, y: here.y } : message) };
          gameRef.current = next;
          return next;
        });
        return;
      }

      if (message.type === "monster_kill") {
        // Respawned monsters reuse their uid, so only the packet id identifies a kill.
        if (creditedKillsRef.current.has(message.packetId)) return;
        creditedKillsRef.current.add(message.packetId);
        // On the list of the dead for everybody, whether or not whoever struck it down stays. Of two times, the later.
        if (!isCrawlMonster(message.uid)) { const at = Date.now() + (message.back ?? 110_000); const known = goneRef.current.get(message.uid); if (!known || known.at < at) goneRef.current.set(message.uid, { at, rare: message.rare === true }); }
        const local = gameRef.current;
        // Both struck the last blow before hearing of the other: each already has the prize.
        const standing = local.monsters.some((monster) => monster.uid === message.uid);
        const mineToo = !standing && (toldRef.current.some((monster) => monster.uid === message.uid) || (felledRef.current.get(message.uid) ?? 0) > Date.now() - 5000);
        toldRef.current = toldRef.current.filter((monster) => monster.uid !== message.uid);
        if (mineToo) { felledRef.current.set(message.uid, Date.now()); delete contributorsRef.current[message.uid]; return; }
        if (isCrawlMonster(message.uid)) {
          if (message.killerId !== playerIdRef.current) {
            runActionRef.current({ type: "crawl_fallen", uid: message.uid });
          }
          return;
        }
        const award = shouldAwardSharedXp({
          localId: playerIdRef.current,
          localX: local.player.x,
          localY: local.player.y,
          monsterX: message.x,
          monsterY: message.y,
          killerId: message.killerId,
          contributors: [...message.contributors, ...(contributorsRef.current[message.uid] ?? [])],
        });
        delete contributorsRef.current[message.uid];
        // Hunting together: whoever strikes last, each one near gets a prize of their own.
        const part = message.shares?.[playerIdRef.current];
        if (message.turns && partyRef.current.memberIds.includes(message.killerId)) turnsRef.current = agree(turnsRef.current, message.turns);
        const together = (award || part) && !local.player.dead && partyRef.current.memberIds.includes(message.killerId);
        if (together && (standing || part)) {
          runActionRef.current({ type: "pack_fallen", uid: message.uid, share: part ?? { gold: 0, items: [], materials: [] }, rare: message.rare });
          return;
        }
        setNow((prev) => {
          let player = prev.player;
          let logs = prev.logs;
          let nextLogId = prev.nextLogId;
          if (award && message.killerId !== playerIdRef.current) {
            const partyMembers = partyRef.current.memberIds
              .filter((id) => id !== playerIdRef.current)
              .map((id) => peersRef.current[id])
              .filter((peer): peer is RemotePeer => Boolean(peer));
            const partyCount = nearbyPartyCount(
              { id: playerIdRef.current, x: prev.player.x, y: prev.player.y },
              partyMembers,
              { x: message.x, y: message.y },
            );
            const sharedXp = partyXpWithBonus(
              message.xp,
              partyRef.current.memberIds.length >= 2 ? Math.max(partyCount, 2) : partyCount,
            );
            const shared = applySharedXp(player, sharedXp);
            player = shared.player;
            const text =
              langRef.current === "pt"
                ? `XP compartilhado: +${sharedXp} XP pela caçada em grupo.`
                : `Shared XP: +${sharedXp} XP from the group hunt.`;
            const lootLog: LogEntry = { id: nextLogId, kind: "loot", text };
            logs = [lootLog, ...logs].slice(0, 40);
            nextLogId += 1;
            if (shared.leveledUp) {
              presentLevelUp(player, shared.fromLevel, shared.toLevel, langRef.current);
            }
          }
          const next: GameState = {
            ...prev,
            player,
            monsters: prev.monsters.filter((monster) => monster.uid !== message.uid),
            activeMonsterUid: prev.activeMonsterUid === message.uid ? null : prev.activeMonsterUid,
            logs,
            nextLogId,
          };
          gameRef.current = next;
          return next;
        });
        return;
      }

      if (message.type === "monster_respawn") {
        setGame((prev) => {
          if (prev.monsters.some((monster) => monster.uid === message.uid)) return prev;
          const next: GameState = {
            ...prev,
            monsters: [
              ...prev.monsters,
              {
                uid: message.uid,
                templateId: message.templateId,
                x: message.x,
                y: message.y,
                hp: message.hp,
                maxHp: message.maxHp,
                ...(message.rare ? { rare: true } : {}),
              },
            ],
          };
          gameRef.current = next;
          return next;
        });
        return;
      }

      if (message.type === "party_invite") {
        if (message.toId !== playerIdRef.current) return;
        setParty((prev) => {
          const next = receivePartyInvite(prev, { fromId: message.id, fromName: message.fromName, toId: message.toId, memberIds: message.memberIds }, playerIdRef.current);
          partyRef.current = next;
          return next;
        });
        return;
      }

      if (message.type === "party_accept") {
        if (message.id !== playerIdRef.current && message.toId !== playerIdRef.current && !message.memberIds.includes(playerIdRef.current)) {
          return;
        }
        // Two friends may accept at once, each knowing only of itself: whoever invited puts them together and tells everybody.
        const asked = message.toId === playerIdRef.current;
        const kept = asked ? partyRef.current.memberIds.filter((id) => id === playerIdRef.current || peersRef.current[id]) : [];
        const next = applyPartyRoster([...kept, ...message.memberIds], playerIdRef.current);
        partyRef.current = next;
        setParty(next);
        const newcomer = asked ? peersRef.current[message.id]?.name : undefined;
        if (newcomer) notify(langRef.current === "pt" ? `${newcomer} entrou no seu grupo.` : `${newcomer} joined your party.`);
        if (asked && next.memberIds.some((id) => !message.memberIds.includes(id))) {
          publishMmo({ type: "party_accept", packetId: nextPacketId(), id: playerIdRef.current, toId: message.id, memberIds: next.memberIds, updatedAt: Date.now() });
        }
        return;
      }

      if (message.type === "party_decline") {
        if (message.toId !== playerIdRef.current) return;
        const who = peersRef.current[message.id]?.name;
        if (who) notify(langRef.current === "pt" ? `${who} recusou o convite.` : `${who} declined the invitation.`);
        setParty((prev) => {
          const next = declinePartyInvite(prev);
          partyRef.current = next;
          return next;
        });
        return;
      }

      if (message.type === "party_leave") {
        setParty((prev) => {
          const next = leaveParty(prev, message.id, playerIdRef.current);
          partyRef.current = next;
          return next;
        });
        return;
      }

      if (message.type === "party_heal") {
        const local = gameRef.current;
        pushCombatFx("heal_sparkles", message.x, message.y, message.x, message.y);
        threatRef.current = healThreat(threatRef.current, message.id, message.amount);
        if (message.targetId === playerIdRef.current) {
          setNow((prev) => {
            if (prev.player.dead) return prev;
            const applied = applyHealToPlayer(prev.player, message.amount);
            if (applied.healed <= 0) return prev;
            const text =
              langRef.current === "pt"
                ? `${message.healerName} curou você: +${applied.healed} HP (${applied.player.hp}/${applied.player.maxHp}).`
                : `${message.healerName} healed you: +${applied.healed} HP (${applied.player.hp}/${applied.player.maxHp}).`;
            const next: GameState = {
              ...prev,
              player: applied.player,
              logs: [{ id: prev.nextLogId, kind: "loot" as const, text }, ...prev.logs].slice(0, 40),
              nextLogId: prev.nextLogId + 1,
            };
            gameRef.current = next;
            return next;
          });
          pushFx(local.player.x, local.player.y, String(message.amount), "#16a34a", "heal");
          playHealSfx();
        } else {
          const peer = peersRef.current[message.targetId];
          pushFx(peer?.x ?? message.x, peer?.y ?? message.y, String(message.amount), "#16a34a", "heal");
        }
        return;
      }

      if (message.type === "party_aid") {
        pushCombatFx(message.aid === "ward" ? "shield_wave" : message.aid === "bless" ? "blessing" : "heal_sparkles", message.x, message.y, message.x, message.y);
        if (message.targetId !== playerIdRef.current || !partyRef.current.memberIds.includes(message.id)) return;
        const { seconds } = message;
        const time = lengthText(seconds ?? { ward: 90, bless: 90, regen: 45, prism: 8 }[message.aid as string] ?? 60, langRef.current);
        // Standing on holy ground is felt all the time and told once in a while.
        if (seconds && seconds < 2) { setGame((prev) => (gameRef.current = { ...prev, battle: withAid(battleOf(prev), message.aid, Date.now(), seconds) })); return; }
        const pt = langRef.current === "pt";
        const said = {
          ward: seconds ? (pt ? `protegeu você: metade do dano por ${time}.` : `shields you: half damage for ${time}.`) : pt ? `protegeu você: 20% menos dano por ${time}.` : `shields you: 20% less damage for ${time}.`,
          might: pt ? `deu força a você: 20% mais dano por ${time}.` : `gives you strength: 20% more damage for ${time}.`,
          aegis: pt ? `deu defesa a você: 20% menos dano por ${time}.` : `gives you defence: 20% less damage for ${time}.`,
          flow: pt ? `deixou a sua vida voltando por ${time}.` : `keeps your health coming back for ${time}.`,
          bless: seconds ? (pt ? `abençoou você: +50% de dano por ${time}.` : `blesses you: +50% damage for ${time}.`) : pt ? `abençoou você: 20% mais dano por ${time}.` : `blesses you: 20% more damage for ${time}.`,
          cleanse: pt ? "tirou o veneno e a teia de você." : "clears poison and web from you.",
          regen: pt ? `deixou você se curando por ${time}.` : `leaves you healing for ${time}.`,
          prism: pt ? `cobriu você com o Prisma: ${message.amount}% a menos de magia por 8 segundos.` : `covered you with a Prism: ${message.amount}% less magic for 8 seconds.`,
          revive: pt ? "levantou você! O XP perdido voltou, e seus itens estão na lápide." : "raised you! Your lost XP is back, and your items are in the gravestone.",
        }[message.aid];
        const state = gameRef.current;
        const got = receiveAid(state.player, state.effects, message.aid, message.amount, state.deathReport);
        if (!got.ok) return;
        const next: GameState = {
          ...state,
          player: got.player,
          battle: withAid(battleOf(state), message.aid, Date.now(), seconds),
          deathReport: message.aid === "revive" ? null : state.deathReport,
          logs: [{ id: state.nextLogId, kind: "loot" as const, text: `${message.healerName} ${said}` }, ...state.logs].slice(0, 40),
          nextLogId: state.nextLogId + 1,
        };
        gameRef.current = next;
        setGame(next);
        if (got.healed > 0) pushFx(got.player.x, got.player.y, String(got.healed), "#16a34a", "heal");
        playHealSfx();
        speak(`${message.healerName} ${said}`);
        return;
      }

      if (message.type === "taunt") {
        if (message.id === playerIdRef.current) return;
        tauntedByRef.current = { id: message.id, until: Date.now() + TAUNT.hold };
        // Out in the open the one a monster is after moves it: from now on that is the guardian.
        for (const uid of message.foes) { calledRef.current.delete(uid); claimsRef.current.set(uid, { by: message.id, until: Date.now() + CLAIM_MS * 2 }); }
        pushCombatFx("shield_wave", message.x, message.y, message.x, message.y);
        pushFx(message.x, message.y, "EXETA RES", "#f5c542");
        return;
      }

      if (message.type === "trade_request") {
        if (message.toId !== playerIdRef.current) return;
        setIncomingTrade({ tradeId: message.tradeId, fromId: message.id, fromName: message.fromName });
        return;
      }

      if (message.type === "trade_accept") {
        const current = tradeRef.current;
        if (!current || current.tradeId !== message.tradeId || message.id !== current.partnerId) return;
        if (current.status !== "pending") return;
        const next = { ...current, status: "open" as const };
        tradeRef.current = next;
        setTrade(next);
        setIncomingTrade(null);
        return;
      }

      if (message.type === "trade_decline" || message.type === "trade_cancel") {
        const current = tradeRef.current;
        if (current && current.tradeId === message.tradeId && message.id === current.partnerId) {
          // Answer, so a partner who cancelled after confirming knows it did not complete here.
          if (!current.cancelling) {
            publishMmo({
              type: "trade_cancel",
              packetId: nextPacketId(),
              id: playerIdRef.current,
              tradeId: current.tradeId,
              updatedAt: Date.now(),
            });
          }
          closeTrade();
        }
        setIncomingTrade((prev) => (prev?.tradeId === message.tradeId && prev.fromId === message.id ? null : prev));
        return;
      }

      if (message.type === "trade_offer") {
        const current = tradeRef.current;
        if (!current || current.tradeId !== message.tradeId || message.id !== current.partnerId) return;
        const next = setRemoteOffer(current, { stacks: message.stacks }, message.rev);
        tradeRef.current = next;
        setTrade(next);
        return;
      }

      if (message.type === "trade_confirm") {
        const current = tradeRef.current;
        if (!current || current.tradeId !== message.tradeId || message.id !== current.partnerId) return;
        const next = confirmRemote(current, message.senderRev, message.receiverRev);
        tradeRef.current = next;
        setTrade(next);
        finishTradeIfReady(next);
      }
    });

    let cancelled = false;
    const connect = async () => {
      try {
        await transport.connect(worldId);
        if (cancelled) return;
        publishPresence();
      } catch {
        if (!cancelled) setMmoStatus("offline");
      }
    };
    void connect();

    const heartbeat = window.setInterval(() => {
      publishPresence();
      setPeers((prev) => {
        const next = pruneStalePeers(prev);
        peersRef.current = next;
        return next;
      });
    }, PRESENCE_HEARTBEAT_MS);

    const leave = () => {
      transport.publish({
        type: "leave",
        packetId: nextPacketId(),
        id: playerIdRef.current,
        updatedAt: Date.now(),
      });
    };
    window.addEventListener("beforeunload", leave);
    window.addEventListener("pagehide", leave);

    return () => {
      cancelled = true;
      window.clearInterval(heartbeat);
      window.removeEventListener("beforeunload", leave);
      window.removeEventListener("pagehide", leave);
      leave();
      transport.disconnect();
      if (transportRef.current === transport) transportRef.current = null;
    };
  }, [game.started, onlineEnabled, away, worldId, presentLevelUp, publishPresence, finishTradeIfReady, closeTrade]);

  useEffect(() => {
    if (!game.started || !onlineEnabled || mmoStatus !== "online") return;
    publishPresence();
  }, [
    game.started,
    onlineEnabled,
    mmoStatus,
    game.player.x,
    game.player.y,
    game.player.facing,
    game.player.hp,
    game.player.maxHp,
    game.player.level,
    game.player.vocation,
    game.player.branch,
    game.player.equipment,
    game.player.light,
    game.hunt === null,
    blessingsOf(battleOf(game), Date.now()).join(),
    game.profileName,
    publishPresence,
  ]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const snapshot = {
      status: mmoStatus,
      worldId,
      onlineCount: 1 + Object.keys(peers).length,
      peers: Object.values(peers).map((peer) => ({ id: peer.id, name: peer.name, x: peer.x, y: peer.y, hp: peer.hp })),
      chat: chatMessages.map((entry) => ({ name: entry.name, text: entry.text })),
      player: {
        x: game.player.x,
        y: game.player.y,
        name: game.profileName,
        hp: game.player.hp,
        maxHp: game.player.maxHp,
        gold: game.player.gold,
        inventory: game.player.inventory.map((entry) => ({ id: entry.item.id, qty: entry.qty })),
      },
      party: party.memberIds,
      pendingParty: party.pendingInvite,
      trade: trade
        ? {
            status: trade.status,
            myConfirmed: trade.myConfirmed,
            theirConfirmed: trade.theirConfirmed,
            myOffer: trade.myOffer.stacks,
            theirOffer: trade.theirOffer.stacks,
          }
        : null,
      monsters: () => gameRef.current.monsters.map(({ uid, x, y, hp }) => ({ uid, x, y, hp })),
      shown: () => stage().map(({ event }) => event),
      wound: (amount: number) => {
        setGame((prev) => {
          const next = { ...prev, player: { ...prev.player, hp: Math.max(1, prev.player.hp - Math.max(1, amount)) } };
          gameRef.current = next;
          return next;
        });
      },
    };
    (window as Window & { __voiceRpgMmo?: typeof snapshot }).__voiceRpgMmo = snapshot;
  }, [mmoStatus, worldId, peers, chatMessages, game.player, game.profileName, party, trade]);
}
