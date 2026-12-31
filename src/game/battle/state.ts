import { ascended, stemOf } from "./ascend";
import { WEAR_SLOT, WEAR_SLOTS, comboOf, isWear } from "./pieces";
import { powerRank, powersOn } from "../player/pieces";
import { callingLevel } from "../player/calling";
import { beastBar, parentOf } from "./beastArts";
import { practised, rankAt, spellStanding } from "./practice";
import type { Act } from "./acts";
import type { GiftDots } from "./gifts";
import { wayOf, type Way } from "./ways";
import type { AidKind } from "../content/partySpells";
import { ARTS, HEAL_SLOT, FORGED_SLOT, FORMS, LEGEND_SLOT, MAX_RANK, SOLD_SLOT, VITA, grown, opensAt, trailArts, variantOf, vitaOf, type Art, type Form, type FormId } from "./arts";
import type { DamageElement, GameState, PlayerState } from "../types";

/** All times are moments of the clock in milliseconds: something lasts while `now` is before it. */
export interface Wound { until: number; next: number; each: number; color: string; /** What it wounds with: a bleeding is of steel, a burn is of fire. */ element?: DamageElement }
export type Ail = "slow" | "weak" | "mark" | "stun" | "root" | "blind" | "fear" | "guard";
export interface Mind extends Partial<Record<Ail, number>> { /** Of the poison of an assassin, or charges of plague; and until when a full one does not spill again. */ doses?: number; spill?: number; /** How grown the spell was that left them. */ sting?: number;
  /** Cracks, charges or cold left by the ways of the trails, until when they last, and until when it stands firm against more. */
  laid?: number;
  laidUntil?: number;
  firm?: number;
  frozen?: number;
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
  /** The moment of a boss that is going on, and how many it has had (acts.ts). */
  act?: Act;
  acts?: number;
  /** Deaths of its own it has seen, under the rule of the grudge. */
  grudge?: number;
  /** The spell that is ready again if it dies before then. */
  reap?: { art: string; until: number };
  /** An ally that holds its attention. */
  bait?: { id: string; until: number };
  /** Called by the guardian: until then it comes, whatever it likes to do. */
  taunt?: number;
  /** Until then no ally fools it again. */
  wise?: number;
}
export type Buff = "shield" | "reflect" | "rage" | "haste" | "undying" | "regen" | "hide" | /** Unseen, and still free to strike. */ "unseen" | "next" | "might" | "aegis" | "flow" | "dodge" | /** The great state of the calling (content/surges.ts). */ "surge" | /** The Mana Shield, for those who look. */ "veil";
/** The long ones: they outlive a fight, a door and a journey, but not a death. */
export const LASTING: Buff[] = ["might", "aegis", "flow", "surge"];
export type Curse = "root" | "mute" | "sap" | "slow";
export interface Zone { id: number; /** For a wall: how many tiles. */ wide?: number; art: string; x: number; y: number; until: number; next: number; /** When a walking one last moved. */ moved?: number; /** For a wall: which way it faces. */ angle?: number; /** Laid by a friend: only to be looked at. */ far?: boolean; /** Of the second degree. */ two?: boolean }
/** The tiles a wall stands on. Corner to corner is enough: monsters do not walk aslant. */
export function wallOf(zone: Pick<Zone, "x" | "y" | "angle">, tiles: number): { x: number; y: number }[] {
  const [dx, dy] = [Math.cos(zone.angle ?? 0), -Math.sin(zone.angle ?? 0)];
  const [k, half] = [Math.max(Math.abs(dx), Math.abs(dy)), Math.floor(tiles / 2)];
  return Array.from({ length: tiles }, (_, i) => ({ x: Math.round(zone.x) + Math.round(((i - half) * dx) / k), y: Math.round(zone.y) + Math.round(((i - half) * dy) / k) }));
}
export interface Pet { id: string; art: string; look: string; x: number; y: number; step: number; blow: number; west?: boolean; /** It stays until this is gone. */ hp: number; maxHp: number; /** Still growing: it bites softer. */ young?: boolean; /** Its last bite: when and where. */ bit?: { at: number; x: number; y: number }; /** Until then its next bite is a leap, and twice as strong. */ leap?: number; /** Bites so far, for the third one of an alpha. */ bites?: number; /** A reflection goes back to its mirror at this time, and stayed this long in all. Beasts and ghosts have none. */ until?: number; span?: number }
/** The spell a zone is made of, as it looks. */
export const artOfZone = (zone: Pick<Zone, "art" | "two">): Art => (zone.two ? ascended(ARTS[zone.art]) : ARTS[zone.art]);
/** Something already on its way: a spell that falls, a jump of a chain, or the trick of a monster. */
export type Coming =
  | { id: number; at: number; kind: "land"; art: string; x: number; y: number }
  | { id: number; at: number; kind: "hit"; art: string; uid: string; from: { x: number; y: number }; plain?: boolean; /** A shot without mana. */ dry?: boolean; visit?: boolean }
  | { id: number; at: number; kind: "trick"; uid: string; trick: Trick; x: number; y: number; angle: number }
  /** Of nobody: an ember that bursts, a star that falls. It takes a share of the health. */
  | { id: number; at: number; kind: "ember"; x: number; y: number; reach: number; share: number }
  /** What is left of somebody who died burning. */
  | { id: number; at: number; kind: "blaze"; x: number; y: number; each: number };
export interface Trick { shape: "around" | "line" | "cone" | "rain"; reach: number; power: number; does?: "burn" | "root" | "poison" | "mute" | "sap" | "drain" | "dispel"; dash?: boolean; boom?: boolean; magic?: boolean; /** Spots where it does not reach. */ safe?: { x: number; y: number; reach: number }[] }

/** A friend a spell is meant for: who, and where they stood. */
export interface Friend { id: string; name: string; x: number; y: number }

export interface Battle {
  foes: Record<string, Mind>;
  /** Art id: when it is ready again. */
  ready: Record<string, number>;
  /** Between two attack spells. */
  breath: number;
  /** Seconds counted towards the next cure of a mastery. */
  mend?: number;
  /** The dots of the gift of the calling (gifts.ts). */
  dots?: GiftDots;
  spoken?: boolean;
  /** The next star of a broken sky. */
  sky?: number;
  /** Wounds kept for the oath, and the health of the last seconds. */
  vow?: { until: number; hurt: number };
  past?: number[];
  swing: number;
  step: number;
  sip: number;
  /** How long the last bottle asked for in all, for the button to fill by. */
  sipWait?: number;
  buffs: Partial<Record<Buff, number>>;
  curses: Partial<Record<Curse, number>>;
  dot?: Wound;
  /** When the armour can save its bearer again. */
  ward?: number;
  zones: Zone[];
  coming: Coming[];
  pets: Pet[];
  /** The body the character has taken. */
  form?: { id: FormId; until: number; /** Stronger by this much, for the marks it was paid with. */ more?: number; /** The spell that called it, and the share of the mana it takes each second. */ art?: string; keep?: number };
  /** How many blows the Mana Shield still stops; and until when it cannot be raised again. */
  veil?: number;
  veilRest?: number;
  /** How full the gauge of the great state is, from 0 to 100. */
  sp?: number;
  /** The element left on an arcane blade, and how many blows it still has. */
  blade?: { element: DamageElement; color: string; n: number };
  /** The spell that is being doubled, all of it. */
  twice?: { art: string; until: number };
  /** After a dodge, the next blow until then is a critical. */
  riposte?: number;
  /** When the next bottle of mana may be drunk by itself. */
  sipMana?: number;
  /** Bites in a row in the body of a beast, and the last tile walked on. */
  bites?: number;
  walk?: { x: number; y: number; at: number };
  /** How far the way of the trail has come (ways.ts): marks, until when they last, since when and where one stands still, and for how long a spent one still counts. */
  way?: { n: number; until: number; since: number; x: number; y: number; hot?: number; /** The last spell of a combo. */ last?: string };
  /** Health stolen in this turn: how much more may still come. */
  sips?: { until: number; left: number };
  /** Asked for from too far away: it is cast as soon as the character gets there. */
  wanted?: string;
  /** Where the mouse was when it was asked for. */
  wantedAt?: { x: number; y: number };
  /** The friend it was asked for. */
  wantedFor?: Friend;
  /** Until then the character is being walked by hand, and does not run after the target. */
  byHand?: number;
  /** The monster the player picked: only that one is followed. */
  prey?: string;
  /** The monster the player clicked: a melee fighter walks up to it. */
  chase?: string;
  tick: number;
  nextId: number;
}

export const CALM: Battle = { foes: {}, ready: {}, breath: 0, swing: 0, step: 0, sip: 0, buffs: {}, curses: {}, zones: [], coming: [], pets: [], tick: 0, nextId: 1 };
export const battleOf = (state: Pick<GameState, "battle">): Battle => state.battle ?? CALM;
export const lasts = (moment: number | undefined, now: number): boolean => moment !== undefined && moment > now;

/** The trail the character follows: 0, 1 or 2. */
export const trailOf = (player: PlayerState): number => player.progress?.arts?.[0] ?? 0;
/** How far a spell has grown, from 1 to 10: by use for those of the trail and Vita, by rewriting for the others. */
export const rankOf = (player: PlayerState, id: string): number => (isWear(id) ? powerRank(player, WEAR_SLOTS[ARTS[id].slot - WEAR_SLOT]) : player.progress?.spells && practised(id) ? rankAt(spellStanding(player, id).level) : Math.max(1, Math.min(MAX_RANK, player.progress?.ranks?.[parentOf(id) ?? id] ?? 1)));
/** A spell as this character casts it, with what its use has made of it. */
/** Whether the rite of the second life was done. */
export const hasSecondLife = (player: Pick<PlayerState, "progress" | "branch">): boolean => player.branch === "elemental" && player.progress?.story?.second_life === "done";
/** Whether this character took it to the second degree (player/anvil.ts). */
const twice = (player: PlayerState, id: string): boolean => player.progress?.two?.includes(stemOf(id)) ?? false;
export const artFor = (player: PlayerState, id: string): Art => { const art = grownFor(player, id); return twice(player, id) ? ascended(art) : art; };
const grownFor = (player: PlayerState, id: string): Art => grown(isWear(id) ? comboOf(ARTS[id], player.branch, trailOf(player)) : id === "vita" ? vitaOf(player.branch, hasSecondLife(player)) : ARTS[id], rankOf(player, id));
/** The first three places of each trail come with the calling; the others are written or bought (player/scribe.ts). */
const GIVEN = [0, 4, 1];
export const knowsArt = (player: PlayerState, art: Art): boolean => art.slot >= HEAL_SLOT || GIVEN.includes(art.slot) || !player.progress?.known || player.progress.known.includes(art.id);
/** The nine keys of the bar, or null while the place is still shut or the spell not made yet. */
export function kit(player: PlayerState): (Art | null)[] {
  // In another body: its own spells, all of them open, and Vita where it always is.
  if (player.shape && player.shape in FORMS) return [...beastBar(player.shape as FormId), "vita"].map((id) => (id ? artFor(player, id) : null));
  return [...trailArts(player.branch, trailOf(player)), VITA].map((art) => ((art.slot >= HEAL_SLOT ? player.level : callingLevel(player)) >= opensAt(art) && knowsArt(player, art) ? artFor(player, art.id) : null));
}
/** The spells of no trail: what was bought, and what a quest taught. */
export function specials(player: PlayerState): [sold: Art | null, legend: Art | null, written: Art | null] {
  const { owned = [], worn = [] } = player.progress ?? {};
  const pick = (slot: number) => { const id = worn.find((entry) => ARTS[entry]?.slot === slot && owned.includes(entry)); const own = id && variantOf(id, player.branch); return own && player.level >= opensAt(ARTS[own]) && (slot !== FORGED_SLOT || ARTS[own].branch === player.branch) ? artFor(player, own) : null; };
  return [pick(SOLD_SLOT), pick(LEGEND_SLOT), pick(FORGED_SLOT)];
}
/** Learned, and on its key: one of each kind at a time. */
export function withSpecial(player: PlayerState, id: string): PlayerState {
  const { owned = [], worn = [] } = player.progress;
  return { ...player, progress: { ...player.progress, owned: owned.includes(id) ? owned : [...owned, id], worn: [...worn.filter((entry) => ARTS[entry]?.slot !== ARTS[id].slot), id] } };
}
/** The powers of helmet, legs and boots, each on a key of its own. */
export const wearArts = (player: PlayerState): (Art | null)[] => powersOn(player).map((art) => art && artFor(player, art.id));
export const canCast = (player: PlayerState, id: string): boolean => [...kit(player), ...specials(player), ...wearArts(player)].some((art) => art?.id === id);
/** The body the character is in now, if it is not its own. */
export const formOf = (battle: Battle, now: number): Form | null => (battle.form && battle.form.until > now ? FORMS[battle.form.id] : null);
/** Behind the shield: more blows are stopped, one's own are softer, and the shield is learned three times as fast. */
export const guarding = (player: PlayerState): boolean => player.progress?.guard === true && Boolean(player.equipment?.shield);
/** The row of marks over the character: how many are lit, for the way of its trail (ways.ts). */
export function wayMarks(state: Pick<GameState, "player" | "battle" | "activeMonsterUid">, now: number): { way: Way; n: number } | null {
  const way = wayOf(state.player);
  if (!way) return null;
  const { way: come, foes } = battleOf(state);
  const target = state.activeMonsterUid ? foes[state.activeMonsterUid] : undefined;
  const held = () => Object.values(foes).filter((mind) => [mind.root, mind.slow, mind.stun].some((until) => lasts(until, now))).length;
  const n = way.id === "shade" ? Number(now >= (come?.until ?? 0)) : way.id === "doses" ? (target?.dot ? target.doses ?? 0 : 0) : way.id === "ground" ? held() : way.id === "blood" ? Math.floor((1 - state.player.hp / state.player.maxHp) / 0.15) : way.id === "burn" ? Object.values(foes).filter((mind) => mind.dot).length : way.id === "stagger" || way.id === "charge" || way.id === "chill" || way.id === "verdict" || way.id === "seeds" ? ((target?.laidUntil ?? 0) > now ? target?.laid ?? 0 : 0) : way.id === "pack" ? battleOf(state).pets.length : way.id === "plague" ? [target?.slow, target?.weak, target?.mark, target?.blind, target?.root, target?.dot?.until].filter((until) => lasts(until, now)).length : way.id === "shared" ? (["aegis", "might", "flow"] as const).filter((buff) => lasts(battleOf(state).buffs[buff], now)).length : way.id === "fury" && (come?.hot ?? 0) > now ? way.most : come && come.until > now ? come.n : 0;
  return { way, n: Math.min(way.most, n) };
}
/** In a fight: something is after the player, or was a moment ago. */
export const fighting = (state: Pick<GameState, "battle" | "activeMonsterUid">): boolean => Object.keys(battleOf(state).foes).length > 0;

/** The help of a friend, in the terms of the free combat. Without a length it is one of the old party spells, and those bless for long. */
export function withAid(battle: Battle, aid: AidKind | null, now: number, seconds?: number): Battle {
  if (!aid || aid === "heal" || aid === "revive") return battle;
  if (aid === "cleanse") return { ...battle, curses: {}, dot: undefined };
  const [buff, long]: [Buff, number] = aid === "ward" ? (seconds ? ["shield", seconds] : ["aegis", 90]) : aid === "bless" ? (seconds ? ["rage", seconds] : ["might", 90]) : aid === "regen" ? (seconds ? ["regen", seconds] : ["flow", 45]) : aid === "prism" ? ["shield", 8] : [aid, seconds ?? 60];
  return { ...battle, buffs: { ...battle.buffs, [buff]: Math.max(battle.buffs[buff] ?? 0, now + long * 1000) } };
}
/** What shows around the body: the names of everything at work on it. */
export const blessingsOf = (battle: Battle, now: number): Buff[] => (["shield", "reflect", "rage", "haste", "undying", "regen", "might", "aegis", "flow", "surge", "veil", "unseen"] as const).filter((buff) => (buff === "veil" ? Boolean(battle.veil) : lasts(battle.buffs[buff], now)));
/** A monster that has just noticed the player. */
export const fresh = (now: number): Mind => ({ mad: now + 9000, step: now + 250, blow: now + 900, trick: now + 3500 });
