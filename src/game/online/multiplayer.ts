import { toneOf } from "../art/figures/tones";
import { inHand } from "../combat/shieldArm";
import { HOLDS, holdLook, type Hold } from "../battle/ways";
import { titleById, titleOf } from "../player/titles";
import { forgeLevel } from "../player/progress";
import { grow, rally } from "../combat/might";
import type { Buff } from "../battle/state";
import { readShares, readTurns, type Shares, type Turns } from "./spoils";
import { LONGEST_REST, isLord, readShared, type SharedPacket } from "./sharedWorld";
import { gloryOf } from "../adventure/grades";
import { isCrawlMonster } from "../adventure/crawl";
import { MAX_LEVEL } from "../content/config";
import { activeLight, sanitizeLight } from "../player/light";
import type { AidKind } from "../content/partySpells";
import { createProgress } from "../player/progress";
import mqtt, { type MqttClient } from "mqtt";
import { FORMS, type FormId } from "../battle/arts";
import { backOf } from "../player/gathering";
import { MAP_H, MAP_W, ITEMS } from "../content/data";
import { statsForLevel } from "../player/death";
import type { LightState,
  BranchId,
  CombatFxKind,
  Direction,
  EquipmentState,
  ItemDef,
  MapMonster,
  PlayerState,
  VocationId,
} from "../types";

/** Raised whenever the map or the monsters move, so an old open tab never shares a room with a new one. */
export const MULTIPLAYER_PREFIX = "nardogod-voice-rpg/v5";
const AURAS: Buff[] = ["shield", "reflect", "rage", "haste", "undying", "regen", "might", "aegis", "flow", "surge", "veil", "unseen"];
export const DEFAULT_WORLD_ID = "mundo-1";
export const PRESENCE_HEARTBEAT_MS = 4000;
export const STALE_PEER_MS = 15000;
export const SPEECH_BUBBLE_MS = 4500;
export const SHARED_XP_RADIUS = 6;
/** Older clients trade without offer revisions, so trades with them must never open. */
export const TRADE_PROTOCOL = 2;
export const RECONNECT_BASE_MS = 1000;
export const RECONNECT_MAX_MS = 30000;

export const MQTT_BROKERS = [
  "wss://broker.emqx.io:8084/mqtt",
  "wss://broker.hivemq.com:8884/mqtt",
  "wss://test.mosquitto.org:8081",
] as const;

export type ConnectionStatus = "offline" | "connecting" | "online";

export interface EquipmentIds {
  head: string | null;
  armor: string | null;
  legs: string | null;
  boots: string | null;
  /** Older clients do not send it. */
  amulet?: string | null;
  weapon: string | null;
  shield: string | null;
}

export interface PresencePacket {
  type: "presence";
  packetId: string;
  id: string;
  name: string;
  x: number;
  y: number;
  facing: Direction;
  vocation: VocationId;
  branch: BranchId;
  level: number;
  hp: number;
  maxHp: number;
  equipment: EquipmentIds;
  light?: LightState | null;
  /** The group dungeon this player is in. Older versions do not send it. */
  run?: string;
  /** Mastered crafts. Older versions do not send it. */
  cape?: number;
  /** The title under the name, and how far the weapon in hand is forged. Older versions do not send them. */
  title?: string;
  shine?: number;
  hold?: Hold;
  glory?: number;
  /** The beast this character has turned into. */
  form?: FormId;
  /** The blessings at work on them, for the light around their body. */
  auras?: Buff[];
  /** Looks only. Older versions do not send it. */
  girl?: boolean;
  tone?: number;
  /** Away in an AFK dungeon. Older versions do not send it. */
  afk?: boolean;
  updatedAt: number;
}

/** What the members of a group dungeon tell each other. `data` is JSON, read by useCrawlGroup. */
export interface CrawlPacket {
  type: "crawl";
  packetId: string;
  id: string;
  runId: string;
  kind: "open" | "sync" | "move" | "chest" | "want" | "award";
  data: string;
  updatedAt: number;
}
export const CRAWL_KINDS: CrawlPacket["kind"][] = ["open", "sync", "move", "chest", "want", "award"];

export interface LeavePacket {
  type: "leave";
  packetId: string;
  id: string;
  updatedAt: number;
}

export interface ChatPacket {
  type: "chat";
  packetId: string;
  id: string;
  name: string;
  text: string;
  /** Not said by anybody: the friend has found this item. */
  find?: string;
  x: number;
  y: number;
  updatedAt: number;
}

export interface FxPacket {
  type: "fx";
  packetId: string;
  id: string;
  attackerId: string;
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  kind: CombatFxKind;
  damage: number;
  /** How big the spell looks, 0 to 3. Older versions do not send it. */
  power?: number;
  updatedAt: number;
}

export interface MonsterHitPacket {
  type: "monster_hit";
  packetId: string;
  id: string;
  attackerId: string;
  uid: string;
  damage: number;
  hp: number;
  /** Size of the group it was made to face. Older versions do not send it. */
  pack?: number;
  /** Levels it has grown for whoever woke it. */
  grown?: number;
  x: number;
  y: number;
  updatedAt: number;
}

export interface MonsterKillPacket {
  type: "monster_kill";
  packetId: string;
  id: string;
  killerId: string;
  uid: string;
  contributors: string[];
  xp: number;
  x: number;
  y: number;
  /** How long until it is back, and whether a rare one comes. Older versions do not send them. */
  back?: number;
  rare?: boolean;
  /** What each of the party gets of it, and how the turns stand after that. */
  shares?: Shares;
  turns?: Turns;
  updatedAt: number;
}

export interface MonsterRespawnPacket {
  type: "monster_respawn";
  packetId: string;
  id: string;
  uid: string;
  templateId: string;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  rare?: boolean;
  updatedAt: number;
}

export interface PartyInvitePacket {
  type: "party_invite";
  packetId: string;
  id: string;
  fromName: string;
  toId: string;
  /** Who is already in the group. */
  memberIds?: string[];
  updatedAt: number;
}

export interface PartyAcceptPacket {
  type: "party_accept";
  packetId: string;
  id: string;
  toId: string;
  memberIds: string[];
  updatedAt: number;
}

export interface PartyDeclinePacket {
  type: "party_decline";
  packetId: string;
  id: string;
  toId: string;
  updatedAt: number;
}

export interface PartyLeavePacket {
  type: "party_leave";
  packetId: string;
  id: string;
  updatedAt: number;
}

export interface PartyHealPacket {
  type: "party_heal";
  packetId: string;
  id: string;
  healerName: string;
  targetId: string;
  amount: number;
  x: number;
  y: number;
  updatedAt: number;
}

/** Everything a healer does for a friend besides plain healing. */
export interface PartyAidPacket {
  type: "party_aid";
  packetId: string;
  id: string;
  healerName: string;
  targetId: string;
  aid: Exclude<AidKind, "heal">;
  amount: number;
  /** How long it lasts: six when it is not said. */
  seconds?: number;
  x: number;
  y: number;
  updatedAt: number;
}

export interface TauntPacket {
  type: "taunt";
  packetId: string;
  id: string;
  x: number;
  y: number;
  radius: number;
  /** Who heard, and is after the guardian from now on. */
  foes: string[];
  updatedAt: number;
}

export interface TradeStackWire {
  itemId: string;
  qty: number;
}

export interface TradeRequestPacket {
  type: "trade_request";
  packetId: string;
  id: string;
  fromName: string;
  toId: string;
  tradeId: string;
  protocol: typeof TRADE_PROTOCOL;
  updatedAt: number;
}

export interface TradeAcceptPacket {
  type: "trade_accept";
  packetId: string;
  id: string;
  toId: string;
  tradeId: string;
  protocol: typeof TRADE_PROTOCOL;
  updatedAt: number;
}

export interface TradeDeclinePacket {
  type: "trade_decline";
  packetId: string;
  id: string;
  toId: string;
  tradeId: string;
  updatedAt: number;
}

export interface TradeOfferPacket {
  type: "trade_offer";
  packetId: string;
  id: string;
  tradeId: string;
  stacks: TradeStackWire[];
  rev: number;
  updatedAt: number;
}

export interface TradeConfirmPacket {
  type: "trade_confirm";
  packetId: string;
  id: string;
  tradeId: string;
  senderRev: number;
  receiverRev: number;
  updatedAt: number;
}

export interface TradeCancelPacket {
  type: "trade_cancel";
  packetId: string;
  id: string;
  tradeId: string;
  updatedAt: number;
}

export type MultiplayerMessage =
  | PresencePacket
  | LeavePacket
  | CrawlPacket
  | ChatPacket
  | FxPacket
  | MonsterHitPacket
  | MonsterKillPacket
  | MonsterRespawnPacket
  | PartyInvitePacket
  | PartyAcceptPacket
  | PartyDeclinePacket
  | PartyLeavePacket
  | PartyHealPacket
  | PartyAidPacket
  | TauntPacket
  | TradeRequestPacket
  | TradeAcceptPacket
  | TradeDeclinePacket
  | TradeOfferPacket
  | TradeConfirmPacket
  | TradeCancelPacket
  | SharedPacket;

export interface MultiplayerTransport {
  connect(worldId: string): Promise<void>;
  disconnect(): void;
  /** Returns false when the message could not be sent because the room is offline. */
  publish(message: MultiplayerMessage): boolean;
  onMessage(handler: (message: MultiplayerMessage) => void): void;
  onStatus(handler: (status: ConnectionStatus) => void): void;
}

export interface RemotePeer extends PresencePacket {
  speech?: string;
  speechUntil?: number;
}

const DIRECTIONS: Direction[] = ["north", "south", "east", "west"];
const VOCATIONS: VocationId[] = ["knight", "mage", "healer", "archer"];
const BRANCHES: BranchId[] = [
  "guardian",
  "berserker",
  "elemental",
  "curse",
  "classic",
  "naturalist",
  "assassin",
  "hunter",
];
const FX_KINDS: CombatFxKind[] = [
  "energy_bolt",
  "fire_bolt",
  "death_bolt",
  "earth_bolt",
  "ice_bolt",
  "slash",
  "blunt",
  "bleed_slash",
  "arrow",
  "crit_arrow",
  "snare_arrow",
  "fire_burst",
  "lightning",
  "frost",
  "poison_bubbles",
  "sigil",
  "shield_wave",
  "fire_shield",
  "storm_shield",
  "ice_shield",
  "heal_sparkles",
  "regen_sparkles",
  "blessing",
  "level_up",
];

export function normalizeWorldSlug(raw: string | null | undefined): string {
  const slug = String(raw ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 32);
  return slug || DEFAULT_WORLD_ID;
}

export function worldTopic(worldId: string): string {
  return `${MULTIPLAYER_PREFIX}/${normalizeWorldSlug(worldId)}/events`;
}

export function readWorldFromSearch(search: string): string {
  const params = new URLSearchParams(search.startsWith("?") ? search.slice(1) : search);
  return normalizeWorldSlug(params.get("mundo"));
}

export function inviteUrlForWorld(worldId: string, locationLike?: { hostname: string; origin: string; pathname: string }): string {
  const slug = encodeURIComponent(normalizeWorldSlug(worldId));
  const host = locationLike?.hostname ?? (typeof window !== "undefined" ? window.location.hostname : "");
  if (host.endsWith("github.io")) {
    return `https://nardogod.github.io/voice-rpg/?mundo=${slug}`;
  }
  if (locationLike) {
    return `${locationLike.origin}${locationLike.pathname}?mundo=${slug}`;
  }
  if (typeof window !== "undefined") {
    return `${window.location.origin}${window.location.pathname}?mundo=${slug}`;
  }
  return `https://nardogod.github.io/voice-rpg/?mundo=${slug}`;
}

export function equipmentIdsFromPlayer(player: PlayerState): EquipmentIds {
  return {
    head: player.equipment.head?.id ?? null,
    armor: player.equipment.armor?.id ?? null,
    legs: player.equipment.legs?.id ?? null,
    boots: player.equipment.boots?.id ?? null,
    amulet: player.equipment.amulet?.id ?? null,
    weapon: player.equipment.weapon?.id ?? null,
    shield: player.equipment.shield?.id ?? null,
  };
}

export function equipmentFromIds(ids: EquipmentIds): EquipmentState {
  const item = (id: string | null): ItemDef | null => (id && ITEMS[id] ? ITEMS[id] : null);
  return {
    head: item(ids.head),
    armor: item(ids.armor),
    legs: item(ids.legs),
    boots: item(ids.boots),
    amulet: item(ids.amulet ?? null),
    weapon: item(ids.weapon),
    shield: item(ids.shield),
  };
}

export function newPacketId(prefix = "m"): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

export function presenceFromPlayer(
  player: PlayerState,
  identity: { id: string; name: string; afk?: boolean; form?: FormId; auras?: Buff[] },
  now = Date.now(),
): PresencePacket {
  return {
    type: "presence",
    packetId: newPacketId("pr"),
    id: identity.id,
    name: identity.name.slice(0, 24) || "Aventureiro",
    x: player.x,
    y: player.y,
    facing: player.facing,
    vocation: player.vocation,
    branch: player.branch,
    level: player.level,
    hp: player.hp,
    maxHp: player.maxHp,
    equipment: equipmentIdsFromPlayer(player),
    light: activeLight(player, now),
    cape: backOf(player),
    ...(titleOf(player) ? { title: titleOf(player)!.id } : {}),
    ...(forgeLevel(player, inHand(player)) > 0 ? { shine: forgeLevel(player, inHand(player)) } : {}),
    ...(holdLook(player) ? { hold: holdLook(player) } : {}),
    ...(gloryOf(player) > 0 ? { glory: gloryOf(player) } : {}),
    ...(player.girl ? { girl: true } : {}),
    ...(player.tone !== undefined ? { tone: player.tone } : {}),
    ...(identity.afk ? { afk: true } : {}),
    ...(identity.form ? { form: identity.form } : {}),
    ...(identity.auras?.length ? { auras: identity.auras } : {}),
    ...(player.run?.group ? { run: player.run.group } : {}),
    updatedAt: now,
  };
}

export function peerToPlayerState(peer: PresencePacket): PlayerState {
  const equipment = equipmentFromIds(peer.equipment);
  return {
    cape: peer.cape ?? 0,
    ...(peer.title ? { title: peer.title } : {}),
    shine: peer.shine ?? 0,
    ...(peer.hold ? { hold: peer.hold } : {}),
    glory: peer.glory ?? 0,
    girl: peer.girl === true,
    ...(peer.tone !== undefined ? { tone: peer.tone } : {}),
    ...(peer.afk ? { afk: true } : {}),
    vocation: peer.vocation,
    branch: peer.branch,
    level: peer.level,
    xp: 0,
    nextXp: 50,
    hp: peer.hp,
    maxHp: peer.maxHp,
    mana: 0,
    maxMana: 0,
    gold: 0,
    x: peer.x,
    y: peer.y,
    facing: peer.facing,
    equippedWeapon: equipment.weapon,
    equippedRing: null,
    equipment,
    shieldTurns: 0,
    dead: peer.hp <= 0,
    inventory: [],
    skills: {
      sword: { level: 10, tries: 0 },
      axe: { level: 10, tries: 0 },
      club: { level: 10, tries: 0 },
      distance: { level: 10, tries: 0 },
      shielding: { level: 10, tries: 0 },
      magic: { level: 0, tries: 0 },
    },
    learnedSpells: ["exura"],
    progress: createProgress(),
    light: peer.light,
  };
}

export function serializeMessage(message: MultiplayerMessage): string {
  return JSON.stringify(message);
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" ? (value as Record<string, unknown>) : null;
}

function asString(value: unknown, max = 80): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  return trimmed.slice(0, max);
}

function asInt(value: unknown, min: number, max: number): number | null {
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n)) return null;
  const rounded = Math.round(n);
  if (rounded < min || rounded > max) return null;
  return rounded;
}

function parseEquipment(value: unknown): EquipmentIds | null {
  const row = asRecord(value);
  if (!row) return null;
  const slot = (key: string): string | null => {
    const raw = row[key];
    if (raw == null || raw === "") return null;
    return asString(raw, 40);
  };
  return {
    head: slot("head"),
    armor: slot("armor"),
    legs: slot("legs"),
    boots: slot("boots"),
    amulet: slot("amulet"),
    weapon: slot("weapon"),
    shield: slot("shield"),
  };
}

export function parseMessage(raw: string): MultiplayerMessage | null {
  try {
    const parsed = JSON.parse(raw) as unknown;
    const row = asRecord(parsed);
    if (!row || typeof row.type !== "string") return null;
    const updatedAt = asInt(row.updatedAt, 0, Number.MAX_SAFE_INTEGER) ?? Date.now();
    const id = asString(row.id, 64);
    if (!id) return null;
    const packetId = asString(row.packetId, 80) ?? `${row.type}:${id}:${updatedAt}`;

    if (row.type === "crawl") {
      const runId = asString(row.runId, 40);
      const data = asString(row.data, 6000);
      const kind = CRAWL_KINDS.find((entry) => entry === row.kind);
      return runId && data && kind ? { type: "crawl", packetId, id, runId, kind, data, updatedAt } : null;
    }

    if (row.type === "leave") {
      return { type: "leave", packetId, id, updatedAt };
    }

    if (row.type === "presence") {
      const name = asString(row.name, 24);
      const x = asInt(row.x, 0, MAP_W - 1);
      const y = asInt(row.y, 0, MAP_H - 1);
      const facing = DIRECTIONS.includes(row.facing as Direction) ? (row.facing as Direction) : null;
      const vocation = VOCATIONS.includes(row.vocation as VocationId) ? (row.vocation as VocationId) : null;
      const sent = (row.branch as string) === "sniper" ? "assassin" : (row.branch as BranchId);
      const branch = BRANCHES.includes(sent) ? sent : null;
      const level = asInt(row.level, 1, 999);
      const hp = asInt(row.hp, 0, 99999);
      const maxHp = asInt(row.maxHp, 1, 99999);
      const equipment = parseEquipment(row.equipment);
      if (!name || x == null || y == null || !facing || !vocation || !branch || level == null || hp == null || maxHp == null || !equipment) {
        return null;
      }
      return { type: "presence", packetId, id, name, x, y, facing, vocation, branch, level, hp, maxHp, equipment, light: sanitizeLight(row.light), cape: asInt(row.cape, 0, 46) ?? 0, ...(titleById(asString(row.title, 30) ?? undefined) ? { title: asString(row.title, 30)! } : {}), ...(asInt(row.shine, 1, 8) ? { shine: asInt(row.shine, 1, 8)! } : {}), ...(HOLDS.includes(row.hold as Hold) ? { hold: row.hold as Hold } : {}), ...(asInt(row.glory, 1, 9999) ? { glory: asInt(row.glory, 1, 9999)! } : {}), ...(row.girl === true ? { girl: true } : {}), ...(toneOf(row.tone) !== undefined ? { tone: toneOf(row.tone) } : {}), ...(row.afk === true ? { afk: true } : {}), ...(typeof row.form === "string" && row.form in FORMS ? { form: row.form as FormId } : {}), ...(asString(row.run, 40) ? { run: asString(row.run, 40)! } : {}), ...(Array.isArray(row.auras) ? { auras: AURAS.filter((buff) => (row.auras as unknown[]).includes(buff)) } : {}), updatedAt };
    }

    if (row.type === "chat") {
      const name = asString(row.name, 24);
      const text = asString(row.text, 140);
      const x = asInt(row.x, 0, MAP_W - 1);
      const y = asInt(row.y, 0, MAP_H - 1);
      if (!name || !text || x == null || y == null) return null;
      const find = asString(row.find, 40);
      return { type: "chat", packetId, id, name, text, x, y, ...(find && Object.hasOwn(ITEMS, find) ? { find } : {}), updatedAt };
    }

    if (row.type === "gone" || row.type === "scene" || row.type === "show") return readShared(row, packetId, id, updatedAt);

    if (row.type === "fx") {
      const attackerId = asString(row.attackerId, 64);
      const fromX = asInt(row.fromX, 0, MAP_W - 1);
      const fromY = asInt(row.fromY, 0, MAP_H - 1);
      const toX = asInt(row.toX, 0, MAP_W - 1);
      const toY = asInt(row.toY, 0, MAP_H - 1);
      const kind = FX_KINDS.includes(row.kind as CombatFxKind) ? (row.kind as CombatFxKind) : null;
      const damage = asInt(row.damage, 0, 9999) ?? 0;
      if (!attackerId || fromX == null || fromY == null || toX == null || toY == null || !kind) return null;
      return { type: "fx", packetId, id, attackerId, fromX, fromY, toX, toY, kind, damage, power: asInt(row.power, 0, 3) ?? 0, updatedAt };
    }

    if (row.type === "monster_hit") {
      const attackerId = asString(row.attackerId, 64);
      const uid = asString(row.uid, 40);
      const damage = asInt(row.damage, 0, 9999);
      const hp = asInt(row.hp, 0, 99999);
      const x = asInt(row.x, 0, MAP_W - 1);
      const y = asInt(row.y, 0, MAP_H - 1);
      if (!attackerId || !uid || damage == null || hp == null || x == null || y == null) return null;
      return { type: "monster_hit", packetId, id, attackerId, uid, damage, hp, pack: asInt(row.pack, 1, 4) ?? 1, ...(asInt(row.grown, 1, 8) ? { grown: asInt(row.grown, 1, 8)! } : {}), x, y, updatedAt };
    }

    if (row.type === "monster_kill") {
      const killerId = asString(row.killerId, 64);
      const uid = asString(row.uid, 40);
      const xp = asInt(row.xp, 0, 99999);
      const x = asInt(row.x, 0, MAP_W - 1);
      const y = asInt(row.y, 0, MAP_H - 1);
      const contributors = Array.isArray(row.contributors)
        ? row.contributors.map((entry) => asString(entry, 64)).filter((entry): entry is string => Boolean(entry))
        : [];
      if (!killerId || !uid || xp == null || x == null || y == null) return null;
      const back = asInt(row.back, 0, isLord(uid) ? LONGEST_REST : 900_000);
      return { type: "monster_kill", packetId, id, killerId, uid, contributors, xp, x, y, ...(back !== null ? { back } : {}), ...(row.rare === true ? { rare: true } : {}), ...(row.shares ? { shares: readShares(row.shares) ?? {}, turns: readTurns(row.turns) } : {}), updatedAt };
    }

    if (row.type === "monster_respawn") {
      const uid = asString(row.uid, 40);
      const templateId = asString(row.templateId, 40);
      const x = asInt(row.x, 0, MAP_W - 1);
      const y = asInt(row.y, 0, MAP_H - 1);
      const hp = asInt(row.hp, 1, 99999);
      const maxHp = asInt(row.maxHp, 1, 99999);
      if (!uid || !templateId || x == null || y == null || hp == null || maxHp == null) return null;
      return { type: "monster_respawn", packetId, id, uid, templateId, x, y, hp, maxHp, ...(row.rare === true ? { rare: true } : {}), updatedAt };
    }

    if (row.type === "party_invite") {
      const fromName = asString(row.fromName, 24);
      const toId = asString(row.toId, 64);
      if (!fromName || !toId) return null;
      const memberIds = Array.isArray(row.memberIds) ? row.memberIds.map((entry) => asString(entry, 64)).filter((entry): entry is string => Boolean(entry)).slice(0, 4) : [];
      return { type: "party_invite", packetId, id, fromName, toId, memberIds, updatedAt };
    }

    if (row.type === "party_accept") {
      const toId = asString(row.toId, 64);
      const memberIds = Array.isArray(row.memberIds)
        ? row.memberIds.map((entry) => asString(entry, 64)).filter((entry): entry is string => Boolean(entry))
        : [];
      if (!toId || memberIds.length < 2) return null;
      return { type: "party_accept", packetId, id, toId, memberIds, updatedAt };
    }

    if (row.type === "party_decline") {
      const toId = asString(row.toId, 64);
      if (!toId) return null;
      return { type: "party_decline", packetId, id, toId, updatedAt };
    }

    if (row.type === "party_leave") {
      return { type: "party_leave", packetId, id, updatedAt };
    }

    if (row.type === "party_heal") {
      const healerName = asString(row.healerName, 24);
      const targetId = asString(row.targetId, 64);
      const amount = asInt(row.amount, 1, 9999);
      const x = asInt(row.x, 0, MAP_W - 1);
      const y = asInt(row.y, 0, MAP_H - 1);
      if (!healerName || !targetId || amount == null || x == null || y == null) return null;
      return { type: "party_heal", packetId, id, healerName, targetId, amount, x, y, updatedAt };
    }

    if (row.type === "party_aid") {
      const healerName = asString(row.healerName, 24);
      const targetId = asString(row.targetId, 64);
      const amount = asInt(row.amount, 0, 9999);
      const x = asInt(row.x, 0, MAP_W - 1);
      const y = asInt(row.y, 0, MAP_H - 1);
      const aid = (["ward", "bless", "cleanse", "regen", "revive", "prism", "might", "aegis", "flow"] as const).find((kind) => kind === row.aid);
      if (!healerName || !targetId || !aid || amount == null || x == null || y == null) return null;
      return { type: "party_aid", packetId, id, healerName, targetId, aid, amount, x, y, ...(typeof row.seconds === "number" && row.seconds > 0 && row.seconds <= 600 ? { seconds: row.seconds } : {}), updatedAt };
    }

    if (row.type === "taunt") {
      const x = asInt(row.x, 0, MAP_W - 1);
      const y = asInt(row.y, 0, MAP_H - 1);
      const radius = asInt(row.radius, 1, 12);
      const foes = Array.isArray(row.foes) ? row.foes.slice(0, 24).flatMap((uid) => asString(uid, 60) ?? []) : [];
      if (x == null || y == null || radius == null) return null;
      return { type: "taunt", packetId, id, x, y, radius, foes, updatedAt };
    }

    if (row.type === "trade_request") {
      const fromName = asString(row.fromName, 24);
      const toId = asString(row.toId, 64);
      const tradeId = asString(row.tradeId, 80);
      if (!fromName || !toId || !tradeId || row.protocol !== TRADE_PROTOCOL) return null;
      return { type: "trade_request", packetId, id, fromName, toId, tradeId, protocol: TRADE_PROTOCOL, updatedAt };
    }

    if (row.type === "trade_accept" || row.type === "trade_decline") {
      const toId = asString(row.toId, 64);
      const tradeId = asString(row.tradeId, 80);
      if (!toId || !tradeId) return null;
      if (row.type === "trade_decline") return { type: "trade_decline", packetId, id, toId, tradeId, updatedAt };
      if (row.protocol !== TRADE_PROTOCOL) return null;
      return { type: "trade_accept", packetId, id, toId, tradeId, protocol: TRADE_PROTOCOL, updatedAt };
    }

    if (row.type === "trade_offer") {
      const tradeId = asString(row.tradeId, 80);
      const stacks = Array.isArray(row.stacks)
        ? row.stacks
            .map((entry) => {
              const stack = asRecord(entry);
              const itemId = stack ? asString(stack.itemId, 40) : null;
              const qty = stack ? asInt(stack.qty, 1, 9999) : null;
              return itemId && qty != null ? { itemId, qty } : null;
            })
            .filter((entry): entry is { itemId: string; qty: number } => Boolean(entry))
        : [];
      const rev = asInt(row.rev, 1, Number.MAX_SAFE_INTEGER);
      if (!tradeId || rev == null) return null;
      return { type: "trade_offer", packetId, id, tradeId, stacks, rev, updatedAt };
    }

    if (row.type === "trade_confirm") {
      const tradeId = asString(row.tradeId, 80);
      const senderRev = typeof row.senderRev === "number" ? asInt(row.senderRev, 0, Number.MAX_SAFE_INTEGER) : null;
      const receiverRev = typeof row.receiverRev === "number" ? asInt(row.receiverRev, 0, Number.MAX_SAFE_INTEGER) : null;
      if (!tradeId || senderRev == null || receiverRev == null) return null;
      return { type: "trade_confirm", packetId, id, tradeId, senderRev, receiverRev, updatedAt };
    }

    if (row.type === "trade_cancel") {
      const tradeId = asString(row.tradeId, 80);
      if (!tradeId) return null;
      return { type: "trade_cancel", packetId, id, tradeId, updatedAt };
    }

    return null;
  } catch {
    return null;
  }
}

/** The same message, dated by when it arrived here instead of by the sender's clock. */
export function heardNow<T extends { updatedAt: number }>(message: T, now = Date.now()): T {
  return { ...message, updatedAt: now };
}

export function pruneStalePeers<T extends { updatedAt: number }>(
  peers: Record<string, T>,
  now = Date.now(),
  staleMs = STALE_PEER_MS,
): Record<string, T> {
  const next: Record<string, T> = {};
  for (const [id, peer] of Object.entries(peers)) {
    if (now - peer.updatedAt < staleMs) next[id] = peer;
  }
  return next;
}

export function chebyshev(ax: number, ay: number, bx: number, by: number): number {
  return Math.max(Math.abs(ax - bx), Math.abs(ay - by));
}

export function shouldAwardSharedXp(input: {
  localId: string;
  localX: number;
  localY: number;
  monsterX: number;
  monsterY: number;
  killerId: string;
  contributors: string[];
  radius?: number;
}): boolean {
  if (input.localId === input.killerId) return false;
  if (input.contributors.includes(input.localId)) return true;
  return chebyshev(input.localX, input.localY, input.monsterX, input.monsterY) <= (input.radius ?? SHARED_XP_RADIUS);
}

export function applySharedXp(player: PlayerState, xpGain: number): { player: PlayerState; leveledUp: boolean; fromLevel: number; toLevel: number } {
  const gain = Math.max(0, Math.floor(xpGain));
  const fromLevel = player.level;
  let nextXp = player.xp + gain;
  let nextLevel = player.level;
  let nextXpCap = player.nextXp;
  let nextMaxHp = player.maxHp;
  let nextMaxMana = player.maxMana;
  let nextHp = player.hp;
  let nextMana = player.mana;
  while (nextXp >= nextXpCap && nextLevel < MAX_LEVEL) {
    nextXp -= nextXpCap;
    nextLevel += 1;
    const pools = statsForLevel({ ...player, level: nextLevel }, nextLevel);
    nextXpCap = pools.nextXp;
    nextMaxHp = pools.maxHp;
    nextMaxMana = pools.maxMana;
    nextHp = Math.min(nextMaxHp, nextHp + Math.ceil(nextMaxHp * 0.5));
    nextMana = Math.min(nextMaxMana, nextMana + Math.ceil(nextMaxMana * 0.5));
  }
  return {
    player: {
      ...player,
      level: nextLevel,
      xp: nextLevel >= MAX_LEVEL ? Math.min(nextXp, nextXpCap) : nextXp,
      nextXp: nextXpCap,
      hp: nextHp,
      maxHp: nextMaxHp,
      mana: nextMana,
      maxMana: nextMaxMana,
    },
    leveledUp: nextLevel > fromLevel,
    fromLevel,
    toLevel: nextLevel,
  };
}

export function applyRemoteMonsterHit(monsters: MapMonster[], packet: MonsterHitPacket): MapMonster[] {
  return monsters.map((known) => {
    if (known.uid !== packet.uid) return known;
    const monster = isCrawlMonster(known.uid) ? known : grow(rally(known, packet.pack ?? 1), packet.grown ?? 0);
    const nextHp = Math.max(0, Math.min(monster.hp - packet.damage, packet.hp));
    // Fights freeze a monster where they happen, so everyone sees it on the same tile.
    return { ...monster, x: packet.x, y: packet.y, hp: nextHp };
  });
}

/**
 * What this player did to the monsters since the friends last heard of it. `told` is what they know: every blow and kill
 * that arrives from them is written there too, or it would be sent back to them as if it were this player's.
 */
export interface MonsterNews { before: MapMonster; after?: MapMonster; damage: number; grew: boolean }
export function newsOf(told: MapMonster[], monsters: MapMonster[]): MonsterNews[] {
  const now = new Map(monsters.map((monster) => [monster.uid, monster]));
  return told.flatMap((before): MonsterNews[] => {
    const after = now.get(before.uid);
    if (after === before) return [];
    if (!after) return [{ before, damage: before.hp, grew: false }];
    const grew = (after.pack ?? 1) > (before.pack ?? 1) || (after.grown ?? 0) > (before.grown ?? 0);
    const damage = Math.max(0, (grew ? grow(rally(before, after.pack ?? 1), after.grown ?? 0).hp : before.hp) - after.hp);
    return damage > 0 || grew ? [{ before, after, damage, grew }] : [];
  });
}

/**
 * Two blows that cross on the way can leave a monster at zero with neither of them the last. One of those who struck it
 * finishes it: the first by name, and the next only if that one stays silent. Null for whoever never touched it.
 */
export function finishAfter(contributors: Iterable<string>, localId: string): number | null {
  const place = [...new Set(contributors)].sort().indexOf(localId);
  return place < 0 ? null : 500 + place * 1200;
}

export function loadOrCreatePlayerId(): string {
  const key = "voice-rpg-player-id";
  try {
    const existing = localStorage.getItem(key);
    if (existing && existing.length >= 8) return existing;
    const created = `p_${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;
    localStorage.setItem(key, created);
    return created;
  } catch {
    return `p_${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;
  }
}

export function loadOnlinePreference(): boolean {
  try {
    const raw = localStorage.getItem("voice-rpg-online");
    if (raw == null) return true;
    return raw !== "0";
  } catch {
    return true;
  }
}

export function saveOnlinePreference(online: boolean): void {
  try {
    localStorage.setItem("voice-rpg-online", online ? "1" : "0");
  } catch {
    // Ignore private-mode storage failures.
  }
}

function connectBroker(url: string, clientId: string): Promise<MqttClient> {
  return new Promise((resolve, reject) => {
    const client = mqtt.connect(url, {
      clientId,
      clean: true,
      connectTimeout: 8000,
      reconnectPeriod: 0,
      protocolVersion: 4,
    });
    const timer = window.setTimeout(() => {
      client.end(true);
      reject(new Error(`MQTT timeout: ${url}`));
    }, 9000);
    client.once("connect", () => {
      window.clearTimeout(timer);
      resolve(client);
    });
    client.once("error", (error) => {
      window.clearTimeout(timer);
      client.end(true);
      reject(error);
    });
  });
}

export function reconnectDelayMs(attempt: number): number {
  return Math.min(RECONNECT_MAX_MS, RECONNECT_BASE_MS * 2 ** Math.max(0, attempt));
}

function subscribeToTopic(client: MqttClient, topic: string): Promise<void> {
  return new Promise((resolve, reject) => {
    client.once("close", () => reject(new Error("MQTT closed while subscribing")));
    client.subscribe(topic, { qos: 1 }, (error) => {
      if (error) reject(error);
      else resolve();
    });
  });
}

export function createMqttTransport(
  playerId: string,
  options: {
    connectBroker?: (url: string, clientId: string) => Promise<MqttClient>;
    retryDelayMs?: (attempt: number) => number;
  } = {},
): MultiplayerTransport {
  const openBroker = options.connectBroker ?? connectBroker;
  const retryDelayMs = options.retryDelayMs ?? reconnectDelayMs;
  let client: MqttClient | null = null;
  let topic = worldTopic(DEFAULT_WORLD_ID);
  let messageHandler: ((message: MultiplayerMessage) => void) | null = null;
  let statusHandler: ((status: ConnectionStatus) => void) | null = null;
  // Bumped by connect() and disconnect(); anything from an older generation is stale.
  let connectGen = 0;
  let retryTimer: ReturnType<typeof setTimeout> | null = null;
  let retryAttempt = 0;

  const setStatus = (status: ConnectionStatus) => {
    statusHandler?.(status);
  };

  const dropClient = () => {
    if (!client) return;
    const current = client;
    client = null;
    current.end(true);
  };

  const clearRetry = () => {
    if (retryTimer === null) return;
    clearTimeout(retryTimer);
    retryTimer = null;
  };

  const scheduleRetry = (gen: number) => {
    if (gen !== connectGen) return;
    setStatus("offline");
    clearRetry();
    retryTimer = setTimeout(() => {
      retryTimer = null;
      openRoom(gen).catch(() => scheduleRetry(gen));
    }, retryDelayMs(retryAttempt));
    retryAttempt += 1;
  };

  const openRoom = async (gen: number): Promise<void> => {
    setStatus("connecting");
    let lastError: unknown = null;
    for (const broker of MQTT_BROKERS) {
      let next: MqttClient | null = null;
      try {
        const clientId = `vrpg-${playerId.slice(0, 12)}-${Math.random().toString(16).slice(2, 8)}`;
        next = await openBroker(broker, clientId);
        if (gen !== connectGen) {
          next.end(true);
          return;
        }
        // Without a listener, a late socket error would be thrown as uncaught.
        next.on("error", () => {});
        next.on("message", (_topic, payload) => {
          if (gen !== connectGen) return;
          const parsed = parseMessage(payload.toString());
          if (parsed) messageHandler?.(parsed);
        });
        await subscribeToTopic(next, topic);
        if (gen !== connectGen) {
          next.end(true);
          return;
        }
        const live = next;
        client = live;
        live.on("close", () => {
          if (client !== live) return;
          client = null;
          live.end(true);
          scheduleRetry(gen);
        });
        retryAttempt = 0;
        setStatus("online");
        return;
      } catch (error) {
        next?.end(true);
        if (gen !== connectGen) return;
        lastError = error;
      }
    }
    throw lastError instanceof Error ? lastError : new Error("No MQTT broker available");
  };

  return {
    async connect(worldId: string) {
      const gen = ++connectGen;
      clearRetry();
      retryAttempt = 0;
      dropClient();
      topic = worldTopic(worldId);
      try {
        await openRoom(gen);
      } catch (error) {
        scheduleRetry(gen);
        throw error;
      }
    },
    disconnect() {
      connectGen += 1;
      clearRetry();
      dropClient();
    },
    publish(message: MultiplayerMessage) {
      if (!client || !client.connected) return false;
      // Losing a trade message can leave the two inventories out of step, and losing a blow the two monsters.
      client.publish(topic, serializeMessage(message), { qos: message.type.startsWith("trade_") || message.type === "monster_hit" || message.type === "monster_kill" || message.type === "party_heal" || message.type === "party_aid" ? 1 : 0 });
      return true;
    },
    onMessage(handler) {
      messageHandler = handler;
    },
    onStatus(handler) {
      statusHandler = handler;
    },
  };
}
