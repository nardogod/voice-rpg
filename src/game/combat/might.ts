import { MONSTERS } from "../content/data";
import type { MapMonster } from "../types";

/**
 * What makes one monster stronger than others of its kind: being a rare one, and being fought by a
 * group. Both are written on the monster, so everybody in the room sees the same one.
 */
type Might = Pick<MapMonster, "templateId" | "pack" | "rare">;
/** By how many of the party are near when the fight starts. */
const PACK = [
  { hp: 1, atk: 1, luck: 1 },
  { hp: 1, atk: 1, luck: 1 },
  { hp: 1.8, atk: 1.15, luck: 1.25 },
  { hp: 2.6, atk: 1.25, luck: 1.4 },
  { hp: 3.4, atk: 1.35, luck: 1.5 },
];
export const RARE = { hp: 2.2, atk: 1.25, pay: 3, luck: 2, kills: 5 };
/** One in twenty-five of those that come back is a rare one. */
export const RARE_SPAWN = 0.04;
const row = (monster: Pick<MapMonster, "pack">) => PACK[Math.max(1, Math.min(4, monster.pack ?? 1))];

export const fullHealth = (monster: Might): number => Math.round(MONSTERS[monster.templateId].maxHp * row(monster).hp * (monster.rare ? RARE.hp : 1));
export const mightOf = (monster: Might): number => row(monster).atk * (monster.rare ? RARE.atk : 1);
export const luckOf = (monster: Might): number => row(monster).luck * (monster.rare ? RARE.luck : 1);
/** Experience and gold of a rare one. A group already has its own bonus. */
export const payOf = (monster: Might): number => (monster.rare ? RARE.pay : 1);
export const canBeRare = (templateId: string): boolean => !MONSTERS[templateId].boss && MONSTERS[templateId].level >= 2;

/** Fits the monster to a group of this size, keeping the share of health it had. It never shrinks in a fight. */
export function rally(monster: MapMonster, people: number): MapMonster {
  const pack = Math.max(1, Math.min(4, Math.floor(people)));
  if (pack <= (monster.pack ?? 1)) return monster;
  return resize(monster, pack);
}
/** Alone again: back to what it was. */
export const disband = (monster: MapMonster): MapMonster => ((monster.pack ?? 1) > 1 ? resize(monster, undefined) : monster);

function resize(monster: MapMonster, pack: number | undefined): MapMonster {
  const maxHp = fullHealth({ ...monster, pack });
  const { pack: _old, ...rest } = monster;
  return { ...rest, ...(pack ? { pack } : {}), maxHp, hp: monster.hp <= 0 ? 0 : Math.max(1, Math.round((monster.hp / monster.maxHp) * maxHp)) };
}
