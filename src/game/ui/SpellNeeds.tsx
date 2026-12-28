import { MaterialIcon } from "../art/icons";
import { goldFromStacks } from "../player/coins";
import { ownedMaterial } from "../player/materials";
import { MATERIALS } from "../player/progress";
import { REAGENTS, canWrite, carriersText, reagentsOf, type ReagentId, type Recipe } from "../player/scribe";
import type { Lang, MaterialId, PlayerState } from "../types";

export type Wanted = Pick<Recipe, "level" | "gold" | "materials" | "reagents">;
/** What a spell asks for to be written, how much of it is there and who carries the rest. */
export function SpellNeeds({ id, recipe, level, verb, player, lang, fighting, inVillage, onWrite }: { id: string; recipe: Wanted; level: number; verb: string; player: PlayerState; lang: Lang; fighting: boolean; inVillage: boolean; onWrite: () => void }) {
  const pt = lang === "pt";
  const gold = goldFromStacks(player.inventory);
  const money = (n: number) => n.toLocaleString(pt ? "pt-BR" : "en");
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
        {(Object.entries(recipe.materials) as [MaterialId, number][]).map(([id, need]) => <span key={id} className={ownedMaterial(player, id) >= need ? "is-complete" : ""}><MaterialIcon id={id} size={18} /> {MATERIALS[id][pt ? "namePt" : "name"]} {Math.min(need, ownedMaterial(player, id))}/{need}{ownedMaterial(player, id) >= need ? "" : ` (${MATERIALS[id][pt ? "fromPt" : "from"]})`}<br /></span>)}
        <span className={gold >= recipe.gold ? "is-complete" : ""}>{money(recipe.gold)}g</span>
      </small>
      <button type="button" className={`btn btn-compact${ready && inVillage ? " btn-primary" : ""}`} data-testid={`write-${id}`} disabled={!ready || !inVillage || fighting} onClick={onWrite}>
        {player.level < level ? `${pt ? "Nível" : "Level"} ${level}` : !ready ? (pt ? "Faltam ingredientes" : "Ingredients missing") : inVillage ? verb : pt ? "Pronta! Escreva na cidade" : "Ready! Write it in a city"}
      </button>
    </span>
  );
}
