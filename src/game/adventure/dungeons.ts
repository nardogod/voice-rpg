import { autoFight } from "../combat/autoFight";
import { tryAddGold } from "../player/capacity";
import { goldFromStacks } from "../player/coins";
import { ITEMS, MONSTERS } from "../content/data";
import { seededRandom } from "../player/death";
import { getZoneAt, inventoryQty, removeInventoryItem } from "../helpers";
import { MATERIALS } from "../player/progress";
import { trainMagic, trainShielding, trainWeaponSkill } from "../player/skills";
import { gainXp } from "./story";
import type { AfkHunt, DungeonId, DungeonOdds, GameState, HuntReport, HuntStyle, Lang, MaterialId, PlayerState } from "../types";

/**
 * The AFK dungeons. The character goes alone while the player is away and repeats the dungeon until
 * called back. The odds come from playing the dungeon many times with the real combat rules, so
 * level, gear, spells and potions all count. Playing yourself is far faster for levels, gold and
 * common materials; the rare piece of each dungeon only drops here.
 */
export interface DungeonDef {
  id: DungeonId;
  name: string;
  namePt: string;
  /** Level at which the odds become good. */
  level: number;
  /** Met one after the other; the last one is the chief. */
  foes: string[];
  material: MaterialId;
  rare: MaterialId;
  /** Place on the mission map, in percent. */
  at: [x: number, y: number];
}

export const DUNGEONS: DungeonDef[] = [
  { id: "den", name: "Wolf Den", namePt: "Toca dos Lobos", level: 3, foes: ["wolf", "goblin", "wolf", "bear"], material: "hide", rare: "fang", at: [17, 82] },
  { id: "mine", name: "Lost Mine", namePt: "Mina Perdida", level: 5, foes: ["rotworm", "dwarf", "dwarf", "dwarf_soldier"], material: "ore", rare: "core", at: [48, 70] },
  { id: "tomb", name: "Forgotten Tomb", namePt: "Tumba Esquecida", level: 7, foes: ["skeleton", "ghoul", "skeleton", "ghoul"], material: "silk", rare: "ash", at: [82, 78] },
  { id: "warcamp", name: "War Camp", namePt: "Acampamento de Guerra", level: 9, foes: ["orc_spearman", "orc", "orc_shaman", "orc_berserker"], material: "tusk", rare: "rune", at: [77, 44] },
  { id: "nest", name: "Widow's Nest", namePt: "Ninho da Viúva", level: 11, foes: ["giant_spider", "minotaur", "giant_spider", "cyclops"], material: "silk", rare: "eye", at: [40, 40] },
  { id: "abyss", name: "Dragon Abyss", namePt: "Abismo do Dragão", level: 14, foes: ["cyclops", "orc_berserker", "necromancer", "dragon"], material: "tusk", rare: "scale", at: [58, 13] },
];
export const dungeonById = (id: DungeonId): DungeonDef => DUNGEONS.find((entry) => entry.id === id)!;

export const HUNT_STYLES: Record<HuntStyle, { pt: string; en: string; hintPt: string; hintEn: string; healBelow: number; dealt: number; taken: number; rest: number; pace: number }> = {
  aggressive: { pt: "Agressivo", en: "Aggressive", hintPt: "Mais rápido e mais arriscado", hintEn: "Faster and riskier", healBelow: 0.3, dealt: 1.15, taken: 1.25, rest: 0.2, pace: 0.8 },
  balanced: { pt: "Balanceado", en: "Balanced", hintPt: "Meio-termo", hintEn: "Middle ground", healBelow: 0.5, dealt: 1, taken: 1, rest: 0.35, pace: 1 },
  defensive: { pt: "Defensivo", en: "Defensive", hintPt: "Mais seguro e mais lento", hintEn: "Safer and slower", healBelow: 0.65, dealt: 0.9, taken: 0.8, rest: 0.55, pace: 1.3 },
};

/** The character comes home by itself after this long: a night, not a week. */
export const MAX_HOURS = 8;
const HOUR = 3_600_000;
export const POTIONS_PER_RUN = 6;
export const RARE_CHANCE = 0.03;
/** Every dungeon cleared leaves a shard of the rare piece, and this many make a whole one. */
export const SHARDS_PER_RARE = 25;
/** A lost dungeon still pays this share of its gold and experience. */
export const DEFEAT_SHARE = 0.2;
const GOLD_SHARE = 0.35;
const XP_SHARE = 0.05;
const TRIALS = 80;

const HEALTH = ["health_potion", "strong_health_potion"];
const MANA = ["mana_potion", "strong_mana_potion"];
const owned = (player: PlayerState, ids: string[]) => ids.reduce((sum, id) => sum + inventoryQty(player.inventory, id), 0);
export const healthPotionsOf = (player: PlayerState) => owned(player, HEALTH);
export const manaPotionsOf = (player: PlayerState) => owned(player, MANA);

export function dungeonUnlocked(player: PlayerState, id: DungeonId): boolean {
  const index = DUNGEONS.findIndex((entry) => entry.id === id);
  return index === 0 || (player.progress.dungeons[DUNGEONS[index - 1].id] ?? 0) > 0;
}

function playOnce(player: PlayerState, dungeon: DungeonDef, style: HuntStyle, potions: number, random: () => number) {
  const { healBelow, dealt, taken, rest } = HUNT_STYLES[style];
  let hero: PlayerState = { ...player, hp: player.maxHp, mana: player.maxMana, dead: false, shieldTurns: 0 };
  let [health, mana, turns] = [0, 0, 0];
  for (const foe of dungeon.foes) {
    const fight = autoFight(hero, foe, { random, healBelow, dealt, taken, healthPotions: potions - health, manaPotions: potions - mana, healthPerPotion: ITEMS.health_potion.healHp, manaPerPotion: ITEMS.mana_potion.healMana });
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
export function dungeonOdds(player: PlayerState, id: DungeonId, style: HuntStyle, trials = TRIALS): DungeonOdds {
  const dungeon = dungeonById(id);
  const study = (potions: number) => {
    const random = seededRandom(1 + player.level * 977 + DUNGEONS.indexOf(dungeon) * 131 + potions);
    let [won, health, mana, turns] = [0, 0, 0, 0];
    for (let i = 0; i < trials; i += 1) {
      const run = playOnce(player, dungeon, style, potions, random);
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

export function startHunt(state: GameState, id: DungeonId, style: HuntStyle, lang: Lang, now = Date.now()): { ok: boolean; state: GameState; message: string } {
  const pt = lang === "pt";
  const fail = (ptMsg: string, enMsg: string) => ({ ok: false, state, message: pt ? `REGRA BLOQUEADA: ${ptMsg}` : `RULE BLOCKED: ${enMsg}` });
  const { player } = state;
  if (player.dead) return fail("Reviva antes de partir.", "Respawn before leaving.");
  if (player.run) return fail("Termine a masmorra em que você está.", "Finish the dungeon you are in.");
  if (state.hunt) return fail("Seu personagem já está em uma masmorra.", "Your character is already in a dungeon.");
  if (state.activeMonsterUid || getZoneAt(player.x, player.y) !== "village") return fail("As masmorras AFK começam na Vila Segura.", "AFK dungeons start in the Safe Village.");
  if (!dungeonUnlocked(player, id)) return fail("Vença a masmorra anterior primeiro.", "Clear the dungeon before it first.");
  const dungeon = dungeonById(id);
  const odds = dungeonOdds(player, id, style);
  const hunt: AfkHunt = {
    id: `hunt-${now}`,
    dungeon: id,
    style,
    startedAt: now,
    endsAt: now + MAX_HOURS * HOUR,
    seed: (now + player.level * 97 + player.xp * 13 + state.nextLogId) >>> 0,
    odds,
  };
  return {
    ok: true,
    state: { ...state, hunt, huntReport: null },
    message: pt
      ? `${state.profileName || "Seu personagem"} partiu para ${dungeon.namePt}, com ${odds.success}% de chance por masmorra. Pode fechar o jogo e voltar depois.`
      : `${state.profileName || "Your character"} left for the ${dungeon.name}, with a ${odds.success}% chance per dungeon. You can close the game and come back later.`,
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
  const goldOf = dungeon.foes.reduce((sum, foe) => sum + (MONSTERS[foe].minGold + MONSTERS[foe].maxGold) / 2, 0) * GOLD_SHARE;
  const xpOf = dungeon.foes.reduce((sum, foe) => sum + MONSTERS[foe].xp, 0) * XP_SHARE;
  const runs = huntRuns(hunt, now);
  const supplies = { health: healthPotionsOf(state.player), mana: manaPotionsOf(state.player) };
  let [wins, dryRuns, usedHealth, usedMana, gold, xp, common, luck] = [0, 0, 0, 0, 0, 0, 0, 0];
  let { player } = state;
  for (let i = 0; i < runs; i += 1) {
    const supplied = supplies.health - usedHealth >= odds.health && supplies.mana - usedMana >= odds.mana;
    if (supplied) {
      usedHealth += odds.health;
      usedMana += odds.mana;
    } else dryRuns += 1;
    const won = rng() * 100 < (supplied ? odds.success : odds.successDry);
    const share = won ? 1 : DEFEAT_SHARE;
    gold += goldOf * share;
    xp += xpOf * share;
    if (won) {
      wins += 1;
      common += 1 + (rng() < 0.5 ? 1 : 0);
      if (rng() < RARE_CHANCE) luck += 1;
    }
    for (let hit = 0; hit < 8; hit += 1) player = trainWeaponSkill(player, lang).player;
    for (let hit = 0; hit < 6; hit += 1) player = trainShielding(player, lang).player;
    player = trainMagic(player, player.vocation === "mage" || player.vocation === "healer" ? 60 : 15, lang).player;
  }
  const skillsUp = (Object.keys(player.skills) as (keyof PlayerState["skills"])[])
    .filter((id) => player.skills[id].level > state.player.skills[id].level)
    .map((id) => ({ id, from: state.player.skills[id].level, to: player.skills[id].level }));
  const health = Math.min(supplies.health, Math.round(usedHealth));
  const mana = Math.min(supplies.mana, Math.round(usedMana));
  player = drink(drink(player, HEALTH, health), MANA, mana);

  const { progress } = player;
  const shardsNow = (progress.shards[dungeon.rare] ?? 0) + wins;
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
  const paid = tryAddGold(player, Math.round(gold), lang);
  const grown = gainXp(paid.player, Math.round(xp), lang).player;
  const report: HuntReport = {
    dungeon: dungeon.id,
    style: hunt.style,
    hours: huntElapsedMs(hunt, now) / HOUR,
    runs,
    wins,
    dryRuns,
    healthPotions: health,
    manaPotions: mana,
    gold: paid.taken,
    goldLeft: paid.left,
    xp: Math.round(xp),
    levels: grown.level - state.player.level,
    common,
    rareDropped: luck,
    rareJoined: joined,
    shards: shardsNow % SHARDS_PER_RARE,
    skills: skillsUp,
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
