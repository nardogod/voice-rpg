import { BREEDS, breedAt, callNeeds, nextBreed, type Kind } from "../battle/breeds";
import { spellStanding } from "../battle/practice";
import { goldFromStacks, spendGoldValue } from "./coins";
import { hasMaterials, spendMaterials } from "./materials";
import type { Lang, PlayerState } from "../types";

export const breedAhead = (player: PlayerState, kind: Kind) => nextBreed(player, kind, (id) => spellStanding(player, id).level, (pile) => hasMaterials(player, pile), goldFromStacks(player.inventory));
/** The whole kind takes its next shape. What the spell has learned stays. */
export function evolve(player: PlayerState, kind: Kind, lang: Lang): { ok: boolean; player: PlayerState; message: string } {
  const pt = lang === "pt";
  const no = (message: string) => ({ ok: false, player, message });
  if (player.branch !== "naturalist") return no(pt ? "Só o Naturalista cria feras." : "Only the Naturalist raises beasts.");
  const ahead = breedAhead(player, kind);
  if (!ahead) return no(pt ? "Esta fera já chegou à última forma." : "This beast has reached its last form.");
  if (!ahead.level) return no(pt ? `Exige nível ${ahead.breed.level}.` : `Needs level ${ahead.breed.level}.`);
  if (!ahead.rank) return no(pt ? `Use a magia que chama esta fera até o nível ${callNeeds(ahead.breed)}.` : `Use the spell that calls this beast up to level ${callNeeds(ahead.breed)}.`);
  if (!ahead.ready) return no(pt ? "Faltam materiais ou ouro." : "Not enough materials or gold.");
  const paid = spendMaterials(spendGoldValue(player, ahead.breed.gold)!, ahead.breed.materials)!;
  return { ok: true, player: { ...paid, progress: { ...paid.progress, breeds: { ...paid.progress.breeds, [kind]: breedAt(player, kind) + 1 } } }, message: pt ? `${BREEDS[kind][breedAt(player, kind)].name.pt} evoluiu para ${ahead.breed.name.pt}! ${ahead.breed.tells.pt} Chame de novo para ver.` : `${BREEDS[kind][breedAt(player, kind)].name.en} evolved into ${ahead.breed.name.en}! ${ahead.breed.tells.en} Call it again to see.` };
}
