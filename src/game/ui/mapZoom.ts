import { useCallback, useEffect, useLayoutEffect, useRef, useState, type MouseEvent, type PointerEvent } from "react";

/** Pixels for each tile: how near the map can be seen, and one step of the buttons or the wheel. */
const NEAREST = 34;
const STEP = 1.35;
const KEPT = "voice-rpg-map-zoom";

export function keptNumber(key: string, other: number): number {
  try { return Number(localStorage.getItem(key)) || other; } catch { return other; }
}
export function keep(key: string, value: number): void {
  try { localStorage.setItem(key, String(value)); } catch { /* a private window forgets */ }
}

/**
 * A sheet of `w` by `h` tiles behind a window: wheel, pinch, keys and buttons come nearer, a drag moves it.
 * Whatever is under the mouse or between the fingers stays there while the size changes.
 */
export function useMapZoom(w: number, h: number, start: { x: number; y: number }, whole: boolean) {
  const view = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState(0);
  const [wanted, setWanted] = useState(() => (whole ? 0 : keptNumber(KEPT, 9)));
  const cell = fit === 0 ? 0 : Math.max(fit, Math.min(Math.max(NEAREST, fit), wanted));
  const now = useRef(cell);
  now.current = cell;
  /** The tile that has to be at this point of the window after the next drawing. */
  const hold = useRef<{ x: number; y: number; px: number; py: number } | null>(null);
  const drag = useRef<{ x: number; y: number; left: number; top: number; moved: boolean } | null>(null);

  const place = useCallback(() => {
    const box = view.current;
    const sheet = box?.firstElementChild as HTMLElement | null;
    if (!box || !sheet || !hold.current || !now.current) return;
    const { x, y, px, py } = hold.current;
    box.scrollLeft = sheet.offsetLeft + x * now.current - px;
    box.scrollTop = sheet.offsetTop + y * now.current - py;
    hold.current = null;
  }, []);

  useLayoutEffect(() => {
    const box = view.current;
    if (!box) return;
    const measure = () => setFit(Math.min(box.clientWidth / w, box.clientHeight / h));
    hold.current = { x: start.x + 0.5, y: start.y + 0.5, px: box.clientWidth / 2, py: box.clientHeight / 2 };
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(box);
    return () => watch.disconnect();
  }, [w, h]);
  useLayoutEffect(place, [cell, place]);

  const zoomTo = useCallback((next: number, point?: { px: number; py: number }) => {
    const box = view.current;
    const sheet = box?.firstElementChild as HTMLElement | null;
    if (!box || !sheet || !now.current) return;
    const low = Math.min(box.clientWidth / w, box.clientHeight / h);
    const to = Math.max(low, Math.min(Math.max(NEAREST, low), next));
    const { px, py } = point ?? { px: box.clientWidth / 2, py: box.clientHeight / 2 };
    hold.current = { x: (box.scrollLeft + px - sheet.offsetLeft) / now.current, y: (box.scrollTop + py - sheet.offsetTop) / now.current, px, py };
    if (!whole) keep(KEPT, to);
    setWanted(to);
  }, [w, h, whole]);
  const step = useCallback((by: 1 | -1, point?: { px: number; py: number }) => zoomTo(now.current * (by > 0 ? STEP : 1 / STEP), point), [zoomTo]);
  /** Brings a tile to the middle, at least this near. */
  const show = useCallback((x: number, y: number, near = 0) => {
    const box = view.current;
    if (!box) return;
    hold.current = { x: x + 0.5, y: y + 0.5, px: box.clientWidth / 2, py: box.clientHeight / 2 };
    if (near > now.current) setWanted(near);
    else place();
  }, [place]);

  // React listens to wheel and touch without the right to stop the page from scrolling.
  useEffect(() => {
    const box = view.current;
    if (!box) return;
    const at = (x: number, y: number) => { const { left, top } = box.getBoundingClientRect(); return { px: x - left, py: y - top }; };
    const onWheel = (event: WheelEvent) => { event.preventDefault(); if (event.deltaY) step(event.deltaY < 0 ? 1 : -1, at(event.clientX, event.clientY)); };
    let apart = 0;
    let from = 0;
    const spread = ({ touches: [a, b] }: TouchEvent) => Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
    const onStart = (event: TouchEvent) => { if (event.touches.length === 2) { apart = spread(event); from = now.current; } };
    const onMove = (event: TouchEvent) => {
      if (event.touches.length !== 2 || !apart) return;
      event.preventDefault();
      const [a, b] = event.touches;
      zoomTo((from * spread(event)) / apart, at((a.clientX + b.clientX) / 2, (a.clientY + b.clientY) / 2));
    };
    const onEnd = () => { apart = 0; };
    box.addEventListener("wheel", onWheel, { passive: false });
    box.addEventListener("touchstart", onStart, { passive: true });
    box.addEventListener("touchmove", onMove, { passive: false });
    box.addEventListener("touchend", onEnd);
    return () => { box.removeEventListener("wheel", onWheel); box.removeEventListener("touchstart", onStart); box.removeEventListener("touchmove", onMove); box.removeEventListener("touchend", onEnd); };
  }, [step, zoomTo]);

  /** The mouse takes hold of the paper; a finger already scrolls it. */
  const hand = {
    onPointerDown: (event: PointerEvent<HTMLElement>) => {
      const box = view.current;
      if (box && event.pointerType === "mouse" && event.button === 0) drag.current = { x: event.clientX, y: event.clientY, left: box.scrollLeft, top: box.scrollTop, moved: false };
    },
    onPointerMove: (event: PointerEvent<HTMLElement>) => {
      const [box, held] = [view.current, drag.current];
      if (!box || !held || !(event.buttons & 1)) return;
      const [dx, dy] = [event.clientX - held.x, event.clientY - held.y];
      if (Math.hypot(dx, dy) > 5) held.moved = true;
      if (held.moved) { box.scrollLeft = held.left - dx; box.scrollTop = held.top - dy; }
    },
    // The click that ends a drag is no order to walk.
    onClickCapture: (event: MouseEvent<HTMLElement>) => { if (drag.current?.moved) event.stopPropagation(); drag.current = null; },
  };

  return { view, cell, atWhole: cell <= fit * 1.01, atNearest: cell >= Math.max(NEAREST, fit) * 0.99, step, show, hand };
}
