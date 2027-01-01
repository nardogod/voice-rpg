import { knowsArt, trailOf } from "../battle/state";
import { ARTS, HEAL_SLOT, SOLD_SLOT, baseOf, opensAt, trailArts, variantOf, type Art } from "../battle/arts";
import { ascends, askOf, stemOf } from "../battle/ascend";
import { practised, spellStanding } from "../battle/practice";
import { TRADES_FOR, sealsOf } from "../adventure/coffers";
import { callingLevel } from "./calling";
import { goldFromStacks, spendGoldValue } from "./coins";
import { hasMaterials, ownedMaterial, spendMaterials } from "./materials";
import { MATERIALS } from "./progress";
import type { Lang, MaterialId, PlayerState } from "../types";

/** The cold anvil in the yard of the Masters, where Bento sweeps: there a spell is beaten into its second degree. */
export const isTwo = (player: Pick<PlayerState, "progress">, id: string): boolean => player.progress?.two?.includes(stemOf(id)) ?? false;
/** Every spell this character could lay on it: those of the trail it follows, and those of no trail. */
export function anvilArts(player: PlayerState): Art[] {
  const own = (player.progress.owned ?? []).map((id) => ARTS[variantOf(baseOf(id), player.branch)]).filter((art) => art && art.slot >= SOLD_SLOT && (!art.branch || art.branch === player.branch));
  return [...trailArts(player.branch, trailOf(player)).filter((art) => knowsArt(player, art) && callingLevel(player) >= opensAt(art)), ...own].filter((art) => ascends(art.id));
}
/** What is still missing, in the order one would fetch it. Empty when the hammer may fall. */
export function shortFor(player: PlayerState, id: string, lang: Lang): string[] {
  const pt = lang === "pt";
  const ask = askOf(id);
  const out: string[] = [];
  if (player.level < ask.level) out.push(pt ? `nível ${ask.level}` : `level ${ask.level}`);
  if (practised(id) && ARTS[stemOf(id)].slot !== HEAL_SLOT && spellStanding(player, stemOf(id)).level < ask.spell) out.push(pt ? `magia no nível ${ask.spell}` : `the spell at level ${ask.spell}`);
  const seals = ask.seals - sealsOf(player);
  if (seals > 0) out.push(`${seals} ${TRADES_FOR.seal.name[lang]}`);
  if (goldFromStacks(player.inventory) < ask.gold) out.push(pt ? `${ask.gold} de ouro` : `${ask.gold} gold`);
  for (const [what, need] of Object.entries(ask.materials) as [MaterialId, number][]) { const left = need - ownedMaterial(player, what); if (left > 0) out.push(`${left} ${MATERIALS[what][pt ? "namePt" : "name"]}`); }
  return out;
}
export function ascend(player: PlayerState, id: string, near: boolean, fighting: boolean, lang: Lang): { ok: boolean; player: PlayerState; message: string } {
  const pt = lang === "pt";
  const no = (ptText: string, enText: string) => ({ ok: false, player, message: pt ? ptText : enText });
  const art = anvilArts(player).find((entry) => entry.id === id || stemOf(entry.id) === stemOf(id));
  if (id === "vita") return no("Vita não vai à bigorna. O nível II dela é um rito, só do Elemental: fale com Aurora.", "Vita does not go on the anvil. Its degree II is a rite, for the Elemental alone: talk to Aurora.");
  if (!art) return no("Você não tem essa magia nesta trilha.", "You do not have that spell on this trail.");
  if (isTwo(player, art.id)) return no(`${art.name} já é de nível II.`, `${art.name} is of degree II already.`);
  if (!near) return no("A bigorna fria fica com Bento, na Ilha dos Mestres.", "The cold anvil is with Bento, on the Isle of the Masters.");
  if (fighting) return no("Termine a luta antes.", "Finish the fight first.");
  const short = shortFor(player, art.id, lang);
  if (short.length > 0) return no(`Para ${art.name} II falta: ${short.join(", ")}.`, `Still missing for ${art.name} II: ${short.join(", ")}.`);
  const ask = askOf(art.id);
  const spent = hasMaterials(player, ask.materials) ? spendMaterials(player, ask.materials) : null;
  const paid = spent && spendGoldValue(spent, ask.gold);
  if (!paid) return no("Falta material.", "Materials are missing.");
  const { marks, two } = paid.progress;
  return { ok: true, player: { ...paid, progress: { ...paid.progress, marks: { ...marks, spent: marks?.spent ?? 0, seals: (marks?.seals ?? 0) - ask.seals }, two: [...(two ?? []), stemOf(art.id)] } }, message: pt ? `O martelo cai uma vez só, e a bigorna fria acende. ${art.name} agora é ${art.name} II.` : `The hammer falls only once, and the cold anvil lights up. ${art.name} is now ${art.name} II.` };
}
