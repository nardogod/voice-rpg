import { useEffect, useRef, useState } from "react";
import type { Who } from "../art3d/figure";
import { openBooth } from "./booth";
import { cast } from "./cast/studio";
import { solidUrl } from "./solid";

const urls = new Map<string, string>();
const EMPTY = "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==";
/** Somebody's picture in a window: the body from the map when that look is on, the small drawing otherwise. */
export function Likeness({ who, face, old, className, width, height }: { who: Who; face?: number; old: () => HTMLCanvasElement; className?: string; width?: number; height?: number }) {
  const key = ("beast" in who ? who.beast : [who.gear.head, who.gear.armor, who.gear.legs, who.gear.boots, who.gear.weapon, who.gear.shield].map((item) => (item ? item.id + item.visual.palette.primary : "")).join() + (who.costume ?? "") + JSON.stringify([who.body.branch, who.body.girl, who.body.beard, who.body.skin?.[2], who.cape, who.ghost])) + (face ?? "");
  const [shown, setShown] = useState({ key: "", url: "" });
  const [failed, setFailed] = useState(false);
  const frame = useRef<HTMLImageElement>(null);
  useEffect(() => {
    if (!cast.on || urls.has(key)) return;
    let gone = false;
    const call = () => void openBooth().then((booth) => booth.portrait({ who, face })).then((url) => { if (!url) throw new Error("no picture"); urls.set(key, url); if (!gone) setShown({ key, url }); }).catch(() => { if (!gone) setFailed(true); });
    // A long list only asks for the pictures that are in sight.
    if (typeof IntersectionObserver === "undefined" || !frame.current) { call(); return () => { gone = true; }; }
    const eye = new IntersectionObserver((seen) => { if (seen.some((entry) => entry.isIntersecting)) { eye.disconnect(); call(); } }, { rootMargin: "120px" });
    eye.observe(frame.current);
    return () => { gone = true; eye.disconnect(); };
    // The key says everything about who it is.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  const deep = cast.on && !failed;
  const url = deep ? urls.get(key) ?? (shown.key === key ? shown.url : EMPTY) : solidUrl(old());
  return <img ref={frame} src={url} alt="" className={`${className ?? ""}${deep ? " is-carved" : ""}`} width={width} height={height} draggable={false} />;
}
