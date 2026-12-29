import { LIGHT_SPELLS } from "../content/data";
import { PARTY_SPELLS } from "../content/partySpells";
import { canCastExetaRes, canCastExuraSio } from "../combat/coop";
import { RECALL_ID } from "../combat/escape";
import { kit, specials, trailOf } from "../battle/state";
import { SURGE_LEVELS } from "../content/surges";
import type { Art } from "../battle/arts";
import type { BarPlan, ItemDef, PlayerState } from "../types";
import { DEFAULT_KEYS, ROW, TAKEN } from "./barPlan";
import { hasLearnedSpell, stillTaught } from "./spells";

/**
 * The two rows of buttons on a computer. A slot holds a thing by what it is, not by its name: `art:0` is the first
 * spell of whatever trail is on, so changing trails keeps the order. Keys belong to the slot and not to what is in it.
 */
const DEFAULT_SLOTS: (string | null)[] = [
  "tool:hp", "tool:mp", "tool:torch", `cast:${RECALL_ID}`, "tool:chase", "tool:guard", "tool:aim", "rare:0", "rare:1", "rare:2",
  "art:0", "art:1", "art:2", "art:3", "art:4", "art:5", "art:6", "art:7", "art:8", "tool:surge",
];
const KIT_SIZE = 9;
const MODIFIERS = new Set(["shift", "control", "alt", "meta", "altgraph", "capslock", "dead", "unidentified", "process", "fn"]);

/** The name of a key. The numbers go by their place, so that Shift and French keyboards do not change them. */
export function keyName(event: { key: string; code?: string; shiftKey?: boolean }): string | null {
  const plain = /^(?:Digit|Numpad)(\d)$/.exec(event.code ?? "")?.[1] ?? event.key.toLowerCase();
  if (MODIFIERS.has(plain)) return null;
  return event.shiftKey ? `shift+${plain}` : plain;
}
const KEY_NAMES: Record<string, string> = { delete: "Del", insert: "Ins", backspace: "⌫", pageup: "PgUp", pagedown: "PgDn", home: "Home", end: "End" };
export const keyLabel = (key: string): string => { const plain = key.replace("shift+", ""); return `${key === plain ? "" : "⇧"}${KEY_NAMES[plain] ?? plain.toUpperCase()}`; };

/** The other beast staves in the bag, the best of each beast: one press and the next body is another. */
export function stavesAtHand(player: PlayerState): ItemDef[] {
  if (player.branch !== "naturalist" || trailOf(player) !== 1) return [];
  const best = new Map<string, ItemDef>();
  for (const { item } of player.inventory) if (item.beast && item.beast !== player.equippedWeapon?.beast && (item.minLevel ?? 1) <= player.level && (item.maxDmg ?? 0) > (best.get(item.beast)?.maxDmg ?? 0)) best.set(item.beast, item);
  return [...best.values()];
}
/** All that this character could put on the bar now. */
export function barEntries(player: PlayerState): string[] {
  const [sold, legend, written] = specials(player);
  const casts = [
    ...(canCastExuraSio(player) ? PARTY_SPELLS.filter(({ spell, branch }) => stillTaught(spell.id) && hasLearnedSpell(player, spell.id) && (!branch || branch === player.branch)).map(({ spell }) => spell.id) : []),
    ...(canCastExetaRes(player) && hasLearnedSpell(player, "exeta_res") ? ["exeta_res"] : []),
    ...LIGHT_SPELLS.filter(({ spell }) => hasLearnedSpell(player, spell.id)).map(({ spell }) => spell.id),
  ];
  return [
    ...Array.from({ length: KIT_SIZE }, (_, i) => `art:${i}`), ...(sold ? ["rare:0"] : []), ...(legend ? ["rare:1"] : []), ...(written ? ["rare:2"] : []),
    ...stavesAtHand(player).map(({ beast }) => `staff:${beast}`),
    "tool:hp", "tool:mp", "tool:torch", "tool:chase", "tool:guard", "tool:aim", ...(player.branch === "curse" ? ["tool:veil"] : []), ...(player.level >= SURGE_LEVELS[0] ? ["tool:surge"] : []), `cast:${RECALL_ID}`, ...casts.map((id) => `cast:${id}`),
  ];
}
/** The spell in an entry, or null while its place is shut. */
export function artOf(player: PlayerState, entry: string | null): Art | null {
  const [kind, at] = (entry ?? "").split(":");
  return kind === "art" ? (kit(player)[Number(at)] ?? null) : kind === "rare" ? (specials(player)[Number(at)] ?? null) : null;
}

/** The bar as it stands. What is new goes to the first free slot; what the player took off waits outside. */
export function barOf(player: PlayerState): { slots: (string | null)[]; keys: string[]; out: string[] } {
  const saved = player.progress?.bar;
  const mine = barEntries(player);
  const slots = (saved?.slots ?? DEFAULT_SLOTS).map((entry) => (entry && mine.includes(entry) ? entry : null));
  const out: string[] = [];
  for (const entry of mine) {
    if (slots.includes(entry)) continue;
    const free = saved?.off.includes(entry) ? -1 : slots.indexOf(null);
    if (free >= 0) slots[free] = entry; else out.push(entry);
  }
  return { slots, keys: saved?.keys ?? DEFAULT_KEYS, out };
}
export const planFrom = (slots: (string | null)[], keys: string[], out: string[]): BarPlan => ({ slots, keys, off: out });

/** Puts what is in one slot, or outside the bar, on another. Whatever was there changes places with it. */
export function moveTo(player: PlayerState, from: number | string, to: number): BarPlan {
  const { slots, keys, out } = barOf(player);
  if (typeof from === "number") { [slots[from], slots[to]] = [slots[to], slots[from]]; return planFrom(slots, keys, out); }
  const pushed = slots[to];
  slots[to] = from;
  return planFrom(slots, keys, [...out.filter((entry) => entry !== from), ...(pushed ? [pushed] : [])]);
}
export function takeOff(player: PlayerState, slot: number): BarPlan {
  const { slots, keys, out } = barOf(player);
  const gone = slots[slot];
  slots[slot] = null;
  return planFrom(slots, keys, gone ? [...out, gone] : out);
}
/** The rows change places; the keys stay where they are. */
export function flipRows(player: PlayerState): BarPlan {
  const { slots, keys, out } = barOf(player);
  return planFrom([...slots.slice(ROW), ...slots.slice(0, ROW)], keys, out);
}
/** A new key for a slot. If another slot had it, the two trade keys. Null when the key has other work. */
export function bindKey(player: PlayerState, slot: number, key: string): BarPlan | null {
  if (key.replace("shift+", "") in TAKEN) return null;
  const { slots, keys, out } = barOf(player);
  const next = [...keys];
  const other = next.indexOf(key);
  if (other >= 0) next[other] = next[slot];
  next[slot] = key;
  return planFrom(slots, next, out);
}

/** The nine spells in the order of the bar: the numbers one says follow it. Those taken off come last. */
export function spokenKit(player: PlayerState): (Art | null)[] {
  const all = kit(player);
  const { slots } = barOf(player);
  const order = [...slots.slice(ROW), ...slots.slice(0, ROW)].filter((entry): entry is string => entry?.startsWith("art:") ?? false).map((entry) => Number(entry.slice(4)));
  return [...order, ...all.map((_, i) => i).filter((i) => !order.includes(i))].map((i) => all[i]);
}

/** What the open bar does with a slot; the screen sets it, the keyboard calls it. */
export const barHand: { press: ((slot: number, byKey: boolean) => void) | null } = { press: null };
