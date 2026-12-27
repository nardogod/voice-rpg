import { useCallback, useEffect, useRef } from "react";
import { isCrawlMonster } from "../../game/adventure/crawl";
import { battleOf } from "../../game/battle/state";
import type { Happening } from "../../game/battle/engine";
import { show3d } from "../../game/battle/stage";
import { RARE_SPAWN, canBeRare, fullHealth } from "../../game/combat/might";
import { INITIAL_SPAWNS } from "../../game/content/data";
import { CLAIM_MS, NEAR, SCENE_MS, goneList, learnGone, setScene, setWorldClock, toShow, yieldsTo, type SharedPacket } from "../../game/online/sharedWorld";
import type { GameState, MapMonster } from "../../game/types";
import type { State } from "./useGameState";
import type { Feedback } from "./useFeedback";

const SPAWNS = new Map(INITIAL_SPAWNS.map((spawn) => [spawn.uid, spawn]));

/** Keeps the monsters, the dead and the fights the same for everybody in the room. */
export function useSharedWorld(app: State & Feedback) {
  const { game, gameRef, setGame, peersRef, playerIdRef, publishMmo, nextPacketId, mmoStatus, claimsRef, goneRef, sharedInboxRef, heldMonstersRef, toldRef, felledRef, contributorsRef, pushFx } = app;
  const showsRef = useRef<Happening[]>([]);
  const toldSceneRef = useRef(false);

  /** Whether a friend is the one moving this monster. */
  const isTheirs = useCallback((uid: string): boolean => (claimsRef.current.get(uid)?.until ?? 0) > Date.now(), [claimsRef]);
  /** The dungeon this player shares, "" in the open, or null where nobody else can be. */
  const placeOf = (state: GameState): string | null => (state.player.run ? state.player.run.group ?? null : "");
  const someoneNear = useCallback((): boolean => { const { x, y } = gameRef.current.player; return Object.values(peersRef.current).some((peer) => Math.abs(peer.x - x) <= NEAR && Math.abs(peer.y - y) <= NEAR); }, [gameRef, peersRef]);

  /** A monster has fallen here: it goes on the list of the dead with the time it comes back. */
  const bury = useCallback((uid: string, delay: number, rare?: boolean) => {
    const spawn = SPAWNS.get(uid);
    if (!spawn) return;
    const at = Date.now() + delay;
    const known = goneRef.current.get(uid);
    if (known && known.at >= at) return;
    goneRef.current.set(uid, { at, rare: rare ?? (canBeRare(spawn.templateId) && Math.random() < RARE_SPAWN) });
  }, [goneRef]);

  /** What the painter of this screen was just told is told to the friends as well. */
  const tellShow = useCallback((out: readonly Happening[]) => { showsRef.current.push(...toShow(out, gameRef.current.player)); if (showsRef.current.length > 80) showsRef.current.splice(0, showsRef.current.length - 80); }, [gameRef]);

  // The dead get up by the list, on every screen by itself: nobody has to be here to bring them back.
  useEffect(() => {
    if (!game.started) return;
    const timer = window.setInterval(() => {
      const now = Date.now();
      const { player, monsters } = gameRef.current;
      const back: MapMonster[] = [];
      for (const [uid, { at, rare }] of goneRef.current) {
        const spawn = SPAWNS.get(uid);
        if (!spawn) { goneRef.current.delete(uid); continue; }
        if (at > now) continue;
        if (monsters.some((monster) => monster.uid === uid)) { goneRef.current.delete(uid); continue; }
        if ([player, ...Object.values(peersRef.current)].some((who) => Math.abs(who.x - spawn.x) + Math.abs(who.y - spawn.y) < 3) || monsters.some((monster) => monster.x === spawn.x && monster.y === spawn.y)) continue;
        goneRef.current.delete(uid);
        const maxHp = fullHealth({ templateId: spawn.templateId, rare });
        back.push({ uid, templateId: spawn.templateId, x: spawn.x, y: spawn.y, hp: maxHp, maxHp, ...(rare ? { rare } : {}) });
      }
      if (back.length === 0) return;
      toldRef.current = [...toldRef.current, ...back];
      setGame((prev) => (gameRef.current = { ...prev, monsters: [...prev.monsters, ...back.filter((monster) => !prev.monsters.some((entry) => entry.uid === monster.uid))] }));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [game.started, gameRef, goneRef, peersRef, setGame, toldRef]);

  useEffect(() => { void setWorldClock(window.location.href.split("#")[0]); }, []);

  // Arriving: what died here before?
  useEffect(() => {
    if (!game.started || mmoStatus !== "online") return;
    const timer = window.setTimeout(() => publishMmo({ type: "gone", packetId: nextPacketId(), id: playerIdRef.current, ask: true, list: goneList(goneRef.current, Date.now()), updatedAt: Date.now() }), 300);
    return () => window.clearTimeout(timer);
  }, [game.started, mmoStatus, publishMmo, nextPacketId, playerIdRef, goneRef]);

  // Several times a second: my fights, my allies, my spells.
  useEffect(() => {
    if (!game.started) return;
    let turn = 0;
    const timer = window.setInterval(() => {
      const state = gameRef.current;
      const place = placeOf(state);
      const events = showsRef.current;
      showsRef.current = [];
      if (place === null || !someoneNear()) return;
      const [now, id, run] = [Date.now(), playerIdRef.current, place ? { run: place } : {}];
      if (events.length > 0) publishMmo({ type: "show", packetId: nextPacketId(), id, ...run, events: events.slice(-40), updatedAt: now });
      turn += 1;
      if (turn % 2) return;
      const b = battleOf(state);
      const foes = state.monsters.filter((monster) => b.foes[monster.uid] && monster.hp > 0 && !isCrawlMonster(monster.uid) && !isTheirs(monster.uid)).slice(0, 24);
      const busy = foes.length + b.pets.length + b.zones.length > 0;
      if (!busy && !toldSceneRef.current) return;
      toldSceneRef.current = busy;
      publishMmo({
        type: "scene", packetId: nextPacketId(), id, ...run, updatedAt: now,
        foes: foes.map((m) => [m.uid, m.templateId, m.x, m.y, m.hp, m.maxHp, m.rare ? 1 : 0]),
        pets: b.pets.map((pet) => [pet.id, pet.look, pet.x, pet.y, pet.west ? 1 : 0]),
        zones: b.zones.map((zone) => [zone.id, zone.art, zone.x, zone.y, Math.max(0, zone.until - now)]),
      });
    }, SCENE_MS / 2);
    return () => window.clearInterval(timer);
  }, [game.started, gameRef, publishMmo, nextPacketId, playerIdRef, someoneNear, isTheirs]);

  sharedInboxRef.current = (packet: SharedPacket) => {
    const now = Date.now();
    const [me, state] = [playerIdRef.current, gameRef.current];
    if (packet.id === me) return;
    if (packet.type === "gone") {
      const mine = goneList(goneRef.current, now);
      const off = new Set(learnGone(goneRef.current, packet.list, now, (uid) => Boolean(battleOf(state).foes[uid]) || isTheirs(uid)));
      // Not all at once, when several are here.
      if (packet.ask && mine.length > 0) window.setTimeout(() => publishMmo({ type: "gone", packetId: nextPacketId(), id: me, list: goneList(goneRef.current, Date.now()), updatedAt: Date.now() }), 100 + Math.random() * 700);
      if (off.size === 0) return;
      toldRef.current = toldRef.current.filter((monster) => !off.has(monster.uid));
      setGame((prev) => (gameRef.current = { ...prev, monsters: prev.monsters.filter((monster) => !off.has(monster.uid)), activeMonsterUid: prev.activeMonsterUid && off.has(prev.activeMonsterUid) ? null : prev.activeMonsterUid }));
      return;
    }
    if ((packet.run ?? "") !== placeOf(state)) return;
    if (packet.type === "show") {
      show3d(packet.events);
      for (const event of packet.events) if (event.kind === "number") pushFx(event.x, event.y, event.text, event.color, event.splat);
      return;
    }
    setScene(packet, now);
    const { foes: mine } = battleOf(state);
    const news = packet.foes.filter(([uid]) => {
      if (uid.includes("~") || isCrawlMonster(uid)) return false;
      if (mine[uid] && !isTheirs(uid) && !yieldsTo(me, packet.id)) return false;
      claimsRef.current.set(uid, { by: packet.id, until: now + CLAIM_MS });
      heldMonstersRef.current.set(uid, now + 2500);
      return true;
    });
    for (const [uid, claim] of claimsRef.current) if (claim.until < now || (claim.by === packet.id && !packet.foes.some(([foe]) => foe === uid))) claimsRef.current.delete(uid);
    /** Puts what the friend sees into a list of monsters. */
    const apply = (monsters: MapMonster[]): MapMonster[] => {
      let next = monsters;
      for (const [uid, templateId, x, y, hp, maxHp, rare] of news) {
        const i = next.findIndex((monster) => monster.uid === uid);
        if (i < 0) {
          // Alive over there and missing here. Unless it fell a moment ago, it belongs on this map as well.
          if ((felledRef.current.get(uid) ?? 0) > now - 4000 || !SPAWNS.has(uid)) continue;
          goneRef.current.delete(uid);
          next = [...next, { uid, templateId, x, y, hp, maxHp, ...(rare ? { rare: true } : {}) }];
          continue;
        }
        const known = next[i];
        // Blows arrive by themselves; only for whoever has no part in the fight the health is simply theirs.
        const health = mine[uid] || contributorsRef.current[uid]?.has(me) ? known.hp : hp;
        if (known.x === x && known.y === y && known.hp === health && known.maxHp === maxHp) continue;
        if (next === monsters) next = [...monsters];
        next[i] = { ...known, x, y, hp: health, maxHp };
      }
      return next;
    };
    toldRef.current = apply(toldRef.current);
    if (apply(state.monsters) !== state.monsters) setGame((prev) => (gameRef.current = { ...prev, monsters: apply(prev.monsters) }));
  };

  return { bury, tellShow, isTheirs };
}
export type SharedWorld = ReturnType<typeof useSharedWorld>;
