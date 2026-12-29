import { artFor, battleOf } from "../battle/state";
import { breedOf, coatOf, petName } from "../battle/breeds";
import { ARTS } from "../battle/arts";
import { MonsterPicture } from "../art/icons";
import type { GameState, Lang } from "../types";

/** The allies called by the character: who they are and how much health each has left. */
export function PetFrames({ game, lang }: { game: GameState; lang: Lang }) {
  const { player } = game;
  const pets = battleOf(game).pets.filter((pet) => ARTS[pet.art]);
  if (pets.length === 0 || player.dead) return null;
  return (
    <div className="pet-frames" data-testid="pet-frames" aria-label={lang === "pt" ? "Seus aliados" : "Your allies"}>
      {pets.map((pet) => {
        const share = Math.max(0, pet.hp / pet.maxHp);
        const name = petName(player, pet.look, artFor(player, pet.art), pet.young, lang);
        return (
          <div key={pet.id} className="pet-frame" title={breedOf(player, pet.look)?.tells[lang]}>
            {pet.look === "me" ? null : <MonsterPicture id={coatOf(player, pet.look)} size={26} />}
            <span><b style={{ color: breedOf(player, pet.look)?.color }}>{name}</b><i><u style={{ width: `${share * 100}%`, background: share > 0.5 ? "#4ad8c0" : share > 0.25 ? "#f5a623" : "#ff4a3a" }} /><em>{Math.ceil(pet.hp)}/{pet.maxHp}</em></i></span>
          </div>
        );
      })}
    </div>
  );
}
