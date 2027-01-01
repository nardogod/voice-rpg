import type { RuleId } from "./adventure/grades";
import type { Daily } from "./player/daily";
import type { DepthId } from "./content/depths";
import type { Traits } from "./player/traits";
import type { Carcass, Flay } from "./player/carcass";
import type { Pool } from "./online/spoils";
import type { Battle } from "./battle/state";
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
  | "regen"
  /** Holds the monster for a turn and feeds on it. */
  | "entangle"
  /** Holds back the magic of monsters. */
  | "prism"
  /** Part of every blow goes back to the monster. */
  | "reflect"
  /** For a while no blow can be the last one. */
  | "undying"
  /** One more plain attack each turn. */
  | "haste"
  /** Something fights beside the caster. */
  | "ally"
  /** The next blow lands much harder. */
  | "focus"
  /** Out of sight: the monster misses, and the next blow lands harder. */
  | "vanish"
  /** Heals and takes away what the monster left on the player. */
  | "cleanse"
  /** Paid with the caster's own health. */
  | "sacrifice"
  /** Gives mana back. */
  | "meditate"
  /** Turns health into mana. */
  | "tap"
  /** Feeds on what already ails the monster. */
  | "combust";
export type Direction = "north" | "south" | "east" | "west";
export type IsleId = "vale" | "mirage" | "eclipse" | "broken" | "fifth" | RealmId;
/** The stone and leaves of a kind of land (art/figures/floor.ts, art3d/land.ts). */
export type ThemeId = "plain" | "desert" | "ice" | "ember" | "eclipse" | "glass" | "reef" | "honey" | "amber" | "abyss" | "paper" | "flesh" | "brass" | "sky" | "spore" | "ash" | "void";
export type RealmId = "draft" | "body" | "works" | "upper" | "spore" | "court" | "hush" | "school";
export type ZoneId = `${RealmId}_${"port" | "one" | "two" | "three" | "hall"}` | "yard" | "village" | "greyport" | "lastport" | "turned_vale" | "turned_mirage" | "turned_eclipse" | "turned_broken" | "mirage" | "pyramid" | "ruins" | "burrows" | "meadows" | "caves" | "havoc" | "forest" | "mine" | "swamp" | "crypt" | "desert" | "warroad" | "fortress" | "lair" | "ashlands" | "glacier" | "sanctum" | "belfry" | "maze" | "reef" | "garden" | "citadel" | "farms" | "lake" | "hills" | "canyon" | "oasis" | "icelake" | "crater" | "wreck" | "sewers" | "deepmine" | "barrow" | "icecave" | "hive" | "cistern" | "veins" | "trench" | "homeport" | "thunder" | "amber" | "homestead" | "ribs" | "brink" | "quarry" | "furnace" | "greenhouse" | "roots" | "necropolis" | "tomb" | "undertomb" | "queens" | "scarabs" | DepthId;
export type EquipSlot = "amulet" | "head" | "armor" | "legs" | "boots" | "weapon" | "shield";
export type ItemKind =
  | "weapon"
  | "consumable"
  | "ring"
  | "amulet"
  | "helmet"
  | "armor"
  | "legs"
  | "boots"
  | "shield"
  | "coin"
  /** Only good for selling (content/products.ts). */
  | "product";
export type BeastId = "werewolf" | "bear" | "panther" | "ent";
export type WeaponFamily = "wand" | "rod" | "axe" | "club" | "sword" | "spear" | "bow" | "dagger";
/** Crafts trained outside fights, and hunting to order. */
export type TradeId = "mining" | "woodcutting" | "harvesting" | "skinning" | "hunting";

/** What can be mastered by fighting with it on. */
export type MasteryId = WeaponFamily | "plate" | "leather" | "cloth" | "shield";
export type PerkKind =
  | "echo" | "ward" | "basic" | "spell" | "leech" | "mana" | "guard" | "regen" | "heal" | "stun" | "thorns"
  /** Poison, blood and fire; many at once; one at a time; allies and their health; blessings and forms; help for friends. */
  | "dot" | "area" | "single" | "pet" | "stay" | "bless" | "aid"
  /** What holds a monster; shorter waits; badly hurt oneself; a foe badly hurt; the legs; the shield; the bite of a beast. */
  | "hold" | "quick" | "fury" | "hunt" | "pace" | "block" | "form"
  /** Time between blows, criticals, and how far the arm goes. */
  | "speed" | "crit" | "reach"
  /** What the helmet teaches: health for a kill, for a critical, for each spell, from poison; blows that give back, or are paid in mana; firmer when badly hurt. */
  | "feast" | "gore" | "verse" | "seep" | "scar" | "soak" | "stand"
  /** The boots: to dodge, to run after a kill or when badly hurt, to slip what holds, and waits cut by each kill. */
  | "evade" | "spur" | "flee" | "loose" | "flow"
  /** The legs: against whoever is still whole, and against many. */
  | "open" | "mob";
/** Something a mastery or a piece of gear gives, in percent or points. */
export interface Perk { kind: PerkKind; value: number; name?: Record<Lang, string> }

/** What an Elementalist masters. */
export type PathId = "fire" | "lightning" | "ice";

export type SkillId = "sword" | "axe" | "club" | "distance" | "shielding" | "magic";

export interface SkillProgress {
  level: number;
  tries: number;
}

export type SkillsState = Record<SkillId, SkillProgress>;
export type DamageElement = "physical" | "energy" | "fire" | "death" | "earth" | "ice" | "holy";
export type ItemShape =
  | "key"
  | "log"
  | "bar"
  | "plank"
  | "cloth"
  | "leather"
  | "sickle"
  | "cheese"
  | "gem"
  | "dagger"
  | "helmet"
  | "hat"
  | "armor"
  | "robe"
  | "legs"
  | "boots"
  | "shield"
  | "buckler"
  | "thorn_shield"
  | "torch"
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
  | "amulet"
  | "gold_coin"
  | "platinum_coin"
  | "crystal_coin"
  | "scroll"
  | "book"
  | "mushroom"
  | "flower"
  | "pickaxe"
  | "bone"
  | "gear"
  | "meat"
  | "eye"
  | "pouch"
  | "horn"
  | "tail"
  | "seal"
  | "heart"
  | "hide"
  | "ore"
  | "tusk"
  | "silk"
  | "crest";
export type MaterialId = "hide" | "ore" | "tusk" | "silk" | "crest" | "fang" | "core" | "ash" | "rune" | "eye" | "scale" | "wood" | "fiber" | "blackore" | "ironwood" | "moonfiber" | "thickhide" | "dust" | "claw" | "venom" | "horn" | "gem" | "bone"
  /** The steps of the ladder (content/tiers.ts): gathered, and refined in the workshop. */
  | "silverore" | "starore" | "voidore" | "ironbar" | "silverbar" | "blackbar" | "starbar" | "voidbar" | "oak" | "amberwood" | "glasswood" | "plank" | "oakplank" | "ironplank" | "amberplank" | "glassplank" | "cotton" | "sunfiber" | "voidfiber" | "linen" | "cottoncloth" | "mooncloth" | "suncloth" | "voidcloth" | "furhide" | "scalehide" | "voidhide" | "inkore" | "hushore" | "inkbar" | "hushbar" | "paperwood" | "glowwood" | "paperplank" | "glowplank" | "veinfiber" | "ashfiber" | "veincloth" | "ashcloth" | "warmhide" | "stormhide" | "warmleather" | "stormleather" | "leather" | "furleather" | "thickleather" | "scaleleather" | "voidleather";

/** What the workshop works with, and the crafts one can learn there. */
export type LineId = "metal" | "wood" | "cloth" | "leather";
export type CraftId = "smithing" | "woodwork" | "tailoring" | "tanning" | "enchanting" | "alchemy";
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
  | "house"
  /** Large buildings. Each stands on a `plot`; its own tile is the middle of its front. */
  | "temple"
  | "keep"
  | "inn"
  | "smithy"
  | "mill"
  | "barn"
  | "plot"
  | "statue"
  | "lamp"
  | "crates"
  /** Wheat one can walk through. */
  | "crops"
  | "sand"
  | "snow"
  | "basalt"
  | "cactus"
  | "mud"
  | "bog"
  | "crypt_floor"
  | "tomb"
  /** A straw man to strike at, in the training yard. */
  | "dummy"
  | "lava"
  | "palisade"
  | "gate"
  | "tent"
  | "npc"
  /** The way into a dungeon, the barred doors between its rooms and the chest at its end. */
  | "crawl_door"
  | "crawl_gate"
  | "chest"
  /** Between the floors of the world. */
  | "stairs_up"
  | "stairs_down"
  /** What mysteries are made of: things to pull, to offer something to, to read and to open. */
  | "lever"
  | "altar"
  | "bookshelf"
  | "epitaph"
  | "stone_door"
  | "hoard"
  | "bell"
  | "brazier"
  | "slab"
  /** A stone that remembers the way back, for the travelling spells. */
  | "waystone"
  /** Where the world can be turned. */
  | "rift"
  | "planks"
  | "ship"
  /** The sea of the turned world, hard as glass. */
  | "mirror";

export interface SpellDef {
  id: string;
  name: string;
  namePt: string;
  manaCost: number;
  kind: "damage" | "heal" | "shield" | "buff" | "light";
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
  light?: { radius: number; minutes: number };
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
  /** A short bow: quicker, closer, and good on the move. */
  short?: boolean;
  /** The spell this book teaches (content/books.ts). */
  book?: string;
  /** The body this staff gives to a Naturalist. */
  beast?: BeastId;
  allowedVocations?: VocationId[];
  /** Clothes: plate, leather or cloth. Each class wears its own. Without one, anybody can. */
  make?: "plate" | "leather" | "cloth";
  /** Points for what the wearer is good at: strength, aim or magic. Only crafted gear has them. */
  power?: number;
  /** Extra mana that comes back every combat turn. */
  manaRegen?: number;
  /** Magic levels it lends to whoever wears it. */
  magicLevel?: number;
  /** Clubs: chance in percent that a hit stuns the monster. */
  stun?: number;
  /** Shields: poison damage a Guardian returns for every attack that lands. */
  thorns?: number;
  /** Share of the magic of monsters it holds back, by element, in percent. */
  resist?: Partial<Record<DamageElement, number>>;
  /** Lights the way when used. Radius in tiles. */
  light?: { radius: number; minutes: number };
  /** Character level needed to wear it. */
  minLevel?: number;
  /** What it gives besides its numbers: gear that speaks to one trail of spells. */
  gifts?: Perk[];
  /** It answers to whoever holds it: the gifts are those of the trail the character follows. */
  attuned?: boolean;
  visual: ItemVisual;
  value: number;
  aliases: string[];
}

export interface EquipmentState {
  amulet?: ItemDef | null;
  head: ItemDef | null;
  armor: ItemDef | null;
  legs: ItemDef | null;
  boots: ItemDef | null;
  weapon: ItemDef | null;
  shield: ItemDef | null;
}

export interface CombatTurnState {
  actionsLeft: number;
  /** Steps still allowed this turn, when it is more than one. */
  walksLeft?: number;
  /** The Hunter's extra action, still unused: it only walks or shoots. */
  basicLeft?: boolean;
  walked: boolean;
  spelled: boolean;
  autoAttack: boolean;
  waitingCounter: boolean;
}

export interface InventoryEntry {
  item: ItemDef;
  qty: number;
}

export type MonsterWit = "pack" | "guard" | "rage" | "charge" | "throw" | "web" | "venom" | "swift" | "caster" | "blink" | "skittish" | "leech" | "mend" | "tend" | "summon" | "freeze" | "manaburn" | "ignite" | "breath" | "frenzy"
  /** The player hits softer. */
  | "sap"
  /** The player cannot cast next turn. */
  | "mute"
  /** Tears down shields, mirrors and songs. */
  | "dispel"
  /** Badly wounded, it lights a fuse and takes itself along. */
  | "volatile";

/** The spell of a monster, and the element that a Prism holds back. */
export interface MonsterMagic {
  pt: string;
  en: string;
  element: DamageElement;
}

/** A creature as it is written down; content/drops.ts adds what it leaves. */
export type MonsterDraft = Omit<MonsterTemplate, "drops">;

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
  drops: DropDef[];
  /** Control spells only stop one of its two actions. */
  boss?: boolean;
  level: number;
  /** What it knows how to do in a fight, besides hitting. */
  wits?: MonsterWit[];
  /** What it throws at whoever keeps away. */
  missile?: Record<Lang, string>;
  magic?: MonsterMagic;
  weak?: DamageElement[];
  resist?: DamageElement[];
}

export interface MapMonster {
  uid: string;
  templateId: string;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  /** How many of a party it was made to face. */
  pack?: number;
  /** Levels above its own, for whoever woke it (combat/might.ts). */
  grown?: number;
  rare?: boolean;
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
  /** Written on a stain that sits on the body: a wound, a miss, poison or a heal. */
  splat?: "hit" | "miss" | "venom" | "heal" | "mine" | "pet" | "crit";
  /** Which of the four places around the body it takes. */
  seat?: number;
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
  | "fire_shield"
  | "storm_shield"
  | "ice_shield"
  | "heal_sparkles"
  | "regen_sparkles"
  | "blessing"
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
  /** 0 for weapons and first spells, up to 3 for the last spell of a calling. */
  power?: number;
}

export interface CombatEffects {
  /** Curses of the Curse branch on the monster, and the turns before they all fall. */
  curseStacks: number;
  curseTicks: number;
  /** The poison of the Curse bites on each monster action this turn. */
  poisonBites: boolean;
  poisonTicks: number;
  bleedTicks: number;
  blindTicks: number;
  snareTicks: number;
  burnTicks: number;
  /** Monster deals less damage. */
  weakTicks: number;
  /** Actions the monster loses this turn to a stunning club. */
  dazeActions: number;
  /** Monster takes more damage. */
  markTicks: number;
  /** Player's basic attacks hit harder. */
  rageTicks: number;
  regenTicks: number;
  /** The monster fights behind its guard until its next turn. */
  foeGuard: number;
  /** The monster is winding up: its next hit is a heavy one. */
  foeCharge: number;
  /** The monster is wounded and furious for the rest of the fight. */
  foeRage: number;
  foeTurns: number;
  /** The player is caught in a web and cannot walk or flee. */
  webTicks: number;
  /** Failed tries to flee this fight. Each makes the next one easier. */
  fleeTries: number;
  venomTicks: number;
  /** The player loses one action next turn. */
  slowTicks: number;
  /** Servants of the monster are helping it. */
  minionTicks: number;
  mirrorTicks: number;
  undyingTicks: number;
  hasteTicks: number;
  allyTicks: number;
  /** The next blow of the player is a heavy one. */
  focus: number;
  /** The fuse of a volatile monster is burning. */
  foeFuse: number;
  /** The player hits softer. */
  sapTicks: number;
  /** The player cannot cast. */
  muteTicks: number;
  /** The monster has already run away once. */
  foeFled: number;
  /** Turns left of the Prism, counting the player's and the monster's, and the share of magic it stops. */
  prismTicks: number;
  prismShare: number;
  /** An Elementalist's own Prism turns half of what it stops into mana. */
  prismMana: boolean;
  /** Spell id -> turns left. */
  cooldowns: Record<string, number>;
}

/** Long-term goals of one character. See progress.ts. */
/** One place on the body: its experience, and the gift picked at each milestone, by trail ("0:2"). */
export interface WearNote { xp: number; picks?: Record<string, number> }
export interface ProgressState {
  kills: Record<string, number>;
  /** The crafting bag: carried, and lost on death. */
  materials: Partial<Record<MaterialId, number>>;
  /** The same, put away in the Depot: safe. */
  stored: Partial<Record<MaterialId, number>>;
  forge: Record<string, number>;
  contract: { templateId: string; required: number; progress: number; elite?: boolean } | null;
  contractsDone: number;
  /** The single trade of old: `crafts` starts from it. */
  craftXp: number;
  /** Experience in each craft of the workshop. */
  /** What the quest arrow follows: a quest, "contract" or "off". Unset, it goes with the goal card. */
  follow?: string;
  /** The last city walked into. */
  home?: string;
  /** When the travelling spell was last used, and the tales already told. */
  viaAt?: number;
  tales?: string[];
  /** Steps of the mysteries already taken, and cities already seen (adventure/mysteries.ts). */
  secrets?: string[];
  /** Decisions made at the end of quests: the quest, and which way (content/fates.ts). */
  fates?: Record<string, string>;
  crafts?: Partial<Record<CraftId, number>>;
  /** Best tool made for each trade, from 1 to 5. */
  tools?: Partial<Record<TradeId, number>>;
  /** Best quality crafted so far, by item id. */
  quality: Record<string, number>;
  /** Story and side quests: taken or finished. A quest that is not here was never accepted. */
  story: Record<string, "active" | "done">;
  /** Things collected for quests. They weigh nothing and leave with the quest. */
  questItems: Record<string, number>;
  /** Spots on the ground already emptied for a running quest. */
  gathered: string[];
  /** AFK dungeons cleared, by dungeon, and shards of each rare piece. */
  dungeons: Partial<Record<DungeonId, number>>;
  /** The best grade won in each dungeon with a key. */
  grades?: Partial<Record<DungeonRun["crawl"], number>>;
  shards: Partial<Record<MaterialId, number>>;
  /** Experience in each craft. */
  trades?: Partial<Record<TradeId, number>>;
  path?: PathId;
  /** Squares of the world map already open (adventure/explore.ts), experience of the Cartographer, and maps drawn by hand. */
  charted?: string;
  chartXp?: number;
  drawn?: string[];
  /** Lookouts climbed, pages read and lands known from end to end. */
  found?: string[];
  /** Chests of the caves (adventure/coffers.ts): when a plain one was opened, and over which victory the great ones were. */
  coffers?: Record<string, number>;
  /** Marks of the hunt already handed to the Hunt Master, and the seals she gave for them. */
  marks?: { spent: number; seals: number; /** Brought from AFK dungeons. */ found?: number };
  /** Dungeons won alone, of those that lead to the next mark. */
  afkWins?: number;
  /** Whoever has been in a party with this character: the level last seen, and when (player/catchUp.ts). */
  friends?: { name: string; level: number; at: number }[];
  /** Spells of the second degree (battle/ascend.ts). */
  two?: string[];
  /** What helmet, legs and boots have learned, and what was chosen for each (player/pieces.ts). */
  wear?: Partial<Record<"head" | "legs" | "boots", WearNote>>;
  /** Pieces of torn map, the buried chest the riddle speaks of, the last one dug up and how many in all. */
  pieces?: number;
  riddle?: string;
  lastChest?: string;
  chests?: number;
  /** Working alone since then: gathering while the player is away. */
  toil?: { material: MaterialId; since: number };
  /** Striking a straw man: what is learnt, where one stands, and up to when it has been counted. */
  train?: { skill: SkillId; x: number; y: number; at: number };
  /** The pier the boat to the training yard was taken at. */
  yardFrom?: IsleId;
  /** Which of the three spells sits on each place of the bar. */
  arts?: number[];
  /** How far each spell has grown, by its id. Every trail keeps its own. */
  ranks?: Record<string, number>;
  /** What each spell has learned from being cast, by its id (battle/practice.ts). */
  spells?: Record<string, number>;
  /** Spells of no trail: those the character has, and the one on each of the two keys. */
  owned?: string[];
  /** Spells of the trails this character has made or bought, besides the first three. Without it everything is known: characters from before the craft. */
  known?: string[];
  /** The shield that the first trail of the Guardian asks for has been handed over, once. */
  shielded?: boolean;
  /** Trails whose first weapon has already been handed over: each hands one, once. */
  lent?: number[];
  /** How far each kind of beast has evolved (battle/breeds.ts). */
  breeds?: { wolf?: number; bear?: number };
  /** How far the tutorial has come (player/firstSteps.ts). Without it there is none. */
  first?: number;
  /** The weapon has already been changed for the twin its trail asks for (player/retailor.ts). Only once. */
  twinned?: boolean;
  /** Experience in each trail of the calling, as "guardian:2" (player/calling.ts). Without it, a character from before them. */
  callings?: Record<string, number>;
  /** The best pair of wings made so far (player/wings.ts). */
  wings?: number;
  /** Ingredients gathered for the spells this character writes (player/scribe.ts). */
  reagents?: Partial<Record<string, number>>;
  worn?: string[];
  /** The character stands still in a fight and does not walk after the target. */
  stand?: boolean;
  /** Set to false by whoever does not want bottles of mana opened by themselves. */
  autoMana?: boolean;
  /** Which map this character knows. The world was laid out anew for the second one. */
  world?: number;
  /** The two rows of buttons on a computer (player/hotbar.ts). Unset, the usual ones. */
  bar?: BarPlan;
  /** Fighting behind the shield. */
  guard?: boolean;
  /** Experience with each kind of gear, and the gift picked at each milestone ("sword:0" → 0 or 1). */
  mastery?: Partial<Record<MasteryId, number>>;
  perks?: Record<string, number>;
  /** Points of the character itself (player/traits.ts). */
  traits?: Traits;
  /** The highest level ever reached: the points of the attributes are earned by it, and a fall takes none away. */
  peak?: number;
  /** What was chosen at each awakening, by its level (player/awaken.ts). */
  awake?: Partial<Record<string, number>>;
  /** When the spell home was last cast. */
  recallAt?: number;
  /** Where the portal in the village leads, and until when. */
  portal?: { x: number; y: number; until: number };
  ground?: GroundItem[];
  /** The three small tasks of the day, the experience gathered by resting, and when this character was last here (player/daily.ts). */
  daily?: Daily;
  rested?: number;
  seenAt?: number;
  /** The title under the name (player/titles.ts). Unset, the greatest one won. */
  title?: string;
  /** Loot goes straight to the bag. Unset, the player chooses. */
  autoLoot?: boolean;
}

export type JourneyAction =
  | { type: "contract_take"; templateId: string }
  | { type: "contract_drop" }
  | { type: "forge"; itemId: string }
  | { type: "craft"; itemId: string; /** How many times, one after the other. */ times?: number }
  /** Refines one material, or everything that can be refined when none is named. */
  | { type: "refine"; material?: MaterialId; all?: boolean }
  | { type: "tool"; trade: TradeId }
  /** The next pair of wings (player/wings.ts). */
  | { type: "wings" }
  | { type: "dismantle"; itemId: string }
  | { type: "shop_buy"; itemId: string }
  | { type: "shop_sell"; itemId: string; /** The whole pile. */ all?: boolean }
  /** Everything in the bag of spoils at once. */
  | { type: "sell_spoils" };

/** The tutorial (player/firstSteps.ts): the step in hand is done, or all of it is skipped. */
export type FirstAction = { type: "first_step"; skip?: boolean };

export type QuestAction = { type: "quest_accept"; questId: string } | { type: "quest_deliver"; questId: string; /** What was decided, when it asks for a decision. */ pick?: string };

export type JourneyTab = "story" | "chronicles" | "contracts" | "gather" | "craft" | "forge" | "shop" | "bestiary" | "items" | "news";

/** A light the character carries. `until` is a clock time in milliseconds. */
export interface LightState {
  radius: number;
  until: number;
  kind: "torch" | "spell";
}

/** A dungeon somebody is walking through. It is never saved: closing the game loses it. */
export interface DungeonRun {
  crawl: "belfry" | "maze" | DepthId;
  /** How much harder than usual, and the rules that change it (adventure/grades.ts). */
  grade?: number;
  rules?: RuleId[];
  /** When its lord fell. */
  wonAt?: number;
  /** Where the key was used, when it was not at the door: one comes back there. */
  from?: { x: number; y: number };
  /** Name of the run, for a dungeon several people walk together. */
  group?: string;
  /** Came in through a friend's door, so there is no key to give back. */
  guest?: boolean;
  /** Who each monster is after: a player id, or "me". */
  targets?: Record<string, string>;
  /** The chest is open and everybody says what they want. */
  rolls?: { prize: { golden: boolean; gold: number; materials: Partial<Record<MaterialId, number>>; items: { id: string; qty: number }[] }; mine: (boolean | null)[]; until: number };
  enteredAt: number;
  /** The way out is shut. Before that, leaving gives the key back. */
  sealed: boolean;
  /** Monsters still standing. A room opens the next one when none of its own is left. */
  alive: string[];
  /** Everything found inside waits in the chest. */
  gold: number;
  loot: Record<string, number>;
  materials: Partial<Record<MaterialId, number>>;
}

/** `most` is the largest pile; without it one falls at a time. */
export interface DropDef { itemId: string; chance: number; most?: number }
/** Everything the last monster left, for the loot bar. */
export interface Haul { templateId: string; rare: boolean; gold: number; materials: [MaterialId, number][]; items: { itemId: string; qty: number; chance: number; inBag: boolean }[]; /** Others that fell to the same blow. */ more?: number; x: number; y: number }

/** Something on the ground, for this player alone. */
export interface GroundItem { itemId: string; qty: number; x: number; y: number; until: number; /** Thrown away on purpose: walking over it does not take it back. */ tossed?: boolean }

export interface PlayerState {
  /** Not saved. */
  haul?: Haul;
  /** Beasts brought down and not skinned yet, and the knife at work on one. */
  carcasses?: Carcass[];
  flay?: Flay;
  run?: DungeonRun;
  /** A dungeon left through the spell home, waiting behind the portal. Not saved. */
  paused?: { x: number; y: number; run: DungeonRun; monsters: MapMonster[] };
  /** The spot being worked right now, and the spots already spent. Neither is saved. */
  dig?: { node: string; left: number; x: number; y: number; /** The right moment ends then; blows at the right moment in a row; blows until the next chance. */ mark?: number; combo?: number; rest?: number };
  spent?: Record<string, number>;
  /** Looks only: a woman when true. */
  girl?: boolean;
  /** Colour of the skin, by its place in art/figures/tones.ts. */
  tone?: number;
  /** Away in an AFK dungeon, for a friend whose hunt is not known here. */
  afk?: boolean;
  /** Mastered crafts, title and forge of the weapon, for a friend whose progress is not known here. */
  cape?: number;
  title?: string;
  shine?: number;
  /** How the weapon is held, for a friend whose trail is not known here. */
  hold?: "shield" | "great" | "dual";
  /** What the grades of the dungeons come to, for a friend. */
  glory?: number;
  /** The key in the hand, while its bearer picks a grade. Not saved. */
  picking?: string;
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
  /** Grey life above full health. It is never saved. See overheal.ts. */
  overheal?: number;
  /** The body worn for the moment, whose spells take the bar (battle/beastArts.ts). Never saved. */
  shape?: string;
  dead: boolean;
  inventory: InventoryEntry[];
  skills: SkillsState;
  learnedSpells: string[];
  progress: ProgressState;
  light?: LightState | null;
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
  /** What was in the crafting bag, gone for good. */
  materials: Partial<Record<MaterialId, number>>;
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

export type DungeonId = "den" | "mine" | "tomb" | "warcamp" | "nest" | "abyss";
/** What is on each slot of the bar, the key of each slot, and what the player took off. */
export interface BarPlan { slots: (string | null)[]; keys: string[]; off: string[] }
export type HuntStyle = "aggressive" | "balanced" | "defensive";
/** Who waits inside an AFK dungeon: the usual ones, many small ones or a few strong ones. */
export type HuntRoute = "normal" | "horde" | "elite" | "treasure";

/** Worked out when the character leaves; it holds for the whole journey. */
export interface DungeonOdds {
  /** Chance of clearing it, in percent, with potions and once they run out. */
  success: number;
  successDry: number;
  /** Potions one dungeon takes, on average. */
  health: number;
  mana: number;
  runMs: number;
}

export interface AfkHunt {
  id: string;
  dungeon: DungeonId;
  style: HuntStyle;
  /** Journeys from before these choices have neither and stay as they were. */
  level?: number;
  route?: HuntRoute;
  startedAt: number;
  endsAt: number;
  seed: number;
  odds: DungeonOdds;
}

export interface HuntReport {
  dungeon: DungeonId;
  style: HuntStyle;
  level?: number;
  route?: HuntRoute;
  hours: number;
  /** Hours it was sent for, to send it again, and how each dungeon went: won, lost or won with a rare piece. */
  asked?: number;
  trail?: string;
  runs: number;
  wins: number;
  /** Dungeons tried after the potions ran out. */
  dryRuns: number;
  healthPotions: number;
  manaPotions: number;
  gold: number;
  goldLeft: number;
  xp: number;
  levels: number;
  common: number;
  rareDropped: number;
  rareJoined: number;
  shards: number;
  skills: { id: SkillId; from: number; to: number }[];
  /** Masteries that rose, in words; how much more came for being behind a friend, in percent; marks brought; rest gathered. */
  lessons?: string[];
  /** What the errand brought besides, and a line of the diary. */
  finds?: string[];
  diary?: string;
  helped?: number;
  marks?: number;
  rested?: number;
  /** To tell what went well and what did not (adventure/review.ts): the odds with and without potions, the wins to be expected of them, which dungeons went without, the potions the whole time asked for, the level of the character and the share of it gained. */
  chance?: number;
  chanceDry?: number;
  expected?: number;
  dryTrail?: string;
  needs?: { health: number; mana: number };
  own?: number;
  xpShare?: number;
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
  /** The free combat: see battle/. It is never saved. */
  battle?: Battle;
  /** Monsters hurt by an area spell that are now part of the fight. */
  roused?: string[];
  deathReport: DeathReport | null;
  gravestones: Gravestone[];
  hunt: AfkHunt | null;
  huntReport: HuntReport | null;
  logs: LogEntry[];
  nextLogId: number;
}

export type GameAction =
  | JourneyAction
  | FirstAction
  | QuestAction
  | { type: "case_solve"; id: string; answers: Record<string, string> }
  | { type: "move"; dir: Direction; steps: number; /** Middle of a held walk: nothing to say or log. */ quiet?: boolean }
  | { type: "attack"; namedItem?: string }
  | { type: "spell"; spell: SpellDef }
  /** A spell of the bar, by its id. */
  | { type: "art"; id: string; at?: { x: number; y: number }; /** Said out loud. */ spoken?: boolean }
  | { type: "evolve"; kind: "wolf" | "bear" }
  | { type: "special_buy"; id: string }
  | { type: "special_write"; id: string }
  | { type: "special_wear"; id: string }
  | { type: "traits"; traits: Traits }
  | { type: "awaken"; level: number; pick: number }
  | { type: "chase_mode" }
  /** The Mana Shield of the curse mages, the great state of the calling, and the bottles that open by themselves. */
  | { type: "veil" }
  | { type: "surge" }
  | { type: "auto_mana" }
  | { type: "guard_mode"; up?: boolean }
  /** A target: this one, the next one, or without either the nearest. */
  | { type: "aim"; uid?: string; next?: boolean; /** Whatever stands closest, whoever was the target. */ near?: boolean }
  /** Which of the three spells goes on each place of the bar. */
  /** The right moment of a blow while gathering. */
  | { type: "strike" }
  /** Leaves the character gathering alone, and calls it back. */
  | { type: "toil"; material: MaterialId }
  | { type: "toil_end" }
  /** Maps of a land: bought, or drawn by hand. */
  | { type: "map_buy"; area: string }
  | { type: "map_draw"; area: string }
  | { type: "dig_chest" }
  | { type: "set_arts"; picks: (number | undefined)[] }
  | { type: "set_bar"; bar: BarPlan | null }
  | { type: "use_item"; itemQuery: string }
  | { type: "equip_item"; itemQuery: string }
  | { type: "unequip_item"; slot: EquipSlot | "ring" }
  | { type: "depot_deposit"; itemQuery: string; qty?: number }
  | { type: "depot_withdraw"; itemQuery: string; qty?: number }
  | { type: "depot_deposit_coins" }
  | { type: "depot_withdraw_coins" }
  | { type: "depot_deposit_all" }
  | { type: "depot_store"; material?: MaterialId }
  | { type: "flee" }
  | { type: "recall" }
  | { type: "portal" }
  /** Uses the lever, altar, book or chest beside the player. */
  | { type: "touch"; material?: MaterialId; at?: { x: number; y: number } }
  | { type: "sail"; to: IsleId }
  /** The training yard: there, back, and the straw man. */
  | { type: "yard_go" }
  | { type: "marks"; what: "seal" | "piece" | "blade" }
  | { type: "ascend"; art: string }
  | { type: "yard_leave" }
  | { type: "train"; skill: SkillId }
  | { type: "train_end" }
  | { type: "via"; to: IsleId }
  /** The name of the king, said aloud. */
  | { type: "speak_name" }
  | { type: "tale_seen"; id: string }
  | { type: "saw_place"; zone: ZoneId }
  | { type: "flay"; uid?: string }
  | { type: "flay_end" }
  /** Without a name, everything that lies here. */
  | { type: "loot_take"; itemQuery?: string; at?: { x: number; y: number } }
  | { type: "loot_leave"; itemQuery?: string }
  | { type: "loot_auto"; on: boolean }
  /** Without a number, the whole stack. */
  | { type: "drop_item"; itemQuery: string; qty?: number }
  | { type: "crawl_enter"; keyId?: string; grade?: number }
  | { type: "crawl_put_away" }
  /** Without an index, the answer is for the first item still undecided. */
  | { type: "roll"; want: boolean; index?: number; all?: boolean }
  | { type: "gather" }
  | { type: "follow"; quest: string | null; quiet?: boolean }
  | { type: "title"; id: string }
  | { type: "choose_perk"; mastery: MasteryId; tier: number; pick: 0 | 1 }
  | { type: "choose_wear"; slot: "head" | "legs" | "boots"; tier: number; pick: number }
  | { type: "bundle"; material: MaterialId; open?: boolean }
  | { type: "crawl_seal" }
  /** A monster of the group fell to somebody else. */
  | { type: "crawl_fallen"; uid: string }
  | { type: "pack_fallen"; uid: string; share: Pool; rare?: boolean }
  | { type: "crawl_quit" }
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
  | { type: "skills_open"; tab?: "mastery" }
  | { type: "world_chat"; message: string }
  | { type: "party_invite"; name: string }
  | { type: "party_accept" }
  | { type: "party_decline" }
  | { type: "party_leave" }
  | { type: "exura_sio"; name?: string; /** Which party spell; Exura Sio when left out. */ spellId?: string }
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
  | { type: "craft_open" }
  | { type: "bag_close" }
  | { type: "bag_toggle" }
  | { type: "hud_minimize" }
  | { type: "hud_expand" }
  | { type: "voice_minimize" }
  | { type: "voice_expand" }
  | { type: "depot_open" }
  | { type: "account_open" }
  | { type: "hunt_open" }
  | { type: "crawls_open" }
  | { type: "hunt_claim" }
  | { type: "journey_open"; tab: JourneyTab }
  | { type: "npc_talk"; query: string }
  | { type: "quest_next" }
  | { type: "fate_pick"; way: number }
  | { type: "music_set"; on: boolean }
  | GameAction;
