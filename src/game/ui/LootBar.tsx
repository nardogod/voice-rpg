import { useState } from "react";
import { ItemIcon, MaterialIcon } from "../art/icons";
import { equipBlock } from "../combat/weapons";
import { ITEMS, MONSTERS } from "../content/data";
import { GRADES, gradeOf } from "../content/drops";
import { canCarry, stackWeight } from "../player/capacity";
import { groundHere } from "../player/ground";
import { MATERIALS, sellPrice } from "../player/progress";
import { sameScreen } from "../helpers";
import type { GameAction, Lang, PlayerState } from "../types";
import { conciseItemStats } from "./TibiaHud";

/** All that the last monster left, and what still lies here: take it all with one tap, or choose. */
export function LootBar({ player, fighting, lang, onAction }: { player: PlayerState; fighting: boolean; lang: Lang; onAction: (action: GameAction) => void }) {
  const pt = lang === "pt";
  const [open, setOpen] = useState(false);
  const [closed, setClosed] = useState<PlayerState["haul"]>(undefined);
  const rows = groundHere(player);
  const last = player.haul && player.haul !== closed && sameScreen(player.haul.x, player.haul.y, player.x, player.y) ? player.haul : undefined;
  if ((rows.length === 0 && !last) || fighting || player.dead) return null;
  const monster = last ? MONSTERS[last.templateId] : null;
  const chanceOf = (id: string) => last?.items.find((entry) => entry.itemId === id)?.chance;
  const tint = (id: string) => { const chance = chanceOf(id); return chance === undefined ? undefined : GRADES[gradeOf(chance)].color; };
  // What lies here from earlier fights is told apart from what this monster left.
  const older = rows.filter(({ item }) => !last?.items.some((entry) => entry.itemId === item.id && !entry.inBag));
  return (
    <div className="crawl-bar loot-bar" data-testid="loot-bar">
      <div className="loot-list">
        <strong>{monster ? `${pt ? "Loot de" : "Loot of"} ${pt ? monster.namePt : monster.name}${last?.rare ? " ★" : ""}${last?.more ? (pt ? ` e mais ${last.more}` : ` and ${last.more} more`) : ""}` : pt ? "No chão" : "On the ground"}</strong>
        {last ? <span className="loot-chip"><ItemIcon item={ITEMS.gold_coin} size={20} /> {last.gold}g</span> : null}
        {last?.materials.map(([id, qty]) => <span key={id} className="loot-chip"><MaterialIcon id={id} size={20} /> {MATERIALS[id][pt ? "namePt" : "name"]} x{qty}</span>)}
        {last?.items.filter((entry) => entry.inBag || rows.some(({ item }) => item.id === entry.itemId)).map(({ itemId, qty, inBag }) => (
          <span key={`${itemId}${inBag}`} className={`loot-chip${inBag ? "" : " is-waiting"}`} style={{ color: tint(itemId) }}><ItemIcon item={ITEMS[itemId]} size={20} /> {ITEMS[itemId][pt ? "namePt" : "name"]}{qty > 1 ? ` x${qty}` : ""}</span>
        ))}
        {older.map(({ item, qty }) => <span key={item.id} className="loot-chip is-waiting"><ItemIcon item={item} size={20} />{qty > 1 ? ` x${qty}` : ""}</span>)}
      </div>
      {rows.length > 0 ? (
        <span className="loot-all">
          <button type="button" className="btn btn-primary btn-compact" data-testid="loot-all" onClick={() => onAction({ type: "loot_take" })}>{pt ? "Pegar tudo" : "Take all"}</button>
          <button type="button" className={`btn btn-compact${open ? " is-active" : ""}`} aria-expanded={open} data-testid="loot-open" onClick={() => setOpen(!open)}>{pt ? "Escolher" : "Choose"}</button>
        </span>
      ) : (
        <button type="button" className="btn btn-compact" data-testid="loot-close" aria-label={pt ? "Fechar" : "Close"} onClick={() => setClosed(player.haul)}>×</button>
      )}
      {open && rows.length > 0 ? (
        <div className="loot-rows">
          {rows.map(({ item, qty }) => {
            const wrong = equipBlock(player, item, lang) !== null;
            const stats = conciseItemStats(item);
            return (
              <div key={item.id} className="loot-row" data-testid={`loot-${item.id}`}>
                <ItemIcon item={item} size={30} />
                <span className="loot-copy">
                  <b style={{ color: tint(item.id) }}>{pt ? item.namePt : item.name}{qty > 1 ? ` x${qty}` : ""}</b>
                  <small className={canCarry(player, item) ? undefined : "is-missing"}>{stats ? `${stats} · ` : ""}{stackWeight(item, qty)} oz · <span className="loot-price">{pt ? "vende por" : "sells for"} {sellPrice(item) * qty}g</span>{wrong ? (pt ? " · não serve para você" : " · not for you") : ""}</small>
                </span>
                <button type="button" className="btn btn-primary btn-compact" onClick={() => onAction({ type: "loot_take", itemQuery: item.name })}>{pt ? "Pegar" : "Take"}</button>
                <button type="button" className="btn btn-compact" aria-label={pt ? `Deixar ${item.namePt}` : `Leave ${item.name}`} onClick={() => onAction({ type: "loot_leave", itemQuery: item.name })}>×</button>
              </div>
            );
          })}
          <button type="button" className="btn btn-compact" data-testid="loot-leave" onClick={() => onAction({ type: "loot_leave" })}>{pt ? "Deixar tudo" : "Leave all"}</button>
        </div>
      ) : null}
    </div>
  );
}

/** In the village, while the portal of the spell home is open. */
export function PortalBar({ minutes, dungeon, lang, onEnter }: { minutes: number; dungeon: boolean; lang: Lang; onEnter: () => void }) {
  const pt = lang === "pt";
  return (
    <div className="crawl-bar" data-testid="portal-bar">
      <strong>{pt ? "Portal aberto" : "Portal open"} <span className="muted">{pt ? `fecha em ${minutes} min` : `closes in ${minutes} min`}</span></strong>
      <button type="button" className="btn btn-primary btn-compact" data-testid="portal-enter" onClick={onEnter}>
        {dungeon ? (pt ? "Voltar à masmorra" : "Back to the dungeon") : pt ? "Voltar pelo portal" : "Go back"}
      </button>
    </div>
  );
}
