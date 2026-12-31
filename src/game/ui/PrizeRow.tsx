import { ITEMS } from "../content/data";
import { ARTS } from "../battle/arts";
import { MATERIALS } from "../player/progress";
import { ItemIcon, MaterialIcon } from "../art/icons";
import type { Lang, MaterialId } from "../types";

/** What a piece of work pays, drawn: nobody should have to accept it to find out. */
export function PrizeRow({ prize, lang, title }: { prize: { gold: number; xp?: number; items?: Record<string, number>; materials?: Partial<Record<MaterialId, number>>; art?: string }; lang: Lang; title?: string }) {
  const pt = lang === "pt";
  return (
    <div className="prize-row" data-testid="prize-row">
      <b>{title ?? (pt ? "Recompensa" : "Reward")}</b>
      {prize.gold > 0 ? <span className="is-gold">{prize.gold.toLocaleString(pt ? "pt-BR" : "en")}g</span> : null}
      {prize.xp ? <span className="is-xp">{prize.xp.toLocaleString(pt ? "pt-BR" : "en")} XP</span> : null}
      {Object.entries(prize.items ?? {}).map(([id, qty]) => <span key={id} title={pt ? ITEMS[id].namePt : ITEMS[id].name}><ItemIcon item={ITEMS[id]} size={22} /> {qty > 1 ? `${qty}x ` : ""}{pt ? ITEMS[id].namePt : ITEMS[id].name}</span>)}
      {Object.entries(prize.materials ?? {}).map(([id, qty]) => <span key={id}><MaterialIcon id={id as MaterialId} size={18} /> {qty}x {pt ? MATERIALS[id as MaterialId].namePt : MATERIALS[id as MaterialId].name}</span>)}
      {prize.art ? <span className="is-art">{pt ? "Magia" : "Spell"} {prize.art === "vita" ? "Vita II" : ARTS[prize.art].name}</span> : null}
    </div>
  );
}
