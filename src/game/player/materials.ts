import { getZoneAt } from "../helpers";
import { MATERIALS } from "./progress";
import type { Lang, MaterialId, PlayerState } from "../types";

/**
 * Materials live in two places. The crafting bag (`materials`) goes with the character and is lost on
 * death; the Depot (`stored`) is safe. The village works with both, so nothing is ever taken out.
 */
type Pile = Partial<Record<MaterialId, number>>;

export const countMaterials = (pile: Pile): number => Object.values(pile).reduce((sum, qty) => sum + qty, 0);

/** What the character has of a material, in the bag and in the Depot together. */
export const ownedMaterial = (player: PlayerState, id: MaterialId): number => (player.progress.materials[id] ?? 0) + (player.progress.stored[id] ?? 0);

export const hasMaterials = (player: PlayerState, cost: Pile): boolean => (Object.entries(cost) as [MaterialId, number][]).every(([id, qty]) => ownedMaterial(player, id) >= qty);

/** The player without that much of each material, or null when there is not enough. The bag, at risk, goes first. */
export function spendMaterials(player: PlayerState, cost: Pile): PlayerState | null {
  if (!hasMaterials(player, cost)) return null;
  const materials = { ...player.progress.materials };
  const stored = { ...player.progress.stored };
  for (const [id, qty] of Object.entries(cost) as [MaterialId, number][]) {
    const fromBag = Math.min(qty, materials[id] ?? 0);
    materials[id] = (materials[id] ?? 0) - fromBag;
    if (qty > fromBag) stored[id] = (stored[id] ?? 0) - (qty - fromBag);
  }
  return { ...player, progress: { ...player.progress, materials, stored } };
}

/** Puts the crafting bag, or one material of it, away in the Depot. */
export function storeMaterials(player: PlayerState, lang: Lang, only?: MaterialId): { ok: boolean; player: PlayerState; message: string } {
  const pt = lang === "pt";
  const no = (ptText: string, enText: string) => ({ ok: false, player, message: pt ? `REGRA BLOQUEADA: ${ptText}` : `RULE BLOCKED: ${enText}` });
  if (getZoneAt(player.x, player.y) !== "village") return no("O Depot só pode ser usado dentro da cidade (Vila Segura).", "The Depot can only be used inside the city (Safe Village).");
  const materials = { ...player.progress.materials };
  const stored = { ...player.progress.stored };
  let moved = 0;
  for (const [id, qty] of Object.entries(player.progress.materials) as [MaterialId, number][]) {
    if (qty <= 0 || (only && id !== only)) continue;
    stored[id] = (stored[id] ?? 0) + qty;
    delete materials[id];
    moved += qty;
  }
  if (moved === 0) return no("A bolsa de criação está vazia.", "The crafting bag is empty.");
  const what = only ? `${MATERIALS[only][pt ? "namePt" : "name"]} x${moved}` : pt ? `${moved} materiais` : `${moved} materials`;
  return { ok: true, player: { ...player, progress: { ...player.progress, materials, stored } }, message: pt ? `Guardado no Depot: ${what}. A forja usa direto de lá.` : `Put away in the Depot: ${what}. The forge takes them from there.` };
}
