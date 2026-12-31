import { MaterialIcon } from "../art/icons";
import { goldFromStacks } from "../player/coins";
import { MATERIALS } from "../player/progress";
import { REAGENTS, alsoTakes, canWrite, carriersText, reaches, reagentsOf, stuffFor, trailRecipe, type ReagentId, type Recipe } from "../player/scribe";
import type { Lang, MaterialId, PlayerState } from "../types";

export type Wanted = Pick<Recipe, "level" | "gold" | "materials" | "reagents">;
/** Ingredients, how many are there and who carries the rest. They only fall for whoever still needs them. */
export function ReagentList({ reagents, player, lang }: { reagents: Recipe["reagents"]; player: PlayerState; lang: Lang }) {
  const pt = lang === "pt";
  return (
    <>
      {(Object.entries(reagents) as [ReagentId, number][]).map(([reagent, need]) => {
        const have = Math.min(need, reagentsOf(player)[reagent] ?? 0);
        const heart = REAGENTS[reagent].chance === 1;
        return (
          <small key={reagent} className={have >= need ? "is-complete" : ""}>
            <i className="reagent" style={{ background: REAGENTS[reagent].color }} /> <b>{REAGENTS[reagent].name[lang]} {have}/{need}</b>
            {have >= need ? null : ` ${heart ? (pt ? "chefes" : "bosses") : `${Math.round(REAGENTS[reagent].chance * 100)}%`}: ${carriersText(reagent, player.level, lang, heart ? 4 : 3)}`}
          </small>
        );
      })}
    </>
  );
}
/** What a spell asks for to be written, how much of it is there and who carries the rest. */
export function SpellNeeds({ id, recipe, level, verb, player, lang, fighting, inVillage, onWrite }: { id: string; recipe: Wanted; level: number; verb: string; player: PlayerState; lang: Lang; fighting: boolean; inVillage: boolean; onWrite: () => void }) {
  const pt = lang === "pt";
  const gold = goldFromStacks(player.inventory);
  const money = (n: number) => n.toLocaleString(pt ? "pt-BR" : "en");
  const ready = canWrite(player, { id, ...recipe });
  const trail = trailRecipe(id) !== null;
  return (
    <span className="art-steps">
      <ReagentList reagents={recipe.reagents} player={player} lang={lang} />
      <small>
        {(Object.entries(recipe.materials) as [MaterialId, number][]).map(([id, need]) => <span key={id} className={stuffFor(player, id) >= need ? "is-complete" : ""}><MaterialIcon id={id} size={18} /> {MATERIALS[id][pt ? "namePt" : "name"]} {Math.min(need, stuffFor(player, id))}/{need}{stuffFor(player, id) >= need ? "" : ` (${MATERIALS[id][pt ? "fromPt" : "from"]}${alsoTakes(id) ? `; ${alsoTakes(id)![lang]}` : ""})`}<br /></span>)}
        <span className={gold >= recipe.gold ? "is-complete" : ""}>{money(recipe.gold)}g</span>
      </small>
      <button type="button" className={`btn btn-compact${ready && inVillage ? " btn-primary" : ""}`} data-testid={`write-${id}`} disabled={!ready || !inVillage || fighting} onClick={onWrite}>
        {!reaches(player, { id, level }) ? `${trail ? (pt ? "Maestria" : "Mastery") : pt ? "Nível" : "Level"} ${level}` : !ready ? (pt ? "Faltam ingredientes" : "Ingredients missing") : inVillage ? verb : pt ? "Pronta! Escreva na cidade" : "Ready! Write it in a city"}
      </button>
    </span>
  );
}
