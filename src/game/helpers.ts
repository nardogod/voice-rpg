import { spellByPower } from "./voice/powerWords";
import { createProgress } from "./player/progress";
import {
  BRANCHES,
  ITEMS, LIGHT_SPELLS,
  MAP_H,
  MAP_W,
  TILE_GRID,
  VIEW_H,
  VIEW_W,
  VOCATIONS,
  ALL_SPELLS,
  STARTER_SPELL,
  createInitialMonsters,
  createInitialQuests,
  zoneAt,
} from "./content/data";
import { starterLearnedSpells } from "./player/spells";
import { starterSkills } from "./player/skills";
import { basicAttackBonus, combatStats, vocationPools } from "./combat/stats";
import { equipBlock } from "./combat/weapons";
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
  curseStacks: 0,
  curseTicks: 0,
  poisonBites: false,
  fleeTries: 0,
  poisonTicks: 0,
  bleedTicks: 0,
  blindTicks: 0,
  snareTicks: 0,
  burnTicks: 0,
  weakTicks: 0,
  markTicks: 0,
  rageTicks: 0,
  regenTicks: 0,
  foeGuard: 0,
  foeCharge: 0,
  foeRage: 0,
  foeTurns: 0,
  webTicks: 0,
  dazeActions: 0,
  venomTicks: 0,
  slowTicks: 0,
  minionTicks: 0,
  foeFled: 0,
  prismTicks: 0,
  prismShare: 0,
  prismMana: false,
  cooldowns: {},
};

export function isWalkable(tile: TileType): boolean {
  return (
    tile === "grass" ||
    tile === "dark_grass" ||
    tile === "cobble" ||
    tile === "dirt" ||
    tile === "cave_floor" ||
    tile === "crypt_floor" ||
    tile === "sand" ||
    tile === "snow" ||
    tile === "basalt" ||
    tile === "mud" ||
    tile === "fountain" ||
    tile === "merchant" ||
    tile === "board"
  );
}

/** Fights stay on the screen where they began. */
export function sameScreen(ax: number, ay: number, bx: number, by: number): boolean {
  return Math.floor(ax / VIEW_W) === Math.floor(bx / VIEW_W) && Math.floor(ay / VIEW_H) === Math.floor(by / VIEW_H);
}

export const getZoneAt = zoneAt;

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
  // Worn gear lives in the equipment slots only, never in the bag as well.
  const entries: InventoryEntry[] = [
    { item: ITEMS.gold_coin, qty: 20 },
    { item: ITEMS.health_potion, qty: 1 },
  ];
  for (const extra of starterBackpackExtras(voc.id, branchId)) {
    if (extra.id === weapon.id) continue;
    entries.push({ item: extra, qty: 1 });
  }
  if (branchId === "berserker" && voc.starterGear.shield) entries.push({ item: voc.starterGear.shield, qty: 1 });
  return entries;
}

export function equipmentDefense(player: PlayerState): number {
  return combatStats(player).def;
}

export function equipmentAttackBonus(player: PlayerState): number {
  return basicAttackBonus(player);
}

export function wornItems(player: PlayerState): ItemDef[] {
  const { weapon, shield, head, armor, legs, boots } = player.equipment;
  return [weapon, shield, head, armor, legs, boots, player.equippedRing].filter((item): item is ItemDef => Boolean(item));
}

/** Bag plus worn gear, for commands that only need to know whether the player owns something. */
export function ownedEntries(player: PlayerState): InventoryEntry[] {
  return wornItems(player).reduce((entries, item) => addInventoryItem(entries, item), player.inventory);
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
  if (equipBlock(player, item, "pt")) return player;
  const current = slot === "ring" ? player.equippedRing : player.equipment[slot];
  if (current?.id === item.id) return player;
  // The new piece leaves the bag and the old one takes its place there.
  let inventory = removeInventoryItem(player.inventory, item.id);
  if (current) inventory = addInventoryItem(inventory, current);
  return withSlot({ ...player, inventory }, slot, item);
}

export function applyUnequip(player: PlayerState, slot: EquipSlot | "ring"): PlayerState {
  const current = slot === "ring" ? player.equippedRing : player.equipment[slot];
  if (!current) return player;
  return withSlot({ ...player, inventory: addInventoryItem(player.inventory, current) }, slot, null);
}

function withSlot(player: PlayerState, slot: EquipSlot | "ring", item: ItemDef | null): PlayerState {
  if (slot === "ring") return { ...player, equippedRing: item };
  const equipment: EquipmentState = { ...player.equipment, [slot]: item };
  return { ...player, equipment, equippedWeapon: equipment.weapon };
}

const ZONE_NAMES: Record<ZoneId, [pt: string, en: string]> = {
  village: ["Vila Segura", "Safe Village"],
  meadows: ["Campos Verdes", "Green Meadows"],
  caves: ["Cavernas dos Anões", "Dwarf Caves"],
  havoc: ["Planícies do Caos", "Plains of Havoc"],
  forest: ["Floresta dos Lobos", "Wolf Forest"],
  mine: ["Mina Abandonada", "Abandoned Mine"],
  swamp: ["Pântano da Névoa", "Mist Swamp"],
  crypt: ["Cripta Esquecida", "Forgotten Crypt"],
  desert: ["Deserto dos Minotauros", "Minotaur Desert"],
  warroad: ["Estrada da Guerra", "War Road"],
  fortress: ["Fortaleza Orc", "Orc Fortress"],
  lair: ["Covil do Dragão", "Dragon's Lair"],
  ashlands: ["Terras de Escória", "Slag Lands"],
  glacier: ["Geleira Muda", "Mute Glacier"],
  sanctum: ["Templo do Eclipse", "Temple of the Eclipse"],
  belfry: ["Cripta do Sineiro", "The Ringer's Crypt"],
  maze: ["Labirinto Enterrado", "The Buried Maze"],
};

export function getZoneName(zone: ZoneId, lang: Lang): string {
  return ZONE_NAMES[zone][lang === "pt" ? 0 : 1];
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
  const pools = vocationPools({ vocation: vocId, branch, level: 1 } as PlayerState, 1);
  const intro =
    lang === "pt"
      ? `Você começou como ${voc.namePt} · ${branchName} na Vila Segura (HP ${pools.maxHp}, Mana ${pools.maxMana}). Diga "leste 5" para sair para os Campos Verdes ou teste "atacar com Espada Vorpal".`
      : `You spawned as a ${voc.name} · ${branchName} in Safe Village (HP ${pools.maxHp}, Mana ${pools.maxMana}). Say "east 5" to head to Green Meadows, or try "attack with Vorpal Sword".`;
  return {
    started,
    player: {
      vocation: vocId,
      branch,
      level: 1,
      xp: 0,
      nextXp: 50,
      hp: pools.maxHp,
      maxHp: pools.maxHp,
      mana: pools.maxMana,
      maxMana: pools.maxMana,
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
      skills: starterSkills(),
      learnedSpells: starterLearnedSpells(),
      progress: createProgress(),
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
  // An exact name wins, so "club" is never read as "wooden club".
  let partial: InventoryEntry | null = null;
  for (const entry of inv) {
    const names = [entry.item.name, entry.item.namePt, ...entry.item.aliases].map(normalizeText);
    if (names.slice(0, 2).includes(q)) return entry;
    if (!partial && names.some((n: string) => n === q || q.includes(n) || n.includes(q))) partial = entry;
  }
  return partial;
}

/** What a bag command refers to: the stack in the bag, or the worn piece that has to come off first. */
export function findInBag(player: PlayerState, rawQuery: string): { entry: InventoryEntry | null; worn: ItemDef | null } {
  const item = findOwnedItemByQuery(ownedEntries(player), rawQuery)?.item;
  const entry = player.inventory.find((row) => row.item.id === item?.id) ?? null;
  return { entry, worn: entry ? null : (item ?? null) };
}

export function findSpellInList(spells: SpellDef[], rawQuery: string): SpellDef | null {
  const q = normalizeText(rawQuery);
  // The longest name wins, so "chuva de fogo" is never taken for plain "fogo".
  let best: SpellDef | null = null;
  let length = 0;
  for (const sp of spells) {
    for (const name of [sp.name, sp.namePt, ...sp.aliases].map(normalizeText)) {
      if (name.length > length && q.includes(name)) {
        best = sp;
        length = name.length;
      }
    }
  }
  return best;
}

export function findVocationSpell(voc: VocationDef, rawQuery: string, branchId?: BranchId): SpellDef | null {
  const lights = LIGHT_SPELLS.filter((entry) => entry.vocations.includes(voc.id)).map((entry) => entry.spell);
  const spells = [STARTER_SPELL, ...lights, ...(branchId && BRANCHES[branchId] ? BRANCHES[branchId].spells : voc.spells)];
  return spellByPower(spells, rawQuery) ?? findSpellInList(spells, rawQuery);
}

export function findAnyKnownSpell(rawQuery: string): SpellDef | null {
  return spellByPower(ALL_SPELLS, rawQuery) ?? findSpellInList(ALL_SPELLS, rawQuery);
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

/** The potion a quick button drinks: a strong one only when it would not go to waste. */
export function quickPotion(player: PlayerState, restores: "healHp" | "healMana"): { item: ItemDef; qty: number } {
  const [plain, strong] = restores === "healHp" ? [ITEMS.health_potion, ITEMS.strong_health_potion] : [ITEMS.mana_potion, ITEMS.strong_mana_potion];
  const missing = restores === "healHp" ? player.maxHp - player.hp : player.maxMana - player.mana;
  const plainQty = inventoryQty(player.inventory, plain.id);
  const strongQty = inventoryQty(player.inventory, strong.id);
  return { item: strongQty > 0 && (missing > 30 || plainQty === 0) ? strong : plain, qty: plainQty + strongQty };
}
