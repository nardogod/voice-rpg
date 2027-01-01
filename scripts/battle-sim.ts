import { grow, growthOf, landOf } from "../src/game/combat/might.ts";
import { at } from "../src/game/content/atlas.ts";
import { ITEMS, MONSTERS, TILE_GRID } from "../src/game/content/data.ts";
import { MAP_H, MAP_W, stairsAt } from "../src/game/content/world.ts";
import { isCityZone, isWalkable } from "../src/game/helpers.ts";
import { aimAt, cast, covers, farBetween, sheltered, needsFoe, pulse, raiseVeil, spanOf, type Env } from "../src/game/battle/engine.ts";
import { battleOf, kit, lasts, wallOf } from "../src/game/battle/state.ts";
import { ARTS } from "../src/game/battle/arts.ts";
import { ascends } from "../src/game/battle/ascend.ts";
import { masteryXpFor } from "../src/game/player/mastery.ts";
import { spellReached } from "../src/game/battle/practice.ts";
import { BREEDS, KINDS } from "../src/game/battle/breeds.ts";
import { BEAST_IDS, shortOf, stavesOf } from "../src/game/content/twins.ts";
import type { BranchId, Direction, GameState, ItemDef, MapMonster, PlayerState } from "../src/game/types.ts";
import { ANCIENT, FAR, ZENITH, realmDress, hero, shieldFor, type Gear } from "./balance-sim.ts";

/** Plays the free combat with the real engine and a player who thinks a little: the yardstick for every calling and style. */
const open = (x: number, y: number) => isWalkable(TILE_GRID[y]?.[x]) && !stairsAt(x, y) && !isCityZone(x, y);
const field = (past: boolean) => {
  let best = { x: 0, y: 0, free: 0 };
  for (let y = 8; y < Math.min(MAP_H, 156) - 8; y += 1) for (let x = 10; x < MAP_W - 10; x += 1) {
    if (!open(x, y) || (past && landOf({ uid: "x", templateId: "wolf", x, y }).atk === 1)) continue;
    let free = 0;
    for (let j = -6; j <= 6; j += 1) for (let i = -8; i <= 8; i += 1) if (open(x + i, y + j)) free += 1;
    if (free > best.free) best = { x, y, free };
  }
  return best;
};
const HOME_FIELD = field(false);
export const FIELD = HOME_FIELD;
/** And one past the first isle, where the wild means it. */
export const FAR_FIELD = field(true);
export const dressedFor = (branch: BranchId, level: number): [number, Gear] => (level < 7 ? [0, false] : level < 10 ? [1, true] : level < 14 ? [2, "crafted"] : level < 20 ? [4, ANCIENT[branch]] : level < 25 ? [5, FAR[branch]] : level < 35 ? [6, ZENITH[branch]] : [6, realmDress(branch, level)]);

/** The best of its kind for a level, when what the others carry has no twin. */
const nearTwin = (is: (item: ItemDef) => boolean, level: number): string => Object.values(ITEMS).filter((item) => is(item) && (item.minLevel ?? 1) <= level).sort((a, b) => (b.maxDmg ?? 0) - (a.maxDmg ?? 0))[0]?.id ?? "wild_staff";
/** A spot past the first isle, where the land grows with the traveller. */
const PAST = at("desert", 8, 6);
/** Masteries and pieces as high as the level, with half of the gifts of each kind; and the second degree, if asked for. */
export const xpTo = (level: number): number => { let sum = 1; for (let l = 1; l < level; l += 1) sum += masteryXpFor(l); return sum; };
export function grownAt(branch: BranchId, trail: number, level: number, two = false): Partial<PlayerState["progress"]> {
  const [all, piece] = [xpTo(level), xpTo(Math.max(1, level - 3))];
  const tiers = [0, 1, 2, 3];
  return {
    mastery: Object.fromEntries(["club", "sword", "axe", "dagger", "bow", "wand", "rod", "plate", "leather", "cloth", "shield"].map((id) => [id, all])),
    perks: Object.fromEntries(tiers.flatMap((tier) => [[`${trail}w:${tier}`, 0], [`${trail}b:${tier}`, 0], [`shield:${tier}`, 0]])) as Record<string, 0 | 1>,
    wear: Object.fromEntries((["head", "legs", "boots"] as const).map((slot) => [slot, { xp: piece, picks: Object.fromEntries(tiers.map((tier) => [`${trail}-${tier}`, tier % 2])) }])),
    ...(two ? { two: Object.values(ARTS).filter((art) => art.branch === branch && art.pick === trail && ascends(art.id)).map(({ id }) => id) } : {}),
  } as Partial<PlayerState["progress"]>;
}
export interface Result { won: boolean; seconds: number; left: number; felled: number; /** How often each spell was cast. */ casts: Record<string, number> }
export function duel(branch: BranchId, picks: number[], level: number, foes: string[], seed: number, { /** On the wild side of the sea. */ past = false, /** In a dungeon, where the grades say how hard it is. */ hall = false, moves = true, /** Only the arm works: no spell, no step, no potion. */ idle = false, /** Nothing on but the weapon. */ bare = false, potions = 0, limit = 120, night = false, kite = false, beast = undefined as number | undefined, /** Presses the rare keys first, as people do, and not always the first of the bar. */ clever = false, dress = dressedFor(branch, level) as [number, Gear], grown = undefined as Partial<GameState["player"]["progress"]> | undefined, /** Without the masteries that somebody of the level has: before level ten nobody has much of them. */ green = level < 10, wild = false, magicLevel = 0, grade = 0 } = {}): Result {
  const FIELD = past ? FAR_FIELD : HOME_FIELD;
  let state = (seed * 2654435761) >>> 0;
  const random = () => { state = (Math.imul(state, 1664525) + 1013904223) >>> 0; return state / 0x100000000; };
  const [forge, gear] = dress;
  const player = { ...hero(branch, level, forge, gear), x: FIELD.x, y: FIELD.y };
  // The weapon each trail asks for, as good as the one the others carry; and a shield, for who may wear one.
  const wants = branch === "guardian" ? [null, "sword", "club"][picks[0]] : branch === "berserker" ? ["axe", "sword", "sword"][picks[0]] : null;
  const now0 = player.equippedWeapon ?? (branch === "guardian" ? ITEMS.club : null);
  if (branch === "guardian") { const arm = picks[0] === 0 ? null : now0; player.equipment = { ...player.equipment, weapon: arm }; player.equippedWeapon = arm; }
  if (wants && now0 && now0.weaponFamily !== wants) {
    const least = (item: ItemDef) => item.minLevel ?? 1;
    const same = Object.values(ITEMS).filter((item) => item.weaponFamily === wants && least(item) <= level && item.id.split("_")[0] === now0.id.split("_")[0])[0] ?? Object.values(ITEMS).filter((item) => item.weaponFamily === wants && least(item) <= Math.max(1, least(now0))).sort((a, b) => Math.abs(least(b) - 0) - Math.abs(least(a) - 0) || (level < 7 ? 1 : -1) * ((a.maxDmg ?? 0) - (b.maxDmg ?? 0)))[0];
    player.equipment = { ...player.equipment, weapon: same };
    player.equippedWeapon = same;
    player.progress = { ...player.progress, forge: { ...player.progress.forge, [same.id]: forge } };
  }
  // The staff of a beast and the short bow, twins of what the others carry.
  const twin = now0 && (branch === "naturalist" && picks[0] === 1 ? stavesOf(now0.id)[beast ?? 0] ?? nearTwin((item) => item.beast === BEAST_IDS[beast ?? 0], level) : branch === "hunter" && picks[0] === 2 ? shortOf(now0.id) ?? nearTwin((item) => item.short === true, level) : null);
  if (twin) {
    player.equipment = { ...player.equipment, weapon: ITEMS[twin] };
    player.equippedWeapon = ITEMS[twin];
    player.progress = { ...player.progress, forge: { ...player.progress.forge, [twin]: forge } };
  }
  if (branch === "guardian") {
    const worn = shieldFor(level);
    if (level > 1 || picks[0] === 0) { player.equipment = { ...player.equipment, shield: worn }; player.progress = { ...player.progress, forge: { ...player.progress.forge, [worn.id]: forge } }; }
  }
  const { shield: held } = player.equipment;
  if (bare) player.equipment = { ...player.equipment, head: null, armor: null, legs: null, boots: null, shield: held };
  // Points and skills as somebody of that level has them.
  // Every spell in steady use is as high as whoever casts it.
  const spells = Object.fromEntries([0, 1, 2, 3, 4, 5, 6, 7].map((slot) => [`${branch}_${slot}${picks[0]}`, spellReached(level)]).concat([["vita", spellReached(level)]]));
  player.progress = { ...player.progress, arts: picks, spells, ...(branch === "naturalist" ? { breeds: Object.fromEntries(KINDS.map((kind) => [kind, Math.max(0, BREEDS[kind].filter((breed) => breed.level <= level).length - 1)])) } : {}), ...(green ? {} : grownAt(branch, picks[0], level)), ...grown };
  const [magic, arm] = [Math.round(level * (["elemental", "curse", "classic", "naturalist"].includes(branch) ? 0.8 : 0.3)), 10 + Math.round(level * 0.7)];
  player.skills = { ...player.skills, magic: { level: magic, tries: 0 }, sword: { level: arm, tries: 0 }, axe: { level: arm, tries: 0 }, club: { level: arm, tries: 0 }, distance: { level: arm, tries: 0 }, shielding: { level: arm, tries: 0 } };
  if (magicLevel) player.skills.magic = { level: magicLevel, tries: 0 };
  const monsters: MapMonster[] = [];
  foes.forEach((templateId, i) => {
    const a = random() * 0.5 + (i / foes.length) * Math.PI * 2;
    for (let d = 4; d < 8; d += 0.5) { const [x, y] = [Math.round(player.x + Math.sin(a) * d), Math.round(player.y + Math.cos(a) * d)]; if (open(x, y) && !monsters.some((m) => m.x === x && m.y === y)) { const { maxHp } = MONSTERS[templateId]; const far = { uid: `${hall ? "crawl_" : ""}t${i}`, templateId, ...PAST, hp: maxHp, maxHp }; monsters.push({ ...(grade > 0 ? grow(far, grade * 2) : wild ? grow(far, growthOf(level, far)) : far), x, y }); break; } }
  });
  let felled = 0;
  const env: Env = { lang: "pt", random, fell: (s, m) => { felled += 1; return { ...s, monsters: s.monsters.filter((o) => o.uid !== m.uid) }; } };
  let s = { player, monsters, activeMonsterUid: monsters[0]?.uid ?? null, quests: [], logs: [], nextLogId: 1, hunt: null } as unknown as GameState;
  let now = night ? 1_000_000 : 1_440_000;
  let sips = potions, sipAt = 0, walkAt = 0;
  const start = now;
  // Bottles of mana are on a clock of their own.
  let gulpAt = 0;
  const casts: Record<string, number> = {};
  let readied: Record<string, number> = {};
  while (now - start < limit * 1000) {
    now += 100;
    const was = readied; s = pulse(s, now, env).state; readied = battleOf(s).ready; for (const id in readied) if ((readied[id] ?? 0) > now && readied[id] !== was[id]) casts[id] = (casts[id] ?? 0) + 1;
    if (s.player.dead) return { won: false, seconds: (now - start) / 1000, left: 0, felled, casts };
    const alive = s.monsters.filter((m) => !m.uid.includes("~"));
    if (alive.length === 0) return { won: true, seconds: (now - start) / 1000, left: s.player.hp / s.player.maxHp, felled, casts };
    if (Math.floor(now / 100) % 3) continue; // Nobody presses ten keys a second.
    if (idle) { if (battleOf(s).chase !== s.activeMonsterUid || !s.monsters.some((m) => m.uid === s.activeMonsterUid)) s = aimAt(s, alive[0].uid, now, env).state; continue; }
    const p = s.player;
    const near = alive.filter((m) => farBetween(m, p) < 3).length;
    if (!s.monsters.some((m) => m.uid === s.activeMonsterUid) || !battleOf(s).chase) s = aimAt(s, [...alive].sort((m, n) => farBetween(m, p) - farBetween(n, p))[0].uid, now, env).state;
    // The servants first, when the boss hides behind them.
    const lords = Object.entries(battleOf(s).foes).filter(([, mind]) => mind.act?.kind === "brood").map(([uid]) => uid);
    const servant = lords.length > 0 && !s.activeMonsterUid?.includes("~") ? s.monsters.find((m) => m.hp > 0 && m.uid.includes("~")) : undefined;
    if (servant) s = aimAt(s, servant.uid, now, env).state;
    const target = s.monsters.find((m) => m.uid === s.activeMonsterUid);
    if (potions > 0 && p.mana < p.maxMana * 0.3 && p.hp > p.maxHp * 0.45 && now > gulpAt) { gulpAt = now + 7000; s = { ...s, player: { ...s.player, mana: Math.min(p.maxMana, p.mana + p.maxMana * 0.3) } }; continue; }
    if (sips > 0 && p.hp < p.maxHp * 0.4 && now > sipAt) { sips -= 1; sipAt = now + (level < 20 ? 6000 : 5500); s = { ...s, player: { ...p, hp: Math.min(p.maxHp, p.hp + p.maxHp * (level < 10 ? 0.3 : level < 20 ? 0.38 : 0.45)) } }; }
    // Steps out of the red ground.
    const b = battleOf(s);
    if (moves && now > walkAt && !lasts(b.curses.root, now)) {
      const danger = b.coming.filter((c) => c.kind === "trick" && c.at - now < (c.trick.safe ? 2200 : 800));
      const inside = (x: number, y: number) => danger.some((c) => c.kind === "trick" && covers(c.trick.shape, c, c.trick.reach, c.angle, { x, y }) && !sheltered(c.trick, { x, y }));
      const shelter = danger.flatMap((c) => (c.kind === "trick" ? c.trick.safe ?? [] : [])).sort((u, v) => farBetween(u, p) - farBetween(v, p))[0];
      if (inside(p.x, p.y) && random() < 0.75) {
        const way = ([["east", 1, 0], ["west", -1, 0], ["south", 0, 1], ["north", 0, -1]] as [Direction, number, number][]).map(([dir, dx, dy]) => ({ dir, x: p.x + dx, y: p.y + dy })).filter((t) => open(t.x, t.y) && !s.monsters.some((m) => m.x === t.x && m.y === t.y)).sort((u, v) => Number(inside(u.x, u.y)) - Number(inside(v.x, v.y)) || (shelter ? farBetween(u, shelter) - farBetween(v, shelter) : random() - 0.5))[0];
        if (way) { s = { ...s, player: { ...s.player, x: way.x, y: way.y, facing: way.dir } }; walkAt = now + 210; continue; }
      }
    }
    // Behind a wall of fire one walks to where their way round is the longest: right through it, when they have come about.
    const wall = b.zones.find((zone) => zone.angle !== undefined);
    if (kite && wall && now > walkAt && near > 0 && b.breath > now && !lasts(b.curses.root, now)) {
      const stands = new Set(wallOf(wall, wall.wide ?? ARTS[wall.art].fx.wall ?? 3).map((t) => `${t.x},${t.y}`));
      const way = (from: { x: number; y: number }) => {
        const seen = new Set([`${from.x},${from.y}`]); let edge = [from];
        for (let n = 0; n < 12; n += 1) { if (edge.some((t) => alive.some((m) => Math.max(Math.abs(m.x - t.x), Math.abs(m.y - t.y)) === 0))) return n; edge = edge.flatMap((t) => [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([i, j]) => ({ x: t.x + i, y: t.y + j }))).filter((t) => { const key = `${t.x},${t.y}`; if (seen.has(key) || stands.has(key) || !open(t.x, t.y)) return false; seen.add(key); return true; }); }
        return 12;
      };
      const options = ([["east", 1, 0], ["west", -1, 0], ["south", 0, 1], ["north", 0, -1]] as [Direction, number, number][]).map(([dir, dx, dy]) => ({ dir, x: p.x + dx, y: p.y + dy, on: { x: p.x + dx * 2, y: p.y + dy * 2 } })).filter((t) => open(t.x, t.y) && !alive.some((m) => m.x === t.x && m.y === t.y));
      const best = options.map((t) => ({ ...t, long: stands.has(`${t.x},${t.y}`) ? (open(t.on.x, t.on.y) ? way(t.on) : 0) : way(t) })).sort((u, v) => v.long - u.long)[0];
      if (best && best.long > way(p)) { s = { ...s, player: { ...s.player, x: best.x, y: best.y, facing: best.dir } }; walkAt = now + 260; continue; }
    }
    // Those who fight from afar keep their distance.
    if (kite && now > walkAt && near > 0 && b.breath > now && !lasts(b.curses.root, now)) {
      const gap = (x: number, y: number) => Math.min(...alive.map((m) => farBetween(m, { x, y })));
      const way = ([["east", 1, 0], ["west", -1, 0], ["south", 0, 1], ["north", 0, -1]] as [Direction, number, number][]).map(([dir, dx, dy]) => ({ dir, x: p.x + dx, y: p.y + dy })).filter((t) => open(t.x, t.y) && Math.abs(t.x - FIELD.x) < 9 && Math.abs(t.y - FIELD.y) < 7 && !s.monsters.some((m) => m.x === t.x && m.y === t.y)).sort((q, w) => gap(w.x, w.y) - gap(q.x, q.y))[0];
      if (way && gap(way.x, way.y) >= gap(p.x, p.y)) { s = { ...s, player: { ...s.player, x: way.x, y: way.y, facing: way.dir } }; walkAt = now + 260; continue; }
    }
    if (b.wanted) continue;
    if (target && b.chase !== target.uid && (["guardian", "berserker", "assassin"].includes(branch) || farBetween(target, p) > 6)) s = aimAt(s, target.uid, now, env).state;
    if (branch === "curse" && near > 0) { const veil = raiseVeil(s, now, env); if (veil.ok) s = veil.state; }
    const bar = kit(p);
    const usable = bar.filter((a) => a && (b.ready[a.id] ?? 0) <= now && p.mana >= p.maxMana * 0.14);
    if (clever) usable.sort((u, v) => v!.wait - u!.wait);
    const choose = usable.find((a) => a?.shape === "ally" && !b.pets.some((pet) => pet.art === a.id) && b.pets.length < 3) ?? usable.find((a) => {
      if (!a) return false;
      const e = a.fx;
      if (e.human) return b.form?.id === "stag" && p.hp > p.maxHp * 0.9;
      if (a.shape === "ally") return false;
      if (e.form === "stag") return p.hp < p.maxHp * 0.45 && !b.form;
      if (clever && e.form) return !b.form || b.form.until <= now ? e.form !== "wolf" || !p.equippedWeapon?.beast || (b.way?.n ?? 0) >= 4 : false;
      if (clever && e.rouse) return (b.way?.n ?? 0) <= 2 && !(b.form && b.form.until > now) && near > 0;
      if (e.heal && e.heal >= 0.2 && a.power === 0) return p.hp < p.maxHp * ((a.slot === 3 || a.slot === 7) ? 0.4 : 0.72);
      if (a.shape === "back") return near > 0 && p.hp < p.maxHp * (e.stun ? 0.9 : 0.6);
      if (e.undying) return p.hp < p.maxHp * 0.3;
      if (e.might || e.aegis) return !lasts(b.buffs[e.might ? "might" : "aegis"], now + 2000) && near > 0;
      if (e.flow) return !lasts(b.buffs.flow, now) && p.hp < p.maxHp * 0.85;
      if (e.shield || e.reflect || e.regen) return p.hp < p.maxHp * 0.8 && near > 0;
      if (e.hide) return p.hp < p.maxHp * 0.3;
      if (e.pay) return p.hp > p.maxHp * 0.6;
      if (e.feast) return (p.hp < p.maxHp * 0.7 || p.mana < p.maxMana * 0.5) && Object.values(b.foes).some((mind) => mind.dot);
      if (e.dodge) return near > 0;
      if (e.exec && (a.slot === 3 || a.slot === 7)) return Boolean(target && target.hp < target.maxHp * 0.35);
      if ((a.slot === 3 || a.slot === 7) && alive.length > 1 && ["around", "cone"].includes(a.shape)) return near >= Math.min(2, alive.length);
      if (needsFoe(a) && !target) return false;
      if (["around", "zone"].includes(a.shape) && !e.aim) return near >= 1;
      return !needsFoe(a) || !target || farBetween(target, p) <= spanOf(a) + 1.5;
    });
    if (process.env.SAY && choose && b.breath <= now) console.log(((now - start) / 1000).toFixed(1), choose.name, Math.round((p.mana / p.maxMana) * 100), b.form?.id, b.way?.n);
    if (choose && b.breath <= now) { s = cast(s, choose.id, now, env).state; }
  }
  return { won: false, seconds: limit, left: s.player.hp / s.player.maxHp, felled, casts };
}
export const usual = (level: number): string[] => Object.values(MONSTERS).filter((m) => !m.boss && m.level === level && !m.id.startsWith("echo_")).map((m) => m.id);
