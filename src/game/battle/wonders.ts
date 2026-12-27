import { ITEMS, MONSTERS } from "../content/data";
import { DEPTHS, TREASURES } from "../content/depths";
import { SIGNATURES } from "../content/signatures";
import { trailIndex } from "../player/mastery";
import type { PlayerState } from "../types";

/** A find worth stopping for: a pillar of light where it fell, a sound, a card on the screen and a word to the friends. */
export interface Wonder { id: number; itemId: string; x: number; y: number; at: number; /** The rarest: a longer light, and the friends hear of it. */ great: boolean; /** The friend who found it. */ by?: string }
export const WONDER_MS = { fine: 2600, great: 6000 };
const HOARD = new Set(TREASURES.map(({ id }) => id));
/** How much noise a drop deserves. A boss leaves good things often, so there only the gear counts. */
export function worthOf(itemId: string, chance: number, boss = false): "great" | "fine" | null {
  const item = ITEMS[itemId];
  if (HOARD.has(itemId)) return "great";
  if (item.visual.shape === "key") return chance < 0.5 ? "fine" : null;
  if (item.kind === "consumable" || item.kind === "product" || item.kind === "coin") return null;
  if (boss) return chance <= 0.2 ? "great" : chance < 0.5 ? "fine" : null;
  return chance <= 0.03 ? "great" : chance <= 0.06 ? "fine" : null;
}
export const wonderColor = (wonder: Pick<Wonder, "itemId" | "great">): string => (ITEMS[wonder.itemId].visual.shape === "key" ? "#ffd84a" : wonder.great ? "#ff9a3a" : "#7ab8ff");

let seq = 0;
let list: Wonder[] = [];
let card: Wonder | null = null;
const listeners = new Set<() => void>();
const heralds = new Set<(wonder: Wonder) => void>();
export function celebrate(itemId: string, spot: { x: number; y: number }, great: boolean, by?: string, now = Date.now()): void {
  const wonder: Wonder = { id: (seq += 1), itemId, x: spot.x, y: spot.y, at: now, great, ...(by ? { by } : {}) };
  list = [...list.filter(({ at }) => now - at < WONDER_MS.great), wonder].slice(-8);
  // A greater one is not covered by a smaller one of the same moment.
  if (!card || now - card.at > 900 || great || !card.great) card = wonder;
  for (const tell of heralds) tell(wonder);
  for (const listener of listeners) listener();
}
export const wondersNow = (now = Date.now()): Wonder[] => (list.length === 0 ? list : (list = list.filter(({ at, great }) => now - at < WONDER_MS[great ? "great" : "fine"])));
export const cardNow = (): Wonder | null => card;
export const closeCard = (): void => { card = null; for (const listener of listeners) listener(); };
export const onWonder = (listener: () => void): (() => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };
/** Whoever has to tell the friends, or play the sound. */
export const herald = (tell: (wonder: Wonder) => void): (() => void) => { heralds.add(tell); return () => { heralds.delete(tell); }; };

/** Once in so many kills any creature carries something it has no business with. */
export const SURPRISE = 1 / 250;
export function surpriseOf(player: PlayerState, templateId: string, random: () => number): { itemId: string; qty: number; chance: number } | null {
  const { level } = MONSTERS[templateId];
  if (level < 2 || random() >= SURPRISE) return null;
  const own = SIGNATURES[player.branch][trailIndex(player)];
  const keys = DEPTHS.filter((depth) => Math.abs(depth.level - level) <= 6);
  // The ring of the own trail for whoever is near its level and has none; a key for everybody else.
  const has = player.equippedRing?.id === own.ring || player.inventory.some(({ item }) => item.id === own.ring);
  if (!has && own.level <= level + 4 && random() < 0.5) return { itemId: own.ring, qty: 1, chance: SURPRISE };
  const key = keys[Math.floor(random() * keys.length)];
  return key ? { itemId: `${key.id}_key`, qty: 1, chance: SURPRISE } : null;
}

/** So many of one kind in a short while, and the next one to come back is a champion. */
export const CHAMPION_AFTER = 12;
const CHAMPION_WITHIN = 15 * 60_000;
const falls = new Map<string, number[]>();
export function champions(templateId: string, now = Date.now()): boolean {
  const recent = [...(falls.get(templateId) ?? []).filter((at) => now - at < CHAMPION_WITHIN), now];
  const due = recent.length >= CHAMPION_AFTER;
  falls.set(templateId, due ? [] : recent);
  return due;
}
