import type { ItemDef, Lang, MasteryId, PerkKind, PlayerState, WeaponFamily } from "../types";

/**
 * Masteries: every kind of gear is learned by fighting with it. Each has three milestones, and at
 * each one the player picks one of two gifts. A gift only works while that gear is worn, and the
 * choice can be changed at any time outside a fight. The levels in between add a little on their own (`EDGE`).
 */
export interface Perk { kind: PerkKind; value: number }
export interface MasteryDef { id: MasteryId; pt: string; en: string; item: string; perks: [[Perk, Perk], [Perk, Perk], [Perk, Perk]] }

export const MILESTONES = [5, 15, 25] as const;
export const MAX_MASTERY = 30;
/** Every level is worth something by itself: a weapon hits harder, what is worn holds back a little more. In percent. */
export const EDGE = { strike: 0.4, guard: 0.15 } as const;
export const edgeOf = (id: MasteryId): { kind: "strike" | "guard"; each: number } => (id === "plate" || id === "leather" || id === "cloth" || id === "shield" ? { kind: "guard", each: EDGE.guard } : { kind: "strike", each: EDGE.strike });

const perk = (kind: PerkKind, value: number): Perk => ({ kind, value });
export const MASTERIES: MasteryDef[] = [
  { id: "sword", pt: "Espadas", en: "Swords", item: "ancient_sword", perks: [[perk("basic", 5), perk("spell", 4)], [perk("leech", 3), perk("mana", 1)], [perk("basic", 7), perk("spell", 6)]] },
  { id: "axe", pt: "Machados", en: "Axes", item: "ancient_axe", perks: [[perk("basic", 6), perk("spell", 3)], [perk("leech", 3), perk("basic", 4)], [perk("spell", 6), perk("leech", 3)]] },
  { id: "club", pt: "Clavas", en: "Clubs", item: "ancient_mace", perks: [[perk("stun", 3), perk("basic", 5)], [perk("guard", 4), perk("mana", 1)], [perk("stun", 5), perk("spell", 6)]] },
  { id: "bow", pt: "Arcos", en: "Bows", item: "ancient_bow", perks: [[perk("basic", 5), perk("spell", 4)], [perk("mana", 1), perk("basic", 4)], [perk("spell", 6), perk("basic", 6)]] },
  { id: "spear", pt: "Lanças", en: "Spears", item: "ancient_spear", perks: [[perk("basic", 6), perk("guard", 3)], [perk("leech", 3), perk("mana", 1)], [perk("basic", 7), perk("spell", 6)]] },
  { id: "dagger", pt: "Adagas", en: "Daggers", item: "ancient_dagger", perks: [[perk("leech", 2), perk("spell", 4)], [perk("basic", 4), perk("mana", 1)], [perk("spell", 6), perk("leech", 3)]] },
  { id: "wand", pt: "Varinhas", en: "Wands", item: "ancient_wand", perks: [[perk("spell", 4), perk("mana", 1)], [perk("regen", 1), perk("spell", 4)], [perk("spell", 6), perk("mana", 2)]] },
  { id: "rod", pt: "Cajados", en: "Rods", item: "ancient_rod", perks: [[perk("heal", 2), perk("spell", 4)], [perk("mana", 1), perk("regen", 1)], [perk("heal", 5), perk("spell", 6)]] },
  { id: "plate", pt: "Placa", en: "Plate", item: "ancient_armor", perks: [[perk("guard", 3), perk("regen", 1)], [perk("guard", 4), perk("leech", 2)], [perk("guard", 5), perk("basic", 5)]] },
  { id: "leather", pt: "Couro", en: "Leather", item: "ancient_coat", perks: [[perk("basic", 3), perk("regen", 1)], [perk("guard", 3), perk("spell", 4)], [perk("basic", 5), perk("guard", 4)]] },
  { id: "cloth", pt: "Tecido", en: "Cloth", item: "ancient_robe", perks: [[perk("mana", 1), perk("regen", 1)], [perk("spell", 4), perk("heal", 3)], [perk("guard", 5), perk("mana", 2)]] },
  { id: "shield", pt: "Escudos", en: "Shields", item: "lord_shield", perks: [[perk("guard", 3), perk("thorns", 2)], [perk("regen", 1), perk("guard", 4)], [perk("thorns", 4), perk("guard", 5)]] },
];
export const masteryById = (id: MasteryId): MasteryDef => MASTERIES.find((entry) => entry.id === id)!;

const TEXT: Record<PerkKind, (value: number) => Record<Lang, string>> = {
  basic: (n) => ({ pt: `Ataques básicos +${n}%`, en: `Basic attacks +${n}%` }),
  spell: (n) => ({ pt: `Dano das magias +${n}%`, en: `Spell damage +${n}%` }),
  leech: (n) => ({ pt: `${n}% do dano vira vida`, en: `${n}% of damage returns as health` }),
  mana: (n) => ({ pt: `+${n} de mana a cada 2 segundos`, en: `+${n} mana every 2 seconds` }),
  guard: (n) => ({ pt: `Recebe ${n}% menos dano`, en: `Takes ${n}% less damage` }),
  regen: (n) => ({ pt: `Cura ${n}% da vida a cada 10 segundos de luta`, en: `Heals ${n}% of health every 10 seconds of a fight` }),
  heal: (n) => ({ pt: `Curas +${n}`, en: `Heals +${n}` }),
  stun: (n) => ({ pt: `Atordoar +${n}%`, en: `Stun +${n}%` }),
  thorns: (n) => ({ pt: `Espinhos +${n}`, en: `Thorns +${n}` }),
};
export const perkText = (entry: Perk, lang: Lang): string => TEXT[entry.kind](entry.value)[lang];

export const masteryXpFor = (level: number): number => Math.round(60 * 1.24 ** (level - 1));

export function masteryOf(player: PlayerState, id: MasteryId): { level: number; xp: number; next: number } {
  let xp = player.progress?.mastery?.[id] ?? 0;
  let level = 1;
  while (level < MAX_MASTERY && xp >= masteryXpFor(level)) xp -= masteryXpFor(level++);
  return level === MAX_MASTERY ? { level, xp: 0, next: 0 } : { level, xp, next: masteryXpFor(level) };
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
  const { weapon, shield } = player.equipment ?? {};
  const pieces = piecesOn(player);
  const style = MAKES.find((make) => pieces[make] >= STYLE_PIECES);
  return [...(weapon?.weaponFamily ? [weapon.weaponFamily as WeaponFamily] : []), ...(style ? [style] : []), ...(shield && player.branch === "guardian" ? (["shield"] as const) : [])];
}

/** The gift taken at a milestone, or null while it is out of reach or still to be chosen. */
export function chosenPerk(player: PlayerState, id: MasteryId, tier: number): 0 | 1 | null {
  const pick = player.progress?.perks?.[`${id}:${tier}`];
  return pick !== undefined && masteryOf(player, id).level >= MILESTONES[tier] ? (pick === 1 ? 1 : 0) : null;
}

export function perkSum(player: PlayerState, kind: PerkKind): number {
  if (!player.progress) return 0;
  let sum = 0;
  for (const id of wornMasteries(player)) {
    const edge = edgeOf(id);
    if (edge.kind === "guard" ? kind === "guard" : kind === "basic" || kind === "spell") sum += (masteryOf(player, id).level - 1) * edge.each;
    masteryById(id).perks.forEach((pair, tier) => {
      const pick = chosenPerk(player, id, tier);
      if (pick !== null && pair[pick].kind === kind) sum += pair[pick].value;
    });
  }
  return Math.round(sum * 100) / 100;
}

/** Gifts that are open and still to be picked, worn or not. */
export function openPerks(player: PlayerState): number {
  return MASTERIES.reduce((sum, { id }) => {
    const { level } = masteryOf(player, id);
    return sum + MILESTONES.filter((needs, tier) => level >= needs && chosenPerk(player, id, tier) === null).length;
  }, 0);
}

export function choosePerk(player: PlayerState, id: MasteryId, tier: number, pick: 0 | 1, fighting: boolean, lang: Lang): { ok: boolean; player: PlayerState; message: string } {
  const pt = lang === "pt";
  const def = MASTERIES.find((entry) => entry.id === id);
  const no = (ptText: string, enText: string) => ({ ok: false, player, message: pt ? `REGRA BLOQUEADA: ${ptText}` : `RULE BLOCKED: ${enText}` });
  if (!def || !def.perks[tier]) return no("Essa maestria não existe.", "There is no such mastery.");
  if (fighting) return no("Termine a luta antes de mudar a maestria.", "Finish the fight before changing a mastery.");
  if (masteryOf(player, id).level < MILESTONES[tier]) return no(`${def.pt} precisa chegar ao nível ${MILESTONES[tier]}.`, `${def.en} must reach level ${MILESTONES[tier]}.`);
  const next = { ...player, progress: { ...player.progress, perks: { ...player.progress.perks, [`${id}:${tier}`]: pick } } };
  return { ok: true, player: next, message: `${def[lang]}: ${perkText(def.perks[tier][pick], lang)}.` };
}

/** What a victory teaches: the weapon in full, the shield half, and each piece worn a sixth, up to half. */
export function lessons(player: PlayerState, xp: number): { id: MasteryId; gained: number }[] {
  const pieces = piecesOn(player);
  const { weapon, shield } = player.equipment ?? {};
  return [
    ...(weapon?.weaponFamily ? [{ id: weapon.weaponFamily as MasteryId, gained: xp }] : []),
    ...MAKES.filter((make) => pieces[make] > 0).map((make) => ({ id: make as MasteryId, gained: Math.max(1, Math.round((xp / 2) * Math.min(1, pieces[make] / STYLE_PIECES))) })),
    ...(shield && player.branch === "guardian" ? [{ id: "shield" as const, gained: Math.round(xp / 2) }] : []),
  ];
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
    lines.push(lang === "pt" ? `Maestria de ${def.pt}: nível ${level}!${opened ? " Escolha um bônus no quadro de maestrias." : ""}` : `${def.en} mastery: level ${level}!${opened ? " Pick a gift on the mastery board." : ""}`);
  }
  return { player: next, lines };
}

export function sanitizeMastery(source: { mastery?: unknown; perks?: unknown }): { mastery?: Partial<Record<MasteryId, number>>; perks?: Record<string, number> } {
  const mastery: Partial<Record<MasteryId, number>> = {};
  const perks: Record<string, number> = {};
  const [xp, picks] = [source.mastery, source.perks].map((raw) => (raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {}));
  for (const { id } of MASTERIES) {
    const value = Math.max(0, Math.min(10_000_000, Math.floor(Number(xp[id]) || 0)));
    if (value > 0) mastery[id] = value;
    MILESTONES.forEach((_, tier) => { const pick = picks[`${id}:${tier}`]; if (pick === 0 || pick === 1) perks[`${id}:${tier}`] = pick; });
  }
  return { ...(Object.keys(mastery).length > 0 ? { mastery } : {}), ...(Object.keys(perks).length > 0 ? { perks } : {}) };
}
