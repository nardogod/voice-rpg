import type { BattleHook } from "./useBattle";
import { battleOf, fresh } from "../../game/battle/state";
import { useCallback, useEffect, useRef } from "react";
import { CRAWLS, doorMs, isCrawlMonster, type CrawlId } from "../../game/adventure/crawl";
import { MOST_GRADE, isRule } from "../../game/adventure/grades";
import { settleRolls, showPrize } from "../../game/adventure/groupChest";
import { pickTarget, winnersOf, type GroupMember, type GroupPrize, type Wants } from "../../game/adventure/groupLoot";
import { playUiSfx, playVictorySfx } from "../../game/audio/sfx";
import { ITEMS, MONSTERS } from "../../game/content/data";
import { inSight } from "../../game/helpers";
import type { CrawlPacket } from "../../game/online/multiplayer";
import type { GameState, LogEntry } from "../../game/types";
import type { Actions } from "./useActions";
import type { Feedback } from "./useFeedback";
import type { State } from "./useGameState";

const TICK_MS = 1000;
/** A hunted player who does nothing is hit anyway after this long. */

/**
 * A dungeon several people walk together. Everybody plays their own turns; one of them, the first by
 * name, also decides who each monster is after and closes the sharing of the chest. If that one
 * leaves, the next takes over, because everybody hears the same blows.
 */
export function useCrawlGroup(app: State & Feedback & BattleHook & Actions) {
  const {
    game, gameRef, setGame, peersRef, partyRef, playerIdRef, langRef, threatRef, tauntedByRef, crawlInboxRef, openDoor, setOpenDoor, setNowMs,
    publishMmo, nextPacketId, speak, pushFx,
  } = app;
  const runId = game.player.run?.group;
  const rolls = game.player.run?.rolls;
  const wantsRef = useRef<Wants>({});
  const spotsRef = useRef<Record<string, string>>({});

  const send = useCallback(
    (kind: CrawlPacket["kind"], data: unknown, id = gameRef.current.player.run?.group) => {
      if (id) publishMmo({ type: "crawl", packetId: nextPacketId(), id: playerIdRef.current, runId: id, kind, data: JSON.stringify(data), updatedAt: Date.now() });
    },
    [publishMmo, nextPacketId],
  );
  /** Changes the state from outside an action, with something to read in the log. */
  const change = useCallback((edit: (state: GameState) => { state: GameState; text?: string } | null) => {
    let said = "";
    setGame((prev: GameState) => {
      const result = edit(prev);
      if (!result) return prev;
      let next = result.state;
      if (result.text) {
        said = result.text;
        next = { ...next, logs: [{ id: next.nextLogId, kind: "narrator", text: result.text } satisfies LogEntry, ...next.logs].slice(0, 30), nextLogId: next.nextLogId + 1 };
      }
      gameRef.current = next;
      return next;
    });
    window.setTimeout(() => { if (said) speak(said); }, 0);
  }, [speak]);

  const members = useCallback((): (GroupMember & { hp: number; x: number; y: number })[] => {
    const { player } = gameRef.current;
    const id = player.run?.group;
    const friends = Object.values(peersRef.current).filter((peer) => id && peer.run === id);
    return [{ id: playerIdRef.current, vocation: player.vocation, branch: player.branch, hp: player.dead ? 0 : player.hp, x: player.x, y: player.y }, ...friends].sort((a, b) => a.id.localeCompare(b.id));
  }, []);

  const settle = useCallback((winners: string[], people: number) => {
    change((state) => {
      const { ok, state: next, message } = settleRolls(state, playerIdRef.current, winners, people, langRef.current);
      return ok ? { state: next, text: message } : null;
    });
    playVictorySfx(false);
  }, [change]);

  crawlInboxRef.current = (packet) => {
    let data: unknown;
    try {
      data = JSON.parse(packet.data);
    } catch {
      return;
    }
    const pt = langRef.current === "pt";
    const { player } = gameRef.current;
    if (packet.kind === "open") {
      const { crawl, name, grade, rules } = data as { crawl: CrawlId; name: string; grade?: unknown; rules?: unknown };
      if (player.run || !Object.hasOwn(CRAWLS, crawl) || !partyRef.current.memberIds.includes(packet.id)) return;
      setOpenDoor({ crawl, runId: packet.runId, openedAt: Date.now(), hostName: String(name).slice(0, 24), grade: Math.max(0, Math.min(MOST_GRADE, Math.floor(Number(grade)) || 0)), rules: Array.isArray(rules) ? rules.filter(isRule).slice(0, 3) : [] });
      const text = pt ? `${name} abriu uma masmorra. Clique em Entrar ou diga "entrar", de onde estiver, em até ${doorMs(CRAWLS[crawl]) / 1000} segundos.` : `${name} opened a dungeon. Click Follow or say "enter", from anywhere, within ${doorMs(CRAWLS[crawl]) / 1000} seconds.`;
      change((state) => ({ state, text }));
      playUiSfx();
      return;
    }
    if (player.run?.group !== packet.runId) return;
    if (packet.kind === "move") {
      const spots = data as Record<string, [number, number, number]>;
      app.toldRef.current = app.toldRef.current.map((monster) => (spots[monster.uid] ? { ...monster, hp: Math.min(monster.hp, spots[monster.uid][2]) } : monster));
      change((state) => ({ state: { ...state, monsters: state.monsters.map((monster) => {
        const spot = spots[monster.uid];
        return spot && state.player.run?.targets?.[monster.uid] !== "me" ? { ...monster, x: spot[0], y: spot[1], hp: Math.min(monster.hp, spot[2]) } : monster;
      }) } }));
    } else if (packet.kind === "sync") {
      const { targets, alive } = data as { targets: Record<string, string>; alive: string[] };
      const mine = Object.fromEntries(Object.entries(targets).map(([uid, id]) => [uid, id === playerIdRef.current ? "me" : id]));
      if (JSON.stringify(mine) !== JSON.stringify(player.run.targets ?? {})) change((state) => (state.player.run ? { state: { ...state, player: { ...state.player, run: { ...state.player.run, targets: mine } } } } : null));
      // A last blow that got lost on the way still counts.
      if (player.run.sealed) for (const uid of player.run.alive) if (!alive.includes(uid)) app.runActionRef.current({ type: "crawl_fallen", uid });
    } else if (packet.kind === "chest") {
      const prize = data as GroupPrize;
      if (!prize.items?.every((item) => ITEMS[item.id])) return;
      change((state) => (state.player.run?.rolls ? null : { state: showPrize(state, prize), text: pt ? "O baú foi aberto! Para cada item, diga quero ou passo." : "The chest is open! For each item, say want or pass." }));
    } else if (packet.kind === "want") {
      wantsRef.current = { ...wantsRef.current, [packet.id]: data as (boolean | null)[] };
    } else if (packet.kind === "award") {
      const { winners, people } = data as { winners: string[]; people: number };
      settle(winners, people);
    }
  };

  // The door: tell the party, and forget about it once it shuts.
  const enteredAt = game.player.run?.enteredAt;
  useEffect(() => {
    if (!runId) return;
    threatRef.current = {};
    wantsRef.current = {};
    spotsRef.current = {};
    const { run } = gameRef.current.player;
    if (run && !run.guest) send("open", { crawl: run.crawl, name: gameRef.current.profileName, grade: run.grade ?? 0, rules: run.rules ?? [] }, runId);
  }, [runId, enteredAt]);
  useEffect(() => {
    if (!openDoor) return;
    const timer = window.setTimeout(() => setOpenDoor(null), Math.max(0, openDoor.openedAt + doorMs(CRAWLS[openDoor.crawl]) - Date.now()));
    return () => window.clearTimeout(timer);
  }, [openDoor]);

  // What this player wants, whenever it changes; whoever opened the chest also shows what is in it.
  const mine = rolls?.mine;
  const shownRef = useRef<string | null>(null);
  useEffect(() => {
    if (!rolls || !runId) return;
    if (shownRef.current !== runId) {
      shownRef.current = runId;
      send("chest", rolls.prize);
    }
    wantsRef.current = { ...wantsRef.current, [playerIdRef.current]: rolls.mine };
    send("want", rolls.mine);
  }, [mine, runId]);

  useEffect(() => {
    if (!runId) return;
    const timer = window.setInterval(() => {
      const state = gameRef.current;
      const { run } = state.player;
      if (!run?.group) return;
      const group = members();
      const host = group[0].id === playerIdRef.current;
      const now = Date.now();

      if (run.rolls) {
        setNowMs(now);
        const decided = group.every((member) => wantsRef.current[member.id]?.every((want) => want !== null) && wantsRef.current[member.id].length === run.rolls!.prize.items.length);
        // The others only step in when the first one has gone silent.
        if ((host && (decided || now > run.rolls.until)) || now > run.rolls.until + 8000) {
          const winners = winnersOf(run.group, run.rolls.prize, group, wantsRef.current);
          send("award", { winners, people: group.length });
          settle(winners, group.length);
        }
        return;
      }

      const mine = state.monsters.filter((monster) => isCrawlMonster(monster.uid));
      if (host) {
        const targets: Record<string, string> = {};
        for (const monster of mine) {
          const row = threatRef.current[monster.uid];
          if (!row) continue;
          const near = group.filter((member) => member.hp > 0 && inSight(member.x, member.y, monster.x, monster.y)).map((member) => member.id);
          const before = run.targets?.[monster.uid];
          const taunter = tauntedByRef.current;
          const target = taunter && taunter.until > now && near.includes(taunter.id) ? taunter.id : pickTarget(row, near, before === "me" ? playerIdRef.current : before);
          if (target) targets[monster.uid] = target;
        }
        const local = Object.fromEntries(Object.entries(targets).map(([uid, id]) => [uid, id === playerIdRef.current ? "me" : id]));
        if (JSON.stringify(local) !== JSON.stringify(run.targets ?? {})) change((prev) => (prev.player.run ? { state: { ...prev, player: { ...prev.player, run: { ...prev.player.run, targets: local } } } } : null));
        send("sync", { targets, alive: run.alive });
      }

      // Whoever is hunted moves the monster for everybody.
      const moved = Object.fromEntries(mine.filter((monster) => gameRef.current.player.run?.targets?.[monster.uid] === "me" && spotsRef.current[monster.uid] !== `${monster.x},${monster.y}`).map((monster) => [monster.uid, [monster.x, monster.y, monster.hp]]));
      if (Object.keys(moved).length > 0) send("move", moved);
      for (const monster of mine) spotsRef.current[monster.uid] = `${monster.x},${monster.y}`;

      // Being hunted is a fight, wanted or not.
      const { player, battle } = gameRef.current;
      if (player.dead) return;
      const hunter = mine.find((monster) => player.run?.targets?.[monster.uid] === "me" && !battle?.foes[monster.uid] && inSight(monster.x, monster.y, player.x, player.y));
      if (hunter) {
        const tpl = MONSTERS[hunter.templateId];
        pushFx(player.x, player.y, "!", "#ff5a4a");
        change((prev) => ({
          state: { ...prev, battle: { ...battleOf(prev), foes: { ...battleOf(prev).foes, [hunter.uid]: fresh(Date.now()) } } },
          text: langRef.current === "pt" ? `${tpl.namePt} veio atrás de você!` : `${tpl.name} is coming for you!`,
        }));
      }
    }, TICK_MS);
    return () => window.clearInterval(timer);
  }, [runId]);
}
