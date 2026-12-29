import { BREEDS, breedAt, nextBreed, type Kind } from "../battle/breeds";
import { goldFromStacks, spendGoldValue } from "./coins";
import { hasMaterials, spendMaterials } from "./materials";
import type { Lang, PlayerState } from "../types";

export const breedAhead = (player: PlayerState, kind: Kind) => nextBreed(player, kind, player.progress.ranks ?? {}, (pile) => hasMaterials(player, pile), goldFromStacks(player.inventory));
/** The whole kind takes its next shape. The points stay where they are. */
export function evolve(player: PlayerState, kind: Kind, lang: Lang): { ok: boolean; player: PlayerState; message: string } {
  const pt = lang === "pt";
  const no = (message: string) => ({ ok: false, player, message });
  if (player.branch !== "naturalist") return no(pt ? "Só o Naturalista cria feras." : "Only the Naturalist raises beasts.");
  const ahead = breedAhead(player, kind);
  if (!ahead) return no(pt ? "Esta fera já chegou à última forma." : "This beast has reached its last form.");
  if (!ahead.level) return no(pt ? `Exige nível ${ahead.breed.level}.` : `Needs level ${ahead.breed.level}.`);
  if (!ahead.rank) return no(pt ? "Leve a magia que chama esta fera ao grau 5." : "Bring the spell that calls this beast to rank 5.");
  if (!ahead.ready) return no(pt ? "Faltam materiais ou ouro." : "Not enough materials or gold.");
  const paid = spendMaterials(spendGoldValue(player, ahead.breed.gold)!, ahead.breed.materials)!;
  return { ok: true, player: { ...paid, progress: { ...paid.progress, breeds: { ...paid.progress.breeds, [kind]: breedAt(player, kind) + 1 } } }, message: pt ? `${BREEDS[kind][breedAt(player, kind)].name.pt} evoluiu para ${ahead.breed.name.pt}! ${ahead.breed.tells.pt} Chame de novo para ver.` : `${BREEDS[kind][breedAt(player, kind)].name.en} evolved into ${ahead.breed.name.en}! ${ahead.breed.tells.en} Call it again to see.` };
}
