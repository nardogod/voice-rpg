import { toneOf } from "../art/figures/tones";
import { learnedInForm } from "../combat/paths";
import { homeOf } from "../adventure/home";
import { at } from "../content/world";
import { ownsTab } from "./tab";
import { rearmed, retailor, shielded, twinned } from "./retailor";
import { keepArts } from "./scribe";
import { keepSpells } from "../battle/practice";
import { keepCallings } from "./calling";
import { CALM } from "../battle/state";
import { CRAWL_LIST, outsideOf } from "../adventure/crawl";
import { DUNGEONS, HUNT_STYLES, HUNT_HOURS, HUNT_ROUTES, MAX_HOURS, dungeonById, tripLevel } from "../adventure/dungeons";
import { sanitizeLight } from "./light";
import { createProgress, sanitizeProgress } from "./progress";
import { toNewWorld } from "../adventure/explore";
import { convertCoinStacks, ensureBackpackCoins, goldFromStacks } from "./coins";
import { ITEMS, TILE_GRID, VOCATIONS, createInitialQuests } from "../content/data";
import { statsForLevel } from "./death";
import { createInitialState, getZoneAt, unequipBerserkerShield, isWalkable } from "../helpers";
import { ensureGuardianClub, unequipIllegalWeapon } from "../combat/weapons";
import { migrateBranchId, migrateVocationId } from "../combat/vocations";
import type { LightState,
  AfkHunt,
  BranchId,
  EquipmentState,
  GameState,
  Gravestone,
  HuntReport,
  InventoryEntry,
  ItemDef,
  PlayerState,
  ProgressState,
  QuestState,
  SkillsState,
  VocationId,
} from "../types";
import { sanitizeSkills, starterSkills } from "./skills";
import { sanitizeLearnedSpells, starterLearnedSpells } from "./spells";

export const SAVE_KEY = "voice-rpg-save-v1";
export const HUD_PREF_KEY = "voice-rpg-hud-minimized";
export const VOICE_PREF_KEY = "voice-rpg-voice-minimized";

export interface SavedStack {
  id: string;
  qty: number;
}

export interface SavedGravestone {
  id: string;
  x: number;
  y: number;
  diedAt: number;
  items: SavedStack[];
}

export interface SavedEquipment {
  head: string | null;
  armor: string | null;
  legs: string | null;
  boots: string | null;
  amulet?: string | null;
  weapon: string | null;
  shield: string | null;
  ring: string | null;
}

export interface SavedQuest {
  id: string;
  progress: number;
  completed: boolean;
}

interface SavedCharacter {
  inventory: SavedStack[];
  equipment: SavedEquipment;
  gold?: number;
  branch?: BranchId;
}

export interface SavedProfile {
  id: string;
  name: string;
  vocation: VocationId;
  branch: BranchId;
  /** Looks only. Older saves have none and stay as they were. */
  girl?: boolean;
  tone?: number;
  level: number;
  xp: number;
  hp: number;
  mana: number;
  inventory: SavedStack[];
  equipment: SavedEquipment;
  gold: number;
  depot: SavedStack[];
  hunt: AfkHunt | null;
  huntReport: HuntReport | null;
  gravestones: SavedGravestone[];
  skills: SkillsState;
  learnedSpells: string[];
  quests: SavedQuest[];
  progress: ProgressState;
  /** Where the character stood, and on which map. Without it, or if the map has changed, the day begins at home. */
  place?: { x: number; y: number; map: string };
  light?: LightState | null;
  /** Turns left for each spell, so that reloading the page is no shortcut. */
  cooldowns?: Record<string, number>;
  /** Worn gear is stored in `equipment` only. Older saves listed it in the bag as well. */
  gearApart: true;
}

/** Everybody began again with the large world and with empty hands. What came before is kept on the device, in case it is missed. */
export const SEASON = 2;
const BEFORE_KEY = "voice-rpg-before-season-2";

export interface AccountSave {
  version: 2;
  season?: number;
  accountName: string;
  activeProfileId: string;
  profiles: SavedProfile[];
}

interface LegacySaveData {
  depot?: SavedStack[];
  characters?: Record<string, SavedCharacter>;
  selectedVocation?: string;
  selectedBranch?: string;
}

export interface SaveData {
  version: 2;
  accountName: string;
  activeProfileId: string;
  profiles: SavedProfile[];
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

export function serializeInv(inv: InventoryEntry[]): SavedStack[] {
  return inv
    .filter((entry) => entry.qty > 0 && ITEMS[entry.item.id])
    .map((entry) => ({ id: entry.item.id, qty: entry.qty }));
}

export function deserializeInv(rows: SavedStack[] | undefined): InventoryEntry[] {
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

export function serializeEquipment(player: PlayerState): SavedEquipment {
  const eq = player.equipment;
  return {
    head: eq.head?.id ?? null,
    armor: eq.armor?.id ?? null,
    legs: eq.legs?.id ?? null,
    boots: eq.boots?.id ?? null,
    amulet: eq.amulet?.id ?? null,
    weapon: eq.weapon?.id ?? "",
    shield: eq.shield?.id ?? null,
    ring: player.equippedRing?.id ?? null,
  };
}

export function deserializeEquipment(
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
      amulet: itemById(saved.amulet ?? null),
      weapon: weapon && weapon.kind === "weapon" ? weapon : saved.weapon ? fallback.weapon : null,
      shield: itemById(saved.shield),
    },
    ring: itemById(saved.ring),
  };
}

function emptyAccount(): AccountSave {
  return {
    version: 2,
    accountName: "Conta Local",
    activeProfileId: "",
    profiles: [],
  };
}

/** Hunts from before the dungeons have no dungeon and are dropped: the character is simply home. */
function sanitizeHunt(raw: AfkHunt | null | undefined): AfkHunt | null {
  if (!raw || typeof raw !== "object" || !raw.odds) return null;
  if (!DUNGEONS.some((entry) => entry.id === raw.dungeon) || !(raw.style in HUNT_STYLES)) return null;
  const startedAt = Number(raw.startedAt);
  const between = (value: unknown, min: number, max: number) => Math.max(min, Math.min(max, Number(value) || 0));
  if (!Number.isFinite(startedAt)) return null;
  return {
    id: String(raw.id || `hunt-${startedAt}`),
    dungeon: raw.dungeon,
    style: raw.style,
    ...(raw.level ? { level: tripLevel(dungeonById(raw.dungeon), raw.level) } : {}),
    ...(raw.route && raw.route in HUNT_ROUTES ? { route: raw.route } : {}),
    startedAt,
    endsAt: startedAt + (HUNT_HOURS.find((hours) => hours * 3_600_000 === Number(raw.endsAt) - startedAt) ?? MAX_HOURS) * 3_600_000,
    seed: Number(raw.seed) >>> 0,
    odds: {
      success: between(raw.odds.success, 2, 98),
      successDry: between(raw.odds.successDry, 2, 98),
      health: between(raw.odds.health, 0, 20),
      mana: between(raw.odds.mana, 0, 20),
      runMs: between(raw.odds.runMs, 12 * 60_000, 36 * 60_000),
    },
  };
}

function sanitizeReport(raw: HuntReport | null | undefined): HuntReport | null {
  return raw && DUNGEONS.some((entry) => entry.id === raw.dungeon) && Array.isArray(raw.skills) ? { ...raw, trail: typeof raw.trail === "string" ? raw.trail.replace(/[^wlr]/g, "").slice(0, 200) : undefined } : null;
}

function defaultProfileName(vocation: VocationId, lang: "pt" | "en" = "pt"): string {
  const voc = VOCATIONS[vocation];
  return lang === "pt" ? voc.namePt : voc.name;
}

function profileFromLegacyCharacter(
  vocation: VocationId,
  character: SavedCharacter,
  depot: SavedStack[],
  id: string,
): SavedProfile {
  const branch = migrateBranchId(vocation, character.branch);
  return {
    id,
    name: defaultProfileName(vocation),
    vocation,
    branch,
    level: 1,
    xp: 0,
    hp: VOCATIONS[vocation].maxHp,
    mana: VOCATIONS[vocation].maxMana,
    inventory:
      Array.isArray(character.inventory) && character.inventory.length > 0
        ? bagWithoutWorn(character.inventory, character.equipment)
        : serializeInv(createInitialState(vocation, true, "pt", branch).player.inventory),
    equipment: character.equipment ?? {
      head: null,
      armor: null,
      legs: null,
      boots: null,
      weapon: "",
      shield: null,
      ring: null,
    },
    gold: typeof character.gold === "number" ? character.gold : 20,
    depot,
    hunt: null,
    huntReport: null,
    gravestones: [],
    skills: starterSkills(),
    learnedSpells: starterLearnedSpells(),
    quests: [],
    progress: createProgress(),
    gearApart: true,
  };
}

function migrateLegacySave(raw: LegacySaveData): AccountSave {
  const depot = Array.isArray(raw.depot) ? raw.depot : [];
  const selected = migrateVocationId(raw.selectedVocation) ?? undefined;
  const profiles: SavedProfile[] = [];
  const characters = raw.characters && typeof raw.characters === "object" ? raw.characters : {};
  for (const [key, character] of Object.entries(characters)) {
    const vocation = migrateVocationId(key);
    if (!vocation || !character) continue;
    if (profiles.some((profile) => profile.vocation === vocation)) continue;
    profiles.push(profileFromLegacyCharacter(vocation, character, depot, `migrated-${vocation}`));
  }
  if (profiles.length === 0 && selected) {
    const fresh = createInitialState(selected, true, "pt", migrateBranchId(selected, raw.selectedBranch));
    profiles.push(profileFromState(fresh, "default", defaultProfileName(selected)));
  }
  const active =
    profiles.find((profile) => profile.vocation === selected) ??
    profiles[0] ??
    null;
  return {
    version: 2,
    accountName: "Conta Local",
    activeProfileId: active?.id ?? "",
    profiles,
  };
}

export function serializeGravestones(stones: Gravestone[] | undefined): SavedGravestone[] {
  if (!Array.isArray(stones)) return [];
  return stones
    .map((stone) => ({
      id: String(stone.id || `grave-${stone.diedAt}-${stone.x}-${stone.y}`),
      x: Math.floor(Number(stone.x) || 0),
      y: Math.floor(Number(stone.y) || 0),
      diedAt: Math.floor(Number(stone.diedAt) || 0),
      items: serializeInv(stone.items ?? []),
    }))
    .filter((stone) => stone.items.length > 0);
}

/** Stones older than this day stand where there is no land any more. */
const NEW_LAND_AT = Date.UTC(2026, 11, 25, 15);
export function deserializeGravestones(rows: SavedGravestone[] | undefined): Gravestone[] {
  if (!Array.isArray(rows)) return [];
  const out: Gravestone[] = [];
  for (const row of rows) {
    const items = deserializeInv(row?.items);
    if (items.length === 0) continue;
    const x = Math.floor(Number(row?.x) || 0);
    const y = Math.floor(Number(row?.y) || 0);
    const lost = at("vale", 61, 24);
    // The map may have changed since: a stone nobody could reach moves to the village door.
    const reachable = Number(row?.diedAt) > NEW_LAND_AT && TILE_GRID[y]?.[x] !== undefined && isWalkable(TILE_GRID[y][x]);
    out.push({
      id: String(row?.id || `grave-${row?.diedAt}-${row?.x}-${row?.y}`),
      x: reachable ? x : lost.x,
      y: reachable ? y : lost.y,
      diedAt: Math.floor(Number(row?.diedAt) || 0),
      items,
    });
  }
  return out;
}

export function serializeQuests(quests: QuestState[]): SavedQuest[] {
  return quests.map(({ id, progress, completed }) => ({ id, progress, completed }));
}

/** Goals and rewards always come from the game data; a save only holds progress. */
export function deserializeQuests(rows: SavedQuest[] | undefined): QuestState[] {
  const saved = Array.isArray(rows) ? rows : [];
  return createInitialQuests().map((quest) => {
    const row = saved.find((entry) => entry?.id === quest.id);
    if (!row) return quest;
    if (row.completed === true) return { ...quest, progress: quest.required, completed: true };
    const progress = Math.floor(Number(row.progress) || 0);
    return { ...quest, progress: Math.max(0, Math.min(quest.required - 1, progress)) };
  });
}

/** Older saves kept a second copy of worn gear in the bag: drop that copy, once. */
function bagWithoutWorn(bag: SavedStack[], equipment: SavedEquipment | undefined): SavedStack[] {
  const rows = bag.map((row) => ({ ...row }));
  for (const id of Object.values(equipment ?? {})) {
    const row = id ? rows.find((entry) => entry?.id === id && entry.qty > 0) : undefined;
    if (row) row.qty -= 1;
  }
  return rows.filter((row) => row.qty > 0);
}

const SNIPER_SPELLS: Record<string, string> = {
  precision_shot: "shadow_strike",
  aimed_shot: "envenom",
  piercing_shot: "expose_weakness",
  eagle_eye: "shadow_veil",
  crippling_shot: "smoke_bomb",
  arrow_rain: "fan_of_knives",
  headshot: "assassinate",
  perfect_shot: "death_dance",
};

function sniperSpells(raw: unknown): unknown {
  return Array.isArray(raw) ? raw.map((id) => SNIPER_SPELLS[String(id)] ?? id) : raw;
}

/** Shackles took the place of Arcane Burst in the Curse's book, for whoever had already bought it. */
function curseSpells(raw: unknown): unknown {
  return Array.isArray(raw) && raw.includes("arcane_burst") ? [...raw, "shackles"] : raw;
}

/** Whoever chose a path before the first spells changed with it finds them already changed. */
const inShape = (branch: BranchId, progress: unknown, learned: string[]): string[] => (branch === "elemental" ? learnedInForm(learned, sanitizeProgress(progress as never).path) : learned);

function sanitizeProfile(raw: Partial<SavedProfile> | undefined): SavedProfile | null {
  if (!raw) return null;
  const vocation = migrateVocationId(raw.vocation);
  if (!vocation) return null;
  const branch = migrateBranchId(vocation, raw.branch);
  const level = Math.max(1, Math.floor(Number(raw.level) || 1));
  const fresh = createInitialState(vocation, true, "pt", branch).player;
  const stats = statsForLevel({ ...fresh, level, progress: sanitizeProgress(raw.progress) }, level);
  let inventory = Array.isArray(raw.inventory) ? raw.inventory : [];
  // Snipers became Assassins: they keep what they paid for and get a dagger to go with it.
  const wasSniper = (raw.branch as string) === "sniper";
  if (!raw.gearApart) {
    inventory = inventory.length > 0 ? bagWithoutWorn(inventory, raw.equipment) : serializeInv(fresh.inventory);
  }
  if (wasSniper) inventory = [...inventory, ...serializeInv([{ item: ITEMS.assassin_dagger, qty: 1 }])];
  return {
    id: String(raw.id || `profile-${vocation}`),
    name: String(raw.name || defaultProfileName(vocation)).slice(0, 24),
    vocation,
    branch,
    ...(raw.girl === true ? { girl: true } : {}),
    ...(toneOf(raw.tone) !== undefined ? { tone: toneOf(raw.tone) } : {}),
    level,
    xp: Math.max(0, Math.floor(Number(raw.xp) || 0)),
    hp: Math.max(0, Math.floor(Number(raw.hp) || stats.maxHp)),
    mana: Math.max(0, Math.floor(Number(raw.mana) || stats.maxMana)),
    inventory,
    equipment: raw.equipment ?? {
      head: null,
      armor: null,
      legs: null,
      boots: null,
      weapon: "",
      shield: null,
      ring: null,
    },
    gold: Math.max(0, Math.floor(Number(raw.gold) || 0)),
    depot: Array.isArray(raw.depot) ? raw.depot : [],
    hunt: sanitizeHunt(raw.hunt),
    huntReport: sanitizeReport(raw.huntReport),
    gravestones: serializeGravestones(deserializeGravestones(raw.gravestones)),
    skills: sanitizeSkills(raw.skills),
    learnedSpells: inShape(branch, raw.progress, sanitizeLearnedSpells(wasSniper ? sniperSpells(raw.learnedSpells) : branch === "curse" ? curseSpells(raw.learnedSpells) : raw.learnedSpells)),
    quests: serializeQuests(deserializeQuests(raw.quests)),
    progress: sanitizeProgress(raw.progress),
    ...(sanitizePlace(raw.place) ? { place: sanitizePlace(raw.place) } : {}),
    light: sanitizeLight(raw.light),
    cooldowns: sanitizeCooldowns(raw.cooldowns),
    gearApart: true,
  };
}

/** The shape of the land: a place is only worth something on the map it was written on. */
const MAP_MARK = `${SEASON}:${TILE_GRID[0].length}x${TILE_GRID.length}`;
/** Before the caves went deeper the grid ended sooner. Nothing on it has moved since. */
const OLDER_MARKS = [`${SEASON}:360x1236`, `${SEASON}:360x1524`];
/** Except the floors under the caves, which were laid out anew and wider. */
const STEADY = 1236;
let inside: Set<string> | null = null;
/** The floors of the dungeons with a key: nobody begins the day locked in one. */
const isInside = (x: number, y: number): boolean => (inside ??= new Set(CRAWL_LIST.map((def) => getZoneAt(def.inside.x, def.inside.y)))).has(getZoneAt(x, y));
function sanitizePlace(raw: unknown): SavedProfile["place"] | undefined {
  const { x, y, map } = (raw && typeof raw === "object" ? raw : {}) as { x?: number; y?: number; map?: string };
  if ((map !== MAP_MARK && !(OLDER_MARKS.includes(map ?? "") && Number(y) < STEADY)) || !Number.isInteger(x) || !Number.isInteger(y)) return undefined;
  const tile = TILE_GRID[y!]?.[x!];
  if (tile === undefined || !isWalkable(tile) || isInside(x!, y!)) return undefined;
  return { x: x!, y: y!, map: MAP_MARK };
}
/** Where the character is to be found next time: here, or at the door of the dungeon it is in. Whoever is dead wakes up at home. */
function placeOf(player: GameState["player"]): SavedProfile["place"] | undefined {
  return player.dead ? undefined : sanitizePlace({ ...(player.run ? outsideOf(player) : { x: player.x, y: player.y }), map: MAP_MARK });
}
/** Nothing notices whoever has just arrived for this long. */
const ARRIVING_MS = 8000;

const LONGEST_WAIT = 20;
function sanitizeCooldowns(raw: unknown): Record<string, number> {
  if (!raw || typeof raw !== "object") return {};
  return Object.fromEntries(Object.entries(raw).slice(0, 40).flatMap(([id, left]) => (Number.isInteger(left) && left > 0 ? [[id, Math.min(LONGEST_WAIT, left as number)]] : [])));
}

export function profileFromState(state: GameState, id = state.profileId, name = state.profileName): SavedProfile {
  return {
    id,
    name: name.slice(0, 24) || defaultProfileName(state.player.vocation),
    vocation: state.player.vocation,
    branch: state.player.branch,
    ...(state.player.girl ? { girl: true } : {}),
    ...(state.player.tone !== undefined ? { tone: state.player.tone } : {}),
    level: state.player.level,
    xp: state.player.xp,
    hp: state.player.hp,
    mana: state.player.mana,
    inventory: serializeInv(state.player.inventory),
    equipment: serializeEquipment(state.player),
    gold: goldFromStacks(state.player.inventory),
    depot: serializeInv(state.depot),
    hunt: state.hunt,
    huntReport: state.huntReport,
    gravestones: serializeGravestones(state.gravestones),
    skills: sanitizeSkills(state.player.skills),
    learnedSpells: sanitizeLearnedSpells(state.player.learnedSpells),
    quests: serializeQuests(state.quests),
    progress: sanitizeProgress(state.player.progress),
    ...(placeOf(state.player) ? { place: placeOf(state.player) } : {}),
    light: sanitizeLight(state.player.light),
    cooldowns: sanitizeCooldowns(state.effects.cooldowns),
    gearApart: true,
  };
}

function toCompat(account: AccountSave): SaveData {
  const active = account.profiles.find((profile) => profile.id === account.activeProfileId) ?? account.profiles[0];
  const characters: Partial<Record<VocationId, SavedCharacter>> = {};
  for (const profile of account.profiles) {
    characters[profile.vocation] = {
      inventory: profile.inventory,
      equipment: profile.equipment,
      gold: profile.gold,
      branch: profile.branch,
    };
  }
  return {
    version: 2,
    accountName: account.accountName,
    activeProfileId: account.activeProfileId,
    profiles: account.profiles,
    depot: active?.depot ?? [],
    characters,
    selectedVocation: active?.vocation,
    selectedBranch: active?.branch,
  };
}

export function loadAccount(): AccountSave {
  if (!storageAvailable()) return emptyAccount();
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return emptyAccount();
    const parsed = JSON.parse(raw) as Partial<AccountSave> & LegacySaveData;
    if (parsed.season !== SEASON) {
      if (!localStorage.getItem(BEFORE_KEY)) localStorage.setItem(BEFORE_KEY, raw);
      return { ...emptyAccount(), accountName: String(parsed.accountName || "Conta Local").slice(0, 24) };
    }
    if (parsed.version === 2 && Array.isArray(parsed.profiles)) {
      const profiles = parsed.profiles.map((profile) => sanitizeProfile(profile)).filter((profile): profile is SavedProfile => Boolean(profile));
      const activeProfileId =
        profiles.some((profile) => profile.id === parsed.activeProfileId)
          ? String(parsed.activeProfileId)
          : (profiles[0]?.id ?? "");
      return {
        version: 2,
        accountName: String(parsed.accountName || "Conta Local").slice(0, 24),
        activeProfileId,
        profiles,
      };
    }
    return migrateLegacySave(parsed);
  } catch {
    return emptyAccount();
  }
}

/** What came from the server: characters of an earlier season stay behind, with a copy on this device. */
export function ofThisSeason(account: AccountSave & { season?: number }): AccountSave {
  if (account.season === SEASON) return account;
  try {
    if (account.profiles?.length && !localStorage.getItem(BEFORE_KEY)) localStorage.setItem(BEFORE_KEY, JSON.stringify(account));
  } catch {
    // No room for the copy: the server keeps its own.
  }
  return { ...emptyAccount(), accountName: account.accountName };
}
/** Everything that goes to the server says which season it is from. */
export const stamped = (account: AccountSave): AccountSave & { season: number } => ({ ...account, season: SEASON });

let frozen = false;
/** After leaving an account the page reloads: until then nothing may write the old characters back. */
export const freezeSaves = (): void => void (frozen = true);

export function saveAccount(account: AccountSave): void {
  if (!storageAvailable() || frozen || !ownsTab()) return;
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(stamped(account)));
  } catch {
    // Safari private mode can throw; gameplay continues without persistence.
  }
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

export function loadVoiceMinimized(): boolean {
  if (!storageAvailable()) return false;
  try {
    return localStorage.getItem(VOICE_PREF_KEY) === "1";
  } catch {
    return false;
  }
}

export function saveVoiceMinimized(minimized: boolean): void {
  if (!storageAvailable()) return;
  try {
    localStorage.setItem(VOICE_PREF_KEY, minimized ? "1" : "0");
  } catch {
    // Safari private mode can throw; the panel still toggles for this session.
  }
}

export function loadSaveData(): SaveData {
  return toCompat(loadAccount());
}

export function loadSelectedClass(): { vocation: VocationId; branch: BranchId } | null {
  const saved = loadSaveData();
  if (!saved.selectedVocation) return null;
  return {
    vocation: saved.selectedVocation,
    branch: migrateBranchId(saved.selectedVocation, saved.selectedBranch),
  };
}

function applyProfileToState(state: GameState, profile: SavedProfile, account: AccountSave): GameState {
  const fresh = createInitialState(profile.vocation, state.started, "pt", profile.branch);
  const savedInventory = deserializeInv(profile.inventory);
  const fallbackGold = profile.gold;
  const inventory = ensureBackpackCoins(savedInventory, fallbackGold);
  const restored = deserializeEquipment(profile.equipment, fresh.player.equipment);
  const stats = statsForLevel({ ...fresh.player, vocation: profile.vocation, level: profile.level, progress: sanitizeProgress(profile.progress) }, profile.level);
  const depot = convertCoinStacks(deserializeInv(profile.depot));
  const restoredPlayer = unequipBerserkerShield({
    ...fresh.player,
    vocation: profile.vocation,
    branch: profile.branch,
    girl: profile.girl === true,
    ...(profile.tone !== undefined ? { tone: profile.tone } : {}),
    level: profile.level,
    xp: profile.xp,
    nextXp: stats.nextXp,
    maxHp: stats.maxHp,
    maxMana: stats.maxMana,
    hp: Math.min(stats.maxHp, Math.max(profile.hp, 0) || stats.maxHp),
    mana: Math.min(stats.maxMana, Math.max(profile.mana, 0)),
    inventory,
    gold: goldFromStacks(inventory),
    equipment: restored.equipment,
    equippedWeapon: restored.equipment.weapon,
    equippedRing: restored.ring,
    dead: false,
    ...(profile.place ? { x: profile.place.x, y: profile.place.y } : homeOf({ progress: sanitizeProgress(profile.progress) }).start),
    skills: sanitizeSkills(profile.skills),
    learnedSpells: sanitizeLearnedSpells(profile.learnedSpells),
    progress: toNewWorld(sanitizeProgress(profile.progress)),
    light: sanitizeLight(profile.light),
  });
  const cleaned = unequipIllegalWeapon(rearmed(restoredPlayer), depot.length > 0 ? depot : fresh.depot);
  return {
    ...fresh,
    started: state.started,
    accountName: account.accountName,
    profileId: profile.id,
    profileName: profile.name,
    depot: cleaned.depot,
    hunt: profile.hunt,
    huntReport: profile.huntReport,
    gravestones: deserializeGravestones(profile.gravestones),
    ...(profile.place ? { battle: { ...CALM, buffs: { hide: Date.now() + ARRIVING_MS } } } : {}),
    effects: { ...fresh.effects, cooldowns: sanitizeCooldowns(profile.cooldowns) },
    quests: deserializeQuests(profile.quests),
    player: (() => {
      const ready = keepSpells(keepCallings(keepArts(shielded(twinned(retailor(ensureGuardianClub(cleaned.player)))))));
      return { ...ready, gold: goldFromStacks(ready.inventory) };
    })(),
  };
}

export function saveGameProgress(state: GameState): void {
  if (!storageAvailable() || !state.started) return;
  try {
    const account = loadAccount();
    const profile = profileFromState(state);
    const profiles = account.profiles.some((entry) => entry.id === profile.id)
      ? account.profiles.map((entry) => (entry.id === profile.id ? profile : entry))
      : [...account.profiles, profile];
    saveAccount({
      version: 2,
      accountName: state.accountName || account.accountName || "Conta Local",
      activeProfileId: profile.id,
      profiles,
    });
  } catch {
    // Safari private mode can throw; gameplay continues without persistence.
  }
}

export function applyPersistedProgress(state: GameState): GameState {
  const account = loadAccount();
  if (account.profiles.length === 0) {
    const inventory = ensureBackpackCoins(state.player.inventory, state.player.gold);
    return {
      ...state,
      player: { ...state.player, inventory, gold: goldFromStacks(inventory) },
    };
  }
  const match =
    account.profiles.find(
      (profile) => profile.vocation === state.player.vocation && profile.branch === state.player.branch,
    ) ?? account.profiles.find((profile) => profile.vocation === state.player.vocation);
  if (!match) {
    const inventory = ensureBackpackCoins(state.player.inventory, state.player.gold);
    return {
      ...state,
      accountName: account.accountName,
      player: { ...state.player, inventory, gold: goldFromStacks(inventory) },
    };
  }
  return applyProfileToState(state, match, account);
}

export function applyProfileById(state: GameState, profileId: string): GameState | null {
  const account = loadAccount();
  const profile = account.profiles.find((entry) => entry.id === profileId);
  if (!profile) return null;
  return applyProfileToState({ ...state, started: true }, profile, account);
}

export { applyProfileToState };
