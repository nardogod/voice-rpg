import { createInitialState as bare, createStarterEquipment } from "../src/game/helpers.ts";
import { BRANCHES, ITEMS, VOCATIONS } from "../src/game/content/data.ts";
import type { BranchId, GameState, InventoryEntry, Lang, VocationId } from "../src/game/types.ts";

/**
 * A real character begins with its weapon and nothing else. Most rules want somebody with clothes on, a
 * few coins and something in the bag and the Depot to try them on: this is that person.
 */
const EXTRAS: Record<VocationId, (branch: BranchId) => (keyof typeof ITEMS)[]> = {
  knight: (branch) => (branch === "berserker" ? ["club", "wooden_club"] : ["hand_axe", "wooden_club"]), mage: () => ["wand_of_dragonbreath"], healer: () => ["moonlight_rod"], archer: () => ["hunter_bow", "training_bow"],
};
export const createStarterDepot = (): InventoryEntry[] => ["wand_of_decay", "necrotic_rod", "axe", "hatchet", "studded_club", "mace", "chain_armor", "brass_shield"].map((id) => ({ item: ITEMS[id], qty: 1 }));
/** The same Guardian on the trail of the club, for the rules that want a weapon in the hand. */
export const withClub = (state: GameState): GameState => ({ ...state, player: { ...state.player, equippedWeapon: ITEMS.club, equipment: { ...state.player.equipment, weapon: ITEMS.club }, progress: { ...state.player.progress, arts: [2] } } });
export function createInitialState(vocation: VocationId, started: boolean, lang: Lang, branchId?: BranchId): GameState {
  const state = bare(vocation, started, lang, branchId);
  const { branch } = state.player;
  const weapon = BRANCHES[branch].starterWeapon;
  const gear = createStarterEquipment(VOCATIONS[vocation], weapon);
  const inventory: InventoryEntry[] = [{ item: ITEMS.gold_coin, qty: 20 }, { item: ITEMS.health_potion, qty: 1 }, ...EXTRAS[vocation](branch).filter((id) => id !== weapon.id).map((id) => ({ item: ITEMS[id], qty: 1 }))];
  if (branch === "berserker" && gear.shield) inventory.push({ item: gear.shield, qty: 1 });
  return { ...state, depot: createStarterDepot(), player: { ...state.player, gold: 20, equipment: branch === "berserker" ? { ...gear, shield: null } : branch === "guardian" ? { ...gear, weapon: null } : gear, inventory } };
}
