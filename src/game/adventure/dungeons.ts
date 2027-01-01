import { autoFight } from "../combat/autoFight";
import { schooled } from "../player/spells";
import { tryAddGold, tryAddItem } from "../player/capacity";
import { goldFromStacks } from "../player/coins";
import { ITEMS, MONSTERS, hardship } from "../content/data";
import { seededRandom } from "../player/death";
import { isCityZone, inventoryQty, removeInventoryItem } from "../helpers";
import { MATERIALS, MONSTER_LEVEL } from "../player/progress";
import { MAX_LEVEL, xpForLevel } from "../content/config";
import { catchUp } from "../player/catchUp";
import { restFor } from "../player/daily";
import { trainMastery } from "../player/mastery";
import { practise } from "../battle/practice";
import { kit } from "../battle/state";
import { trainMagic, trainShielding, trainWeaponSkill } from "../player/skills";
import { diaryOf, errand, giveReagents, namesOf } from "./errands";
import { gainXp } from "./story";
import type { AfkHunt, DungeonId, DungeonOdds, GameState, HuntReport, HuntRoute, HuntStyle, Lang, MaterialId, PlayerState } from "../types";

/**
 * The AFK dungeons. The character goes alone while the player is away and repeats the dungeon until
 * called back. The odds come from playing the dungeon many times with the real combat rules, so
 * level, gear, spells and potions all count. Playing yourself is far faster, by some thirty times an
 * hour; but people have jobs and families, and nobody should come back after a week to find friends out
 * of reach. So a night is worth about two levels of the early hundred, with masteries to match, and more for whoever
 * is behind (player/catchUp.ts). The rare piece of each dungeon only drops here.
 */
export interface DungeonDef {
  id: DungeonId;
  name: string;
  namePt: string;
  /** Level at which the odds become good. */
  level: number;
  /** Met one after the other; the last one is the chief. */
  foes: string[];
  horde: string[];
  elite: string[];
  material: MaterialId;
  rare: MaterialId;
}

export const DUNGEONS: DungeonDef[] = [
  { id: "den", name: "Wolf Den", namePt: "Toca dos Lobos", level: 3, foes: ["wolf", "goblin", "wolf", "bear"], horde: ["rat", "thistle_imp", "wolf", "goblin", "thistle_imp", "wolf"], elite: ["troll", "bear", "reed_stalker"], material: "hide", rare: "fang" },
  { id: "mine", name: "Lost Mine", namePt: "Mina Perdida", level: 5, foes: ["rotworm", "dwarf", "dwarf", "dwarf_soldier"], horde: ["gravel_mole", "rotworm", "dwarf", "gravel_mole", "rotworm", "powder_keg"], elite: ["dwarf_soldier", "powder_keg", "quarry_golem"], material: "ore", rare: "core" },
  { id: "tomb", name: "Forgotten Tomb", namePt: "Tumba Esquecida", level: 7, foes: ["skeleton", "ghoul", "skeleton", "ghoul"], horde: ["bog_candle", "skeleton", "vault_bat", "ghoul", "vault_bat", "skeleton"], elite: ["bandaged_king", "choir_of_teeth", "velvet_vampire"], material: "silk", rare: "ash" },
  { id: "warcamp", name: "War Camp", namePt: "Acampamento de Guerra", level: 9, foes: ["orc_spearman", "orc", "orc_shaman", "orc_berserker"], horde: ["goblin", "orc", "goblin", "orc_spearman", "orc", "war_drummer"], elite: ["war_drummer", "bridge_ogre", "orc_berserker"], material: "tusk", rare: "rune" },
  { id: "nest", name: "Widow's Nest", namePt: "Ninho da Viúva", level: 11, foes: ["giant_spider", "minotaur", "giant_spider", "cyclops"], horde: ["vault_bat", "rust_moth", "giant_spider", "vault_bat", "rust_moth", "giant_spider"], elite: ["giant_spider", "rime_weaver", "pearl_widow"], material: "silk", rare: "eye" },
  { id: "abyss", name: "Dragon Abyss", namePt: "Abismo do Dragão", level: 14, foes: ["cyclops", "orc_berserker", "necromancer", "dragon"], horde: ["ember_newt", "ash_hound", "cinder_bones", "ember_newt", "ash_hound", "slag_giant"], elite: ["slag_giant", "rime_weaver", "frost_hydra"], material: "tusk", rare: "scale" },
];
export const dungeonById = (id: DungeonId): DungeonDef => DUNGEONS.find((entry) => entry.id === id)!;

export const HUNT_STYLES: Record<HuntStyle, { pt: string; en: string; hintPt: string; hintEn: string; healBelow: number; dealt: number; taken: number; rest: number; pace: number }> = {
  aggressive: { pt: "Agressivo", en: "Aggressive", hintPt: "Mais rápido e mais arriscado", hintEn: "Faster and riskier", healBelow: 0.3, dealt: 1.15, taken: 1.25, rest: 0.2, pace: 0.8 },
  balanced: { pt: "Balanceado", en: "Balanced", hintPt: "Meio-termo", hintEn: "Middle ground", healBelow: 0.5, dealt: 1, taken: 1, rest: 0.35, pace: 1 },
  defensive: { pt: "Defensivo", en: "Defensive", hintPt: "Mais seguro e mais lento", hintEn: "Safer and slower", healBelow: 0.65, dealt: 0.9, taken: 0.8, rest: 0.55, pace: 1.3 },
};

/** What one goes out for: who waits inside, and what it pays more of. `might` is the strength of each foe beside one of the same level. */
export const HUNT_ROUTES: Record<HuntRoute, { pt: string; en: string; hintPt: string; hintEn: string; might: number; common: number; rare: number; xp: number; gold: number }> = {
  normal: { pt: "Treino", en: "Training", hintPt: "Mais XP e mais maestria", hintEn: "More XP and more mastery", might: 1, common: 1, rare: 1, xp: 1.2, gold: 1 },
  horde: { pt: "Ingredientes", en: "Ingredients", hintPt: "Seis inimigos fracos. Traz o que falta para as suas próximas magias", hintEn: "Six weak foes. Brings what your next spells still ask for", might: 1, common: 2, rare: 1, xp: 0.75, gold: 1 },
  elite: { pt: "Marcas", en: "Marks", hintPt: "Três inimigos fortes. Marcas de Caça e peças raras em dobro", hintEn: "Three strong foes. Twice the Hunt Marks and rare pieces", might: 1.08, common: 1, rare: 2, xp: 0.75, gold: 1 },
  treasure: { pt: "Tesouro", en: "Treasure", hintPt: "O dobro do ouro, e às vezes uma peça de armadura da sua classe", hintEn: "Twice the gold, and now and then a piece of armour for your calling", might: 1, common: 1, rare: 1, xp: 0.75, gold: 2 },
};
export interface Trip { level?: number; route?: HuntRoute; hours?: number }

/** What a monster is worth at each level. `xp` and `gold` grow slower than on the map: playing yourself has to pay more. */
const AT_LEVEL: [level: number, hp: number, atk: number, xp: number, gold: number][] = [
  [3, 62, 14, 47, 14], [5, 105, 21, 84, 19], [7, 200, 30, 150, 34], [9, 260, 38, 222, 57], [11, 440, 42, 345, 80], [14, 560, 47, 490, 110],
  [18, 880, 56, 800, 175], [21, 1100, 62, 1000, 215], [25, 1400, 67, 1350, 270], [30, 1700, 76, 1800, 350], [40, 2700, 106, 2300, 450], [60, 4400, 160, 4400, 860], [80, 6700, 215, 7200, 1400], [110, 10_500, 300, 12_500, 2400],
];
function worth(level: number, what: 1 | 2 | 3 | 4): number {
  const above = AT_LEVEL.findIndex((row) => row[0] >= level);
  if (above <= 0) return above === 0 ? (AT_LEVEL[0][what] * Math.max(1, level)) / AT_LEVEL[0][0] : AT_LEVEL[AT_LEVEL.length - 1][what];
  const [a, b] = [AT_LEVEL[above - 1], AT_LEVEL[above]];
  return a[what] + ((b[what] - a[what]) * (level - a[0])) / (b[0] - a[0]);
}
/** Past the last level of a character, so that there is always a harder one to try. */
export const TOP_LEVEL = MAX_LEVEL + 10;
export const tripLevel = (dungeon: DungeonDef, level?: number): number => Math.max(dungeon.level, Math.min(TOP_LEVEL, Math.floor(level ?? dungeon.level) || dungeon.level));
export const foesOf = (dungeon: DungeonDef, route: HuntRoute = "normal"): string[] => (route === "horde" || route === "elite" ? dungeon[route] : dungeon.foes);
/** The other errands open once the dungeon has been cleared, or outgrown. */
export const routesOpen = (player: PlayerState, id: DungeonId): boolean => (player.progress.dungeons[id] ?? 0) > 0 || player.level >= dungeonById(id).level + 5;

/** What one dungeon pays when cleared. */
export function tripPrize(dungeon: DungeonDef, level: number, route: HuntRoute, own = level) {
  const more = worth(level, 4) / worth(dungeon.level, 4);
  const above = Math.max(0, Math.min(ABOVE_MOST, level - own));
  const extra = Math.min(3, Math.floor((level - dungeon.level) / 6));
  return {
    gold: dungeon.foes.reduce((sum, foe) => sum + (MONSTERS[foe].minGold + MONSTERS[foe].maxGold) / 2, 0) * GOLD_SHARE * more * HUNT_ROUTES[route].gold,
    /** A share of the level one is at: a harder dungeon pays a little more, an easier one as its own level does. */
    xp: xpForLevel(Math.min(level, own)) * LEVEL_SHARE * (1 + above * ABOVE_PAYS) * HUNT_ROUTES[route].xp,
    /** Plus one half of the time. */
    common: (1 + extra) * HUNT_ROUTES[route].common,
    rare: RARE_CHANCE * HUNT_ROUTES[route].rare,
    shards: level >= dungeon.level + 14 ? 3 : level >= dungeon.level + 7 ? 2 : 1,
  };
}

/** How long to stay, at most a night. The character can always be called back sooner. */
export const HUNT_HOURS = [1, 2, 4, 8];
export const MAX_HOURS = 8;
const HOUR = 3_600_000;
export const POTIONS_PER_RUN = 6;
export const RARE_CHANCE = 0.03;
/** Every dungeon cleared leaves a shard of the rare piece, and this many make a whole one. */
export const SHARDS_PER_RARE = 25;
/** A lost dungeon still pays this share of its gold and experience. */
export const DEFEAT_SHARE = 0.2;
/** What a run without the player teaches each spell of the bar. */
const RUN_TEACHES = 24;
const GOLD_SHARE = 0.35;
/** Of a level, for each dungeon cleared; and what each level above one's own adds to it. */
export const LEVEL_SHARE = 0.12;
const ABOVE_PAYS = 0.05, ABOVE_MOST = 5;
/** From this level on, so many dungeons cleared bring a Hunt Mark. Elite ones count twice. */
export const MARK_LEVEL = 20, WINS_PER_MARK = 30;
const TRIALS = 80;

const HEALTH = ["health_potion", "strong_health_potion"];
const MANA = ["mana_potion", "strong_mana_potion"];
const owned = (player: PlayerState, ids: string[]) => ids.reduce((sum, id) => sum + inventoryQty(player.inventory, id), 0);
export const healthPotionsOf = (player: PlayerState) => owned(player, HEALTH);
export const manaPotionsOf = (player: PlayerState) => owned(player, MANA);

export function dungeonUnlocked(player: PlayerState, id: DungeonId): boolean {
  const index = DUNGEONS.findIndex((entry) => entry.id === id);
  // Whoever has outgrown one does not have to go through those before it.
  return index === 0 || player.level >= DUNGEONS[index].level + 5 || (player.progress.dungeons[DUNGEONS[index - 1].id] ?? 0) > 0;
}

function playOnce(player: PlayerState, dungeon: DungeonDef, style: HuntStyle, potions: number, random: () => number, level: number, route: HuntRoute) {
  const { healBelow, dealt, taken, rest } = HUNT_STYLES[style];
  let hero: PlayerState = { ...schooled(player), hp: player.maxHp, mana: player.maxMana, dead: false, shieldTurns: 0 };
  let [health, mana, turns] = [0, 0, 0];
  for (const foe of foesOf(dungeon, route)) {
    const [atk, hp] = [2, 1].map((what) => {
      const wild = hardship(MONSTERS[foe].boss ? 0 : MONSTER_LEVEL[foe]);
      const stat = what === 1 ? MONSTERS[foe].maxHp : MONSTERS[foe].maxAtk;
      if (route === "horde" || route === "elite") return (1 / (what === 1 ? wild.hp : wild.atk)) * (worth(level, what as 1 | 2) / worth(MONSTER_LEVEL[foe], what as 1 | 2)) * HUNT_ROUTES[route].might;
      // The strong and the weak of a low dungeon come closer together as it rises.
      const own = stat / worth(dungeon.level, what as 1 | 2);
      return (worth(level, what as 1 | 2) * own ** (1 - Math.min(1, (level - dungeon.level) / 10) * 0.75)) / stat;
    });
    const fight = autoFight(hero, foe, { random, scale: atk, bulk: hp / atk, healBelow, dealt, taken, healthPotions: potions - health, manaPotions: potions - mana, healthPerPotion: ITEMS.health_potion.healHp, manaPerPotion: ITEMS.mana_potion.healMana });
    health += fight.healthPotions;
    mana += fight.manaPotions;
    turns += fight.turns;
    if (!fight.won) return { won: false, health, mana, turns };
    hero = {
      ...fight.player,
      shieldTurns: 0,
      hp: Math.min(player.maxHp, Math.ceil(fight.player.hp + (player.maxHp - fight.player.hp) * rest)),
      mana: Math.min(player.maxMana, Math.ceil(fight.player.mana + (player.maxMana - fight.player.mana) * rest)),
    };
  }
  return { won: true, health, mana, turns };
}

/** Chance of clearing the dungeon, what it costs on average and how long it takes. */
export function dungeonOdds(player: PlayerState, id: DungeonId, style: HuntStyle, trials = TRIALS, trip: Trip = {}): DungeonOdds {
  const dungeon = dungeonById(id);
  const route = trip.route ?? "normal";
  const level = tripLevel(dungeon, trip.level);
  const study = (potions: number) => {
    const random = seededRandom(1 + player.level * 977 + DUNGEONS.indexOf(dungeon) * 131 + potions);
    let [won, health, mana, turns] = [0, 0, 0, 0];
    for (let i = 0; i < trials; i += 1) {
      const run = playOnce(player, dungeon, style, potions, random, level, route);
      if (run.won) won += 1;
      health += run.health;
      mana += run.mana;
      turns += run.turns;
    }
    // Nothing is certain, one way or the other.
    return { success: Math.max(2, Math.min(98, Math.round((won / trials) * 100))), health: health / trials, mana: mana / trials, turns: turns / trials };
  };
  const supplied = study(POTIONS_PER_RUN);
  const dry = study(0);
  const minutes = Math.max(15, Math.min(30, 6 + supplied.turns * 1.2)) * HUNT_STYLES[style].pace;
  return {
    success: Math.max(supplied.success, dry.success),
    successDry: Math.min(supplied.success, dry.success),
    health: Math.round(supplied.health * 10) / 10,
    mana: Math.round(supplied.mana * 10) / 10,
    runMs: Math.round(Math.max(12, Math.min(36, minutes)) * 60_000),
  };
}

/** The highest level, up to the character's own, with good odds: where the window opens. */
export function fitLevel(player: PlayerState, id: DungeonId): number {
  const dungeon = dungeonById(id);
  for (let level = tripLevel(dungeon, player.level); level > dungeon.level; level -= 1) {
    if (dungeonOdds(player, id, "balanced", 16, { level }).success >= 75) return level;
  }
  return dungeon.level;
}

/** What a whole journey should bring, on average. The potions in the bag count: past them the odds drop. */
export function tripForecast(player: PlayerState, dungeon: DungeonDef, level: number, route: HuntRoute, hours: number, odds: DungeonOdds) {
  const prize = tripPrize(dungeon, level, route, player.level);
  const comfort = tripPrize(dungeon, tripLevel(dungeon, Math.min(level, player.level)), route);
  const help = catchUp(player);
  const runs = Math.floor((hours * HOUR) / odds.runMs);
  const lasts = Math.floor(Math.min(odds.health > 0 ? healthPotionsOf(player) / odds.health : Infinity, odds.mana > 0 ? manaPotionsOf(player) / odds.mana : Infinity));
  const supplied = Math.min(runs, lasts);
  const wins = (supplied * odds.success + (runs - supplied) * odds.successDry) / 100;
  const lost = runs - wins;
  return {
    runs, supplied, wins,
    gold: wins * prize.gold + lost * comfort.gold * DEFEAT_SHARE,
    xp: (wins * prize.xp + lost * comfort.xp * DEFEAT_SHARE) * help,
    help,
    marks: level >= MARK_LEVEL ? Math.round(wins) * HUNT_ROUTES[route].rare : 0,
    common: wins * (prize.common + 0.5),
    shards: wins * prize.shards,
    /** Chance of at least one rare piece found whole, in percent. */
    rare: (1 - (1 - prize.rare) ** wins) * 100,
    health: supplied * odds.health, mana: supplied * odds.mana,
    /** Chance of each dungeon over the whole journey, with the potions there are, and how many more would cover it all. */
    chance: runs > 0 ? Math.round((wins / runs) * 100) : 0,
    lacks: { health: Math.max(0, Math.ceil(runs * odds.health - healthPotionsOf(player))), mana: Math.max(0, Math.ceil(runs * odds.mana - manaPotionsOf(player))) },
  };
}

export function huntElapsedMs(hunt: AfkHunt, now = Date.now()): number {
  return Math.max(0, Math.min(now, hunt.endsAt) - hunt.startedAt);
}
export const huntRuns = (hunt: AfkHunt, now = Date.now()): number => Math.floor(huntElapsedMs(hunt, now) / hunt.odds.runMs);
export const huntIsOver = (hunt: AfkHunt, now = Date.now()): boolean => now >= hunt.endsAt;
export const huntRemainingMs = (hunt: AfkHunt, now = Date.now()): number => Math.max(0, hunt.endsAt - now);

export function formatHuntClock(ms: number): string {
  const total = Math.ceil(Math.max(0, ms) / 1000);
  const pad = (value: number) => value.toString().padStart(2, "0");
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  return hours > 0 ? `${hours}:${pad(minutes)}:${pad(total % 60)}` : `${minutes}:${pad(total % 60)}`;
}

export function startHunt(state: GameState, id: DungeonId, style: HuntStyle, lang: Lang, now = Date.now(), trip: Trip = {}): { ok: boolean; state: GameState; message: string } {
  const pt = lang === "pt";
  const fail = (ptMsg: string, enMsg: string) => ({ ok: false, state, message: pt ? `REGRA BLOQUEADA: ${ptMsg}` : `RULE BLOCKED: ${enMsg}` });
  const { player } = state;
  if (player.dead) return fail("Reviva antes de partir.", "Respawn before leaving.");
  if (player.run) return fail("Termine a masmorra em que você está.", "Finish the dungeon you are in.");
  if (state.hunt) return fail("Seu personagem já está em uma masmorra.", "Your character is already in a dungeon.");
  if (state.activeMonsterUid || !isCityZone(player.x, player.y)) return fail("As masmorras AFK começam em uma cidade.", "AFK dungeons start in a city.");
  if (!dungeonUnlocked(player, id)) return fail("Vença a masmorra anterior primeiro.", "Clear the dungeon before it first.");
  const dungeon = dungeonById(id);
  const route = trip.route ?? "normal";
  if (route !== "normal" && !routesOpen(player, id)) return fail("Vença esta masmorra uma vez para abrir as outras buscas.", "Clear this dungeon once to open the other errands.");
  const level = tripLevel(dungeon, trip.level);
  const hours = HUNT_HOURS.includes(trip.hours ?? MAX_HOURS) ? (trip.hours ?? MAX_HOURS) : MAX_HOURS;
  const odds = dungeonOdds(player, id, style, TRIALS, { level, route });
  const hunt: AfkHunt = {
    id: `hunt-${now}`,
    dungeon: id,
    style,
    level,
    route,
    startedAt: now,
    endsAt: now + hours * HOUR,
    seed: (now + player.level * 97 + player.xp * 13 + state.nextLogId) >>> 0,
    odds,
  };
  return {
    ok: true,
    state: { ...state, hunt, huntReport: null },
    message: pt
      ? `${state.profileName || "Seu personagem"} partiu para ${dungeon.namePt}, nível ${level}, por ${hours} hora${hours > 1 ? "s" : ""}, com ${odds.success}% de chance por masmorra. Pode fechar o jogo e voltar depois.`
      : `${state.profileName || "Your character"} left for the ${dungeon.name}, level ${level}, for ${hours} hour${hours > 1 ? "s" : ""}, with a ${odds.success}% chance per dungeon. You can close the game and come back later.`,
  };
}

/** Takes potions out of the bag, common ones first. */
function drink(player: PlayerState, ids: string[], qty: number): PlayerState {
  let { inventory } = player;
  let left = qty;
  for (const id of ids) {
    const used = Math.min(left, inventoryQty(inventory, id));
    if (used > 0) inventory = removeInventoryItem(inventory, id, used);
    left -= used;
  }
  return qty > 0 ? { ...player, inventory, gold: goldFromStacks(inventory) } : player;
}

/** Calls the character back. Only whole dungeons count; the same journey always ends the same way. */
export function claimHunt(state: GameState, lang: Lang, now = Date.now(), random?: () => number): { ok: boolean; state: GameState; message: string; report: HuntReport | null } {
  const pt = lang === "pt";
  const { hunt } = state;
  if (!hunt) return { ok: false, state, report: null, message: pt ? "Ninguém está em uma masmorra." : "Nobody is in a dungeon." };
  const dungeon = dungeonById(hunt.dungeon);
  const rng = random ?? seededRandom(hunt.seed);
  const { odds } = hunt;
  const route = hunt.route ?? "normal";
  const level = tripLevel(dungeon, hunt.level);
  const prize = tripPrize(dungeon, level, route, state.player.level);
  const help = catchUp(state.player, now);
  // Losing far above one's level pays by one's own level, or losing there would be the best trade.
  const comfort = tripPrize(dungeon, tripLevel(dungeon, Math.min(level, state.player.level)), route);
  const runs = huntRuns(hunt, now);
  const supplies = { health: healthPotionsOf(state.player), mana: manaPotionsOf(state.player) };
  let [wins, dryRuns, usedHealth, usedMana, gold, xp, common, luck] = [0, 0, 0, 0, 0, 0, 0, 0];
  let [trail, dryTrail, expected] = ["", "", 0];
  let { player } = state;
  for (let i = 0; i < runs; i += 1) {
    const supplied = supplies.health - usedHealth >= odds.health && supplies.mana - usedMana >= odds.mana;
    if (supplied) {
      usedHealth += odds.health;
      usedMana += odds.mana;
    } else dryRuns += 1;
    dryTrail += supplied ? "0" : "1";
    expected += (supplied ? odds.success : odds.successDry) / 100;
    const won = rng() * 100 < (supplied ? odds.success : odds.successDry);
    gold += won ? prize.gold : comfort.gold * DEFEAT_SHARE;
    xp += won ? prize.xp : comfort.xp * DEFEAT_SHARE;
    trail += won ? "w" : "l";
    if (won) {
      wins += 1;
      common += prize.common + (rng() < 0.5 ? 1 : 0);
      if (rng() < prize.rare) { luck += 1; trail = `${trail.slice(0, -1)}r`; }
    }
    for (let hit = 0; hit < 8; hit += 1) player = trainWeaponSkill(player, lang).player;
    for (let hit = 0; hit < 6; hit += 1) player = trainShielding(player, lang).player;
    for (const art of kit(player)) if (art) player = practise(player, art.id, RUN_TEACHES).player;
    player = trainMagic(player, player.vocation === "mage" || player.vocation === "healer" ? 60 : 15, lang).player;
  }
  const skillsUp = (Object.keys(player.skills) as (keyof PlayerState["skills"])[])
    .filter((id) => player.skills[id].level > state.player.skills[id].level)
    .map((id) => ({ id, from: state.player.skills[id].level, to: player.skills[id].level }));
  const health = Math.min(supplies.health, Math.round(usedHealth));
  const mana = Math.min(supplies.mana, Math.round(usedMana));
  player = drink(drink(player, HEALTH, health), MANA, mana);

  const { progress } = player;
  const shardsNow = (progress.shards[dungeon.rare] ?? 0) + wins * prize.shards;
  const joined = Math.floor(shardsNow / SHARDS_PER_RARE);
  const materials = { ...progress.materials };
  const give = (id: MaterialId, qty: number) => {
    if (qty > 0) materials[id] = (materials[id] ?? 0) + qty;
  };
  give(dungeon.material, common);
  give(dungeon.rare, luck + joined);
  player = {
    ...player,
    progress: {
      ...progress,
      materials,
      shards: { ...progress.shards, [dungeon.rare]: shardsNow % SHARDS_PER_RARE },
      dungeons: { ...progress.dungeons, [dungeon.id]: (progress.dungeons[dungeon.id] ?? 0) + wins },
    },
  };
  xp = Math.round(xp * help);
  const counted = (progress.afkWins ?? 0) + (level >= MARK_LEVEL ? wins * HUNT_ROUTES[route].rare : 0);
  const marks = Math.floor(counted / WINS_PER_MARK);
  player = { ...player, progress: { ...player.progress, afkWins: counted % WINS_PER_MARK, ...(marks > 0 ? { marks: { spent: 0, seals: 0, ...progress.marks, found: (progress.marks?.found ?? 0) + marks } } : {}) } };
  const finds = errand(state.player, route, level, wins, rng);
  player = giveReagents({ ...player, progress: { ...player.progress, materials: (Object.entries(finds.materials) as [MaterialId, number][]).reduce((all, [id, n]) => ({ ...all, [id]: (all[id] ?? 0) + n }), player.progress.materials) } }, finds.reagents);
  const words = namesOf(finds, lang);
  for (const id of finds.pieces) { const got = tryAddItem(player, ITEMS[id], 1, lang); if (got.taken > 0) { player = got.player; words.push(ITEMS[id][pt ? "namePt" : "name"]); } else words.push(pt ? `${ITEMS[id].namePt} (ficou para trás: mochila cheia)` : `${ITEMS[id].name} (left behind: bag full)`); }
  const paid = tryAddGold(player, Math.round(gold), lang);
  const learned = xp > 0 ? trainMastery(paid.player, xp, lang) : { player: paid.player, lines: [] };
  const rest = restFor(gainXp(learned.player, xp, lang).player, runs > 0 ? (now - hunt.startedAt) / HOUR : 0);
  const grown = rest.player;
  const report: HuntReport = {
    dungeon: dungeon.id,
    style: hunt.style,
    level,
    route,
    hours: huntElapsedMs(hunt, now) / HOUR,
    asked: Math.round((hunt.endsAt - hunt.startedAt) / HOUR),
    trail,
    runs,
    wins,
    dryRuns,
    healthPotions: health,
    manaPotions: mana,
    gold: paid.taken,
    goldLeft: paid.left,
    xp,
    levels: grown.level - state.player.level,
    common,
    rareDropped: luck,
    rareJoined: joined,
    shards: shardsNow % SHARDS_PER_RARE,
    skills: skillsUp,
    lessons: learned.lines,
    finds: words,
    diary: runs > 0 ? diaryOf(hunt.seed, foesOf(dungeon, route), wins / runs, lang) : "",
    helped: Math.round((help - 1) * 100),
    marks,
    rested: rest.gained,
    chance: odds.success,
    chanceDry: odds.successDry,
    expected,
    dryTrail,
    needs: { health: Math.ceil(Math.floor((hunt.endsAt - hunt.startedAt) / odds.runMs) * odds.health), mana: Math.ceil(Math.floor((hunt.endsAt - hunt.startedAt) / odds.runMs) * odds.mana) },
    own: state.player.level,
    xpShare: xp / Math.max(1, state.player.nextXp),
  };
  return { ok: true, state: { ...state, player: grown, hunt: null, huntReport: report }, report, message: spokenReport(report, lang) };
}

/** Short, to be read aloud; the window shows the rest. */
export function spokenReport(report: HuntReport, lang: Lang): string {
  const pt = lang === "pt";
  const dungeon = dungeonById(report.dungeon);
  if (report.runs === 0) return pt ? "Seu personagem voltou antes de terminar a primeira masmorra, sem gastar nada." : "Your character came back before finishing the first dungeon, and used nothing.";
  const rare = report.rareDropped + report.rareJoined;
  const names = MATERIALS[dungeon.rare];
  return pt
    ? `${dungeon.namePt}: venceu ${report.wins} de ${report.runs}. Trouxe ${report.gold} de ouro${rare > 0 ? ` e ${rare} ${names.namePt}` : ""}.`
    : `${dungeon.name}: cleared ${report.wins} of ${report.runs}. Brought ${report.gold} gold${rare > 0 ? ` and ${rare} ${names.name}` : ""}.`;
}
