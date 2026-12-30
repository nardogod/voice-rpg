import { SURGES, SURGE_GIVER } from "../content/surges";
import { useEffect, useRef, useState } from "react";
import { SHOPS } from "../content/shops";
import { signIcon } from "../art/signs";
import { keep, keptNumber } from "./mapZoom";
import { MAP_W, NPCS, WORLD_H, floorBounds, isDeep, isFar, isTurned } from "../content/data";
import { inSight } from "../helpers";
import { MAP_CELL, atlasMap } from "../art/atlasMap";
import { guideWay, questPrey } from "../adventure/guide";
import { isGone, npcMark, visibleSpots } from "../adventure/story";
import { fogOver } from "../art/fog";
import { isSeen } from "../adventure/explore";
import type { GameState, Lang } from "../types";

const [WIDE, HIGH] = [170, 110];
/** The canvas has twice these pixels, so the signs of the shops can be told apart. */
const FINE = 2;
/** Tiles from side to side, the nearest first. */
const SPANS = [17, 34, 68, 136];
const KEPT = "voice-rpg-minimap-zoom";

/** Always in sight on a computer: the land around the character, who is near and who wants something. */
export function MiniMap({ game, peers, lang, onOpen }: { game: GameState; peers: { x: number; y: number }[]; lang: Lang; onOpen: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const { player, monsters, quests } = game;
  const [zoom, setZoom] = useState(() => Math.min(SPANS.length, Math.max(1, keptNumber(KEPT, 2))) - 1);
  const step = (by: number) => setZoom((old) => { const next = Math.max(0, Math.min(SPANS.length - 1, old + by)); keep(KEPT, next + 1); return next; });

  useEffect(() => {
    const ctx = ref.current?.getContext("2d");
    if (!ctx) return;
    const SPAN_X = SPANS[zoom];
    const SPAN_Y = (SPAN_X * HIGH) / WIDE;
    const CELL = WIDE / SPAN_X;
    ctx.setTransform(FINE, 0, 0, FINE, 0, 0);
    ctx.imageSmoothingEnabled = false;
    // Under the ground only the floor one stands on is known; a dungeon room fits whole.
    const floor = isDeep(player.y) || isTurned(player.y) || isFar(player.y) ? floorBounds(player.x, player.y) : null;
    const under = floor !== null && !isFar(player.y);
    const span = floor ?? { x: 0, y: 0, w: MAP_W, h: WORLD_H };
    const from = (at: number, start: number, size: number, shown: number) => (size <= shown ? start - (shown - size) / 2 : Math.max(start, Math.min(start + size - shown, Math.round(at - shown / 2))));
    const left = from(player.x, span.x, span.w, SPAN_X);
    const top = from(player.y, span.y, span.h, SPAN_Y);
    ctx.fillStyle = "#0e0a14";
    ctx.fillRect(0, 0, SPAN_X * CELL, SPAN_Y * CELL);
    ctx.drawImage(atlasMap(), span.x * MAP_CELL, span.y * MAP_CELL, span.w * MAP_CELL, span.h * MAP_CELL, (span.x - left) * CELL, (span.y - top) * CELL, span.w * CELL, span.h * CELL);
    fogOver(ctx, player, left, top, SPAN_X, SPAN_Y, CELL);
    const dot = (x: number, y: number, color: string, size: number) => {
      const [px, py] = [Math.round((x + 0.5 - left) * CELL), Math.round((y + 0.5 - top) * CELL)];
      ctx.fillStyle = "#0e0a14";
      ctx.fillRect(px - size / 2 - 1, py - size / 2 - 1, size + 2, size + 2);
      ctx.fillStyle = color;
      ctx.fillRect(px - size / 2, py - size / 2, size, size);
    };
    if (!under) {
      for (const spot of visibleSpots(player)) if (isSeen(player, spot.x, spot.y)) dot(spot.x, spot.y, "#7be08a", 4);
      for (const npc of NPCS) {
        if (!isSeen(player, npc.x, npc.y) || isGone(player, npc.id)) continue;
        const shop = SHOPS[npc.id];
        if (shop) {
          const side = Math.min(20, CELL * 2);
          if (CELL >= 5) ctx.drawImage(signIcon(shop.service), (npc.x + 0.5 - left) * CELL - side / 2, (npc.y + 0.5 - top) * CELL - side / 2, side, side);
          if (npcMark(player, npc.id)) dot(npc.x + 1, npc.y - 1, "#ffd84a", 6);
        } else if (npc.id === SURGE_GIVER && npcMark(player, npc.id)) dot(npc.x, npc.y, SURGES[player.branch].color, 11);
        else dot(npc.x, npc.y, npcMark(player, npc.id) ? "#ffd84a" : "#ffffff", npcMark(player, npc.id) ? 6 : 4);
      }
    }
    const prey = questPrey(player, quests);
    for (const m of monsters) if (m.hp > 0 && inSight(m.x, m.y, player.x, player.y)) dot(m.x, m.y, prey.get(m.templateId) === "quest" ? "#ffb52e" : "#ff5252", prey.get(m.templateId) === "quest" ? 6 : 4);
    // The end of the way, held at the border while it is out of sight.
    const way = guideWay(player, monsters, game.profileId ?? "");
    // The way itself, dotted: only what is on this floor and in this window.
    way?.all?.forEach((spot, i) => { if (i % (CELL >= 5 ? 1 : 3) === 0 && spot.x >= left && spot.x < left + SPAN_X && spot.y >= top && spot.y < top + SPAN_Y) { const [px, py] = [(spot.x + 0.5 - left) * CELL, (spot.y + 0.5 - top) * CELL]; ctx.fillStyle = "#1b1424"; ctx.fillRect(px - 2, py - 2, 4, 4); ctx.fillStyle = "#ffd84a"; ctx.fillRect(px - 1.25, py - 1.25, 2.5, 2.5); } });
    const goal = under ? way?.path.at(-1) : way?.target;
    if (goal) dot(Math.max(left, Math.min(left + SPAN_X - 1, goal.x)), Math.max(top, Math.min(top + SPAN_Y - 1, goal.y)), "#ffb52e", 10);
    for (const peer of peers) if (!under || inSight(peer.x, peer.y, player.x, player.y)) dot(peer.x, peer.y, "#5ad0ff", 6);
    dot(player.x, player.y, "#ffd84a", 8);
    dot(player.x, player.y, "#ffffff", 4);
  }, [player, monsters, quests, peers, zoom]);

  const pt = lang === "pt";
  return (
    <div className="mini-map" onWheel={(event) => event.deltaY && step(event.deltaY < 0 ? -1 : 1)}>
      <button type="button" className="mini-map-open" data-testid="mini-map" title={pt ? "Abrir o mapa (M)" : "Open the map (M)"} onClick={onOpen}>
        <canvas ref={ref} width={WIDE * FINE} height={HIGH * FINE} />
      </button>
      <div className="mini-map-zoom">
        <button type="button" data-testid="mini-in" disabled={zoom === 0} aria-label={pt ? "Aproximar" : "Zoom in"} title={pt ? "Aproximar" : "Zoom in"} onClick={() => step(-1)}>+</button>
        <button type="button" data-testid="mini-out" disabled={zoom === SPANS.length - 1} aria-label={pt ? "Afastar" : "Zoom out"} title={pt ? "Afastar" : "Zoom out"} onClick={() => step(1)}>−</button>
      </div>
    </div>
  );
}
