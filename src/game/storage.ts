import { convertCoinStacks, ensureBackpackCoins, goldFromStacks } from "./coins";
import { ITEMS } from "./data";
import {
  isBranchId,
  migrateBranchId,
  migrateVocationId,
} from "./vocations";
import type {
  BranchId,
  EquipmentState,
  GameState,
  InventoryEntry,
  ItemDef,
  VocationId,
} from "./types";

export const SAVE_KEY = "voice-rpg-save-v1";
export const HUD_PREF_KEY = "voice-rpg-hud-minimized";

interface SavedStack {
  id: string;
  qty: number;
}

interface SavedEquipment {
  head: string | null;
  armor: string | null;
  legs: string | null;
  boots: string | null;
  weapon: string | null;
  shield: string | null;
  ring: string | null;
}

interface SavedCharacter {
  inventory: SavedStack[];
  equipment: SavedEquipment;
  gold?: number;
  branch?: BranchId;
}

interface SaveData {
  depot: SavedStack[];
  characters: Partial<Record<VocationId, SavedCharacter>>;
  selectedVocation?: VocationId;
  selectedBranch?: BranchId;
}

function storageAvailable(): boolean {
  try {
    return typeof localStorage !== "undefined";
  } catch {
    return false;
  }
}

function itemById(id: string | null | undefined): ItemDef | null {
  if (!id) return null;
  return ITEMS[id] ?? null;
}

function serializeInv(inv: InventoryEntry[]): SavedStack[] {
  return inv
    .filter((entry) => entry.qty > 0 && ITEMS[entry.item.id])
    .map((entry) => ({ id: entry.item.id, qty: entry.qty }));
}

function deserializeInv(rows: SavedStack[] | undefined): InventoryEntry[] {
  if (!Array.isArray(rows)) return [];
  const out: InventoryEntry[] = [];
  for (const row of rows) {
    const item = itemById(row?.id);
    const qty = Math.max(0, Math.floor(Number(row?.qty) || 0));
    if (!item || qty <= 0) continue;
    const existing = out.find((entry) => entry.item.id === item.id);
    if (existing) existing.qty += qty;
    else out.push({ item, qty });
  }
  return out;
}

function serializeEquipment(state: GameState): SavedEquipment {
  const eq = state.player.equipment;
  return {
    head: eq.head?.id ?? null,
    armor: eq.armor?.id ?? null,
    legs: eq.legs?.id ?? null,
    boots: eq.boots?.id ?? null,
    weapon: eq.weapon?.id ?? "",
    shield: eq.shield?.id ?? null,
    ring: state.player.equippedRing?.id ?? null,
  };
}

function deserializeEquipment(
  saved: SavedEquipment | undefined,
  fallback: EquipmentState,
): { equipment: EquipmentState; ring: ItemDef | null } {
  if (!saved) return { equipment: fallback, ring: null };
  const weapon = saved.weapon ? itemById(saved.weapon) : null;
  return {
    equipment: {
      head: itemById(saved.head),
      armor: itemById(saved.armor),
      legs: itemById(saved.legs),
      boots: itemById(saved.boots),
      weapon: weapon && weapon.kind === "weapon" ? weapon : saved.weapon ? fallback.weapon : null,
      shield: itemById(saved.shield),
    },
    ring: itemById(saved.ring),
  };
}

export function loadHudMinimized(): boolean {
  if (!storageAvailable()) return false;
  try {
    return localStorage.getItem(HUD_PREF_KEY) === "1";
  } catch {
    return false;
  }
}

export function saveHudMinimized(minimized: boolean): void {
  if (!storageAvailable()) return;
  try {
    localStorage.setItem(HUD_PREF_KEY, minimized ? "1" : "0");
  } catch {
    // Safari private mode can throw; the panel still toggles for this session.
  }
}

function migrateCharacters(
  raw: Record<string, SavedCharacter> | undefined,
): Partial<Record<VocationId, SavedCharacter>> {
  const out: Partial<Record<VocationId, SavedCharacter>> = {};
  if (!raw || typeof raw !== "object") return out;
  for (const [key, character] of Object.entries(raw)) {
    const vocation = migrateVocationId(key);
    if (!vocation || !character) continue;
    const branch = migrateBranchId(vocation, character.branch);
    if (!out[vocation]) {
      out[vocation] = { ...character, branch };
    }
  }
  return out;
}

export function loadSaveData(): SaveData {
  if (!storageAvailable()) return { depot: [], characters: {} };
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return { depot: [], characters: {} };
    const parsed = JSON.parse(raw) as SaveData & { characters?: Record<string, SavedCharacter> };
    const characters = migrateCharacters(parsed.characters);
    const selectedVocation = migrateVocationId(parsed.selectedVocation) ?? undefined;
    const selectedBranch =
      selectedVocation && isBranchId(parsed.selectedBranch)
        ? migrateBranchId(selectedVocation, parsed.selectedBranch)
        : selectedVocation
          ? migrateBranchId(selectedVocation, characters[selectedVocation]?.branch)
          : undefined;
    return {
      depot: Array.isArray(parsed.depot) ? parsed.depot : [],
      characters,
      selectedVocation,
      selectedBranch,
    };
  } catch {
    return { depot: [], characters: {} };
  }
}

export function loadSelectedClass(): { vocation: VocationId; branch: BranchId } | null {
  const saved = loadSaveData();
  if (!saved.selectedVocation) return null;
  return {
    vocation: saved.selectedVocation,
    branch: migrateBranchId(saved.selectedVocation, saved.selectedBranch),
  };
}

export function saveGameProgress(state: GameState): void {
  if (!storageAvailable() || !state.started) return;
  try {
    const current = loadSaveData();
    const next: SaveData = {
      depot: serializeInv(state.depot),
      selectedVocation: state.player.vocation,
      selectedBranch: state.player.branch,
      characters: {
        ...current.characters,
        [state.player.vocation]: {
          inventory: serializeInv(state.player.inventory),
          equipment: serializeEquipment(state),
          gold: goldFromStacks(state.player.inventory),
          branch: state.player.branch,
        },
      },
    };
    localStorage.setItem(SAVE_KEY, JSON.stringify(next));
  } catch {
    // Safari private mode can throw; gameplay continues without persistence.
  }
}

export function applyPersistedProgress(state: GameState): GameState {
  const saved = loadSaveData();
  const savedDepot = deserializeInv(saved.depot);
  const depotSource = savedDepot.length > 0 || saved.characters[state.player.vocation] ? savedDepot : state.depot;
  const depot = convertCoinStacks(depotSource);
  const character = saved.characters[state.player.vocation];
  if (!character) {
    const inventory = ensureBackpackCoins(state.player.inventory, state.player.gold);
    return {
      ...state,
      depot,
      player: { ...state.player, inventory, gold: goldFromStacks(inventory) },
    };
  }
  const savedInventory = deserializeInv(character.inventory);
  const baseInventory = savedInventory.length > 0 ? savedInventory : state.player.inventory;
  const fallbackGold = typeof character.gold === "number" ? character.gold : state.player.gold;
  const inventory = ensureBackpackCoins(baseInventory, fallbackGold);
  const restored = deserializeEquipment(character.equipment, state.player.equipment);
  const branch = migrateBranchId(state.player.vocation, character.branch ?? saved.selectedBranch);
  return {
    ...state,
    depot,
    player: {
      ...state.player,
      branch,
      inventory,
      gold: goldFromStacks(inventory),
      equipment: restored.equipment,
      equippedWeapon: restored.equipment.weapon,
      equippedRing: restored.ring,
    },
  };
}
