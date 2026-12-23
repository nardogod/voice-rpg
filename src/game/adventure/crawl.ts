import { tryAddGold, tryAddItem } from "../player/capacity";
import { ITEMS, MONSTERS } from "../content/data";
import { spawnGravestone } from "../player/gravestone";
import { gearFits } from "../combat/weapons";
import { isWalkable, removeInventoryItem } from "../helpers";
import { MATERIALS, MATERIAL_DROPS } from "../player/progress";
import type { DeathDrop, GameState, ItemDef, Lang, MapMonster, MaterialId, PlayerState } from "../types";
import { TILE_GRID, VIEW_W, WORLD_H, at, spawn, type Spawn } from "../content/world";

/**
 * Dungeons people walk through themselves. A key opens the door, the door shuts behind them, the
 * boss waits behind bars until enough of the dungeon is beaten and everything found waits in the
 * chest at the end. Beating all of it turns the chest to gold. Leaving earlier means leaving with
 * nothing.
 */
export const CRAWL = {
  names: { pt: "Cripta do Sineiro", en: "The Ringer's Crypt" },
  level: 8,
  keyId: "ringer_key",
  door: at("crypt", 2, 11),
  /** Where people stand when they come out. */
  outside: at("crypt", 2, 10),
  inside: at("belfry1", 1, 5),
  rooms: 3,
  spawns: [
    spawn("crawl_1a", "skeleton", "belfry1", 8, 2),
    spawn("crawl_1b", "skeleton", "belfry1", 9, 9),
    spawn("crawl_1c", "ghoul", "belfry1", 14, 5),
    spawn("crawl_2a", "ghoul", "belfry2", 5, 3),
    spawn("crawl_2b", "living_lantern", "belfry2", 11, 9),
    spawn("crawl_2c", "skeleton", "belfry2", 8, 6),
    spawn("crawl_2d", "living_lantern", "belfry2", 12, 2),
    spawn("crawl_3a", "bell_ringer", "belfry3", 10, 5),
  ] satisfies Spawn[],
  /** What each monster is worth of the hundred. The boss is not part of it. */
  worth: { skeleton: 10, ghoul: 15, living_lantern: 20 } as Record<string, number>,
  /** Percent that opens the boss chamber. */
  opensAt: 80,
  chest: { gold: [280, 380] as const, materials: { silk: 4, ore: 4 } as Partial<Record<MaterialId, number>>, loot: { strong_health_potion: 2, strong_mana_potion: 1 } as Record<string, number> },
};
const BOSS = CRAWL.spawns[CRAWL.spawns.length - 1].uid;
/** At a hundred percent: more of everything, and a piece of gear for whoever opens it. */
export const GOLDEN = { gold: 1.6, materials: 2, gear: ["orc_helmet", "orc_boots", "orc_legs", "stalker_hood", "stalker_boots", "stalker_legs", "silk_hat", "silk_boots", "silk_legs"] };
/** How long the door waits, so that a wrong command does not cost a key. */
export const DOOR_MS = 10_000;
const roomOf = (x: number) => Math.floor(x / VIEW_W);
export const isCrawlMonster = (uid: string): boolean => uid.startsWith("crawl_");
export const secondsLeft = (player: PlayerState, now: number): number => (player.run && !player.run.sealed ? Math.max(0, Math.ceil((player.run.enteredAt + DOOR_MS - now) / 1000)) : 0);
export const monstersLeft = (player: PlayerState, room = roomOf(player.x)): number => (player.run?.alive ?? []).filter((uid) => uid.startsWith(`crawl_${room + 1}`)).length;
export const isCleared = (player: PlayerState): boolean => player.run !== undefined && !player.run.alive.includes(BOSS);
/** How much of the dungeon is beaten, from 0 to 100. */
export function beaten(player: PlayerState): number {
  if (!player.run) return 0;
  const { alive } = player.run;
  return CRAWL.spawns.reduce((sum, entry) => sum + (alive.includes(entry.uid) ? 0 : (CRAWL.worth[entry.templateId] ?? 0)), 0);
}
export const roomNumber = (player: PlayerState): number => roomOf(player.x) + 1;
export const keysOf = (player: PlayerState): number => player.inventory.find((entry) => entry.item.id === CRAWL.keyId)?.qty ?? 0;
export const besideDoor = (player: PlayerState): boolean => Math.abs(player.x - CRAWL.door.x) + Math.abs(player.y - CRAWL.door.y) === 1;

/** Only the boss chamber is barred: it opens once enough is beaten, and shuts while the boss stands. */
export function gateIsOpen(player: PlayerState, x: number): boolean {
  if (!player.run) return false;
  const left = x % VIEW_W === 0 ? roomOf(x) - 1 : roomOf(x);
  if (left < CRAWL.rooms - 2) return true;
  return beaten(player) >= CRAWL.opensAt && (roomOf(player.x) <= left || isCleared(player));
}

/** What stops a player at a tile of the dungeon, or null when nothing does. */
export function crawlBarrier(player: PlayerState, x: number, y: number, lang: Lang): string | null {
  const pt = lang === "pt";
  const tile = TILE_GRID[y]?.[x];
  if (tile === "crawl_door" && y < WORLD_H) {
    const keys = keysOf(player);
    const sign = pt ? `${CRAWL.names.pt}. Nível recomendado: ${CRAWL.level}, para uma pessoa com equipamento da oficina.` : `${CRAWL.names.en}. Recommended level: ${CRAWL.level}, for one person in workshop gear.`;
    return keys > 0
      ? `${sign} ${pt ? 'Diga "entrar" para usar a sua chave.' : 'Say "enter" to use your key.'}`
      : `${sign} ${pt ? "Precisa da Chave do Sineiro, que cai dos mortos desta cripta." : "It takes the Ringer's Key, which the dead of this crypt drop."}`;
  }
  if (tile === "crawl_door") return pt ? "A porta de entrada está trancada. Só o baú, no fim, abre a saída." : "The front door is locked. Only the chest at the end opens the way out.";
  if (tile === "crawl_gate") {
    if (roomNumber(player) === CRAWL.rooms) return pt ? "A sala do chefe está fechada. Vença o Sineiro." : "The boss chamber is shut. Defeat the Ringer.";
    return pt ? `A sala do chefe abre com ${CRAWL.opensAt}% da masmorra vencida. Você está em ${beaten(player)}%.` : `The boss chamber opens at ${CRAWL.opensAt}% of the dungeon. You are at ${beaten(player)}%.`;
  }
  if (tile === "chest") return pt ? "O baú está preso pela corrente do sino. Vença o Sineiro." : "The bell chain holds the chest. Defeat the Ringer.";
  return null;
}

type Result = { ok: boolean; state: GameState; message: string };

/** Back in the crypt, on a free tile by the door, with the dungeon gone. */
function outside(state: GameState): GameState {
  const { run: _run, ...player } = state.player;
  const monsters = state.monsters.filter((monster) => !isCrawlMonster(monster.uid));
  const free = (x: number, y: number) => isWalkable(TILE_GRID[y][x]) && !monsters.some((monster) => monster.x === x && monster.y === y);
  const { x, y } = CRAWL.outside;
  const [sx, sy] = [[0, 0], [-1, 0], [1, 0], [2, 0], [0, -1]].map(([dx, dy]) => [x + dx, y + dy]).find(([tx, ty]) => free(tx, ty)) ?? [x, y];
  return { ...state, player: { ...player, x: sx, y: sy, facing: "north" }, monsters, activeMonsterUid: null, combatTurn: null };
}

/** For whoever dies inside or is taken away: only the dungeon goes, and the body stays by the door. */
export const dropRun = (state: GameState): GameState => (state.player.run ? outside(state) : state);

export function enterCrawl(state: GameState, lang: Lang, now = Date.now()): Result {
  const pt = lang === "pt";
  const { player } = state;
  const no = (ptText: string, enText: string): Result => ({ ok: false, state, message: pt ? `REGRA BLOQUEADA: ${ptText}` : `RULE BLOCKED: ${enText}` });
  if (player.dead || player.run) return no("Você já está em uma masmorra.", "You are already in a dungeon.");
  if (state.activeMonsterUid) return no("Termine a luta antes de entrar.", "Finish the fight before going in.");
  if (!besideDoor(player)) return no("Não há entrada de masmorra ao seu lado.", "There is no dungeon door next to you.");
  if (keysOf(player) === 0) return { ok: false, state, message: crawlBarrier(player, CRAWL.door.x, CRAWL.door.y, lang)! };
  const monsters: MapMonster[] = CRAWL.spawns.map((entry) => ({ ...entry, hp: MONSTERS[entry.templateId].maxHp, maxHp: MONSTERS[entry.templateId].maxHp }));
  return {
    ok: true,
    state: {
      ...state,
      player: {
        ...player,
        ...CRAWL.inside,
        facing: "east",
        inventory: removeInventoryItem(player.inventory, CRAWL.keyId, 1),
        run: { enteredAt: now, sealed: false, alive: monsters.map((monster) => monster.uid), gold: 0, loot: {}, materials: {} },
      },
      monsters: [...state.monsters.filter((monster) => !isCrawlMonster(monster.uid)), ...monsters],
    },
    message: pt
      ? `${CRAWL.names.pt}. A porta fecha em ${DOOR_MS / 1000} segundos: volte pela entrada, a oeste, se quiser a chave de volta.`
      : `${CRAWL.names.en}. The door shuts in ${DOOR_MS / 1000} seconds: go back west if you want your key returned.`,
  };
}

export function sealCrawl(state: GameState, lang: Lang, now = Date.now()): Result {
  const { run } = state.player;
  if (!run || run.sealed || now < run.enteredAt + DOOR_MS) return { ok: false, state, message: "" };
  return {
    ok: true,
    state: { ...state, player: { ...state.player, run: { ...run, sealed: true } } },
    message: lang === "pt" ? "A porta se fechou. Agora, só vencendo o Sineiro." : "The door has shut. Now the only way is through the Ringer.",
  };
}

/** Walking back out before the door shuts. */
export function leaveInTime(state: GameState, lang: Lang, now = Date.now()): Result | null {
  const { run } = state.player;
  if (!run || run.sealed || now >= run.enteredAt + DOOR_MS) return null;
  const out = outside(state);
  const key = tryAddItem(out.player, ITEMS[CRAWL.keyId], 1, lang);
  return { ok: true, state: { ...out, player: key.player }, message: lang === "pt" ? "Você saiu a tempo e ficou com a chave." : "You left in time and kept the key." };
}

export function quitCrawl(state: GameState, lang: Lang): Result {
  const pt = lang === "pt";
  if (!state.player.run) return { ok: false, state, message: pt ? "Você não está em uma masmorra." : "You are not in a dungeon." };
  if (isCleared(state.player)) return openChest(state, lang);
  if (state.activeMonsterUid) return { ok: false, state, message: pt ? "REGRA BLOQUEADA: Não dá para desistir no meio da luta." : "RULE BLOCKED: You cannot give up in the middle of a fight." };
  const inTime = leaveInTime(state, lang);
  if (inTime) return inTime;
  return { ok: true, state: outside(state), message: pt ? "Você desistiu. A chave e tudo o que estava no baú ficaram para trás." : "You gave up. The key and everything in the chest stay behind." };
}

/** Counts a fallen monster and puts what it carried in the chest. */
export function recordCrawlKill(player: PlayerState, monster: MapMonster, gold: number, items: ItemDef[], lang: Lang): { player: PlayerState; lines: string[] } {
  const run = player.run!;
  const pt = lang === "pt";
  const loot = { ...run.loot };
  for (const item of items) loot[item.id] = (loot[item.id] ?? 0) + 1;
  const [material, qty] = MATERIAL_DROPS[monster.templateId];
  const next: PlayerState = {
    ...player,
    run: { ...run, gold: run.gold + gold, loot, materials: { ...run.materials, [material]: (run.materials[material] ?? 0) + qty }, alive: run.alive.filter((uid) => uid !== monster.uid) },
  };
  const lines = items.map((item) => (pt ? `${item.namePt} foi para o baú.` : `${item.name} went to the chest.`));
  const [before, now] = [beaten(player), beaten(next)];
  if (monster.uid === BOSS) {
    lines.push(pt ? "O sino calou. Vá até o baú, a leste, para levar tudo e sair." : "The bell is silent. Walk to the chest in the east to take everything and leave.");
    if (now < 100) lines.push(pt ? `Você venceu ${now}% da masmorra: volte e termine o resto se quiser o baú dourado.` : `You have beaten ${now}% of the dungeon: go back and finish it for the golden chest.`);
  } else if (now >= 100) lines.push(pt ? "Masmorra 100%! O baú virou ouro." : "Dungeon at 100%! The chest has turned to gold.");
  else if (before < CRAWL.opensAt && now >= CRAWL.opensAt) lines.push(pt ? `${now}% da masmorra: a sala do chefe abriu, a leste. Com 100%, o baú fica dourado.` : `${now}% of the dungeon: the boss chamber is open, to the east. At 100% the chest turns to gold.`);
  else lines.push(pt ? `Masmorra: ${now}%.` : `Dungeon: ${now}%.`);
  return { player: next, lines };
}

/** The end: everything found plus the prize, and the way out. What does not fit waits by the door. */
export function openChest(state: GameState, lang: Lang, random: () => number = Math.random): Result {
  const pt = lang === "pt";
  const { run } = state.player;
  if (!run || !isCleared(state.player)) return { ok: false, state, message: "" };
  const out = outside(state);
  const golden = beaten(state.player) >= 100;
  const [low, high] = CRAWL.chest.gold;
  const gold = run.gold + Math.round((low + Math.floor(random() * (high - low + 1))) * (golden ? GOLDEN.gold : 1));
  const prize = Object.fromEntries(Object.entries(CRAWL.chest.materials).map(([id, qty]) => [id, qty * (golden ? GOLDEN.materials : 1)])) as Partial<Record<MaterialId, number>>;
  let player = tryAddGold(out.player, gold, lang).player;
  const taken = [pt ? `${gold} de ouro` : `${gold} gold`];
  const loot = { ...run.loot };
  for (const [id, qty] of Object.entries(CRAWL.chest.loot)) loot[id] = (loot[id] ?? 0) + qty;
  if (golden) {
    const fits = GOLDEN.gear.filter((id) => gearFits(state.player, ITEMS[id]));
    const id = fits[Math.floor(random() * fits.length)];
    loot[id] = (loot[id] ?? 0) + 1;
  }
  const left: DeathDrop[] = [];
  for (const [id, qty] of Object.entries(loot)) {
    const item = ITEMS[id];
    const got = tryAddItem(player, item, qty, lang);
    player = got.player;
    const name = pt ? item.namePt : item.name;
    if (got.taken > 0) taken.push(got.taken > 1 ? `${name} x${got.taken}` : name);
    if (got.left > 0) left.push({ itemId: id, name: item.name, namePt: item.namePt, qty: got.left });
  }
  const materials = { ...player.progress.materials };
  for (const bag of [run.materials, prize]) for (const [id, qty] of Object.entries(bag) as [MaterialId, number][]) materials[id] = (materials[id] ?? 0) + qty;
  for (const id of new Set([...Object.keys(run.materials), ...Object.keys(prize)]) as Set<MaterialId>) {
    const qty = (run.materials[id] ?? 0) + (prize[id] ?? 0);
    taken.push(`${pt ? MATERIALS[id].namePt : MATERIALS[id].name} x${qty}`);
  }
  const next = { ...out, player: { ...player, progress: { ...player.progress, materials } } };
  const note = left.length === 0 ? "" : pt ? " O que não coube na mochila ficou no chão, ao seu lado." : " What did not fit in the bag is on the ground beside you.";
  return { ok: true, state: spawnGravestone(next, left), message: (pt ? `Masmorra vencida! No baú${golden ? " dourado" : ""}: ${taken.join(", ")}.` : `Dungeon cleared! In the ${golden ? "golden " : ""}chest: ${taken.join(", ")}.`) + note };
}
