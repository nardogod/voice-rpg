import { gearFits } from "../combat/weapons";
import { ITEMS } from "../content/data";
import { sellPrice } from "../player/progress";
import type { BranchId, MaterialId, PlayerState, VocationId } from "../types";
import { prizeOf, seededFor } from "./crawl";

/**
 * Sharing what a group found. Gold is split, materials are for everybody, and each item is wanted or
 * passed by each one: among those who want it, whoever can wear it comes first, and luck decides.
 */
export const ROLL_MS = 30_000;
export interface GroupPrize { golden: boolean; gold: number; materials: Partial<Record<MaterialId, number>>; items: { id: string; qty: number }[] }
export interface GroupMember { id: string; vocation: VocationId; branch: BranchId }
export type Wants = Record<string, (boolean | null)[]>;

export function groupPrize(player: PlayerState): GroupPrize {
  const { loot, ...rest } = prizeOf(player, seededFor(`${player.run!.group}:chest`));
  return { ...rest, items: Object.entries(loot).map(([id, qty]) => ({ id, qty })).sort((a, b) => ITEMS[b.id].value - ITEMS[a.id].value || a.id.localeCompare(b.id)) };
}

/** Potions and keys fit anybody; gear fits its class. */
export const fits = (member: Pick<GroupMember, "vocation" | "branch">, id: string): boolean =>
  ITEMS[id].kind === "consumable" || ITEMS[id].kind === "ring" || gearFits(member as unknown as PlayerState, ITEMS[id]);

/** The winner of each item, or an empty name when nobody wanted it. */
export function winnersOf(runId: string, prize: GroupPrize, members: GroupMember[], wants: Wants): string[] {
  return prize.items.map((item, index) => {
    const asked = members.filter((member) => wants[member.id]?.[index] === true);
    const able = asked.filter((member) => fits(member, item.id));
    const roll = (member: GroupMember) => seededFor(`${runId}:${index}:${member.id}`)();
    return [...(able.length > 0 ? able : asked)].sort((a, b) => roll(b) - roll(a) || a.id.localeCompare(b.id))[0]?.id ?? "";
  });
}

/** What one member carries out. Items nobody wanted are sold and join the gold. */
export function shareOf(id: string, prize: GroupPrize, winners: string[], people: number): { golden: boolean; gold: number; materials: GroupPrize["materials"]; loot: Record<string, number> } {
  const unwanted = prize.items.reduce((sum, item, index) => sum + (winners[index] === "" ? sellPrice(ITEMS[item.id]) * item.qty : 0), 0);
  const loot: Record<string, number> = {};
  prize.items.forEach((item, index) => { if (winners[index] === id) loot[item.id] = (loot[item.id] ?? 0) + item.qty; });
  return { golden: prize.golden, gold: Math.floor((prize.gold + unwanted) / Math.max(1, people)), materials: prize.materials, loot };
}

// ---------------------------------------------------------------- who the monster is after

/** Threat by monster and by player. Blows count, the Guardian's three times; healing counts half, everywhere. */
export type Threat = Record<string, Record<string, number>>;
export function addThreat(threat: Threat, uid: string, id: string, amount: number, branch?: BranchId): Threat {
  const row = threat[uid] ?? {};
  return { ...threat, [uid]: { ...row, [id]: (row[id] ?? 0) + amount * (branch === "guardian" ? 3 : 1) } };
}
export function healThreat(threat: Threat, id: string, amount: number): Threat {
  return Object.fromEntries(Object.entries(threat).map(([uid, row]) => [uid, { ...row, [id]: (row[id] ?? 0) + amount * 0.5 }]));
}

/** A monster changes its mind only for somebody clearly worse, so it does not spin around. */
const SWAP = 1.15;
export function pickTarget(row: Record<string, number>, present: string[], current?: string): string | null {
  const alive = present.filter((id) => (row[id] ?? 0) > 0).sort((a, b) => row[b] - row[a] || a.localeCompare(b));
  if (alive.length === 0) return current && present.includes(current) ? current : null;
  if (current && alive.includes(current) && row[alive[0]] < row[current] * SWAP) return current;
  return alive[0];
}
