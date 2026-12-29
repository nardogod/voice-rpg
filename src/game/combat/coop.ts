import type { Happening } from "../battle/engine";
import { chebyshev } from "./combat";
import { findMemberByName, PARTY_NEAR_RADIUS, type PartyMemberView } from "../online/party";
import { healOver } from "./overheal";
import { gainXp } from "../adventure/story";
import { PARTY_SPELLS, partySpell, type AidKind, type PartySpellDef } from "../content/partySpells";
import { magicSkillBonus } from "../player/skills";
import { combatStats, healPowerBonus } from "./stats";
import type { CombatEffects, DeathReport, MapMonster, PlayerState } from "../types";
import { EFFECT_TURNS, MADNESS_HEALING, inMadness, prismShare, raisePrism } from "./vocations";

export const SIO_RANGE = PARTY_NEAR_RADIUS;
export const TAUNT_MANA_COST = 8;
export const TAUNT_RADIUS = 5;
export const TAUNT_TURNS = 4;
export const TAUNT_COOLDOWN_MS = 4000;

export interface ActiveTaunt {
  guardianId: string;
  x: number;
  y: number;
  turnsLeft: number;
  radius: number;
}

export function canCastExuraSio(player: PlayerState): boolean {
  return player.vocation === "healer" && (player.branch === "classic" || player.branch === "naturalist");
}

export function canCastExetaRes(player: PlayerState): boolean {
  return player.vocation === "knight" && player.branch === "guardian";
}

/** In a group dungeon a taunt holds the monster this long, whatever the others do. */
export const TAUNT_HOLD_MS = 12_000;

/** Each magic level adds this much to what a healer gives to others. */
export const AID_PER_MAGIC_LEVEL = 0.03;
/** The Naturalist heals others for less, and lives longer alone. */
const NATURALIST_AID = 0.8;

/** The least and the most a party spell heals in the hands of this healer. */
export function aidRange(player: PlayerState, def: PartySpellDef): [number, number] {
  const { minVal, maxVal } = def.spell;
  if (def.aid === "prism") return [Math.round(prismShare(player) * 100), Math.round(prismShare(player) * 100)];
  if (maxVal === 0) return [0, 0];
  const classic = player.branch === "classic";
  const flat = healPowerBonus(player) + (classic ? Math.floor(combatStats(player).mag / 6) : 0);
  const scale = (classic ? 1 : NATURALIST_AID) * (1 + magicSkillBonus(player) * AID_PER_MAGIC_LEVEL);
  return [Math.round((minVal + flat) * scale), Math.round((maxVal + flat) * scale)];
}

export function exuraSioHealAmount(player: PlayerState, roll = 0.5, spellId = "exura_sio"): number {
  const [low, high] = aidRange(player, partySpell(spellId) ?? PARTY_SPELLS[0]);
  return low + Math.round(Math.max(0, Math.min(1, roll)) * (high - low));
}

export type AidRefusal = "vocation" | "mana" | "wait" | "target" | "fallen";
export interface AidTarget { id: string; name: string; x: number; y: number }

/** Who a party spell reaches, and how much it gives them. Nothing is spent when it is refused. */
export function planAid(
  player: PlayerState,
  casterId: string,
  casterName: string,
  members: PartyMemberView[],
  def: PartySpellDef,
  now: number,
  readyAt: number,
  rawName?: string | null,
  roll = 0.5,
): { ok: true; player: PlayerState; targets: AidTarget[]; amount: number } | { ok: false; reason: AidRefusal } {
  if (!canCastExuraSio(player) || (def.branch && def.branch !== player.branch)) return { ok: false, reason: "vocation" };
  if (now < readyAt) return { ok: false, reason: "wait" };
  if (player.mana < def.spell.manaCost) return { ok: false, reason: "mana" };
  const caster = { id: casterId, name: casterName, x: player.x, y: player.y };
  const near = members.filter((member) => member.id !== casterId && chebyshev(player.x, player.y, member.x, member.y) <= SIO_RANGE);
  let targets: AidTarget[];
  if (def.aid === "revive") {
    targets = near.filter((member) => member.hp <= 0).slice(0, 1);
    if (targets.length === 0) return { ok: false, reason: "fallen" };
  } else if (def.everyone) {
    targets = [caster, ...near.filter((member) => member.hp > 0)];
  } else {
    const chosen = selectSioTarget(caster, members, rawName);
    targets = chosen ? [chosen] : def.selfToo ? [caster] : [];
    if (targets.length === 0) return { ok: false, reason: "target" };
  }
  return { ok: true, targets, amount: exuraSioHealAmount(player, roll, def.spell.id), player: { ...player, mana: player.mana - def.spell.manaCost } };
}

export const WARD_HITS = 6;
export const REVIVED_HEALTH = 0.4;

/** What a party spell does to the one who receives it. */
export function receiveAid(
  player: PlayerState,
  effects: CombatEffects,
  aid: AidKind,
  amount: number,
  report: DeathReport | null = null,
): { player: PlayerState; effects: CombatEffects; healed: number; ok: boolean } {
  if (aid === "revive") {
    if (!player.dead) return { player, effects, healed: 0, ok: false };
    const whole = gainXp({ ...player, dead: false }, report?.xpLost ?? 0, "en", false).player;
    const hp = Math.max(1, Math.round(whole.maxHp * REVIVED_HEALTH));
    return { player: { ...whole, hp, mana: Math.min(whole.maxMana, player.mana), dead: false, shieldTurns: 2 }, effects, healed: hp, ok: true };
  }
  if (player.dead) return { player, effects, healed: 0, ok: false };
  const { player: healedPlayer, healed } = applyHealToPlayer(player, amount);
  if (aid === "ward") return { player: { ...player, shieldTurns: Math.max(player.shieldTurns, WARD_HITS) }, effects, healed: 0, ok: true };
  if (aid === "prism") return { player, effects: raisePrism(effects, amount / 100), healed: 0, ok: true };
  if (aid === "bless") return { player, effects: { ...effects, rageTicks: EFFECT_TURNS }, healed: 0, ok: true };
  if (aid === "cleanse") return { player: healedPlayer, effects: { ...effects, venomTicks: 0, webTicks: 0 }, healed, ok: true };
  if (aid === "regen") return { player: healedPlayer, effects: { ...effects, regenTicks: EFFECT_TURNS }, healed, ok: true };
  return { player: healedPlayer, effects, healed, ok: true };
}

/** Who gets the light a Classic Healer's attack gives back: the most wounded, the healer included. */
export function lightTarget(player: PlayerState, casterId: string, members: PartyMemberView[]): PartyMemberView | null {
  const friend = selectSioTarget({ id: casterId, x: player.x, y: player.y }, members);
  return friend && friend.hp / Math.max(1, friend.maxHp) < player.hp / Math.max(1, player.maxHp) ? friend : null;
}

/** What a spell of the free combat gives to each friend: whoever is within reach, or only the most wounded of them. */
export function shareAid(
  event: Extract<Happening, { kind: "aid" }>,
  casterId: string,
  at: { x: number; y: number },
  members: PartyMemberView[],
): { friend: PartyMemberView; amount: number; gifts: NonNullable<typeof event.gifts> }[] {
  let near = members.filter((friend) => friend.id !== casterId && friend.hp > 0 && Math.hypot(friend.x - at.x, friend.y - at.y) <= event.reach + 0.5);
  if (event.to) near = near.filter((friend) => friend.id === event.to);
  if (event.worst) near = near.filter((friend) => friend.hp < friend.maxHp).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp).slice(0, 1);
  return near.map((friend) => ({ friend, amount: event.share > 0 && friend.hp < friend.maxHp ? Math.max(1, Math.round(friend.maxHp * event.share * (friend.id === event.focus ? 1.5 : 1))) : 0, gifts: event.gifts ?? [] })).filter(({ amount, gifts }) => amount > 0 || gifts.length > 0);
}

/** Healing that comes from a friend. A Berserker in madness only takes half of it. */
export function applyHealToPlayer(player: PlayerState, amount: number): { player: PlayerState; healed: number } {
  const { player: next, healed } = healOver(player, amount * (inMadness(player) ? MADNESS_HEALING : 1));
  return { player: next, healed };
}

export function selectSioTarget(
  caster: { id: string; x: number; y: number },
  members: PartyMemberView[],
  rawName?: string | null,
): PartyMemberView | null {
  const nearby = members.filter(
    (member) => member.id !== caster.id && member.hp > 0 && chebyshev(caster.x, caster.y, member.x, member.y) <= SIO_RANGE,
  );
  if (nearby.length === 0) return null;
  const name = rawName?.trim() ?? "";
  if (!name || /^(amigo|amiga|friend|party|grupo)$/i.test(name)) {
    return [...nearby].sort((a, b) => a.hp / Math.max(1, a.maxHp) - b.hp / Math.max(1, b.maxHp) || a.hp - b.hp)[0] ?? null;
  }
  // With a single friend around, a misheard name can only mean them.
  return findMemberByName(nearby, name) ?? (nearby.length === 1 ? nearby[0] : null);
}

export function tryCastExetaRes(
  player: PlayerState,
  now: number,
  lastTauntAt: number,
): { ok: true; player: PlayerState } | { ok: false; reason: "vocation" | "mana" | "cooldown" } {
  if (!canCastExetaRes(player)) return { ok: false, reason: "vocation" };
  if (now - lastTauntAt < TAUNT_COOLDOWN_MS) return { ok: false, reason: "cooldown" };
  if (player.mana < TAUNT_MANA_COST) return { ok: false, reason: "mana" };
  return { ok: true, player: { ...player, mana: player.mana - TAUNT_MANA_COST } };
}

export function monstersInTauntRange(monsters: MapMonster[], x: number, y: number, radius = TAUNT_RADIUS): MapMonster[] {
  return monsters.filter((monster) => chebyshev(monster.x, monster.y, x, y) <= radius);
}

export function applyTaunt(taunts: ActiveTaunt[], next: ActiveTaunt): ActiveTaunt[] {
  return [...taunts.filter((taunt) => taunt.guardianId !== next.guardianId), next];
}

export function tickTaunts(taunts: ActiveTaunt[]): ActiveTaunt[] {
  return taunts
    .map((taunt) => ({ ...taunt, turnsLeft: taunt.turnsLeft - 1 }))
    .filter((taunt) => taunt.turnsLeft > 0);
}

export function activeTauntForMonster(monster: MapMonster, taunts: ActiveTaunt[]): ActiveTaunt | null {
  const hits = taunts.filter((taunt) => chebyshev(monster.x, monster.y, taunt.x, taunt.y) <= taunt.radius);
  return hits.sort((a, b) => b.turnsLeft - a.turnsLeft)[0] ?? null;
}

export function shouldSkipCounterattack(
  localId: string,
  monster: MapMonster,
  taunts: ActiveTaunt[],
): boolean {
  const taunt = activeTauntForMonster(monster, taunts);
  return Boolean(taunt && taunt.guardianId !== localId);
}

export function tauntAggroPoint(
  local: PlayerState,
  localId: string,
  monster: MapMonster,
  taunts: ActiveTaunt[],
  guardianPeer?: { x: number; y: number } | null,
): { x: number; y: number } {
  const taunt = activeTauntForMonster(monster, taunts);
  if (!taunt) return { x: local.x, y: local.y };
  if (taunt.guardianId === localId) return { x: local.x, y: local.y };
  if (guardianPeer) return { x: guardianPeer.x, y: guardianPeer.y };
  return { x: taunt.x, y: taunt.y };
}
