import { ArtIcon } from "../art/spellIcons";
import { ItemIcon } from "../art/icons";
import { ARTS, FORGED_SLOT, SPECIALS, textOf, trailArts } from "../battle/arts";
import { trailOf } from "../battle/state";
import { bookId } from "../content/books";
import { ITEMS } from "../content/data";
import { characterSprite } from "../art/sprites";
import { Likeness } from "../art/Likeness";
import { callingLevel, trailName } from "../player/calling";
import { capeTier } from "../player/gathering";
import { goldFromStacks } from "../player/coins";
import { hasBook, recipesFor, trailRecipe, wingsFor } from "../player/scribe";
import { WINGS, canMakeWings, madeWings, openWings, wingName } from "../player/wings";
import { ReagentList } from "./SpellNeeds";
import { Price } from "./WorkshopTab";
import { SpellNeeds, type Wanted } from "./SpellNeeds";
import type { GameAction, Lang, PlayerState } from "../types";

interface Bench { player: PlayerState; lang: Lang; inVillage: boolean; onAction: (action: GameAction) => void }

/** The books of spells: Tomás binds them, and whoever reads one has the spell. */
export function BooksBench({ player, lang, inVillage, onAction }: Bench) {
  const pt = lang === "pt";
  const trail = trailArts(player.branch, trailOf(player)).flatMap((art) => { const recipe = trailRecipe(art.id); return recipe && !player.progress.known?.includes(art.id) && player.progress.known ? [{ art, recipe: recipe as Wanted, level: recipe.level }] : []; });
  const own = SPECIALS.filter(({ art }) => art.slot === FORGED_SLOT && art.branch === player.branch && !player.progress.owned?.includes(art.id)).map(({ art, level }) => ({ art, recipe: recipesFor(player.branch).find(({ id }) => id === art.id)! as Wanted, level }));
  const row = ({ art, recipe, level }: (typeof trail)[number]) => {
    const book = ITEMS[bookId(art.id)];
    return (
      <div key={art.id} className="art-choice" data-testid={`bench-book-${art.id}`}>
        <span className="book-face"><ItemIcon item={book} size={44} /><ArtIcon id={art.id} size={22} /></span>
        <span>
          <strong>{art.name}</strong>
          <span>{textOf(ARTS[art.id], lang)}</span>
          {hasBook(player, art.id)
            ? <button type="button" className="btn btn-primary btn-compact" data-testid={`bench-read-${art.id}`} onClick={() => onAction({ type: "use_item", itemQuery: book.name })}>{pt ? "Usar o livro e aprender" : "Use the book and learn"}</button>
            : <SpellNeeds id={art.id} recipe={recipe} level={level} verb={pt ? "Criar o livro" : "Make the book"} player={player} lang={lang} fighting={false} inVillage={inVillage} onWrite={() => onAction({ type: "special_write", id: art.id })} />}
        </span>
      </div>
    );
  };
  return (
    <>
      <div className="log-title">{pt ? "Trilha" : "Trail"} {trailName(player, lang)} · {pt ? "maestria" : "mastery"} {callingLevel(player)}</div>
      <div className="faint">{pt ? "Junte o que o livro pede, crie-o aqui e use-o: a magia passa a ser sua." : "Gather what the book asks for, make it here and use it: the spell is then yours."}</div>
      <div className="art-choices">{trail.map(row)}</div>
      {trail.length === 0 ? <div className="faint">{pt ? "Você já tem todas as magias desta trilha." : "You have every spell of this trail."}</div> : null}
      {own.length > 0 ? <><div className="log-title">{pt ? "Magias só da sua classe" : "Spells of your calling alone"}</div><div className="art-choices">{own.map(row)}</div></> : null}
    </>
  );
}

/** The wings: the pair worn now, and what the next one asks for and gives. */
export function WingsBench({ player, lang, inVillage, onAction }: Bench) {
  const pt = lang === "pt";
  const [made, open, next] = [madeWings(player), openWings(player), wingsFor(player)];
  const mine = callingLevel(player);
  const gives = (tier: number) => { const step = WINGS[tier - 1]; return pt ? `Dano +${step.damage}% · recebe ${step.guard}% menos dano · anda ${step.pace}% mais rápido` : `Damage +${step.damage}% · takes ${step.guard}% less damage · walks ${step.pace}% faster`; };
  return (
    <>
      <div className="faint">{pt ? `As asas ficam nas suas costas, não pesam e não se perdem ao morrer. Elas obedecem à maestria da trilha: a sua em ${trailName(player, "pt")} é ${mine}.` : `Wings stay on your back, weigh nothing and are not lost on death. They obey the mastery of the trail: yours in ${trailName(player, "en")} is ${mine}.`}</div>
      {WINGS.map(({ tier, needs }) => (
        <div key={tier} className={`journey-row${tier > made + 1 ? " is-far" : ""}`} data-testid={`wings-${tier}`}>
          <Likeness who={{ gear: player.equipment, body: { branch: player.branch, girl: player.girl }, cape: capeTier(player) + tier * 10 }} face={2.7} old={() => characterSprite(player.equipment, "south", "idle", capeTier(player), { branch: player.branch, girl: player.girl })} width={64} height={64} className="monster-portrait" />
          <div className="journey-copy">
            <strong>{wingName(player.branch, tier, lang)}{open === tier ? <b className="art-grand">{pt ? "em uso" : "in use"}</b> : null}</strong>
            <span className="journey-reward">{gives(tier)}</span>
            <span className="journey-reward"><span className={mine < needs ? "is-missing" : undefined}>{pt ? "Maestria" : "Mastery"} {needs}</span>{tier <= made && mine < needs ? <span>{pt ? "fechadas nesta trilha" : "folded on this trail"}</span> : null}</span>
            {next?.tier === tier ? <><Price player={player} lang={lang} cost={next} /><ReagentList reagents={next.reagents} player={player} lang={lang} /></> : null}
          </div>
          {next?.tier === tier ? <button type="button" className="btn btn-primary btn-compact" data-testid="make-wings" disabled={!inVillage || !canMakeWings(player, next)} onClick={() => onAction({ type: "wings" })}>{mine < needs ? `${pt ? "Maestria" : "Mastery"} ${needs}` : goldFromStacks(player.inventory) < next.gold ? (pt ? "Falta ouro" : "Gold missing") : pt ? "Criar" : "Make"}</button> : tier <= made ? <b>✓</b> : null}
        </div>
      ))}
    </>
  );
}
