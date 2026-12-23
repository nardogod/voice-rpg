import { TILE_PX, VIEW_H, VIEW_W } from "../../game/content/data";
import type { App } from "../useGame";

/** The map. */
export function WorldView({ app }: { app: App }) {
  const { canvasRef } = app;

  return (
    <div className="canvas-wrap">
      <div className="dir-label dir-n">Norte</div>
      <div className="dir-row">
        <div className="dir-label dir-w">Oeste</div>
        <canvas
          ref={canvasRef}
          className="world-canvas"
          width={VIEW_W * TILE_PX}
          height={VIEW_H * TILE_PX}
        />
        <div className="dir-label dir-e">Leste</div>
      </div>
      <div className="dir-label dir-s">Sul</div>
    </div>
  );
}
