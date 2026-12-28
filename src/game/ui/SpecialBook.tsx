import type { ReactNode } from "react";
import { ARTS, FORGED_SLOT, LEGEND_SLOT, PRICE, SOLD_SLOT, SPECIALS, textOf, variantOf, type Special } from "../battle/arts";
import { shapeName } from "../battle/look";
import { hasGateKey, npcName, questById, questParts, questStatus } from "../adventure/story";
import { ArtIcon } from "../art/spellIcons";
import { MaterialIcon } from "../art/icons";
import { goldFromStacks } from "../player/coins";
import { barOf, keyLabel } from "../player/hotbar";
import { ownedMaterial } from "../player/materials";
import { REAGENTS, REWRITES, canWrite, carriersText, reagentsOf, recipesFor, rewriteOf, type ReagentId, type Recipe } from "../player/scribe";
import { grown } from "../battle/arts";
import { rankOf } from "../battle/state";
import type { Lang, MaterialId, PlayerState } from "../types";

/** The spells of no trail: what Elias sells, what only a quest teaches, and what a character writes by itself. One of each kind sits on a key. */
export function SpecialBook({ player, lang, fighting, inVillage, onSpecial }: { player: PlayerState; lang: Lang; fighting: boolean; inVillage: boolean; onSpecial: (id: string, how: "buy" | "wear" | "write") => void }) {
  const pt = lang === "pt";
  const gold = goldFromStacks(player.inventory);
  const { owned = [], worn = [] } = player.progress;
  const money = (n: number) => n.toLocaleString(pt ? "pt-BR" : "en");
  const { slots, keys } = barOf(player);
  const keyOf = (entry: string) => { const at = slots.indexOf(entry); return at >= 0 ? <kbd>{keyLabel(keys[at])}</kbd> : null; };

  const card = ({ art: word, level }: Special, more: ReactNode) => {
    const art = grown(ARTS[variantOf(word.id, player.branch)], rankOf(player, word.id));
    const mine = owned.includes(word.id);
    return (
      <div key={word.id} className={`art-choice${mine ? " is-on" : player.level < level ? " is-shut" : ""}`} data-testid={`special-${word.id}`}>
        <ArtIcon id={art.id} size={44} />
        <span>
          <strong>{art.name}</strong>
          <em>{pt ? "Nível" : "Level"} {level} · {shapeName(art, lang)} · {Math.round(player.maxMana * PRICE[art.slot])} MP · {art.wait} s</em>
          <span>{textOf(art, lang)}</span>
          {mine ? (
            <span className="art-rank">
              {worn.includes(word.id) ? <b className="art-grand">{pt ? "em uso" : "in use"}</b> : <button type="button" className="btn btn-compact" data-testid={`wear-${word.id}`} disabled={fighting} onClick={() => onSpecial(word.id, "wear")}>{pt ? "Usar esta" : "Use this one"}</button>}
              {art.slot === FORGED_SLOT ? <small>{pt ? `Grau ${rankOf(player, word.id)} de ${REWRITES + 1}` : `Rank ${rankOf(player, word.id)} of ${REWRITES + 1}`}</small> : null}
            </span>
          ) : more}
          {mine && art.slot === FORGED_SLOT ? again(word.id) : null}
        </span>
      </div>
    );
  };
  const of = (slot: number) => SPECIALS.filter(({ art }) => art.slot === slot && (!art.branch || art.branch === player.branch));

  const price = ({ gold: cost = 0, level, art }: Special) => (
    <span className="art-rank">
      <button type="button" className={`btn btn-compact${gold >= cost && player.level >= level ? " btn-primary" : ""}`} data-testid={`buy-${art.id}`} disabled={!inVillage || gold < cost || player.level < level} onClick={() => onSpecial(art.id, "buy")}>
        {inVillage ? (pt ? "Comprar" : "Buy") : pt ? "Só na cidade" : "City only"} {money(cost)}g
      </button>
      {player.level >= level && gold < cost ? <small>{pt ? `Faltam ${money(cost - gold)}g` : `${money(cost - gold)}g short`}</small> : null}
    </span>
  );
  const lesson = ({ quest: id, level }: Special) => {
    const quest = questById(id!)!;
    const status = questStatus(player, quest);
    const who = npcName(quest.giver, lang);
    return (
      <span className="art-steps">
        <small>
          {status === "locked" ? (pt ? `No nível ${level}, fale com ${who}.` : `At level ${level}, talk to ${who}.`)
            : status === "offer" ? (pt ? `Já pode começar: fale com ${who}, na Vila Segura.` : `You can begin now: talk to ${who}, in the Safe Village.`)
            : status === "ready" ? (pt ? `Tudo pronto: volte a ${who}.` : `All set: go back to ${who}.`)
            : `${questParts(player, quest, lang).map((part) => `${part.label} ${part.have}/${part.need}`).join(" · ")}. ${quest.hint[lang]}.`}
        </small>
        {id === "last_egg" && !hasGateKey(player) ? <small>{pt ? "O Covil do Dragão fica atrás do portão da Fortaleza Orc. A chave vem no capítulo 4 da história." : "The Dragon's Lair lies behind the gate of the Orc Fortress. Its key comes in chapter 4 of the story."}</small> : null}
      </span>
    );
  };
  const recipes = recipesFor(player.branch);
  const writing = ({ art, level }: Special) => {
    return needs(art.id, recipes.find(({ id }) => id === art.id)!, level, pt ? "Escrever a magia" : "Write the spell");
  };
  /** Written once, it can be written again with the essence of each realm. */
  function again(id: string): ReactNode {
    const next = rewriteOf(player, id);
    if (!next) return <small>{pt ? "Perfeita. Não há mais o que corrigir." : "Perfect. There is nothing left to correct."}</small>;
    const [name] = [next.realm.names[pt ? 0 : 1]];
    if (player.level < next.realm.from - 3) return <small>{pt ? `Para reescrever: nível ${next.level}, com ${REAGENTS[Object.keys(next.reagents)[0] as ReagentId].name.pt}, de ${name}.` : `To write it again: level ${next.level}, with ${REAGENTS[Object.keys(next.reagents)[0] as ReagentId].name.en}, from ${name}.`}</small>;
    return needs(id, next, next.level, pt ? `Reescrever: grau ${next.rank}` : `Write again: rank ${next.rank}`);
  }
  function needs(id: string, recipe: Pick<Recipe, "level" | "gold" | "materials" | "reagents">, level: number, verb: string): ReactNode {
    const ready = canWrite(player, recipe);
    return (
      <span className="art-steps">
        {(Object.entries(recipe.reagents) as [ReagentId, number][]).map(([reagent, need]) => {
          const have = Math.min(need, reagentsOf(player)[reagent] ?? 0);
          const heart = REAGENTS[reagent].chance === 1;
          return (
            <small key={reagent} className={have >= need ? "is-complete" : ""}>
              <i className="reagent" style={{ background: REAGENTS[reagent].color }} /> <b>{REAGENTS[reagent].name[lang]} {have}/{need}</b>
              {have >= need ? null : ` ${heart ? (pt ? "chefes" : "bosses") : `${Math.round(REAGENTS[reagent].chance * 100)}%`}: ${carriersText(reagent, player.level, lang, heart ? 4 : 3)}`}
            </small>
          );
        })}
        <small>
          {(Object.entries(recipe.materials) as [MaterialId, number][]).map(([id, need]) => <span key={id} className={ownedMaterial(player, id) >= need ? "is-complete" : ""}><MaterialIcon id={id} size={18} /> {Math.min(need, ownedMaterial(player, id))}/{need} </span>)}
          <span className={gold >= recipe.gold ? "is-complete" : ""}>{money(recipe.gold)}g</span>
        </small>
        <button type="button" className={`btn btn-compact${ready && inVillage ? " btn-primary" : ""}`} data-testid={`write-${id}`} disabled={!ready || !inVillage || fighting} onClick={() => onSpecial(id, "write")}>
          {player.level < level ? `${pt ? "Nível" : "Level"} ${level}` : !ready ? (pt ? "Faltam ingredientes" : "Ingredients missing") : inVillage ? verb : pt ? "Pronta! Escreva na cidade" : "Ready! Write it in a city"}
        </button>
      </span>
    );
  }
  return (
    <>
      <h3 className="skill-section" id="own-spells">{pt ? "Magias criadas por você" : "Spells you write"} {keyOf("rare:2")}</h3>
      <p className="muted">{pt ? "Só a sua classe tem estas. Junte os ingredientes caçando e escreva na cidade. Os ingredientes não se perdem quando você morre." : "Only your calling has these. Gather the ingredients by hunting and write in a city. Ingredients are not lost when you die."}</p>
      <div className="art-choices">{of(FORGED_SLOT).map((entry) => card(entry, writing(entry)))}</div>
      <h3 className="skill-section">{pt ? "Magias lendárias" : "Legendary spells"} {keyOf("rare:1")}</h3>
      <p className="muted">{pt ? "Ninguém vende. Cada uma vem de uma missão difícil." : "Nobody sells them. Each comes from a hard quest."}</p>
      <div className="art-choices">{of(LEGEND_SLOT).map((entry) => card(entry, lesson(entry)))}</div>
      <h3 className="skill-section" id="rare-spells">{pt ? "Magias raras" : "Rare spells"} {keyOf("rare:0")}</h3>
      <p className="muted">{pt ? "Elias, o Mestre de Magias, vende a palavra. O que sai dela depende da sua classe." : "Elias, the Spell Master, sells the word. What comes out of it depends on your calling."}</p>
      <div className="art-choices">{of(SOLD_SLOT).map((entry) => card(entry, price(entry)))}</div>
    </>
  );
}
