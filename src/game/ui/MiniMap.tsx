import { useEffect, useRef } from "react";
import { NPCS, SCREENS, TILE_PX, VIEW_H, VIEW_W, WORLD_H, MAP_W } from "../content/data";
import { sameScreen } from "../helpers";
import { paintScreen } from "../art/render";
import { questPrey, wayToQuest } from "../adventure/guide";
import { npcMark, visibleSpots } from "../adventure/story";
import type { GameState, Lang } from "../types";

/** Pixels for each tile, and how much of the world fits. */
const CELL = 8;
const SPAN_X = 34;
const SPAN_Y = 22;

const painted = new Map<string, HTMLCanvasElement>();
function smallScreen(col: number, row: number): HTMLCanvasElement {
  const id = `${col},${row}`;
  let small = painted.get(id);
  if (!small) {
    const full = document.createElement("canvas");
    full.width = VIEW_W * TILE_PX;
    full.height = VIEW_H * TILE_PX;
    paintScreen(full, col, row);
    small = document.createElement("canvas");
    small.width = VIEW_W * CELL;
    small.height = VIEW_H * CELL;
    small.getContext("2d")?.drawImage(full, 0, 0, small.width, small.height);
    painted.set(id, small);
  }
  return small;
}

/** Always in sight on a computer: the land around the character, who is near and who wants something. */
export function MiniMap({ game, peers, lang, onOpen }: { game: GameState; peers: { x: number; y: number }[]; lang: Lang; onOpen: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const { player, monsters, quests } = game;

  useEffect(() => {
    const ctx = ref.current?.getContext("2d");
    if (!ctx) return;
    const under = player.y >= WORLD_H;
    const col = Math.floor(player.x / VIEW_W);
    const row = Math.floor(player.y / VIEW_H);
    // Inside a dungeon only the room one stands in is known.
    const left = under ? col * VIEW_W - (SPAN_X - VIEW_W) / 2 : Math.max(0, Math.min(MAP_W - SPAN_X, player.x - SPAN_X / 2));
    const top = under ? row * VIEW_H - (SPAN_Y - VIEW_H) / 2 : Math.max(0, Math.min(WORLD_H - SPAN_Y, player.y - SPAN_Y / 2));
    ctx.fillStyle = "#0e0a14";
    ctx.fillRect(0, 0, SPAN_X * CELL, SPAN_Y * CELL);
    for (const screen of under ? [{ col, row }] : SCREENS) ctx.drawImage(smallScreen(screen.col, screen.row), Math.round((screen.col * VIEW_W - left) * CELL), Math.round((screen.row * VIEW_H - top) * CELL));
    const dot = (x: number, y: number, color: string, size: number) => {
      const [px, py] = [Math.round((x + 0.5 - left) * CELL), Math.round((y + 0.5 - top) * CELL)];
      ctx.fillStyle = "#0e0a14";
      ctx.fillRect(px - size / 2 - 1, py - size / 2 - 1, size + 2, size + 2);
      ctx.fillStyle = color;
      ctx.fillRect(px - size / 2, py - size / 2, size, size);
    };
    if (!under) {
      for (const spot of visibleSpots(player)) dot(spot.x, spot.y, "#7be08a", 4);
      for (const npc of NPCS) dot(npc.x, npc.y, npcMark(player, npc.id) ? "#ffd84a" : "#ffffff", npcMark(player, npc.id) ? 6 : 4);
    }
    const prey = questPrey(player, quests);
    for (const m of monsters) if (sameScreen(m.x, m.y, player.x, player.y)) dot(m.x, m.y, prey.get(m.templateId) === "quest" ? "#ffb52e" : "#ff5252", prey.get(m.templateId) === "quest" ? 6 : 4);
    // The end of the way, held at the border while it is out of sight.
    const goal = under ? null : wayToQuest(player, monsters)?.target;
    if (goal) dot(Math.max(left, Math.min(left + SPAN_X - 1, goal.x)), Math.max(top, Math.min(top + SPAN_Y - 1, goal.y)), "#ffb52e", 10);
    for (const peer of peers) if (!under || sameScreen(peer.x, peer.y, player.x, player.y)) dot(peer.x, peer.y, "#5ad0ff", 6);
    dot(player.x, player.y, "#ffd84a", 8);
    dot(player.x, player.y, "#ffffff", 4);
  }, [player, monsters, quests, peers]);

  return (
    <button type="button" className="mini-map" data-testid="mini-map" title={lang === "pt" ? "Abrir o mapa (M)" : "Open the map (M)"} onClick={onOpen}>
      <canvas ref={ref} width={SPAN_X * CELL} height={SPAN_Y * CELL} />
    </button>
  );
}
