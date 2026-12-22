export type Lang = "pt" | "en";
export type VocationId = "knight" | "paladin" | "sorcerer" | "druid";
export type Direction = "north" | "south" | "east" | "west";
export type ZoneId = "village" | "meadows" | "caves" | "havoc";
export type TileType =
  | "grass"
  | "dark_grass"
  | "cobble"
  | "dirt"
  | "cave_floor"
  | "wall"
  | "cave_wall"
  | "tree"
  | "dead_tree"
  | "water"
  | "fountain"
  | "merchant"
  | "board"
  | "torch"
  | "house";

export interface SpellDef {
  id: string;
  name: string;
  namePt: string;
  manaCost: number;
  kind: "damage" | "heal" | "shield";
  minVal: number;
  maxVal: number;
  fxColor: string;
  aliases: string[];
}

export interface VocationDef {
  id: VocationId;
  name: string;
  namePt: string;
  maxHp: number;
  maxMana: number;
  starterWeapon: ItemDef;
  spriteColor: string;
  accentColor: string;
  spells: [SpellDef, SpellDef];
  summary: string;
  summaryPt: string;
}

export interface ItemDef {
  id: string;
  name: string;
  namePt: string;
  kind: "weapon" | "consumable" | "ring";
  minDmg?: number;
  maxDmg?: number;
  spellBonus?: number;
  healHp?: number;
  healMana?: number;
  atkBonus?: number;
  defBonus?: number;
  value: number;
  aliases: string[];
}

export interface InventoryEntry {
  item: ItemDef;
  qty: number;
}

export interface MonsterTemplate {
  id: string;
  name: string;
  namePt: string;
  zone: ZoneId;
  maxHp: number;
  minAtk: number;
  maxAtk: number;
  xp: number;
  minGold: number;
  maxGold: number;
  bodyColor: string;
  eyeColor: string;
  drops: { itemId: string; chance: number }[];
}

export interface MapMonster {
  uid: string;
  templateId: string;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
}

export interface QuestState {
  id: string;
  title: string;
  titlePt: string;
  targetIds: string[];
  required: number;
  progress: number;
  rewardGold: number;
  rewardXp: number;
  completed: boolean;
}

export interface LogEntry {
  id: number;
  kind: "narrator" | "combat" | "loot" | "blocked" | "system";
  text: string;
}

export interface FloatingFx {
  id: number;
  x: number;
  y: number;
  text: string;
  color: string;
  bornAt: number;
  durationMs: number;
}

export interface SpellFlash {
  id: number;
  x: number;
  y: number;
  color: string;
  bornAt: number;
  durationMs: number;
}

export interface PlayerState {
  vocation: VocationId;
  level: number;
  xp: number;
  nextXp: number;
  hp: number;
  maxHp: number;
  mana: number;
  maxMana: number;
  gold: number;
  x: number;
  y: number;
  facing: Direction;
  equippedWeapon: ItemDef;
  equippedRing: ItemDef | null;
  shieldTurns: number;
  dead: boolean;
  inventory: InventoryEntry[];
}

export interface GameState {
  started: boolean;
  player: PlayerState;
  monsters: MapMonster[];
  activeMonsterUid: string | null;
  quests: QuestState[];
  logs: LogEntry[];
  nextLogId: number;
}

export type GameAction =
  | { type: "move"; dir: Direction; steps: number }
  | { type: "attack"; namedItem?: string }
  | { type: "spell"; spell: SpellDef }
  | { type: "use_item"; itemQuery: string }
  | { type: "equip_item"; itemQuery: string }
  | { type: "flee" }
  | { type: "rest" }
  | { type: "buy"; itemId: "health_potion" | "mana_potion" }
  | { type: "respawn" }
  | { type: "blocked"; reason: string };

export type ParsedCommand =
  | { type: "map_open" }
  | { type: "map_close" }
  | GameAction;
