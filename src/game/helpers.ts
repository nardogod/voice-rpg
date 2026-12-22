import {
  ITEMS,
  MAP_H,
  MAP_W,
  TILE_GRID,
  VOCATIONS,
  ALL_SPELLS,
  createInitialMonsters,
  createInitialQuests,
} from "./data";
import type {
  GameState,
  InventoryEntry,
  ItemDef,
  Lang,
  SpellDef,
  TileType,
  VocationDef,
  VocationId,
  ZoneId,
} from "./types";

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

export function createInitialState(vocId: VocationId, started: boolean, lang: Lang): GameState {
  const voc = VOCATIONS[vocId];
  const intro =
    lang === "pt"
      ? `Você começou como ${voc.namePt} na Vila Segura (HP ${voc.maxHp}, Mana ${voc.maxMana}). Diga "leste 5" para sair para os Campos Verdes ou teste "atacar com Espada Vorpal".`
      : `You spawned as a ${voc.name} in Safe Village (HP ${voc.maxHp}, Mana ${voc.maxMana}). Say "east 5" to head to Green Meadows, or try "attack with Vorpal Sword".`;
  return {
    started,
    player: {
      vocation: vocId,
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
      equippedWeapon: voc.starterWeapon,
      equippedRing: null,
      shieldTurns: 0,
      dead: false,
      inventory: [
        { item: voc.starterWeapon, qty: 1 },
        { item: ITEMS.health_potion, qty: 1 },
      ],
    },
    monsters: createInitialMonsters(),
    activeMonsterUid: null,
    quests: createInitialQuests(),
    logs: [{ id: 1, kind: "narrator", text: intro }],
    nextLogId: 2,
  };
}

export function addInventoryItem(inv: InventoryEntry[], item: ItemDef): InventoryEntry[] {
  const existing = inv.find((e: InventoryEntry) => e.item.id === item.id);
  if (existing) {
    return inv.map((e: InventoryEntry) =>
      e.item.id === item.id ? { ...e, qty: e.qty + 1 } : e,
    );
  }
  return [...inv, { item, qty: 1 }];
}

export function removeInventoryItem(inv: InventoryEntry[], itemId: string): InventoryEntry[] {
  return inv
    .map((e: InventoryEntry) => (e.item.id === itemId ? { ...e, qty: e.qty - 1 } : e))
    .filter((e: InventoryEntry) => e.qty > 0);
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

export function findVocationSpell(voc: VocationDef, rawQuery: string): SpellDef | null {
  const q = normalizeText(rawQuery);
  for (const sp of voc.spells) {
    const names = [sp.name, sp.namePt, ...sp.aliases].map(normalizeText);
    if (names.some((n: string) => q.includes(n))) {
      return sp;
    }
  }
  return null;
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
