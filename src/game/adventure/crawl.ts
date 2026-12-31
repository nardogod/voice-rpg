import { MAX_LEVEL } from "../content/config";
import { celebrate } from "../battle/wonders";
import { fighting } from "../battle/state";
import { RARE, crawlLuck, fullHealth, payOf } from "../combat/might";
import { GRADE_LEVELS, bestGrade, openGrade, parMs, richer, rulesOf, SWIFT, type RuleId } from "./grades";
import { tryAddGold, tryAddItem } from "../player/capacity";
import { DEPTHS, type DepthId } from "../content/depths";
import { REGIONS, mouthOf } from "../content/atlas";
import { ITEMS, MONSTERS } from "../content/data";
import { rollDrops } from "../content/drops";
import { spawnGravestone } from "../player/gravestone";
import { gearFits } from "../combat/weapons";
import { isWalkable, removeInventoryItem } from "../helpers";
import { MATERIALS, MATERIAL_CHANCE, MATERIAL_DROPS } from "../player/progress";
import type { DeathDrop, GameState, ItemDef, Lang, MapMonster, MaterialId, PlayerState } from "../types";
import { TILE_GRID, WORLD_H, at, spawn, type Spawn } from "../content/world";
import { KEEPS, type KeepId } from "../content/keeps";

/**
 * Dungeons people walk through themselves. A key opens the door, the door shuts behind them, the
 * boss waits behind bars until enough of the dungeon is beaten and everything found waits in the
 * chest at the end. Beating all of it turns the chest to gold. Leaving earlier means leaving with
 * nothing.
 */
export type CrawlId = "belfry" | "maze" | DepthId;
export interface CrawlDef {
  id: CrawlId;
  names: Record<Lang, string>;
  level: number;
  /** How many may go in together. */
  people: number;
  keyId: string;
  door: { x: number; y: number };
  /** Where people stand when they come out. */
  outside: { x: number; y: number };
  inside: { x: number; y: number };
  rooms: number;
  /** The column of the bars before the boss. */
  gate: number;
  /** Two of the guards are champions, each holding a wing. */
  champions: string[];
  /** The boss is the last one. */
  spawns: Spawn[];
  /** Everybody but the boss has this many times its usual health. */
  tough: number;
  /** How much each guard weighs in the hundred. The boss is not part of it. */
  worth: Record<string, number>;
  /** Percent that opens the boss chamber. */
  opensAt: number;
  chest: { gold: readonly [number, number]; materials: Partial<Record<MaterialId, number>>; loot: Record<string, number> };
  /** What is worth finding here. At a hundred percent the chest may hold one of its blades. */
  gear: string[];
  hint: Record<Lang, string>;
  /** Something only this dungeon hides, now and then, in a golden chest. */
  treasure?: string;
}

/** One stands to the north of these doors. */
const before = (door: { x: number; y: number }) => ({ x: door.x, y: door.y - 1 });

const WEIGHT = [10, 12, 15];
/** Who lives in a dungeon and where: the halls come from keeps.ts, the kinds from here. */
function garrison(id: KeepId, foes: [string, string, string], lord: string): Pick<CrawlDef, "spawns" | "worth" | "champions" | "inside" | "rooms" | "gate"> {
  const { posts, rooms, inside, gate } = KEEPS[id];
  const many = new Map<number, number>();
  const [worth, champions]: [Record<string, number>, string[]] = [{}, []];
  const spawns = posts.map(({ x, y, kind, room }) => {
    const n = many.get(room) ?? 0;
    many.set(room, n + 1);
    const uid = `crawl_${room + 1}${"abcd"[n]}`;
    if (kind === "champion") champions.push(uid);
    if (kind !== "boss") worth[uid] = kind === "champion" ? 26 : WEIGHT[kind];
    return spawn(uid, kind === "boss" ? lord : foes[kind === "champion" ? 2 : kind], `${id}_keep`, x, y);
  });
  return { spawns, worth, champions, inside: at(`${id}_keep`, inside.x, inside.y), rooms: rooms.length, gate: at(`${id}_keep`, gate, 0).x };
}

export const CRAWLS = {
  belfry: {
    id: "belfry",
    names: { pt: "Cripta do Sineiro", en: "The Ringer's Crypt" },
    level: 8,
    people: 1,
    keyId: "ringer_key",
    door: at("crypt", 2, 11),
    outside: before(at("crypt", 2, 11)),
    tough: 1,
    ...garrison("belfry", ["skeleton", "ghoul", "living_lantern"], "bell_ringer"),
    opensAt: 80,
    chest: { gold: [420, 570], materials: { silk: 6, ore: 6 }, loot: { strong_health_potion: 4, strong_mana_potion: 2 } },
    gear: ["orc_helmet", "orc_boots", "orc_legs", "stalker_hood", "stalker_boots", "stalker_legs", "silk_hat", "silk_boots", "silk_legs"],
    hint: { pt: "Precisa da Chave do Sineiro, que cai dos mortos desta cripta. Usada na bolsa, ela traz você direto para cá.", en: "It takes the Ringer's Key, which the dead of this crypt drop. Used from the bag, it brings you straight here." },
  },
  maze: {
    id: "maze",
    names: { pt: "Labirinto Enterrado", en: "The Buried Maze" },
    level: 12,
    people: 4,
    keyId: "maze_key",
    door: at("desert", 16, 5),
    outside: before(at("desert", 16, 5)),
    tough: 2.2,
    ...garrison("maze", ["minotaur", "bandaged_king", "cyclops"], "architect"),
    opensAt: 80,
    chest: { gold: [2400, 3300], materials: { tusk: 15, ore: 15, crest: 2, dust: 5 }, loot: { strong_health_potion: 8, strong_mana_potion: 8 } },
    gear: ["orc_armor", "orc_legs", "stalker_coat", "stalker_legs", "silk_robe", "silk_legs", "lord_mace", "lord_sword", "lord_wand", "lord_rod", "lord_bow", "lord_dagger"],
    hint: { pt: "Precisa da Chave do Labirinto, que cai dos monstros deste deserto. Usada na bolsa, ela traz você direto para cá.", en: "It takes the Maze Key, which the monsters of this desert drop. Used from the bag, it brings you straight here." },
  },
} as unknown as Record<CrawlId, CrawlDef>;
const FITS_CHEST = new Set(["weapon", "armor", "helmet", "legs", "boots", "shield"]);
for (const depth of DEPTHS) {
  const door = mouthOf(depth);
  const zone = depth.names;
  const [low, high] = depth.chest.levels;
  const near = REGIONS.find(({ id }) => id === depth.door.place)!;
  let gear: string[] | null = null;
  CRAWLS[depth.id] = {
    id: depth.id, names: zone, level: depth.level, people: depth.people, keyId: `${depth.id}_key`, door, outside: before(door),
    tough: depth.people > 1 ? 2.2 : 1,
    ...garrison(depth.id, depth.foes, depth.lord.id),
    opensAt: 80,
    chest: { ...depth.chest, gold: [Math.round(depth.chest.gold[0] * 1.5), Math.round(depth.chest.gold[1] * 1.5)], materials: Object.fromEntries(Object.entries(depth.chest.materials).map(([id, qty]) => [id, Math.ceil(qty * 1.5)])), loot: Object.fromEntries(Object.entries(depth.chest.loot).map(([id, qty]) => [id, qty * 2])) },
    // Asked for later: the items may not be there yet while this file is read.
    get gear() { return (gear ??= Object.values(ITEMS).filter((item) => FITS_CHEST.has(item.kind) && !item.id.startsWith("wayfarer") && (item.minLevel ?? 0) >= low && (item.minLevel ?? 0) <= high).map(({ id }) => id)); },
    hint: {
      pt: `Precisa de: ${depth.key.names[0]}. Cai dos monstros de ${near.namePt} e arredores. Usada na bolsa, traz você direto para cá.`,
      en: `It takes the ${depth.key.names[1]}, which the monsters of ${near.name} and nearby drop. Used from the bag, it brings you straight here.`,
    },
    treasure: depth.treasure.id,
  };
}
export const CRAWL_LIST = Object.values(CRAWLS).sort((a, b) => a.level - b.level);
/** How often a golden chest hides the treasure of its dungeon. */
export const TREASURE_CHANCE = 0.1;
/** And how often it holds a blade or a staff worth of its level. Each grade adds to both. */
export const BLADE_CHANCE = 0.05;
export const CRAWL = CRAWLS.belfry;
export const defOf = (player: PlayerState): CrawlDef => CRAWLS[player.run?.crawl ?? "belfry"];
/** The dungeon whose door is beside the player. */
export const doorBeside = (player: PlayerState): CrawlDef | null => CRAWL_LIST.find(({ door }) => Math.abs(player.x - door.x) + Math.abs(player.y - door.y) === 1) ?? null;
/** Groups run apart: the same monster has another name in each run. */
export const baseUid = (uid: string): string => uid.split("#")[0];
const bossOf = (def: CrawlDef): string => def.spawns[def.spawns.length - 1].uid;
/** At a hundred percent: more of everything, and gear. */
export const GOLDEN = { gold: 1.6, materials: 2 };
/** How long the door waits, so that a wrong command does not cost a key. */
export const DOOR_MS = 10_000;
/** A party gets longer: the others may come from anywhere. */
export const doorMs = (def: CrawlDef): number => (def.people > 1 ? 25_000 : DOOR_MS);
/** The dungeon a key belongs to. */
export const dungeonOf = (itemId: string): CrawlDef | null => CRAWL_LIST.find(({ keyId }) => keyId === itemId) ?? null;
/** The hall of a dungeon one stands in, or the nearest one. */
function roomOf(def: CrawlDef, x: number, y: number): number {
  const corner = at(`${def.id}_keep`, 0, 0);
  const far = KEEPS[def.id].rooms.map((room) => Math.hypot(Math.max(0, Math.abs(x - corner.x - room.x) - room.rx), Math.max(0, Math.abs(y - corner.y - room.y) - room.ry)));
  return far.indexOf(Math.min(...far));
}
export const isCrawlMonster = (uid: string): boolean => uid.startsWith("crawl_");
export const secondsLeft = (player: PlayerState, now: number): number => (player.run && !player.run.sealed ? Math.max(0, Math.ceil((player.run.enteredAt + doorMs(defOf(player)) - now) / 1000)) : 0);
export const monstersLeft = (player: PlayerState, room = roomOf(defOf(player), player.x, player.y)): number => (player.run?.alive ?? []).filter((uid) => uid.startsWith(`crawl_${room + 1}`)).length;
export const isCleared = (player: PlayerState): boolean => player.run !== undefined && !player.run.alive.some((uid) => baseUid(uid) === bossOf(defOf(player)));
/** How much of the dungeon is beaten, from 0 to 100. */
export function beaten(player: PlayerState): number {
  if (!player.run) return 0;
  const def = defOf(player);
  const alive = new Set(player.run.alive.map(baseUid));
  const all = Object.entries(def.worth);
  const sum = (list: [string, number][]) => list.reduce((total, [, weight]) => total + weight, 0);
  return Math.floor((sum(all.filter(([uid]) => !alive.has(uid))) / sum(all)) * 100);
}
export const roomNumber = (player: PlayerState): number => roomOf(defOf(player), player.x, player.y) + 1;
export const keysOf = (player: PlayerState, def: CrawlDef = CRAWL): number => player.inventory.find((entry) => entry.item.id === def.keyId)?.qty ?? 0;
export const besideDoor = (player: PlayerState): boolean => doorBeside(player) !== null;

/** Only the boss chamber is barred: it opens once enough is beaten, and shuts while the boss stands. */
export function gateIsOpen(player: PlayerState, x: number): boolean {
  if (!player.run) return false;
  const def = defOf(player);
  return x === def.gate && beaten(player) >= def.opensAt && (player.x <= def.gate || isCleared(player));
}

/** What stops a player at a tile of the dungeon, or null when nothing does. */
export function crawlBarrier(player: PlayerState, x: number, y: number, lang: Lang): string | null {
  const pt = lang === "pt";
  const tile = TILE_GRID[y]?.[x];
  if (tile === "crawl_door" && y < WORLD_H) {
    const def = CRAWL_LIST.find(({ door }) => door.x === x && door.y === y)!;
    const who = def.people === 1 ? (pt ? "uma pessoa" : "one person") : pt ? `até ${def.people} pessoas` : `up to ${def.people} people`;
    const sign = pt ? `${def.names.pt}. Nível recomendado: ${def.level}, para ${who}, com equipamento da oficina.` : `${def.names.en}. Recommended level: ${def.level}, for ${who}, in workshop gear.`;
    return keysOf(player, def) > 0 ? `${sign} ${pt ? 'Diga "entrar" para usar a sua chave.' : 'Say "enter" to use your key.'}` : `${sign} ${def.hint[lang]}`;
  }
  if (tile === "crawl_door") return pt ? "A porta de entrada está trancada. Só o baú, no fim, abre a saída." : "The front door is locked. Only the chest at the end opens the way out.";
  if (tile === "crawl_gate") {
    const def = defOf(player);
    if (player.x > def.gate) return pt ? "A sala do chefe está fechada. Vença o chefe." : "The boss chamber is shut. Defeat the boss.";
    return pt ? `A sala do chefe abre com ${def.opensAt}% da masmorra vencida. Você está em ${beaten(player)}%.` : `The boss chamber opens at ${def.opensAt}% of the dungeon. You are at ${beaten(player)}%.`;
  }
  if (tile === "chest") return pt ? "O baú está trancado. Vença o chefe." : "The chest is locked. Defeat the boss.";
  return null;
}

type Result = { ok: boolean; state: GameState; message: string };

/** Back in the crypt, on a free tile by the door, with the dungeon gone. */
function outside(state: GameState): GameState {
  const way = outsideOf(state.player);
  const { run: _run, ...player } = state.player;
  const monsters = state.monsters.filter((monster) => !isCrawlMonster(monster.uid));
  const free = (x: number, y: number) => isWalkable(TILE_GRID[y][x]) && !monsters.some((monster) => monster.x === x && monster.y === y);
  const { x, y } = way;
  const [sx, sy] = [[0, 0], [-1, 0], [1, 0], [2, 0], [0, -1]].map(([dx, dy]) => [x + dx, y + dy]).find(([tx, ty]) => free(tx, ty)) ?? [x, y];
  return { ...state, player: { ...player, x: sx, y: sy, facing: "north" }, monsters, activeMonsterUid: null, combatTurn: null };
}

/** For whoever dies inside or is taken away: only the dungeon goes, and the body stays by the door. */
export const dropRun = (state: GameState): GameState => (state.player.run ? outside(state) : state);
export const outsideOf = (player: PlayerState): { x: number; y: number } => player.run?.from ?? defOf(player).outside;

/** What a friend's open door looks like from outside: whoever stands near may follow for free. */
export interface OpenDoor { crawl: CrawlId; runId: string; openedAt: number; hostName: string; grade?: number; rules?: RuleId[] }

export function enterCrawl(state: GameState, lang: Lang, now = Date.now(), runId?: string, open?: OpenDoor | null, keyId?: string, asked?: number): Result {
  const pt = lang === "pt";
  const { player } = state;
  const no = (ptText: string, enText: string): Result => ({ ok: false, state, message: pt ? `REGRA BLOQUEADA: ${ptText}` : `RULE BLOCKED: ${enText}` });
  if (player.dead || player.run) return no("Você já está em uma masmorra.", "You are already in a dungeon.");
  const beside = doorBeside(player);
  // A key opens its dungeon from anywhere, and a friend's open door calls the party from anywhere.
  const called = !keyId && !beside && open && now < open.openedAt + doorMs(CRAWLS[open.crawl]) ? CRAWLS[open.crawl] : null;
  const def = keyId ? dungeonOf(keyId) : beside ?? called;
  if (def && def !== beside && fighting(state)) return no("Termine a luta antes de viajar para a masmorra.", "Finish the fight before going to the dungeon.");
  if (!def) return no("Não há entrada de masmorra ao seu lado.", "There is no dungeon door next to you.");
  const follows = open && open.crawl === def.id && now < open.openedAt + doorMs(def) ? open : null;
  if (!follows && keysOf(player, def) === 0) return { ok: false, state, message: crawlBarrier(player, def.door.x, def.door.y, lang)! };
  const most = openGrade(player, def.id, def.level);
  if (!follows && (asked ?? 0) > most) return no(`O grau ${asked} ainda está fechado aqui. O maior aberto é o ${most}.`, `Grade ${asked} is still shut here. The highest open is ${most}.`);
  const grade = follows ? follows.grade ?? 0 : Math.max(0, Math.floor(asked ?? 0));
  const rules = follows ? follows.rules ?? [] : rulesOf(def.id, grade, now);
  const group = def.people > 1 ? (follows?.runId ?? runId) : undefined;
  const mark = group ? `#${group}` : "";
  const boss = bossOf(def);
  const monsters: MapMonster[] = def.spawns.map((entry) => {
    const more = { ...(grade > 0 ? { grown: grade * GRADE_LEVELS } : {}), ...(def.champions.includes(entry.uid) || (rules.includes("crown") && entry.uid !== boss && entry.uid.endsWith("c")) ? { rare: true } : {}) };
    const maxHp = Math.round(fullHealth({ templateId: entry.templateId, ...more }) * (entry.uid === boss ? 1 : def.tough));
    return { ...entry, ...more, uid: entry.uid + mark, hp: maxHp, maxHp };
  });
  const seconds = Math.ceil(((follows?.openedAt ?? now) + doorMs(def) - now) / 1000);
  return {
    ok: true,
    state: {
      ...state,
      player: {
        ...player,
        ...def.inside,
        facing: "east",
        inventory: follows ? player.inventory : removeInventoryItem(player.inventory, def.keyId, 1),
        picking: undefined,
        run: { crawl: def.id, ...(grade > 0 ? { grade, rules } : {}), ...(group ? { group } : {}), ...(follows ? { guest: true } : {}), ...(def === beside ? {} : { from: { x: player.x, y: player.y } }), enteredAt: follows?.openedAt ?? now, sealed: false, alive: monsters.map((monster) => monster.uid), gold: 0, loot: {}, materials: {} },
      },
      monsters: [...state.monsters.filter((monster) => !isCrawlMonster(monster.uid)), ...monsters],
    },
    message: pt
      ? `${def.names.pt}${grade > 0 ? `, grau ${grade}` : ""}, nível recomendado ${def.level + grade * GRADE_LEVELS}. A porta fecha em ${seconds} segundos${def.people > 1 && !follows ? ": o seu grupo pode entrar de onde estiver" : ""}. Para desistir agora, volte pela entrada, a oeste.`
      : `${def.names.en}${grade > 0 ? `, grade ${grade}` : ""}, recommended level ${def.level + grade * GRADE_LEVELS}. The door shuts in ${seconds} seconds${def.people > 1 && !follows ? ": your party may follow from anywhere" : ""}. To change your mind, go back west.`,
  };
}

export function sealCrawl(state: GameState, lang: Lang, now = Date.now()): Result {
  const { run } = state.player;
  if (!run || run.sealed || now < run.enteredAt + doorMs(defOf(state.player))) return { ok: false, state, message: "" };
  return {
    ok: true,
    state: { ...state, player: { ...state.player, run: { ...run, sealed: true } } },
    message: lang === "pt" ? "A porta se fechou. Agora, só vencendo o chefe." : "The door has shut. Now the only way is through the boss.",
  };
}

/** Walking back out before the door shuts. */
export function leaveInTime(state: GameState, lang: Lang, now = Date.now()): Result | null {
  const { run } = state.player;
  if (!run || run.sealed || now >= run.enteredAt + doorMs(defOf(state.player))) return null;
  const out = outside(state);
  if (run.guest) return { ok: true, state: out, message: lang === "pt" ? "Você saiu a tempo." : "You left in time." };
  const key = tryAddItem(out.player, ITEMS[defOf(state.player).keyId], 1, lang);
  return { ok: true, state: { ...out, player: key.player }, message: lang === "pt" ? "Você saiu a tempo e ficou com a chave." : "You left in time and kept the key." };
}

export function quitCrawl(state: GameState, lang: Lang): Result {
  const pt = lang === "pt";
  if (!state.player.run) return { ok: false, state, message: pt ? "Você não está em uma masmorra." : "You are not in a dungeon." };
  if (isCleared(state.player) && !state.player.run.group) return openChest(state, lang);
  if (fighting(state)) return { ok: false, state, message: pt ? "REGRA BLOQUEADA: Não dá para desistir no meio da luta." : "RULE BLOCKED: You cannot give up in the middle of a fight." };
  const inTime = leaveInTime(state, lang);
  if (inTime) return inTime;
  return { ok: true, state: outside(state), message: pt ? "Você desistiu. A chave e tudo o que estava no baú ficaram para trás." : "You gave up. The key and everything in the chest stay behind." };
}

/** Counts a fallen monster and puts what it carried in the chest. */
/** What a monster of a group run carried. Everybody works it out alike, from the name of the run. */
export function groupDrops(monster: MapMonster): { gold: number; items: ItemDef[] } {
  const tpl = MONSTERS[monster.templateId];
  const random = seededFor(monster.uid);
  return { gold: Math.round((tpl.minGold + Math.floor(random() * (tpl.maxGold - tpl.minGold + 1))) * payOf(monster)), items: rollDrops(monster.templateId, crawlLuck(monster) * (monster.rare ? RARE.luck : 1), random).flatMap(({ itemId, qty }) => Array.from({ length: qty }, () => ITEMS[itemId])) };
}

export function seededFor(text: string): () => number {
  let state = 2166136261;
  for (const letter of text) state = Math.imul(state ^ letter.charCodeAt(0), 16777619) >>> 0;
  return () => {
    state = (Math.imul(state ^ (state >>> 15), 2246822507) + 0x9e3779b9) >>> 0;
    return ((state ^ (state >>> 13)) >>> 0) / 4294967296;
  };
}

export function recordCrawlKill(player: PlayerState, monster: MapMonster, gold: number, items: ItemDef[], lang: Lang, at = Date.now()): { player: PlayerState; lines: string[] } {
  const run = player.run!;
  const pt = lang === "pt";
  const loot = { ...run.loot };
  for (const item of items) loot[item.id] = (loot[item.id] ?? 0) + 1;
  const [material, qty] = MATERIAL_DROPS[monster.templateId];
  const next: PlayerState = {
    ...player,
    run: { ...run, gold: run.gold + gold, loot, materials: MONSTERS[monster.templateId].boss || seededFor(`${monster.uid}:stuff`)() < MATERIAL_CHANCE ? { ...run.materials, [material]: (run.materials[material] ?? 0) + qty } : run.materials, alive: run.alive.filter((uid) => uid !== monster.uid), ...(baseUid(monster.uid) === bossOf(defOf(player)) ? { wonAt: at } : {}) },
  };
  const lines = items.map((item) => (pt ? `${item.namePt} foi para o baú.` : `${item.name} went to the chest.`));
  const [before, now] = [beaten(player), beaten(next)];
  const { opensAt } = defOf(player);
  if (baseUid(monster.uid) === bossOf(defOf(player))) {
    lines.push(pt ? "O chefe caiu. Vá até o baú, a leste, para levar tudo e sair." : "The boss is down. Walk to the chest at the far end, in the east, to take everything and leave.");
    if (now < 100) lines.push(pt ? `Você venceu ${now}% da masmorra: volte e termine o resto se quiser o baú dourado.` : `You have beaten ${now}% of the dungeon: go back and finish it for the golden chest.`);
  } else if (now >= 100) lines.push(pt ? "Masmorra 100%! O baú virou ouro." : "Dungeon at 100%! The chest has turned to gold.");
  else if (before < opensAt && now >= opensAt) lines.push(pt ? `${now}% da masmorra: a sala do chefe abriu, a leste. Com 100%, o baú fica dourado.` : `${now}% of the dungeon: the boss chamber is open, to the east. At 100% the chest turns to gold.`);
  else lines.push(pt ? `Masmorra: ${now}%.` : `Dungeon: ${now}%.`);
  return { player: next, lines };
}

/** Won before the time ran out. */
export const inTime = ({ run }: PlayerState, part = 1): boolean => run?.wonAt !== undefined && run.wonAt - run.enteredAt - doorMs(CRAWLS[run.crawl]) <= parMs(CRAWLS[run.crawl].people) * part;
/** Past the usual grade, the pieces are for the level its monsters have there. */
export function gearAt(def: CrawlDef, grade = 0): string[] {
  if (grade <= 0) return def.gear;
  const top = Math.min(MAX_LEVEL, def.level + grade * GRADE_LEVELS);
  const found = Object.values(ITEMS).filter((item) => FITS_CHEST.has(item.kind) && !item.id.startsWith("wayfarer") && (item.minLevel ?? 0) >= top - 4 && (item.minLevel ?? 0) <= top).map(({ id }) => id);
  return found.length > 0 ? found : def.gear;
}
/** The plain gear a golden chest always holds: what one wore some levels ago, worth keeping for a friend or the anvil. */
export function plainAt(def: CrawlDef, grade = 0): string[] {
  const top = Math.max(4, Math.min(MAX_LEVEL, def.level + grade * GRADE_LEVELS) - 5);
  const found = (low: number) => Object.values(ITEMS).filter((item) => FITS_CHEST.has(item.kind) && item.kind !== "weapon" && !item.id.startsWith("wayfarer") && (item.minLevel ?? 0) >= low && (item.minLevel ?? 0) <= top).map(({ id }) => id);
  const near = found(top - 5);
  return near.length > 0 ? near : found(0);
}
/** The blades among what the dungeon gives. */
export const bladesAt = (def: CrawlDef, grade = 0): string[] => { const all = gearAt(def, grade); const blades = all.filter((id) => ITEMS[id].kind === "weapon"); return blades.length > 0 ? blades : all; };
/** What the chest holds besides what was found: gold, materials and, when golden, gear. */
export function prizeOf(player: PlayerState, random: () => number): { golden: boolean; gold: number; materials: Partial<Record<MaterialId, number>>; loot: Record<string, number> } {
  const run = player.run!;
  const def = defOf(player);
  const golden = beaten(player) >= 100;
  const more = richer(run.grade);
  const [low, high] = def.chest.gold;
  const gold = run.gold + Math.round((low + Math.floor(random() * (high - low + 1))) * (golden ? GOLDEN.gold : 1) * more.gold);
  const materials = { ...run.materials };
  for (const [id, qty] of Object.entries(def.chest.materials) as [MaterialId, number][]) materials[id] = (materials[id] ?? 0) + Math.floor(qty * (golden ? GOLDEN.materials : 1) * more.materials);
  const loot = { ...run.loot };
  for (const [id, qty] of Object.entries(def.chest.loot)) loot[id] = (loot[id] ?? 0) + qty;
  if (golden) {
    const pick = (all: string[]) => {
      const fit = run.group ? all : all.filter((id) => gearFits(player, ITEMS[id]));
      const pool = fit.length > 0 ? fit : all;
      const id = pool[Math.floor(random() * pool.length)];
      loot[id] = (loot[id] ?? 0) + 1;
    };
    for (let i = 0; i < 1 + more.pieces + (run.grade && inTime(player) ? 1 : 0); i += 1) pick(plainAt(def, run.grade));
    if (random() < BLADE_CHANCE + more.blade) pick(bladesAt(def, run.grade));
  }
  if (golden && def.treasure && random() < TREASURE_CHANCE + more.treasure) loot[def.treasure] = (loot[def.treasure] ?? 0) + 1;
  return { golden, gold, materials, loot };
}

/** Takes a share out of the dungeon. What does not fit waits by the door. */
export function carryOut(state: GameState, share: { golden: boolean; gold: number; materials: Partial<Record<MaterialId, number>>; loot: Record<string, number> }, lang: Lang): Result {
  const pt = lang === "pt";
  const out = outside(state);
  let player = tryAddGold(out.player, share.gold, lang).player;
  const taken = [pt ? `${share.gold} de ouro` : `${share.gold} gold`];
  const left: DeathDrop[] = [];
  for (const [id, qty] of Object.entries(share.loot)) {
    const item = ITEMS[id];
    const got = tryAddItem(player, item, qty, lang);
    player = got.player;
    const worth = id === defOf(state.player).treasure ? "great" : bladesAt(defOf(state.player), state.player.run?.grade).includes(id) ? "fine" : null;
    if (worth) celebrate(id, out.player, worth === "great");
    const name = pt ? item.namePt : item.name;
    if (got.taken > 0) taken.push(got.taken > 1 ? `${name} x${got.taken}` : name);
    if (got.left > 0) left.push({ itemId: id, name: item.name, namePt: item.namePt, qty: got.left });
  }
  const materials = { ...player.progress.materials };
  for (const [id, qty] of Object.entries(share.materials) as [MaterialId, number][]) {
    materials[id] = (materials[id] ?? 0) + qty;
    taken.push(`${pt ? MATERIALS[id].namePt : MATERIALS[id].name} x${qty}`);
  }
  // The grade counts when all of the dungeon was beaten.
  const { crawl, grade: tried = 0 } = state.player.run!;
  const grade = tried + (share.golden && inTime(state.player, 0.5) ? SWIFT - (tried === 0 ? 0 : 1) : 0);
  const record = share.golden && grade > bestGrade(player, crawl);
  const grades = record ? { grades: { ...player.progress.grades, [crawl]: grade } } : {};
  const next = { ...out, player: { ...player, progress: { ...player.progress, materials, ...grades } } };
  const news = record ? (pt ? ` ${grade > tried ? "Rápido demais! Conta como grau" : "Grau"} ${grade} vencido: o ${grade + 1} está aberto.` : ` ${grade > tried ? "Too fast! It counts as grade" : "Grade"} ${grade} won: ${grade + 1} is open.`) : tried > 0 && !share.golden ? (pt ? " Sem os 100%, o grau não conta." : " Short of 100%, the grade does not count.") : "";
  const note = left.length === 0 ? "" : pt ? " O que não coube na mochila ficou no chão, ao seu lado." : " What did not fit in the bag is on the ground beside you.";
  return { ok: true, state: spawnGravestone(next, left), message: (pt ? `Masmorra vencida! No baú${share.golden ? " dourado" : ""}: ${taken.join(", ")}.` : `Dungeon cleared! In the ${share.golden ? "golden " : ""}chest: ${taken.join(", ")}.`) + news + note };
}

/** Alone, the chest is simply yours. */
export function openChest(state: GameState, lang: Lang, random: () => number = Math.random): Result {
  if (!state.player.run || !isCleared(state.player)) return { ok: false, state, message: "" };
  return carryOut(state, prizeOf(state.player, random), lang);
}
