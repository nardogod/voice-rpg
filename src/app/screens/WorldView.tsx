import { build3, view } from "../../game/art/render";
import { lens, zoom } from "../../game/art/lens";
import { ARTS } from "../../game/battle/arts";
import { covers, spanOf } from "../../game/battle/engine";
import { FightSigns } from "../../game/ui/FightSigns";
import { PetFrames } from "../../game/ui/PetFrames";
import { BuffStrip } from "../../game/ui/BuffStrip";
import { useEffect, useRef, type PointerEvent } from "react";
import { scene, setPicture, usePicture } from "../look";
import { isTouch, useHand } from "../hooks/useWide";
import { PeerCard } from "./PeerCard";
import { PartyFrames } from "./PartyFrames";
import type { App } from "../useGame";

/** Fingers on the world, with the phone on its side: one taps, two bring it closer or farther. */
function useTaps({ tapAt }: App) {
  const down = useRef(new Map<number, { x: number; y: number; at: number; moved: boolean }>());
  const gap = useRef(0);
  const apart = () => { const [a, b] = [...down.current.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  const off = (event: PointerEvent) => { const was = down.current.get(event.pointerId); down.current.delete(event.pointerId); return was; };
  return {
    onPointerDown: (event: PointerEvent) => {
      down.current.set(event.pointerId, { x: event.clientX, y: event.clientY, at: Date.now(), moved: false });
      if (down.current.size === 2) { gap.current = apart(); for (const finger of down.current.values()) finger.moved = true; }
    },
    onPointerMove: (event: PointerEvent) => {
      const finger = down.current.get(event.pointerId);
      if (!finger) return;
      if (down.current.size !== 2) { if (Math.hypot(event.clientX - finger.x, event.clientY - finger.y) > 20) finger.moved = true; return; }
      Object.assign(finger, { x: event.clientX, y: event.clientY });
      const now = apart();
      if (Math.abs(now - gap.current) > 26) { zoom(now > gap.current ? -1 : 1); gap.current = now; }
    },
    onPointerUp: (event: PointerEvent) => { const was = off(event); if (was && !was.moved && Date.now() - was.at < 750) tapAt(event.clientX, event.clientY); },
    onPointerCancel: (event: PointerEvent) => { off(event); },
  };
}

/** The map. On a computer the mouse walks, talks and strikes on it. */
export function WorldView({ app }: { app: App }) {
  const { canvasRef, pointed, onPoint, onStrike, onTap, clearPoint } = app;
  const picture = usePicture();
  const hand = useHand();
  const taps = useTaps(app);
  const deepRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = deepRef.current;
    if (picture !== "deep" || !canvas) return;
    let gone = false;
    // A phone takes the picture away from a page that was left for a while, and gives it back a moment later.
    let wait = 0;
    const lost = (event: Event) => { event.preventDefault(); wait = window.setTimeout(() => setPicture("classic", false), 8000); };
    const back = () => window.clearTimeout(wait);
    canvas.addEventListener("webglcontextlost", lost);
    canvas.addEventListener("webglcontextrestored", back);
    void Promise.all([import("../../game/art3d/world"), import("../../game/art3d/buildings"), import("../../game/art3d/models")]).then(async ([{ World3 }, builders, { loadModels }]) => {
      await loadModels();
      if (gone) return;
      build3.current = builders;
      scene.world = new World3(canvas, isTouch());
    }).catch(() => setPicture("classic", false));
    return () => {
      gone = true;
      back();
      canvas.removeEventListener("webglcontextlost", lost);
      canvas.removeEventListener("webglcontextrestored", back);
      scene.world?.drop();
      scene.world = null;
    };
  }, [picture]);

  // Which tiles the spell under the mouse would reach.
  const art = app.aimed ? ARTS[app.aimed] : undefined;
  const { player, monsters } = app.game;
  const target = monsters.find((m) => m.uid === app.game.activeMonsterUid);
  const reach: { x: number; y: number; foe: boolean }[] = [];
  if (art && art.shape !== "self" && art.shape !== "ally") {
    const far = Math.ceil(spanOf(art) + art.reach);
    const angle = target ? Math.atan2(target.x - player.x, target.y - player.y) : { north: Math.PI, south: 0, east: Math.PI / 2, west: -Math.PI / 2 }[player.facing];
    const wide = art.shape === "cone" || art.shape === "line" ? art.shape : "around";
    const center = art.shape === "rain" && target ? target : player;
    const size = art.shape === "one" || art.shape === "chain" || art.shape === "rush" || art.shape === "back" ? spanOf(art) : art.reach;
    for (let y = center.y - far; y <= center.y + far; y += 1) for (let x = center.x - far; x <= center.x + far; x += 1) if (covers(wide, center, size, angle, { x, y })) reach.push({ x, y, foe: monsters.some((m) => m.x === x && m.y === y) });
  }

  // What lies over the picture is placed by its tile and carried along with the camera.
  const layer = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let frame = 0;
    const carry = () => {
      const el = layer.current;
      if (el) {
        el.style.transform = `translate(${(-view.x / lens.w) * 100}%, ${((-view.y * lens.k) / lens.h) * 100}%)`;
        el.style.setProperty("--w", String(lens.w));
        el.style.setProperty("--h", String(lens.h / lens.k));
      }
      frame = requestAnimationFrame(carry);
    };
    carry();
    return () => cancelAnimationFrame(frame);
  }, []);
  const place = (x: number, y: number) => ({ left: `calc(100% * ${x} / var(--w))`, top: `calc(100% * ${y} / var(--h))`, width: "calc(100% / var(--w))", height: "calc(100% / var(--h))" });

  return (
    <div className="canvas-wrap">
      <div className="dir-label dir-n">Norte</div>
      <div className="dir-row">
        <div className="dir-label dir-w">Oeste</div>
        <div className={`world-stage${picture === "deep" ? " is-deep" : ""}${pointed?.foe ? " is-foe" : pointed?.label ? " is-friend" : ""}`} data-testid="world-stage" {...(hand ? taps : { onPointerDown: onStrike, onClick: onTap })} onPointerMove={(event) => { onPoint(event); if (hand) taps.onPointerMove(event); }} onPointerLeave={clearPoint} onContextMenu={app.onMenu} onWheel={(event) => { if (picture === "deep") zoom(Math.sign(event.deltaY)); }}>
          {picture === "deep" ? (
            <>
              <canvas ref={deepRef} className="deep-canvas" />
            </>
          ) : null}
          <canvas ref={canvasRef} className="world-canvas" />
          {!player.dead && player.hp < player.maxHp * 0.3 ? <div className="near-death" data-testid="near-death" /> : null}
          <PeerCard app={app} />
          <PartyFrames app={app} />
          <PetFrames game={app.game} lang={app.lang} />
          <BuffStrip game={app.game} lang={app.lang} />
          <FightSigns game={app.game} lang={app.lang} />
          <div className="tile-layer" ref={layer}>
            {reach.map(({ x, y, foe }) => (
              <i key={`${x},${y}`} className={`reach${foe ? " is-hit" : ""}`} style={place(x, y)} />
            ))}
            {pointed ? (
              <div className="tile-cursor" style={place(pointed.x, pointed.y)}>
                {pointed.label ? <span className={pointed.y > view.y + lens.h / lens.k - 3 ? "is-above" : ""} style={{ color: pointed.color }}>{pointed.label}</span> : null}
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
