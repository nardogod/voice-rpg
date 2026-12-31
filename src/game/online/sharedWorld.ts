import { ascended } from "../battle/ascend";
import { plainLook } from "../battle/breeds";
import { ARTS, GIFTS } from "../battle/arts";
import type { Happening } from "../battle/engine";
import type { Pet, Zone } from "../battle/state";
import { MAP_H, MAP_W, MONSTERS } from "../content/data";
import { grow, rally } from "../combat/might";
import type { DamageElement, MapMonster } from "../types";

/**
 * What makes the world the same one on every screen. A monster in a fight is moved by one player only, the one it is
 * after, who tells the others where it is; the dead are on a list everybody shares, with the time each comes back; and
 * whatever a player does in a fight is shown to the friends near by.
 */
export interface GonePacket { type: "gone"; packetId: string; id: string; /** Just arrived, and wants to hear the list of the others. */ ask?: boolean; list: Gone[]; updatedAt: number }
/** Who is dead, how long until it is back, and whether a rare one comes. */
/** The great ones of the open world sleep for hours, everybody else for minutes. */
export const LONGEST_REST = 6 * 3_600_000;
export const isLord = (uid: string): boolean => uid.startsWith("lord_");
export type Gone = [uid: string, left: number, rare: 0 | 1];
export type Foe = [uid: string, templateId: string, x: number, y: number, hp: number, maxHp: number, rare: 0 | 1, pack: number, grown?: number];
export interface ScenePacket { type: "scene"; packetId: string; id: string; /** The dungeon it happens in. */ run?: string; foes: Foe[]; pets: [id: string, look: string, x: number, y: number, west: 0 | 1, life?: number][]; zones: [id: number, art: string, x: number, y: number, left: number, angle?: number, wide?: number, two?: 0 | 1][]; updatedAt: number }
export interface ShowPacket { type: "show"; packetId: string; id: string; run?: string; events: Happening[]; updatedAt: number }
export type SharedPacket = GonePacket | ScenePacket | ShowPacket;

/** Beyond this nobody sees what happens. */
export const NEAR = 26;
export const SCENE_MS = 250;
/** Without news for this long, a monster is free again. */
export const CLAIM_MS = 1400;
const MOST_EVENTS = 40;

// ---------------------------------------------------------------- reading what arrives

type Row = Record<string, unknown>;
const num = (v: unknown, min: number, max: number): number | null => (typeof v === "number" && Number.isFinite(v) && v >= min && v <= max ? v : null);
const text = (v: unknown, max: number): string | null => (typeof v === "string" && v.length > 0 ? v.slice(0, max) : null);
const X = (v: unknown) => num(v, -2, MAP_W + 2);
const Y = (v: unknown) => num(v, -2, MAP_H + 2);
const spot = (v: unknown): { x: number; y: number } | null => { const row = v as Row | null; if (!row || typeof row !== "object") return null; const [x, y] = [X(row.x), Y(row.y)]; return x === null || y === null ? null : { x, y }; };
const color = (v: unknown): string => (typeof v === "string" && /^#[0-9a-f]{3,8}$/i.test(v) ? v : "#ffffff");
const ELEMENTS: DamageElement[] = ["physical", "fire", "ice", "energy", "earth", "holy", "death"];
const element = (v: unknown): DamageElement => (ELEMENTS.includes(v as DamageElement) ? (v as DamageElement) : "physical");
const art = (v: unknown): { art?: string } => (typeof v === "string" && Object.hasOwn(ARTS, v) ? { art: v } : {});

/** One thing to show, checked: it comes from a public room and is drawn as it is. */
function readEvent(raw: unknown, by: string): Happening | null {
  const row = raw as Row | null;
  if (!row || typeof row !== "object") return null;
  const at = spot(row);
  switch (row.kind) {
    case "cast": { const known = typeof row.art === "string" && Object.hasOwn(ARTS, row.art) ? ARTS[row.art] : null; const angle = num(row.angle, -10, 10); return known && at && angle !== null ? { kind: "cast", art: row.two === true ? ascended(known) : known, ...at, to: spot(row.to), angle, by } : null; }
    case "swing": { const [to, from] = [spot(row.to), spot(row.from)]; return to && from ? { kind: "swing", to, from, by } : null; }
    case "ground": { const shape = row.shape === "line" || row.shape === "cone" ? row.shape : "around"; const [reach, angle, ms] = [num(row.reach, 0, 12), num(row.angle, -10, 10), num(row.ms, 0, 5000)]; return at && reach !== null && angle !== null && ms !== null ? { kind: "ground", shape, ...at, reach, angle, ms, color: color(row.color), ...(row.foe === true ? { foe: true } : {}), ...art(row.art) } : null; }
    case "bolt": { const [from, to, ms] = [spot(row.from), spot(row.to), num(row.ms, 0, 3000)]; return from && to && ms !== null ? { kind: "bolt", from, to, ms, element: element(row.element), color: row.color === "" ? "" : color(row.color), ...art(row.art) } : null; }
    case "burst": { const size = num(row.size, 0, 3); const uid = text(row.uid, 40); return at && size !== null ? { kind: "burst", ...at, size, element: element(row.element), color: color(row.color), ...(uid ? { uid } : {}), ...art(row.art) } : null; }
    case "boon": { const to = text(row.to, 64); return at ? { kind: "boon", ...at, ...(to ? { to } : {}), by, gifts: GIFTS.filter((gift) => Array.isArray(row.gifts) && row.gifts.includes(gift)), heal: row.heal === true } : null; }
    case "taunt": { const reach = num(row.reach, 0, 12); return at && reach !== null ? { kind: "taunt", ...at, reach, by, foes: (Array.isArray(row.foes) ? row.foes.slice(0, 24) : []).flatMap((entry) => { const [uid, where] = [text((entry as Row | null)?.uid, 60), spot(entry)]; return uid && where ? [{ uid, ...where }] : []; }) } : null; }
    case "flay": { const uid = text(row.uid, 60); return at && uid ? { kind: "flay", uid, ...at } : null; }
    case "say": { const [uid, said] = [text(row.uid, 40), text(row.text, 60)]; return at && uid && said ? { kind: "say", uid, ...at, text: said } : null; }
    case "number": { const said = text(row.text, 12); const splat = row.splat === "miss" || row.splat === "pet" || row.splat === "venom" || row.splat === "heal" || row.splat === "hit" ? row.splat : row.splat === "mine" ? "hit" : undefined; return at && said ? { kind: "number", ...at, text: said, color: color(row.color), ...(splat ? { splat } : {}) } : null; }
    default: return null;
  }
}
export function readShared(row: Row, packetId: string, id: string, updatedAt: number): SharedPacket | null {
  const run = text(row.run, 64);
  const list = <T>(v: unknown, most: number, read: (entry: unknown[]) => T | null): T[] => (Array.isArray(v) ? v.slice(0, most).flatMap((entry) => { const got = Array.isArray(entry) ? read(entry) : null; return got ? [got] : []; }) : []);
  if (row.type === "gone") return { type: "gone", packetId, id, updatedAt, ...(row.ask === true ? { ask: true } : {}), list: list(row.list, 300, ([uid, left, rare]) => { const [u, l] = [text(uid, 40), num(left, 0, LONGEST_REST)]; return u && l !== null && (l <= 900_000 || isLord(u)) ? [u, l, rare === 1 ? 1 : 0] as Gone : null; }) };
  if (row.type === "scene") return {
    type: "scene", packetId, id, updatedAt, ...(run ? { run } : {}),
    foes: list(row.foes, 24, ([uid, tpl, x, y, hp, maxHp, rare, pack, grown]) => { const [u, t, a, b, h, m] = [text(uid, 60), text(tpl, 40), X(x), Y(y), num(hp, 0, 999_999), num(maxHp, 1, 999_999)]; return u && t && Object.hasOwn(MONSTERS, t) && a !== null && b !== null && h !== null && m !== null ? [u, t, Math.round(a), Math.round(b), h, m, rare === 1 ? 1 : 0, Math.floor(num(pack, 1, 4) ?? 1), Math.floor(num(grown, 0, 8) ?? 0)] as Foe : null; }),
    pets: list(row.pets, 8, ([pet, look, x, y, west, life]) => { const [p, l, a, b] = [text(pet, 30), text(look, 40), X(x), Y(y)]; return p && l && (l === "me" || Object.hasOwn(MONSTERS, plainLook(l))) && a !== null && b !== null ? [p, l, a, b, west === 1 ? 1 : 0, num(life, 0, 1) ?? 1] as ScenePacket["pets"][number] : null; }),
    zones: list(row.zones, 8, ([zone, name, x, y, left, turn, wide, two]) => { const [z, n, a, b, l] = [num(zone, 0, 1e9), text(name, 40), X(x), Y(y), num(left, 0, 60_000)]; return z !== null && n && Object.hasOwn(ARTS, n) && a !== null && b !== null && l !== null ? [z, n, a, b, l, num(turn, -7, 7) ?? 0, Math.floor(num(wide, 0, 9) ?? 0), two === 1 ? 1 : 0] as ScenePacket["zones"][number] : null; }),
  };
  if (row.type === "show") return { type: "show", packetId, id, updatedAt, ...(run ? { run } : {}), events: Array.isArray(row.events) ? row.events.slice(0, MOST_EVENTS).flatMap((event) => { const got = readEvent(event, id); return got ? [got] : []; }) : [] };
  return null;
}

// ---------------------------------------------------------------- writing what leaves

/** What of a fight the friends get to see, as small as it goes. A blow says where it came from. */
export function toShow(out: readonly Happening[], from: { x: number; y: number }): Happening[] {
  const kept = out.flatMap((event): unknown[] => {
    if (event.kind === "cast") return [{ ...event, art: event.art.id, ...(event.art.second ? { two: true } : {}) }];
    if (event.kind === "swing") return [{ ...event, from: { x: from.x, y: from.y } }];
    return event.kind === "ground" || event.kind === "bolt" || event.kind === "burst" || event.kind === "say" || event.kind === "boon" || event.kind === "number" || event.kind === "flay" || event.kind === "taunt" ? [event] : [];
  });
  return kept.slice(-MOST_EVENTS) as Happening[];
}

// ---------------------------------------------------------------- the dead

/** A friend still fighting something that is dead here has not heard yet, unless it was about to come back anyway. */
const REVIVES_MS = 5000;
export const isGhost = (gone: ReadonlyMap<string, Rest>, uid: string, now: number): boolean => (gone.get(uid)?.at ?? 0) - now > REVIVES_MS;

export interface Rest { at: number; rare: boolean }
export const goneList = (gone: ReadonlyMap<string, Rest>, now: number): Gone[] => [...gone].flatMap(([uid, { at, rare }]): Gone[] => (at > now ? [[uid, at - now, rare ? 1 : 0]] : [])).slice(0, 300);
/** Takes over what a friend knows of the dead. Two who disagree by a few seconds settle on the later time. Says whom to take off the map. */
export function learnGone(gone: Map<string, Rest>, list: readonly Gone[], now: number): string[] {
  const off: string[] = [];
  for (const [uid, left, rare] of list) {
    // About to stand up anyway: what the eyes see counts more.
    if (left < REVIVES_MS) continue;
    const known = gone.get(uid);
    if (known && known.at >= now + left) continue;
    gone.set(uid, { at: now + left, rare: rare === 1 });
    if (!known) off.push(uid);
  }
  return off;
}

// ---------------------------------------------------------------- whose monster it is

export interface Claim { by: string; until: number }
/** Two who woke the same monster at once: the one with the lower name keeps it, and both work that out alone. */
export const yieldsTo = (me: string, other: string): boolean => other < me;

/**
 * Puts the monsters a friend is moving into a list of monsters. `ownBlow` are those this player struck a moment ago: their
 * health here is ahead of what the friend knows. For the others the friend's number counts, or a lost blow would never heal.
 */
export function takeScene(monsters: MapMonster[], foes: readonly Foe[], ownBlow: (uid: string) => boolean): MapMonster[] {
  let next = monsters;
  for (const [uid, templateId, x, y, hp, maxHp, rare, pack, grown = 0] of foes) {
    const i = next.findIndex((monster) => monster.uid === uid);
    if (i < 0) { next = [...next, { uid, templateId, x, y, hp, maxHp, ...(rare ? { rare: true } : {}), ...(pack > 1 ? { pack } : {}), ...(grown > 0 ? { grown } : {}) }]; continue; }
    const known = grow(rally(next[i], pack), grown);
    const ours = ownBlow(uid) || (known.pack ?? 1) > pack;
    const now = { ...known, x, y, ...(ours ? {} : { hp, maxHp }) };
    if (now.x === next[i].x && now.y === next[i].y && now.hp === next[i].hp && now.maxHp === next[i].maxHp && now.pack === next[i].pack && now.grown === next[i].grown) continue;
    if (next === monsters) next = [...monsters];
    next[i] = now;
  }
  return next;
}

// ---------------------------------------------------------------- the allies and grounds of friends, for the painter

const scenes = new Map<string, { until: number; pets: Pet[]; zones: Zone[]; guests: MapMonster[] }>();
const numberOf = (id: string): number => [...id].reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) % 90_000, 7);
export function setScene(packet: ScenePacket, now: number): void {
  const base = (numberOf(packet.id) + 1) * 10_000;
  scenes.set(packet.id, {
    until: now + CLAIM_MS,
    pets: packet.pets.map(([id, look, x, y, west, life = 1]) => ({ id: `${packet.id}/${id}`, art: "", look: look === "me" ? "mirror_twin" : look, x, y, step: 0, blow: 0, west: west === 1, hp: Math.round(life * 100), maxHp: 100 })),
    zones: packet.zones.map(([id, name, x, y, left, angle, wide, two]) => ({ id: base + (id % 10_000), art: name, x, y, angle, ...(wide ? { wide } : {}), ...(two ? { two: true } : {}), until: now + left, next: Infinity, far: true })),
    guests: packet.foes.filter(([uid]) => uid.includes("~")).map(([uid, templateId, x, y, hp, maxHp]) => ({ uid, templateId, x, y, hp, maxHp })),
  });
}
export const dropScene = (id: string): void => { scenes.delete(id); };
export function friendsScene(now: number): { pets: Pet[]; zones: Zone[]; guests: MapMonster[] } | null {
  for (const [id, scene] of scenes) if (scene.until < now) scenes.delete(id);
  if (scenes.size === 0) return null;
  const all = [...scenes.values()];
  return { pets: all.flatMap((s) => s.pets), zones: all.flatMap((s) => s.zones), guests: all.flatMap((s) => s.guests) };
}

// ---------------------------------------------------------------- one clock for everybody

let ahead = 0;
/** The time of the world. Monsters stroll by it, so a computer whose clock is wrong would see them somewhere else. */
export const worldNow = (): number => Date.now() + ahead;
export async function setWorldClock(url: string, get: typeof fetch = fetch): Promise<void> {
  try {
    const from = Date.now();
    const date = Date.parse((await get(url, { method: "HEAD", cache: "no-store" })).headers.get("date") ?? "");
    const mine = (from + Date.now()) / 2;
    // The answer only counts whole seconds: less than two apart is the same time.
    if (Number.isFinite(date)) ahead = Math.abs(date + 500 - mine) > 2000 ? date + 500 - mine : 0;
  } catch { /* no net: its own clock has to do */ }
}
