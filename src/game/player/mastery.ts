import { armInHand } from "../combat/shieldArm";
import { treasureWorth } from "../adventure/grades";
import { traitSum } from "./traits";
import { familiesOf, greenPerk, standing, trailIn, trailName } from "./calling";
import { wingPerk } from "./wings";
import { pieceSum, trainPieces } from "./pieces";
import { awakeSum } from "./awaken";
import { MASTERS, TALENTS, type Pair } from "./talents";
import { STYLES } from "../battle/arts";
import { BRANCHES } from "../content/branches";
import { RING_OF, SIGNATURES } from "../content/signatures";
import type { BranchId, ItemDef, Lang, MasteryId, Perk, PerkKind, PlayerState, WeaponFamily } from "../types";

/**
 * Masteries: every kind of gear is learned by fighting with it. Each has four milestones, and at
 * each one the player picks one of two gifts, which belong to the trail of spells (talents.ts). A gift
 * only works while that gear is worn, and the choice can be changed at any time outside a fight. The levels in between add a little on their own (`EDGE`).
 */
export interface MasteryDef { id: MasteryId; pt: string; en: string; item: string; /** Only the shield has gifts of its own. */ perks?: [Pair, Pair, Pair, Pair] }

export const MILESTONES = [5, 15, 25, 50] as const;
/** From these levels on, both gifts of the first, second and third milestone work together. */
export const BOTH = [40, 60, 80] as const;
/** The end of the road: the gift of level 50 is worth half as much again. */
export const MAX_MASTERY = 100;
export const LEGEND = 1.5;
/** Up to here a level counts in full, and from here on by half. */
export const FULL_EDGE = 30;
/** Every level is worth something by itself: a weapon hits harder, what is worn holds back a little more. In percent. */
export const EDGE = { strike: 0.4, guard: 0.15 } as const;
export const edgeOf = (id: MasteryId): { kind: "strike" | "guard"; each: number } => (id === "plate" || id === "leather" || id === "cloth" || id === "shield" ? { kind: "guard", each: EDGE.guard } : { kind: "strike", each: EDGE.strike });

/** What the levels gained so far add up to, in percent. */
export const edgeSum = (id: MasteryId, level: number): number => edgeOf(id).each * (Math.min(level, FULL_EDGE) - 1 + Math.max(0, level - FULL_EDGE) / 2);

const perk = (kind: PerkKind, value: number): Perk => ({ kind, value });
export const MASTERIES: MasteryDef[] = [
  { id: "sword", pt: "Espadas", en: "Swords", item: "ancient_sword" },
  { id: "axe", pt: "Machados", en: "Axes", item: "ancient_axe" },
  { id: "club", pt: "Clavas", en: "Clubs", item: "ancient_mace" },
  { id: "bow", pt: "Arcos", en: "Bows", item: "ancient_bow" },
  { id: "spear", pt: "Lanças", en: "Spears", item: "ancient_spear" },
  { id: "dagger", pt: "Adagas", en: "Daggers", item: "ancient_dagger" },
  { id: "wand", pt: "Varinhas", en: "Wands", item: "ancient_wand" },
  { id: "rod", pt: "Cajados", en: "Rods", item: "ancient_rod" },
  { id: "plate", pt: "Placa", en: "Plate", item: "ancient_armor" },
  { id: "leather", pt: "Couro", en: "Leather", item: "ancient_coat" },
  { id: "cloth", pt: "Tecido", en: "Cloth", item: "ancient_robe" },
  { id: "shield", pt: "Escudos", en: "Shields", item: "lord_shield", perks: [[perk("guard", 3), perk("thorns", 2)], [perk("regen", 1), perk("guard", 4)], [perk("thorns", 4), perk("guard", 5)], [perk("ward", 15), perk("block", 4)]] },
];
export const masteryById = (id: MasteryId): MasteryDef => MASTERIES.find((entry) => entry.id === id)!;

export const trailIndex = trailIn;
const isBody = (id: MasteryId) => id === "plate" || id === "leather" || id === "cloth";
/** The four pairs a mastery offers this character. */
export function perksOf(player: PlayerState, id: MasteryId): [Pair, Pair, Pair, Pair] {
  const own = masteryById(id).perks;
  if (own) return own;
  const talents = TALENTS[player.branch][trailIndex(player)];
  const masters = MASTERS[player.branch](trailIndex(player));
  return isBody(id) ? [...talents.body, masters.body] : [...talents.weapon, masters.weapon];
}
/** Every trail remembers its own choices, whatever the weapon in the hand. */
const keyOf = (player: PlayerState, id: MasteryId, tier: number): string => (id === "shield" ? `shield:${tier}` : `${trailIndex(player)}${isBody(id) ? "b" : "w"}:${tier}`);

/** The kinds of gear this calling can wear: nobody is shown the road of a weapon they cannot lift. */
const ARMS: Record<BranchId, MasteryId[]> = {
  guardian: ["club", "plate", "shield"], berserker: ["sword", "axe", "club", "leather"], elemental: ["wand", "cloth", "leather"], curse: ["wand", "cloth"],
  classic: ["rod", "cloth"], naturalist: ["rod", "cloth"], assassin: ["dagger", "bow", "spear", "leather"], hunter: ["bow", "spear", "leather"],
};
export const masteriesFor = (branch: BranchId): MasteryId[] => ARMS[branch];
export const isArm = (id: MasteryId): id is WeaponFamily => !isBody(id) && id !== "shield";
/** The weapon that stands for the trail in use: the one in the hand, or else the first the trail takes. */
export function armOfTrail(player: PlayerState): WeaponFamily {
  const mine = familiesOf(player.branch, trailIn(player));
  return mine.find((id) => id === player.equipment?.weapon?.weaponFamily) ?? mine[0];
}
/** The roads this character walks now: the trail, whatever it holds, and what is worn. */
export const roadsOf = (player: PlayerState): MasteryId[] => (player.progress?.callings ? [armOfTrail(player), ...ARMS[player.branch].filter((id) => !isArm(id))] : ARMS[player.branch]);
export const masteryName = (player: PlayerState, id: MasteryId, lang: Lang): string => (isArm(id) && player.progress?.callings ? trailName(player, lang) : masteryById(id)[lang]);

const TEXT: Record<PerkKind, (value: number) => Record<Lang, string>> = {
  basic: (n) => ({ pt: `Ataques básicos +${n}%`, en: `Basic attacks +${n}%` }),
  spell: (n) => ({ pt: `Dano das magias +${n}%`, en: `Spell damage +${n}%` }),
  leech: (n) => ({ pt: `${n}% do dano vira vida`, en: `${n}% of damage returns as health` }),
  mana: (n) => ({ pt: `+${n} de mana a cada 2 segundos`, en: `+${n} mana every 2 seconds` }),
  guard: (n) => ({ pt: `Recebe ${n}% menos dano`, en: `Takes ${n}% less damage` }),
  regen: (n) => ({ pt: `Cura ${n}% da vida a cada 10 segundos de luta`, en: `Heals ${n}% of health every 10 seconds of a fight` }),
  heal: (n) => ({ pt: `Curas +${n}%`, en: `Heals +${n}%` }),
  stun: (n) => ({ pt: `Atordoar +${n}%`, en: `Stun +${n}%` }),
  dot: (n) => ({ pt: `Veneno, sangue e fogo +${n}%`, en: `Poison, blood and fire +${n}%` }),
  area: (n) => ({ pt: `Magias de área +${n}%`, en: `Area spells +${n}%` }),
  single: (n) => ({ pt: `Magias em um alvo +${n}%`, en: `Single-target spells +${n}%` }),
  pet: (n) => ({ pt: `Seus aliados batem ${n}% mais forte`, en: `Your allies hit ${n}% harder` }),
  stay: (n) => ({ pt: `Seus aliados têm ${n}% mais vida`, en: `Your allies have ${n}% more health` }),
  bless: (n) => ({ pt: `Bênçãos, proteções e formas duram +${n}%`, en: `Blessings, guards and forms last +${n}%` }),
  aid: (n) => ({ pt: `Curas em amigos +${n}%`, en: `Heals on friends +${n}%` }),
  hold: (n) => ({ pt: `Prender, atrasar e atordoar duram +${n}%`, en: `Roots, slows and stuns last +${n}%` }),
  quick: (n) => ({ pt: `Espera das magias -${n}%`, en: `Waits of spells -${n}%` }),
  fury: (n) => ({ pt: `Com menos de 40% da vida, dano +${n}%`, en: `Below 40% health, damage +${n}%` }),
  hunt: (n) => ({ pt: `Contra quem tem menos de 35% da vida, dano +${n}%`, en: `Against foes below 35% health, damage +${n}%` }),
  speed: (n) => ({ pt: `Ataca ${n}% mais rápido`, en: `Strikes ${n}% faster` }),
  crit: (n) => ({ pt: `Chance de crítico +${n}%`, en: `Critical chance +${n}%` }),
  reach: (n) => ({ pt: `Alcance dos tiros +${n}`, en: `Reach of shots +${n}` }),
  pace: (n) => ({ pt: `Anda ${n}% mais rápido`, en: `Walks ${n}% faster` }),
  block: (n) => ({ pt: `Bloqueia +${n}% dos golpes com o escudo`, en: `Blocks +${n}% of blows with the shield` }),
  form: (n) => ({ pt: `Transformado em fera, dano +${n}%`, en: `In the shape of a beast, damage +${n}%` }),
  echo: (n) => ({ pt: `${n}% de chance de a magia sair sem espera e sem mana`, en: `${n}% chance that a spell costs no wait and no mana` }),
  ward: (n) => ({ pt: `Abaixo de 30% da vida, cura ${n}% na hora, uma vez por minuto`, en: `Below 30% health, heals ${n}% at once, once a minute` }),
  thorns: (n) => ({ pt: `Espinhos +${n}`, en: `Thorns +${n}` }),
  feast: (n) => ({ pt: `Cada inimigo derrotado cura ${n}% da vida`, en: `Each foe that falls heals ${n}% of health` }),
  gore: (n) => ({ pt: `Cada crítico cura ${n}% da vida`, en: `Each critical heals ${n}% of health` }),
  verse: (n) => ({ pt: `Cada magia lançada na luta cura ${n}% da vida`, en: `Each spell cast in a fight heals ${n}% of health` }),
  seep: (n) => ({ pt: `${n}% do dano de veneno, sangue e fogo vira vida`, en: `${n}% of poison, blood and fire damage returns as health` }),
  scar: (n) => ({ pt: `${n}% do dano que você sofre volta como vida em 4 segundos`, en: `${n}% of the damage you take comes back as health in 4 seconds` }),
  soak: (n) => ({ pt: `${n}% do dano que você sofre sai da mana`, en: `${n}% of the damage you take is paid in mana` }),
  stand: (n) => ({ pt: `Com menos de 40% da vida, recebe ${n}% menos dano`, en: `Below 40% health, takes ${n}% less damage` }),
  evade: (n) => ({ pt: `${n}% de chance de esquivar de um golpe`, en: `${n}% chance to dodge a blow` }),
  spur: (n) => ({ pt: `Ao derrotar um inimigo, anda ${n}% mais rápido por 5 segundos`, en: `When a foe falls, walks ${n}% faster for 5 seconds` }),
  flee: (n) => ({ pt: `Com menos de 40% da vida, anda ${n}% mais rápido`, en: `Below 40% health, walks ${n}% faster` }),
  loose: (n) => ({ pt: `O que prende ou cala você dura ${n}% menos`, en: `What holds or silences you lasts ${n}% less` }),
  flow: (n) => ({ pt: `Cada inimigo derrotado tira ${n} s da espera das magias`, en: `Each foe that falls takes ${n} s off the waits of spells` }),
  open: (n) => ({ pt: `Contra quem tem mais de 80% da vida, dano +${n}%`, en: `Against foes above 80% health, damage +${n}%` }),
  mob: (n) => ({ pt: `Lutando contra 3 ou mais, dano +${n}%`, en: `Fighting 3 or more, damage +${n}%` }),
};
export const perkText = (entry: Perk, lang: Lang): string => (lang === "pt" ? TEXT[entry.kind](entry.value).pt.replace(/(\d)\.(\d)/g, "$1,$2") : TEXT[entry.kind](entry.value).en);

export const masteryXpFor = (level: number): number => Math.round(level <= FULL_EDGE ? 60 * 1.24 ** (level - 1) : 60 * 1.24 ** (FULL_EDGE - 1) * 1.03 ** (level - FULL_EDGE));

/** What it takes in all to reach each level: this is asked many times in every blow. */
const REACHED = Array.from({ length: MAX_MASTERY }, () => 0);
for (let level = 1; level < MAX_MASTERY; level += 1) REACHED[level] = REACHED[level - 1] + masteryXpFor(level);
export function masteryOf(player: PlayerState, id: MasteryId): { level: number; xp: number; next: number } {
  // A weapon is learned with the trail that holds it (calling.ts), and means nothing to the others.
  if (player.progress?.callings && isArm(id)) return familiesOf(player.branch, trailIn(player)).includes(id) ? standing(player) : { level: 1, xp: 0, next: 1 };
  const xp = player.progress?.mastery?.[id] ?? 0;
  const { level, into } = levelForXp(xp);
  return level === MAX_MASTERY ? { level, xp: 0, next: 0 } : { level, xp: into, next: masteryXpFor(level) };
}
/** The level that so much experience makes, and how far into it. */
export function levelForXp(xp: number): { level: number; into: number } {
  let [low, high] = [0, MAX_MASTERY - 1];
  while (low < high) { const middle = (low + high + 1) >> 1; if (xp >= REACHED[middle]) low = middle; else high = middle - 1; }
  return { level: low + 1, into: xp - REACHED[low] };
}

export type Make = "plate" | "leather" | "cloth";
export const MAKES: readonly Make[] = ["plate", "leather", "cloth"];
/** Pieces of one make that turn clothes into a style: its levels and gifts work from here on. */
export const STYLE_PIECES = 3;
/** How many pieces of each make are on. The first leather suits everybody, so it carries no `make`; a crown goes with the chest under it. */
export function piecesOn(player: PlayerState): Record<Make, number> {
  const { head, armor, legs, boots } = player.equipment ?? {};
  const of = (item: ItemDef | null | undefined): Make | undefined => item?.make ?? (item?.id.startsWith("leather_") ? "leather" : undefined);
  const count: Record<Make, number> = { plate: 0, leather: 0, cloth: 0 };
  for (const make of [head ? of(head) ?? of(armor) : undefined, of(armor), of(legs), of(boots)]) if (make) count[make] += 1;
  return count;
}

/** Three pieces of one make are a style; fewer teach, but give nothing yet. */
export function wornMasteries(player: PlayerState): MasteryId[] {
  const { shield } = player.equipment ?? {};
  const weapon = armInHand(player);
  const pieces = piecesOn(player);
  const style = MAKES.find((make) => pieces[make] >= STYLE_PIECES);
  return [...(weapon?.weaponFamily ? [weapon.weaponFamily as WeaponFamily] : []), ...(style ? [style] : []), ...(shield && player.branch === "guardian" ? (["shield"] as const) : [])];
}

/** The gift taken at a milestone, or null while it is out of reach or still to be chosen. */
export function chosenPerk(player: PlayerState, id: MasteryId, tier: number): 0 | 1 | null {
  const pick = player.progress?.perks?.[keyOf(player, id, tier)];
  return pick !== undefined && masteryOf(player, id).level >= MILESTONES[tier] ? (pick === 1 ? 1 : 0) : null;
}

export function perkSum(player: PlayerState, kind: PerkKind): number {
  if (!player.progress) return 0;
  let sum = 0;
  for (const id of wornMasteries(player)) {
    const edge = edgeOf(id);
    const { level } = masteryOf(player, id);
    if (edge.kind === "guard" ? kind === "guard" : kind === "basic" || kind === "spell") sum += edgeSum(id, level);
    perksOf(player, id).forEach((pair, tier) => {
      const pick = chosenPerk(player, id, tier);
      if (tier < BOTH.length && level >= BOTH[tier]) { for (const entry of pair) if (entry.kind === kind) sum += entry.value; return; }
      if (pick !== null && pair[pick].kind === kind) sum += pair[pick].value * (tier === BOTH.length && level >= MAX_MASTERY ? LEGEND : 1);
    });
  }
  sum += traitSum(player, kind) + awakeSum(player, kind) + greenPerk(player, kind) + wingPerk(player, kind) + pieceSum(player, kind);
  for (const gift of wornGifts(player)) if (gift.kind === kind) sum += gift.value;
  return Math.round(sum * 100) / 100;
}
/** What a piece of gear gives this character besides its numbers. */
export const giftsOf = (player: PlayerState, item: ItemDef): Perk[] => item.attuned ? SIGNATURES[player.branch][trailIndex(player)].echo : grownGifts(item.gifts, treasureWorth(player, item.id));
const grownGifts = (gifts: Perk[] = [], by: number): Perk[] => (by === 1 ? gifts : gifts.map((gift) => ({ ...gift, value: Math.round(gift.value * by * 10) / 10 })));
/** The same in words, and for a ring of a trail whom it was made for. */
export function giftLines(player: PlayerState, item: ItemDef, lang: Lang): string[] {
  const made = RING_OF[item.id];
  return [...giftsOf(player, item).map((gift) => perkText(gift, lang)), ...(made ? [`${lang === "pt" ? "Feito para" : "Made for"} ${(lang === "pt" ? BRANCHES[made.branch].namePt : BRANCHES[made.branch].name)} · ${STYLES[made.branch][lang][made.trail]}`] : item.attuned ? [`${lang === "pt" ? "Segue a sua trilha" : "Follows your trail"}: ${STYLES[player.branch][lang][trailIndex(player)]}`] : [])];
}
const wornGifts = (player: PlayerState): Perk[] => [...Object.values(player.equipment ?? {}), player.equippedRing].flatMap((item) => (item ? giftsOf(player, item as ItemDef) : []));
/** For the reckoning of hunts without the player: what a fight made of many small gifts comes to, as one share of damage. */
export const strikeSum = (player: PlayerState): number => perkSum(player, "spell") + 0.35 * (["dot", "area", "single", "pet", "form", "hunt", "fury", "quick", "speed", "crit", "echo", "open", "mob"] as const).reduce((sum, kind) => sum + perkSum(player, kind), 0);

/** Gifts that are open and still to be picked, worn or not. */
export function openPerks(player: PlayerState): number {
  return roadsOf(player).reduce((sum, id) => {
    const { level } = masteryOf(player, id);
    return sum + MILESTONES.filter((needs, tier) => level >= needs && !(level >= (BOTH[tier] ?? Infinity)) && chosenPerk(player, id, tier) === null).length;
  }, 0);
}

export function choosePerk(player: PlayerState, id: MasteryId, tier: number, pick: 0 | 1, fighting: boolean, lang: Lang): { ok: boolean; player: PlayerState; message: string } {
  const pt = lang === "pt";
  const def = MASTERIES.find((entry) => entry.id === id);
  const no = (ptText: string, enText: string) => ({ ok: false, player, message: pt ? `REGRA BLOQUEADA: ${ptText}` : `RULE BLOCKED: ${enText}` });
  if (!def || !perksOf(player, id)[tier]) return no("Essa maestria não existe.", "There is no such mastery.");
  if (fighting) return no("Termine a luta antes de mudar a maestria.", "Finish the fight before changing a mastery.");
  if (masteryOf(player, id).level >= (BOTH[tier] ?? Infinity)) return no("Os dois bônus já valem juntos.", "Both gifts already work together.");
  if (masteryOf(player, id).level < MILESTONES[tier]) return no(`${def.pt} precisa chegar ao nível ${MILESTONES[tier]}.`, `${def.en} must reach level ${MILESTONES[tier]}.`);
  const next = { ...player, progress: { ...player.progress, perks: { ...player.progress.perks, [keyOf(player, id, tier)]: pick } } };
  return { ok: true, player: next, message: `${def[lang]}: ${perksOf(player, id)[tier][pick].name?.[lang] ?? ""} ${perkText(perksOf(player, id)[tier][pick], lang)}.`.replace(":  ", ": ") };
}

/** What a victory teaches: the weapon in full, the shield half, and each piece worn a sixth, up to half. */
export function lessons(player: PlayerState, xp: number): { id: MasteryId; gained: number }[] {
  const pieces = piecesOn(player);
  const { shield } = player.equipment ?? {};
  const weapon = armInHand(player);
  // A hand that has mastered one learns the others faster, up to twice as fast.
  const best = Math.max(...masteriesFor(player.branch).filter((id) => !player.progress?.callings || !isArm(id)).map((id) => masteryOf(player, id).level));
  const quick = (id: MasteryId, gained: number) => ({ id, gained: Math.round(gained * (1 + Math.min(1, Math.max(0, best - masteryOf(player, id).level) / 25))) });
  return [
    ...(weapon?.weaponFamily && !player.progress?.callings ? [{ id: weapon.weaponFamily as MasteryId, gained: xp }] : []),
    ...MAKES.filter((make) => pieces[make] > 0).map((make) => ({ id: make as MasteryId, gained: Math.max(1, Math.round((xp / 2) * Math.min(1, pieces[make] / STYLE_PIECES))) })),
    ...(shield && player.branch === "guardian" ? [{ id: "shield" as const, gained: Math.round(xp / 2) }] : []),
  ].map(({ id, gained }) => quick(id, gained));
}
export const lessonText = (player: PlayerState, xp: number, lang: Lang): string => lessons(player, xp).map(({ id, gained }) => `${masteryById(id)[lang]} +${gained}`).join(", ");

export function trainMastery(player: PlayerState, xp: number, lang: Lang): { player: PlayerState; lines: string[] } {
  const lines: string[] = [];
  let next = player;
  for (const { id, gained } of lessons(player, xp)) {
    const def = masteryById(id);
    const before = masteryOf(next, id).level;
    next = { ...next, progress: { ...next.progress, mastery: { ...next.progress.mastery, [id]: (next.progress.mastery?.[id] ?? 0) + gained } } };
    const { level } = masteryOf(next, id);
    if (level === before) continue;
    const opened = MILESTONES.some((needs) => needs > before && needs <= level);
    const both = BOTH.some((needs) => needs > before && needs <= level);
    lines.push(lang === "pt" ? `Maestria de ${def.pt}: nível ${level}!${opened ? " Escolha um bônus no quadro de maestrias." : both ? " Mais um par de bônus vale inteiro." : level >= MAX_MASTERY && before < MAX_MASTERY ? " Você é uma lenda." : ""}` : `${def.en} mastery: level ${level}!${opened ? " Pick a gift on the mastery board." : both ? " One more pair of gifts works in full." : level >= MAX_MASTERY && before < MAX_MASTERY ? " You are a legend." : ""}`);
  }
  const worn = trainPieces(next, xp, lang);
  return { player: worn.player, lines: [...lines, ...worn.lines] };
}

export function sanitizeMastery(source: { mastery?: unknown; perks?: unknown }): { mastery?: Partial<Record<MasteryId, number>>; perks?: Record<string, number> } {
  const mastery: Partial<Record<MasteryId, number>> = {};
  const perks: Record<string, number> = {};
  const [xp, picks] = [source.mastery, source.perks].map((raw) => (raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {}));
  for (const { id } of MASTERIES) {
    const value = Math.max(0, Math.min(10_000_000, Math.floor(Number(xp[id]) || 0)));
    if (value > 0) mastery[id] = value;
  }
  // Choices of before the trails had gifts of their own are left behind: they are made again, for free.
  for (const [key, pick] of Object.entries(picks)) if (/^(?:[0-2][wb]|shield):[0-3]$/.test(key) && (pick === 0 || pick === 1)) perks[key] = pick;
  return { ...(Object.keys(mastery).length > 0 ? { mastery } : {}), ...(Object.keys(perks).length > 0 ? { perks } : {}) };
}
