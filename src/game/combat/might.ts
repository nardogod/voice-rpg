import { WORLD_LORDS } from "../content/depths";
import { isCaveLord } from "../content/caveLords";
import { MAX_LEVEL } from "../content/config";
import { FIRST_ISLE, MONSTERS, depthAt, fierceAt, hasKin, zoneAt } from "../content/data";
import type { MapMonster } from "../types";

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
/** From 30 to 100 the grades of the dungeons keep pace with the realms. Past the last level each one adds as much again. */
const REALMS_GROW = { life: 1.35 / 0.85, force: 0.6 };
const BEYOND = { life: 1.07, force: 1.045 };
const rise = (curve: number[], from: number, by: number): number => (curve[Math.min(29, from - 1 + by)] / curve[Math.min(29, from - 1)]) * (Math.max(30, Math.min(MAX_LEVEL, from + by)) / Math.max(30, from)) ** (curve === LIFE ? REALMS_GROW.life : REALMS_GROW.force) * (curve === LIFE ? BEYOND.life ** (1 / 0.85) : BEYOND.force) ** Math.max(0, from + by - MAX_LEVEL);
/**
 * Past the first isle the land knows how far one has come: whatever wakes there grows towards the level of the player,
 * and stops one short of it. It has a limit, so that an old land does get easier in the end.
 */
const GROWS = { common: 12, boss: 7, behind: 1 };
export function growthOf(playerLevel: number, { uid, templateId, x, y }: Pick<MapMonster, "uid" | "templateId" | "x" | "y">): number {
  if (uid.startsWith("crawl_") || uid.startsWith("lord_") || uid.includes("~")) return 0;
  const { level, boss } = MONSTERS[templateId];
  const more = Math.min(boss ? GROWS.boss : GROWS.common, playerLevel - GROWS.behind - level, 30 - level);
  return more > 0 && !FIRST_ISLE.has(zoneAt(x, y)) ? more : 0;
}
/**
 * The first isle is where one learns, and forgives. Everywhere else the wild means it: blows weigh more, hides are
 * thicker, and it pays for the trouble. Past level thirty the realms bring their own teeth, and this fades away.
 * The dungeons have grades of their own.
 */
const HARSH = { atk: 0.75, hide: 0.3, pay: 0.3 };
/** The callings are at their strongest for their level around twenty, and that is where the wild has to push most. */
const BITE: [level: number, share: number][] = [[8, 0.8], [14, 0.85], [17, 1.1], [20, 1.45], [23, 1.1], [25, 1.1], [30, 0.9], [45, 0.4], [60, 0]];
const bite = (level: number): number => {
  const i = BITE.findIndex(([at]) => at >= level);
  if (i <= 0) return i === 0 ? BITE[0][1] : 0;
  const [[from, low], [to, high]] = [BITE[i - 1], BITE[i]];
  return low + ((high - low) * (level - from)) / (to - from);
};
/** The great ones that hold an isle are long fights already; the bosses of the halls have to catch up with them. */
const BOSS = { lord: { atk: 1.9, hide: 1.15 }, hall: { atk: 1.5, hide: 1.9 }, /** Who owns a cave is the hardest thing in it. */ deep: { atk: 2.3, hide: 2 } };
const HOLDERS = new Set(WORLD_LORDS.map(({ id }) => id));
/**
 * What somebody out of reach of this character has over it: from three levels up on, each one more weighs on both
 * sides. No amount of potions makes up for ten.
 */
export const gapOf = (playerLevel: number, monster: Pick<MapMonster, "uid" | "templateId" | "grown">): number => (monster.uid.startsWith("crawl_") ? 1 : beyond(Math.max(0, levelOf(monster) - playerLevel - 2)));
const beyond = (levels: number): number => 1 + 0.12 * levels + 0.02 * levels ** 2;
const TAME = { atk: 1, hide: 1, pay: 1 };
/** Among their own they hit harder. It pays nothing: the reward is that everybody one looks for is in one place. */
export const KIN_FORCE = 0.15;
/** What each floor under the ground adds: to the blows, the hides, the pay and the luck. */
export const DEPTH = [
  { atk: 1, hide: 1, pay: 1, luck: 1 },
  { atk: 1, hide: 1, pay: 1, luck: 1 },
  { atk: 1.12, hide: 1.25, pay: 1.35, luck: 1.5 },
  { atk: 1.25, hide: 1.5, pay: 1.8, luck: 2 },
];
type Placed = Pick<MapMonster, "uid" | "templateId" | "x" | "y">;
export const kinOf = (monster: Placed): boolean => hasKin(monster.uid) && !MONSTERS[monster.templateId].boss;
/** How far down it lives. The lords are what they are wherever they sit, and the first isle has no such teeth. */
export const floorOf = (monster: Placed): number => { const [x, y] = [Math.round(monster.x), Math.round(monster.y)]; return MONSTERS[monster.templateId].boss || FIRST_ISLE.has(zoneAt(x, y)) ? 0 : Math.min(3, depthAt(x, y)); };
export function landOf(monster: Placed & Pick<MapMonster, "grown">): { atk: number; hide: number; pay: number } {
  const { atk, hide, pay } = soilOf(monster);
  const deep = DEPTH[floorOf(monster)];
  return { atk: atk * deep.atk * (kinOf(monster) ? 1 + KIN_FORCE : 1), hide: hide * deep.hide, pay: pay * deep.pay };
}
function soilOf(monster: Pick<MapMonster, "uid" | "templateId" | "x" | "y" | "grown">): { atk: number; hide: number; pay: number } {
  const { boss, level } = MONSTERS[monster.templateId];
  const home = FIRST_ISLE.has(zoneAt(Math.round(monster.x), Math.round(monster.y)));
  // Even there, whoever sits at the end of the road is no lesson.
  if (monster.uid.startsWith("crawl_") || (home && (!boss || level < 12))) return TAME;
  if (boss) {
    const { atk, hide } = BOSS[HOLDERS.has(monster.templateId) ? "lord" : isCaveLord(monster.templateId) ? "deep" : "hall"];
    const share = Math.max(0, Math.min(1, (45 - level) / 15)) * (home ? 0.5 : 1);
    return { atk: 1 + (atk - 1) * share, hide: 1 + (hide - 1) * share, pay: 1 + HARSH.pay * share };
  }
  const share = bite(levelOf(monster));
  return { atk: 1 + HARSH.atk * share, hide: 1 + HARSH.hide * share, pay: 1 + HARSH.pay * share };
}
/** The level it fights at. */
export const levelOf = ({ templateId, grown = 0 }: Pick<MapMonster, "templateId" | "grown">): number => MONSTERS[templateId].level + grown;
/** The level somebody sees over it: awake, what it is; asleep, what it would be for them. */
export const levelFor = (playerLevel: number, monster: MapMonster): number => MONSTERS[monster.templateId].level + (monster.grown ?? growthOf(playerLevel, monster));
/** The boss of a dungeon stays a boss in the high grades: past thirty it grows more than its guards. */
const late = ({ templateId, grown = 0 }: Pick<Might, "templateId" | "grown">): number => (MONSTERS[templateId].boss ? Math.max(1, Math.min(MAX_LEVEL, MONSTERS[templateId].level + grown) / 30) : 1);
const far = (monster: Might): number => Math.min(1, (late(monster) - 1) * 3);
export const strengthOf = ({ templateId, grown = 0 }: Pick<MapMonster, "templateId" | "grown">): number => (grown > 0 ? (MONSTERS[templateId].boss ? 1 : fierceAt(MONSTERS[templateId].level + grown) / fierceAt(MONSTERS[templateId].level)) * rise(FORCE, MONSTERS[templateId].level, grown) * late({ templateId, grown }) ** 0.35 : 1);

export const fullHealth = (monster: Might): number => Math.round(MONSTERS[monster.templateId].maxHp * (monster.grown ? rise(LIFE, MONSTERS[monster.templateId].level, monster.grown) ** (0.85 + 0.15 * far(monster)) * late(monster) ** 0.6 : 1) * row(monster).hp * (monster.rare ? RARE.hp : 1));
export const mightOf = (monster: Might): number => strengthOf(monster) * row(monster).atk * (monster.rare ? RARE.atk : 1);
export const luckOf = (monster: Might & Placed): number => DEPTH[floorOf(monster)].luck * row(monster).luck * (monster.rare ? RARE.luck : 1) * crawlLuck(monster);
/** Behind the door of a dungeon the guards carry more: that is what the key is for. */
export const crawlLuck = ({ uid, templateId }: Pick<MapMonster, "uid" | "templateId">): number => (uid.startsWith("crawl_") && !MONSTERS[templateId].boss ? 2 : 1);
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
