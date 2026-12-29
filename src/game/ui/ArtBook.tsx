import { goldFromStacks } from "../player/coins";
import { trailRecipe } from "../player/scribe";
import { SpellNeeds } from "./SpellNeeds";
import { LONG, lengthText, textOf, MAX_RANK, PLACES, PRICE, RANK_COST, RANK_OPENS, STYLES, vitaOf, giftOf, giftText, grown, opensAt, trailArts, type Art } from "../battle/arts";
import { armed, wayFor } from "../battle/ways";
import { GIFTS_OF } from "../battle/gifts";
import { MAGIC_STEP, healForce, spellForce } from "../battle/might";
import { shapeName } from "../battle/look";
import { artPoints, knowsArt, rankOf, trailOf } from "../battle/state";
import { ArtIcon } from "../art/spellIcons";
import { magicSkillBonus } from "../player/skills";
import type { Lang, PlayerState } from "../types";

const seconds = (n: number, pt: boolean) => `${n.toLocaleString(pt ? "pt-BR" : "en")} s`;
/** What the next step brings, in a few words. */
function nextStep(art: Art, rank: number, lang: Lang): string {
  const pt = lang === "pt";
  const [now, then] = [grown(art, rank), grown(art, rank + 1)];
  const parts: string[] = [];
  if (art.power > 0) parts.push(pt ? "+12% de força" : "+12% strength");
  parts.push(`${seconds(now.wait, pt)} → ${seconds(then.wait, pt)}`);
  if (then.reach > now.reach) parts.push(pt ? "área maior" : "larger area");
  if ((then.fx.n ?? 0) > (now.fx.n ?? 0)) parts.push(pt ? "+1 alvo ou aliado" : "+1 target or ally");
  const long = LONG.find((kind) => now.fx[kind]);
  if (long) parts.push(`${pt ? "dura" : "lasts"} ${lengthText(now.fx[long]!, lang)} → ${lengthText(then.fx[long]!, lang)}`);
  else if (art.power === 0) parts.push(pt ? "dura ou cura mais" : "lasts or heals more");
  return parts.join(", ");
}

/** The trail of the character: which of the three, and where its points go. */
export function ArtBook({ player, lang, fighting, inVillage, onSpecial, onPick, onRank, onReset }: { player: PlayerState; lang: Lang; fighting: boolean; inVillage: boolean; onSpecial: (id: string, how: "buy" | "write") => void; onPick: (picks: (number | undefined)[]) => void; onRank: (id: string) => void; onReset: () => void }) {
  const gift = GIFTS_OF[player.branch];
  const pt = lang === "pt";
  const trail = trailOf(player);
  const { all, left } = artPoints(player);
  const gold = goldFromStacks(player.inventory);
  const magic = magicSkillBonus(player);
  return (
    <div className="art-book" data-testid="art-book-window">
      <p className="muted">{fighting ? (pt ? "Termine a luta para trocar de trilha." : "Finish the fight to change trails.") : pt ? "Escolha uma trilha: você usa só as magias dela. As três primeiras vêm prontas; as outras você cria ou compra, na cidade. Trocar é grátis, e cada trilha guarda os seus pontos e magias." : "Pick a trail: you only use its spells. The first three come ready; the others you make or buy, in a city. Changing is free, and each trail keeps its points and spells."}</p>
      <div className="art-styles">
        {STYLES[player.branch][lang].map((name, pick) => (
          <button key={name} type="button" className={`btn${trail === pick ? " btn-primary" : ""}`} data-testid={`style-${pick}`} disabled={fighting} aria-pressed={trail === pick} onClick={() => onPick([pick])}>
            <span className="art-row">{trailArts(player.branch, pick).map((art) => <ArtIcon key={art.id} id={art.id} size={26} />)}</span>
            {name}
          </button>
        ))}
      </div>
      {wayFor(player.branch, trail) ? <div className="journey-row trait-way" data-testid="way-rule" style={{ borderLeftColor: wayFor(player.branch, trail)!.color }}><div className="journey-copy"><strong style={{ color: wayFor(player.branch, trail)!.color }}>{wayFor(player.branch, trail)!.names[lang]}</strong>{wayFor(player.branch, trail)!.needs ? <em data-testid="way-needs" className={armed(player, wayFor(player.branch, trail)!) ? "" : "is-missing"}>{pt ? "Pede" : "Asks for"} {wayFor(player.branch, trail)!.needs!.tells[lang]}{armed(player, wayFor(player.branch, trail)!) ? "." : pt ? ". Sem isso a regra abaixo não vale." : ". Without it the rule below does not work."}</em> : null}<span>{wayFor(player.branch, trail)!.rule[lang]}</span></div></div> : null}
      <div className="journey-row trait-way" data-testid="gift-rule" style={{ borderLeftColor: gift.color }}><div className="journey-copy"><strong style={{ color: gift.color }}>{pt ? "Passiva" : "Passive"}: {gift.names[lang]}</strong><span>{pt ? `A cada ${gift.need} magias lançadas ela dispara sozinha. ` : `Every ${gift.need} spells cast it goes off by itself. `}{gift.rule[lang]}</span><span className="muted">{pt ? "Vita não conta. Magia falada acende duas bolinhas." : "Vita does not count. A spoken spell lights two dots."}</span></div></div>
      <div className="art-points">
        <strong data-testid="art-points">{pt ? `Pontos: ${left} de ${all}` : `Points: ${left} of ${all}`}</strong>
        <span className="muted">{pt ? `Nível de magia ${magic}: magias +${Math.round((spellForce(player) - 1) * 100)}%, curas +${Math.round((healForce(player) - 1) * 100)}%. Cada nível vale ${MAGIC_STEP * 100}%.` : `Magic level ${magic}: spells +${Math.round((spellForce(player) - 1) * 100)}%, heals +${Math.round((healForce(player) - 1) * 100)}%. Each level is worth ${MAGIC_STEP * 100}%.`}</span>
        <button type="button" className="btn btn-compact" data-testid="art-reset" disabled={fighting || left === all} onClick={onReset}>{pt ? "Devolver pontos" : "Take points back"}</button>
      </div>
      <div className="art-choices">
        {[...trailArts(player.branch, trail), vitaOf(player.branch)].map((base, i) => {
          const rank = rankOf(player, base.id);
          const art = grown(base, rank);
          const shut = player.level < opensAt(base);
          const made = knowsArt(player, base);
          const recipe = made ? null : trailRecipe(base.id);
          const cost = rank < MAX_RANK ? RANK_COST[rank] : 0;
          const slot = PLACES[i] ?? base.slot;
          return (
            <div key={art.id} className={`art-choice${shut ? " is-shut" : ""}${rank > 1 ? " is-on" : ""}`} data-testid={`spell-${art.id}`}>
              <ArtIcon id={art.id} size={44} />
              <span>
                <strong><kbd>{i + 1}</kbd> {art.name}{base.slot === 3 || base.slot === 7 ? <b className="art-grand">{pt ? "suprema" : "ultimate"}</b> : null}</strong>
                <em>{shut ? `${pt ? "Abre no nível" : "Opens at level"} ${opensAt(base)}` : `${shapeName(art, lang)} · ${Math.max(1, Math.round(player.maxMana * PRICE[slot]))} MP · ${seconds(art.wait, pt)}`}</em>
                <span>{textOf(art, lang)}</span>
                {giftOf(base, player.branch, rank) ? <span className="art-gift">{giftText(giftOf(base, player.branch, rank)!, lang)}</span> : null}
                {recipe ? <SpellNeeds id={base.id} recipe={recipe} level={recipe.level} verb={pt ? "Criar a magia" : "Make the spell"} player={player} lang={lang} fighting={fighting} inVillage={inVillage} onWrite={() => onSpecial(base.id, "write")} /> : null}
                {recipe && !shut ? <button type="button" className="btn btn-compact" data-testid={`buy-${base.id}`} disabled={!inVillage || fighting || gold < recipe.price} onClick={() => onSpecial(base.id, "buy")}>{inVillage ? (pt ? "Ou comprar pronta" : "Or buy it ready") : pt ? "Comprar só na cidade" : "Buy in a city only"} · {recipe.price.toLocaleString(pt ? "pt-BR" : "en")}g</button> : null}
                {made ? <span className="art-rank" aria-label={pt ? `Grau ${rank} de ${MAX_RANK}` : `Rank ${rank} of ${MAX_RANK}`}>
                  <i>{Array.from({ length: Math.max(5, rank, RANK_OPENS.filter((from) => player.level >= from).length) }, (_, n) => <u key={n} className={n < rank ? "is-full" : ""} />)}</i>
                  {rank < MAX_RANK && !shut ? <button type="button" className={`btn btn-compact${left >= cost ? " btn-primary" : ""}`} data-testid={`rank-${art.id}`} disabled={left < cost || player.level < RANK_OPENS[rank]} title={nextStep(base, rank, lang)} onClick={() => onRank(art.id)}>+ {cost} {cost === 1 ? (pt ? "ponto" : "point") : pt ? "pontos" : "points"}</button> : null}
                </span> : null}
                {rank < MAX_RANK && !shut && made ? <small>{player.level < RANK_OPENS[rank] ? `${pt ? "Abre no nível" : "Opens at level"} ${RANK_OPENS[rank]}: ` : pt ? "Próximo: " : "Next: "}{nextStep(base, rank, lang)}</small> : null}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
