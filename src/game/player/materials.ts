import type { MaterialId, PlayerState } from "../types";

/** The player without that much of a material, or null when there is not enough. */
export function spendMaterial(player: PlayerState, id: MaterialId, qty: number): PlayerState | null {
  const have = player.progress.materials[id] ?? 0;
  if (have < qty) return null;
  return { ...player, progress: { ...player.progress, materials: { ...player.progress.materials, [id]: have - qty } } };
}
