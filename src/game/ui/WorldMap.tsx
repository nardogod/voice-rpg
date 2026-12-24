import { useEffect, useRef } from "react";
import { NPCS, SCREENS, TILE_GRID, TILE_PX, VIEW_H, VIEW_W } from "../content/data";
import { sameScreen } from "../helpers";
import { PixelText } from "../art/pixelSvg";
import { paintScreen } from "../art/render";
import { npcMark, visibleSpots } from "../adventure/story";
import type { GameState, Lang } from "../types";

type Screen = (typeof SCREENS)[number];

const LANDMARKS: Partial<Record<string, string>> = { fountain: "F", merchant: "M", board: "Q", crawl_door: "D" };

function ScreenMap({ screen, game, lang }: { screen: Screen; game: GameState; lang: Lang }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const left = screen.col * VIEW_W;
  const top = screen.row * VIEW_H;
  const here = sameScreen(game.player.x, game.player.y, left, top);

  useEffect(() => {
    if (canvasRef.current) paintScreen(canvasRef.current, screen.col, screen.row);
  }, [screen]);

  const marks: { x: number; y: number; kind: string; text: string }[] = [];
  for (let y = top; y < top + VIEW_H; y += 1) {
    for (let x = left; x < left + VIEW_W; x += 1) {
      const text = LANDMARKS[TILE_GRID[y][x]];
      if (text) marks.push({ x, y, kind: "place", text });
    }
  }
  for (const npc of NPCS) if (sameScreen(npc.x, npc.y, left, top)) marks.push({ x: npc.x, y: npc.y, kind: npcMark(game.player, npc.id) ? "quest" : "person", text: npcMark(game.player, npc.id) ?? "" });
  for (const spot of visibleSpots(game.player)) if (sameScreen(spot.x, spot.y, left, top)) marks.push({ x: spot.x, y: spot.y, kind: "spot", text: "" });
  for (const m of game.monsters) if (sameScreen(m.x, m.y, left, top)) marks.push({ x: m.x, y: m.y, kind: "monster", text: "" });
  for (const stone of game.gravestones) {
    if (stone.items.length > 0 && sameScreen(stone.x, stone.y, left, top)) marks.push({ x: stone.x, y: stone.y, kind: "grave", text: "†" });
  }
  if (here) marks.push({ x: game.player.x, y: game.player.y, kind: "player", text: "" });

  return (
    <figure className={`world-screen${here ? " is-here" : ""}`} data-testid={`world-${screen.id}`}>
      <div className="world-picture">
        <canvas ref={canvasRef} width={VIEW_W * TILE_PX} height={VIEW_H * TILE_PX} />
        {marks.map((mark, index) => (
          <span
            key={index}
            className={`world-mark is-${mark.kind}`}
            style={{ left: `${((mark.x - left + 0.5) / VIEW_W) * 100}%`, top: `${((mark.y - top + 0.5) / VIEW_H) * 100}%` }}
          >
            {mark.text}
          </span>
        ))}
      </div>
      <figcaption>
        <strong>{lang === "pt" ? screen.namePt : screen.name}</strong>
        <span>
          {lang === "pt" ? "Nível" : "Level"} {screen.level}
        </span>
      </figcaption>
    </figure>
  );
}

export function WorldMap({ game, lang, onClose }: { game: GameState; lang: Lang; onClose: () => void }) {
  const pt = lang === "pt";
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" || event.key.toLowerCase() === "m") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div className="map-overlay is-center">
      <div className="map-modal world-modal">
        <div className="map-head">
          <PixelText text={pt ? "Mapa do Mundo" : "World Map"} />
          <button type="button" className="btn btn-primary btn-compact" onClick={onClose}>
            {pt ? "Fechar Mapa" : "Close Map"}
          </button>
        </div>
        <div className="world-grid">
          {SCREENS.map((screen) => (
            <ScreenMap key={screen.id} screen={screen} game={game} lang={lang} />
          ))}
          <div className="world-legend">
            <div><i className="world-mark is-player" /> {pt ? "Você" : "You"}</div>
            <div><i className="world-mark is-monster" /> {pt ? "Monstro" : "Monster"}</div>
            <div><i className="world-mark is-spot" /> {pt ? "Item de missão" : "Quest item"}</div>
            <div><b className="world-quest">!</b> {pt ? "Missão" : "Quest"} · <b className="world-quest">?</b> {pt ? "Entregar" : "Deliver"}</div>
            <div>F {pt ? "Fonte" : "Fountain"} · M {pt ? "Mercador" : "Merchant"}</div>
            <div>D {pt ? "Masmorra" : "Dungeon"}</div>
            <div>Q {pt ? "Contratos" : "Contracts"} · † {pt ? "Lápide" : "Gravestone"}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
