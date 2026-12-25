import { ARTS, OPENS, VITA, type Art } from "./arts";
import type { GameState, PlayerState } from "../types";

/** All times are moments of the clock in milliseconds: something lasts while `now` is before it. */
export interface Wound { until: number; next: number; each: number; color: string }
export type Ail = "slow" | "weak" | "mark" | "stun" | "root" | "blind" | "fear" | "guard";
export interface Mind extends Partial<Record<Ail, number>> {
  /** After the player until then, unless it is hurt again. */
  mad: number;
  step: number;
  blow: number;
  trick: number;
  dot?: Wound;
  /** Ran away once already; its fuse is lit; servants called. */
  fled?: boolean;
  fuse?: boolean;
  called?: number;
  /** An ally that holds its attention. */
  bait?: { id: string; until: number };
}
export type Buff = "shield" | "reflect" | "rage" | "haste" | "undying" | "regen" | "hide" | "next";
export type Curse = "root" | "mute" | "sap" | "slow";
export interface Zone { id: number; art: string; x: number; y: number; until: number; next: number }
export interface Pet { id: string; art: string; look: string; x: number; y: number; until: number; step: number; blow: number; west?: boolean }
/** Something already on its way: a spell that falls, a jump of a chain, or the trick of a monster. */
export type Coming =
  | { id: number; at: number; kind: "land"; art: string; x: number; y: number }
  | { id: number; at: number; kind: "hit"; art: string; uid: string; from: { x: number; y: number }; plain?: boolean; visit?: boolean }
  | { id: number; at: number; kind: "trick"; uid: string; trick: Trick; x: number; y: number; angle: number };
export interface Trick { shape: "around" | "line" | "cone" | "rain"; reach: number; power: number; does?: "burn" | "root" | "poison" | "mute" | "sap" | "drain" | "dispel"; dash?: boolean; boom?: boolean; magic?: boolean }

export interface Battle {
  foes: Record<string, Mind>;
  /** Art id: when it is ready again. */
  ready: Record<string, number>;
  /** Between two attack spells. */
  breath: number;
  swing: number;
  step: number;
  sip: number;
  buffs: Partial<Record<Buff, number>>;
  curses: Partial<Record<Curse, number>>;
  dot?: Wound;
  zones: Zone[];
  coming: Coming[];
  pets: Pet[];
  /** Asked for from too far away: it is cast as soon as the character gets there. */
  wanted?: string;
  /** The monster the player clicked: a melee fighter walks up to it. */
  chase?: string;
  tick: number;
  nextId: number;
}

export const CALM: Battle = { foes: {}, ready: {}, breath: 0, swing: 0, step: 0, sip: 0, buffs: {}, curses: {}, zones: [], coming: [], pets: [], tick: 0, nextId: 1 };
export const battleOf = (state: Pick<GameState, "battle">): Battle => state.battle ?? CALM;
export const lasts = (moment: number | undefined, now: number): boolean => moment !== undefined && moment > now;

/** The spell on each place, or null while the place is still shut. */
export function kit(player: PlayerState): (Art | null)[] {
  const picks = player.progress?.arts ?? [];
  return [...OPENS.map((levels, slot) => {
    if (player.level < levels[0]) return null;
    const pick = picks[slot] ?? 0;
    return ARTS[`${player.branch}_${slot}${player.level >= (levels[pick] ?? 99) ? pick : 0}`];
  }), VITA];
}
/** In a fight: something is after the player, or was a moment ago. */
export const fighting = (state: Pick<GameState, "battle" | "activeMonsterUid">): boolean => Object.keys(battleOf(state).foes).length > 0;

/** The help of a friend, in the terms of the free combat. */
export function withAid(battle: Battle, aid: "heal" | "ward" | "bless" | "cleanse" | "regen" | "revive" | "prism" | null, now: number): Battle {
  if (aid === "ward" || aid === "prism") return { ...battle, buffs: { ...battle.buffs, shield: now + 6000 } };
  if (aid === "bless") return { ...battle, buffs: { ...battle.buffs, rage: now + 6000 } };
  if (aid === "regen") return { ...battle, buffs: { ...battle.buffs, regen: now + 6000 } };
  if (aid === "cleanse") return { ...battle, curses: {}, dot: undefined };
  return battle;
}
/** A monster that has just noticed the player. */
export const fresh = (now: number): Mind => ({ mad: now + 9000, step: now + 250, blow: now + 900, trick: now + 3500 });
