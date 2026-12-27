import { MONSTERS, zoneAt } from "../content/data";
import type { MapMonster, ZoneId } from "../types";

/**
 * What makes one monster stronger than others of its kind: being a rare one, and being fought by a
 * group. Both are written on the monster, so everybody in the room sees the same one.
 */
type Might = Pick<MapMonster, "templateId" | "pack" | "rare" | "grown">;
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

/** Health and strength a common monster has at each level, read off the whole bestiary. */
const LIFE = [17, 40, 61, 86, 105, 150, 188, 225, 265, 330, 440, 540, 610, 670, 760, 850, 940, 1050, 1130, 1210, 1310, 1370, 1445, 1520, 1630, 1700, 1780, 1880, 1990, 2090];
const FORCE = [5, 10, 12, 16, 19, 24, 27, 31, 34, 36, 38, 41, 43, 45, 48, 50, 53, 55, 57, 60, 62, 64, 65, 66, 67, 68, 69, 71, 72, 73];
/** Past the last level, where only the grades of the dungeons go, each one adds as much again. */
const BEYOND = { life: 1.07, force: 1.045 };
const rise = (curve: number[], from: number, by: number): number => (curve[Math.min(29, from - 1 + by)] / curve[Math.min(29, from - 1)]) * (curve === LIFE ? BEYOND.life ** (1 / 0.85) : BEYOND.force) ** Math.max(0, from - 1 + by - 29);
/**
 * Past the first isle the land knows how far one has come: whatever wakes there grows towards the level of the player,
 * and stops four short of it. It has a limit, so that an old land does get easier in the end.
 */
const GROWS = { common: 8, boss: 5, behind: 4 };
const FIRST_ISLE = new Set<ZoneId>(["village", "meadows", "farms", "lake", "forest", "hills", "caves", "mine", "deepmine", "sewers", "swamp", "crypt", "barrow", "havoc", "warroad", "fortress", "lair"]);
export function growthOf(playerLevel: number, { uid, templateId, x, y }: Pick<MapMonster, "uid" | "templateId" | "x" | "y">): number {
  if (uid.startsWith("crawl_") || uid.startsWith("lord_") || uid.includes("~")) return 0;
  const { level, boss } = MONSTERS[templateId];
  const more = Math.min(boss ? GROWS.boss : GROWS.common, playerLevel - GROWS.behind - level, 30 - level);
  return more > 0 && !FIRST_ISLE.has(zoneAt(x, y)) ? more : 0;
}
/** The level it fights at. */
export const levelOf = ({ templateId, grown = 0 }: Pick<MapMonster, "templateId" | "grown">): number => MONSTERS[templateId].level + grown;
/** The level somebody sees over it: awake, what it is; asleep, what it would be for them. */
export const levelFor = (playerLevel: number, monster: MapMonster): number => MONSTERS[monster.templateId].level + (monster.grown ?? growthOf(playerLevel, monster));
export const strengthOf = ({ templateId, grown = 0 }: Pick<MapMonster, "templateId" | "grown">): number => (grown > 0 ? rise(FORCE, MONSTERS[templateId].level, grown) : 1);

export const fullHealth = (monster: Might): number => Math.round(MONSTERS[monster.templateId].maxHp * (monster.grown ? rise(LIFE, MONSTERS[monster.templateId].level, monster.grown) ** 0.85 : 1) * row(monster).hp * (monster.rare ? RARE.hp : 1));
export const mightOf = (monster: Might): number => strengthOf(monster) * row(monster).atk * (monster.rare ? RARE.atk : 1);
export const luckOf = (monster: Might): number => row(monster).luck * (monster.rare ? RARE.luck : 1);
/** Experience and gold of a rare one. A group already has its own bonus. */
export const payOf = (monster: Might): number => (monster.rare ? RARE.pay : 1) * (1 + (monster.grown ?? 0) * 0.12);
export const canBeRare = (templateId: string): boolean => !MONSTERS[templateId].boss && MONSTERS[templateId].level >= 2;

/** Fits the monster to a group of this size, keeping the share of health it had. It never shrinks in a fight. */
export function rally(monster: MapMonster, people: number): MapMonster {
  const pack = Math.max(1, Math.min(4, Math.floor(people)));
  if (pack <= (monster.pack ?? 1)) return monster;
  return resize(monster, pack);
}
/** Awake for somebody of a higher level. It never shrinks in a fight. */
export const grow = (monster: MapMonster, by: number): MapMonster => (by > (monster.grown ?? 0) ? resize({ ...monster, grown: by }, monster.pack) : monster);
/** Left alone again: back to what it was. In a dungeon with a key the grade holds until the end. */
export const disband = (monster: MapMonster): MapMonster => {
  if (monster.uid.startsWith("crawl_") || ((monster.pack ?? 1) <= 1 && !monster.grown)) return monster;
  const { grown: _grown, ...rest } = monster;
  return resize(rest, undefined);
};

function resize(monster: MapMonster, pack: number | undefined): MapMonster {
  const maxHp = fullHealth({ ...monster, pack });
  const { pack: _old, ...rest } = monster;
  return { ...rest, ...(pack ? { pack } : {}), maxHp, hp: monster.hp <= 0 ? 0 : Math.max(1, Math.round((monster.hp / monster.maxHp) * maxHp)) };
}
