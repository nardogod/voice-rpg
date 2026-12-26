import { useEffect, useRef, useState } from "react";
import { cast, whenReady, type Sitting } from "./cast/studio";
import { solidUrl } from "./solid";

const urls = new Map<string, string>();
/** Somebody's picture in a window: the carved one when that look is on, the small one otherwise. */
export function Likeness({ of, old, className, width, height }: { of: Sitting; old: () => HTMLCanvasElement; className?: string; width?: number; height?: number }) {
  const [shown, setShown] = useState({ key: "", url: "" });
  const { key } = of;
  const frame = useRef<HTMLImageElement>(null);
  useEffect(() => {
    if (!cast.on || urls.has(key)) return;
    let gone = false;
    const call = () => whenReady(of, (canvas) => { const url = canvas.toDataURL(); urls.set(key, url); if (!gone) setShown({ key, url }); });
    // A long list only asks for the pictures that are in sight.
    if (typeof IntersectionObserver === "undefined" || !frame.current) { call(); return () => { gone = true; }; }
    const eye = new IntersectionObserver((seen) => { if (seen.some((entry) => entry.isIntersecting)) { eye.disconnect(); call(); } }, { rootMargin: "120px" });
    eye.observe(frame.current);
    return () => { gone = true; eye.disconnect(); };
    // The key says everything about who it is.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  const url = cast.on ? urls.get(key) ?? (shown.key === key ? shown.url : "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==") : solidUrl(old());
  return <img ref={frame} src={url} alt="" className={`${className ?? ""}${cast.on ? " is-carved" : ""}`} width={width} height={height} draggable={false} />;
}
