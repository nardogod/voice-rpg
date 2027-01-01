import { daylight } from "../player/light";
import { DARK, NIGHT, inTheDark, nightHunt } from "../player/night";
import { realmOfZone } from "../content/realms";
import { ACT_AT, ACT_MS, ACT_WORDS, CHANT_SHARE, LAST_ACT_FROM, SHELL_BLOWS, actAt } from "./acts";
import { breedOf, hasHabit, petBite, petLife, type Habit } from "./breeds";
import { GIFTS_OF, GIFT_MS, SPOKEN_DOTS, dotsOf } from "./gifts";
import { hasRule } from "../adventure/grades";
import { grow, gapOf, growthOf, landOf, levelFor, levelOf, strengthOf } from "../combat/might";
import { MONSTERS, fierceAt, TILE_GRID } from "../content/data";
import { inSight, stairsAt } from "../content/world";
import { chebyshev, stepMonsterToward } from "../combat/combat";
import { DEGREE, elementFor } from "./ascend";
import { elementFactor } from "../combat/elements";
import { sees } from "../combat/area";
import { canStepOn, echoDrop } from "../adventure/story";
import { isCityZone, isWalkable, potionGives, potionWait, quickPotion, removeInventoryItem } from "../helpers";
import { perkSum } from "../player/mastery";
import { withBestiaryBonus } from "../player/progress";
import { stepMs } from "../player/pace";
import { critMore, focusOf, manaBase, traitReach } from "../player/traits";
import { trainMagic, trainShielding, trainWeaponSkill } from "../player/skills";
import { FORMS, ARTS, HEAL_SLOT, trailArts, PRICE, isGrand, type Art, GIFTS, giftOf, type FormId, type GiftKind } from "./arts";
import { keenOf, GUARD_GIVES, GUARD_LEARNS, GUARD_TAKES, blockChance, blowOn, bossArm, bossHide, bossThick, foeArm, foeHide, handOf, healForce, shotCost, SPARK, spellForce, swingForce, unitOf, vitaShare, armOf, beastUnit } from "./might";
import { SURGES, SURGE_FORCE, SURGE_SECONDS, surgeDegree } from "../content/surges";
import { BITE_WORTH, castWorth, practise, rootOf } from "./practice";
import { wallOf, artOfZone, artFor, battleOf, canCast, rankOf, trailOf, type Friend, formOf, guarding, lasts, type Ail, type Battle, type Coming, type Mind, type Pet, type Trick, type Wound, type Zone } from "./state";
import { CRIT, holdOf, missingArm, OFF_HAND, wayOf, type Grip, type WayId } from "./ways";
import { stunChance } from "../combat/vocations";
import { lineOf, natureOf } from "./temper";
import type { DamageElement, Direction, GameState, Lang, MapMonster, PerkKind, PlayerState } from "../types";

/** The stain a number is written on: a wound, nothing at all, poison, or health coming back. */
export type Splat = "hit" | "miss" | "venom" | "heal" | "mine" | "pet" | "crit";
/** What the screen has to show or say. The engine itself never touches the screen. */
export type Happening =
  | { kind: "number"; x: number; y: number; text: string; color: string; splat?: Splat }
  | { kind: "ground"; shape: "around" | "line" | "cone"; x: number; y: number; reach: number; angle: number; color: string; ms: number; foe?: boolean; art?: string }
  | { kind: "bolt"; art?: string; from: { x: number; y: number }; to: { x: number; y: number }; element: DamageElement; color: string; ms: number }
  | { kind: "burst"; x: number; y: number; element: DamageElement; color: string; size: number; uid?: string; art?: string }
  | { kind: "say"; uid: string; x: number; y: number; text: string }
  | { kind: "cast"; art: Art; x: number; y: number; to: { x: number; y: number } | null; angle: number; /** A friend, when it is not this player. */ by?: string }
  | { kind: "swing"; to: { x: number; y: number }; from?: { x: number; y: number }; by?: string }
  | { kind: "sound"; what: "hit" | "cast" | "hurt" | "heal" | "blocked" | "skill" | "step" | "block" }
  | { kind: "log"; tone: "combat" | "loot" | "system" | "blocked"; text: string }
  /** What a spell gives to the friends within reach: a share of their own health, and what else of it falls on them. `worst`: only to the most wounded. */
  /** A blessing or a cure has come over somebody: `to` is a friend, nobody is the character. */
  /** The guardian calls everybody on itself: who heard, and where they stood. */
  | { kind: "taunt"; x: number; y: number; reach: number; foes: { uid: string; x: number; y: number }[]; by?: string }
  | { kind: "boon"; x: number; y: number; to?: string; by?: string; gifts: GiftKind[]; heal?: boolean }
  | { kind: "aid"; art: Art; share: number; reach: number; worst?: boolean; /** Only for this one. */ to?: string; /** Half as much again for this one. */ focus?: string; gifts?: [aid: GiftKind, seconds: number][] }
  /** Not of a fight: a blow at a tree, a vein or a plant. `last` fells it. */
  | { kind: "work"; x: number; y: number; trade: string; color: string; strike?: boolean; last?: boolean }
  /** Somebody puts the knife to a fallen beast: for everybody else it is taken. */
  | { kind: "flay"; uid: string; x: number; y: number }
  | { kind: "start"; uid: string }
  | { kind: "dead"; uid: string | null };

export interface Env {
  lang: Lang;
  random: () => number;
  /** A monster has fallen: the prize, the quests and what is left of the list. */
  fell: (state: GameState, monster: MapMonster) => GameState;
  /** Whom a monster of a shared dungeon is after, when it is not this player. */
  others?: (uid: string) => boolean;
  /** Levels of the party members close by. */
  mates?: () => number[];
  /** The character is walking after a friend, and does not run after the target. */
  tied?: () => boolean;
}

/** One turn, as in Tibia: a blow of the weapon and a spell of attack each. Heals do not wait for it. */
export const TURN = 2000;
export const BREATH = TURN;
/** With one spell a turn, each has to weigh more than when they came every second. */
export const SPELL_WEIGHT = 1.85;
/** Monsters are quicker on their feet at high levels and spend less time walking, so each blow is lighter. */
const FOE_WEIGHT = 0.73;
/** Allies at the same time. */
/** Between two ambushes. */
const SHADE_BACK = 6000;
const MANY = new Set(["cone", "line", "around", "rain", "zone", "chain"]);
const ALONE = new Set(["one", "rush"]);
/** The health of an ally beside that of who called it, and what a blow takes from the hardest of them. */
const BITE = 0.17;
/** The wolf that comes when somebody without beasts points at a prey, and the share of a grown one's bite. */
const PUP = "naturalist_42";
const YOUNG = 0.6;
/** Of plague on one monster, what each one does in a second, and how much more for every other monster that has it. */
const CHARGES = 4, CHARGE = 0.19, CONTAGION = 0.42;
/** The Mana Shield: how many blows it stops, whole, at first and at level 100, one more at a time (levels 33, 66 and 99); and the wait from one cast to the next. It asks for no mana. */
export const VEIL_HITS = 5, VEIL_MOST = 8, VEIL_EACH = 33, VEIL_REST = 20_000;
export const veilHits = (level: number): number => Math.min(VEIL_MOST, VEIL_HITS + Math.floor(level / VEIL_EACH));
/** Of the ten seconds unseen, the ones in which a boss already sees again. */
const BOSS_LOST = 6000;
/** A share of the mana for each second in another body, and for each bite of an ally. */
export const FORM_KEEP: Record<FormId, number> = { wolf: 0.017, werewolf: 0.023, panther: 0.023, bear: 0.021, ent: 0.021, stag: 0.015, chimera: 0.036, colossus: 0.036 };
export const PET_KEEP = 0.007;
/** The stronger the character, the more these ask for. */
export const keepOf = (player: PlayerState, share: number): number => share * (0.75 + Math.min(100, player.level) / 110);
/** Below this share of mana a bottle is opened by itself, while there is health enough not to need the other one. */
export const SIP_AT = 0.5;
/** What each ally on the ground adds to the spells that call on them. */
const KIN = 0.07;
const MOST_PETS = 4;
/** They fight beside their master, not instead of him. */
export const PET_WORK = 0.78;
const petHealth = (player: PlayerState, look: string, rank: number, share = 1): number => Math.max(1, Math.round(petLife(player, look, rank) * share * (1 + perkSum(player, "stay") / 100)));
const FORGET = 8000;
/** The most health one can steal in a turn. */
const SIPS = 0.08;
const COLORS: Record<DamageElement, string> = { physical: "#ffe9c8", fire: "#ff9a4a", ice: "#8fe3ff", energy: "#d0b0ff", earth: "#a8e05a", holy: "#ffe08a", death: "#e07ac0" };

type Spot = { x: number; y: number };
/** With how many of its kind one that calls for help is content. */
const CALLS = 3;
const far = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.y - b.y);
const angleOf = (from: Spot, to: Spot) => Math.atan2(to.x - from.x, to.y - from.y);
const turnOf = (from: Spot, to: Spot): Direction => (Math.abs(to.x - from.x) > Math.abs(to.y - from.y) ? (to.x > from.x ? "east" : "west") : to.y > from.y ? "south" : "north");
export const reachOfWeapon = (player: PlayerState): number => { const reach = armOf(player)?.range ?? 1; return reach > 1 ? Math.min(7, reach + 1.5) + (wayOf(player)?.id === "focus" ? 1 : 0) + perkSum(player, "reach") + traitReach(player) : 1.5; };
/** How far a spell goes from the character; what falls from the sky goes far whatever its size. */
export const spanOf = (art: Art): number => (art.shape === "rain" || art.fx.aim ? 7.5 : art.reach);
export const needsFoe = (art: Art): boolean => ["one", "cone", "line", "rain", "chain", "rush"].includes(art.shape) || Boolean(art.fx.aim);

/** Whether a spot lies inside a shape. */
export function covers(shape: "around" | "line" | "cone" | "rain", at: Spot, reach: number, angle: number, spot: Spot): boolean {
  const [dx, dy] = [spot.x - at.x, spot.y - at.y];
  const d = Math.hypot(dx, dy);
  if (shape === "cone") return d <= reach + 0.3 && (d < 0.8 || Math.cos(Math.atan2(dx, dy) - angle) > 0.55);
  if (shape === "line") { const along = dx * Math.sin(angle) + dy * Math.cos(angle); return along > -0.3 && along < reach + 0.3 && Math.abs(dx * Math.cos(angle) - dy * Math.sin(angle)) < 0.95; }
  return d <= reach + 0.25;
}

/** In one of the spots that a great storm leaves alone. */
export const sheltered = (trick: Trick, spot: Spot): boolean => trick.safe?.some((at) => far(at, spot) <= at.reach + 0.25) === true;

/** One stretch of the fight being worked out: everything is copied first, and `done` hands back the new state. */
class Round {
  s: GameState;
  b: Battle;
  out: Happening[] = [];
  private copied = false;
  readonly now: number;
  readonly env: Env;
  constructor(prev: GameState, now: number, env: Env) {
    this.now = now;
    this.env = env;
    this.s = { ...prev };
    this.b = structuredClone(battleOf(prev));
  }
  get p(): PlayerState { return this.s.player; }
  hero(change: Partial<PlayerState>): void { this.s.player = { ...this.s.player, ...change }; }
  tell(event: Happening): void { this.out.push(event); }
  /** A use of a spell teaches it. */
  learn(id: string, worth: number): void {
    const { player, level } = practise(this.p, id, worth);
    this.s.player = player;
    if (level === null) return;
    const { name } = ARTS[rootOf(id)];
    const pt = this.env.lang === "pt";
    this.number(player, `${name} ${level}`, "#ffe08a");
    this.tell({ kind: "log", tone: "system", text: pt ? `${name} subiu para o nível ${level}.` : `${name} rose to level ${level}.` });
    this.tell({ kind: "sound", what: "skill" });
  }
  number(at: Spot, text: string | number, color: string, splat?: Splat): void { this.tell({ kind: "number", x: at.x, y: at.y, text: String(text), color, ...(splat ? { splat } : {}) }); }
  get(uid: string | undefined | null): MapMonster | undefined { return uid ? this.s.monsters.find((m) => m.uid === uid) : undefined; }
  set(uid: string, change: Partial<MapMonster>): void {
    if (!this.copied) { this.s.monsters = this.s.monsters.slice(); this.copied = true; }
    const i = this.s.monsters.findIndex((m) => m.uid === uid);
    if (i >= 0) this.s.monsters[i] = { ...this.s.monsters[i], ...change };
  }
  on(buff: keyof Battle["buffs"]): boolean { return lasts(this.b.buffs[buff], this.now); }
  get form() {
    const form = formOf(this.b, this.now);
    const more = this.b.form?.more ?? 0;
    // The moon knows its own.
    const moon = this.b.form?.id === "werewolf" && daylight(this.now) === 0 ? 1.15 : 1;
    return form && (more > 0 || moon > 1) ? { ...form, gives: form.gives * (1 + more) * moon } : form;
  }
  under(curse: keyof Battle["curses"]): boolean { return lasts(this.b.curses[curse], this.now); }
  ails(uid: string, ail: Ail): boolean { return lasts(this.b.foes[uid]?.[ail], this.now); }
  /** Everybody alive that the character could reach from where it stands. */
  around(at: Spot, reach: number): MapMonster[] {
    const { p } = this;
    return this.s.monsters.filter((m) => m.hp > 0 && Math.abs(m.x - at.x) <= reach && Math.abs(m.y - at.y) <= reach && far(m, at) <= reach && inSight(m.x, m.y, p.x, p.y)).sort((a, b) => far(a, at) - far(b, at));
  }
  free(x: number, y: number, but?: string): boolean {
    return isWalkable(TILE_GRID[y]?.[x]) && !stairsAt(x, y) && inSight(x, y, this.p.x, this.p.y) && !(x === this.p.x && y === this.p.y) && !this.s.monsters.some((m) => m.uid !== but && m.x === x && m.y === y);
  }
  schedule(coming: { at: number } & Record<string, unknown>): void { this.b.coming.push({ ...coming, id: this.b.nextId++ } as Coming); }

  /** The monster turns on the player, and its own come along. */
  rouse(monster: MapMonster, quiet = false): Mind {
    const { now } = this;
    let mind = this.b.foes[monster.uid];
    if (mind) { mind.mad = now + FORGET; return mind; }
    // Whatever wakes far from the first isle wakes as strong as the traveller asks for; in a party, as the weakest does.
    if (!this.env.others?.(monster.uid)) { const more = growthOf(Math.min(this.p.level, ...(this.env.mates?.() ?? [])), monster); const awake = this.get(monster.uid); if (more > 0 && awake) this.set(monster.uid, grow(awake, more)); }
    const nature = natureOf(monster.templateId);
    mind = this.b.foes[monster.uid] = { mad: now + FORGET, step: now + 250, blow: now + 700 + this.env.random() * 500, trick: now + 2200 + this.env.random() * 3000 };
    const line = lineOf(monster.templateId, 0, this.env.lang);
    if (line && !quiet) this.tell({ kind: "say", uid: monster.uid, x: monster.x, y: monster.y, text: line });
    // A call for help brings two, not the whole band: the rest come when they see somebody.
    const called = () => Object.keys(this.b.foes).filter((uid) => this.get(uid)?.templateId === monster.templateId).length;
    if (nature.has("pack")) for (const kin of this.around(monster, 6)) if (kin.templateId === monster.templateId && !this.b.foes[kin.uid] && called() < CALLS) this.rouse(kin, true);
    if (!this.get(this.s.activeMonsterUid)) { this.s.activeMonsterUid = monster.uid; this.tell({ kind: "start", uid: monster.uid }); }
    return mind;
  }

  /** Five marks of grace spent on this heal. */
  get graced(): number { return this.way === "grace" && this.hot ? 1.6 : 1; }
  /** Nobody of the party is here to share the blessings with. */
  get alone(): boolean { return this.way === "shared" && (this.env.mates?.().length ?? 0) === 0; }
  heal(share: number, quiet = false): number {
    const { p } = this;
    const full = p.maxHp * share * healForce(p) * this.graced * (this.peak && p.branch === "classic" ? 1.5 : 1) * (this.way === "grace" ? 0.8 : 1);
    // What drips back less than one at a time comes now and then, and not rounded up each time.
    const much = quiet ? Math.floor(full + this.env.random()) : Math.max(1, Math.round(full));
    if (much === 0) return 0;
    const got = Math.min(p.maxHp - p.hp, much);
    if (got > 0) this.hero({ hp: p.hp + got });
    if (got > 0 || !quiet) this.number(p, Math.max(got, 0), "#6fe08a", "heal");
    return much;
  }

  /** Takes health from a monster and, when it was the last of it, brings home the prize. */
  harm(uid: string, raw: number, element: DamageElement, plain = false, venom = false, ally = false, crit = false): number {
    const asleep = this.get(uid);
    if (!asleep || asleep.hp <= 0) return 0;
    const mind = this.rouse(asleep);
    const monster = this.get(uid) ?? asleep;
    const guard = this.ails(uid, "guard") && element !== "energy" ? 0.5 : 1;
    const act = mind.act;
    const crust = act?.kind === "shell" ? 0.2 : act?.kind === "brood" && this.brood(uid) > 0 ? 0.25 : act?.kind === "open" ? 1.4 : 1;
    if (act?.kind === "shell" && !venom) act.left -= 1;
    const much = Math.max(1, Math.round(crust * withBestiaryBonus(this.p, monster.templateId, raw * (MONSTERS[monster.templateId].boss ? bossHide(hideAt(monster)) * bossThick(monster.templateId) : foeHide(hideAt(monster))) * elementFactor(element, monster.templateId) * guard * (this.ails(uid, "mark") ? 1.25 : 1) * (inTheDark(this.p, this.now) ? DARK.gives : 1) / (nightHunt(this.p, this.now) ? NIGHT.hide : 1) / landOf(monster).hide / gapOf(this.p.level, monster))));
    const hp = Math.max(0, monster.hp - much);
    this.number(monster, crit ? `${much}!` : much, plain ? "#ffd9a0" : COLORS[element], crit ? "crit" : ally ? "pet" : venom ? "venom" : guard < 1 ? "miss" : "hit");
    this.set(uid, { hp });
    if (hp > 0) {
      if (hp < monster.maxHp * 0.35 && monster.hp >= monster.maxHp * 0.35) { const line = lineOf(monster.templateId, 1, this.env.lang); if (line) this.tell({ kind: "say", uid, x: monster.x, y: monster.y, text: line }); }
      return much;
    }
    this.tell({ kind: "burst", x: monster.x, y: monster.y, element, color: "#d8c8b0", size: 1 });
    if (mind.reap && mind.reap.until > this.now) { this.b.ready[mind.reap.art] = this.now; this.number(this.p, this.env.lang === "pt" ? "De novo!" : "Again!", "#ffe08a"); }
    this.wayKill(monster, mind);
    this.spoils();
    this.fill(MONSTERS[monster.templateId].boss ? 25 : 4);
    if (this.on("surge")) { const echo = echoDrop(this.p, this.env.lang); if (echo) { this.s.player = echo.player; this.number(this.p, `+1 ${SURGES[this.p.branch].name[this.env.lang]}`, SURGES[this.p.branch].color); this.tell({ kind: "log", tone: "loot", text: `+1 ${echo.line}` }); } }
    // Eclipse is a spell, and the great state another thing: whoever takes one for the other is told.
    else if (this.on("unseen") && echoDrop(this.p, this.env.lang)) this.tell({ kind: "log", tone: "system", text: this.env.lang === "pt" ? `Esta vitória não contou para a missão: ela pede o modo super, ${SURGES.curse.name.pt} (tecla U), e não a magia Eclipse.` : `This victory did not count for the quest: it asks for the super mode, ${SURGES.curse.name.en} (U key), not the spell Eclipse.` });
    this.buried(uid, mind);
    this.fallen(monster);
    if (uid.includes("~")) this.s = { ...this.s, monsters: this.s.monsters.filter((m) => m.uid !== uid) };
    else this.s = { ...this.env.fell(this.s, { ...monster, hp: 0 }) };
    this.copied = false;
    if (this.s.activeMonsterUid === uid || !this.get(this.s.activeMonsterUid)) this.s.activeMonsterUid = null;
    return much;
  }
  /** What helmet and boots make of a victory (player/pieceGifts.ts). */
  private spoils(): void {
    const [feast, spur, flow] = (["feast", "spur", "flow"] as const).map((kind) => perkSum(this.p, kind));
    if (feast > 0) this.restore((this.p.maxHp * feast) / 100);
    if (spur > 0) this.b.spur = this.now + 5000;
    if (flow > 0) for (const [id, at] of Object.entries(this.b.ready)) if (ARTS[id] && at > this.now) this.b.ready[id] = Math.max(this.now, at - flow * 1000);
  }
  /** Health of the gear: what is not whole comes now and then. */
  restore(much: number): void {
    const got = Math.min(this.p.maxHp - this.p.hp, Math.floor(much + this.env.random()));
    if (got <= 0 || this.p.dead || this.p.hp <= 0) return;
    this.hero({ hp: this.p.hp + got });
    this.number(this.p, got, "#6fe08a", "heal");
  }
  /** Of a blow on somebody whole, or on one of many, in percent. */
  bold(monster: MapMonster): number {
    return (monster.hp > monster.maxHp * 0.8 ? perkSum(this.p, "open") : 0) + (Object.keys(this.b.foes).length >= 3 ? perkSum(this.p, "mob") : 0);
  }
  /** What the rules of the grade make of a death. */
  private fallen(monster: MapMonster): void {
    if (monster.uid.includes("~")) return;
    if (hasRule(this.p, "grudge")) for (const [uid, mind] of Object.entries(this.b.foes)) if (!uid.includes("~")) mind.grudge = Math.min(5, (mind.grudge ?? 0) + 1);
    if (hasRule(this.p, "embers") && !MONSTERS[monster.templateId].boss) this.ember(monster, 2.2, 0.2, 1500);
  }
  /** Something about to burst on the ground, of nobody in particular. */
  ember(at: Spot, reach: number, share: number, ms: number): void {
    this.tell({ kind: "ground", shape: "around", x: at.x, y: at.y, reach, angle: 0, color: "#ff3a24", ms, foe: true });
    this.after(ms, { kind: "ember", x: at.x, y: at.y, reach, share });
  }
  /** Servants of this one still standing. */
  brood(uid: string): number { return this.s.monsters.filter((m) => m.hp > 0 && m.uid.startsWith(`${uid}~`)).length; }
  private buried(uid: string, mind: Mind): void {
    delete this.b.foes[uid];
    if (this.b.chase === uid) this.b.chase = undefined;
    this.b.coming = this.b.coming.filter((c) => !("uid" in c) || c.uid !== uid);
    if (mind.called) for (const m of this.s.monsters) if (m.uid.startsWith(`${uid}~`)) this.b.foes[m.uid] = { mad: this.now + FORGET, step: this.now, blow: this.now + 1000, trick: Infinity };
  }

  // ---- the ways of the trails (ways.ts)
  get way(): WayId | null { return wayOf(this.p)?.id ?? null; }
  /** Marks that still count. */
  marks(): number { const { way } = this.b; return way && way.until > this.now ? way.n : 0; }
  mark(by: number, ms: number, most: number): void { const { x, y } = this.p; this.b.way = { ...this.b.way, n: Math.min(most, this.marks() + by), until: this.now + ms, since: this.b.way?.since ?? this.now, x, y }; }
  get hot(): boolean { return (this.b.way?.hot ?? 0) > this.now; }
  held(uid: string): boolean { return this.ails(uid, "root") || this.ails(uid, "slow") || this.ails(uid, "stun"); }
  /** How much more a blow is worth for the way this character plays. */
  wayGives(monster: MapMonster, spell: boolean): number {
    switch (this.way) {
      case "focus": return (1 + this.marks() * 0.07) * (1 + Math.max(0, Math.min(5, far(monster, this.p) - 3)) * 0.03) * (this.hot && spell ? 1.5 : 1);
      case "ground": return this.held(monster.uid) ? 1.35 : 1;
      case "shade": return (this.hot ? 1.75 : 1.08) * (this.unaware(monster) ? 1.3 : 1);
      case "plague": return spell ? 1 + (this.b.foes[monster.uid]?.dot ? this.b.foes[monster.uid].doses ?? 0 : 0) * 0.06 : 1;
      case "blooded": return this.hot && spell ? 1.6 : 1;
      case "souls": return 1 + this.marks() * 0.06;
      case "arcane": return this.hot && spell ? 1.5 : 1;
      case "rhythm": return (this.hot && spell ? 1.5 : 1) * (1 + this.marks() * 0.03);
      case "counter": return this.hot && spell ? 1.6 : 1;
      case "blood": return (1 + Math.min(0.45, (1 - this.p.hp / this.p.maxHp) * 0.6)) * (this.b.foes[monster.uid]?.dot ? 1.12 : 1);
      case "combo": return spell ? (this.hot ? 1.7 : 1 + Math.max(0, this.marks()) * 0.12) : 1;
      case "fury": return this.hot ? 1.3 : 1;
      case "burn": return spell && this.b.foes[monster.uid]?.dot ? 1.12 : 1;
      case "chill": return this.b.foes[monster.uid]?.frozen && this.ails(monster.uid, "stun") ? 1.4 : 1;
      default: return 1;
    }
  }
  /** Busy with something else: stunned, blind, afraid, getting ready for a great blow, or after somebody else. */
  unaware(monster: MapMonster): boolean {
    const mind = this.b.foes[monster.uid];
    return !mind || this.ails(monster.uid, "stun") || this.ails(monster.uid, "blind") || (mind.fear ?? 0) > this.now || (mind.bait?.until ?? 0) > this.now || this.b.coming.some((c) => c.kind === "trick" && c.uid === monster.uid);
  }
  /** The first blow out of the shadows spends them: what lands in the next moment is still part of it. */
  ambush(): void {
    if (this.way !== "shade" || this.hot || this.now < (this.b.way?.until ?? 0)) return;
    this.b.way = { n: 0, until: this.now + SHADE_BACK, since: this.now, x: 0, y: 0, hot: this.now + 450 };
  }
  /** A dose of poison: it works for four seconds, and stronger with each one. */
  dose(uid: string, more = 1): void {
    const mind = this.b.foes[uid];
    if (!mind) return;
    mind.doses = Math.min(5, (mind.dot ? mind.doses ?? 0 : 0) + more);
    const each = unitOf(this.p) * spellForce(this.p) * 0.064 * mind.doses * (1 + perkSum(this.p, "dot") / 100);
    mind.dot = { until: this.now + 4200, element: "earth", next: mind.dot?.next ?? this.now + 1000, each: Math.max(each, mind.dot?.each ?? 0), color: "#a8f04a" };
    if (mind.doses >= 5) for (const ail of ["slow", "weak"] as const) mind[ail] = Math.max(mind[ail] ?? 0, this.now + 1800);
  }
  /** Charges of plague, up to four. A full one spills over to those beside it. */
  brand(uid: string, n: number, sting = 1): void {
    const mind = this.b.foes[uid];
    const monster = this.get(uid);
    if (!mind || !monster || monster.hp <= 0) return;
    mind.doses = Math.min(CHARGES, (mind.dot ? mind.doses ?? 0 : 0) + n);
    mind.dot = { until: this.now + 6200, element: "earth", next: mind.dot?.next ?? this.now + 1000, each: unitOf(this.p) * spellForce(this.p) * CHARGE * mind.doses * (mind.sting = Math.max(sting, mind.dot ? mind.sting ?? 1 : 1)) * (1 + perkSum(this.p, "dot") / 100), color: "#b4e04a" };
    if (this.way !== "plague" || mind.doses < CHARGES || (mind.spill ?? 0) > this.now) return;
    mind.spill = this.now + 2500;
    for (const other of this.around(monster, 3.2).filter((o) => o.uid !== uid && this.b.foes[o.uid] && (this.b.foes[o.uid].dot ? this.b.foes[o.uid].doses ?? 0 : 0) < CHARGES).slice(0, 2)) {
      this.tell({ kind: "bolt", from: { x: monster.x, y: monster.y }, to: { x: other.x, y: other.y }, element: "earth", color: "#b4e04a", ms: 180 });
      this.brand(other.uid, 1, mind.sting);
    }
  }
  /** The more of them carry the plague, the worse it is for each. */
  get contagion(): number { return this.way === "plague" ? 1 + CONTAGION * Math.min(8, Math.max(0, Object.values(this.b.foes).filter((mind) => mind.dot).length - 1)) : 1; }
  // ---- mana that works by itself: the shield of the curse mages, the beasts and the forms
  drink(share: number): void { const { p } = this; const much = Math.floor(p.maxMana * share + this.env.random()); if (much > 0 && p.mana < p.maxMana) this.hero({ mana: Math.min(p.maxMana, p.mana + much) }); }
  /** Pays a share of the whole mana, or says that it is not there. */
  pay(share: number): boolean { const much = Math.floor(manaBase(this.p) * share + this.env.random()); if (much > this.p.mana) return false; if (much > 0) this.hero({ mana: this.p.mana - much }); return true; }
  /** Back in one's own body: the spell that changed it is ready again some time from now. */
  shed(): void {
    const { form } = this.b;
    this.b.form = undefined;
    this.b.bites = 0;
    if (form?.art) this.b.ready[form.art] = this.now + ARTS[form.art].wait * 1000;
    this.hero({ shape: undefined });
    this.tell({ kind: "burst", x: this.p.x, y: this.p.y, element: "earth", color: "#c08a52", size: 2 });
  }
  // ---- the great state (content/surges.ts)
  /** Its degree while it lasts, 0 otherwise. */
  get peak(): number { return this.on("surge") ? surgeDegree(this.p.branch, this.p.progress?.story) : 0; }
  get force(): number { return 1 + SURGE_FORCE[this.peak]; }
  fill(by: number): void { if (!this.on("surge") && surgeDegree(this.p.branch, this.p.progress?.story) > 0) this.b.sp = Math.min(100, (this.b.sp ?? 0) + by); }
  /** What a blow or a spell leaves in whoever it lands on, for the ways that count on the target. */
  leave(uid: string, spell: boolean, raw: number): void {
    const { way, now, b } = this;
    if (way === "arcane") return this.mark(1, 5000, 5);
    if (way === "beast") { if (!this.form) this.mark(1, 15000, 5); return; }
    if (way === "blood" && this.p.hp < this.p.maxHp * 0.4) this.gulp(this.p.maxHp * 0.03);
    const mind = b.foes[uid];
    const monster = this.get(uid);
    if (!mind || !monster || (way !== "stagger" && way !== "charge" && way !== "chill" && way !== "verdict" && way !== "seeds") || (way === "chill" && !spell) || (mind.firm ?? 0) > now) return;
    mind.laid = (mind.laidUntil ?? 0) > now ? (mind.laid ?? 0) + 1 : 1;
    mind.laidUntil = now + 7000;
    const boss = MONSTERS[monster.templateId].boss === true;
    if (mind.laid < (way === "chill" ? 4 : 3)) return;
    mind.laid = 0;
    const hold = (ms: number) => { mind.stun = Math.max(mind.stun ?? 0, now + (boss ? ms * 0.3 : ms)); b.coming = b.coming.filter((c) => c.kind !== "trick" || c.uid !== uid); };
    if (way === "stagger") { mind.firm = now + 4000; hold(1400); mind.mark = now + 4000; this.tell({ kind: "burst", x: monster.x, y: monster.y, element: "physical", color: "#ffb066", size: 2, uid }); this.number(monster, this.env.lang === "pt" ? "Abalado!" : "Staggered!", "#ffb066"); return; }
    if (way === "chill") { mind.firm = now + 4500; mind.frozen = 1; hold(1500); this.tell({ kind: "burst", x: monster.x, y: monster.y, element: "ice", color: "#c8f4ff", size: 2, uid }); return; }
    if (way === "seeds") {
      mind.firm = now + 1500;
      this.tell({ kind: "ground", shape: "around", x: monster.x, y: monster.y, reach: 2.4, angle: 0, color: "#8ae05a", ms: 300 });
      this.tell({ kind: "burst", x: monster.x, y: monster.y, element: "earth", color: "#ff9ac0", size: 3, uid });
      this.heal(0.04);
      for (const m of this.around(monster, 2.5).filter((o) => b.foes[o.uid])) { b.foes[m.uid].root = Math.max(b.foes[m.uid].root ?? 0, now + (MONSTERS[m.templateId].boss ? 300 : 1000)); this.harm(m.uid, unitOf(this.p) * spellForce(this.p) * SPELL_WEIGHT * 0.6, "earth"); }
      return;
    }
    if (way === "verdict") {
      mind.firm = now + 1200;
      mind.mark = now + 4000;
      this.tell({ kind: "ground", shape: "around", x: monster.x, y: monster.y, reach: 1.2, angle: 0, color: "#ffe9a0", ms: 260 });
      this.tell({ kind: "burst", x: monster.x, y: monster.y, element: "holy", color: "#ffe08a", size: 3, uid });
      this.harm(uid, unitOf(this.p) * spellForce(this.p) * SPELL_WEIGHT * 1.1, "holy");
      return;
    }
    // The charge goes off, and leaps between those already in the fight.
    mind.firm = now + 900;
    const much = unitOf(this.p) * spellForce(this.p) * SPELL_WEIGHT * 0.6;
    const list = [monster, ...this.around(monster, 5).filter((m) => m.uid !== uid && b.foes[m.uid]).slice(0, 4)];
    void raw;
    list.forEach((m, i) => {
      const from = i === 0 ? { x: monster.x, y: monster.y - 1.6 } : list[i - 1];
      this.tell({ kind: "bolt", from: { x: from.x, y: from.y }, to: { x: m.x, y: m.y }, element: "energy", color: "#d8c0ff", ms: 80 + i * 70 });
      if (b.foes[m.uid] && !MONSTERS[m.templateId].boss) b.foes[m.uid].stun = Math.max(b.foes[m.uid].stun ?? 0, now + 450);
      this.harm(m.uid, much * (1 + i * 0.2), "energy");
    });
  }
  /** What a death does for the way of the trail. */
  wayKill(monster: MapMonster, mind: Mind): void {
    if (this.way === "souls") { this.mark(1, 40_000, 5); this.drink(0.1); }
    if (this.way === "plague" && mind.dot && mind.dot.until > this.now) for (const other of this.around(monster, 4).filter((o) => o.uid !== monster.uid && o.hp > 0 && this.b.foes[o.uid]).slice(0, 3)) {
      this.tell({ kind: "bolt", from: { x: monster.x, y: monster.y }, to: { x: other.x, y: other.y }, element: "earth", color: "#b4e04a", ms: 200 });
      this.brand(other.uid, mind.doses ?? 1, mind.sting);
    }
    if (this.way === "burn" && mind.dot && mind.dot.until > this.now) {
      const { dot } = mind;
      this.tell({ kind: "ground", shape: "around", x: monster.x, y: monster.y, reach: 2.6, angle: 0, color: "#ff8a3c", ms: 300 });
      this.tell({ kind: "burst", x: monster.x, y: monster.y, element: "fire", color: "#ff8a3c", size: 3 });
      // It lands a moment later: one that dies of it may set off the next.
      this.after(180, { kind: "blaze", x: monster.x, y: monster.y, each: dot.each });
    }
    if (this.way === "doses" && mind.dot) for (const next of this.around(monster, 3.2).filter((m) => m.uid !== monster.uid).slice(0, 2)) { this.rouse(next); this.dose(next.uid, Math.max(2, (mind.doses ?? 2) - 1)); this.tell({ kind: "bolt", from: { x: monster.x, y: monster.y }, to: { x: next.x, y: next.y }, element: "earth", color: "#a8f04a", ms: 200 }); }
    if (this.way === "ground" && [mind.root, mind.slow, mind.stun].some((until) => lasts(until, this.now))) this.b.ready.hunter_21 = 0;
    if (this.way === "shade" && this.hot) { this.b.way = { n: 0, until: 0, since: 0, x: 0, y: 0 }; this.b.ready.assassin_21 = 0; }
  }

  /** One spell on one monster. */
  strike(uid: string, art: Art, share = 1): void {
    const monster = this.get(uid);
    if (!monster || monster.hp <= 0) return;
    const { fx } = art;
    const boss = MONSTERS[monster.templateId].boss === true;
    const mind = this.rouse(monster);
    let raw = (art.shape === "ally" && breedOf(this.p, art.fx.pet) ? beastUnit(this.p) * petBite(this.p, art.fx.pet!, rankOf(this.p, art.id)) : unitOf(this.p)) * spellForce(this.p) * art.power * SPELL_WEIGHT * share * (0.9 + this.env.random() * 0.2) * this.force * (this.on("rage") ? 1.5 : 1) * (this.on("might") ? (this.alone ? 1.1 : 1.2) : 1) * (this.form?.gives ?? 1) * (this.under("sap") ? 0.75 : 1) * (guarding(this.p) ? GUARD_GIVES : 1);
    // The gifts of the masteries and of the gear, each for its own kind of spell.
    const { p, b } = this;
    const gift = (kind: PerkKind) => perkSum(p, kind);
    const extra = (art.shape === "ally" ? gift("pet") : MANY.has(art.shape) || fx.splash ? gift("area") : ALONE.has(art.shape) ? gift("single") : 0) + (this.form ? gift("form") : 0) + (p.hp < p.maxHp * 0.4 ? gift("fury") : 0) + (monster.hp < monster.maxHp * 0.35 ? gift("hunt") : 0) + (art.shape === "ally" ? 0 : this.bold(monster));
    const own = art.shape !== "ally";
    if (own && raw > 0) this.ambush();
    // A spell may find the weak spot as well, though less often than the hand.
    const crit = own && raw > 0 && this.env.random() * 100 < (gift("crit") + keenOf(p) + (this.peak && p.branch === "assassin" ? 25 : 0)) * 0.6;
    raw *= (1 + extra / 100) * (fx.kin ? 1 + KIN * b.pets.length : 1) * (own ? this.wayGives(monster, true) : 1) * (crit ? CRIT + critMore(p) : 1);
    if (!own && this.peak && p.branch === "naturalist") raw *= 1.25;
    if (!own) raw *= PET_WORK * (this.way === "pack" ? (0.86 + 0.07 * b.pets.length) * (this.hot ? 1.4 : 1) : this.way === "souls" ? 0.9 * (1 + this.marks() * 0.06) : 1);
    const held = 1 + gift("hold") / 100;
    const ill = 1 + gift("dot") / 100;
    if (fx.exec && monster.hp < monster.maxHp * 0.35) raw *= 2;
    if (own && art.power > 0 && art.shape !== "rush") {
      // The whole spell is doubled, and not only the first it lands on.
      if (this.on("next")) { this.b.twice = { art: art.id, until: this.now + 900 }; this.b.buffs.next = 0; }
      if (this.b.twice?.art === art.id && this.b.twice.until > this.now) raw *= 2;
    }
    if (fx.burst && mind.dot) { raw += ((mind.dot.until - this.now) / 1000) * mind.dot.each * 1.4 * this.contagion; mind.dot = undefined; mind.doses = 0; }
    if (fx.reap) mind.reap = { art: art.id, until: this.now + 3000 };
    const felt = elementFor(art, monster.templateId, this.env.random);
    const done = raw > 0 ? this.harm(uid, raw, felt, false, false, !own, crit) : 0;
    if (crit && done > 0) this.gulp((this.p.maxHp * perkSum(this.p, "gore")) / 100);
    const sips = 0.22 * (fx.drain ?? 0) + perkSum(this.p, "leech") / 100;
    // What is drunk is measured by who drinks: a rich vein does not fill a small cup any sooner.
    if (sips > 0 && done > 0) this.gulp(Math.min(done * sips, this.p.maxHp * 0.04 * Math.max(0.5, fx.drain ?? 0) * (art.shape === "zone" ? 0.3 : 1)));
    if (own && raw > 0 && (art.shape !== "zone" || this.env.random() < 0.3)) this.leave(uid, true, raw);
    if (fx.mend && done > 0) this.tell({ kind: "aid", art, share: fx.mend * healForce(this.p) * kindness(this.p), reach: TEAM_REACH, worst: true });
    this.tell({ kind: "burst", x: monster.x, y: monster.y, element: art.element, color: art.color, size: isGrand(art) && art.shape !== "zone" && art.shape !== "ally" ? 2 : 1, uid, art: art.id });
    if (!this.get(uid)) return;
    const { now } = this;
    if (this.way === "doses" && own && raw > 0) this.dose(uid, fx.dot ? 2 : 1);
    if (fx.brand && (art.shape !== "zone" || this.env.random() < 0.6)) this.brand(uid, fx.brand, art.power / (ARTS[art.id]?.power || art.power));
    if (this.peak && p.branch === "curse" && own && art.shape !== "zone") this.brand(uid, 1);
    if (fx.dot) {
      // A deeper wound is not closed by a lighter one.
      const [old, each] = [(mind.dot?.until ?? 0) > now ? mind.dot : undefined, unitOf(this.p) * spellForce(this.p) * 0.2 * fx.dot * ill * (this.way === "doses" ? 1 + (mind.doses ?? 0) * 0.1 : 1)];
      mind.dot = { until: now + 4200, next: old?.next ?? now + 1000, ...(old && old.each > each ? { each: old.each, color: old.color, element: old.element } : { each, color: art.color, element: felt }) };
    }
    for (const ail of ["slow", "weak", "mark"] as const) if (fx[ail]) mind[ail] = now + 4000 * held;
    for (const ail of ["stun", "root", "blind"] as const) if (fx[ail]) mind[ail] = Math.max(mind[ail] ?? 0, now + fx[ail]! * (boss ? 400 : 1000) * held * (ail === "stun" ? 1 + perkSum(this.p, "stun") / 100 : 1));
    // Sent at a prey: with no beast around, a young wolf answers first.
    if (fx.sic && this.b.pets.length === 0) { const spot = this.beside(monster); if (spot) { const maxHp = petHealth(this.p, "wolf", rankOf(this.p, PUP), 0.7); this.b.pets.push({ id: `pet${this.b.nextId++}`, art: PUP, look: "wolf", ...spot, hp: maxHp, maxHp, young: true, step: now, blow: now }); this.tell({ kind: "burst", ...spot, element: "earth", color: "#b8ffa0", size: 1 }); } }
    if (fx.sic) for (const pet of this.b.pets) { pet.blow = 0; pet.leap = now + 2500; const spot = this.beside(monster); if (spot && far(pet, monster) > 1.5) { pet.x = spot.x; pet.y = spot.y; } }
    if (fx.stun) this.b.coming = this.b.coming.filter((c) => c.kind !== "trick" || c.uid !== uid);
    if (fx.fear && !boss) mind.fear = now + 1600;
    if ((fx.push || fx.pull) && !boss) this.shove(monster, fx.push ? 2 : -3);
  }
  /** Stolen health has a limit: no more than this share of the whole in each turn. */
  gulp(much: number): void {
    const { b, now } = this;
    if (!b.sips || b.sips.until <= now) b.sips = { until: now + TURN, left: this.p.maxHp * SIPS };
    const got = Math.max(0, Math.min(this.p.maxHp - this.p.hp, Math.round(Math.min(much, b.sips.left))));
    b.sips.left -= got;
    if (this.way === "blooded" && this.p.hp + got >= this.p.maxHp) this.drink(Math.min(0.05, Math.max(0, much - got) / this.p.maxHp));
    if (much > 0 && this.way === "blooded") this.mark(1, 9000, 5); if (got > 0) { this.hero({ hp: this.p.hp + got }); this.number(this.p, got, "#6fe08a", "heal"); } }
  /** Pushed away, or pulled when `by` is negative, one tile at a time until something is in the way. */
  shove(monster: MapMonster, by: number): void {
    let at: Spot = { x: monster.x, y: monster.y };
    for (let i = 0; i < Math.abs(by); i += 1) {
      const a = by > 0 ? angleOf(this.p, at) : angleOf(at, this.p);
      const next = { x: at.x + Math.round(Math.sin(a)), y: at.y + Math.round(Math.cos(a)) };
      if (!this.free(next.x, next.y, monster.uid) || (by < 0 && chebyshev(at.x, at.y, this.p.x, this.p.y) <= 1)) break;
      at = next;
    }
    this.set(monster.uid, at);
  }

  /** A blow of a monster on the player. */
  wound(uid: string | null, share: number, trick?: Trick): void {
    const { p, now, b } = this;
    if (p.dead || p.hp <= 0) return;
    const monster = this.get(uid);
    const tpl = monster ? MONSTERS[monster.templateId] : null;
    if (uid && this.ails(uid, "blind")) return this.number(p, 0, "#dfe8f4", "miss");
    const guard = guarding(p);
    this.fill(0.5);
    // Whoever duels is not there when the steel arrives.
    const slips = (this.way === "rhythm" ? this.marks() * 0.04 : 0) + (this.on("dodge") ? 0.35 : 0) + perkSum(p, "evade") / 100 + (this.peak && p.branch === "assassin" ? 0.3 : 0);
    if (monster && !trick && slips > 0 && this.env.random() < slips) { this.number(p, this.env.lang === "pt" ? "esquiva" : "dodge", "#ff8ad8", "miss"); b.riposte = now + 3500; return; }
    // A shield stops steel, not spells and not the great blows that are marked on the ground.
    if (monster && !trick && this.env.random() < blockChance(p, guard)) { this.number(p, 0, "#dfe8f4", "miss"); this.tell({ kind: "sound", what: "block" }); this.learnShield(guard);
      if (this.way === "counter") { this.mark(2, 8000, 5); if (far(monster, p) <= 2.2) { this.tell({ kind: "burst", x: monster.x, y: monster.y, element: "physical", color: "#8fd0ff", size: 1, uid: monster.uid }); this.harm(monster.uid, unitOf(p) * swingForce(p) * 0.8, "physical"); } }
      return;
    }
    if (this.stopped()) return;
    const element = trick?.magic ? tpl?.magic?.element : undefined;
    let much = blowOn(p, tpl ? tpl.minAtk + (tpl.maxAtk - tpl.minAtk) * this.env.random() : 1, element) * share * FOE_WEIGHT * (monster?.rare ? 1.25 : 1) * (tpl?.boss ? bossArm(monster ? levelOf(monster) : tpl.level) : foeArm(monster ? levelOf(monster) : tpl?.level ?? 1)) * (monster ? strengthOf(monster) * landOf(monster).atk * gapOf(p.level, monster) : 1) * (monster && (monster.pack ?? 1) > 1 ? 1.1 : 1);
    if (uid && inTheDark(p, now)) much *= DARK.takes;
    if (uid && nightHunt(p, now)) much *= NIGHT.atk;
    if (uid && this.ails(uid, "weak")) much *= 0.65;
    if (monster && natureOf(monster.templateId).has("rage") && monster.hp < monster.maxHp * 0.4) much *= 1.3;
    if (monster && !tpl?.boss && hasRule(p, "fury") && monster.hp < monster.maxHp * 0.4) much *= 1.4;
    if (uid) much *= 1 + (b.foes[uid]?.grudge ?? 0) * 0.15;
    if (this.on("shield")) much *= 0.5;
    if (this.on("aegis")) much *= this.alone ? 0.9 : 0.8;
    if (this.way === "wind" && (this.b.walk?.at ?? 0) > this.now - 600) much *= 0.85;
    if (this.way === "arcane") much *= 1 - this.marks() * 0.07;
    if (this.peak > 0 && p.branch === "guardian") { much *= 0.75; if (uid && monster && far(monster, p) <= 2.4) this.harm(uid, unitOf(p) * 0.6, "holy"); if (this.p.dead) return; }
    if (this.way === "counter") this.mark(1, 8000, 5);
    if (guard) much *= GUARD_TAKES;
    much *= this.form?.takes ?? 1;
    if (b.zones.some((z) => ARTS[z.art].fx.guard && far(z, p) <= artFor(p, z.art).reach)) much *= 0.5;
    if (this.on("reflect") && uid) { this.harm(uid, much * 1.4 + unitOf(p) * 0.3, "earth"); much *= 0.65; }
    if (p.hp < p.maxHp * 0.4) much *= 1 - Math.min(40, perkSum(p, "stand")) / 100;
    // Part of it is paid in mana, while there is any.
    const soaked = Math.min(this.p.mana, Math.round((much * Math.min(40, perkSum(p, "soak"))) / 100));
    if (soaked > 0) { this.hero({ mana: this.p.mana - soaked }); much -= soaked; }
    this.lose(Math.max(1, Math.round(much)), uid);
    if (this.p.dead) return;
    const scar = perkSum(p, "scar");
    if (scar > 0) b.scar = (b.scar ?? 0) + (much * scar) / 100;
    const loose = 1 - Math.min(60, perkSum(p, "loose")) / 100;
    const thorns = perkSum(p, "thorns");
    if (thorns > 0 && uid && !trick) this.harm(uid, thorns, "physical");
    if (monster) this.learnShield(guard);
    if (monster && natureOf(monster.templateId).has("leech") && this.get(uid!)) this.set(uid!, { hp: Math.min(monster.maxHp, this.get(uid!)!.hp + Math.round(monster.maxHp * (tpl?.boss ? 0.005 : 0.025))) });
    const poison = (each: number, color: string): Wound => ({ until: now + 4200, next: now + 1000, each, color });
    if (trick?.does === "burn") b.dot = poison(p.maxHp * 0.022, "#ff9a4a");
    if (trick?.does === "poison" || (!trick && monster && natureOf(monster.templateId).has("venom") && this.env.random() < 0.35)) b.dot = poison(p.maxHp * 0.018, "#a8e05a");
    if (trick?.does === "root") b.curses.root = now + 1500 * loose;
    if (trick?.does === "mute") b.curses.mute = now + 2200 * loose;
    if (trick?.does === "sap") b.curses.sap = now + 4000;
    if (trick?.does === "drain") this.hero({ mana: Math.max(0, this.p.mana - Math.round(p.maxMana * 0.18)) });
    if (trick?.does === "dispel") for (const buff of ["shield", "reflect", "rage", "haste"] as const) b.buffs[buff] = 0;
  }
  /** Every blow that lands on somebody with a shield teaches a little. */
  learnShield(guard: boolean): void {
    const trained = trainShielding(this.p, this.env.lang, guard ? GUARD_LEARNS : 1);
    this.s.player = trained.player;
    for (const text of trained.messages) this.tell({ kind: "log", tone: "system", text });
    if (trained.advanced) this.tell({ kind: "sound", what: "skill" });
  }
  /** Whether the Mana Shield stops this blow: each one takes a charge, however big. Poison and fire already in the body are no blows. */
  stopped(): boolean {
    const { b, p } = this;
    if (!b.veil || p.branch !== "curse") return false;
    const left = Number(b.veil) - 1;
    b.veil = left > 0 ? left : undefined;
    this.number(p, 0, "#7ab8ff", "miss");
    this.tell({ kind: "sound", what: "block" });
    if (left <= 0) {
      this.tell({ kind: "burst", x: p.x, y: p.y, element: "energy", color: "#7ab8ff", size: 2 });
      const wait = Math.ceil(((b.veilRest ?? 0) - this.now) / 1000);
      this.tell({ kind: "log", tone: "combat", text: this.env.lang === "pt" ? `Seu Escudo de Mana acabou${wait > 0 ? `: volta em ${wait} s` : ""}.` : `Your Mana Shield is spent${wait > 0 ? `: ready again in ${wait} s` : ""}.` });
    }
    return true;
  }
  /** Grey life goes first. */
  lose(whole: number, uid: string | null): void {
    let much = whole;
    const { p } = this;
    const grey = Math.min(p.overheal ?? 0, much);
    let hp = p.hp - (much - grey);
    if (hp <= 0 && this.on("undying")) hp = 1;
    this.number(p, much, "#ff6a5a", uid === null ? "venom" : "mine");
    this.tell({ kind: "sound", what: "hurt" });
    if (this.b.vow && this.b.vow.until > this.now) this.b.vow.hurt += much;
    this.hero({ hp: Math.max(0, hp), ...(p.overheal ? { overheal: p.overheal - grey } : {}) });
    // The breath that a master of armour keeps for the worst moment.
    const ward = hp > 0 && hp < p.maxHp * 0.3 && (this.b.ward ?? 0) <= this.now ? perkSum(p, "ward") : 0;
    if (ward > 0) {
      this.b.ward = this.now + 60_000;
      this.heal(ward / 100);
      this.tell({ kind: "burst", x: p.x, y: p.y, element: "holy", color: "#ffe08a", size: 2 });
      this.tell({ kind: "log", tone: "combat", text: this.env.lang === "pt" ? "A sua armadura segura você de pé." : "Your armour keeps you on your feet." });
    }
    if (hp <= 0) { this.b = { ...structuredClone(battleOf({})), ready: this.b.ready, veilRest: this.b.veilRest, nextId: this.b.nextId }; this.s.activeMonsterUid = null; this.tell({ kind: "dead", uid }); this.hero({ dead: true }); }
  }
  leap(to: Spot): void { this.tell({ kind: "burst", x: this.p.x, y: this.p.y, element: "energy", color: "#dfe8ff", size: 1 }); this.hero({ x: to.x, y: to.y }); this.tell({ kind: "burst", x: to.x, y: to.y, element: "energy", color: "#dfe8ff", size: 1 }); }
  beside(foe: Spot, behind = false): Spot | null {
    const a = angleOf(this.p, foe);
    const spots = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]].map(([dx, dy]) => ({ x: foe.x + dx, y: foe.y + dy })).filter((t) => (t.x === this.p.x && t.y === this.p.y) || (this.free(t.x, t.y) && canStepOn(this.p, t.x, t.y)));
    const score = (t: Spot) => (behind ? -1 : 1) * ((t.x - foe.x) * Math.sin(a) + (t.y - foe.y) * Math.cos(a));
    return spots.sort((s, t) => score(s) - score(t))[0] ?? null;
  }
  after(ms: number, coming: Record<string, unknown>): void { this.schedule({ at: this.now + ms, ...coming }); }
}

/** Turns on who the spells and the plain attack go to. */
export function aimAt(prev: GameState, uid: string, now: number, env: Env): { state: GameState; out: Happening[] } {
  const r = new Round(prev, now, env);
  const monster = r.get(uid);
  if (!monster || r.p.dead) return { state: prev, out: [] };
  r.s.activeMonsterUid = uid;
  r.b.byHand = 0;
  r.b.prey = uid;
  if (!r.p.progress.stand && !env.tied?.()) r.b.chase = uid;
  // Standing still, a click on somebody in reach is still a blow.
  else r.rouse(monster);
  return done(r);
}
/** The monster that stands closest. The one already chosen wins a draw, so that pressing again goes on hitting it. */
export function nearestTarget(state: GameState): string | null {
  const { player, activeMonsterUid } = state;
  const near = state.monsters.filter((m) => m.hp > 0 && inSight(m.x, m.y, player.x, player.y) && far(m, player) < 10 && sees(player.x, player.y, m.x, m.y));
  const off = (m: MapMonster) => far(m, player) - (m.uid === activeMonsterUid ? 0.6 : 0);
  return near.sort((a, b) => off(a) - off(b))[0]?.uid ?? null;
}
/** The next monster in reach of the eye, for whoever plays with the keyboard. */
export function nextTarget(state: GameState): string | null {
  const { player } = state;
  const near = state.monsters.filter((m) => m.hp > 0 && inSight(m.x, m.y, player.x, player.y) && far(m, player) < 10 && sees(player.x, player.y, m.x, m.y)).sort((a, b) => far(a, player) - far(b, player));
  if (near.length === 0) return null;
  return near[(near.findIndex((m) => m.uid === state.activeMonsterUid) + 1) % near.length].uid;
}

const done = (r: Round): { state: GameState; out: Happening[] } => ({ state: { ...r.s, battle: r.b }, out: r.out });
const refuse = (prev: GameState, pt: string, en: string, lang: Lang): Cast => ({ ok: false, state: prev, out: [{ kind: "sound", what: "blocked" }], why: lang === "pt" ? pt : en });
export interface Cast { ok: boolean; state: GameState; out: Happening[]; why?: string }

/** As far as the arm goes towards a spot, and not through walls. */
function within(r: Round, point: Spot, most: number): Spot {
  const { p } = r;
  const [a, d] = [angleOf(p, point), Math.min(most, far(p, point))];
  for (let k = d; k > 0.4; k -= 0.5) { const t = { x: Math.round(p.x + Math.sin(a) * k), y: Math.round(p.y + Math.cos(a) * k) }; if (isWalkable(TILE_GRID[t.y]?.[t.x]) && sees(p.x, p.y, t.x, t.y)) return t; }
  return { x: p.x, y: p.y };
}

/** With a `point`, the spell goes there: that is where the mouse is. Casts a spell of the bar. Too far away, it is kept in mind and cast on arrival: nobody loses a spell for one step. */
export function cast(prev: GameState, artId: string, now: number, env: Env, point?: Spot, friend?: Friend, spoken = false): Cast {
  const { player } = prev;
  const art = ARTS[artId] && artFor(player, artId);
  const pt = env.lang === "pt";
  if (!art || player.dead) return { ok: false, state: prev, out: [] };
  if (!canCast(player, artId)) return refuse(prev, `${art.name} é de outra trilha. Abra Magias (K) para trocar.`, `${art.name} belongs to another trail. Open Spells (K) to change it.`, env.lang);
  const arm = missingArm(player, ARTS[artId]);
  if (arm) return refuse(prev, `${art.name} pede ${arm.pt} na mão.`, `${art.name} asks for ${arm.en} in hand.`, env.lang);
  const b = battleOf(prev);
  const wait = Math.max(b.ready[artId] ?? 0, art.slot === HEAL_SLOT || art.shape === "self" ? 0 : b.breath) - now;
  // Voice takes a moment: a spell asked for a little too early still comes out.
  // Between two turns the next spell can be chosen already; it comes out when the turn does.
  if (wait > 700 && (b.ready[artId] ?? 0) - now > 700) return refuse(prev, `${art.name}: espere ${Math.ceil(wait / 1000)} s.`, `${art.name}: wait ${Math.ceil(wait / 1000)} s.`, env.lang);
  const strikes = art.slot !== HEAL_SLOT && art.shape !== "self";
  if (wait > 0) return { ok: false, state: { ...prev, battle: { ...b, wanted: artId, wantedAt: point, wantedFor: friend, spoken } }, out: [] };
  if (lasts(b.curses.mute, now) && art.slot !== HEAL_SLOT) return refuse(prev, "Você está em silêncio por um instante.", "You are silenced for a moment.", env.lang);
  const given = friend ? giftOf(ARTS[artId], player.branch, rankOf(player, artId)) : null;
  const gift = given && art.second ? (Object.fromEntries(Object.entries(given).map(([what, much]) => [what, much * DEGREE.more])) as typeof given) : given;
  if (gift && friend && far(friend, player) > TEAM_REACH + 0.5) return refuse(prev, `${friend.name} está longe demais.`, `${friend.name} is too far away.`, env.lang);
  const r = new Round(prev, now, env);
  // Full marks: this spell spends them.
  const way = wayOf(player)?.id;
  const full = art.power > 0 && !gift && r.marks() >= 5 && (way === "focus" || way === "rhythm" || way === "counter" || way === "arcane" || way === "blooded");
  // Different blows one after the other: the fourth ends it.
  const chained = way === "combo" && art.power > 0 && !gift;
  const fresh = chained && r.marks() > 0 && r.b.way?.last !== artId;
  const ends = fresh && r.marks() >= 3;
  const cost = full && way === "rhythm" ? 0 : Math.max(1, Math.round(manaBase(player) * PRICE[art.slot]));
  if (player.mana < cost) return refuse(prev, `Falta mana para ${art.name}: ${cost} MP.`, `Not enough mana for ${art.name}: ${cost} MP.`, env.lang);
  const { fx } = art;
  let foe = r.get(prev.activeMonsterUid);
  // The mouse: on the character itself it says nothing.
  const aimed = point && far(point, player) > 0.8 && inSight(Math.round(point.x), Math.round(point.y), player.x, player.y) ? point : undefined;
  const under = aimed ? r.s.monsters.filter((m) => m.hp > 0 && far(m, aimed) < 1.3).sort((m, n) => far(m, aimed) - far(n, aimed))[0] : undefined;
  if (under) foe = under;
  /** Lands on a place, whoever stands there. */
  const placed = aimed && (art.shape === "cone" || art.shape === "line" || art.shape === "rain" || art.shape === "zone") ? aimed : undefined;
  if (needsFoe(art) && !placed && !gift) {
    if (!foe || far(foe, player) > 12) foe = r.around(player, 9).find((m) => sees(player.x, player.y, m.x, m.y));
    if (!foe) return refuse(prev, "Nenhum monstro por perto.", "No monster nearby.", env.lang);
    r.s.activeMonsterUid = foe.uid;
    if (far(foe, player) > spanOf(art) + 0.3 || !sees(player.x, player.y, foe.x, foe.y)) {
      r.b.wanted = artId;
      r.b.wantedAt = undefined;
      r.b.spoken = spoken;
      r.b.chase = foe.uid;
      return { ...done(r), ok: false };
    }
  }
  if (placed && under) r.s.activeMonsterUid = under.uid;
  r.b.wanted = r.b.wantedAt = r.b.wantedFor = undefined;
  if (full) r.b.way = { ...r.b.way!, n: 0, until: 0, since: now, hot: now + 1300 };
  else if (way === "rhythm") r.mark(1, 4000, 5);
  if (way === "grace" && (gift ? gift.heal : fx.heal || fx.mend || fx.flow || fx.bless)) {
    if (r.marks() >= 5) { r.b.way = { n: 0, until: 0, since: now, x: 0, y: 0, hot: now + 900 }; r.number(player, pt ? "Graça!" : "Grace!", "#fff0a0"); } else r.mark(1, 15000, 5);
  }
  if (way === "arcane" && (art.power > 0 || art.fx.rage) && !gift) r.b.blade = { element: art.element === "physical" ? "holy" : art.element, color: art.color, n: art.fx.rage ? 6 : 3 };
  if (full && way === "arcane") { r.b.buffs.shield = Math.max(r.b.buffs.shield ?? 0, now + 3000); r.tell({ kind: "aid", art, share: 0, reach: TEAM_REACH, gifts: [["ward", 3]] }); r.number(player, pt ? "Convergência!" : "Convergence!", "#9ac8ff"); }
  if (ends) { r.b.way = { n: 0, until: 0, since: now, x: 0, y: 0, hot: now + 1300 }; r.number(player, pt ? "Remate!" : "Finisher!", "#ffc84a"); r.heal(0.05); r.tell({ kind: "burst", x: player.x, y: player.y, element: "physical", color: "#ffc84a", size: 2 }); }
  else if (chained) { if (!fresh && r.b.way) r.b.way.n = 0; r.mark(1, 7000, 3); r.b.way = { ...r.b.way!, last: artId }; }
  // Out of nowhere, or from behind: the ambush is ready at once.
  if (way === "shade" && (fx.hide || fx.behind || fx.next)) r.b.way = undefined;
  r.b.ready[artId] = now + art.wait * 1000 * (full && way === "rhythm" ? 0.5 : 1) * (1 - Math.min(20, perkSum(player, "quick")) / 100) / focusOf(player);
  // An echo: the spell comes back at once, and its mana with it. The great ones of forty seconds and more only save the mana.
  const echo = perkSum(player, "echo");
  const echoes = echo > 0 && env.random() * 100 < echo;
  if (echoes) {
    if (art.wait < 40) r.b.ready[artId] = now;
    r.number(player, env.lang === "pt" ? "Eco!" : "Echo!", "#ffe08a");
  }
  if (strikes) r.b.breath = now + BREATH * (r.peak && player.branch === "elemental" ? 0.5 : 1);
  if (art.slot !== HEAL_SLOT) r.fill(2);
  const verse = Object.keys(b.foes).length > 0 ? (player.maxHp * perkSum(player, "verse")) / 100 : 0;
  const lit = art.slot === HEAL_SLOT ? 0 : spoken || b.spoken === true ? SPOKEN_DOTS : 1;
  r.b.spoken = undefined;
  r.b.buffs.hide = 0;
  const trained = trainMagic({ ...player, mana: player.mana - (echoes ? 0 : cost) }, cost, env.lang);
  r.s.player = trained.player;
  if (verse > 0) r.restore(verse);
  for (const text of trained.messages) r.tell({ kind: "log", tone: "system", text });
  if (trained.advanced) r.tell({ kind: "sound", what: "skill" });
  // Only what is done in a fight, or for a friend, teaches anything.
  if (needsFoe(art) || gift || Object.keys(b.foes).length > 0) r.learn(artId, castWorth(ARTS[artId]));
  const drop = placed && (art.shape === "rain" || art.shape === "zone") && !fx.follow ? within(r, placed, art.shape === "rain" || fx.aim ? 7.5 : 4.5) : undefined;
  const look: Spot | undefined = gift ? friend : drop ?? placed ?? foe;
  if (look) r.hero({ facing: turnOf(player, look) });
  r.tell({ kind: "cast", art, x: player.x, y: player.y, to: look ? { x: look.x, y: look.y } : null, angle: look ? angleOf(player, look) : { north: Math.PI, south: 0, east: Math.PI / 2, west: -Math.PI / 2 }[player.facing] });
  if (gift && friend) {
    r.tell({ kind: "log", tone: "combat", text: pt ? `Você lançou ${art.name} em ${friend.name}.` : `You cast ${art.name} on ${friend.name}.` });
    r.tell({ kind: "bolt", from: { x: player.x, y: player.y }, to: { x: friend.x, y: friend.y }, element: art.branch === "naturalist" ? "earth" : "holy", color: art.color, ms: 160 });
    const gifts = GIFTS.flatMap((aid) => (gift[aid] ? [[aid, gift[aid]! * longer(r) * (way === "shared" ? 1.5 : 1)] as [GiftKind, number]] : []));
    r.tell({ kind: "aid", art, share: (gift.heal ?? 0) * r.graced * healForce(r.p) * kindness(r.p), reach: TEAM_REACH, to: friend.id, gifts });
    light(r, lit, art);
    return { ...done(r), ok: true };
  }
  r.tell({ kind: "log", tone: "combat", text: pt ? `Você lançou ${art.name}.` : `You cast ${art.name}.` });
  const at = { x: player.x, y: player.y };
  const angle = look ? angleOf(player, look) : 0;
  if (art.shape === "one") {
    if (art.reach <= 2) r.strike(foe!.uid, art);
    else { const ms = 120 + far(foe!, player) * 62; r.tell({ kind: "bolt", art: art.id, from: at, to: foe!, element: art.element, color: art.color, ms }); r.after(ms, { kind: "hit", art: art.id, uid: foe!.uid, from: at }); }
  } else if (art.shape === "cone" || art.shape === "line" || art.shape === "around") {
    r.tell({ kind: "ground", shape: art.shape, ...at, reach: art.reach, angle, color: art.color, ms: 450, art: art.id });
    for (const m of r.around(at, art.reach + 0.6)) if (covers(art.shape, at, art.reach, angle, m) && sees(at.x, at.y, m.x, m.y)) r.strike(m.uid, art);
  } else if (art.shape === "rain") {
    const ms = (fx.late ?? 0.35) * 1000;
    const spot = drop ?? { x: foe!.x, y: foe!.y };
    r.tell({ kind: "ground", shape: "around", ...spot, reach: art.reach, angle: 0, color: art.color, ms, art: art.id });
    r.after(ms, { kind: "land", art: art.id, ...spot });
  } else if (art.shape === "chain") {
    const list = [foe!];
    while (list.length < (fx.n ?? 1)) {
      const last = list[list.length - 1];
      const next = r.around(last, 4.2).find((m) => !list.some((seen) => seen.uid === m.uid));
      if (!next) break;
      list.push(next);
    }
    list.forEach((m, i) => { const from = i === 0 ? at : list[i - 1]; r.tell({ kind: "bolt", art: art.id, from: { x: from.x, y: from.y }, to: m, element: art.element, color: art.color, ms: 90 + i * 110 }); r.after(60 + i * 110, { kind: "hit", art: art.id, uid: m.uid, from, visit: Boolean(fx.visit) }); });
  } else if (art.shape === "rush") {
    const spot = r.beside(foe!, Boolean(fx.behind));
    if (spot) r.leap(spot);
    r.hero({ facing: turnOf(r.p, foe!) });
    if (fx.splash) { r.tell({ kind: "ground", shape: "around", x: r.p.x, y: r.p.y, reach: 2, angle: 0, color: art.color, ms: 400, art: art.id }); for (const m of r.around(r.p, 2.2)) r.strike(m.uid, art); } else r.strike(foe!.uid, art);
  } else if (art.shape === "back") {
    const near = r.around(player, 8)[0];
    const a = aimed ? angleOf(player, aimed) : near ? angleOf(near, player) : { north: 0, south: Math.PI, east: -Math.PI / 2, west: Math.PI / 2 }[player.facing];
    let spot: Spot | null = null;
    for (let d = aimed ? Math.min(art.reach, Math.max(1.5, far(player, aimed))) : art.reach; d > 1 && !spot; d -= 0.5) for (const turn of [0, 0.5, -0.5, 1, -1]) { const t = { x: Math.round(player.x + Math.sin(a + turn) * d), y: Math.round(player.y + Math.cos(a + turn) * d) }; if (!spot && r.free(t.x, t.y) && canStepOn(player, t.x, t.y) && sees(player.x, player.y, t.x, t.y)) spot = t; }
    // A leap of lightning leaves its thunder with whoever was near.
    if (art.power > 0) for (const m of r.around(at, 2.8)) r.strike(m.uid, art);
    if (spot) r.leap(spot);
    r.b.curses.root = 0;
    r.b.chase = undefined;
    r.b.byHand = now + 2500;
  } else if (art.shape === "zone") {
    const center = drop ?? (fx.aim ? foe! : friend && fx.bless && far(friend, player) <= TEAM_REACH ? { x: friend.x, y: friend.y } : player);
    if (fx.wall) raise(r, art, center);
    else r.b.zones.push({ id: r.b.nextId++, art: art.id, x: center.x, y: center.y, until: now + (fx.hold ?? 4) * 1000 * (way === "ground" ? 2 : 1), next: now + 150, ...(fx.roam ? { moved: now } : {}), ...(art.second ? { two: true } : {}) });
  } else if (art.shape === "ally") {
    // Called again, the same ones come back whole. Of the lone wolves there may be two.
    const same = r.b.pets.filter((pet) => pet.art === art.id && !pet.young);
    const leave = new Set(same.slice(0, art.id === PUP ? Math.max(0, same.length - 1) : same.length).map((pet) => pet.id));
    r.b.pets = r.b.pets.filter((pet) => !leave.has(pet.id));
    for (let i = 0; i < (fx.n ?? 1); i += 1) {
      const spot = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1]].map(([dx, dy]) => ({ x: player.x + dx, y: player.y + dy })).find((t) => r.free(t.x, t.y) && !r.b.pets.some((pet) => pet.x === t.x && pet.y === t.y)) ?? at;
      const maxHp = petHealth(player, fx.pet ?? "wolf", rankOf(player, art.id));
      r.b.pets.push({ id: `pet${r.b.nextId++}`, art: art.id, look: fx.pet ?? "wolf", ...spot, hp: maxHp, maxHp, step: now + 300, blow: now + 500 + i * 250, ...(fx.last ? { until: now + fx.last * 1000, span: fx.last * 1000 } : {}) });
    }
    // A crowd of one's own has a limit: the oldest go home.
    r.b.pets = r.b.pets.slice(-MOST_PETS);
  }
  own(r, art, friend?.id);
  light(r, lit, art);
  return { ...done(r), ok: true };
}

/** Lights the dots of the gift, and sets it off with the last one. */
function light(r: Round, by: number, art: Art): void {
  if (by === 0) return;
  const { need, color, names } = GIFTS_OF[r.p.branch];
  const n = dotsOf(r.b.dots, r.now) + by;
  if (n < need) { r.b.dots = { ...r.b.dots, n, until: r.now + GIFT_MS }; return; }
  // Nobody to receive it yet: it waits, full, for the next spell.
  const foe = r.get(r.s.activeMonsterUid) ?? r.around(r.p, 7).find((m) => r.b.foes[m.uid]);
  if (!foe || far(foe, r.p) > 12) { r.b.dots = { ...r.b.dots, n: need, until: r.now + GIFT_MS }; return; }
  r.b.dots = { n: n - need, until: r.now + GIFT_MS, at: r.now };
  r.number(r.p, `${names[r.env.lang]}!`, color);
  r.tell({ kind: "burst", x: r.p.x, y: r.p.y, element: "holy", color, size: 2 });
  bestow(r, foe, color, art);
}
/** What the gift of each calling does. */
function bestow(r: Round, foe: MapMonster, color: string, art: Art): void {
  const { p, now } = r;
  const blow = unitOf(p) * spellForce(p) * SPELL_WEIGHT;
  const ring = (x: number, y: number, reach: number) => r.tell({ kind: "ground", shape: "around", x, y, reach, angle: 0, color, ms: 320 });
  const near = (at: Spot, reach: number) => r.around(at, reach).filter((m) => sees(at.x, at.y, m.x, m.y));
  switch (p.branch) {
    case "guardian":
      ring(p.x, p.y, 2.2);
      r.hero({ overheal: Math.max(p.overheal ?? 0, Math.round(p.maxHp * 0.15)) });
      for (const m of near(p, 2.2)) { r.rouse(m); const mind = r.b.foes[m.uid]; if (mind) mind.stun = Math.max(mind.stun ?? 0, now + (MONSTERS[m.templateId].boss ? 250 : 900)); r.harm(m.uid, blow * 0.6, "physical"); }
      return;
    case "berserker":
      ring(p.x, p.y, 2.4);
      for (const m of near(p, 2.4)) { r.rouse(m); r.harm(m.uid, blow * 1.3, "physical"); }
      r.heal(0.06 + 0.12 * (1 - r.p.hp / p.maxHp));
      return;
    case "elemental":
      ring(foe.x, foe.y, 2.6);
      r.tell({ kind: "burst", x: foe.x, y: foe.y, element: art.element, color, size: 3 });
      for (const m of near(foe, 2.6)) { r.rouse(m); r.harm(m.uid, blow * (m.uid === foe.uid ? 2.2 : 1.4), art.element); }
      return;
    case "curse":
      for (const m of [foe, ...near(p, 7).filter((o) => o.uid !== foe.uid && r.b.foes[o.uid])].slice(0, 5)) {
        r.tell({ kind: "bolt", from: { x: m.x, y: m.y }, to: { x: p.x, y: p.y }, element: "death", color, ms: 220 });
        r.harm(m.uid, blow * 1.1, "death");
        r.heal(0.03);
      }
      return;
    case "classic":
      ring(p.x, p.y, 3.2);
      r.heal(0.1);
      r.b.curses = {}; r.b.dot = undefined;
      r.tell({ kind: "aid", art, share: 0.1 * healForce(p) * kindness(p), reach: TEAM_REACH, gifts: [["cleanse", 1]] });
      for (const m of near(p, 3.2).filter((o) => r.b.foes[o.uid])) r.harm(m.uid, blow * 1.1, "holy");
      return;
    case "naturalist":
      r.b.buffs.regen = Math.max(r.b.buffs.regen ?? 0, now + 4000);
      for (const pet of r.b.pets) { pet.hp = Math.min(pet.maxHp, pet.hp + Math.round(pet.maxHp * 0.3)); pet.leap = now + 4000; }
      return;
    case "assassin":
      r.tell({ kind: "bolt", from: { x: p.x, y: p.y }, to: { x: foe.x, y: foe.y }, element: "death", color, ms: 120 });
      r.tell({ kind: "burst", x: foe.x, y: foe.y, element: "death", color, size: 2, uid: foe.uid });
      r.rouse(foe);
      r.harm(foe.uid, blow * (foe.hp < foe.maxHp * 0.35 ? 2.8 : 1.4), "physical");
      return;
    case "hunter": {
      const angle = angleOf(p, foe);
      r.tell({ kind: "ground", shape: "line", x: p.x, y: p.y, reach: 9, angle, color, ms: 320 });
      for (const m of near(p, 9.6).filter((o) => o.uid === foe.uid || covers("line", p, 9, angle, o))) { r.rouse(m); r.harm(m.uid, blow * 1.4, "physical"); }
      r.b.buffs.haste = Math.max(r.b.buffs.haste ?? 0, now + 2000);
    }
  }
}

/** How far the light of a healer reaches the party. */
const TEAM_REACH = 8;
/** Blessings, guards and forms last longer for whoever learned it, and friends get more of a heal. */
const longer = (r: Round): number => 1 + perkSum(r.p, "bless") / 100;
const kindness = (player: PlayerState): number => 1 + perkSum(player, "aid") / 100;
/** The part of a spell that falls on the character. */
function own(r: Round, art: Art, focus?: string): void {
  const { fx } = art;
  if (art.shape !== "zone" && fx.heal) r.heal(art.id === "vita" ? vitaShare(r.p, art) : fx.heal);
  // The light of a healer falls on the whole party, whatever its shape.
  const reach = art.branch === "classic" ? TEAM_REACH : art.shape === "around" ? art.reach : 0;
  if (reach > 0 && art.shape !== "zone") {
    const gifts = art.branch !== "classic" ? [] : ([["ward", fx.shield], ["might", fx.might], ["aegis", fx.aegis], ["flow", fx.flow], ["bless", fx.rage], ["regen", fx.regen], ["cleanse", fx.haste]] as const).flatMap(([aid, seconds]) => (seconds ? [[aid, seconds * longer(r) * (r.way === "shared" ? 1.5 : 1)] as [typeof aid, number]] : []));
    if (fx.heal || gifts.length > 0) r.tell({ kind: "boon", x: r.p.x, y: r.p.y, gifts: gifts.map(([aid]) => aid), heal: Boolean(fx.heal) });
    if (fx.heal || gifts.length > 0) r.tell({ kind: "aid", art, share: (fx.heal ?? 0) * r.graced * healForce(r.p) * kindness(r.p), reach, gifts, focus });
  }
  if (fx.pay) { const much = Math.round(r.p.maxHp * fx.pay); r.hero({ hp: Math.max(1, r.p.hp - much) }); r.number(r.p, much, "#ff6a5a", "mine"); }
  for (const buff of ["shield", "reflect", "rage", "haste", "undying", "regen", "hide", "dodge", "might", "aegis", "flow"] as const) if (fx[buff]) r.b.buffs[buff] = Math.max(r.b.buffs[buff] ?? 0, r.now + fx[buff]! * 1000 * longer(r));
  if (fx.tap) { const got = Math.min(r.p.maxMana - r.p.mana, Math.round(r.p.maxMana * fx.tap)); r.hero({ mana: r.p.mana + got }); r.number(r.p, `+${got} MP`, "#7ab8ff", "heal"); }
  if (fx.feast) {
    const laid = r.around(r.p, 8).filter((m) => r.b.foes[m.uid]?.dot);
    const all = laid.reduce((sum, m) => sum + (r.b.foes[m.uid].doses ?? 1), 0);
    for (const m of laid.slice(0, 6)) r.tell({ kind: "bolt", from: { x: m.x, y: m.y }, to: { x: r.p.x, y: r.p.y }, element: "earth", color: art.color, ms: 260 });
    r.heal(Math.min(0.35, 0.05 + all * 0.025 * fx.feast));
    r.drink(Math.min(0.4, 0.05 + all * 0.03 * fx.feast));
  }
  if (fx.next) r.b.buffs.next = r.now + 6000;
  if (fx.rouse && r.way === "beast") r.mark(fx.rouse, 15000, 5);
  if (fx.form) {
    const staff = fx.form === "wolf" && r.way === "beast" ? r.p.equippedWeapon?.beast : undefined;
    const marks = staff ? r.marks() : 0;
    r.b.form = { id: staff ?? fx.form, until: Infinity, art: art.id, keep: FORM_KEEP[staff ?? fx.form] * (1 - marks * 0.05) / longer(r), ...(marks > 0 ? { more: marks * 0.05 } : {}) };
    // Every spell of the new body is ready at once.
    r.b.ready = Object.fromEntries(Object.entries(r.b.ready).filter(([id]) => !id.startsWith("beast_")));
    r.hero({ shape: r.b.form.id });
    if (staff) { r.b.way = { n: 0, until: 0, since: r.now, x: 0, y: 0 }; r.number(r.p, FORMS[staff].names[r.env.lang], "#ffa85a"); } r.tell({ kind: "burst", x: r.p.x, y: r.p.y, element: "earth", color: art.color, size: 2 }); }
  if (fx.human) r.shed();
  if (fx.vow) r.b.vow = { until: r.now + fx.vow * 1000, hurt: 0 };
  if (fx.rewind) { const best = Math.max(r.p.hp, ...(r.b.past ?? [])); const got = best - r.p.hp; if (got > 0) r.hero({ hp: Math.min(r.p.maxHp, best) }); r.number(r.p, Math.max(0, got), "#6fe08a", "heal"); }
  if (fx.renew) r.b.ready = Object.fromEntries(Object.entries(r.b.ready).filter(([id]) => ARTS[id]?.slot > HEAL_SLOT));
  // The beasts drink from the same well.
  if (art.slot === HEAL_SLOT && trailArts(r.p.branch, trailOf(r.p)).some((entry) => entry.fx.kin)) for (const pet of r.b.pets) { pet.hp = Math.min(pet.maxHp, pet.hp + Math.round(pet.maxHp * 0.3)); }
  if (fx.bond) for (const pet of r.b.pets) pet.hp = Math.min(pet.maxHp, pet.hp + Math.round(pet.maxHp * fx.bond));
  if (fx.haste) { r.b.curses = {}; r.b.dot = undefined; }
  if (fx.unseen) r.b.buffs.unseen = r.now + fx.unseen * 1000;
  if (fx.hide) { r.b.foes = {}; r.b.coming = r.b.coming.filter((c) => c.kind !== "trick"); r.s.activeMonsterUid = null; }
}

/** Mana that comes back each second of a fight, and how many seconds pass between two cures of a mastery. */
const MANA_BACK = 0.012;
const MEND_EVERY = 10;
/** What gear and masteries give back each second. */
const manaOf = (p: PlayerState): number => Math.round((Object.values(p.equipment).reduce((sum: number, item) => sum + (item?.manaRegen ?? 0), 0) + perkSum(p, "mana")) / 2);
const quiet = (b: Battle, now: number) => Object.keys(b.foes).length === 0 && b.zones.length === 0 && b.coming.length === 0 && !b.wanted && !b.chase && !lasts(b.buffs.regen, now) && !lasts(b.buffs.flow, now) && !b.dot && !b.form?.keep;

/** Everything that happened since the last time: some ten times a second. Returns the same state when nothing did. */
export function pulse(before: GameState, now: number, env: Env): { state: GameState; out: Happening[] } {
  // The body wears off, and the bar goes back to what it was.
  const prev = before.player.shape && !formOf(battleOf(before), now) ? { ...before, player: { ...before.player, shape: undefined } } : before;
  const { player } = prev;
  const b0 = battleOf(prev);
  if (player.dead || prev.hunt || player.progress.toil) return { state: prev, out: [] };
  const safe = isCityZone(player.x, player.y);
  const hidden = lasts(b0.buffs.hide, now) || lasts(b0.buffs.unseen, now);
  // Who sees the player? Nobody bothers with somebody far above them.
  const seers = safe || hidden ? [] : prev.monsters.filter((m) => m.hp > 0 && !b0.foes[m.uid] && Math.abs(m.x - player.x) <= 7 && Math.abs(m.y - player.y) <= 7 && !env.others?.(m.uid) && player.level < levelFor(player.level, m) + 7 && far(m, player) <= natureOf(m.templateId).sight + (growthOf(player.level, m) > 0 ? 2 : 0) && inSight(m.x, m.y, player.x, player.y) && sees(m.x, m.y, player.x, player.y));
  if (seers.length === 0 && quiet(b0, now) && b0.pets.every((pet) => pet.hp >= pet.maxHp && far(pet, player) <= 2.5 && (pet.until === undefined || pet.until > now))) return { state: prev, out: [] };

  const r = new Round(prev, now, env);
  const { b } = r;
  for (const m of seers) r.rouse(m);

  if (!b.walk || b.walk.x !== r.p.x || b.walk.y !== r.p.y) b.walk = { x: r.p.x, y: r.p.y, at: b.walk ? now : 0 };
  // Standing still, a hunter of precision takes aim.
  if (r.way === "focus") {
    const { way } = b;
    if (!way || way.x !== r.p.x || way.y !== r.p.y) b.way = { n: 0, until: Infinity, since: now, x: r.p.x, y: r.p.y, hot: way?.hot };
    else way.n = Math.min(5, Math.floor((now - way.since) / 650));
  }
  // What the player feels
  if (b.tick <= now) {
    b.tick = now + 1000;
    b.past = [r.p.hp, ...(b.past ?? [])].slice(0, 6);
    // Out of a fight the allies lick their wounds.
    if (Object.keys(b.foes).length === 0) for (const pet of b.pets) pet.hp = Math.min(pet.maxHp, pet.hp + Math.ceil(pet.maxHp * 0.05));
    if (r.on("regen")) r.heal(0.045, true);
    if (r.on("flow") && r.p.hp < r.p.maxHp) r.heal(r.alone ? 0.006 : 0.012, true);
    // A beast does not rest: in another body no mana comes back by itself.
    if (!b.form?.keep && r.p.mana < r.p.maxMana) r.hero({ mana: Math.min(r.p.maxMana, r.p.mana + Math.max(1, Math.round(r.p.maxMana * MANA_BACK)) + manaOf(r.p)) });
    const wild = r.peak > 0 && r.p.branch === "naturalist";
    if (b.form?.keep && !wild && !r.pay(keepOf(r.p, b.form.keep))) { r.shed(); r.number(r.p, env.lang === "pt" ? "Sem mana!" : "No mana!", "#7ab8ff"); r.tell({ kind: "log", tone: "combat", text: env.lang === "pt" ? "A mana acabou e você voltou ao seu corpo." : "The mana is gone, and you are back in your own body." }); }
    if (r.way === "plague") r.drink(Math.min(0.03, Object.values(b.foes).reduce((sum, mind) => sum + (mind.dot ? mind.doses ?? 0 : 0), 0) * 0.0025));
    if (r.peak && r.p.branch === "classic") { r.heal(0.015, true); r.tell({ kind: "aid", art: ARTS.vita, share: 0.015 * healForce(r.p), reach: TEAM_REACH }); }
    if (Object.keys(b.foes).length > 0) sipMana(r);
    if (b.scar) { const back = Math.max(Math.min(1, b.scar), b.scar / 4); b.scar = b.scar - back < 0.5 ? undefined : b.scar - back; r.restore(back); }
    const calmly = perkSum(r.p, "regen");
    b.mend = ((b.mend ?? 0) + 1) % MEND_EVERY;
    if (calmly > 0 && b.mend === 0 && r.p.hp < r.p.maxHp) r.hero({ hp: Math.min(r.p.maxHp, r.p.hp + Math.max(1, Math.round((r.p.maxHp * calmly) / 100))) });
  }
  if (b.vow && b.vow.until <= now) {
    const { hurt } = b.vow;
    b.vow = undefined;
    r.tell({ kind: "burst", x: r.p.x, y: r.p.y, element: "holy", color: "#ffe08a", size: 3 });
    r.tell({ kind: "ground", shape: "around", x: r.p.x, y: r.p.y, reach: 4.5, angle: 0, color: "#ffd98a", ms: 400 });
    // Twice what was taken, in the measure of what this character can do.
    for (const m of r.around(r.p, 4.7)) r.harm(m.uid, unitOf(r.p) * spellForce(r.p) * SPELL_WEIGHT * (1 + Math.min(8, (16 * hurt) / r.p.maxHp)), "holy");
  }
  if (hasRule(r.p, "stars") && Object.keys(b.foes).length > 0 && (b.sky ?? 0) <= now) {
    if (b.sky) r.ember(r.p, 1.4, 0.16, 1100);
    b.sky = now + 6500;
  }
  if (b.dot) { if (b.dot.next <= now) { const { each } = b.dot; b.dot.next += 1000; r.lose(Math.max(1, Math.round(each)), null); } if (b.dot && b.dot.until <= now) b.dot = undefined; }
  if (r.p.dead) return done(r);

  // What was on its way
  const due = b.coming.filter((c) => c.at <= now).sort((x, y) => x.at - y.at);
  b.coming = b.coming.filter((c) => c.at > now);
  for (const c of due) { if (r.p.dead) break; arrive(r, c); }
  if (r.p.dead) return done(r);

  for (const z of [...r.b.zones]) runZone(r, z);
  hands(r);
  for (const pet of [...r.b.pets]) runPet(r, pet);
  for (const uid of Object.keys(r.b.foes)) { if (r.p.dead) break; live(r, uid); }
  if (r.p.dead) return done(r);
  if (!r.get(r.s.activeMonsterUid)) {
    const next = Object.keys(r.b.foes).map((uid) => r.get(uid)).filter((m): m is MapMonster => m !== undefined && far(m, r.p) < 9).sort((x, y) => far(x, r.p) - far(y, r.p))[0];
    r.s.activeMonsterUid = next?.uid ?? null;
  }
  return done(r);
}

/** A bottle of mana is opened by itself in a fight, on a clock of its own: it never keeps one from drinking for one's life. */
function sipMana(r: Round): void {
  const { p, b, now } = r;
  if (p.progress?.autoMana === false || p.mana >= p.maxMana * SIP_AT || p.hp < p.maxHp * 0.45 || b.sip > now || (b.sipMana ?? 0) > now) return;
  const { item, qty } = quickPotion(p, "healMana");
  if (qty === 0) return;
  b.sipMana = now + potionWait(item) + 1000;
  const mana = Math.min(p.maxMana, p.mana + potionGives(p, item, "healMana"));
  r.hero({ mana, inventory: removeInventoryItem(p.inventory, item.id) });
  r.number(p, `+${mana - p.mana} MP`, "#7ab8ff", "heal");
  r.tell({ kind: "sound", what: "heal" });
  r.tell({ kind: "log", tone: "system", text: r.env.lang === "pt" ? `${item.namePt} usada sozinha. Restam ${qty - 1}.` : `${item.name} drunk by itself. ${qty - 1} left.` });
}
/** The curse mage raises the Mana Shield. Raised again before it is spent, it is whole again, and no more than that. */
export function raiseVeil(prev: GameState, now: number, env: Env): Cast {
  const { player } = prev;
  const pt = env.lang === "pt";
  if (player.branch !== "curse" || player.dead) return refuse(prev, "O Escudo de Mana é só dos magos da Maldição.", "The Mana Shield belongs to the Curse mages alone.", env.lang);
  const wait = Math.ceil(((battleOf(prev).veilRest ?? 0) - now) / 1000);
  if (wait > 0) return refuse(prev, `Escudo de Mana: espere ${wait} s.`, `Mana Shield: wait ${wait} s.`, env.lang);
  const r = new Round(prev, now, env);
  r.b.veil = veilHits(player.level);
  r.b.veilRest = now + VEIL_REST;
  r.tell({ kind: "burst", x: player.x, y: player.y, element: "energy", color: "#7ab8ff", size: 2 });
  r.tell({ kind: "sound", what: "cast" });
  r.tell({ kind: "log", tone: "combat", text: pt ? `Escudo de Mana: os próximos ${veilHits(player.level)} golpes não machucam você.` : `Mana Shield: the next ${veilHits(player.level)} blows do not hurt you.` });
  return { ...done(r), ok: true };
}
/** Exeta Res: how far it is heard, for how long it holds them, its rest and its price. */
export const TAUNT = { id: "exeta_res", reach: 6, hold: 8000, rest: 8000, mana: 8 };
/**
 * The guardian calls, and everybody who hears comes: archers put the bow away, the winged ones land, those who fled turn
 * back, and no beast or friend can draw them off until it is over.
 */
export function taunt(prev: GameState, now: number, env: Env): Cast {
  const { player } = prev;
  if (player.dead) return { ok: false, state: prev, out: [] };
  if (player.branch !== "guardian") return refuse(prev, "Exeta Res é só do Guardião.", "Exeta Res belongs to the Guardian alone.", env.lang);
  const wait = (battleOf(prev).ready[TAUNT.id] ?? 0) - now;
  if (wait > 0) return refuse(prev, `Exeta Res: espere ${Math.ceil(wait / 1000)} s.`, `Exeta Res: wait ${Math.ceil(wait / 1000)} s.`, env.lang);
  if (player.mana < TAUNT.mana) return refuse(prev, `Exeta Res pede ${TAUNT.mana} de mana.`, `Exeta Res asks for ${TAUNT.mana} mana.`, env.lang);
  const r = new Round(prev, now, env);
  // Whoever is behind a wall and not in the fight does not hear.
  const heard = r.around(player, TAUNT.reach + 0.25).filter((m) => r.b.foes[m.uid] || sees(player.x, player.y, m.x, m.y));
  if (heard.length === 0) return refuse(prev, "Nenhum monstro perto para provocar.", "No monster close enough to taunt.", env.lang);
  r.hero({ mana: player.mana - TAUNT.mana });
  r.b.ready[TAUNT.id] = now + TAUNT.rest;
  for (const m of heard) {
    const mind = r.rouse(m, true);
    mind.taunt = now + TAUNT.hold;
    mind.mad = Math.max(mind.mad, now + TAUNT.hold);
    mind.bait = undefined;
    mind.wise = now + TAUNT.hold;
    mind.fear = 0;
    mind.step = Math.min(mind.step, now + 150);
    r.number(m, "!", "#ffcf4a");
  }
  r.fill(2);
  r.tell({ kind: "taunt", x: player.x, y: player.y, reach: TAUNT.reach, foes: heard.map(({ uid, x, y }) => ({ uid, x, y })) });
  r.tell({ kind: "log", tone: "combat", text: env.lang === "pt" ? `Exeta Res: ${heard.length === 1 ? "1 monstro vem" : `${heard.length} monstros vêm`} para cima de você por ${TAUNT.hold / 1000} s.` : `Exeta Res: ${heard.length === 1 ? "1 monster comes" : `${heard.length} monsters come`} at you for ${TAUNT.hold / 1000} s.` });
  return { ...done(r), ok: true };
}
/** The great state of the calling, when the gauge is full. */
export function unleash(prev: GameState, now: number, env: Env): Cast {
  const { player } = prev;
  const b = battleOf(prev);
  const { name, color, does } = SURGES[player.branch];
  const degree = surgeDegree(player.branch, player.progress?.story);
  if (player.dead) return { ok: false, state: prev, out: [] };
  if (degree === 0) return refuse(prev, `Você ainda não liberou ${name.pt}. A missão abre no nível 10.`, `You have not opened ${name.en} yet. Its quest opens at level 10.`, env.lang);
  if (lasts(b.buffs.surge, now)) return refuse(prev, `${name.pt} já está ligado.`, `${name.en} is on already.`, env.lang);
  if ((b.sp ?? 0) < 100) return refuse(prev, `${name.pt}: ${Math.floor(b.sp ?? 0)}% carregado. Lute para encher.`, `${name.en}: ${Math.floor(b.sp ?? 0)}% full. Fight to fill it.`, env.lang);
  const r = new Round(prev, now, env);
  r.b.sp = 0;
  r.b.buffs.surge = now + SURGE_SECONDS[degree] * 1000;
  r.b.curses = {};
  r.b.dot = undefined;
  if (player.branch === "curse") r.b.veil = veilHits(player.level);
  r.number(player, `${name[env.lang]}!`, color);
  r.tell({ kind: "ground", shape: "around", x: player.x, y: player.y, reach: 3.2, angle: 0, color, ms: 420 });
  r.tell({ kind: "burst", x: player.x, y: player.y, element: "holy", color, size: 3 });
  r.tell({ kind: "sound", what: "skill" });
  r.tell({ kind: "log", tone: "combat", text: env.lang === "pt" ? `${name.pt}: por ${SURGE_SECONDS[degree]} segundos você bate ${Math.round(SURGE_FORCE[degree] * 100)}% mais forte e ${does.pt}.` : `${name.en}: for ${SURGE_SECONDS[degree]} seconds you hit ${Math.round(SURGE_FORCE[degree] * 100)}% harder, and it ${does.en}.` });
  return { ...done(r), ok: true };
}

/** The hand of the character: its weapon, its way and its luck. */
function plainBlow(r: Round, uid: string, m: MapMonster, dry: boolean): void {
  const { p, b, form } = r;
  const grip = form ? ({ blow: 1 } as Grip) : holdOf(p, armOf(p));
  const way = r.way;
  r.ambush();
  const crit = r.env.random() * 100 < perkSum(p, "crit") + keenOf(p) + (grip.crit ?? 0) + (form?.crit ?? 0) + (way === "shade" && r.hot ? 30 : 0) + (r.peak && p.branch === "assassin" ? 25 : 0) + ((b.riposte ?? 0) > r.now ? 100 : 0);
  b.riposte = 0;
  r.fill(1.2);
  const near = far(m, p) < 2;
  // Every third bite of a beast is one of its own.
  b.bites = form?.third ? ((b.bites ?? 0) + 1) % 3 : 0;
  const third = form?.third && b.bites === 0 ? form.third : null;
  const raw = (third === "pounce" ? 2 : 1) * handOf(p, r.env.random(), Boolean(form)) * (dry ? SPARK : 1) * (TURN / 1800) * grip.blow * (near ? grip.shy ?? 1 : 1) * (crit ? CRIT + critMore(p) : 1) * r.wayGives(m, false)
    * r.force * (r.on("rage") ? 1.5 : 1) * (r.on("might") ? (r.alone ? 1.1 : 1.2) : 1) * swingForce(p) * (form ? form.gives * form.bite : 1) * (guarding(p) ? GUARD_GIVES : 1)
    * (1 + (perkSum(p, "basic") + (form ? perkSum(p, "form") : 0) + (p.hp < p.maxHp * 0.4 ? perkSum(p, "fury") : 0) + (m.hp < m.maxHp * 0.35 ? perkSum(p, "hunt") : 0) + r.bold(m)) / 100);
  const element = armOf(p)?.element ?? "physical";
  const beside = (reach: number, from: Spot = p) => r.around(from, reach).filter((other) => other.uid !== uid && b.foes[other.uid]);
  if (form?.sweep) for (const other of beside(2.2)) r.harm(other.uid, raw * 0.7, "physical", true);
  if (grip.sweep) for (const other of beside(1.6).slice(0, 2)) r.harm(other.uid, raw * grip.sweep, element, true);
  if (grip.pierce) {
    // Whoever stands behind, on the same line.
    const a = angleOf(p, m);
    for (const other of beside(3, m).filter((o) => far(o, p) > far(m, p) && Math.abs(Math.sin((angleOf(p, o) - a) / 2)) < 0.16).slice(0, 2)) r.harm(other.uid, raw * grip.pierce, element, true);
  }
  if (way === "wind") {
    if (r.marks() >= 4) for (const other of beside(7).slice(0, 2)) { r.tell({ kind: "bolt", from: { x: p.x, y: p.y }, to: { x: other.x, y: other.y }, element, color: "#bfeaff", ms: 160 }); r.harm(other.uid, raw * 0.55, element, true); }
    r.mark(1, 3000, 6);
  }
  if (way === "rhythm") r.mark(1, 4000, 5);
  if (way === "fury" && !r.hot) {
    r.mark(1, 4000, 8);
    if (r.marks() >= 8) { b.way = { n: 0, until: 0, since: r.now, x: 0, y: 0, hot: r.now + 5000 }; r.number(p, r.env.lang === "pt" ? "Fúria!" : "Fury!", "#ff8a3c"); r.tell({ kind: "burst", x: p.x, y: p.y, element: "fire", color: "#ff8a3c", size: 2 }); }
  }
  if (third === "maul" || third === "bind") {
    r.tell({ kind: "ground", shape: "around", x: p.x, y: p.y, reach: 2.4, angle: 0, color: third === "maul" ? "#ffb066" : "#7ae05a", ms: 260 });
    for (const other of r.around(p, 2.6).filter((o) => b.foes[o.uid])) { const [ail, ms] = third === "maul" ? (["stun", 800] as const) : (["root", 1500] as const); b.foes[other.uid][ail] = Math.max(b.foes[other.uid][ail] ?? 0, r.now + (MONSTERS[other.templateId].boss ? ms * 0.3 : ms)); }
    if (third === "bind") r.heal(0.03);
  } else if (third === "rend") r.gulp(p.maxHp * 0.045);
  const caught = way === "ground" && r.held(uid);
  const done = r.harm(uid, raw, element, true, false, false, crit);
  if ((way === "fury" || way === "rhythm") && r.get(uid) && !form) r.harm(uid, raw * OFF_HAND, element, true);
  if (way === "arcane" && b.blade && b.blade.n > 0) enchanted(r, uid, m, raw);
  if (r.peak && p.branch === "berserker") r.gulp(p.maxHp * 0.02);
  if (r.peak && p.branch === "hunter") for (const other of beside(7).slice(0, 2)) { r.tell({ kind: "bolt", from: { x: p.x, y: p.y }, to: { x: other.x, y: other.y }, element, color: "#ffb84a", ms: 160 }); r.harm(other.uid, raw * 0.6, element, true); }
  if (r.get(uid)) r.leave(uid, false, raw);
  const mind = b.foes[uid];
  // A club may leave them dazed.
  if (mind && !form && !p.equippedWeapon?.thorns && way !== "counter" && r.env.random() * 100 < stunChance(p) * (MONSTERS[m.templateId].boss ? 0.15 : 0.4)) { mind.stun = Math.max(mind.stun ?? 0, r.now + (MONSTERS[m.templateId].boss ? 300 : 900)); r.tell({ kind: "burst", x: m.x, y: m.y, element: "physical", color: "#ffe9c8", size: 1, uid }); }
  if (mind && way === "doses") r.dose(uid);
  if (mind && third === "rend") mind.dot = { until: r.now + 3200, element: "physical", next: mind.dot?.next ?? r.now + 1000, each: Math.max(mind.dot?.each ?? 0, unitOf(p) * 0.25), color: "#ff4a5e" };
  if (mind && caught) mind.dot = { until: r.now + 3200, element: "physical", next: mind.dot?.next ?? r.now + 1000, each: Math.max(mind.dot?.each ?? 0, unitOf(p) * 0.16 * (1 + perkSum(p, "dot") / 100)), color: "#ff4a5e" };
  if (crit && done > 0) r.gulp((p.maxHp * perkSum(p, "gore")) / 100);
  const leech = perkSum(p, "leech");
  if (leech > 0) r.gulp(Math.min((done * leech) / 100, p.maxHp * 0.045));
  r.tell({ kind: "sound", what: "hit" });
}

/** A blow of the arcane blade, with what the last spell left on it. */
function enchanted(r: Round, uid: string, m: MapMonster, raw: number): void {
  const { b, now } = r;
  const { element, color } = b.blade!;
  b.blade = { ...b.blade!, n: b.blade!.n - 1 };
  r.tell({ kind: "burst", x: m.x, y: m.y, element, color, size: 1, uid });
  if (r.get(uid)) r.harm(uid, raw * 0.45, element);
  const mind = r.get(uid) ? b.foes[uid] : undefined;
  if (element === "holy") r.gulp(r.p.maxHp * 0.045);
  if (element === "ice" && mind) { mind.slow = Math.max(mind.slow ?? 0, now + 2500); mind.weak = Math.max(mind.weak ?? 0, now + 2500); }
  else if (element === "fire" && mind) mind.dot = { until: now + 4200, element: "fire", next: mind.dot?.next ?? now + 1000, each: Math.max(mind.dot?.each ?? 0, unitOf(r.p) * 0.16), color: "#ff9a4a" };
  else if (element === "energy") { const next = r.around(m, 4).find((o) => o.uid !== uid && b.foes[o.uid]); if (next) { r.tell({ kind: "bolt", from: { x: m.x, y: m.y }, to: { x: next.x, y: next.y }, element, color, ms: 110 }); r.harm(next.uid, raw * 0.5, element); } }
}

function arrive(r: Round, c: Coming): void {
  if (c.kind === "hit") {
    const m = r.get(c.uid);
    if (!m) return;
    if (c.plain) return plainBlow(r, c.uid, m, c.dry === true);
    if (c.visit) { const spot = r.beside(m); if (spot) { r.leap(spot); r.hero({ facing: turnOf(r.p, m) }); } }
    r.strike(c.uid, artFor(r.p, c.art));
  } else if (c.kind === "land") {
    const art = artFor(r.p, c.art);
    r.tell({ kind: "burst", x: c.x, y: c.y, element: art.element, color: art.color, size: 3, art: art.id });
    for (const m of r.around(c, art.reach + 0.25)) r.strike(m.uid, art);
  } else if (c.kind === "blaze") {
    for (const m of r.around(c, 2.7).filter((m) => r.b.foes[m.uid])) {
      const mind = r.b.foes[m.uid];
      mind.dot = { until: r.now + 4200, element: "fire", next: mind.dot?.next ?? r.now + 1000, each: Math.max(mind.dot?.each ?? 0, c.each), color: "#ff9a4a" };
      r.harm(m.uid, unitOf(r.p) * spellForce(r.p) * SPELL_WEIGHT * 0.7, "fire");
    }
  } else if (c.kind === "ember") {
    r.tell({ kind: "burst", x: c.x, y: c.y, element: "fire", color: "#ff8a3c", size: 2 });
    if (!r.p.dead && far(c, r.p) <= c.reach + 0.25 && !r.stopped()) r.lose(Math.max(1, Math.round(r.p.maxHp * c.share * (r.on("shield") ? 0.5 : 1))), null);
    for (const pet of [...r.b.pets]) if (far(c, pet) <= c.reach + 0.25) hurtPet(r, pet, c.share * 0.4);
  } else {
    const m = r.get(c.uid);
    const mind = r.b.foes[c.uid];
    if (!m || !mind || r.ails(c.uid, "stun")) return;
    const { trick } = c;
    const shape = trick.shape === "rain" ? "around" : trick.shape;
    r.tell({ kind: "ground", shape, x: c.x, y: c.y, reach: trick.reach, angle: c.angle, color: "#ffb03a", ms: 260, foe: true });
    r.tell({ kind: "burst", x: c.x, y: c.y, element: trick.magic ? (MONSTERS[m.templateId].magic?.element ?? "fire") : "physical", color: "#ffb03a", size: 2 });
    if (trick.dash) { let at: Spot = m; for (let i = 0; i < trick.reach; i += 1) { const t = { x: Math.round(m.x + Math.sin(c.angle) * (i + 1)), y: Math.round(m.y + Math.cos(c.angle) * (i + 1)) }; if (!r.free(t.x, t.y, m.uid)) break; at = t; } r.set(m.uid, { x: at.x, y: at.y }); }
    if (covers(shape, c, trick.reach, c.angle, r.p) && !sheltered(trick, r.p) && (trick.safe || sees(c.x, c.y, r.p.x, r.p.y))) r.wound(c.uid, trick.power, trick);
    // What falls on the ground falls on everybody.
    for (const pet of [...r.b.pets]) if (covers(shape, c, trick.reach, c.angle, pet) && !trick.safe) hurtPet(r, pet, BITE * 0.5 * trick.power);
    if (trick.boom) { const left = r.get(c.uid); if (left) r.harm(c.uid, left.hp + 1, "fire"); }
    mind.blow = Math.max(mind.blow, r.now + 700);
  }
}

/** Fire does not stop the great ones, nor whoever is at home in it: they walk through and take what it does. */
const crosses = (m: MapMonster, art: Art): boolean => MONSTERS[m.templateId].boss === true || ([art.element, art.second].every((element) => !element || (MONSTERS[m.templateId].resist ?? []).includes(element)));
/** Where this one cannot step because of the walls that stand. */
function barred(r: Round, m: MapMonster): Spot[] {
  return r.b.zones.flatMap((zone) => { const art = artOfZone(zone); return art.fx.wall && !crosses(m, art) ? wallOf(zone, zone.wide ?? art.fx.wall) : []; });
}
/** A wall before the monster it is meant for, or right on an empty spot. Whoever stands there already is thrown to the far side. */
function raise(r: Round, art: Art, to: Spot): void {
  const angle = angleOf(r.p, to);
  const ahead = Math.max(1, Math.min(3, Math.floor(far(r.p, to) / 2)));
  const middle = !r.s.monsters.some((m) => m.hp > 0 && far(m, to) < 1.5) ? to : { x: r.p.x + Math.sin(angle) * ahead, y: r.p.y + Math.cos(angle) * ahead };
  const zone: Zone = { id: r.b.nextId++, art: art.id, x: Math.round(middle.x), y: Math.round(middle.y), until: r.now + (art.fx.hold ?? 6) * 1000, next: r.now + 150, angle, wide: art.fx.wall!, ...(art.second ? { two: true } : {}) };
  r.b.zones = [...r.b.zones.filter((other) => other.art !== art.id), zone];
  const meant = r.around(to, 1.6)[0];
  if (meant) r.rouse(meant);
  for (const spot of wallOf(zone, art.fx.wall!)) for (const m of r.s.monsters.filter((o) => o.hp > 0 && o.x === spot.x && o.y === spot.y && !crosses(o, art))) {
    for (const [i, j] of [[Math.sin(angle), Math.cos(angle)], [Math.sign(Math.sin(angle)), 0], [0, Math.sign(Math.cos(angle))]]) {
      const t = { x: m.x + Math.round(i), y: m.y + Math.round(j) };
      if ((t.x !== m.x || t.y !== m.y) && far(t, r.p) > far(m, r.p) && r.free(t.x, t.y, m.uid) && !wallOf(zone, art.fx.wall!).some((o) => o.x === t.x && o.y === t.y)) { r.rouse(m); r.set(m.uid, t); break; }
    }
  }
}

function runZone(r: Round, zone: Zone): void {
  const art = artFor(r.p, zone.art);
  const { now } = r;
  if (art.fx.follow) { zone.x = r.p.x; zone.y = r.p.y; }
  if (art.fx.roam) {
    const seconds = Math.min(0.3, (now - (zone.moved ?? now)) / 1000);
    zone.moved = now;
    // After whoever is in the fight already: it does not wake the neighbours.
    const prey = r.around(zone, 8).find((m) => r.b.foes[m.uid]);
    if (prey) {
      const [a, d] = [angleOf(zone, prey), Math.min(far(zone, prey), art.fx.roam * seconds)];
      const to = { x: zone.x + Math.sin(a) * d, y: zone.y + Math.cos(a) * d };
      if (isWalkable(TILE_GRID[Math.round(to.y)]?.[Math.round(to.x)])) { zone.x = to.x; zone.y = to.y; }
    }
  }
  if (zone.next <= now) {
    zone.next = now + 500;
    const line = art.fx.wall ? wallOf(zone, zone.wide ?? art.fx.wall) : null;
    for (const m of line ? r.around(zone, art.fx.wall! + art.reach + 0.6).filter((o) => line.some((t) => far(t, o) <= art.reach + 0.45)) : r.around(zone, art.reach + 0.25)) r.strike(m.uid, art);
    if (art.fx.bless && far(zone, r.p) <= art.reach) { r.heal(0.012 * art.fx.bless * (r.alone ? 0.5 : 1), true); r.tell({ kind: "aid", art, share: 0.012 * art.fx.bless * healForce(r.p), reach: art.reach, gifts: [...(art.fx.guard ? [["ward", 1.2] as ["ward", number]] : []), ...(art.fx.glory ? [["bless", 1.2] as ["bless", number]] : [])] });
      if (art.fx.glory) r.b.buffs.rage = Math.max(r.b.buffs.rage ?? 0, now + 1200);
    }
  }
  if (zone.until <= now) r.b.zones = r.b.zones.filter((z) => z.id !== zone.id);
}

/** The plain attack goes on by itself, also while walking; a spell waiting for its reach walks up first. */
function hands(r: Round): void {
  const { b, now } = r;
  const form = r.form;
  const reach = form?.reach ?? reachOfWeapon(r.p);
  const wanted = b.wanted ? artFor(r.p, b.wanted) : null;
  const foe = r.get(r.s.activeMonsterUid);
  if (wanted) {
    const wait = Math.max(b.ready[wanted.id] ?? 0, wanted.slot === HEAL_SLOT || wanted.shape === "self" ? 0 : b.breath) - now;
    const close = b.wantedAt || b.wantedFor || !needsFoe(wanted) || (foe && far(foe, r.p) <= spanOf(wanted) + 0.3 && sees(r.p.x, r.p.y, foe.x, foe.y));
    if (close && wait <= 0) {
      const { state, out, ok } = cast({ ...r.s, battle: { ...b, wanted: undefined } }, wanted.id, now, r.env, b.wantedAt, b.wantedFor, b.spoken === true);
      r.s = { ...state };
      r.b = structuredClone(battleOf(state));
      r.out.push(...out);
      if (!ok) r.b.wanted = r.b.wantedAt = r.b.wantedFor = undefined;
      return;
    }
    if (!foe && needsFoe(wanted) && !b.wantedFor) b.wanted = undefined;
  }
  // Whoever walks after a friend is not dragged off by the target.
  if (r.env.tied?.()) b.chase = b.prey = undefined;
  if (!foe) { b.chase = undefined; return; }
  const apart = far(foe, r.p);
  if (apart > 13) { r.s.activeMonsterUid = null; b.chase = undefined; b.wanted = undefined; return; }
  // Following is on: after a moment without a key of its own the character goes after the target again.
  if (!r.p.progress.stand && !b.chase && b.prey === foe.uid && (b.byHand ?? 0) <= now) b.chase = foe.uid;
  const goal = wanted && needsFoe(wanted) && !b.wantedFor ? spanOf(wanted) : reach;
  const seen = sees(r.p.x, r.p.y, foe.x, foe.y);
  if (b.chase === foe.uid && (apart > goal + 0.2 || !seen) && b.step <= now && !r.under("root")) {
    const next = stepMonsterToward({ ...foe, uid: "me", x: r.p.x, y: r.p.y }, foe, r.s.monsters);
    if ((next.x !== r.p.x || next.y !== r.p.y) && canStepOn(r.p, next.x, next.y) && !stairsAt(next.x, next.y)) {
      r.hero({ x: next.x, y: next.y, facing: turnOf(r.p, next) });
      b.step = now + stepMs({ player: r.p, battle: b }, now);
    }
  }
  if (apart <= reach + 0.05 && seen && b.swing <= now && (b.foes[foe.uid] || b.chase === foe.uid)) {
    const quick = perkSum(r.p, "speed") + (r.way === "wind" ? r.marks() * 6 : r.way === "rhythm" ? r.marks() * 4 : r.way === "fury" ? (r.hot ? 45 : r.marks() * 4) : 0) + (r.peak && r.p.branch === "berserker" ? 35 : 0);
    b.swing = now + (TURN * (r.on("haste") ? 0.6 : 1) * (form ? form.swing : holdOf(r.p, armOf(r.p)).wait)) / (1 + quick / 100);
    b.buffs.hide = 0;
    // A wand drinks mana with each shot, and the mana spent teaches magic. Claws need none.
    const cost = form ? 0 : shotCost(r.p.equippedWeapon);
    const dry = cost > r.p.mana;
    const trained = cost > 0 && !dry ? trainMagic({ ...r.p, mana: r.p.mana - cost }, cost, r.env.lang) : trainWeaponSkill(r.p, r.env.lang);
    r.s.player = trained.player;
    for (const text of trained.messages) r.tell({ kind: "log", tone: "system", text });
    if (trained.advanced) r.tell({ kind: "sound", what: "skill" });
    r.hero({ facing: turnOf(r.p, foe) });
    r.tell({ kind: "swing", to: { x: foe.x, y: foe.y } });
    const ms = reach > 2 ? 80 + apart * 40 : 120;
    if (reach > 2) r.tell({ kind: "bolt", from: { x: r.p.x, y: r.p.y }, to: foe, element: armOf(r.p)?.element ?? "physical", color: "#ffe9b0", ms });
    r.after(ms, { kind: "hit", art: "vita", uid: foe.uid, from: { x: r.p.x, y: r.p.y }, plain: true, ...(dry ? { dry } : {}) });
  }
}

/** A blow that an ally takes for the player. */
function hurtPet(r: Round, pet: Pet, share: number, by?: string): void {
  if (by && hasHabit(r.p, pet.look, "thorns")) r.harm(by, beastUnit(r.p) * 0.5, "fire", false, false, true);
  const much = Math.max(1, Math.round(r.p.maxHp * share * (hasHabit(r.p, pet.look, "stone") ? 0.7 : 1) * (0.85 + r.env.random() * 0.3)));
  pet.hp = Math.max(0, pet.hp - much);
  r.number(pet, much, "#ff9a5a", "mine");
  if (pet.hp > 0) return;
  r.tell({ kind: "burst", x: pet.x, y: pet.y, element: "death", color: "#c8b8b0", size: 2 });
  r.b.pets = r.b.pets.filter((entry) => entry.id !== pet.id);
  if (r.way === "pack" && r.b.pets.length > 0) { r.b.way = { n: 0, until: 0, since: r.now, x: 0, y: 0, hot: r.now + 5000 }; r.number(r.p, r.env.lang === "pt" ? "Matilha furiosa!" : "The pack goes mad!", "#e8b87a"); }
  farewell(r, pet);
}
/** Nobody of one's own falls without a word. */
function farewell(r: Round, pet: Pet): void {
  const pt = r.env.lang === "pt";
  r.number(pet, pt ? "caiu" : "fell", "#ff8a7a");
  r.tell({ kind: "log", tone: "system", text: pet.look === "me" ? (pt ? "Seu reflexo caiu em combate." : "Your reflection fell in the fight.") : pt ? `${artFor(r.p, pet.art).name}: um aliado seu caiu em combate.` : `${artFor(r.p, pet.art).name}: an ally of yours fell in the fight.` });
}
/** One tile towards somebody: round the corners in the wild, and straight on inside a city, where monsters have no way. */
function petStep(r: Round, pet: Pet, goal: Spot): Spot {
  if (!isCityZone(pet.x, pet.y) && !isCityZone(goal.x, goal.y)) return stepMonsterToward({ uid: pet.id, templateId: "wolf", x: pet.x, y: pet.y, hp: 1, maxHp: 1 }, goal, r.s.monsters);
  return [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => ({ x: pet.x + dx, y: pet.y + dy })).filter((t) => r.free(t.x, t.y)).sort((s, t) => far(s, goal) - far(t, goal))[0] ?? pet;
}

/** An ally draws the monster to itself. It does not last: afterwards it remembers who sent the ally. */
function lure(r: Round, foe: MapMonster, pet: Pet, ms: number, odds: number): void {
  const mind = r.b.foes[foe.uid];
  if (!mind) return;
  if (mind.bait && mind.bait.until <= r.now) mind.bait = undefined;
  if (mind.bait || (mind.wise ?? 0) > r.now || r.env.random() >= odds) return;
  mind.bait = { id: pet.id, until: r.now + ms };
  mind.wise = r.now + ms + 2000;
}

function runPet(r: Round, pet: Pet): void {
  const { now } = r;
  // It follows one trail of spells, like whoever called it.
  const own = ARTS[pet.art];
  if (own.branch && own.slot < HEAL_SLOT && (own.branch !== r.p.branch || own.pick !== trailOf(r.p))) { r.b.pets = r.b.pets.filter((entry) => entry.id !== pet.id); return; }
  if (pet.until !== undefined && pet.until <= now) {
    r.b.pets = r.b.pets.filter((entry) => entry.id !== pet.id);
    r.tell({ kind: "burst", x: pet.x, y: pet.y, element: "ice", color: "#a8e0ff", size: 2 });
    r.tell({ kind: "log", tone: "system", text: r.env.lang === "pt" ? "Seu reflexo voltou para o espelho." : "Your reflection has gone back to the mirror." });
    return;
  }
  // Left behind by stairs, doors or a long run: it is at the side of its master again.
  if (!inSight(pet.x, pet.y, r.p.x, r.p.y) || far(pet, r.p) > 9) {
    const spot = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]].map(([dx, dy]) => ({ x: r.p.x + dx, y: r.p.y + dy })).find((t) => r.free(t.x, t.y) && !r.b.pets.some((other) => other.x === t.x && other.y === t.y));
    if (spot) { pet.x = spot.x; pet.y = spot.y; pet.step = now + 300; }
  }
  // Two do not stand on one spot.
  if (pet.step <= now && (r.s.monsters.some((m) => m.hp > 0 && m.x === pet.x && m.y === pet.y) || (pet.x === r.p.x && pet.y === r.p.y) || r.b.pets.some((other) => other.id < pet.id && other.x === pet.x && other.y === pet.y))) {
    const aside = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]].map(([dx, dy]) => ({ x: pet.x + dx, y: pet.y + dy })).find((t) => r.free(t.x, t.y) && !r.b.pets.some((other) => other.x === t.x && other.y === t.y));
    if (aside) { pet.x = aside.x; pet.y = aside.y; pet.step = now + 230; return; }
  }
  const foe = r.get(r.s.activeMonsterUid) ?? r.around(pet, 7).find((m) => r.b.foes[m.uid]);
  if (foe && chebyshev(foe.x, foe.y, pet.x, pet.y) <= 1) {
    if (pet.blow > now) return;
    pet.blow = now + 1100;
    pet.west = foe.x < pet.x;
    const art = artFor(r.p, pet.art);
    if (art.fx.splash) { r.tell({ kind: "burst", x: foe.x, y: foe.y, element: art.element, color: art.color, size: 2 }); for (const m of r.around(foe, 2.2)) if (m.uid !== foe.uid && r.b.foes[m.uid]) r.strike(m.uid, art, 0.6); }
    pet.bit = { at: now, x: foe.x, y: foe.y };
    const leaps = (pet.leap ?? 0) > now;
    pet.leap = undefined;
    const does = (habit: Habit) => hasHabit(r.p, pet.look, habit);
    const lucky = does("crit") && r.env.random() < 0.25;
    const bite = (leaps ? 2 : 1) * (pet.young ? YOUNG : 1) * (lucky ? 2 : 1);
    pet.bites = ((pet.bites ?? 0) + 1) % 3;
    // Every bite drinks from the one who called it. Without mana they go on, but tired.
    const fed = pet.young || (r.peak > 0 && r.p.branch === "naturalist") || r.pay(keepOf(r.p, PET_KEEP * (r.p.branch === "naturalist" ? 1 : 0.5)));
    if (!fed && pet.bites === 0) r.number(pet, r.env.lang === "pt" ? "sem mana" : "no mana", "#7ab8ff");
    r.strike(foe.uid, art, bite * (fed ? 1 : 0.5));
    if (!pet.young) r.learn(pet.art, BITE_WORTH);
    const bitten = r.get(foe.uid) ? r.b.foes[foe.uid] : undefined;
    if (bitten) {
      if (does("bleed")) bitten.dot = { until: now + 3200, element: "physical", next: bitten.dot?.next ?? now + 1000, each: Math.max(bitten.dot?.each ?? 0, beastUnit(r.p) * 0.12), color: "#ff6a5a" };
      if (does("slow")) bitten.slow = Math.max(bitten.slow ?? 0, now + 1500);
      if (does("weak")) bitten.weak = Math.max(bitten.weak ?? 0, now + 1500);
      if (does("stun") && pet.bites === 0) bitten.stun = Math.max(bitten.stun ?? 0, now + (MONSTERS[foe.templateId].boss ? 200 : 700));
    }
    if (does("blast") && pet.bites === 0) { r.tell({ kind: "burst", x: foe.x, y: foe.y, element: "fire", color: "#ff8a3c", size: 2 }); for (const m of r.around(foe, 2.2)) if (m.uid !== foe.uid && r.b.foes[m.uid]) r.strike(m.uid, art, bite * 0.6); }
    if (does("drink")) r.gulp(r.p.maxHp * 0.01);
    // A bear holds what it bites.
    if (pet.look === "bear" || pet.look === "quarry_golem") lure(r, foe, pet, 4500, 1);
    // The others are bitten back now and then, and the great ones are harder to fool.
    else lure(r, foe, pet, 2500, MONSTERS[foe.templateId].boss ? 0.08 : 0.2);
  } else if (pet.step <= now) {
    const goal = foe ?? (far(pet, r.p) > 2.5 ? r.p : null);
    if (!goal) return;
    pet.step = now + 230;
    const next = petStep(r, pet, goal);
    pet.west = next.x < pet.x || (next.x === pet.x && pet.west);
    pet.x = next.x;
    pet.y = next.y;
  }
}

/** A blow over the whole room of a boss. */
const ROOM = 9;
/** The moments of a boss (acts.ts): starts them, runs them and ends them. True while it does nothing else. */
function perform(r: Round, uid: string, m: MapMonster, mind: Mind): boolean {
  const { now, env } = r;
  const pt = env.lang === "pt";
  const shout = (text: string) => r.tell({ kind: "say", uid, x: m.x, y: m.y, text });
  const quake = (power: number, ms: number, safe?: Trick["safe"]) => {
    const trick: Trick = { shape: "around", reach: ROOM, power, magic: true, ...(safe ? { safe } : {}) };
    r.tell({ kind: "ground", shape: "around", x: m.x, y: m.y, reach: ROOM, angle: 0, color: "#ff3a24", ms, foe: true });
    for (const at of safe ?? []) r.tell({ kind: "ground", shape: "around", x: at.x, y: at.y, reach: at.reach, angle: 0, color: "#3ae07a", ms, foe: true });
    r.after(ms, { kind: "trick", uid, trick, x: m.x, y: m.y, angle: 0 });
  };
  const over = (rest = 1500) => { mind.act = undefined; mind.trick = now + rest; mind.blow = Math.max(mind.blow, now + 600); };
  /** It gives way: for four seconds it stands there, and every blow is worth more. */
  const yields = (ms: number, text: string) => {
    mind.act = { kind: "open", from: now, until: now + ms, next: 0, beats: 0, left: 0 };
    mind.stun = now + ms;
    r.b.coming = r.b.coming.filter((c) => c.kind !== "trick" || c.uid !== uid);
    r.tell({ kind: "burst", x: m.x, y: m.y, element: "holy", color: "#ffe08a", size: 2 });
    r.number(m, text, "#ffe08a");
  };
  const { act } = mind;
  if (!act) {
    const n = mind.acts ?? 0;
    const most = (r.p.run?.grade ?? 0) >= LAST_ACT_FROM ? 3 : 2;
    if (n >= most || m.hp > m.maxHp * ACT_AT[n] || r.ails(uid, "stun")) return false;
    const kind = actAt(m.templateId, n);
    mind.acts = n + 1;
    mind.act = { kind, from: now, until: now + ACT_MS[kind], next: now + 700, beats: kind === "stars" ? 6 : kind === "cross" ? 3 : kind === "refuge" ? 2 : 0, left: kind === "shell" ? SHELL_BLOWS : m.hp };
    r.b.coming = r.b.coming.filter((c) => c.kind !== "trick" || c.uid !== uid);
    const [name, how] = ACT_WORDS[kind][env.lang];
    shout(`${name}!`);
    r.tell({ kind: "log", tone: "combat", text: `${pt ? MONSTERS[m.templateId].namePt : MONSTERS[m.templateId].name}: ${name}. ${how}.` });
    r.tell({ kind: "burst", x: m.x, y: m.y, element: "energy", color: "#ffb03a", size: 2 });
    if (kind === "brood") for (let i = 0; i < 3; i += 1) {
      const spot = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]].map(([dx, dy]) => ({ x: m.x + dx, y: m.y + dy })).find((t) => r.free(t.x, t.y));
      if (!spot) break;
      const maxHp = Math.max(8, Math.round(m.maxHp * 0.045));
      const templateId = servantOf(m.templateId);
      r.s.monsters = [...r.s.monsters, { uid: `${uid}~${r.b.nextId++}`, templateId, ...spot, hp: maxHp, maxHp }];
      r.tell({ kind: "burst", ...spot, element: "death", color: "#b070ff", size: 2 });
      r.rouse(r.s.monsters[r.s.monsters.length - 1], true);
    }
    return true;
  }
  switch (act.kind) {
    case "open":
      if (act.until <= now) over(800);
      return true;
    case "shell":
      if (act.left <= 0) { yields(4000, pt ? "Quebrou!" : "Broken!"); return true; }
      if (act.until <= now) { quake(1.7, 900); over(2500); return true; }
      // It goes on fighting inside its crust, only without its tricks.
      mind.trick = now + 1500;
      return false;
    case "chant":
      if (r.ails(uid, "stun") || r.ails(uid, "blind") || m.hp <= act.left - m.maxHp * CHANT_SHARE) { yields(3000, pt ? "Interrompido!" : "Interrupted!"); return true; }
      if (act.next <= now) { act.next = now + 700; r.tell({ kind: "ground", shape: "around", x: m.x, y: m.y, reach: 1.2, angle: 0, color: "#c08aff", ms: 650, foe: true }); }
      if (act.until <= now) { quake(2.2, 700); over(2500); }
      return true;
    case "brood":
      if (r.brood(uid) === 0) { yields(3000, pt ? "Sozinho!" : "Alone!"); return true; }
      if (act.until <= now) { over(); return true; }
      return true;
    case "refuge":
      if (act.beats > 0 && act.next <= now) {
        const spots = Array.from({ length: 11 * 9 }, (_, i) => ({ x: r.p.x - 5 + (i % 11), y: r.p.y - 4 + Math.floor(i / 11) }))
          .filter((t) => { const d = far(t, r.p); return d >= 2 && d <= 5 && far(t, m) > 1.6 && isWalkable(TILE_GRID[t.y]?.[t.x]) && !stairsAt(t.x, t.y) && inSight(t.x, t.y, r.p.x, r.p.y) && sees(r.p.x, r.p.y, t.x, t.y); });
        const one = spots[Math.floor(env.random() * spots.length)];
        // Nowhere to run to: it does not come.
        if (!one) { over(); return true; }
        const others = spots.filter((t) => far(t, one) >= 4);
        const two = others[Math.floor(env.random() * others.length)];
        quake(2.4, 2500, [one, ...(two ? [two] : [])].map((t) => ({ ...t, reach: 1.2 })));
        act.beats -= 1;
        act.next = now + 2750;
      }
      if (act.until <= now) over(1000);
      return true;
    case "cross":
      if (act.beats > 0 && act.next <= now) {
        const turn = act.beats % 2 ? 0 : Math.PI / 4;
        for (let i = 0; i < 4; i += 1) {
          const angle = turn + (i * Math.PI) / 2;
          const trick: Trick = { shape: "line", reach: 8, power: 1.5, magic: true };
          r.tell({ kind: "ground", shape: "line", x: m.x, y: m.y, reach: 8, angle, color: "#ff3a24", ms: 1100, foe: true });
          r.after(1100, { kind: "trick", uid, trick, x: m.x, y: m.y, angle });
        }
        act.beats -= 1;
        act.next = now + 1250;
      }
      if (act.until <= now) over(1000);
      return true;
    case "stars":
      if (act.beats > 0 && act.next <= now) {
        const trick: Trick = { shape: "rain", reach: 1.3, power: 1.2, magic: true };
        r.tell({ kind: "ground", shape: "around", x: r.p.x, y: r.p.y, reach: 1.3, angle: 0, color: "#ff3a24", ms: 850, foe: true });
        r.after(850, { kind: "trick", uid, trick, x: r.p.x, y: r.p.y, angle: 0 });
        act.beats -= 1;
        act.next = now + 720;
      }
      if (act.until <= now) over(1000);
      return true;
  }
}

/** Monsters of high levels are quick as well, or nobody of that level would ever be caught. */
const hurry = (level: number): number => 1 - Math.min(0.42, (level - 1) * 0.0145);
const SERVANTS: [number, string][] = [[24, "ash_hound"], [17, "cinder_bones"], [11, "skeleton"], [6, "goblin"], [0, "rat"]];
/** Who comes when a monster calls: in the realms, the humblest beast of the same one. */
/** Past thirty the grades of the dungeons weigh as the realms do. */
const hideAt = (monster: MapMonster): number => { const level = levelOf(monster); return level > 30 ? level : MONSTERS[monster.templateId].level; };
const servantOf = (templateId: string): string => { const { level, zone } = MONSTERS[templateId]; return realmOfZone(zone)?.beasts[0].id ?? SERVANTS.find(([from]) => level >= from)![1]; };
/** One monster, by its own clock. */
function live(r: Round, uid: string): void {
  const { b, now, env } = r;
  const mind = b.foes[uid];
  const m = r.get(uid);
  if (!mind) return;
  if (!m || m.hp <= 0) { delete b.foes[uid]; return; }
  if (mind.dot) { if (mind.dot.next <= now) { const { each, element = "earth" } = mind.dot; mind.dot.next += 1000; const before = b.foes[uid]?.mad; const bled = r.harm(uid, each * r.contagion, element, true, true); if (bled > 0) r.gulp((bled * perkSum(r.p, "seep")) / 100); if (!r.get(uid)) return; mind.mad = before ?? mind.mad; } if (mind.dot && mind.dot.until <= now) mind.dot = undefined; }
  const tpl = MONSTERS[m.templateId];
  const nature = natureOf(m.templateId);
  const boss = tpl.boss === true;
  const bait = mind.bait && mind.bait.until > now ? b.pets.find((pet) => pet.id === mind.bait!.id) : undefined;
  const goal: Spot = bait ?? r.p;
  const apart = far(m, goal);
  // Out of sight for a while, or behind the walls of a city: it gives up and walks home.
  if (isCityZone(r.p.x, r.p.y) || !inSight(m.x, m.y, r.p.x, r.p.y) || (mind.mad <= now && apart > nature.sight + 2)) {
    if (mind.mad <= now || isCityZone(r.p.x, r.p.y)) { delete b.foes[uid]; if (r.s.activeMonsterUid === uid) r.s.activeMonsterUid = null; if (uid.includes("~")) r.s.monsters = r.s.monsters.filter((entry) => entry.uid !== uid); }
    return;
  }
  // Around one person there is no room for everybody to swing at once.
  const crowd = 1 + 0.3 * Math.min(5, Object.keys(b.foes).length - 1);
  if (apart < 7) mind.mad = Math.max(mind.mad, now + 3000);
  // They know somebody is there, and look in the wrong places. A boss finds its bearings much sooner.
  const lost = !bait && (b.buffs.unseen ?? 0) - (boss ? BOSS_LOST : 0) > now;
  if (!lost && boss && !uid.includes("~") && perform(r, uid, m, mind)) return;
  if (env.others?.(uid) || r.ails(uid, "stun")) return;
  const pace = nature.pace * ((mind.taunt ?? 0) > now ? 0.75 : 1) * hurry(levelOf(m)) * (r.ails(uid, "slow") ? 1.8 : 1) * (nature.has("rage") && m.hp < m.maxHp * 0.4 ? 0.8 : 1) * (hasRule(r.p, "haste") ? 0.75 : 1);
  const fire = b.zones.length > 0 ? barred(r, m) : [];
  const burning = (t: Spot) => fire.some((o) => o.x === t.x && o.y === t.y);
  const step = (to: { x: number; y: number }): boolean => {
    if (burning(to) || r.ails(uid, "root") || mind.step > now || (to.x === m.x && to.y === m.y) || !r.free(to.x, to.y, uid) || isCityZone(to.x, to.y)) return false;
    mind.step = now + pace;
    r.set(uid, { x: to.x, y: to.y });
    return true;
  };
  /** Walking backwards is slow work, so whoever keeps away can still be caught. */
  function retreat(): void { if (mind.step > now) return; drift((t) => far(t, goal)); if (mind.step > now) mind.step = now + pace * 2.1; }
  /** The free tile beside it that suits best. */
  const drift = (score: (t: Spot) => number) => { if (mind.step > now) return; const best = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => ({ x: m.x + dx, y: m.y + dy })).filter((t) => r.free(t.x, t.y, uid) && !burning(t) && !isCityZone(t.x, t.y)).sort((s, t) => score(t) - score(s))[0]; if (best) step(best); };
  const approach = () => { if (mind.step > now) return; const next = stepMonsterToward(m, goal, fire.length > 0 ? [...r.s.monsters, ...fire.map((t, i) => ({ ...m, uid: `wall${i}`, ...t }))] : r.s.monsters); if (!step(next)) { mind.step = now + 200; drift((t) => -far(t, goal)); } };

  const called = (mind.taunt ?? 0) > now;
  if (lost) { if (mind.step <= now) { drift(() => env.random()); mind.step = now + pace * 2.5; } return; }
  if (r.ails(uid, "fear") && !called) return drift((t) => far(t, r.p));
  if (nature.has("skittish") && !called && !mind.fled && m.hp < m.maxHp * 0.3) { mind.fled = true; mind.fear = now + 2600; return; }
  if (nature.has("volatile") && !mind.fuse && m.hp < m.maxHp * 0.25) {
    mind.fuse = true;
    mind.stun = 0;
    const trick: Trick = { shape: "around", reach: 2.4, power: 3, boom: true, does: "burn" };
    r.tell({ kind: "ground", shape: "around", x: m.x, y: m.y, reach: trick.reach, angle: 0, color: "#ff3a24", ms: 1600, foe: true });
    r.after(1600, { kind: "trick", uid, trick, x: m.x, y: m.y, angle: 0 });
    mind.root = now + 1600;
    mind.trick = Infinity;
    return;
  }
  if (b.coming.some((c) => c.kind === "trick" && c.uid === uid)) return;

  if (mind.trick <= now) {
    const pauses = (boss ? 3800 : 6500) + env.random() * 2500;
    if (nature.has("mend") && m.hp < m.maxHp * 0.6 && env.random() < 0.6) { /* A great one that healed like the small ones could never be brought down by a slow hand. */ const got = Math.round(m.maxHp * (boss ? 0.045 : 0.08)); r.set(uid, { hp: Math.min(m.maxHp, m.hp + got) }); r.number(m, got, "#6fe08a", "heal"); mind.trick = now + pauses; return; }
    if (nature.has("tend")) { const hurt = r.around(m, 6).find((kin) => kin.uid !== uid && kin.hp < kin.maxHp * 0.8); if (hurt) { const got = Math.round(hurt.maxHp * 0.12); r.set(hurt.uid, { hp: Math.min(hurt.maxHp, hurt.hp + got) }); r.number(hurt, got, "#6fe08a", "heal"); mind.trick = now + pauses; return; } }
    if (nature.has("summon") && (mind.called ?? 0) < (boss ? 4 : 2) && r.s.monsters.filter((o) => o.uid.startsWith(`${uid}~`)).length < 2) {
      const spot = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1]].map(([dx, dy]) => ({ x: m.x + dx, y: m.y + dy })).find((t) => r.free(t.x, t.y));
      if (spot) {
        mind.called = (mind.called ?? 0) + 1;
        const templateId = servantOf(m.templateId);
        const maxHp = Math.round(m.maxHp * 0.12);
        r.s.monsters = [...r.s.monsters, { uid: `${uid}~${b.nextId++}`, templateId, ...spot, hp: maxHp, maxHp }];
        r.tell({ kind: "burst", ...spot, element: "death", color: "#b070ff", size: 2 });
        r.rouse(r.s.monsters[r.s.monsters.length - 1], true);
        mind.trick = now + pauses;
        return;
      }
    }
    if (nature.has("guard") && !r.ails(uid, "guard") && env.random() < 0.45) { mind.guard = now + 2600; r.number(m, "⛨", "#cfe0ff"); mind.trick = now + pauses; return; }
    if (nature.has("blink") && apart > 2.2 && apart < 8) { const spot = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => ({ x: goal.x + dx, y: goal.y + dy })).find((t) => r.free(t.x, t.y, uid)); if (spot) { r.tell({ kind: "burst", x: m.x, y: m.y, element: "death", color: "#8a6fd0", size: 1 }); r.set(uid, spot); r.tell({ kind: "burst", ...spot, element: "death", color: "#8a6fd0", size: 1 }); mind.blow = now + 500; mind.trick = now + pauses; return; } }
    const usable = nature.tricks.filter((t) => (t.shape === "around" ? apart <= t.reach + 0.5 : t.dash ? apart > 1.6 && apart <= t.reach + 1 : apart <= (t.shape === "rain" ? 7 : t.reach)) && sees(m.x, m.y, goal.x, goal.y));
    const trick = usable[Math.floor(env.random() * usable.length)];
    if (trick) {
      const angle = angleOf(m, goal);
      const at = trick.shape === "rain" ? { x: goal.x, y: goal.y } : { x: m.x, y: m.y };
      const ms = trick.shape === "rain" ? 1000 : boss ? 1050 : 850;
      r.tell({ kind: "ground", shape: trick.shape === "rain" ? "around" : trick.shape, ...at, reach: trick.reach, angle, color: "#ff3a24", ms, foe: true });
      r.after(ms, { kind: "trick", uid, trick, ...at, angle });
      mind.trick = now + pauses;
      return;
    }
    mind.trick = now + 600;
  }

  const next = chebyshev(m.x, m.y, goal.x, goal.y) <= 1;
  const strike = (): boolean => {
    if (mind.blow > now) return false;
    mind.blow = now + TURN * crowd * (r.ails(uid, "slow") ? 1.4 : 1) * (hasRule(r.p, "haste") ? 0.8 : 1);
    r.tell({ kind: "bolt", from: { x: m.x, y: m.y }, to: { x: goal.x, y: goal.y }, element: "physical", color: "", ms: 0 });
    if (bait) hurtPet(r, bait, BITE * fierceAt(levelOf(m)), uid); else r.wound(uid, TURN / nature.every);
    return true;
  };
  switch (called ? "called" : nature.temper) {
    case "archer":
      if (apart < 2.6 && !r.ails(uid, "root")) retreat();
      else if (apart > 5.5 || !sees(m.x, m.y, goal.x, goal.y)) approach();
      if (mind.blow <= now && apart <= 6.5 && sees(m.x, m.y, goal.x, goal.y)) {
        mind.blow = now + TURN * crowd;
        const element = nature.has("caster") ? (tpl.magic?.element ?? "energy") : "physical";
        r.tell({ kind: "bolt", from: { x: m.x, y: m.y }, to: { x: goal.x, y: goal.y }, element, color: COLORS[element], ms: 90 + apart * 40 });
        if (bait) hurtPet(r, bait, BITE * 0.7 * fierceAt(levelOf(m)), uid); else r.wound(uid, (0.75 / 1.15) * (TURN / nature.every), nature.has("caster") ? { shape: "line", reach: 7, power: 1, magic: true } : undefined);
      }
      return;
    case "raider":
      if (mind.blow > now + 400) return apart < 2.4 ? retreat() : undefined;
      if (next) strike(); else approach();
      return;
    case "hunter":
      if (next) { if (!strike() && env.random() < 0.05) drift((t) => (chebyshev(t.x, t.y, goal.x, goal.y) <= 1 ? 1 : 0)); return; }
      // The second one of the pack comes from the other side.
      if (apart < 4 && Object.keys(b.foes).some((id) => id < uid && r.get(id)?.templateId === m.templateId)) { const turn = angleOf(goal, m) + (uid.length % 2 ? 0.9 : -0.9); return drift((t) => -far(t, { x: goal.x + Math.sin(turn) * 1.2, y: goal.y + Math.cos(turn) * 1.2 })); }
      return approach();
    case "flitter":
      if (next && strike()) return;
      if (apart > 3.5) return approach();
      return drift(() => env.random() - (0.25 * apart));
    default:
      if (next) strike(); else approach();
  }
}
export const farBetween = far;
