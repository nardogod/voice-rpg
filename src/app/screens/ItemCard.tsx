import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { compareGear, type GearCard } from "../../game/combat/compareGear";
import { ITEMS } from "../../game/content/data";
import { gripOf } from "../../game/battle/ways";
import { giftLines } from "../../game/player/mastery";
import { forgedName } from "../../game/player/progress";
import type { App } from "../useGame";

const VERDICTS: Record<NonNullable<GearCard["verdict"]>, [pt: string, en: string]> = {
  better: ["Melhor que o seu", "Better than yours"],
  worse: ["Pior que o seu", "Worse than yours"],
  mixed: ["Ganha de um lado, perde do outro", "Better here, worse there"],
  equal: ["Igual ao seu", "Same as yours"],
};
/** What holds one item: pointing anywhere on it counts, not only on the picture. */
const HOLDERS = ".tibia-slot, .journey-row, .inv-row";

function pointedItem(target: Element | null): { id: string; box: DOMRect } | null {
  const area = target?.closest(".game-side, .map-overlay");
  if (!target || !area) return null;
  const holder = target.closest(HOLDERS);
  const inside = holder?.querySelectorAll<HTMLElement>("[data-item]") ?? [];
  const icon = target.closest<HTMLElement>("[data-item]") ?? (inside.length === 1 ? inside[0] : null);
  if (!icon?.dataset.item) return null;
  // Beside the whole panel, so that the card never hides the next item.
  const { top } = (holder ?? icon).getBoundingClientRect();
  const { left, width } = (icon.closest(".map-modal, .panel, .game-side") ?? icon).getBoundingClientRect();
  return { id: icon.dataset.item, box: new DOMRect(left, top, width, 0) };
}

/** The mouse over any piece of gear shows it beside what is worn. */
export function ItemCard({ app }: { app: App }) {
  const { game, lang } = app;
  const [pointed, setPointed] = useState<{ id: string; box: DOMRect } | null>(null);
  const card = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let last = { x: 0, y: 0 };
    let timer = 0;
    const look = (target: Element | null) => {
      const next = pointedItem(target);
      setPointed((old) => (old?.id === next?.id && old?.box.top === next?.box.top && old?.box.left === next?.box.left ? old : next));
    };
    const onOver = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      last = { x: event.clientX, y: event.clientY };
      look(event.target as Element);
    };
    // A click or a scroll can put something else under a mouse that stands still.
    const onChange = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => look(document.elementFromPoint(last.x, last.y)), 60);
    };
    const onLeave = () => setPointed(null);
    document.addEventListener("pointerover", onOver);
    document.addEventListener("click", onChange);
    document.addEventListener("keyup", onChange);
    document.addEventListener("scroll", onChange, true);
    document.documentElement.addEventListener("pointerleave", onLeave);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("pointerover", onOver);
      document.removeEventListener("click", onChange);
      document.removeEventListener("keyup", onChange);
      document.removeEventListener("scroll", onChange, true);
      document.documentElement.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  useLayoutEffect(() => {
    const node = card.current;
    if (!node || !pointed) return;
    // Beside what is pointed at, on the side that has room.
    const { box } = pointed;
    const { offsetWidth: width, offsetHeight: height } = node;
    const right = box.right + 8;
    node.style.left = `${Math.max(8, right + width < window.innerWidth - 8 ? right : box.left - width - 8)}px`;
    node.style.top = `${Math.max(8, Math.min(box.top, window.innerHeight - height - 8))}px`;
  });

  const item = pointed ? ITEMS[pointed.id] : undefined;
  const data = item ? compareGear(game.player, item, lang) : null;
  if (!item || !data) return null;
  const pt = lang === "pt";
  return (
    <div ref={card} className="item-card" role="tooltip" data-testid="item-card">
      <strong>{forgedName(game.player, item, lang)}</strong>
      {item.weaponFamily ? <span className="item-card-with">{gripOf(item).tells[lang]}</span> : null}
      {giftLines(game.player, item, lang).map((line) => <span key={line} className="item-card-gift">{line}</span>)}
      {data.same ? (
        <span className="item-card-with">{pt ? "Em uso. O que ele dá:" : "Being worn. What it gives:"}</span>
      ) : data.rows.length > 0 ? (
        <span className="item-card-with">
          {pt ? "Agora: " : "Now: "}
          {data.worn ? forgedName(game.player, data.worn, lang) : pt ? "nada nesse lugar" : "nothing there"}
        </span>
      ) : null}
      {data.verdict ? <span className={`item-card-verdict is-${data.verdict}`}>{VERDICTS[data.verdict][pt ? 0 : 1]}</span> : null}
      {data.rows.length > 0 ? (
        <dl>
          {data.rows.map((entry) => (
            <div key={entry.label} className={entry.change > 0 ? "is-up" : entry.change < 0 ? "is-down" : ""}>
              <dt>{entry.label}</dt>
              <dd>
                <span>{entry.before}</span> → {entry.after}
              </dd>
              <dd className="item-card-change">{entry.change > 0 ? `▲ ${Math.round(entry.change)}` : entry.change < 0 ? `▼ ${Math.round(-entry.change)}` : "="}</dd>
            </div>
          ))}
        </dl>
      ) : null}
      {data.block ? <span className="item-card-block">{data.block}</span> : null}
    </div>
  );
}
