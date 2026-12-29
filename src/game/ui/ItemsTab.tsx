import { useMemo, useState } from "react";
import { ItemIcon } from "../art/icons";
import { ITEMS } from "../content/data";
import { callingLevel, seasoned } from "../player/calling";
import { equipBlock, gearFits } from "../combat/weapons";
import { slotForItem } from "../helpers";
import { rarityOf, sourcesOf, type Rarity } from "../player/itemSources";
import type { ItemDef, ItemKind, Lang, PlayerState } from "../types";

const GROUPS: { id: string; pt: string; en: string; kinds: ItemKind[] }[] = [
  { id: "weapon", pt: "Armas", en: "Weapons", kinds: ["weapon"] },
  { id: "helmet", pt: "Cabeça", en: "Head", kinds: ["helmet"] },
  { id: "armor", pt: "Corpo", en: "Body", kinds: ["armor"] },
  { id: "legs", pt: "Pernas", en: "Legs", kinds: ["legs"] },
  { id: "boots", pt: "Pés", en: "Feet", kinds: ["boots"] },
  { id: "shield", pt: "Escudos", en: "Shields", kinds: ["shield"] },
  { id: "jewel", pt: "Anéis e amuletos", en: "Rings and amulets", kinds: ["ring", "amulet"] },
];
const RARITY: Record<Rarity, Record<Lang, string>> = {
  common: { pt: "Comum", en: "Common" }, uncommon: { pt: "Incomum", en: "Uncommon" }, rare: { pt: "Raro", en: "Rare" }, legendary: { pt: "Lendário", en: "Legendary" },
};

/** The whole wardrobe of the world, and where each piece comes from. */
export function ItemsTab({ player, lang, stats }: { player: PlayerState; lang: Lang; stats: (item: ItemDef) => string }) {
  const pt = lang === "pt";
  const [group, setGroup] = useState("weapon");
  const [mine, setMine] = useState(true);
  const all = useMemo(() => Object.values(ITEMS).filter((item) => slotForItem(item)), []);
  const kinds = GROUPS.find((entry) => entry.id === group)!.kinds;
  const shown = all.filter((item) => kinds.includes(item.kind) && (!mine || gearFits(player, item))).sort((a, b) => (a.minLevel ?? 1) - (b.minLevel ?? 1) || a.value - b.value);
  const owned = new Set([...player.inventory.map((entry) => entry.item.id), ...Object.values(player.equipment).flatMap((item) => (item ? [item.id] : [])), ...(player.equippedRing ? [player.equippedRing.id] : [])]);
  return (
    <>
      <div className="item-filters">
        {GROUPS.map((entry) => (
          <button key={entry.id} type="button" className={`btn btn-compact${group === entry.id ? " btn-primary" : ""}`} data-testid={`items-${entry.id}`} onClick={() => setGroup(entry.id)}>
            {entry[lang]}
          </button>
        ))}
        <label className="item-mine">
          <input type="checkbox" checked={mine} onChange={(event) => setMine(event.target.checked)} /> {pt ? "Só da minha classe" : "Only for my class"}
        </label>
      </div>
      <div className="log-title">{pt ? `${shown.length} ITENS` : `${shown.length} ITEMS`}</div>
      {shown.length === 0 ? <div className="faint">{pt ? "Sua classe não usa nada deste tipo." : "Your class wears nothing of this kind."}</div> : null}
      {shown.map((item) => {
        const rarity = rarityOf(item.id);
        const sources = sourcesOf(item.id);
        return (
          <div key={item.id} className={`journey-row${(item.kind === "weapon" || item.kind === "shield" ? Math.min(player.level, callingLevel(player)) : player.level) < (item.minLevel ?? 1) ? " is-far" : ""}`} data-testid={`item-${item.id}`}>
            <ItemIcon item={item} size={40} />
            <div className="journey-copy">
              <strong className={`rarity-${rarity}`}>{pt ? item.namePt : item.name}{owned.has(item.id) ? " ✓" : ""}</strong>
              <span className="journey-reward">{RARITY[rarity][lang]} · {stats(item)}{!mine && equipBlock(seasoned(player, 99), item, lang) ? (pt ? " · não é da sua classe" : " · not for your class") : ""}</span>
              {sources.slice(0, 3).map((source) => <span key={source.en} className="item-source">{source[lang]}</span>)}
              {sources.length > 3 ? <span className="item-source">{pt ? `e mais ${sources.length - 3}` : `and ${sources.length - 3} more`}</span> : null}
            </div>
            <strong className="journey-reward">{(item.kind === "weapon" || item.kind === "shield") && item.minLevel ? (pt ? "Maestria" : "Mastery") : pt ? "Nv" : "Lv"} {item.minLevel ?? 1}</strong>
          </div>
        );
      })}
    </>
  );
}
