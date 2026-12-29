import type { ItemDef, PlayerState } from "../types";

/**
 * The Shield trail of the Guardian holds nothing else: the shield is the weapon, in both hands. It carries the weight,
 * the forge and the skill that a club of its own level would, so nobody needs a weapon they cannot show.
 */
const LEVELS = [1, 4, 7, 10, 14, 18, 22, 26, 30, 45, 60, 80, 100];
const WEIGHT = [4, 6.5, 9, 12, 16, 18.5, 20, 22.5, 24.5, 35.3, 45.7, 59.2, 72.4];
const ATTACK = [4, 8.5, 11, 15, 21, 24, 26, 28.5, 32, 46, 60, 77, 95];
/** Both hands behind it. */
const BOTH_HANDS = 1.25;
const at = (table: number[], level: number): number => {
  if (level >= LEVELS[LEVELS.length - 1]) return table[table.length - 1];
  const i = Math.max(1, LEVELS.findIndex((step) => step >= level));
  return table[i - 1] + (table[i] - table[i - 1]) * Math.max(0, (level - LEVELS[i - 1]) / (LEVELS[i] - LEVELS[i - 1]));
};
const arms = new WeakMap<ItemDef, ItemDef>();
/** A shield as a weapon. The first ones ask for no level: how thick they are says how good they are. */
export function shieldArm(shield: ItemDef): ItemDef {
  let arm = arms.get(shield);
  if (!arm) {
    const level = Math.max(shield.minLevel ?? 1, Math.min(8, (shield.defense ?? shield.defBonus ?? 1) - 1));
    const weight = at(WEIGHT, level) * BOTH_HANDS;
    arm = { ...shield, kind: "weapon", weaponFamily: "club", attack: Math.round(at(ATTACK, level)), minDmg: Math.round(weight * 0.85), maxDmg: Math.round(weight * 1.15), range: 1 };
    arms.set(shield, arm);
  }
  return arm;
}
type Hands = Pick<PlayerState, "branch" | "progress" | "equipment">;
export const shieldTrail = (player: Pick<PlayerState, "branch" | "progress">): boolean => { const trail = player.progress?.arts?.[0]; return player.branch === "guardian" && trail !== 1 && trail !== 2; };
/** The thing in the hand that strikes, as it is in the bag: the weapon, or the shield of who fights with one. */
export const inHand = (player: Hands): ItemDef | null => (shieldTrail(player) && player.equipment?.shield ? player.equipment.shield : player.equipment?.weapon ?? null);
/** The same as the fight sees it: always a weapon. */
export const armInHand = (player: Hands): ItemDef | null => (shieldTrail(player) && player.equipment?.shield ? shieldArm(player.equipment.shield) : player.equipment?.weapon ?? null);
