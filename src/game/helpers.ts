import { REALM_IDS, REALM_NAMES } from "./content/realms";
import { DEPTHS, type DepthId } from "./content/depths";
import { spellByPower } from "./voice/powerWords";
import { createProgress } from "./player/progress";
import {
  BRANCHES,
  ITEMS, LIGHT_SPELLS,
  MAP_H,
  depthAt, tombAt,
  MAP_W,
  TILE_GRID,
  VOCATIONS,
  ALL_SPELLS,
  STARTER_SPELL,
  createInitialMonsters,
  createInitialQuests,
  at,
  inSight,
  zoneAt,
} from "./content/data";
import { TOMBS } from "./content/tombs";
import { starterLearnedSpells } from "./player/spells";
import { starterSkills } from "./player/skills";
import { basicAttackBonus, combatStats, vocationPools } from "./combat/stats";
import { equipBlock } from "./combat/weapons";
import { EMPTY_EFFECTS } from "./combat/vocations";
import type {
  BranchId,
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


export function isWalkable(tile: TileType): boolean {
  return (
    tile === "grass" ||
    tile === "dark_grass" ||
    tile === "cobble" ||
    tile === "crops" ||
    tile === "dirt" ||
    tile === "cave_floor" ||
    tile === "crypt_floor" ||
    tile === "sand" ||
    tile === "snow" ||
    tile === "basalt" ||
    tile === "mud" ||
    tile === "fountain" ||
    tile === "merchant" ||
    tile === "board" ||
    tile === "planks" ||
    tile === "mirror" ||
    tile === "stairs_up" ||
    tile === "stairs_down"
  );
}

export const getZoneAt = zoneAt;
export { inSight };

const CITIES = new Set<ZoneId>(["village", "mirage", "greyport", "lastport", "homeport", ...REALM_IDS.map((id): ZoneId => `${id}_port`)]);
/** Inside the walls of a city: no monsters, and the Depot, the market and the workshop at hand. */
export function isCityZone(x: number, y: number): boolean {
  return CITIES.has(getZoneAt(x, y));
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
    case "amulet":
      return "amulet";
    case "shield":
      return "shield";
    default:
      return null;
  }
}

/** How somebody of the calling looks well dressed, for the pictures of the first screen. */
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

export function equipmentDefense(player: PlayerState): number {
  return combatStats(player).def;
}

export function equipmentAttackBonus(player: PlayerState): number {
  return basicAttackBonus(player);
}

export function wornItems(player: PlayerState): ItemDef[] {
  const { weapon, shield, head, armor, legs, boots, amulet } = player.equipment;
  return [weapon, shield, head, armor, legs, boots, amulet, player.equippedRing].filter((item): item is ItemDef => Boolean(item));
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
  ...REALM_NAMES,
  village: ["Vila Segura", "Safe Village"],
  mirage: ["Miragem", "Mirage"],
  greyport: ["Porto Cinza", "Greyport"],
  lastport: ["Último Porto", "Last Port"],
  turned_vale: ["Vale do Avesso", "The Turned Vale"],
  turned_mirage: ["Miragem do Avesso", "The Turned Mirage"],
  turned_eclipse: ["Eclipse do Avesso", "The Turned Eclipse"],
  turned_broken: ["Cidadela do Avesso", "The Turned Citadel"],
  pyramid: ["Pirâmide do Touro", "Bull Pyramid"],
  ruins: ["Ruínas Caladas", "Hushed Ruins"],
  necropolis: ["Necrópole da Areia Branca", "Necropolis of the White Sand"],
  tomb: ["Grande Pirâmide", "The Great Pyramid"],
  undertomb: ["Pirâmide Invertida", "The Inverted Pyramid"],
  queens: ["Pirâmide das Três Rainhas", "Pyramid of the Three Queens"],
  scarabs: ["Pirâmide do Enxame", "Pyramid of the Swarm"],
  burrows: ["Tocas dos Vermes", "Worm Burrows"],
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
  reef: ["Recife Seco", "The Dry Reef"],
  garden: ["Jardim de Vidro", "The Glass Garden"],
  citadel: ["Cidadela Partida", "The Broken Citadel"],
  belfry: ["Cripta do Sineiro", "The Ringer's Crypt"],
  maze: ["Labirinto Enterrado", "The Buried Maze"],
  farms: ["Campos de Trigo", "The Wheat Fields"],
  lake: ["Lago das Garças", "Heron Lake"],
  hills: ["Colinas Ocas", "Hollow Hills"],
  canyon: ["Cânion Vermelho", "Red Canyon"],
  oasis: ["Oásis das Tendas", "The Oasis"],
  icelake: ["Gelo Partido", "The Broken Ice"],
  crater: ["A Cratera", "The Crater"],
  wreck: ["Cemitério de Navios", "Graveyard of Ships"],
  sewers: ["Esgotos da Cidade", "The City Drains"],
  deepmine: ["Mina Funda", "The Deep Mine"],
  barrow: ["Túmulo do Gigante", "The Giant's Barrow"],
  icecave: ["Gruta de Gelo", "The Ice Cave"],
  hive: ["Colmeia Dourada", "The Golden Hive"],
  cistern: ["Cisterna dos Espelhos", "The Cistern of Mirrors"],
  veins: ["Veias de Magma", "The Veins of Magma"],
  trench: ["Fossa sem Fundo", "The Bottomless Trench"],
  yard: ["Área de Treino", "Training Yard"],
  homeport: ["Porto Lembrado", "Remembered Port"],
  thunder: ["Planalto do Trovão", "Thunder Tableland"],
  amber: ["Bosque de Âmbar", "The Amber Wood"],
  homestead: ["Vila dos 412", "Village of the 412"],
  ribs: ["Costelas da Ilha", "The Isle's Ribs"],
  brink: ["Beira do Mundo", "The Brink"],
  quarry: ["Pedreira Enterrada", "The Buried Quarry"],
  furnace: ["Fornalha Velha", "The Old Furnace"],
  greenhouse: ["Jardim de Baixo", "The Garden Below"],
  roots: ["Raízes de Âmbar", "The Amber Roots"],
  ...(Object.fromEntries(DEPTHS.map(({ id, names }) => [id, [names.pt, names.en]])) as Record<DepthId, [string, string]>),
};

export function getZoneName(zone: ZoneId, lang: Lang): string {
  return ZONE_NAMES[zone][lang === "pt" ? 0 : 1];
}

/** The name of a place, and which floor of it when it goes further down. */
export function placeName(x: number, y: number, lang: Lang): string {
  const tomb = tombAt(x, y);
  if (tomb) return TOMBS[tomb].names[lang];
  const depth = depthAt(x, y);
  const name = getZoneName(getZoneAt(x, y), lang);
  return depth > 1 ? `${name}, ${lang === "pt" ? "andar" : "floor"} ${depth}` : name;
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
  // A Guardian is born on the Shield trail, and there the shield is the weapon.
  const shield = branch === "guardian" ? ITEMS.wooden_shield : null;
  const weapon = shield ? null : branchDef.starterWeapon;
  const branchName = lang === "pt" ? branchDef.namePt : branchDef.name;
  const pools = vocationPools({ vocation: vocId, branch, level: 1 } as PlayerState, 1);
  const intro =
    lang === "pt"
      ? `Você começou como ${voc.namePt} · ${branchName} na Vila Segura (HP ${pools.maxHp}, Mana ${pools.maxMana}). Clique para andar, 1 a 9 para as magias, M para o mapa. Fale com quem tem ! na cabeça.`
      : `You spawned as a ${voc.name} · ${branchName} in Safe Village (HP ${pools.maxHp}, Mana ${pools.maxMana}). Click to walk, 1 to 9 for the spells, M for the map. Talk to whoever has a ! overhead.`;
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
      gold: 0,
      ...at("vale", 32, 27),
      facing: "east",
      equippedWeapon: weapon,
      equippedRing: null,
      // Nobody is given anything but the weapon of the calling: the rest is won, bought or made.
      equipment: { head: null, armor: null, legs: null, boots: null, weapon, shield },
      shieldTurns: 0,
      dead: false,
      inventory: [],
      skills: starterSkills(),
      learnedSpells: starterLearnedSpells(),
      progress: createProgress(),
    },
    monsters: createInitialMonsters(),
    activeMonsterUid: null,
    quests: createInitialQuests(),
    depot: [],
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

/** The finer the potion, the sooner the next one goes down: four seconds after the plainest, two after a nectar. */
export function potionWait(item: ItemDef): number {
  if (!item.healHp && !item.healMana) return 2500;
  return item.id.startsWith("nectar_") ? 4500 : item.id.startsWith("elixir_") ? 5000 : item.id.startsWith("great_") ? 5500 : 6000;
}
/**
 * What a bottle gives to this character. It says how much is in it, but nobody holds more than a share of what they
 * are at one gulp: a mage with eighty of health used to be made whole by any strong potion, every three seconds.
 */
export function potionGives(player: Pick<PlayerState, "maxHp" | "maxMana">, item: ItemDef, restores: "healHp" | "healMana"): number {
  const grade = item.id.startsWith("nectar_") ? 4 : item.id.startsWith("elixir_") ? 3 : item.id.startsWith("great_") ? 2 : item.id.startsWith("strong_") ? 1 : 0;
  const most = restores === "healHp" ? Math.max(30, player.maxHp * [0.3, 0.38, 0.45, 0.5, 0.55][grade]) : Math.max(20, player.maxMana * [0.25, 0.3, 0.36, 0.42, 0.5][grade]);
  return Math.round(Math.min(item[restores] ?? 0, most));
}
/** The potion a quick button drinks: a strong one only when it would not go to waste. */
export function quickPotion(player: PlayerState, restores: "healHp" | "healMana"): { item: ItemDef; qty: number } {
  // Past level 30 there are two finer ones: the finest that would not go to waste, or the least of those at hand.
  const rare = (restores === "healHp" ? ["nectar_health", "elixir_health"] : ["nectar_mana", "elixir_mana"]).map((id) => ITEMS[id]).filter((item) => inventoryQty(player.inventory, item.id) > 0);
  const lost = restores === "healHp" ? player.maxHp - player.hp : player.maxMana - player.mana;
  const fine = rare.find((item) => potionGives(player, item, restores) * 0.6 < lost);
  const others = ["health", "mana"].map((what) => what)[restores === "healHp" ? 0 : 1];
  const small = [`${others}_potion`, `strong_${others}_potion`, `great_${others}_potion`].reduce((sum, id) => sum + inventoryQty(player.inventory, id), 0);
  if (rare.length > 0 && (fine || small === 0)) { const item = fine ?? rare[rare.length - 1]; return { item, qty: small + rare.reduce((sum, entry) => sum + inventoryQty(player.inventory, entry.id), 0) }; }
  const [plain, strong, great] = restores === "healHp" ? [ITEMS.health_potion, ITEMS.strong_health_potion, ITEMS.great_health_potion] : [ITEMS.mana_potion, ITEMS.strong_mana_potion, ITEMS.great_mana_potion];
  const missing = restores === "healHp" ? player.maxHp - player.hp : player.maxMana - player.mana;
  const plainQty = inventoryQty(player.inventory, plain.id);
  const strongQty = inventoryQty(player.inventory, strong.id);
  const greatQty = inventoryQty(player.inventory, great.id);
  const qty = plainQty + strongQty + greatQty;
  if (greatQty > 0 && (missing > 55 || plainQty + strongQty === 0)) return { item: great, qty };
  return { item: strongQty > 0 && (missing > 26 || plainQty === 0) ? strong : plain, qty };
}
