import { seasoned } from "../src/game/player/calling.ts";
import { renderToString } from "react-dom/server";
import { createElement } from "react";
import { writeFileSync } from "node:fs";
import { useMonsterLife } from "../src/app/hooks/useMonsterLife.ts";
import { createContext } from "../src/app/actions/context.ts";
import { performAction } from "../src/app/actions/perform.ts";
import { BRANCHES, INITIAL_SPAWNS, ITEMS, MONSTERS, npcAt, stairsAt } from "../src/game/content/data.ts";
import { MAP_H, MAP_W, NPCS } from "../src/game/content/world.ts";
import { STYLES, HEAL_SLOT, RANK_COST, RANK_OPENS, trailArts } from "../src/game/battle/arts.ts";
import { aimAt, covers, farBetween, needsFoe, pulse, sheltered, spanOf, type Env, type Happening } from "../src/game/battle/engine.ts";
import { artPoints, battleOf, fighting, kit, lasts, rankOf } from "../src/game/battle/state.ts";
import { armourOf, unitOf } from "../src/game/battle/might.ts";
import { QUESTS, QUEST_ITEMS, questXp, canStepOn, fateOptions, questStatus, receiverOf, studied, visibleSpots, wantedItems } from "../src/game/adventure/story.ts";
import { applyEquip, createInitialState, isCityZone, slotForItem, inventoryQty } from "../src/game/helpers.ts";
import { equipBlock, fitHands, trailBlock } from "../src/game/combat/weapons.ts";
import { applyDeathPenalty } from "../src/game/player/death.ts";
import { firstStep, starterKit } from "../src/game/player/firstSteps.ts";
import { FORGE_SOFT, MATERIAL_DROPS, SHOP_ITEMS, canAffordForge, contractFor, contractOffers, forgeLevel, sellableQty } from "../src/game/player/progress.ts";
import { goldFromStacks } from "../src/game/player/coins.ts";
import { GATHER_NODES, TRADE_IDS, gatherOnce, hasHide, nodeReady, tradeSkill, unitMs, type GatherNode } from "../src/game/player/gathering.ts";
import { canCraft, canMakeTool, nextTool, canRefine, craftSkill, CRAFT_IDS, recipesFor, refining, toolTier } from "../src/game/player/crafting.ts";
import { ownedMaterial } from "../src/game/player/materials.ts";
import { TIER_NEEDS } from "../src/game/content/tiers.ts";
import { lyingOf } from "../src/game/player/carcass.ts";
import { inTheDark } from "../src/game/player/night.ts";
import { stepMs } from "../src/game/player/pace.ts";
import { REST_EVERY, REST_EVERY_TOWN, restPlayer } from "../src/game/player/rest.ts";
import { toMake, canWrite } from "../src/game/player/scribe.ts";
import { FIELD } from "./battle-sim.ts";
import type { BranchId, Direction, GameAction, GameState, MapMonster, MaterialId, PlayerState } from "../src/game/types.ts";

/**
 * A whole life from the first step to level ten, on the real map and by the real rules: it walks, fights, skins, gathers,
 * makes its own weapon, takes tasks and quests, buys, forges, dies and comes back. One trail, and no way of changing it.
 */
const START = 1_440_000;
let now = START;
Date.now = () => now;
let seed = 1;
const random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 0x100000000; };
Math.random = random;
console.log = ((out) => (...args: unknown[]) => out(...args))(console.log);

type Clock = "fight" | "walk" | "town" | "gather" | "rest" | "dead";
export interface Life {
  branch: BranchId; trail: number; name: string; seed: number;
  at: number[]; time: Record<Clock, number>; perLevel: Record<Clock, number>[]; kills: number; deaths: { level: number; by: string }[]; hp: number; mp: number; fled: number; stuck: number;
  xp: Record<"hunt" | "task" | "quest", number>; quests: string[]; tasks: number; crafts: string[]; forged: number; bought: string[]; gold: number;
  fights: { level: number; foe: string; foeLevel: number; seconds: number; lost: number; n: number }[];
  power: { level: number; one: [win: number, seconds: number, left: number]; two: [win: number, seconds: number, left: number]; unit: number; armour: number; maxHp: number }[];
  gear: Record<number, string[]>; craft: Record<number, number>;
}

let life: Life;
let s = undefined as unknown as GameState;
const npcById = (id: string) => NPCS.find((one) => one.id === id)!;
const world = new Map<string, MapMonster>();
let sleeping: { uid: string; at: number }[] = [];
let centre = { x: -99, y: -99 };
const DEEP = 24;

let victory: ReturnType<typeof useMonsterLife>["handleVictory"];
const quiet = () => undefined;
const ref = <T,>(current: T) => ({ current });
const appBase: Record<string, unknown> = {
  partyRef: ref({ memberIds: [] }), playerIdRef: ref("me"), threatRef: ref({}), peersRef: ref({}), counterTimerRef: ref(null), monsterActionTimerRef: ref(null), gameRef: { get current() { return s; } }, goneRef: ref(new Map()), spoilsRef: ref(new Map()), turnsRef: ref({}), killsRef: ref(new Map()), blowsRef: ref(new Map()),
  contributorsRef: ref({}), creditedKillsRef: ref(new Set()), toldRef: ref([]), felledRef: ref(new Map()), exploreStepsRef: ref(0), heldMonstersRef: ref(new Map()),
  bury: (uid: string, ms: number) => { sleeping.push({ uid, at: now + ms }); world.delete(uid); },
  battleEnv: () => env, settleBattle: (state: GameState, out: Happening[]) => settle(state, out),
};
const app = new Proxy(appBase, { get: (all, key) => (key in all ? all[key as string] : quiet) }) as never;
renderToString(createElement(() => { victory = useMonsterLife(app).handleVictory; return null; }));

const env: Env = {
  lang: "pt", random,
  fell: (state, monster) => {
    if (benching) { return { ...state, monsters: state.monsters.filter((m) => m.uid !== monster.uid) }; }
    const before = state.player;
    const won = victory(state.player, monster, state.monsters, state.quests, "pt");
    life.kills += 1;
    felledNow.push(monster);
    const task = before.progress.contract && won.player.progress.contractsDone > before.progress.contractsDone;
    const pay = MONSTERS[monster.templateId].xp;
    life.xp.hunt += pay;
    if (task) { life.tasks += 1; life.xp.task += contractFor(before.progress.contract!.templateId, before.progress.contract!.required, before.progress.contract!.elite, before).xp; }
    world.delete(monster.uid);
    return { ...state, player: won.player, monsters: won.monsters, quests: won.quests };
  },
};
let benching = false;
let felledNow: MapMonster[] = [];
let killer = "";
function settle(state: GameState, out: Happening[]): GameState {
  let next = state;
  for (const event of out) if (event.kind === "dead" && !benching) next = { ...applyDeathPenalty(next).state, activeMonsterUid: null };
  return next;
}
const act = (action: GameAction): string => { const ctx = createContext(app, s, "pt", quiet); s = performAction(ctx, action); return ctx.spoken; };

/** Only what is around the player goes to the engine: the rest of the world waits where it was. */
function gaze(force = false): void {
  if (benching) return;
  const { x, y } = s.player;
  const woke = sleeping.filter((one) => one.at <= now);
  if (woke.length > 0) {
    sleeping = sleeping.filter((one) => one.at > now);
    for (const { uid } of woke) { const spawn = INITIAL_SPAWNS.find((one) => one.uid === uid); if (spawn) { const { maxHp } = MONSTERS[spawn.templateId]; world.set(uid, { ...spawn, hp: maxHp, maxHp } as MapMonster); } }
    force = true;
  }
  if (!force && Math.abs(centre.x - x) < 8 && Math.abs(centre.y - y) < 8) return;
  for (const m of s.monsters) if (!m.uid.includes("~")) world.set(m.uid, m);
  centre = { x, y };
  const near = [...world.values()].filter((m) => Math.abs(m.x - x) <= DEEP && Math.abs(m.y - y) <= DEEP);
  s = { ...s, monsters: [...near, ...s.monsters.filter((m) => m.uid.includes("~"))] };
}
let restedAt = START;
let doing: Clock = "walk";
function tick(ms = 100): void {
  for (let left = ms; left > 0; left -= 100) {
    now += 100;
    const what: Clock = s.player.dead ? "dead" : fighting(s) ? "fight" : doing;
    life.time[what] += 0.1;
    (life.perLevel[s.player.level] ??= { fight: 0, walk: 0, town: 0, gather: 0, rest: 0, dead: 0 })[what] += 0.1;
    const target = s.monsters.find((m) => m.uid === s.activeMonsterUid);
    if (target) killer = target.templateId;
    const step = pulse(s, now, env);
    if (step.state !== s) s = settle(step.state, step.out);
    if (fighting(s) || s.player.dead) restedAt = now;
    else { const town = isCityZone(s.player.x, s.player.y); if (now - restedAt >= (town ? REST_EVERY_TOWN : REST_EVERY)) { restedAt = now; s = { ...s, player: restPlayer(s.player, town) }; } }
    if (s.player.level > reached) { const was = reached; reached = s.player.level; grew(was); }
    if (left % 1000 === 0) gaze();
  }
}

// ---------------------------------------------------------------- the way
const W = MAP_W;
const field = new Float64Array(MAP_W * MAP_H);
const back = new Int32Array(MAP_W * MAP_H);
const DIRS: [Direction, number, number][] = [["north", 0, -1], ["east", 1, 0], ["south", 0, 1], ["west", -1, 0]];
/** How far everything is from here, in steps, going around what is dangerous. */
function reach(until?: (x: number, y: number) => boolean): { x: number; y: number; far: number } | null {
  field.fill(Infinity); back.fill(-1);
  const wary = new Map<number, number>();
  for (const m of world.values()) if (MONSTERS[m.templateId].level >= s.player.level - 2) for (let j = -4; j <= 4; j += 1) for (let i = -4; i <= 4; i += 1) { const k = (m.y + j) * W + m.x + i; wary.set(k, Math.min(MONSTERS[m.templateId].boss ? 60 : 16, (wary.get(k) ?? 0) + (MONSTERS[m.templateId].boss ? 40 : 3) + Math.max(0, MONSTERS[m.templateId].level - s.player.level) * 2)); }
  const bodies = new Set([...world.values()].map((m) => m.y * W + m.x));
  const first = s.player.y * W + s.player.x;
  field[first] = 0;
  const buckets: number[][] = [[first]];
  for (let d = 0; d < buckets.length; d += 1) for (const k of buckets[d] ?? []) {
    if (field[k] < d) continue;
    const x = k % W, y = (k - x) / W;
    if (until?.(x, y)) return { x, y, far: d };
    for (const [, dx, dy] of DIRS) {
      let nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= W || ny >= MAP_H || !canStepOn(s.player, nx, ny) || npcAt(nx, ny)) continue;
      const j = ny * W + nx;
      const sum = d + 1 + (wary.get(j) ?? 0) + (bodies.has(j) ? 30 : 0);
      const stairs = stairsAt(nx, ny);
      if (sum < field[j]) { field[j] = sum; back[j] = k; if (!stairs) (buckets[sum] ??= []).push(j); }
      if (stairs) { const t = stairs.y * W + stairs.x; if (sum < field[t]) { field[t] = sum; back[t] = j; (buckets[sum] ??= []).push(t); } }
    }
  }
  return null;
}
const beside = (x: number, y: number): number => { let best = Infinity; for (const [, dx, dy] of DIRS) best = Math.min(best, field[(y + dy) * W + x + dx] ?? Infinity); return Math.min(best, field[y * W + x]); };
function wayTo(x: number, y: number, touch: boolean): [number, number][] | null {
  let k = y * W + x;
  if (touch || field[k] === Infinity) { let best = Infinity; for (const [, dx, dy] of DIRS) { const j = (y + dy) * W + x + dx; if (field[j] < best) { best = field[j]; k = j; } } if (best === Infinity) return null; }
  const path: [number, number][] = [];
  while (back[k] >= 0) { path.unshift([k % W, Math.floor(k / W)]); k = back[k]; }
  return path;
}
/** Walks there. Whoever comes in the way is fought. False when the place cannot be reached, or on death. */
function walk(x: number, y: number, touch = false, stop?: () => boolean): boolean {
  for (let tries = 0; tries < 14; tries += 1) {
    if (s.player.dead) return false;
    if (stop?.()) return true;
    reach((a, b) => (touch ? Math.abs(a - x) + Math.abs(b - y) <= 1 : a === x && b === y));
    const path = wayTo(x, y, touch);
    if (!path) return false;
    let broken = false;
    for (const [px, py] of path) {
      if (stop?.()) return true;
      if (Math.abs(px - s.player.x) + Math.abs(py - s.player.y) > 1) continue; // the other end of the stairs
      const dir = DIRS.find(([, dx, dy]) => s.player.x + dx === px && s.player.y + dy === py);
      if (!dir) { if (px === s.player.x && py === s.player.y) continue; broken = true; break; }
      const was = `${s.player.x},${s.player.y}`;
      const ms = stepMs(s, now);
      act({ type: "move", dir: dir[0], steps: 1, quiet: true } as GameAction);
      tick(Math.max(100, Math.round(ms / 100) * 100));
      if (s.player.dead) return false;
      if (fighting(s)) { fight(); if (s.player.dead) return false; broken = true; break; }
      if (`${s.player.x},${s.player.y}` === was) { broken = true; break; }
    }
    if (!broken) return true;
  }
  return false;
}

// ---------------------------------------------------------------- the fight
const potion = (what: "healHp" | "healMana") => s.player.inventory.map(({ item }) => item).filter((item) => item.kind === "consumable" && (item[what] ?? 0) > 0).sort((a, b) => (a[what] ?? 0) - (b[what] ?? 0))[0];
const free = (x: number, y: number) => canStepOn(s.player, x, y) && !stairsAt(x, y) && !s.monsters.some((m) => m.hp > 0 && m.x === x && m.y === y);
let walkAt = 0;
let sipped = 0;
/** What a player with a clear head does three times a second. */
function think(): void {
  const foes = Object.keys(battleOf(s).foes);
  const alive = s.monsters.filter((m) => m.hp > 0 && (foes.includes(m.uid) || m.uid === s.activeMonsterUid));
  if (alive.length === 0) return;
  const p = s.player;
  const near = alive.filter((m) => farBetween(m, p) < 3).length;
  if (!alive.some((m) => m.uid === s.activeMonsterUid) || !battleOf(s).chase) s = aimAt(s, [...alive].sort((m, n) => farBetween(m, p) - farBetween(n, p) || m.hp - n.hp)[0].uid, now, env).state;
  const target = s.monsters.find((m) => m.uid === s.activeMonsterUid);
  const b = battleOf(s);
  if (!benching && b.sip <= now) {
    const red = p.hp < p.maxHp * 0.42 ? potion("healHp") : undefined;
    const blue = !red && p.mana < p.maxMana * 0.24 && p.hp > p.maxHp * 0.5 ? potion("healMana") : undefined;
    const drink = red ?? blue;
    if (drink) { act({ type: "use_item", itemQuery: drink.name } as GameAction); sipped += 1; if (red) life.hp += 1; else life.mp += 1; }
  }
  const { x, y } = s.player;
  if (now > walkAt && !lasts(b.curses.root, now)) {
    const danger = b.coming.filter((c) => c.kind === "trick" && c.at - now < (c.trick.safe ? 2200 : 800));
    const inside = (ax: number, ay: number) => danger.some((c) => c.kind === "trick" && covers(c.trick.shape, c, c.trick.reach, c.angle, { x: ax, y: ay }) && !sheltered(c.trick, { x: ax, y: ay }));
    const ways = () => DIRS.map(([dir, dx, dy]) => ({ dir, x: x + dx, y: y + dy })).filter((t) => free(t.x, t.y));
    if (inside(x, y) && random() < 0.7) { const way = ways().sort((u, v) => Number(inside(u.x, u.y)) - Number(inside(v.x, v.y)) || random() - 0.5)[0]; if (way) { s = { ...s, player: { ...s.player, x: way.x, y: way.y, facing: way.dir } }; walkAt = now + 260; return; } }
    // Who fights from afar walks back while the next spell is not ready.
    const far = !process.argv.includes("nokite") && !p.equippedWeapon?.beast && (p.equippedWeapon?.range ?? 1) > 1 && !p.shape && b.pets.length === 0;
    if (far && near > 0 && b.breath > now && random() < 0.6) {
      const gap = (ax: number, ay: number) => Math.min(...alive.map((m) => farBetween(m, { x: ax, y: ay })));
      const way = ways().sort((q, w) => gap(w.x, w.y) - gap(q.x, q.y))[0];
      if (way && gap(way.x, way.y) >= gap(x, y)) { s = { ...s, player: { ...s.player, x: way.x, y: way.y, facing: way.dir } }; walkAt = now + Math.max(260, stepMs(s, now)); return; }
    }
  }
  if (b.wanted || b.breath > now) return;
  if (target && b.chase !== target.uid) s = aimAt(s, target.uid, now, env).state;
  const usable = kit(s.player).filter((a) => a && (b.ready[a.id] ?? 0) <= now && p.mana >= p.maxMana * 0.1).sort((u, v) => v!.wait - u!.wait);
  const choose = usable.find((a) => a?.shape === "ally" && !b.pets.some((pet) => pet.art === a.id) && b.pets.length < 3) ?? usable.find((a) => {
    if (!a) return false;
    const e = a.fx;
    if (a.shape === "ally" || e.human) return false;
    if (e.form) return !b.form || b.form.until <= now ? e.form !== "wolf" || !p.equippedWeapon?.beast || (b.way?.n ?? 0) >= 4 : false;
    if (e.rouse) return (b.way?.n ?? 0) <= 2 && !(b.form && b.form.until > now) && near > 0;
    if (e.heal && e.heal >= 0.2 && a.power === 0) return p.hp < p.maxHp * 0.6;
    if (a.shape === "back") return near > 0 && p.hp < p.maxHp * 0.6;
    if (e.undying) return p.hp < p.maxHp * 0.3;
    if (e.might || e.aegis) return !lasts(b.buffs[e.might ? "might" : "aegis"], now + 2000) && near > 0;
    if (e.flow) return !lasts(b.buffs.flow, now) && p.hp < p.maxHp * 0.85;
    if (e.shield || e.reflect || e.regen) return p.hp < p.maxHp * 0.8 && near > 0;
    if (e.hide) return p.hp < p.maxHp * 0.3;
    if (e.pay) return p.hp > p.maxHp * 0.6;
    if (needsFoe(a) && !target) return false;
    if (["around", "zone"].includes(a.shape) && !e.aim) return near >= 1;
    return !needsFoe(a) || !target || farBetween(target, p) <= spanOf(a) + 1.5;
  });
  if (choose) { if (benching) { const ctx = createContext(app, s, "pt", quiet); s = performAction(ctx, { type: "art", id: choose.id } as GameAction); } else act({ type: "art", id: choose.id } as GameAction); }
}
const torch = () => { if (!benching && inTheDark(s.player, now) && inventoryQty(s.player.inventory, "torch") > 0) act({ type: "use_item", itemQuery: ITEMS.torch.name } as GameAction); };
/** Runs from what cannot be beaten, towards home, until it gives up. */
function flee(): void {
  life.fled += 1;
  const from = now;
  reach((x, y) => isCityZone(x, y));
  let home = -1;
  for (let k = 0; k < field.length; k += 1) if (field[k] < Infinity && isCityZone(k % W, Math.floor(k / W))) { home = k; break; }
  const path = home < 0 ? [] : wayTo(home % W, Math.floor(home / W), false) ?? [];
  for (const [x, y] of path) {
    if (s.player.dead || !fighting(s) || now - from > 40_000) break;
    const dir = DIRS.find(([, dx, dy]) => s.player.x + dx === x && s.player.y + dy === y);
    if (!dir) { if (x === s.player.x && y === s.player.y) continue; break; }
    const b = battleOf(s);
    if (s.player.hp < s.player.maxHp * 0.6 && b.sip <= now && potion("healHp")) { act({ type: "use_item", itemQuery: potion("healHp")!.name } as GameAction); life.hp += 1; }
    act({ type: "move", dir: dir[0], steps: 1, quiet: true } as GameAction);
    tick(Math.max(100, Math.round(stepMs(s, now) / 100) * 100));
  }
  s = { ...s, activeMonsterUid: null };
}
/** Too much for this one: a boss, somebody far above, or a fight that is going badly with an empty bag. */
const hopeless = (): boolean => {
  const foes = Object.keys(battleOf(s).foes).map((uid) => s.monsters.find((m) => m.uid === uid)).filter((m): m is MapMonster => Boolean(m));
  if (foes.some((m) => MONSTERS[m.templateId].boss || MONSTERS[m.templateId].level >= s.player.level + 3)) return true;
  const { hp, maxHp } = s.player;
  return hp < maxHp * 0.3 && count("healHp") === 0 && foes.reduce((sum, m) => sum + m.hp / m.maxHp, 0) > 0.35;
};
function fight(limit = 150): void {
  torch();
  const from = now;
  const start = s.player;
  const foes = new Set<string>();
  felledNow = [];
  let lowest = start.hp;
  let ran = 0, still = now, mark = "", tried = 0;
  while (now - from < limit * 1000 && !s.player.dead && (fighting(s) || s.monsters.some((m) => m.uid === s.activeMonsterUid && m.hp > 0))) {
    tick();
    if (s.player.dead) break;
    lowest = Math.min(lowest, s.player.hp);
    for (const uid of Object.keys(battleOf(s).foes)) foes.add(uid);
    // A wall in between: goes around, and lets it be if there is no way.
    const total = s.monsters.reduce((sum, m) => sum + (foes.has(m.uid) || m.uid === s.activeMonsterUid ? m.hp : 0), 0);
    if (`${total} ${felledNow.length}` !== mark) { mark = `${total} ${felledNow.length}`; still = now; }
    if (now - still > 6000 && !benching) {
      still = now; tried += 1;
      const foe = s.monsters.find((m) => m.uid === s.activeMonsterUid) ?? s.monsters.find((m) => foes.has(m.uid));
      if (tried > 4 || !foe) { life.stuck += 1; for (const uid of foes) feared.set(uid, now + 300_000); if (foe) feared.set(foe.uid, now + 300_000); s = { ...s, activeMonsterUid: null, battle: { ...battleOf(s), foes: {}, chase: undefined, wanted: undefined } }; break; }
      reach((x, y) => Math.abs(x - foe.x) + Math.abs(y - foe.y) <= 1);
      for (const [x, y] of (wayTo(foe.x, foe.y, true) ?? []).slice(0, 7)) {
        const dir = DIRS.find(([, dx, dy]) => s.player.x + dx === x && s.player.y + dy === y);
        if (!dir || s.player.dead) break;
        act({ type: "move", dir: dir[0], steps: 1, quiet: true } as GameAction);
        tick(Math.max(100, Math.round(stepMs(s, now) / 100) * 100));
      }
      if (s.player.dead) break;
      s = aimAt(s, foe.uid, now, env).state;
    }
    if (now - from > 1000 && now - ran > 15_000 && fighting(s) && hopeless()) { ran = now; flee(); continue; }
    if (Math.floor(now / 100) % 3 === 0) think();
  }
  if (ran > 0) for (const uid of foes) if (s.monsters.some((m) => m.uid === uid)) feared.set(uid, now + 300_000);
  const main = felledNow[0] ?? s.monsters.find((m) => foes.has(m.uid));
  if (main && !benching) life.fights.push({ level: start.level, foe: main.templateId, foeLevel: MONSTERS[main.templateId].level, seconds: (now - from) / 1000, lost: Math.max(0, (start.hp - lowest) / start.maxHp), n: Math.max(1, felledNow.length) });
  if (!benching) say(`  fought ${felledNow.map((m) => m.templateId).join("+") || "nothing"} (${foes.size}) ${((now - from) / 1000).toFixed(0)}s lost ${Math.round(((start.hp - lowest) / start.maxHp) * 100)}% xp ${s.player.xp}/${s.player.nextXp}`);
  if (s.player.dead) { life.deaths.push({ level: s.player.level, by: killer }); return; }
  if (now - from >= limit * 1000) s = { ...s, activeMonsterUid: null, battle: { ...battleOf(s), foes: {} } };
}

// ---------------------------------------------------------------- how strong, on an even field
function bench(player: PlayerState, foes: number, level: number): [number, number, number] {
  const kept = { s, now, seed, walkAt };
  const ids = Object.values(MONSTERS).filter((m) => !m.boss && m.level === level && !m.id.startsWith("echo_")).map((m) => m.id);
  let wins = 0, seconds = 0, left = 0;
  const turns = Math.max(12, ids.length * 3);
  benching = true;
  for (let i = 0; i < turns; i += 1) {
    seed = 7919 * (i + 1); now = START; walkAt = 0;
    const monsters = Array.from({ length: foes }, (_, n) => { const id = ids[(i + n) % ids.length]; const { maxHp } = MONSTERS[id]; return { uid: `t${n}`, templateId: id, hp: maxHp, maxHp, x: FIELD.x + 4, y: FIELD.y + n * 2 } as MapMonster; });
    s = { ...kept.s, player: { ...player, x: FIELD.x, y: FIELD.y, hp: player.maxHp, mana: player.maxMana, dead: false, shape: undefined, dig: undefined }, monsters, battle: undefined, activeMonsterUid: "t0" } as GameState;
    const from = now;
    while (now - from < 90_000 && !s.player.dead && s.monsters.some((m) => m.hp > 0)) {
      now += 100;
      s = pulse(s, now, env).state;
      // Whoever wandered off is called back into the ring: this measures a fight, not a search.
      if (!s.player.dead && now - from > 2000 && s.monsters.some((m) => m.hp > 0 && !battleOf(s).foes[m.uid])) { const { x, y } = s.player; s = { ...s, monsters: s.monsters.map((m) => (m.hp > 0 && !battleOf(s).foes[m.uid] && !m.uid.includes("~") && farBetween(m, s.player) > 4 ? { ...m, x: x + 2, y } : m)) }; s = aimAt(s, s.monsters.find((m) => m.hp > 0 && !battleOf(s).foes[m.uid])?.uid ?? s.activeMonsterUid ?? "", now, env).state; }
      if (!s.player.dead && Math.floor(now / 100) % 3 === 0) { if (!fighting(s)) s = aimAt(s, s.monsters[0]?.uid ?? "", now, env).state; think(); }
    }
    const won = !s.player.dead && s.monsters.every((m) => m.hp <= 0 || m.uid.includes("~"));
    if (won) { wins += 1; left += s.player.hp / s.player.maxHp; }
    seconds += won ? (now - from) / 1000 : 0;
  }
  benching = false;
  s = kept.s; now = kept.now; seed = kept.seed; walkAt = kept.walkAt;
  return [wins / turns, wins ? seconds / wins : 0, wins ? left / wins : 0];
}
function grew(was: number): void {
  for (let level = was + 1; level <= s.player.level; level += 1) life.at[level] = (now - START) / 1000;
  points();
}
let measured = 0;
function measure(): void {
  const { player } = s;
  if (player.dead || player.level <= measured) return;
  measured = player.level;
  life.power.push({ level: player.level, one: bench(player, 1, player.level), two: bench(player, 2, player.level), unit: Math.round(unitOf(player) * 10) / 10, armour: armourOf(player), maxHp: player.maxHp });
  life.craft[player.level] = Math.max(...CRAFT_IDS.map((id) => craftSkill(player, id).level));
  life.gear[player.level] = Object.values(player.equipment).flatMap((item) => (item ? [`${item.namePt}${forgeLevel(player, item) ? ` +${forgeLevel(player, item)}` : ""}`] : []));
}
/** The points go first to the spell most used, then around. */
function points(): void {
  const order = [...trailArts(s.player.branch, life.trail).filter((art) => kit(s.player).some((mine) => mine?.id === art.id)).sort((a, b) => a.slot - b.slot).map((art) => art.id)];
  order.splice(2, 0, "vita");
  for (const top of [3, 5]) for (const id of order) while (rankOf(s.player, id) < top && s.player.level >= RANK_OPENS[rankOf(s.player, id)] && artPoints(s.player).left >= RANK_COST[rankOf(s.player, id)]) { const was = rankOf(s.player, id); act({ type: "art_rank", id } as GameAction); if (rankOf(s.player, id) === was) return; }
}

// ---------------------------------------------------------------- the town
const gold = () => goldFromStacks(s.player.inventory);
const click = (action: GameAction, ms = 2500): string => { const said = act(action); tick(ms); return said; };
/** The right weapon for the trail before anything else: without it there are no spells. */
function arm(): void {
  const wrong = () => { const { weapon, shield } = s.player.equipment; return !weapon || trailBlock(s.player, weapon, "pt") !== null || (s.player.branch === "guardian" && life.trail === 0 && !shield); };
  if (!wrong()) return;
  s = { ...s, player: fitHands(s.player).player };
  if (!wrong()) return;
  const pick = SHOP_ITEMS.map((id) => ITEMS[id]).filter((item) => (s.player.equipment.weapon && trailBlock(s.player, s.player.equipment.weapon, "pt") === null ? item.kind === "shield" : item.kind === "weapon") && equipBlock(s.player, item, "pt") === null).sort((a, b) => a.value - b.value)[0];
  if (pick && gold() >= pick.value) { click({ type: "shop_buy", itemId: pick.id } as GameAction); life.bought.push(pick.namePt); s = { ...s, player: fitHands(s.player).player }; }
  else say(`no weapon for the trail: ${pick?.namePt} ${pick?.value}`);
}
/** What a piece is worth on the body, by the measures of the engine: blows given times blows taken. */
const worth = (p: PlayerState): number => Math.log(Math.max(0.1, unitOf(p))) - Math.log(armourOf(p)) + (p.equippedRing ? 0.01 : 0) + (p.equipment.shield ? 0.05 : 0) + (["head", "armor", "legs", "boots"] as const).filter((slot) => p.equipment[slot]).length * 0.004;
function wearBest(): void {
  // The first lesson: something on the body, whatever it is.
  if (firstStep(s.player)?.id === "wear" && !firstStep(s.player)!.done(s.player)) { const piece = s.player.inventory.find(({ item }) => ["boots", "helmet", "armor", "legs"].includes(item.kind) && equipBlock(s.player, item, "pt") === null); if (piece) click({ type: "equip_item", itemQuery: piece.item.name } as GameAction, 1500); }
  for (let round = 0; round < 8; round += 1) {
    const { player } = s;
    const best = player.inventory.map(({ item }) => item).filter((item) => slotForItem(item) && equipBlock(player, item, "pt") === null).map((item) => ({ item, gain: worth(applyEquip(player, item)) - worth(player) })).sort((a, b) => b.gain - a.gain)[0];
    if (!best || best.gain <= 0.001) return;
    click({ type: "equip_item", itemQuery: best.item.name } as GameAction, 1500);
  }
}
/** The potions somebody of this level keeps with them. */
const wantRed = () => Math.min(12, 5 + s.player.level);
const count = (what: "healHp" | "healMana") => s.player.inventory.reduce((sum, { item, qty }) => sum + (item.kind === "consumable" && (item[what] ?? 0) > 0 ? qty : 0), 0);
const steps = () => { for (let i = 0; i < 9; i += 1) { const step = firstStep(s.player); if (!step || !step.done(s.player)) return; click({ type: "first_step" } as GameAction, 1500); } };
/** The weapon and the clothes that the hands of this one could make next. */
const dream = () => recipesFor(s.player).filter(({ itemId }) => { const item = ITEMS[itemId]; const { player } = s; const grown = seasoned(player, Math.max(player.level + 1, 3)); if ((item.minLevel ?? 1) > grown.level || equipBlock(grown, item, "pt") || !["weapon", "armor", "helmet", "legs", "boots", "shield"].includes(item.kind)) return false; const slot = slotForItem(item)!; const worn = player.equipment[slot as "weapon"]; if (worn && ((worn.minLevel ?? 1) > (item.minLevel ?? 1) || worth(applyEquip({ ...grown, inventory: [...player.inventory, { item, qty: 1 }] }, item)) - worth(grown) < 0.004)) return false; return !player.inventory.some((row) => row.item.id === itemId); }).sort((a, b) => Number(ITEMS[b.itemId].kind === "weapon") - Number(ITEMS[a.itemId].kind === "weapon") || b.needs - a.needs);
/** What the hands can work on to learn, while they are too green for the weapon they want. */
function practice(): MaterialId | null {
  const next = dream().filter((one) => ITEMS[one.itemId].kind === "weapon").sort((a, b) => a.needs - b.needs)[0];
  return next && craftSkill(s.player, next.craft).level < next.needs ? (next.craft === "smithing" ? "ironbar" : "plank") as MaterialId : null;
}
/** The tool without which something that is short cannot be taken from the ground. */
function toolFor(lack: Map<MaterialId, number>): { trade: (typeof TRADE_IDS)[number]; materials: Partial<Record<MaterialId, number>> } | null {
  for (const id of lack.keys()) {
    const node = GATHER_NODES.find((one) => one.material === id);
    const trade = node?.trade ?? (["furhide", "thickhide"].includes(id) ? "skinning" : undefined);
    const step = node ? TIER_NEEDS.indexOf(node.needs) : id === "furhide" ? 1 : 2;
    if (!trade || toolTier(s.player, trade) >= step) continue;
    const next = nextTool(s.player, trade);
    if (next) return { trade, materials: next.materials };
  }
  return null;
}
/** The raw stuff still short for the next piece, refining counted. */
function short(): Map<MaterialId, number> {
  const out = new Map<MaterialId, number>();
  const add = (id: MaterialId, n: number) => { const lack = n - ownedMaterial(s.player, id); if (lack <= 0) return; const made = refining(id); if (made) for (const [raw, each] of Object.entries(made.materials) as [MaterialId, number][]) add(raw, each * lack); else out.set(id, Math.max(out.get(id) ?? 0, lack)); };
  const wants = dream();
  const piece = wants.find((one) => craftSkill(s.player, one.craft).level >= one.needs) ?? wants[0];
  if (piece) for (const [id, n] of Object.entries(piece.materials) as [MaterialId, number][]) add(id, n);
  // Better stuff only comes out with a better tool, so the tool goes first.
  const tool = toolFor(out);
  if (tool) { out.clear(); for (const [id, n] of Object.entries(tool.materials) as [MaterialId, number][]) add(id, n); }
  const lesson = tool ? null : practice();
  if (lesson) for (const raw of Object.keys(refining(lesson)!.materials) as MaterialId[]) out.set(raw, Math.max(out.get(raw) ?? 0, 24 - ownedMaterial(s.player, raw)));
  if (s.player.level >= 2) add("fiber" as MaterialId, 12);
  for (const [id, n] of out) if (n <= 0) out.delete(id);
  return out;
}
const say = process.argv.includes("say") ? (text: string) => console.log(`${Math.round((now - START) / 1000)}s L${s.player.level} hp${s.player.hp}/${s.player.maxHp} ${gold()}g ${text}`) : quiet;
function town(): void {
  doing = "town";
  say(`town: step ${firstStep(s.player)?.id} done ${firstStep(s.player)?.done(s.player)} mats ${JSON.stringify(s.player.progress.materials)} ${s.player.xp}/${s.player.nextXp} red ${count("healHp")} blue ${count("healMana")}`);
  if (!walk(72, 71, false, () => isCityZone(s.player.x, s.player.y) && s.player.hp > s.player.maxHp * 0.9)) { doing = "walk"; return; }
  tick(3000);
  steps();
  // Sells what the calling cannot use.
  if (s.player.inventory.some(({ item }) => item.kind === "product")) click({ type: "sell_spoils" } as GameAction);
  wearBest();
  for (const { item } of [...s.player.inventory]) {
    if (!slotForItem(item)) continue;
    const later = equipBlock(seasoned(s.player, 12), item, "pt") === null && (item.minLevel ?? 1) > s.player.level;
    if (later || firstStep(s.player)) continue;
    for (let i = 0; i < 6 && sellableQty(s.player, item) > 0 && s.player.inventory.some((row) => row.item.id === item.id); i += 1) click({ type: "shop_sell", itemId: item.id } as GameAction, 900);
  }
  arm();
  // Red first, then the bench.
  const buy = (id: string, most: number, keep: number) => { let n = 0; while (n < most && gold() - keep >= ITEMS[id].value) { const was = gold(); act({ type: "shop_buy", itemId: id } as GameAction); if (gold() === was) break; tick(300); n += 1; } };
  const step = firstStep(s.player);
  const brew = () => { for (const id of ["health_potion", "mana_potion"]) for (let i = 0; i < 6; i += 1) { const entry = recipesFor(s.player).find((row) => row.itemId === id)!; const what = id === "health_potion" ? "healHp" : "healMana"; if (!canCraft(s.player, entry) || count(what) >= (what === "healHp" ? wantRed() : 6)) break; click({ type: "craft", itemId: id } as GameAction, 1200); if (!life.crafts.includes(ITEMS[id].namePt)) life.crafts.push(ITEMS[id].namePt); } };
  brew(); steps();
  const wanted = new Map<MaterialId, number>();
  { const wants = dream(); const piece = wants.find((one) => craftSkill(s.player, one.craft).level >= one.needs) ?? wants[0]; if (piece) for (const id of Object.keys(piece.materials) as MaterialId[]) for (const raw of refining(id) ? (Object.keys(refining(id)!.materials) as MaterialId[]) : [id]) wanted.set(raw, 1); }
  const tool = toolFor(wanted);
  if (tool) {
    for (const [id, n] of Object.entries(tool.materials) as [MaterialId, number][]) for (let i = 0; i < 9 && ownedMaterial(s.player, id) < n && canRefine(s.player, id) > 0; i += 1) click({ type: "refine", material: id } as GameAction, 900);
    if (canMakeTool(s.player, tool.trade)) { click({ type: "tool", trade: tool.trade } as GameAction); life.crafts.push(`ferramenta ${tool.trade}`); steps(); }
  }
  /** Refines what is asked, and first what that asks for. */
  const prepare = (id: MaterialId, n: number): void => {
    const made = refining(id);
    if (!made) return;
    for (const [raw, each] of Object.entries(made.materials) as [MaterialId, number][]) prepare(raw, each * Math.max(0, n - ownedMaterial(s.player, id)));
    for (let i = 0; i < 24 && ownedMaterial(s.player, id) < n && canRefine(s.player, id) > 0; i += 1) click({ type: "refine", material: id } as GameAction, 900);
  };
  const work = () => {
    const all = dream();
    const ready = all.filter((one) => craftSkill(s.player, one.craft).level >= one.needs);
    const could = (one: (typeof all)[number]) => gold() >= one.gold && (Object.entries(one.materials) as [MaterialId, number][]).every(([id, n]) => ownedMaterial(s.player, id) + (refining(id) ? Math.max(canRefine(s.player, id), Math.min(...(Object.entries(refining(id)!.materials) as [MaterialId, number][]).map(([raw, each]) => Math.floor((ownedMaterial(s.player, raw) + (refining(raw) ? canRefine(s.player, raw) : 0)) / each)))) : 0) >= n);
    const lesson = practice();
    if (lesson) { for (let i = 0; i < 20 && practice() && canRefine(s.player, lesson) > 0; i += 1) click({ type: "refine", material: lesson } as GameAction, 700); }
    const piece = ready.find(could) ?? all[0];
    if (!piece) return;
    // The bench first refines what the piece asks for.
    for (const [id, n] of Object.entries(piece.materials) as [MaterialId, number][]) prepare(id, n);
    if (!canCraft(s.player, piece)) { say(`wants ${piece.itemId}: needs ${piece.needs} ${JSON.stringify(piece.materials)} ${piece.gold}g, short ${JSON.stringify([...short()])}`); return; }
    click({ type: "craft", itemId: piece.itemId } as GameAction);
    if (s.player.inventory.some(({ item }) => item.id === piece.itemId)) { life.crafts.push(ITEMS[piece.itemId].namePt); say(`made ${piece.itemId}`); }
    wearBest(); steps();
  };
  if (!tool || firstStep(s.player)) { work(); work(); work(); work(); steps(); }
  const weapon = s.player.equipment.weapon;
  const waiting = s.player.inventory.some(({ item }) => item.kind === "weapon" && (item.minLevel ?? 1) > s.player.level && (item.minLevel ?? 1) <= s.player.level + 2 && !trailBlock(s.player, item, "pt"));
  if (weapon && !waiting && (firstStep(s.player)?.id === "forge" || !firstStep(s.player))) for (let i = 0; i < 3; i += 1) { const lv = forgeLevel(s.player, weapon); if (lv >= Math.min(FORGE_SOFT, 1 + Math.floor(s.player.level / 3)) || !canAffordForge(s.player, weapon)) break; click({ type: "forge", itemId: weapon.id } as GameAction); life.forged += 1; steps(); }
  for (const trade of ["skinning", ...TRADE_IDS.filter((id) => id !== "skinning")] as typeof TRADE_IDS) if (canMakeTool(s.player, trade) && (toolTier(s.player, trade) === 0 ? firstStep(s.player)?.id !== "forge" : tradeSkill(s.player, trade).level >= TIER_NEEDS[toolTier(s.player, trade) + 1])) { click({ type: "tool", trade } as GameAction); life.crafts.push(`ferramenta ${trade}`); say(`tool ${trade}`); steps(); }
  buy("health_potion", Math.max(0, wantRed() - count("healHp")), 10);
  if (step?.id !== "brew") buy("mana_potion", Math.max(0, 4 - count("healMana")), 30);
  if (!firstStep(s.player) || s.player.level > 2) buy("torch", Math.max(0, 2 - inventoryQty(s.player.inventory, "torch")), 40);
  // Clothes from the shop, the best that the purse allows, one place at a time.
  for (const slot of ["shield", "armor", "legs", "head", "boots", "weapon"] as const) {
    const { player } = s;
    const now_ = player.equipment[slot];
    const pick = SHOP_ITEMS.map((id) => ITEMS[id]).filter((item) => slotForItem(item) === slot && equipBlock(player, item, "pt") === null && item.value <= gold() - 25).map((item) => ({ item, gain: (worth(applyEquip({ ...player, inventory: [...player.inventory, { item, qty: 1 }] }, item)) - worth(player)) / Math.sqrt(item.value + 20) })).sort((a, b) => b.gain - a.gain)[0];
    if (pick && firstStep(s.player) === null && recipesFor(s.player).some((one) => one.itemId === pick.item.id && craftSkill(s.player, one.craft).level + 1 >= one.needs)) continue;
    if (!pick || pick.gain <= 0.0008 || (now_ && pick.item.value > gold() * 0.6)) continue;
    click({ type: "shop_buy", itemId: pick.item.id } as GameAction);
    life.bought.push(pick.item.namePt); wearBest();
  }
  // Spells of the trail that nobody gives.
  for (const recipe of toMake(s.player)) { if (s.player.level < recipe.level) continue; if (canWrite(s.player, recipe)) { click({ type: "special_write", id: recipe.id } as GameAction); life.crafts.push(`magia ${recipe.id}`); } else if (gold() >= recipe.price + 60) { click({ type: "special_buy", id: recipe.id } as GameAction); life.bought.push(`magia ${recipe.id}`); } const book = s.player.inventory.find(({ item }) => item.book === recipe.id)?.item; if (book) click({ type: "use_item", itemQuery: book.name } as GameAction); }
  points(); steps();
  { const { contract } = s.player.progress; if (contract && MONSTERS[contract.templateId].level < s.player.level - 2) click({ type: "contract_drop" } as GameAction, 1500); }
  if (!s.player.progress.contract) {
    const offers = contractOffers(s.player).filter((offer) => !MONSTERS[offer.templateId].boss).sort((a, b) => Math.abs(MONSTERS[a.templateId].level - bold()) - Math.abs(MONSTERS[b.templateId].level - bold()));
    if (offers[0]) { click({ type: "contract_take", templateId: offers[0].templateId } as GameAction); say(`task ${offers[0].templateId} x${offers[0].required}`); steps(); }
  }
  doing = "walk";
  measure();
  // The people of the quests, in the city.
  for (const quest of QUESTS) talk(quest.id, true);
  townAt = now;
}
/** Goes to whoever gives or takes a quest. */
function talk(id: string, inTown: boolean): boolean {
  const quest = QUESTS.find((one) => one.id === id)!;
  const status = questStatus(s.player, quest);
  if (status !== "offer" && status !== "ready" || quest.level > 10) return false;
  if (skipped.has(id)) return false;
  const who = npcById(status === "offer" ? quest.giver : receiverOf(quest));
  if (inTown && !isCityZone(who.x, who.y)) return false;
  if (!walk(who.x, who.y, true)) { if (!s.player.dead) skipped.add(id); return false; }
  const xp = questStatus(s.player, quest);
  const options = fateOptions(s.player, id);
  click({ type: status === "offer" ? "quest_accept" : "quest_deliver", questId: id, pick: options[0]?.id } as GameAction, 6000);
  const after = questStatus(s.player, quest);
  say(`quest ${id} ${xp}->${after}`);
  if (after === xp) { skipped.add(id); return false; }
  if (after === "done") { life.quests.push(quest.title.pt); life.xp.quest += questXp(quest); wearBest(); }
  steps();
  return true;
}
let townAt = 0;
let skipped = new Set<string>();
/** The level of the prey this one dares: it learns from each fight. */
let reached = 1;
let nerve = 0;
const feared = new Map<string, number>();
const bold = () => Math.max(1, Math.min(s.player.level + 1, Math.round(s.player.level + nerve)));

function heal(): void {
  // Between fights: the spell first, then a bottle, then on.
  for (let i = 0; i < 30 && !s.player.dead && s.player.hp < s.player.maxHp * 0.72 && !fighting(s); i += 1) {
    doing = "rest";
    const b = battleOf(s);
    const vita = kit(s.player).find((a) => a && a.slot === HEAL_SLOT);
    if (vita && (b.ready[vita.id] ?? 0) <= now && s.player.mana >= s.player.maxMana * 0.25) { act({ type: "art", id: vita.id } as GameAction); tick(1000); }
    else if (s.player.hp < s.player.maxHp * 0.5 && b.sip <= now && count("healHp") > 2) { act({ type: "use_item", itemQuery: potion("healHp")!.name } as GameAction); life.hp += 1; tick(500); }
    else tick(1000);
  }
  if (s.player.mana < s.player.maxMana * 0.25 && count("healMana") > 0 && battleOf(s).sip <= now) { act({ type: "use_item", itemQuery: potion("healMana")!.name } as GameAction); life.mp += 1; }
  doing = "walk";
}
function knife(): void {
  if (toolTier(s.player, "skinning") === 0 && !lyingOf(s.player, now).some((body) => hasHide(body.templateId))) return;
  for (const body of lyingOf(s.player, now).filter((one) => hasHide(one.templateId) && Math.hypot(one.x - s.player.x, one.y - s.player.y) < 9)) {
    if (!walk(body.x, body.y, true) || s.player.dead) return;
    doing = "gather";
    act({ type: "flay", uid: body.uid } as GameAction);
    const { flay } = s.player;
    if (flay) { while (now < flay.until && !fighting(s)) tick(); if (fighting(s)) fight(); else act({ type: "flay_end" } as GameAction); }
    doing = "walk";
    if (s.player.dead) return;
    if (!flay) return;
  }
}
/** A spot with what is short, if there is one worth the walk. */
function gather(most: number, farthest: number): boolean {
  const lack = short();
  if (lack.size === 0) return false;
  reach();
  const can = (node: GatherNode) => lack.has(node.material) && tradeSkill(s.player, node.trade).level >= node.needs && toolTier(s.player, node.trade) >= TIER_NEEDS.indexOf(node.needs) && nodeReady(s.player, node, now);
  // While the hands are too green for the right one, they learn on the common one.
  const learn = (node: GatherNode) => node.needs <= tradeSkill(s.player, node.trade).level && toolTier(s.player, node.trade) >= TIER_NEEDS.indexOf(node.needs) && nodeReady(s.player, node, now) && GATHER_NODES.some((other) => other.trade === node.trade && lack.has(other.material) && other.needs > tradeSkill(s.player, node.trade).level);
  const spot = GATHER_NODES.filter((node) => can(node) || learn(node)).map((node) => ({ node, far: beside(node.x, node.y) })).filter(({ far }) => far < farthest).sort((a, b) => a.far - b.far)[0];
  if (!spot) return false;
  const { node } = spot;
  if (!walk(node.x, node.y, true) || s.player.dead) return false;
  doing = "gather";
  act({ type: "gather" } as GameAction);
  let took = 0;
  const from = now;
  while (s.player.dig && took < most && now - from < 150_000 && !s.player.dead) {
    tick(Math.max(100, Math.round(unitMs(s.player, node) / 100) * 100));
    if (fighting(s)) { const { dig: _dig, ...rest } = s.player; s = { ...s, player: rest as PlayerState }; fight(); break; }
    const work = gatherOnce(s.player, false, "pt");
    const { dig: _dig, ...rest } = s.player;
    s = { ...s, player: { ...rest, dig: work.player.dig, spent: work.player.spent, progress: work.player.progress } as PlayerState };
    took += work.got;
    if (can(node) && (short().get(node.material) ?? 0) <= 0) break;
  }
  const { dig: _dig, ...rest } = s.player;
  s = { ...s, player: rest as PlayerState };
  say(`gathered ${took} ${node.material}`);
  doing = "walk";
  return took > 0;
}

/** Goes back for what was left behind, once. */
function grave(): void {
  const stone = s.gravestones[s.gravestones.length - 1];
  if (!stone || s.player.dead) return;
  if (!walk(stone.x, stone.y, true) || s.player.dead) return;
  tick(1000);
  const said = act({ type: "recover_gravestone" } as GameAction);
  say(`grave: ${said.slice(0, 80)}`);
  arm(); wearBest();
}
// ---------------------------------------------------------------- one life
function pickPrey(): MapMonster | null {
  const { player } = s;
  gaze(true);
  for (const m of s.monsters) if (!m.uid.includes("~")) world.set(m.uid, m);
  reach();
  const wanted = wantedItems(player);
  // What a kill is worth besides itself: its share of the prize it is counted for.
  const useful = new Map<string, number>();
  const like = (id: string, n: number) => useful.set(id, Math.max(useful.get(id) ?? 1, n));
  const share = (id: string, xp: number, of: number) => like(id, 1.5 + xp / Math.max(1, of) / MONSTERS[id].xp);
  const { contract } = player.progress;
  if (contract) share(contract.templateId, contractFor(contract.templateId, contract.required, contract.elite, player).xp, contract.required);
  for (const id of wanted) for (const from of QUEST_ITEMS[id].from?.monsters ?? []) { const quest = QUESTS.find((one) => player.progress.story[one.id] === "active" && one.items?.[id]); share(from, quest ? questXp(quest) : 0, Object.values(quest?.items ?? { a: 6 }).reduce((sum: number, n) => sum + (n as number), 0)); }
  if (QUESTS.some((quest) => quest.study && player.progress.story[quest.id] === "active" && studied(player) < quest.study)) for (const tpl of Object.values(MONSTERS)) { const kills = player.progress.kills[tpl.id] ?? 0; if (kills > 0 && kills < 5) like(tpl.id, 1.3); }
  // What the next piece still asks of the beasts.
  const lack = short();
  for (const tpl of Object.values(MONSTERS)) { const [stuff] = MATERIAL_DROPS[tpl.id] ?? []; if (stuff && ["tusk", "silk", "claw"].includes(stuff) && lack.has(stuff)) like(tpl.id, 1.8); if (hasHide(tpl.id) && tpl.level >= 5 && lack.has("furhide" as MaterialId)) like(tpl.id, 2.5); }
  const most = bold();
  let best: MapMonster | null = null, high = 0;
  for (const m of world.values()) {
    const tpl = MONSTERS[m.templateId];
    if (tpl.boss || m.rare || m.hp <= 0 || (feared.get(m.uid) ?? 0) > now) continue;
    const use = useful.get(tpl.id) ?? 1;
    if (tpl.level > most + (use > 1 && nerve > -1 ? 1 : 0) || tpl.level < player.level - 3 && use === 1) continue;
    const far = beside(m.x, m.y);
    if (far > 340) continue;
    let crowd = 0;
    for (const o of world.values()) if (o !== m && Math.abs(o.x - m.x) <= 4 && Math.abs(o.y - m.y) <= 4 && MONSTERS[o.templateId].level >= player.level - 1) crowd += 1;
    const score = (tpl.xp * use) / (14 + far * 0.35 + crowd * 14);
    if (score > high) { high = score; best = m; }
  }
  return best;
}
export function live(branch: BranchId, trail: number, run: number, to = 10): Life {
  now = START; seed = (run * 2654435761) >>> 0; restedAt = START; doing = "walk"; walkAt = 0; townAt = 0; skipped = new Set(); nerve = 0; reached = 1; measured = 0; centre = { x: -99, y: -99 };
  world.clear(); sleeping = []; feared.clear();
  const born = createInitialState(BRANCHES[branch].vocation, true, "pt", branch);
  for (const m of born.monsters) world.set(m.uid, m);
  const player = starterKit({ ...born.player, progress: { ...born.player.progress, known: [], callings: {}, arts: [trail] } }, "pt");
  s = { ...born, started: true, player, monsters: [] };
  life = { branch, trail, name: STYLES[branch].pt[trail], seed: run, at: [0, 0], time: { fight: 0, walk: 0, town: 0, gather: 0, rest: 0, dead: 0 }, perLevel: [], kills: 0, deaths: [], hp: 0, mp: 0, fled: 0, stuck: 0, xp: { hunt: 0, task: 0, quest: 0 }, quests: [], tasks: 0, crafts: [], forged: 0, bought: [], gold: 0, fights: [], power: [], gear: {}, craft: {} };
  // The beast staff costs more than a newborn has. `loan` hands it over, to see the trail itself.
  if (process.argv.includes("loan") && branch === "naturalist" && trail === 1 && !s.player.equipment.weapon) s = { ...s, player: fitHands({ ...s.player, inventory: [...s.player.inventory, { item: SHOP_ITEMS.map((id) => ITEMS[id]).filter((item) => item.beast).sort((x, y) => x.value - y.value)[0], qty: 1 }] }).player };
  act({ type: "set_arts", picks: [trail] } as GameAction);
  gaze(true);
  town();
  let gathered = 0;
  while (s.player.level < to && now - START < 8 * 3_600_000) {
    if (s.player.dead) { say(`DEAD by ${killer}`); tick(6000); act({ type: "respawn" } as GameAction); nerve = Math.max(-3, nerve - 0.6); gaze(true); town(); grave(); continue; }
    const mine = s.player;
    const ready = QUESTS.find((quest) => quest.level <= 10 && questStatus(mine, quest) === "ready" && !skipped.has(quest.id));
    const lesson = ["brew", "arm", "forge", "tool", "task"].includes(firstStep(mine)?.id ?? "") && now - townAt > 150_000 || (firstStep(mine)?.done(mine) ?? false) && now - townAt > 30_000;
    const low = count("healHp") < 3 && gold() >= 40;
    const paid = !mine.progress.contract && now - townAt > 90_000;
    const made = now - townAt > 120_000 && mine.level >= 4 && dream().length > 0 && short().size === 0;
    if (low || paid || lesson || made || (ready && isCityZone(npcById(receiverOf(ready)).x, npcById(receiverOf(ready)).y) && now - townAt > 45_000) || now - townAt > 900_000) { town(); continue; }
    if (ready && talk(ready.id, false)) continue;
    const away = QUESTS.find((quest) => quest.level <= Math.min(10, mine.level) && questStatus(mine, quest) === "offer" && !skipped.has(quest.id) && !isCityZone(npcById(quest.giver).x, npcById(quest.giver).y));
    if (away) { reach(); const who = npcById(away.giver); if (beside(who.x, who.y) < 260) { if (talk(away.id, false)) continue; if (s.player.dead) continue; } }
    // Things on the ground that a quest wants.
    const spots = visibleSpots(mine);
    if (spots.length > 0) { reach(); const spot = spots.map((one) => ({ one, far: field[one.y * W + one.x] })).sort((a, b) => a.far - b.far)[0]; if (spot.far < 60 && spot.far < Infinity) { const was = mine.progress.gathered.length; walk(spot.one.x, spot.one.y); if (s.player.dead || s.player.progress.gathered.length > was) continue; } }
    // About one part in five of the time goes to the hands.
    if (life.time.gather < ((now - START) / 1000) * 0.24 && now - gathered > 60_000 && mine.level >= 2) { gathered = now; if (gather(30, 110)) continue; if (s.player.dead) continue; }
    const prey = pickPrey();
    if (!prey) { nerve = Math.min(1, nerve + 0.5); tick(5000); continue; }
    const fights = life.fights.length;
    say(`after ${prey.templateId} (dares ${bold()})`);
    walk(prey.x, prey.y, true, () => { const m = s.monsters.find((one) => one.uid === prey.uid); return m ? farBetween(m, s.player) <= 7 && !fighting(s) : !world.has(prey.uid); });
    if (s.player.dead) continue;
    const m = s.monsters.find((one) => one.uid === prey.uid);
    if (!m) { if (life.fights.length === fights) { world.delete(prey.uid); sleeping.push({ uid: prey.uid, at: now + 60_000 }); } }
    else {
      if (farBetween(m, s.player) > 12) { world.delete(prey.uid); sleeping.push({ uid: prey.uid, at: now + 240_000 }); s = { ...s, monsters: s.monsters.filter((one) => one.uid !== prey.uid) }; continue; }
      tick(700); // The eyes and the hand.
      s = aimAt(s, prey.uid, now, env).state;
      fight();
      if (!s.player.dead && s.monsters.some((one) => one.uid === prey.uid)) { world.delete(prey.uid); sleeping.push({ uid: prey.uid, at: now + 240_000 }); s = { ...s, monsters: s.monsters.filter((one) => one.uid !== prey.uid) }; }
    }
    if (s.player.dead) continue;
    // What the last fights taught.
    const last = life.fights.slice(fights);
    for (const one of last) nerve = Math.max(-3, Math.min(1, nerve + (one.lost > 0.65 ? -0.25 : one.lost < 0.35 && one.foeLevel >= bold() - 1 ? 0.12 : 0)));
    knife();
    if (s.player.dead) continue;
    heal();
    if (last.length > 0 && Object.keys(s.player.progress.materials).length > 0) steps();
    wearBest();
    measure();
  }
  if (reached < s.player.level) grew(reached);
  life.gold = gold();
  say(`ends: crafts ${CRAFT_IDS.map((id) => `${id} ${craftSkill(s.player, id).level}`).join(" ")} · trades ${TRADE_IDS.map((id) => `${id} ${tradeSkill(s.player, id).level}/tool ${toolTier(s.player, id)}`).join(" ")} · wants ${dream().slice(0, 3).map((one) => `${one.itemId}:${one.needs}`).join(" ")} · short ${JSON.stringify([...short()])} · step ${firstStep(s.player)?.id} · practice ${practice()}`);
  return life;
}
if (process.argv[1]?.endsWith("journey-sim.ts")) {
  const [branch, trail, runs, out, to] = process.argv.slice(2);
  const all: Life[] = [];
  for (let run = 1; run <= Number(runs); run += 1) {
    const t = performance.now();
    const one = live(branch as BranchId, Number(trail), run, Number(to) || 10);
    all.push(one);
    console.log(`${branch} ${one.name} #${run}: L${s.player.level} at ${one.at.map((x) => Math.round(x / 60)).join(" ")} min · kills ${one.kills} deaths ${one.deaths.length} fled ${one.fled} stuck ${one.stuck} · red ${one.hp} · ${Object.entries(one.time).map(([k, v]) => `${k} ${Math.round(v / 60)}`).join(" ")} · tasks ${one.tasks} quests ${one.quests.length} · crafts ${one.crafts.length} · real ${Math.round((performance.now() - t) / 1000)}s`);
  }
  if (out && out !== "-") writeFileSync(out, JSON.stringify(all));
}
