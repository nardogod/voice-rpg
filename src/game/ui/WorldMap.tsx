import { useEffect, useRef, type MouseEvent } from "react";
import { MAP_W, NPCS, REGIONS, TILE_GRID, WORLD_H, floorBounds, isDeep, isRoom, sizeOf, zoneAt } from "../content/data";
import { getZoneName } from "../helpers";
import { MAP_CELL, atlasMap } from "../art/atlasMap";
import { PixelText } from "../art/pixelSvg";
import { wayToQuest } from "../adventure/guide";
import { npcMark, visibleSpots } from "../adventure/story";
import type { GameState, Lang } from "../types";

const LANDMARKS: Partial<Record<string, string>> = { fountain: "F", merchant: "M", board: "Q", crawl_door: "D", stairs_down: "▼", stairs_up: "▲" };

/** The land, or the floor one is on. A click walks there. */
export function WorldMap({ game, lang, onWalk, onClose }: { game: GameState; lang: Lang; onWalk: (x: number, y: number) => void; onClose: () => void }) {
  const pt = lang === "pt";
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { player } = game;
  const below = isDeep(player.y) || isRoom(player.y);
  const floor = (below ? floorBounds(player.x, player.y) : null) ?? { x: 0, y: 0, w: MAP_W, h: WORLD_H };
  const { x: left, y: top, w, h } = floor;

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" || event.key.toLowerCase() === "m") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  useEffect(() => {
    canvasRef.current?.getContext("2d")?.drawImage(atlasMap(), left * MAP_CELL, top * MAP_CELL, w * MAP_CELL, h * MAP_CELL, 0, 0, w * MAP_CELL, h * MAP_CELL);
  }, [left, top, w, h]);

  const here = ({ x, y }: { x: number; y: number }) => x >= left && y >= top && x < left + w && y < top + h;
  const marks: { x: number; y: number; kind: string; text: string; name?: string }[] = [];
  for (let y = top; y < top + h; y += 1) {
    for (let x = left; x < left + w; x += 1) {
      const text = LANDMARKS[TILE_GRID[y][x]];
      if (text) marks.push({ x, y, kind: "place", text });
    }
  }
  for (const npc of NPCS.filter(here)) marks.push({ x: npc.x, y: npc.y, kind: npcMark(player, npc.id) ? "quest" : "person", text: npcMark(player, npc.id) ?? "", name: pt ? npc.namePt : npc.name });
  for (const spot of visibleSpots(player).filter(here)) marks.push({ x: spot.x, y: spot.y, kind: "spot", text: "" });
  for (const m of game.monsters) if (m.hp > 0 && here(m)) marks.push({ x: m.x, y: m.y, kind: "monster", text: "" });
  for (const stone of game.gravestones) if (stone.items.length > 0 && here(stone)) marks.push({ x: stone.x, y: stone.y, kind: "grave", text: "†" });
  const goal = isRoom(player.y) ? null : wayToQuest(player, game.monsters)?.target;
  if (goal && here(goal)) marks.push({ ...goal, kind: "goal", text: "" });
  marks.push({ x: player.x, y: player.y, kind: "player", text: "" });

  const spotOf = ({ x, y }: { x: number; y: number }) => ({ left: `${((x - left + 0.5) / w) * 100}%`, top: `${((y - top + 0.5) / h) * 100}%` });
  const walk = (event: MouseEvent<HTMLElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    onWalk(left + Math.floor(((event.clientX - box.left) / box.width) * w), top + Math.floor(((event.clientY - box.top) / box.height) * h));
  };

  return (
    <div className="map-overlay is-center">
      <div className="map-modal world-modal">
        <div className="map-head">
          <PixelText text={below ? getZoneName(zoneAt(player.x, player.y), lang) : pt ? "Mapa do Mundo" : "World Map"} />
          <button type="button" className="btn btn-primary btn-compact" onClick={onClose}>
            {pt ? "Fechar Mapa" : "Close Map"}
          </button>
        </div>
        <div className="world-sheet" style={{ aspectRatio: `${w} / ${h}`, maxWidth: `calc((100dvh - 190px) * ${w / h})` }} data-testid="world-sheet" onClick={walk}>
          <canvas ref={canvasRef} width={w * MAP_CELL} height={h * MAP_CELL} />
          {below ? null : REGIONS.map((region) => {
            const size = sizeOf(region.id);
            return (
              <span key={region.id} className={`world-name${region.id === "mirage" ? " is-city" : ""}`} data-testid={`world-${region.id}`} style={spotOf({ x: region.x + size.w / 2, y: region.y - 1.2 })}>
                <strong>{region.id === "vale" ? getZoneName("village", lang) : pt ? region.namePt : region.name}</strong> {region.level}
              </span>
            );
          })}
          {marks.map((mark, index) => (
            <span key={index} title={mark.name} className={`world-mark is-${mark.kind}`} style={spotOf(mark)}>{mark.text}</span>
          ))}
        </div>
        <div className="world-legend">
          <span>{pt ? "Clique no mapa para andar até lá." : "Click the map to walk there."}</span>
          <span><i className="world-mark is-player" /> {pt ? "Você" : "You"}</span>
          <span><i className="world-mark is-monster" /> {pt ? "Monstro" : "Monster"}</span>
          <span><i className="world-mark is-goal" /> {pt ? "Seu objetivo" : "Your goal"}</span>
          <span><b className="world-quest">!</b> {pt ? "Missão" : "Quest"} <b className="world-quest">?</b> {pt ? "Entregar" : "Deliver"}</span>
          <span>▼ {pt ? "Escada" : "Stairs"} · D {pt ? "Masmorra" : "Dungeon"} · F {pt ? "Fonte" : "Fountain"} · M {pt ? "Mercador" : "Merchant"} · Q {pt ? "Contratos" : "Contracts"} · † {pt ? "Lápide" : "Gravestone"}</span>
        </div>
      </div>
    </div>
  );
}
