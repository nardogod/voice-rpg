export type Lang = "pt" | "en";
export type VocationId = "knight" | "mage" | "healer" | "archer";
export type BranchId =
  | "guardian"
  | "berserker"
  | "elemental"
  | "curse"
  | "classic"
  | "naturalist"
  | "assassin"
  | "hunter";
export type SpellEffect =
  | "shield_slam"
  | "bleed"
  | "poison"
  | "blind"
  | "precision"
  | "double_shot"
  | "snare"
  | "burn"
  | "weaken"
  | "mark"
  | "stun"
  | "drain"
  | "execute"
  | "rage"
  | "regen";
export type Direction = "north" | "south" | "east" | "west";
export type ZoneId = "village" | "meadows" | "caves" | "havoc" | "forest" | "mine";
export type EquipSlot = "head" | "armor" | "legs" | "boots" | "weapon" | "shield";
export type ItemKind =
  | "weapon"
  | "consumable"
  | "ring"
  | "helmet"
  | "armor"
  | "legs"
  | "boots"
  | "shield"
  | "coin";
export type WeaponFamily = "wand" | "rod" | "axe" | "club" | "sword" | "spear" | "bow" | "dagger";
export type SkillId = "sword" | "axe" | "club" | "distance" | "shielding" | "magic";

export interface SkillProgress {
  level: number;
  tries: number;
}

export type SkillsState = Record<SkillId, SkillProgress>;
export type DamageElement = "physical" | "energy" | "fire" | "death" | "earth" | "ice" | "holy";
export type ItemShape =
  | "dagger"
  | "helmet"
  | "hat"
  | "armor"
  | "robe"
  | "legs"
  | "boots"
  | "shield"
  | "buckler"
  | "wand"
  | "rod"
  | "axe"
  | "club"
  | "mace"
  | "sword"
  | "spear"
  | "bow"
  | "potion"
  | "ring"
  | "gold_coin"
  | "platinum_coin"
  | "crystal_coin"
  | MaterialId;
export type MaterialId = "hide" | "ore" | "tusk" | "silk" | "crest";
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
  kind: "damage" | "heal" | "shield" | "buff";
  minVal: number;
  maxVal: number;
  fxColor: string;
  aliases: string[];
  effect?: SpellEffect;
  /** Level and price at the Spell Trainer. The two signature spells use the trainer's defaults. */
  level?: number;
  goldCost?: number;
  /** Turns until it can be cast again. Without it, the limit is one spell per turn. */
  cooldown?: number;
  /** How many turns a shield lasts. */
  turns?: number;
  fx?: CombatFxKind;
  blurb?: Record<Lang, string>;
}

export interface BranchDef {
  id: BranchId;
  vocation: VocationId;
  name: string;
  namePt: string;
  summary: string;
  summaryPt: string;
  starterWeapon: ItemDef;
  /** Two signature spells first, then the rest by level. */
  spells: [SpellDef, SpellDef, ...SpellDef[]];
}

export interface VocationDef {
  id: VocationId;
  name: string;
  namePt: string;
  maxHp: number;
  maxMana: number;
  starterWeapon: ItemDef;
  starterGear: StarterGear;
  spriteColor: string;
  accentColor: string;
  /** Two signature spells first, then the rest by level. */
  spells: [SpellDef, SpellDef, ...SpellDef[]];
  branches: [BranchId, BranchId];
  defaultBranch: BranchId;
  summary: string;
  summaryPt: string;
}

export interface StarterGear {
  head: ItemDef | null;
  armor: ItemDef | null;
  legs: ItemDef | null;
  boots: ItemDef | null;
  shield: ItemDef | null;
}

export interface ItemPalette {
  primary: string;
  secondary: string;
  accent: string;
  glow?: string;
}

export interface ItemVisual {
  shape: ItemShape;
  palette: ItemPalette;
  /** How the icon is shaded. Leather, cloth and wood stay matte. */
  finish?: "metal" | "chain";
  /** Sets apart weapons that share a shape: a lighter or a heavier make. */
  build?: "light" | "heavy";
}

export interface ItemDef {
  id: string;
  name: string;
  namePt: string;
  kind: ItemKind;
  minDmg?: number;
  maxDmg?: number;
  spellBonus?: number;
  healHp?: number;
  healMana?: number;
  atkBonus?: number;
  defBonus?: number;
  attack?: number;
  defense?: number;
  element?: DamageElement;
  range?: number;
  weight: number;
  weaponFamily?: WeaponFamily;
  allowedVocations?: VocationId[];
  /** Character level needed to wear it. */
  minLevel?: number;
  visual: ItemVisual;
  value: number;
  aliases: string[];
}

export interface EquipmentState {
  head: ItemDef | null;
  armor: ItemDef | null;
  legs: ItemDef | null;
  boots: ItemDef | null;
  weapon: ItemDef | null;
  shield: ItemDef | null;
}

export interface CombatTurnState {
  actionsLeft: number;
  walked: boolean;
  spelled: boolean;
  autoAttack: boolean;
  waitingCounter: boolean;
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
  /** Control spells only stop one of its two actions. */
  boss?: boolean;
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

export type CombatFxKind =
  | "energy_bolt"
  | "fire_bolt"
  | "death_bolt"
  | "earth_bolt"
  | "ice_bolt"
  | "slash"
  | "blunt"
  | "bleed_slash"
  | "arrow"
  | "crit_arrow"
  | "snare_arrow"
  | "fire_burst"
  | "lightning"
  | "frost"
  | "poison_bubbles"
  | "sigil"
  | "shield_wave"
  | "heal_sparkles"
  | "regen_sparkles"
  | "level_up";

export interface CombatFx {
  id: number;
  kind: CombatFxKind;
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  bornAt: number;
  durationMs: number;
}

export interface CombatEffects {
  poisonTicks: number;
  bleedTicks: number;
  blindTicks: number;
  snareTicks: number;
  burnTicks: number;
  /** Monster deals less damage. */
  weakTicks: number;
  /** Monster takes more damage. */
  markTicks: number;
  /** Player's basic attacks hit harder. */
  rageTicks: number;
  regenTicks: number;
  /** Spell id -> turns left. */
  cooldowns: Record<string, number>;
}

/** Long-term goals of one character. See progress.ts. */
export interface ProgressState {
  kills: Record<string, number>;
  materials: Partial<Record<MaterialId, number>>;
  forge: Record<string, number>;
  contract: { templateId: string; required: number; progress: number } | null;
  contractsDone: number;
  /** Total experience in the crafting trade. */
  craftXp: number;
  /** Best quality crafted so far, by item id. */
  quality: Record<string, number>;
}

export type JourneyAction =
  | { type: "contract_take"; templateId: string }
  | { type: "contract_drop" }
  | { type: "forge"; itemId: string }
  | { type: "craft"; itemId: string }
  | { type: "shop_buy"; itemId: string }
  | { type: "shop_sell"; itemId: string };

export type JourneyTab = "contracts" | "craft" | "forge" | "shop" | "bestiary";

export interface PlayerState {
  vocation: VocationId;
  branch: BranchId;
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
  equippedWeapon: ItemDef | null;
  equippedRing: ItemDef | null;
  equipment: EquipmentState;
  shieldTurns: number;
  dead: boolean;
  inventory: InventoryEntry[];
  skills: SkillsState;
  learnedSpells: string[];
  progress: ProgressState;
}

export interface DeathDrop {
  itemId: string;
  name: string;
  namePt: string;
  qty: number;
}

export interface DeathReport {
  xpLost: number;
  previousLevel: number;
  nextLevel: number;
  drops: DeathDrop[];
  depotSafe: boolean;
  x: number;
  y: number;
}

export interface Gravestone {
  id: string;
  x: number;
  y: number;
  diedAt: number;
  items: InventoryEntry[];
}

export type HuntZoneId = "meadows" | "caves" | "havoc";
export type HuntDurationId = "1m" | "15m" | "30m" | "1h";

export interface HuntLootLine {
  itemId: string;
  name: string;
  namePt: string;
  qty: number;
}

export interface AfkHunt {
  id: string;
  zone: HuntZoneId;
  durationId: HuntDurationId;
  startedAt: number;
  endsAt: number;
  seed: number;
}

export interface HuntReport {
  zone: HuntZoneId;
  durationId: HuntDurationId;
  durationMs: number;
  monstersDefeated: number;
  xpGained: number;
  died: boolean;
  deathReport: DeathReport | null;
  coinsCollected: number;
  itemsCollected: HuntLootLine[];
  leftBehind: HuntLootLine[];
  coinsLeftBehind: number;
  depotSafe: boolean;
}

export interface GameState {
  started: boolean;
  accountName: string;
  profileId: string;
  profileName: string;
  player: PlayerState;
  monsters: MapMonster[];
  activeMonsterUid: string | null;
  quests: QuestState[];
  depot: InventoryEntry[];
  combatTurn: CombatTurnState | null;
  effects: CombatEffects;
  deathReport: DeathReport | null;
  gravestones: Gravestone[];
  hunt: AfkHunt | null;
  huntReport: HuntReport | null;
  logs: LogEntry[];
  nextLogId: number;
}

export type GameAction =
  | JourneyAction
  | { type: "move"; dir: Direction; steps: number }
  | { type: "attack"; namedItem?: string }
  | { type: "spell"; spell: SpellDef }
  | { type: "use_item"; itemQuery: string }
  | { type: "equip_item"; itemQuery: string }
  | { type: "unequip_item"; slot: EquipSlot | "ring" }
  | { type: "depot_deposit"; itemQuery: string; qty?: number }
  | { type: "depot_withdraw"; itemQuery: string; qty?: number }
  | { type: "depot_deposit_coins" }
  | { type: "depot_withdraw_coins" }
  | { type: "depot_deposit_all" }
  | { type: "flee" }
  | { type: "kaitar" }
  | { type: "auto_attack" }
  | { type: "stop_auto" }
  | { type: "end_turn" }
  | { type: "auto_walk"; dir: Direction; steps: number | null }
  | { type: "rest" }
  | { type: "buy"; itemId: "health_potion" | "mana_potion" }
  | { type: "respawn" }
  | { type: "recover_gravestone" }
  | { type: "blocked"; reason: string }
  | { type: "class_switch"; vocation: VocationId; branch: BranchId }
  | { type: "spell_trainer_open" }
  | { type: "learn_spell"; query: string }
  | { type: "skills_open" }
  | { type: "world_chat"; message: string }
  | { type: "party_invite"; name: string }
  | { type: "party_accept" }
  | { type: "party_decline" }
  | { type: "party_leave" }
  | { type: "exura_sio"; name?: string }
  | { type: "exeta_res" }
  | { type: "trade_request"; name: string }
  | { type: "trade_accept" }
  | { type: "trade_decline" }
  | { type: "trade_confirm" }
  | { type: "trade_cancel" };

export type ParsedCommand =
  | { type: "map_open" }
  | { type: "map_close" }
  | { type: "bag_open" }
  | { type: "bag_close" }
  | { type: "bag_toggle" }
  | { type: "hud_minimize" }
  | { type: "hud_expand" }
  | { type: "voice_minimize" }
  | { type: "voice_expand" }
  | { type: "depot_open" }
  | { type: "account_open" }
  | { type: "hunt_open" }
  | { type: "hunt_claim" }
  | { type: "journey_open"; tab: JourneyTab }
  | GameAction;
