import { useState } from "react";
import { BREEDS, KINDS, breedAt, callNeeds, petBite, petLife, type Kind } from "../battle/breeds";
import { beastUnit, foeHide, spellForce } from "../battle/might";
import { SPELL_WEIGHT, PET_WORK } from "../battle/engine";
import { ARTS } from "../battle/arts";
import { rankOf } from "../battle/state";
import { MonsterPicture } from "../art/icons";
import { hasMaterials } from "../player/materials";
import { breedAhead } from "../player/evolve";
import { goldFromStacks } from "../player/coins";
import { PrizeRow } from "./PrizeRow";
import type { Lang, PlayerState } from "../types";

const CALL: Record<Kind, string> = { wolf: "naturalist_42", bear: "naturalist_22" };
/** Health and bite of one beast of this kind, as it would come now. */
export function beastNumbers(player: PlayerState, kind: Kind, rank = rankOf(player, CALL[kind])): { life: number; bite: number } {
  return { life: Math.round(petLife(player, kind, rank)), bite: Math.max(1, Math.round(beastUnit(player) * petBite(player, kind, rank) * spellForce(player) * ARTS[CALL[kind]].power * (1 + 0.12 * (Math.min(4, rank - 1) + Math.max(0, rank - 5) / 2)) * SPELL_WEIGHT * PET_WORK * foeHide(player.level))) };
}
/** The road of each kind of beast: what it is now, what comes next, and the price. */
export function Breeds({ player, lang, onEvolve }: { player: PlayerState; lang: Lang; onEvolve: (kind: Kind) => void }) {
  const pt = lang === "pt";
  const [road, setRoad] = useState<Kind | null>(null);
  return (
    <div className="breeds" data-testid="breeds">
      <strong>{pt ? "Suas feras" : "Your beasts"}</strong>
      <span className="muted">{pt ? "Cada mordida faz subir a magia que chama a fera. No nível pedido, a espécie evolui: nome, cor, vida, força e um poder novo. Ela guarda tudo o que já aprendeu." : "Every bite raises the spell that calls the beast. At the level asked, the kind evolves: name, coat, health, strength and a new power. It keeps all it has learned."}</span>
      {KINDS.map((kind) => {
        const at = breedAt(player, kind);
        const now = BREEDS[kind][at];
        const ahead = breedAhead(player, kind);
        const mine = beastNumbers(player, kind);
        const then = ahead ? beastNumbers({ ...player, progress: { ...player.progress, breeds: { ...player.progress.breeds, [kind]: at + 1 } } }, kind) : null;
        const miss = (ok: boolean, text: string) => <span className={ok ? "is-met" : "is-missing"}>{ok ? "✓ " : ""}{text}</span>;
        return (
          <div key={kind} className="breed" data-testid={`breed-${kind}`}>
            <MonsterPicture id={at > 0 ? `pet_${kind}_${at}` : kind} size={52} />
            <div>
              <b style={{ color: now.color }}>{now.name[lang]} <small>{at + 1}/{BREEDS[kind].length}</small></b>
              <span>{pt ? "Vida" : "Health"} {mine.life} · {pt ? "Mordida" : "Bite"} {mine.bite}</span>
              <small>{now.tells[lang]}</small>
            </div>
            {ahead && then ? (
              <>
                <MonsterPicture id={`pet_${kind}_${at + 1}`} size={52} />
                <div>
                  <b style={{ color: ahead.breed.color }}>{ahead.breed.name[lang]}</b>
                  <span>{pt ? "Vida" : "Health"} <strong>{then.life}</strong> · {pt ? "Mordida" : "Bite"} <strong>{then.bite}</strong></span>
                  <small>{ahead.breed.tells[lang]}</small>
                </div>
                <div className="breed-price">
                  {miss(ahead.level, `${pt ? "Nível" : "Level"} ${ahead.breed.level}`)}
                  {miss(ahead.rank, `${ARTS[CALL[kind]].name} ${pt ? "ou" : "or"} ${ARTS[kind === "wolf" ? "naturalist_32" : "naturalist_72"].name}: ${pt ? "nível" : "level"} ${callNeeds(ahead.breed)}`)}
                  <span className={hasMaterials(player, ahead.breed.materials) && goldFromStacks(player.inventory) >= ahead.breed.gold ? "is-met" : "is-missing"}><PrizeRow title={pt ? "Custo" : "Cost"} prize={{ gold: ahead.breed.gold, materials: ahead.breed.materials }} lang={lang} /></span>
                  <button type="button" className="btn btn-primary btn-compact" data-testid={`evolve-${kind}`} disabled={!ahead.ready} onClick={() => onEvolve(kind)}>{pt ? "Evoluir" : "Evolve"}</button>
                </div>
              </>
            ) : <div><b>{pt ? "Última forma" : "Last form"}</b></div>}
            <button type="button" className="breed-more" aria-expanded={road === kind} onClick={() => setRoad(road === kind ? null : kind)}>{pt ? "Ver todas as formas" : "See every form"}</button>
            {road === kind ? <ol className="breed-road">{BREEDS[kind].map((breed, i) => <li key={breed.level} className={i <= at ? "is-met" : ""}><MonsterPicture id={i > 0 ? `pet_${kind}_${i}` : kind} size={30} /> <b style={{ color: breed.color }}>{breed.name[lang]}</b> <small>{pt ? "nível" : "level"} {breed.level}. {breed.tells[lang]}</small></li>)}</ol> : null}
          </div>
        );
      })}
    </div>
  );
}
