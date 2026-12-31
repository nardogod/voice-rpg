import { coatOf } from "../../game/battle/breeds";
import { dropCarcass } from "../../game/player/carcass";
import { flushSync } from "react-dom";
import { useCallback, useEffect, useRef } from "react";
import { isCrawlMonster } from "../../game/adventure/crawl";
import { battleOf } from "../../game/battle/state";
import type { Happening } from "../../game/battle/engine";
import { show3d } from "../../game/battle/stage";
import { RARE_SPAWN, canBeRare, fullHealth } from "../../game/combat/might";
import { INITIAL_SPAWNS, MONSTERS } from "../../game/content/data";
import { getZoneAt, getZoneName } from "../../game/helpers";
import { keepLords, loadLords } from "../../game/online/lords";
import { isLord, CLAIM_MS, NEAR, SCENE_MS, goneList, learnGone, setScene, setWorldClock, toShow, isGhost, takeScene, yieldsTo, type SharedPacket } from "../../game/online/sharedWorld";
import type { GameState, MapMonster } from "../../game/types";
import type { State } from "./useGameState";
import type { Feedback } from "./useFeedback";

const SPAWNS = new Map(INITIAL_SPAWNS.map((spawn) => [spawn.uid, spawn]));

/** Keeps the monsters, the dead and the fights the same for everybody in the room. */
export function useSharedWorld(app: State & Feedback) {
  const { game, gameRef, setGame, peersRef, playerIdRef, publishMmo, nextPacketId, mmoStatus, claimsRef, calledRef, goneRef, killsRef, blowsRef, sharedInboxRef, heldMonstersRef, toldRef, pushFx, pushGameLog, langRef } = app;
  const showsRef = useRef<Happening[]>([]);
  const toldSceneRef = useRef(false);
  const remindedRef = useRef(new Map<string, number>());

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
    // The great ones that sleep are known from before, and by every character of this device.
    for (const [uid, rest] of loadLords()) if (!goneRef.current.has(uid)) goneRef.current.set(uid, rest);
    const asleep = (monster: MapMonster) => isLord(monster.uid) && (goneRef.current.get(monster.uid)?.at ?? 0) > Date.now();
    toldRef.current = toldRef.current.filter((monster) => !asleep(monster));
    setGame((prev) => (prev.monsters.some(asleep) ? (gameRef.current = { ...prev, monsters: prev.monsters.filter((monster) => !asleep(monster)) }) : prev));
    const timer = window.setInterval(() => {
      const now = Date.now();
      keepLords(goneRef.current);
      const { player, monsters } = gameRef.current;
      const back: MapMonster[] = [];
      for (const [uid, { at, rare }] of goneRef.current) {
        const spawn = SPAWNS.get(uid);
        if (!spawn) { goneRef.current.delete(uid); continue; }
        if (at > now) continue;
        if (monsters.some((monster) => monster.uid === uid)) { goneRef.current.delete(uid); continue; }
        if ([player, ...Object.values(peersRef.current)].some((who) => Math.abs(who.x - spawn.x) + Math.abs(who.y - spawn.y) < 3) || monsters.some((monster) => monster.x === spawn.x && monster.y === spawn.y)) continue;
        goneRef.current.delete(uid);
        killsRef.current.delete(uid);
        remindedRef.current.delete(uid);
        const maxHp = fullHealth({ templateId: spawn.templateId, rare });
        back.push({ uid, templateId: spawn.templateId, x: spawn.x, y: spawn.y, hp: maxHp, maxHp, ...(rare ? { rare } : {}) });
      }
      if (back.length === 0) return;
      toldRef.current = [...toldRef.current, ...back];
      for (const { uid, templateId, x, y } of back) if (isLord(uid)) {
        const pt = langRef.current === "pt";
        pushGameLog("narrator", pt ? `${MONSTERS[templateId].namePt} acordou em ${getZoneName(getZoneAt(x, y), "pt")}. É luta para um grupo.` : `${MONSTERS[templateId].name} has woken in ${getZoneName(getZoneAt(x, y), "en")}. It is a fight for a party.`);
      }
      setGame((prev) => (gameRef.current = { ...prev, monsters: [...prev.monsters, ...back.filter((monster) => !prev.monsters.some((entry) => entry.uid === monster.uid))] }));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [game.started, game.profileId, gameRef, goneRef, langRef, peersRef, pushGameLog, setGame, toldRef]);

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
        foes: foes.map((m) => [m.uid, m.templateId, m.x, m.y, m.hp, m.maxHp, m.rare ? 1 : 0, m.pack ?? 1, m.grown ?? 0]),
        pets: b.pets.map((pet) => [pet.id, coatOf(state.player, pet.look), pet.x, pet.y, pet.west ? 1 : 0, Math.round((pet.hp / pet.maxHp) * 100) / 100]),
        zones: b.zones.map((zone) => [zone.id, zone.art, zone.x, zone.y, Math.max(0, zone.until - now), Math.round((zone.angle ?? 0) * 100) / 100, zone.wide ?? 0, zone.two ? 1 : 0]),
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
      const off = new Set(learnGone(goneRef.current, packet.list, now));
      // Not all at once, when several are here.
      if (packet.ask && mine.length > 0) window.setTimeout(() => publishMmo({ type: "gone", packetId: nextPacketId(), id: me, list: goneList(goneRef.current, Date.now()), updatedAt: Date.now() }), 100 + Math.random() * 700);
      if (off.size === 0) return;
      toldRef.current = toldRef.current.filter((monster) => !off.has(monster.uid));
      flushSync(() => setGame((prev) => (gameRef.current = { ...prev, monsters: prev.monsters.filter((monster) => !off.has(monster.uid)), activeMonsterUid: prev.activeMonsterUid && off.has(prev.activeMonsterUid) ? null : prev.activeMonsterUid })));
      return;
    }
    if ((packet.run ?? "") !== placeOf(state)) return;
    if (packet.type === "show") {
      // A blessing names who it is for; without a name it is for whoever sent it.
      show3d(packet.events.map((event) => (event.kind === "boon" ? { ...event, to: event.to === me ? "me" : event.to ?? packet.id } : event)));
      const taken = packet.events.flatMap((event) => (event.kind === "flay" ? [event.uid] : []));
      if (taken.length > 0) setGame((prev) => (gameRef.current = { ...prev, player: taken.reduce(dropCarcass, prev.player) }));
      for (const event of packet.events) if (event.kind === "number") pushFx(event.x, event.y, event.text, event.color, event.splat);
      return;
    }
    setScene(packet, now);
    const { foes: mine } = battleOf(state);
    const lost: string[] = [];
    const news = packet.foes.filter(([uid]) => {
      if (uid.includes("~") || isCrawlMonster(uid)) return false;
      // Dead here and still standing over there: the friend has not heard. It never gets up again for that.
      if (isGhost(goneRef.current, uid, now)) { lost.push(uid); return false; }
      if (!SPAWNS.has(uid)) return false;
      // Called over here a moment ago: the friend will hear of it.
      if ((calledRef.current.get(uid) ?? 0) > now) return false;
      if (mine[uid] && !isTheirs(uid) && !yieldsTo(me, packet.id)) return false;
      claimsRef.current.set(uid, { by: packet.id, until: now + CLAIM_MS });
      heldMonstersRef.current.set(uid, now + 2500);
      goneRef.current.delete(uid);
      return true;
    });
    // Told again, until the friend knows.
    for (const uid of lost) {
      const last = remindedRef.current.get(uid) ?? 0;
      // The first news is still on its way.
      if (last === 0) { remindedRef.current.set(uid, now); continue; }
      if (now - last < 1200) continue;
      remindedRef.current.set(uid, now);
      const rest = goneRef.current.get(uid)!;
      const kill = killsRef.current.get(uid);
      publishMmo(kill ? { ...kill, back: Math.round(rest.at - now) } : { type: "gone", packetId: nextPacketId(), id: me, list: [[uid, Math.round(rest.at - now), rest.rare ? 1 : 0]], updatedAt: now });
    }
    for (const [uid, claim] of claimsRef.current) if (claim.until < now || (claim.by === packet.id && !packet.foes.some(([foe]) => foe === uid))) claimsRef.current.delete(uid);
    const told = new Map(toldRef.current.map((monster) => [monster.uid, monster.hp]));
    const ownBlow = (uid: string) => (blowsRef.current.get(uid) ?? 0) > now - 1500 || state.monsters.some((monster) => monster.uid === uid && monster.hp !== told.get(uid));
    const apply = (monsters: MapMonster[]): MapMonster[] => takeScene(monsters, news, ownBlow);
    toldRef.current = apply(toldRef.current);
    if (apply(state.monsters) !== state.monsters) flushSync(() => setGame((prev) => (gameRef.current = { ...prev, monsters: apply(prev.monsters) })));
  };

  return { bury, tellShow, isTheirs };
}
export type SharedWorld = ReturnType<typeof useSharedWorld>;
