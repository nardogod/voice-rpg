import {
  BRANCHES,
  ITEMS,
  MAP_H,
  MAP_W,
  TILE_GRID,
  VOCATIONS,
  ALL_SPELLS,
  createInitialMonsters,
  createInitialQuests,
} from "./data";
import { weaponAllowedFor } from "./weapons";
import type {
  BranchId,
  CombatEffects,
  EquipSlot,
  EquipmentState,
  GameState,
  InventoryEntry,
  ItemDef,
  Lang,
  PlayerState,
  SpellDef,
  TileType,
  VocationDef,
  VocationId,
  ZoneId,
} from "./types";

const EMPTY_EFFECTS: CombatEffects = {
  poisonTicks: 0,
  bleedTicks: 0,
  blindTicks: 0,
  snareTicks: 0,
};

export function isWalkable(tile: TileType): boolean {
  return (
    tile === "grass" ||
    tile === "dark_grass" ||
    tile === "cobble" ||
    tile === "dirt" ||
    tile === "cave_floor" ||
    tile === "fountain" ||
    tile === "merchant" ||
    tile === "board"
  );
}

export function getZoneAt(x: number, y: number): ZoneId {
  if (x <= 9 && y >= 6) return "village";
  if (x <= 8 && y <= 5) return "caves";
  if (x >= 12) return "havoc";
  return "meadows";
}

export function isCityZone(x: number, y: number): boolean {
  return getZoneAt(x, y) === "village";
}

export function isUniqueGear(item: ItemDef): boolean {
  return item.kind !== "consumable" && item.kind !== "coin";
}

export function slotForItem(item: ItemDef): EquipSlot | "ring" | null {
  switch (item.kind) {
    case "weapon":
      return "weapon";
    case "ring":
      return "ring";
    case "helmet":
      return "head";
    case "armor":
      return "armor";
    case "legs":
      return "legs";
    case "boots":
      return "boots";
    case "shield":
      return "shield";
    default:
      return null;
  }
}

export function createStarterEquipment(voc: VocationDef, weapon: ItemDef = voc.starterWeapon): EquipmentState {
  return {
    head: voc.starterGear.head,
    armor: voc.starterGear.armor,
    legs: voc.starterGear.legs,
    boots: voc.starterGear.boots,
    weapon,
    shield: voc.starterGear.shield,
  };
}

export function starterBackpackExtras(vocId: VocationId, branchId?: BranchId): ItemDef[] {
  if (vocId === "knight") {
    return branchId === "berserker" ? [ITEMS.club, ITEMS.wooden_club] : [ITEMS.hand_axe, ITEMS.wooden_club];
  }
  if (vocId === "mage") return [ITEMS.wand_of_dragonbreath];
  if (vocId === "healer") return [ITEMS.moonlight_rod];
  return [ITEMS.hunter_bow, ITEMS.training_bow];
}

export function createStarterDepot(): InventoryEntry[] {
  return [
    { item: ITEMS.wand_of_decay, qty: 1 },
    { item: ITEMS.necrotic_rod, qty: 1 },
    { item: ITEMS.axe, qty: 1 },
    { item: ITEMS.hatchet, qty: 1 },
    { item: ITEMS.studded_club, qty: 1 },
    { item: ITEMS.mace, qty: 1 },
    { item: ITEMS.chain_armor, qty: 1 },
    { item: ITEMS.brass_shield, qty: 1 },
  ];
}

export function createStarterInventory(voc: VocationDef, weapon: ItemDef = voc.starterWeapon, branchId?: BranchId): InventoryEntry[] {
  const entries: InventoryEntry[] = [
    { item: ITEMS.gold_coin, qty: 20 },
    { item: weapon, qty: 1 },
    { item: ITEMS.health_potion, qty: 1 },
  ];
  for (const extra of starterBackpackExtras(voc.id, branchId)) {
    if (extra.id === weapon.id) continue;
    entries.push({ item: extra, qty: 1 });
  }
  for (const piece of [
    voc.starterGear.head,
    voc.starterGear.armor,
    voc.starterGear.legs,
    voc.starterGear.boots,
    voc.starterGear.shield,
  ]) {
    if (piece) entries.push({ item: piece, qty: 1 });
  }
  return entries;
}

export function equipmentDefense(player: PlayerState): number {
  const eq = player.equipment;
  return (
    (eq.head?.defBonus ?? 0) +
    (eq.armor?.defBonus ?? 0) +
    (eq.legs?.defBonus ?? 0) +
    (eq.boots?.defBonus ?? 0) +
    (eq.shield?.defBonus ?? 0) +
    (eq.weapon?.defBonus ?? eq.weapon?.defense ?? 0) +
    (player.equippedRing?.defBonus ?? 0) +
    (player.branch === "guardian" ? 3 : 0)
  );
}

export function equipmentAttackBonus(player: PlayerState): number {
  return (
    (player.equippedRing?.atkBonus ?? 0) +
    (player.equipment.shield?.atkBonus ?? 0) +
    (player.branch === "berserker" ? 2 : 0)
  );
}

export function isItemEquipped(player: PlayerState, itemId: string): boolean {
  return (
    player.equipment.weapon?.id === itemId ||
    player.equipment.head?.id === itemId ||
    player.equipment.armor?.id === itemId ||
    player.equipment.legs?.id === itemId ||
    player.equipment.boots?.id === itemId ||
    player.equipment.shield?.id === itemId ||
    player.equippedRing?.id === itemId
  );
}

export function equippedCount(player: PlayerState, itemId: string): number {
  return isItemEquipped(player, itemId) ? 1 : 0;
}

export function berserkerCannotUseShield(player: PlayerState, item?: ItemDef | null): boolean {
  if (player.branch !== "berserker") return false;
  if (!item) return Boolean(player.equipment.shield);
  return item.kind === "shield" || slotForItem(item) === "shield";
}

export function unequipBerserkerShield(player: PlayerState): PlayerState {
  if (player.branch !== "berserker" || !player.equipment.shield) return player;
  return applyUnequip(player, "shield");
}

export function applyEquip(player: PlayerState, item: ItemDef): PlayerState {
  const slot = slotForItem(item);
  if (!slot) return player;
  if (berserkerCannotUseShield(player, item)) return player;
  if (item.kind === "weapon" && !weaponAllowedFor(player, item)) return player;
  if (slot === "ring") {
    return { ...player, equippedRing: item };
  }
  const equipment: EquipmentState = { ...player.equipment, [slot]: item };
  return {
    ...player,
    equipment,
    equippedWeapon: equipment.weapon,
  };
}

export function applyUnequip(player: PlayerState, slot: EquipSlot | "ring"): PlayerState {
  if (slot === "ring") {
    return { ...player, equippedRing: null };
  }
  const equipment: EquipmentState = { ...player.equipment, [slot]: null };
  return {
    ...player,
    equipment,
    equippedWeapon: equipment.weapon,
  };
}

export function getZoneName(zone: ZoneId, lang: Lang): string {
  if (lang === "pt") {
    switch (zone) {
      case "village":
        return "Vila Segura";
      case "meadows":
        return "Campos Verdes";
      case "caves":
        return "Cavernas dos Anões";
      case "havoc":
        return "Planícies do Caos";
    }
  }
  switch (zone) {
    case "village":
      return "Safe Village";
    case "meadows":
      return "Green Meadows";
    case "caves":
      return "Dwarf Caves";
    case "havoc":
      return "Plains of Havoc";
  }
}

export function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function createInitialState(
  vocId: VocationId,
  started: boolean,
  lang: Lang,
  branchId?: BranchId,
): GameState {
  const voc = VOCATIONS[vocId];
  const branch = branchId && BRANCHES[branchId]?.vocation === vocId ? branchId : voc.defaultBranch;
  const branchDef = BRANCHES[branch];
  const weapon = branchDef.starterWeapon;
  const branchName = lang === "pt" ? branchDef.namePt : branchDef.name;
  const intro =
    lang === "pt"
      ? `Você começou como ${voc.namePt} · ${branchName} na Vila Segura (HP ${voc.maxHp}, Mana ${voc.maxMana}). Diga "leste 5" para sair para os Campos Verdes ou teste "atacar com Espada Vorpal".`
      : `You spawned as a ${voc.name} · ${branchName} in Safe Village (HP ${voc.maxHp}, Mana ${voc.maxMana}). Say "east 5" to head to Green Meadows, or try "attack with Vorpal Sword".`;
  return {
    started,
    player: {
      vocation: vocId,
      branch,
      level: 1,
      xp: 0,
      nextXp: 50,
      hp: voc.maxHp,
      maxHp: voc.maxHp,
      mana: voc.maxMana,
      maxMana: voc.maxMana,
      gold: 20,
      x: 5,
      y: 8,
      facing: "east",
      equippedWeapon: weapon,
      equippedRing: null,
      equipment:
        branch === "berserker"
          ? { ...createStarterEquipment(voc, weapon), shield: null }
          : createStarterEquipment(voc, weapon),
      shieldTurns: 0,
      dead: false,
      inventory: createStarterInventory(voc, weapon, branch),
    },
    monsters: createInitialMonsters(),
    activeMonsterUid: null,
    quests: createInitialQuests(),
    depot: createStarterDepot(),
    combatTurn: null,
    effects: EMPTY_EFFECTS,
    deathReport: null,
    gravestones: [],
    hunt: null,
    huntReport: null,
    accountName: "Conta Local",
    profileId: "default",
    profileName: lang === "pt" ? "Aventureiro" : "Adventurer",
    logs: [{ id: 1, kind: "narrator", text: intro }],
    nextLogId: 2,
  };
}

export function addInventoryItem(inv: InventoryEntry[], item: ItemDef, qty = 1): InventoryEntry[] {
  const existing = inv.find((e: InventoryEntry) => e.item.id === item.id);
  if (existing) {
    return inv.map((e: InventoryEntry) =>
      e.item.id === item.id ? { ...e, qty: e.qty + qty } : e,
    );
  }
  return [...inv, { item, qty }];
}

export function removeInventoryItem(inv: InventoryEntry[], itemId: string, qty = 1): InventoryEntry[] {
  return inv
    .map((e: InventoryEntry) => (e.item.id === itemId ? { ...e, qty: e.qty - qty } : e))
    .filter((e: InventoryEntry) => e.qty > 0);
}

export function inventoryQty(inv: InventoryEntry[], itemId: string): number {
  return inv.find((e: InventoryEntry) => e.item.id === itemId)?.qty ?? 0;
}

export function normalizeText(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[.,!?;:¡¿"'«»“”‘’ºª°#_()\-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function findOwnedItemByQuery(
  inv: InventoryEntry[],
  rawQuery: string,
): InventoryEntry | null {
  const q = normalizeText(rawQuery);
  if (!q) return null;
  for (const entry of inv) {
    const names = [entry.item.name, entry.item.namePt, ...entry.item.aliases].map(normalizeText);
    if (names.some((n: string) => n === q || q.includes(n) || n.includes(q))) {
      return entry;
    }
  }
  return null;
}

export function findSpellInList(spells: SpellDef[], rawQuery: string): SpellDef | null {
  const q = normalizeText(rawQuery);
  for (const sp of spells) {
    const names = [sp.name, sp.namePt, ...sp.aliases].map(normalizeText);
    if (names.some((n: string) => q.includes(n))) {
      return sp;
    }
  }
  return null;
}

export function findVocationSpell(voc: VocationDef, rawQuery: string, branchId?: BranchId): SpellDef | null {
  const spells = branchId && BRANCHES[branchId] ? BRANCHES[branchId].spells : voc.spells;
  return findSpellInList(spells, rawQuery);
}

export function findAnyKnownSpell(rawQuery: string): SpellDef | null {
  const q = normalizeText(rawQuery);
  for (const sp of ALL_SPELLS) {
    const names = [sp.name, sp.namePt, ...sp.aliases].map(normalizeText);
    if (names.some((n: string) => q.includes(n))) {
      return sp;
    }
  }
  return null;
}

export function isNearTile(px: number, py: number, target: TileType): boolean {
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const nx = px + dx;
      const ny = py + dy;
      if (nx >= 0 && nx < MAP_W && ny >= 0 && ny < MAP_H) {
        if (TILE_GRID[ny][nx] === target) return true;
      }
    }
  }
  return false;
}
