import { SHARP, view } from "../../game/art/render";
import { TILE_PX, VIEW_H, VIEW_W } from "../../game/content/data";
import { AREAS } from "../../game/content/areas";
import { reachOf } from "../../game/combat/area";
import { BuffStrip } from "../../game/ui/BuffStrip";
import { useEffect, useRef } from "react";
import type { App } from "../useGame";

/** The map. On a computer the mouse walks, talks and strikes on it. */
export function WorldView({ app }: { app: App }) {
  const { canvasRef, pointed, onPoint, onStrike, onTap, clearPoint } = app;

  const area = app.aimed ? AREAS[app.aimed] : undefined;
  const { player, monsters } = app.game;
  const target = monsters.find((m) => m.uid === app.game.activeMonsterUid);
  const reach = area && (target || area.shape === "around") ? reachOf(area, player, target, monsters) : [];

  // What lies over the picture is placed by its tile and carried along with the camera.
  const layer = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let frame = 0;
    const carry = () => {
      if (layer.current) layer.current.style.transform = `translate(${(-view.x / VIEW_W) * 100}%, ${(-view.y / VIEW_H) * 100}%)`;
      frame = requestAnimationFrame(carry);
    };
    carry();
    return () => cancelAnimationFrame(frame);
  }, []);
  const place = (x: number, y: number) => ({ left: `${(x / VIEW_W) * 100}%`, top: `${(y / VIEW_H) * 100}%`, width: `${100 / VIEW_W}%`, height: `${100 / VIEW_H}%` });

  return (
    <div className="canvas-wrap">
      <div className="dir-label dir-n">Norte</div>
      <div className="dir-row">
        <div className="dir-label dir-w">Oeste</div>
        <div className={`world-stage${pointed?.foe ? " is-foe" : pointed?.label ? " is-friend" : ""}`} data-testid="world-stage" onPointerMove={onPoint} onPointerLeave={clearPoint} onPointerDown={onStrike} onClick={onTap}>
          <canvas
            ref={canvasRef}
            className="world-canvas"
            width={VIEW_W * TILE_PX * SHARP}
            height={VIEW_H * TILE_PX * SHARP}
          />
          <BuffStrip game={app.game} lang={app.lang} />
          <div className="tile-layer" ref={layer}>
            {reach.map(({ x, y, foe }) => (
              <i key={`${x},${y}`} className={`reach${foe ? " is-hit" : ""}`} style={place(x, y)} />
            ))}
            {pointed ? (
              <div className="tile-cursor" style={place(pointed.x, pointed.y)}>
                {pointed.label ? <span className={pointed.y > view.y + VIEW_H - 3 ? "is-above" : ""} style={{ color: pointed.color }}>{pointed.label}</span> : null}
              </div>
            ) : null}
          </div>
        </div>
        <div className="dir-label dir-e">Leste</div>
      </div>
      <div className="dir-label dir-s">Sul</div>
    </div>
  );
}
