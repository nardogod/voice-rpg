import { ItemIcon } from "../art/icons";
import { STYLES } from "../battle/arts";
import { MAKE_NAMES } from "../combat/weapons";
import { BRANCHES } from "../content/branches";
import { ITEMS } from "../content/data";
import { BOTH, LEGEND, MAX_MASTERY, MILESTONES, perkText, trailIndex } from "../player/mastery";
import { PIECE_EDGE, SLOT_AIMS, SLOT_NAMES, makeOf, pairOf, pieceEdge, pieceOf, piecePick, type WearMake, type WearSlot } from "../player/pieces";
import type { Lang, PlayerState } from "../types";

const EDGE_TEXT: Record<WearMake, Record<Lang, (value: string) => string>> = {
  plate: { pt: (value) => `recebe ${value} menos dano`, en: (value) => `takes ${value} less damage` },
  leather: { pt: (value) => `crítico +${value}`, en: (value) => `critical +${value}` },
  cloth: { pt: (value) => `ataques e magias +${value}`, en: (value) => `attacks and spells +${value}` },
};
export const PIECE_LOOK: Record<WearSlot, string> = { head: "leather_helmet", legs: "leather_legs", boots: "leather_boots" };
/** Helmet, legs or boots, under the wheel of masteries: the level, and the gift to pick at each milestone. */
export function PieceBoard({ slot, player, lang, onChoose }: { slot: WearSlot; player: PlayerState; lang: Lang; onChoose: (slot: WearSlot, tier: number, pick: 0 | 1) => void }) {
  const pt = lang === "pt";
  const make = makeOf(player, slot);
  const now = pieceOf(player, slot);
  const trail = STYLES[player.branch][lang][trailIndex(player)];
  const percent = (value: number) => `${(Math.round(value * 100) / 100).toLocaleString(pt ? "pt-BR" : "en")}%`;
  return (
    <section data-testid="piece-board">
      <div className="journey-row mastery-detail">
        <ItemIcon item={player.equipment[slot] ?? ITEMS[PIECE_LOOK[slot]]} size={40} />
        <div className="journey-copy">
          <strong>{SLOT_NAMES[slot][lang]} · {pt ? "nível" : "level"} {now.level}/{MAX_MASTERY}</strong>
          <div className="bar-track"><div className="bar-fill bar-skill" style={{ width: `${now.next ? (now.xp / now.next) * 100 : 100}%` }} /></div>
          <span className="journey-reward">{now.next ? (pt ? `Faltam ${(now.next - now.xp).toLocaleString("pt-BR")} XP para o ${now.level + 1}` : `${(now.next - now.xp).toLocaleString("en")} XP to ${now.level + 1}`) : pt ? "Dominada" : "Mastered"} · {pt ? "Aprende com cada vitória com a peça vestida. Trocar por outra melhor não perde o nível." : "Learns from each victory with the piece on. A better one keeps the level."}</span>
{make ? <span className="growth-now"><b>{pt ? "Agora" : "Now"}</b> {MAKE_NAMES[make][lang]}: {EDGE_TEXT[make][lang](percent(pieceEdge(make, now.level).value))}</span> : null}
          {make ? <span className="growth-now"><b>{pt ? "Cada nível" : "Each level"}</b> {EDGE_TEXT[make][lang](percent(PIECE_EDGE[make].value))}</span> : null}
        </div>
      </div>
      {make ? (
        <>
          <div className="mastery-trail" data-testid="mastery-trail">{SLOT_NAMES[slot][lang]}: <b>{SLOT_AIMS[slot][lang]}</b> · {pt ? BRANCHES[player.branch].namePt : BRANCHES[player.branch].name}{slot === "legs" ? ` · ${trail}` : ""}</div>
          <div className="mastery-line" aria-hidden="true">
            <i style={{ width: `${now.level}%` }} />
            {[...MILESTONES, ...BOTH, MAX_MASTERY].map((level) => <b key={level} className={now.level >= level ? "is-on" : undefined} style={{ left: `${level}%` }}>{level}</b>)}
          </div>
          {MILESTONES.map((needs, tier) => {
            const open = now.level >= needs;
            const pick = piecePick(player, slot, tier);
            const both = now.level >= (BOTH[tier] ?? Infinity);
            const legend = tier === BOTH.length && now.level >= MAX_MASTERY;
            return (
              <div key={needs} className={`mastery-tier${open ? "" : " is-locked"}`}>
                <strong>{pt ? "Nível" : "Level"} {needs}</strong>
                {pairOf(player, slot, tier).map((entry, i) => (
                  <button key={i} type="button" className={`btn btn-compact${both || pick === i ? " btn-primary" : ""}`} data-testid={`gift-${slot}-${tier}-${i}`} aria-pressed={both || pick === i} disabled={!open || both} onClick={() => onChoose(slot, tier, i as 0 | 1)}>
                    {entry.name ? <b>{entry.name[lang]}</b> : null}
                    <span>{perkText(legend ? { ...entry, value: entry.value * LEGEND } : entry, lang)}</span>
                  </button>
                ))}
                <small className="mastery-later">
                  {tier < BOTH.length
                    ? both ? (pt ? "✓ Os dois valem juntos" : "✓ Both work together") : pt ? `No nível ${BOTH[tier]}, os dois valem juntos` : `At level ${BOTH[tier]}, both work together`
                    : legend ? (pt ? "✓ Vale metade a mais" : "✓ Worth half as much again") : pt ? `No nível ${MAX_MASTERY}, vale metade a mais` : `At level ${MAX_MASTERY}, worth half as much again`}
                </small>
              </div>
            );
          })}
          <div className="faint">{pt ? "Em uso: vale enquanto a peça estiver vestida, sem precisar do conjunto." : "In use: works while the piece is on, with no need of the whole set."}</div>
        </>
      ) : <div className="faint">{pt ? "Vista uma peça aqui para ver e escolher os bônus." : "Put a piece on to see and pick its gifts."}</div>}
    </section>
  );
}
