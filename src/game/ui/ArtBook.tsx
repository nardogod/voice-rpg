import { ascended, ascends, mixOf } from "../battle/ascend";
import { isTwo } from "../player/anvil";
import { twoText } from "./ColdAnvil";
import { manaBase } from "../player/traits";
import { goldFromStacks } from "../player/coins";
import { hasBook, trailRecipe } from "../player/scribe";
import { callingLevel, forceOf, standing } from "../player/calling";
import { ITEMS } from "../content/data";
import { bookId } from "../content/books";
import { SpellNeeds } from "./SpellNeeds";
import { ARTS, LONG, lengthText, textOf, PLACES, PRICE, STYLES, vitaOf, giftOf, giftText, grown, opensAt, trailArts, type Art, type ArtEffects } from "../battle/arts";
import { armed, wayFor } from "../battle/ways";
import type { Kind } from "../battle/breeds";
import { Breeds, beastNumbers } from "./Breeds";
import { GIFTS_OF } from "../battle/gifts";
import { TAUGHT, foeHide, healForce, spellForce, unitOf, vitaShare } from "../battle/might";
import { SPELL_WEIGHT } from "../battle/engine";
import { shapeName } from "../battle/look";
import { hasSecondLife, knowsArt, rankOf, trailOf } from "../battle/state";
import { LEVELS_A_RANK, MAX_SPELL, rankAt, spellStanding, usesLeft } from "../battle/practice";
import { ArtIcon } from "../art/spellIcons";
import { gearMagicLevel } from "../player/skills";
import type { Lang, PlayerState } from "../types";

const seconds = (n: number, pt: boolean) => `${n.toLocaleString(pt ? "pt-BR" : "en")} s`;
interface Change { label: string; now: string; then: string }
/** Seconds of each effect, by the name a player knows it. */
const LASTS: [keyof ArtEffects, string, string][] = [["shield", "Proteção", "Guard"], ["reflect", "Devolve dano", "Reflects"], ["rage", "Força", "Strength"], ["haste", "Pressa", "Haste"], ["undying", "Não morre", "Cannot die"], ["regen", "Regeneração", "Regeneration"], ["hide", "Escondido", "Hidden"], ["unseen", "Invisível", "Invisible"], ["hold", "Fica no chão", "Stays"], ["root", "Prende", "Holds"], ["stun", "Atordoa", "Stuns"], ["blind", "Cega", "Blinds"], ["lasts", "Transformação", "Shape"]];
/** Everything that differs between two ranks of a spell, in numbers for this character. */
export function changesOf(player: PlayerState, base: Art, from: number, to: number, lang: Lang): Change[] {
  const pt = lang === "pt";
  const [now, then] = [grown(base, from), grown(base, to)];
  const fine = (n: number) => (Math.round(n * 10) / 10).toLocaleString(pt ? "pt-BR" : "en");
  const out: Change[] = [];
  const add = (label: string, a: string, b: string) => { if (a !== b) out.push({ label, now: a, then: b }); };
  const hit = unitOf(player) * spellForce(player) * SPELL_WEIGHT * foeHide(player.level);
  const called = base.shape === "ally" && player.branch === "naturalist" && (base.fx.pet === "wolf" || base.fx.pet === "bear") ? base.fx.pet : null;
  if (called) {
    const [a, b] = [beastNumbers(player, called, from), beastNumbers(player, called, to)];
    const part = base.power / ARTS[called === "wolf" ? "naturalist_42" : "naturalist_22"].power;
    add(pt ? "Vida de cada um" : "Health of each", String(a.life), String(b.life));
    add(pt ? "Mordida" : "Bite", String(Math.max(1, Math.round(a.bite * part))), String(Math.max(1, Math.round(b.bite * part))));
  } else if (now.power > 0) add(pt ? "Dano" : "Damage", String(Math.max(1, Math.round(hit * now.power))), String(Math.max(1, Math.round(hit * then.power))));
  const heals = (art: Art) => (base.id === "vita" ? vitaShare(player, art) : art.fx.heal ?? 0) * player.maxHp * healForce(player);
  if (now.fx.heal) add(pt ? "Cura" : "Heal", `${Math.round(heals(now))} HP`, `${Math.round(heals(then))} HP`);
  if (now.fx.dot) { const each = (art: Art) => Math.max(1, Math.round(unitOf(player) * spellForce(player) * 0.2 * art.fx.dot! * foeHide(player.level))); add(pt ? "Dano por segundo" : "Damage a second", String(each(now)), String(each(then))); }
  add(pt ? "Espera" : "Wait", seconds(now.wait, pt), seconds(then.wait, pt));
  if (then.reach !== now.reach) add(pt ? "Alcance" : "Reach", fine(now.reach), fine(then.reach));
  if (now.fx.wall) add(pt ? "Largura do muro" : "Width of the wall", String(now.fx.wall), String(then.fx.wall));
  if (now.fx.n) add(base.shape === "ally" ? (pt ? "Aliados" : "Allies") : pt ? "Alvos" : "Targets", String(now.fx.n), String(then.fx.n));
  for (const [key, ptName, enName] of LASTS) if (typeof now.fx[key] === "number") add(pt ? ptName : enName, `${fine(now.fx[key] as number)} s`, `${fine(then.fx[key] as number)} s`);
  if (now.fx.bond) add(pt ? "Cura das feras" : "Heals beasts", `${Math.round(now.fx.bond * 100)}%`, `${Math.round(then.fx.bond! * 100)}%`);
  for (const key of LONG) if (now.fx[key]) add(pt ? "Duração" : "Length", lengthText(now.fx[key]!, lang), lengthText(then.fx[key]!, lang));
  return out;
}
/** The next level that shows in the numbers, and what it brings. */
function stepAhead(player: PlayerState, base: Art, level: number, lang: Lang): { level: number; list: Change[] } | null {
  for (let to = level + 1; to <= MAX_SPELL; to += 1) { const list = changesOf(player, base, rankAt(level), rankAt(to), lang); if (list.length > 0) return { level: to, list }; }
  return null;
}
function ChangeList({ list, title }: { list: Change[]; title: string }) {
  return (
    <span className={"art-changes"}>
      <b>{title}</b>
      {list.map(({ label, now, then }) => <span key={label}>{label} <s>{now}</s> → <strong>{then}</strong></span>)}
    </span>
  );
}

/** How far one has come on a trail, and what one is worth there today. */
export function TrailStanding({ player, trail, lang }: { player: PlayerState; trail: 0 | 1 | 2; lang: Lang }) {
  const pt = lang === "pt";
  const { level, xp, next } = standing(player, trail);
  const { damage, hurt } = forceOf(player, trail);
  return (
    <span className={`trail-standing${hurt > 0 ? " is-green" : ""}`} data-testid={`standing-${trail}`}>
      <b>{pt ? "Maestria" : "Mastery"} {level}</b>
      <i><u style={{ width: `${next ? Math.round((xp / next) * 100) : 100}%` }} /></i>
      <small>{hurt > 0 ? (pt ? `Força ${damage}% · apanha +${hurt}%` : `Strength ${damage}% · takes +${hurt}%`) : pt ? "Força total" : "Full strength"}</small>
    </span>
  );
}

/** The trail of the character: which of the three, and how far its spells have come. */
export function ArtBook({ player, lang, fighting, inVillage, onSpecial, onPick, onEvolve, onRead }: { onEvolve: (kind: Kind) => void; player: PlayerState; lang: Lang; fighting: boolean; inVillage: boolean; onSpecial: (id: string, how: "buy" | "write") => void; onRead: (item: string) => void; onPick: (picks: (number | undefined)[]) => void; }) {
  const gift = GIFTS_OF[player.branch];
  const pt = lang === "pt";
  const trail = trailOf(player);
  const gold = goldFromStacks(player.inventory);
  const magic = player.skills.magic.level + gearMagicLevel(player);
  return (
    <div className="art-book" data-testid="art-book-window">
      <p className="muted">{fighting ? (pt ? "Termine a luta para trocar de trilha." : "Finish the fight to change trails.") : pt ? "Escolha uma trilha: você usa só as magias dela. As três primeiras vêm prontas; das outras, Tomás faz o livro na Oficina, e você usa o livro para aprender. Trocar é grátis, mas a maestria não vai junto: na trilha nova você começa fraco, com armas e magias de iniciante. A antiga fica guardada." : "Pick a trail: you only use its spells. The first three come ready; of the others Tomás makes the book, at the Workshop, and you use the book to learn. Changing is free, but the mastery does not come along: on a new trail you begin weak, with the weapons and spells of a beginner. The old one waits for you."}</p>
      <div className="art-styles">
        {STYLES[player.branch][lang].map((name, pick) => (
          <button key={name} type="button" className={`btn${trail === pick ? " btn-primary" : ""}`} data-testid={`style-${pick}`} disabled={fighting} aria-pressed={trail === pick} onClick={() => onPick([pick])}>
            <span className="art-row">{trailArts(player.branch, pick).map((art) => <ArtIcon key={art.id} id={art.id} size={26} />)}</span>
            {name}
            <TrailStanding player={player} trail={pick as 0 | 1 | 2} lang={lang} />
          </button>
        ))}
      </div>
      {wayFor(player.branch, trail) ? <div className="journey-row trait-way" data-testid="way-rule" style={{ borderLeftColor: wayFor(player.branch, trail)!.color }}><div className="journey-copy"><strong style={{ color: wayFor(player.branch, trail)!.color }}>{wayFor(player.branch, trail)!.names[lang]}</strong>{wayFor(player.branch, trail)!.needs ? <em data-testid="way-needs" className={armed(player, wayFor(player.branch, trail)!) ? "" : "is-missing"}>{pt ? "Pede" : "Asks for"} {wayFor(player.branch, trail)!.needs!.tells[lang]}{armed(player, wayFor(player.branch, trail)!) ? "." : pt ? ". Sem isso as magias da trilha não saem." : ". Without it the spells of the trail do not come out."}</em> : null}<span>{wayFor(player.branch, trail)!.rule[lang]}</span></div></div> : null}
      <div className="journey-row trait-way" data-testid="gift-rule" style={{ borderLeftColor: gift.color }}><div className="journey-copy"><strong style={{ color: gift.color }}>{pt ? "Passiva" : "Passive"}: {gift.names[lang]}</strong><span>{pt ? `A cada ${gift.need} magias lançadas ela dispara sozinha. ` : `Every ${gift.need} spells cast it goes off by itself. `}{gift.rule[lang]}</span><span className="muted">{pt ? "Vita não conta. Magia falada acende duas bolinhas." : "Vita does not count. A spoken spell lights two dots."}</span></div></div>
      {player.branch === "naturalist" && trail === 2 ? <Breeds player={player} lang={lang} onEvolve={onEvolve} /> : null}
      <div className="art-points">
        <strong data-testid="art-use">{pt ? "Magia sobe com o uso" : "Spells rise with use"}</strong>
        <span className="muted">{pt ? "Cada magia lançada na luta aprende sozinha, até o nível 100. As de espera longa aprendem mais por uso. Acima do seu nível, aprende um quarto." : "Every spell cast in a fight learns by itself, up to level 100. Those with a long wait learn more from each use. Past your own level it learns a quarter."}</span>
        <span className="muted">{pt ? `Nível de magia ${magic}: magias +${Math.round((spellForce(player) - 1) * 100)}%, curas +${Math.round((healForce(player) - 1) * 100)}%. Cada nível de magia vale ${(TAUGHT[player.branch].magic * 100).toFixed(1).replace(".", ",")}%${TAUGHT[player.branch].arm > 0 ? `, e cada nível com a arma ${(TAUGHT[player.branch].arm * 100).toFixed(1).replace(".", ",")}%` : ""}.` : `Magic level ${magic}: spells +${Math.round((spellForce(player) - 1) * 100)}%, heals +${Math.round((healForce(player) - 1) * 100)}%. Each magic level is worth ${(TAUGHT[player.branch].magic * 100).toFixed(1)}%${TAUGHT[player.branch].arm > 0 ? `, and each level with the weapon ${(TAUGHT[player.branch].arm * 100).toFixed(1)}%` : ""}.`}</span>
      </div>
      <div className="art-choices">
        {[...trailArts(player.branch, trail), vitaOf(player.branch, hasSecondLife(player))].map((base, i) => {
          const rank = rankOf(player, base.id);
          const two = isTwo(player, base.id);
          const art = two ? ascended(grown(base, rank)) : grown(base, rank);
          const shut = (base.slot >= 8 ? player.level : callingLevel(player)) < opensAt(base);
          const book = hasBook(player, base.id) ? ITEMS[bookId(base.id)] : null;
          const made = knowsArt(player, base);
          const recipe = made ? null : trailRecipe(base.id);
          const { level, xp, next } = spellStanding(player, base.id);
          const ahead = made && !shut ? stepAhead(player, base, level, lang) : null;
          const mark = [2, 4].map((ranks) => 1 + ranks * LEVELS_A_RANK).find((at) => at > level);
          const uses = usesLeft(player, base);
          const slot = PLACES[i] ?? base.slot;
          return (
            <div key={art.id} className={`art-choice${shut ? " is-shut" : ""}${rank > 1 ? " is-on" : ""}`} data-testid={`spell-${art.id}`}>
              <ArtIcon id={art.id} size={44} two={two} />
              <span>
                <strong><kbd>{i + 1}</kbd> {art.name}{base.slot === 3 || base.slot === 7 ? <b className="art-grand">{pt ? "suprema" : "ultimate"}</b> : null}</strong>
                <em>{shut ? `${pt ? "Abre com maestria" : "Opens at mastery"} ${opensAt(base)}` : `${shapeName(art, lang)} · ${Math.max(1, Math.round(manaBase(player) * PRICE[slot]))} MP · ${seconds(art.wait, pt)}`}</em>
                <span>{textOf(art, lang)}</span>
                {made && !shut && ascends(base.id) ? <span className="art-two" data-testid={`two-${base.id}`} style={{ borderLeftColor: mixOf(base)[1] }}><b style={{ color: mixOf(base)[1] }}>{pt ? "Nível II" : "Degree II"}{two ? "" : pt ? " (com Bento, na Ilha dos Mestres)" : " (with Bento, on the Isle of the Masters)"}</b> {twoText(base.id, lang)}</span> : null}
                {giftOf(base, player.branch, rank) ? <span className="art-gift">{giftText(giftOf(base, player.branch, rank)!, lang)}</span> : null}
                {book && !made ? <button type="button" className="btn btn-primary btn-compact" data-testid={`read-${base.id}`} disabled={fighting} onClick={() => onRead(book.name)}>{pt ? "Ler o livro e aprender" : "Read the book and learn"}</button> : null}
                {recipe && !book ? <SpellNeeds id={base.id} recipe={recipe} level={recipe.level} verb={pt ? "Escrever o livro" : "Write the book"} player={player} lang={lang} fighting={fighting} inVillage={inVillage} onWrite={() => onSpecial(base.id, "write")} /> : null}
                {recipe && !shut && !book ? <button type="button" className="btn btn-compact" data-testid={`buy-${base.id}`} disabled={!inVillage || fighting || gold < recipe.price} onClick={() => onSpecial(base.id, "buy")}>{inVillage ? (pt ? "Ou comprar o livro" : "Or buy the book") : pt ? "Comprar só na cidade" : "Buy in a city only"} · {recipe.price.toLocaleString(pt ? "pt-BR" : "en")}g</button> : null}
                {made && !shut ? <span className="art-level" data-testid={`level-${base.id}`}>
                  <b>{pt ? "Nível" : "Level"} {level}</b>
                  <i><u style={{ width: `${next ? Math.floor((xp / next) * 100) : 100}%` }} /></i>
                  <small>{level >= MAX_SPELL ? (pt ? "no máximo" : "at its best") : base.shape === "ally" ? (pt ? `faltam ${uses} mordidas` : `${uses} bites to go`) : pt ? `${uses === 1 ? "falta 1 uso" : `faltam ${uses} usos`}` : `${uses} ${uses === 1 ? "use" : "uses"} to go`}</small>
                </span> : null}
                {ahead ? <span data-testid={`next-${base.id}`}><ChangeList title={`${pt ? "No nível" : "At level"} ${ahead.level}:`} list={ahead.list} /></span> : null}
                {ahead && mark && (["cone", "around", "rain", "zone"].includes(base.shape) || base.fx.n) && ahead.level !== mark ? <small className="muted">{base.fx.n ? (base.shape === "ally" ? (mark === 45 ? (pt ? "No nível 45: mais um aliado" : "At level 45: one more ally") : "") : pt ? `No nível ${mark}: mais um alvo` : `At level ${mark}: one more target`) : pt ? `No nível ${mark}: alcance maior` : `At level ${mark}: longer reach`}</small> : null}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
