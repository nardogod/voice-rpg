import { homeOf } from "../adventure/home";
import { goldFromStacks, spendGoldValue } from "../player/coins";
import { MASTERIES, capeTier } from "../player/gathering";
import { MONSTERS } from "../content/data";
import type { BranchId, CombatEffects, Lang, PlayerState } from "../types";

/** Percent added for how light on their feet each class is. */
const FOOTWORK: Record<BranchId, number> = { assassin: 15, hunter: 10, berserker: 0, guardian: -5, elemental: 0, curse: 0, classic: 0, naturalist: 5 };
const EVEN_CHANCE = 65;
const PER_LEVEL = 4;
const PER_TRY = 15;

/** Chance to flee in percent, or 0 in a web. A failed try makes the next one easier. */
export function fleeChance(player: PlayerState, templateId: string, effects: CombatEffects): number {
  const monster = MONSTERS[templateId];
  // The chamber of a dungeon boss is shut.
  if (effects.webTicks > 0 || (player.run && monster.boss)) return 0;
  const held = effects.snareTicks > 0 || effects.blindTicks > 0 || effects.dazeActions > 0;
  const chance =
    EVEN_CHANCE +
    (player.level - monster.level) * PER_LEVEL +
    FOOTWORK[player.branch] -
    (monster.wits?.includes("swift") ? 15 : 0) -
    (monster.boss ? 15 : 0) +
    (held ? 20 : 0) +
    effects.fleeTries * PER_TRY;
  return Math.max(10, Math.min(95, Math.round(chance)));
}

/** The spell home: everyone knows it, and it takes all the mana, some gold and a long wait. */
export const RECALL_ID = "recall";
export const RECALL_COOLDOWN_MS = 20 * 60_000;
/** At least this share of the mana must be there, or an empty mage would pay nothing. */
export const RECALL_MANA = 0.5;
/** Three mastered crafts pay the way home; the Max Cape halves the wait. */
export const recallPrice = (player: PlayerState): number => (capeTier(player) >= 3 ? 0 : 10 + player.level * 10);
export const recallWait = (player: PlayerState): number => (capeTier(player) >= MASTERIES ? RECALL_COOLDOWN_MS / 2 : RECALL_COOLDOWN_MS);
export const recallMana = (player: PlayerState): number => Math.ceil(player.maxMana * RECALL_MANA);
export const recallMinutes = (player: PlayerState, now: number): number =>
  Math.max(0, Math.ceil(((player.progress.recallAt ?? 0) + recallWait(player) - now) / 60_000));

export function castRecall(player: PlayerState, inCombat: boolean, now: number, lang: Lang): { ok: boolean; player: PlayerState; message: string } {
  const pt = lang === "pt";
  const no = (ptText: string, enText: string) => ({ ok: false, player, message: pt ? `REGRA BLOQUEADA: ${ptText}` : `RULE BLOCKED: ${enText}` });
  if (player.dead) return no("Você está morto.", "You are dead.");
  if (inCombat) return no("O Retorno não funciona em batalha. Vença ou fuja primeiro.", "Recall does not work in a fight. Win or flee first.");
  const wait = recallMinutes(player, now);
  if (wait > 0) return no(`O Retorno recarrega em ${wait} min.`, `Recall is ready in ${wait} min.`);
  if (player.mana < recallMana(player)) return no(`O Retorno precisa de pelo menos ${recallMana(player)} de mana, e gasta tudo.`, `Recall needs at least ${recallMana(player)} mana, and takes it all.`);
  const price = recallPrice(player);
  const paid = spendGoldValue(player, price);
  if (!paid) return no(`O Retorno custa ${price} de ouro e você tem ${goldFromStacks(player.inventory)}.`, `Recall costs ${price} gold and you have ${goldFromStacks(player.inventory)}.`);
  return {
    ok: true,
    player: { ...paid, ...homeOf(paid).wake, facing: "east", mana: 0, progress: { ...paid.progress, recallAt: now } },
    message: pt ? `Você voltou para ${homeOf(player).into.pt}. Toda a mana e ${price} de ouro foram gastos.` : `You are back in ${homeOf(player).into.en}. It took all your mana and ${price} gold.`,
  };
}
