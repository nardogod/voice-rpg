import { KIN_FORCE, kinOf, levelFor } from "../../game/combat/might";
import { chebyshev } from "../../game/combat/combat";
import { lyingOf } from "../../game/player/carcass";
import { useCallback, useEffect, useRef, useState, type MouseEvent, type PointerEvent } from "react";
import { choose, chosen } from "../../game/online/chosen";
import { WALK_KEYS } from "../shared";
import { inSight, stairsAt } from "../../game/content/data";
import { routeTo } from "../../game/adventure/guide";
import { thingAt } from "../../game/adventure/mysteries";
import { lens } from "../../game/art/lens";
import { view } from "../../game/art/render";
import { GATHER_NODES } from "../../game/player/gathering";
import { pathTo } from "../../game/player/pathing";
import { canStepOn } from "../../game/adventure/story";
import { threatColor } from "../../game/player/progress";
import { MONSTERS, npcAt } from "../../game/content/data";
import { unlockAudio } from "../../game/audio/sfx";
import { stepMs } from "../../game/player/pace";
import type { Direction } from "../../game/types";
import { pointAt } from "../pointer";
import { isHand, windowInTheWay } from "./useWide";
import type { State } from "./useGameState";
import type { Walking } from "./useWalking";

export interface Pointed {
  x: number;
  y: number;
  label: string;
  color?: string;
  foe: boolean;
}

/** Playing with the mouse: a click walks, talks, gathers or strikes. A finger still only scrolls. */
export function useMouse(app: State & Walking) {
  const { gameRef, langRef, runActionRef, heldWalk, stopAutoWalk } = app;
  const [pointed, setPointed] = useState<Pointed | null>(null);
  const timer = useRef<number | null>(null);

  const stopPath = useCallback(() => {
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = null;
  }, []);
  useEffect(() => stopPath, [stopPath]);
  useEffect(() => {
    // Any key takes the character back.
    window.addEventListener("keydown", stopPath);
    return () => window.removeEventListener("keydown", stopPath);
  }, [stopPath]);

  const tileOf = (e: MouseEvent<HTMLElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const col = ((e.clientX - box.left) / box.width) * lens.w;
    const row = ((e.clientY - box.top) / box.height) * (lens.h / lens.k);
    if (col < 0 || row < 0 || col >= lens.w || row >= lens.h / lens.k) return null;
    const [x, y] = [view.x + col, view.y + row];
    // Bodies stand up in the 2.5D picture: a click on the chest of a monster is a click on the monster.
    if (lens.deep) {
      const near = gameRef.current.monsters.map((m) => ({ m, dx: Math.abs(m.x + 0.5 - x), up: m.y + 0.95 - y })).filter(({ dx, up }) => dx < (isHand() ? 1.2 : 0.6) && up > (isHand() ? -0.8 : -0.2) && up < (isHand() ? 2.1 : 1.7)).sort((a, b) => a.dx + Math.abs(a.up - 0.6) - b.dx - Math.abs(b.up - 0.6))[0];
      if (near) return { x: near.m.x, y: near.m.y };
    }
    return { x: Math.floor(x), y: Math.floor(y) };
  };

  /** Another player under the hand: any part of the body will do. */
  const peerAt = (e: MouseEvent<HTMLElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const [x, y] = [view.x + ((e.clientX - box.left) / box.width) * lens.w, view.y + ((e.clientY - box.top) / box.height) * (lens.h / lens.k)];
    const tall = lens.deep ? 1.7 : 1.1;
    return Object.values(app.peersRef.current).map((peer) => ({ peer, dx: Math.abs(peer.x + 0.5 - x), up: peer.y + 0.95 - y })).filter(({ dx, up }) => dx < 0.6 && up > -0.2 && up < tall).sort((a, b) => a.dx - b.dx)[0]?.peer;
  };
  const onMenu = (e: MouseEvent<HTMLElement>) => { e.preventDefault(); const peer = peerAt(e); if (!peer) return; if (app.partyRef.current.memberIds.includes(peer.id)) choose({ friend: peer.id }); else app.setPeerCard(peer.id); };

  /** Loot on the tile, unless a monster stands on it. */
  const lootAt = (tile: { x: number; y: number }) => {
    const { player, monsters, activeMonsterUid } = gameRef.current;
    return !activeMonsterUid && !player.dead && !monsters.some((m) => m.x === tile.x && m.y === tile.y) && (player.progress.ground ?? []).some((entry) => entry.x === tile.x && entry.y === tile.y && entry.until > Date.now());
  };
  /** A fallen beast on the tile, with nobody standing over it. */
  const bodyAt = (tile: { x: number; y: number }) => { const { player, monsters } = gameRef.current; return player.dead || monsters.some((m) => m.x === tile.x && m.y === tile.y) ? undefined : lyingOf(player).find((body) => body.x === tile.x && body.y === tile.y); };
  /** A finger scrolls the page, but a tap on loot takes it. */
  const onTap = (e: MouseEvent<HTMLElement>) => {
    if ((e.nativeEvent as globalThis.PointerEvent).pointerType === "mouse") return;
    const tile = tileOf(e);
    if (tile && lootAt(tile)) return runActionRef.current({ type: "loot_take", at: { x: tile.x, y: tile.y } });
    const body = tile ? bodyAt(tile) : undefined;
    if (body && chebyshev(body.x, body.y, gameRef.current.player.x, gameRef.current.player.y) <= 1) return runActionRef.current({ type: "flay", uid: body.uid });
    const peer = peerAt(e);
    if (peer && app.partyRef.current.memberIds.includes(peer.id)) choose({ friend: peer.id });
    else if (peer) app.setPeerCard(peer.id);
  };

  const onPoint = (e: PointerEvent<HTMLElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    pointAt(e.pointerType === "mouse" ? { col: (e.clientX - box.left) / box.width, row: (e.clientY - box.top) / box.height } : null);
    const tile = e.pointerType === "mouse" ? tileOf(e) : null;
    if (!tile) return setPointed(null);
    const { monsters, player } = gameRef.current;
    const pt = langRef.current === "pt";
    const monster = monsters.find((m) => m.x === tile.x && m.y === tile.y);
    const npc = npcAt(tile.x, tile.y);
    const peer = monster ? undefined : peerAt(e);
    const tpl = monster ? MONSTERS[monster.templateId] : null;
    const label = tpl ? `${pt ? tpl.namePt : tpl.name} · ${pt ? "Nv" : "Lv"} ${levelFor(player.level, monster!)}${kinOf(monster!) ? ` · ${pt ? "Em bando" : "In a band"}: +${KIN_FORCE * 100}% ${pt ? "de força" : "strength"}` : ""}` : bodyAt(tile) ? `${pt ? "Esfolar" : "Skin"}: ${MONSTERS[bodyAt(tile)!.templateId][pt ? "namePt" : "name"]}` : peer ? `${peer.name} · ${pt ? "Nv" : "Lv"} ${peer.level}` : npc ? (pt ? npc.namePt : npc.name) : (thingAt(tile.x, tile.y)?.name[langRef.current] ?? (stairsAt(tile.x, tile.y) ? (pt ? "Escada" : "Stairs") : ""));
    setPointed((old) =>
      old && old.x === tile.x && old.y === tile.y && old.label === label ? old : { ...tile, label, color: tpl ? threatColor(levelFor(player.level, monster!), player.level) : undefined, foe: Boolean(tpl) },
    );
  };

  const onStrike = (e: PointerEvent<HTMLElement>) => {
    if (e.pointerType === "mouse" && e.button === 0) strikeAt(e);
  };
  const strikeAt = (e: MouseEvent<HTMLElement>) => {
    const tile = tileOf(e);
    if (!tile) return;
    unlockAudio();
    stopPath();
    // A friend of the party is chosen by a click, also in the middle of a fight.
    const mate = gameRef.current.monsters.some((m) => m.x === tile.x && m.y === tile.y) ? undefined : peerAt(e);
    if (mate && app.partyRef.current.memberIds.includes(mate.id)) return choose({ friend: mate.id });
    choose({ follow: null });
    stopAutoWalk();
    heldWalk.stop();
    const { player, monsters } = gameRef.current;
    if (player.dead) return;
    if (lootAt(tile)) return runActionRef.current({ type: "loot_take", at: { x: tile.x, y: tile.y } });
    const body = gameRef.current.activeMonsterUid ? undefined : bodyAt(tile);
    if (body) {
      const skinIt = () => runActionRef.current({ type: "flay", uid: body.uid });
      if (chebyshev(player.x, player.y, body.x, body.y) <= 1) return skinIt();
      const way = pathTo(player, monsters, body.x, body.y);
      if (way) { way.pop(); return follow(way, skinIt); }
    }
    const monster = monsters.find((m) => m.x === tile.x && m.y === tile.y);
    // A click on a monster picks it; a fighter without a bow walks up to it by itself.
    if (monster) return runActionRef.current({ type: "aim", uid: monster.uid });
    // In a fight the left button only walks; the right one always opens the card.
    const peer = gameRef.current.activeMonsterUid ? undefined : peerAt(e);
    if (peer) return app.setPeerCard(peer.id);
    // Only a click on the vein, log or plant itself starts the work.
    const works = GATHER_NODES.some((node) => node.x === tile.x && node.y === tile.y);
    const thing = thingAt(tile.x, tile.y);
    const use = () => runActionRef.current({ type: "touch", at: { x: tile.x, y: tile.y } });
    if (thing && Math.abs(player.x - tile.x) + Math.abs(player.y - tile.y) === 1) return use();
    const path = pathTo(player, monsters, tile.x, tile.y);
    if (!path || (works && Math.max(Math.abs(player.x - tile.x), Math.abs(player.y - tile.y)) <= 1)) {
      if (works) runActionRef.current({ type: "gather" });
      return;
    }
    // The last step would only bump into it: the hand does the rest.
    if (thing || (works && !canStepOn(player, tile.x, tile.y))) path.pop();
    follow(path, () => { if (thing) use(); else if (works) runActionRef.current({ type: "gather" }); });
  };

  /** One step after another, until the end, a fight or a key. */
  const follow = (path: Direction[], arrived: () => void, quiet = false) => {
    const walk = () => {
      timer.current = null;
      const before = gameRef.current;
      const dir = path.shift();
      if (!dir) return arrived();
      if (before.player.dead || windowInTheWay()) return;
      const long = stepMs(before);
      runActionRef.current({ type: "move", dir, steps: 1, quiet: quiet || path.length > 0 });
      const { player: now } = gameRef.current;
      const [moved, jumped] = [now.x !== before.player.x || now.y !== before.player.y, Math.abs(now.x - before.player.x) + Math.abs(now.y - before.player.y) > 1];
      if (!moved && path.length > 0) return;
      // Stairs put one elsewhere: what is left of this path belongs to the other floor.
      if (jumped) return arrived();
      if (path.length > 0) timer.current = window.setTimeout(walk, long);
      else arrived();
    };
    walk();
  };

  /** A long way, over the whole map: walked in stretches, each planned around the monsters in sight. */
  const walkTo = (x: number, y: number): boolean => {
    stopPath();
    stopAutoWalk();
    heldWalk.stop();
    // Water, a tree or a wall was clicked: the nearest place one can stand on will do.
    const near = [0, 1, 2, 3].flatMap((far) => Array.from({ length: (far * 2 + 1) ** 2 }, (_, i) => ({ x: x - far + (i % (far * 2 + 1)), y: y - far + Math.floor(i / (far * 2 + 1)) }))).filter((spot, i, all) => canStepOn(gameRef.current.player, spot.x, spot.y) && all.findIndex((other) => other.x === spot.x && other.y === spot.y) === i);
    const goal = near.find((spot) => routeTo(gameRef.current.player, [spot]) !== null);
    if (!goal || gameRef.current.activeMonsterUid) return false;
    let stretches = 0;
    const next = () => {
      const { player, monsters, activeMonsterUid } = gameRef.current;
      if (activeMonsterUid || player.dead || (player.x === goal.x && player.y === goal.y) || (stretches += 1) > 120) return;
      const route = routeTo(player, [goal]);
      if (!route) return;
      const out = route.findIndex((spot) => !inSight(spot.x, spot.y, player.x, player.y));
      const stairs = route.findIndex((spot) => stairsAt(spot.x, spot.y) !== null);
      const last = stairs >= 0 && (out < 0 || stairs < out) ? stairs : (out < 0 ? route.length : out) - 1;
      // The far half of what is in sight is planned again, once it can be seen better.
      const stop = route[stairs === last || out < 0 ? last : Math.max(0, Math.ceil(last * 0.6))];
      const path = stop && pathTo(player, monsters, stop.x, stop.y);
      if (path) follow(path, () => { timer.current = window.setTimeout(next, stepMs(gameRef.current)); }, true);
    };
    // The map closes first, or it would be in the way.
    timer.current = window.setTimeout(next, 60);
    return true;
  };

  // Walking after a friend: one step at a time, always towards where they are now.
  useEffect(() => {
    let due = 0;
    const timer = window.setInterval(() => {
      const { follow: id } = chosen();
      if (!id) return;
      const state = gameRef.current;
      const { player } = state;
      const peer = app.peersRef.current[id];
      if (!peer || player.dead || state.hunt) return choose({ follow: null });
      const apart = Math.max(Math.abs(peer.x - player.x), Math.abs(peer.y - player.y));
      if (apart <= 2 || Date.now() < due || windowInTheWay()) return;
      let dir = pathTo(player, state.monsters, peer.x, peer.y)?.[0];
      if (!dir) {
        const step = routeTo(player, [{ x: peer.x, y: peer.y }])?.[0];
        if (step) dir = step.x > player.x ? "east" : step.x < player.x ? "west" : step.y > player.y ? "south" : "north";
      }
      if (!dir) { due = Date.now() + 800; return; }
      due = Date.now() + stepMs(state);
      runActionRef.current({ type: "move", dir, steps: 1, quiet: true });
    }, 60);
    // Walking by hand ends it.
    const stop = (event: KeyboardEvent) => { const tag = (event.target as HTMLElement | null)?.tagName; if (tag !== "INPUT" && tag !== "TEXTAREA" && WALK_KEYS[event.key.toLowerCase()]) choose({ follow: null }); };
    window.addEventListener("keydown", stop);
    return () => { window.clearInterval(timer); window.removeEventListener("keydown", stop); choose({ friend: null, follow: null }); };
  }, []);

  /** With the phone on its side a tap does what a click does. Friends open their card, which has more to offer than a click. */
  const tapAt = (clientX: number, clientY: number) => {
    const stage = document.querySelector<HTMLElement>("[data-testid=world-stage]");
    if (stage) strikeAt({ currentTarget: stage, clientX, clientY } as MouseEvent<HTMLElement>);
  };
  return { pointed, tapAt, walkTo, onPoint, onStrike, onTap, onMenu, clearPoint: () => { pointAt(null); setPointed(null); } };
}
