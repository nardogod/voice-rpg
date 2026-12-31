import { ItemIcon } from "../art/icons";
import { ArtIcon } from "../art/spellIcons";
import { textOf } from "../battle/arts";
import { shapeName } from "../battle/look";
import { POWER_LEVELS, WEAR_KEYS, WEAR_SLOTS, powerId, type WearSlot } from "../battle/pieces";
import { artFor, trailOf } from "../battle/state";
import { MAKE_NAMES } from "../combat/weapons";
import { STYLES } from "../battle/arts";
import { ITEMS } from "../content/data";
import { MAX_MASTERY, perkText } from "../player/mastery";
import { GIFT_LEVEL, GIFT_GROWS, SLOT_NAMES, giftNow, giftPick, giftsFor, makeOf, pieceOf, powerPick } from "../player/pieces";
import type { Lang, PlayerState } from "../types";

const BARE: Record<WearSlot, string> = { head: "leather_helmet", legs: "leather_legs", boots: "leather_boots" };
/** Helmet, legs or boots, under the wheel of masteries: the power it brings to its key, and the gift it gives. */
export function PieceBoard({ slot, player, lang, onChoose }: { slot: WearSlot; player: PlayerState; lang: Lang; onChoose: (slot: WearSlot, what: "power" | "gift", pick: number) => void }) {
  const pt = lang === "pt";
  const make = makeOf(player, slot);
  const now = pieceOf(player, slot);
  const trail = STYLES[player.branch][lang][trailOf(player)];
  return (
    <section className="piece-board" data-testid="piece-board">
      <div className="journey-row mastery-detail">
        <ItemIcon item={player.equipment[slot] ?? ITEMS[BARE[slot]] ?? ITEMS.leather_boots} size={40} />
        <div className="journey-copy">
          <strong>{SLOT_NAMES[slot][lang]} · {pt ? "nível" : "level"} {now.level}/{MAX_MASTERY}</strong>
          <div className="bar-track"><div className="bar-fill bar-skill" style={{ width: `${now.next ? (now.xp / now.next) * 100 : 100}%` }} /></div>
          <span className="journey-reward">{now.next ? (pt ? `Faltam ${(now.next - now.xp).toLocaleString("pt-BR")} XP para o ${now.level + 1}. ` : `${(now.next - now.xp).toLocaleString("en")} XP to ${now.level + 1}. `) : ""}{pt ? "Aprende com cada vitória com a peça vestida. Trocar por outra melhor não perde o nível." : "Learns from each victory with the piece on. A better one keeps the level."}</span>
        </div>
      </div>
      {make ? (
        <>
          <p className="muted">{pt ? `Tipo: ${MAKE_NAMES[make].pt}. Trilha: ${trail}. O tipo da peça decide os poderes, e a trilha soma um efeito a cada um.` : `Make: ${MAKE_NAMES[make].en}. Trail: ${trail}. The make decides the powers, and the trail adds something to each.`}</p>
          <strong className="piece-head">{pt ? "Poder" : "Power"} <kbd>{WEAR_KEYS[WEAR_SLOTS.indexOf(slot)]}</kbd></strong>
          {POWER_LEVELS.map((from, pick) => {
            const art = artFor(player, powerId(make, slot, pick));
            const open = now.level >= from;
            const on = powerPick(player, slot, make) === pick;
            return (
              <button key={art.id} type="button" className={`piece-power${on ? " is-on" : ""}${open ? "" : " is-locked"}`} data-testid={`power-${slot}-${pick}`} aria-pressed={on} disabled={!open} onClick={() => onChoose(slot, "power", pick)}>
                <ArtIcon id={art.id} size={40} />
                <span><strong>{art.name}{open ? on ? <em>{pt ? "em uso" : "in use"}</em> : null : <em>{pt ? "nível" : "level"} {from}</em>}</strong><small>{shapeName(art, lang)} · {pt ? "espera" : "wait"} {art.wait} s</small><span>{textOf(art, lang)}</span></span>
              </button>
            );
          })}
          <strong className="piece-head">{pt ? "Bônus" : "Gift"}{now.level < GIFT_LEVEL ? <em>{pt ? `abre no nível ${GIFT_LEVEL}` : `opens at level ${GIFT_LEVEL}`}</em> : now.level < GIFT_GROWS[1] ? <em>{pt ? `cresce no nível ${GIFT_GROWS.find((from) => from > now.level)}` : `grows at level ${GIFT_GROWS.find((from) => from > now.level)}`}</em> : null}</strong>
          <div className="piece-gifts">
            {giftsFor(player, slot, make).map((gift, pick) => (
              <button key={pick} type="button" className={`btn btn-compact${giftPick(player, slot) === pick ? " btn-primary" : ""}`} data-testid={`gift-${slot}-${pick}`} aria-pressed={giftPick(player, slot) === pick} disabled={now.level < GIFT_LEVEL} onClick={() => onChoose(slot, "gift", pick)}>
                <b>{pick === 0 ? MAKE_NAMES[make][lang] : trail}</b><span>{perkText(giftNow(player, slot, gift), lang)}</span>
              </button>
            ))}
          </div>
        </>
      ) : <p className="muted">{pt ? "Vista uma peça aqui para ver os poderes dela." : "Put a piece on to see its powers."}</p>}
    </section>
  );
}
