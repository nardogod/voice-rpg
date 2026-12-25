import { useCallback, useEffect, useRef, useState, type MouseEvent, type PointerEvent } from "react";
import { VIEW_H, VIEW_W, inSight, stairsAt } from "../../game/content/data";
import { routeTo } from "../../game/adventure/guide";
import { thingAt } from "../../game/adventure/mysteries";
import { view } from "../../game/art/render";
import { GATHER_NODES } from "../../game/player/gathering";
import { pathTo } from "../../game/player/pathing";
import { canStepOn } from "../../game/adventure/story";
import { threatColor } from "../../game/player/progress";
import { MONSTERS, npcAt } from "../../game/content/data";
import { unlockAudio } from "../../game/audio/sfx";
import { WALK_STEP_MS } from "../../game/ui/heldWalk";
import type { Direction } from "../../game/types";
import { windowInTheWay } from "./useWide";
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
    const col = ((e.clientX - box.left) / box.width) * VIEW_W;
    const row = ((e.clientY - box.top) / box.height) * VIEW_H;
    if (col < 0 || row < 0 || col >= VIEW_W || row >= VIEW_H) return null;
    return { x: Math.floor(view.x + col), y: Math.floor(view.y + row) };
  };

  /** Loot on the tile, unless a monster stands on it. */
  const lootAt = (tile: { x: number; y: number }) => {
    const { player, monsters, activeMonsterUid } = gameRef.current;
    return !activeMonsterUid && !player.dead && !monsters.some((m) => m.x === tile.x && m.y === tile.y) && (player.progress.ground ?? []).some((entry) => entry.x === tile.x && entry.y === tile.y && entry.until > Date.now());
  };
  /** A finger scrolls the page, but a tap on loot takes it. */
  const onTap = (e: MouseEvent<HTMLElement>) => {
    if ((e.nativeEvent as globalThis.PointerEvent).pointerType === "mouse") return;
    const tile = tileOf(e);
    if (tile && lootAt(tile)) runActionRef.current({ type: "loot_take", at: { x: tile.x, y: tile.y } });
  };

  const onPoint = (e: PointerEvent<HTMLElement>) => {
    const tile = e.pointerType === "mouse" ? tileOf(e) : null;
    if (!tile) return setPointed(null);
    const { monsters, player } = gameRef.current;
    const pt = langRef.current === "pt";
    const monster = monsters.find((m) => m.x === tile.x && m.y === tile.y);
    const npc = npcAt(tile.x, tile.y);
    const tpl = monster ? MONSTERS[monster.templateId] : null;
    const label = tpl ? `${pt ? tpl.namePt : tpl.name} · ${pt ? "Nv" : "Lv"} ${tpl.level}` : npc ? (pt ? npc.namePt : npc.name) : (thingAt(tile.x, tile.y)?.name[langRef.current] ?? (stairsAt(tile.x, tile.y) ? (pt ? "Escada" : "Stairs") : ""));
    setPointed((old) =>
      old && old.x === tile.x && old.y === tile.y && old.label === label ? old : { ...tile, label, color: tpl ? threatColor(tpl.level, player.level) : undefined, foe: Boolean(tpl) },
    );
  };

  const onStrike = (e: PointerEvent<HTMLElement>) => {
    if (e.pointerType !== "mouse" || e.button !== 0) return;
    const tile = tileOf(e);
    if (!tile) return;
    unlockAudio();
    stopPath();
    stopAutoWalk();
    heldWalk.stop();
    const { player, monsters, activeMonsterUid } = gameRef.current;
    if (player.dead) return;
    if (lootAt(tile)) return runActionRef.current({ type: "loot_take", at: { x: tile.x, y: tile.y } });
    const monster = monsters.find((m) => m.x === tile.x && m.y === tile.y);
    if (activeMonsterUid) {
      // In a fight a click is one action: strike the foe, or take one step that way.
      if (monster?.uid === activeMonsterUid) runActionRef.current({ type: "attack" });
      else if (!monster) {
        const [dx, dy] = [tile.x - player.x, tile.y - player.y];
        if (dx === 0 && dy === 0) return;
        const dir: Direction = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "east" : "west") : dy > 0 ? "south" : "north";
        runActionRef.current({ type: "move", dir, steps: 1 });
      }
      return;
    }
    // Only a click on the vein, log or plant itself starts the work.
    const works = GATHER_NODES.some((node) => node.x === tile.x && node.y === tile.y);
    const thing = thingAt(tile.x, tile.y);
    const use = () => runActionRef.current({ type: "touch", at: { x: tile.x, y: tile.y } });
    if (thing && Math.abs(player.x - tile.x) + Math.abs(player.y - tile.y) === 1) return use();
    const path = pathTo(player, monsters, tile.x, tile.y);
    if (!path) {
      if (works) runActionRef.current({ type: "gather" });
      return;
    }
    // The last step would only bump into it: the hand does the rest.
    if (thing) path.pop();
    follow(path, () => { if (thing) use(); else if (works) runActionRef.current({ type: "gather" }); });
  };

  /** One step after another, until the end, a fight or a key. */
  const follow = (path: Direction[], arrived: () => void, quiet = false) => {
    const walk = () => {
      timer.current = null;
      const before = gameRef.current;
      const dir = path.shift();
      if (!dir) return arrived();
      if (before.activeMonsterUid || before.player.dead || windowInTheWay()) return;
      runActionRef.current({ type: "move", dir, steps: 1, quiet: quiet || path.length > 0 });
      const { player: now, activeMonsterUid: foe } = gameRef.current;
      const [moved, jumped] = [now.x !== before.player.x || now.y !== before.player.y, Math.abs(now.x - before.player.x) + Math.abs(now.y - before.player.y) > 1];
      if (foe || (!moved && path.length > 0)) return;
      // Stairs put one elsewhere: what is left of this path belongs to the other floor.
      if (jumped) return arrived();
      if (path.length > 0) timer.current = window.setTimeout(walk, WALK_STEP_MS);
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
      if (path) follow(path, () => { timer.current = window.setTimeout(next, WALK_STEP_MS); }, true);
    };
    // The map closes first, or it would be in the way.
    timer.current = window.setTimeout(next, 60);
    return true;
  };

  return { pointed, walkTo, onPoint, onStrike, onTap, clearPoint: () => setPointed(null) };
}
