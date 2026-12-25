import { useCallback, useEffect, useRef, useState, type MouseEvent, type PointerEvent } from "react";
import { VIEW_H, VIEW_W } from "../../game/content/data";
import { GATHER_NODES } from "../../game/player/gathering";
import { pathTo } from "../../game/player/pathing";
import { threatColor } from "../../game/player/progress";
import { MONSTERS, npcAt } from "../../game/content/data";
import { unlockAudio } from "../../game/audio/sfx";
import { WALK_STEP_MS } from "../../game/ui/heldWalk";
import type { Direction } from "../../game/types";
import { windowInTheWay } from "./useWide";
import type { State } from "./useGameState";
import type { Walking } from "./useWalking";

export interface Pointed {
  /** Tile on the screen in view, from its corner. */
  col: number;
  row: number;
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
    const col = Math.floor(((e.clientX - box.left) / box.width) * VIEW_W);
    const row = Math.floor(((e.clientY - box.top) / box.height) * VIEW_H);
    if (col < 0 || row < 0 || col >= VIEW_W || row >= VIEW_H) return null;
    const { player } = gameRef.current;
    return { col, row, x: Math.floor(player.x / VIEW_W) * VIEW_W + col, y: Math.floor(player.y / VIEW_H) * VIEW_H + row };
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
    const label = tpl ? `${pt ? tpl.namePt : tpl.name} · ${pt ? "Nv" : "Lv"} ${tpl.level}` : npc ? (pt ? npc.namePt : npc.name) : "";
    setPointed((old) =>
      old && old.col === tile.col && old.row === tile.row && old.label === label ? old : { col: tile.col, row: tile.row, label, color: tpl ? threatColor(tpl.level, player.level) : undefined, foe: Boolean(tpl) },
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
    const path = pathTo(player, monsters, tile.x, tile.y);
    if (!path) {
      if (works) runActionRef.current({ type: "gather" });
      return;
    }
    const screen = `${Math.floor(player.x / VIEW_W)},${Math.floor(player.y / VIEW_H)}`;
    const walk = () => {
      timer.current = null;
      const before = gameRef.current;
      const dir = path.shift();
      if (!dir || before.activeMonsterUid || before.player.dead || windowInTheWay()) return;
      runActionRef.current({ type: "move", dir, steps: 1, quiet: path.length > 0 });
      const { player: now, activeMonsterUid: foe } = gameRef.current;
      const moved = now.x !== before.player.x || now.y !== before.player.y;
      if (!moved || foe || `${Math.floor(now.x / VIEW_W)},${Math.floor(now.y / VIEW_H)}` !== screen) return;
      if (path.length > 0) timer.current = window.setTimeout(walk, WALK_STEP_MS);
      else if (works) runActionRef.current({ type: "gather" });
    };
    walk();
  };

  return { pointed, onPoint, onStrike, onTap, clearPoint: () => setPointed(null) };
}
