import { textOf, LEGEND_SLOT, PRICE, SOLD_SLOT, SPECIALS } from "../battle/arts";
import { shapeName } from "../battle/look";
import { npcName, questById, questStatus } from "../adventure/story";
import { ArtIcon } from "../art/spellIcons";
import { goldFromStacks } from "../player/coins";
import type { Lang, PlayerState } from "../types";

/** The spells of no trail: four that cost a fortune, and three that no gold buys. One of each kind sits on a key. */
export function SpecialBook({ player, lang, fighting, inVillage, onSpecial }: { player: PlayerState; lang: Lang; fighting: boolean; inVillage: boolean; onSpecial: (id: string, buy: boolean) => void }) {
  const pt = lang === "pt";
  const gold = goldFromStacks(player.inventory);
  const { owned = [], worn = [] } = player.progress;
  const money = (n: number) => n.toLocaleString(pt ? "pt-BR" : "en");
  const list = (slot: number) => SPECIALS.filter(({ art }) => art.slot === slot).map(({ art, level, gold: price, quest: questId }) => {
    const mine = owned.includes(art.id);
    const quest = questId ? questById(questId) : undefined;
    const status = quest ? questStatus(player, quest) : undefined;
    return (
      <div key={art.id} className={`art-choice${mine ? " is-on" : player.level < level ? " is-shut" : ""}`} data-testid={`special-${art.id}`}>
        <ArtIcon id={art.id} size={44} />
        <span>
          <strong>{art.name}</strong>
          <em>{pt ? "Nível" : "Level"} {level} · {shapeName(art, lang)} · {Math.round(player.maxMana * PRICE[art.slot])} MP · {art.wait} s</em>
          <span>{textOf(art, lang)}</span>
          {mine ? (
            <span className="art-rank">
              {worn.includes(art.id) ? <b className="art-grand">{pt ? "em uso" : "in use"}</b> : <button type="button" className="btn btn-compact" data-testid={`wear-${art.id}`} disabled={fighting} onClick={() => onSpecial(art.id, false)}>{pt ? "Usar esta" : "Use this one"}</button>}
            </span>
          ) : price ? (
            <span className="art-rank">
              <button type="button" className={`btn btn-compact${gold >= price && player.level >= level ? " btn-primary" : ""}`} data-testid={`buy-${art.id}`} disabled={!inVillage || gold < price || player.level < level} onClick={() => onSpecial(art.id, true)}>
                {inVillage ? (pt ? "Comprar" : "Buy") : pt ? "Só na cidade" : "City only"} {money(price)}g
              </button>
              {player.level >= level && gold < price ? <small>{pt ? `Faltam ${money(price - gold)}g` : `${money(price - gold)}g short`}</small> : null}
            </span>
          ) : quest ? (
            <small>{status === "locked" ? (pt ? `Missão no nível ${level}: fale com ${npcName(quest.giver, lang)}` : `Quest at level ${level}: talk to ${npcName(quest.giver, lang)}`) : status === "offer" ? (pt ? `Fale com ${npcName(quest.giver, lang)}` : `Talk to ${npcName(quest.giver, lang)}`) : `${quest.title[lang]}: ${quest.hint[lang]}`}</small>
          ) : null}
        </span>
      </div>
    );
  });
  return (
    <>
      <h3 className="skill-section" id="rare-spells">{pt ? "Magias raras" : "Rare spells"} <kbd>Z</kbd></h3>
      <p className="muted">{pt ? "Caras, vendidas pelo Mestre de Magias. Servem em qualquer classe. Uma por vez na tecla Z." : "Dear ones, sold by the Spell Master. They suit any calling. One at a time on the Z key."}</p>
      <div className="art-choices">{list(SOLD_SLOT)}</div>
      <h3 className="skill-section">{pt ? "Magias lendárias" : "Legendary spells"} <kbd>X</kbd></h3>
      <p className="muted">{pt ? "Ninguém vende. Cada uma vem de uma missão difícil. Uma por vez na tecla X." : "Nobody sells them. Each comes from a hard quest. One at a time on the X key."}</p>
      <div className="art-choices">{list(LEGEND_SLOT)}</div>
    </>
  );
}
