import type { Lang, MaterialId, PlayerState } from "../types";
import type { Art } from "./arts";

/**
 * The beasts of a Naturalist. They are most of what this calling hits with, so they do not lean on the weapon as spells
 * do: they have a strength of their own for the level, the spell that calls them makes them grow with use, and once
 * it is as high as the breed asks it lets the whole kind evolve. A new breed has another name, another coat, and keeps what the last one learned.
 */
export type Kind = "wolf" | "bear";
export type Habit = "bleed" | "slow" | "crit" | "blast" | "drink" | "lord" | "weak" | "stone" | "thorns" | "stun";
type Text = Record<Lang, string>;
export interface Breed { level: number; name: Text; habit?: Habit; tells: Text; color: string; life: number; bite: number; size: number; gold: number; materials: Partial<Record<MaterialId, number>> }
const b = (level: number, pt: string, en: string, habit: Habit | undefined, tellsPt: string, tellsEn: string, color: string, life: number, bite: number, size: number, gold = 0, materials: Breed["materials"] = {}): Breed => ({ level, name: { pt, en }, habit, tells: { pt: tellsPt, en: tellsEn }, color, life, bite, size, gold, materials });
export const BREEDS: Record<Kind, Breed[]> = {
  wolf: [
    b(1, "Lobo Cinzento", "Grey Wolf", undefined, "Morde rápido e distrai o monstro.", "Bites fast and distracts the monster.", "#b8c0cc", 1, 1, 0.95),
    b(8, "Lobo Atroz", "Dire Wolf", "bleed", "Cada mordida deixa sangrando.", "Every bite leaves a bleeding wound.", "#e07a5a", 1.3, 1.14, 1.05, 200, { hide: 10 }),
    b(18, "Lobo da Geada", "Frost Wolf", "slow", "A mordida gela: o alvo fica lento.", "The bite freezes: the target is slowed.", "#8fe0ff", 1.55, 1.27, 1.12, 1200, { hide: 20, claw: 6 }),
    b(28, "Lobo Sombrio", "Shadow Wolf", "crit", "Uma em cada quatro mordidas vale por duas.", "One bite in four counts twice.", "#b48aff", 1.8, 1.38, 1.2, 5000, { thickhide: 14, claw: 12 }),
    b(42, "Lobo de Brasa", "Ember Wolf", "blast", "A terceira mordida explode em fogo e pega todos em volta.", "The third bite bursts into fire and catches everybody around.", "#ff8a3c", 2, 1.46, 1.28, 18_000, { thickhide: 24, claw: 20 }),
    b(58, "Lobo Espectral", "Spectral Wolf", "drink", "Cada mordida devolve um pouco da sua vida.", "Every bite gives back some of your health.", "#9affe0", 2.2, 1.55, 1.36, 45_000, { thickhide: 36, claw: 32 }),
    b(78, "Fenrir", "Fenrir", "lord", "O senhor da matilha: todas as suas feras batem 15% mais.", "The lord of the pack: all your beasts hit 15% harder.", "#ffd84a", 2.5, 1.65, 1.5, 120_000, { thickhide: 60, claw: 50 }),
  ],
  bear: [
    b(1, "Urso Pardo", "Brown Bear", undefined, "Segura o monstro enquanto você luta.", "Holds the monster while you fight.", "#c89a6a", 1, 1, 0.95),
    b(12, "Urso Feroz", "Fierce Bear", "weak", "Quem ele morde bate mais fraco.", "Whoever it bites hits softer.", "#e07a4a", 1.35, 1.15, 1.03, 400, { hide: 14 }),
    b(22, "Urso Polar", "Polar Bear", "slow", "O frio dele deixa o alvo lento.", "Its cold slows the target.", "#d8f0ff", 1.65, 1.26, 1.1, 2000, { hide: 26, claw: 8 }),
    b(32, "Urso de Pedra", "Stone Bear", "stone", "Pele de rocha: sofre 30% menos.", "A hide of rock: takes 30% less.", "#a8a8b0", 1.9, 1.37, 1.17, 8000, { thickhide: 16, claw: 14 }),
    b(46, "Urso Vulcânico", "Volcanic Bear", "thorns", "Quem bate nele se queima.", "Whoever strikes it is burned.", "#ff6a2c", 2.15, 1.46, 1.24, 24_000, { thickhide: 28, claw: 24 }),
    b(62, "Urso Ancestral", "Ancient Bear", "drink", "Cada mordida devolve um pouco da sua vida.", "Every bite gives back some of your health.", "#8affa0", 2.4, 1.55, 1.3, 55_000, { thickhide: 40, claw: 36 }),
    b(80, "Ursa Maior", "Great Bear", "stun", "A terceira patada atordoa.", "The third blow stuns.", "#c8a8ff", 2.8, 1.65, 1.42, 130_000, { thickhide: 64, claw: 54 }),
  ],
};
export const KINDS: Kind[] = ["wolf", "bear"];
export const kindOf = (look: string | undefined): Kind | null => (look === "wolf" || look === "bear" ? look : null);
export const breedAt = (player: Pick<PlayerState, "progress">, kind: Kind): number => Math.max(0, Math.min(BREEDS[kind].length - 1, player.progress?.breeds?.[kind] ?? 0));
export const breedOf = (player: PlayerState, look: string | undefined): Breed | null => { const kind = player.branch === "naturalist" ? kindOf(look) : null; return kind && BREEDS[kind][breedAt(player, kind)]; };
export const hasHabit = (player: PlayerState, look: string, habit: Habit): boolean => { const kind = player.branch === "naturalist" ? kindOf(look) : null; return kind !== null && BREEDS[kind].slice(0, breedAt(player, kind) + 1).some((breed) => breed.habit === habit); };
/** The body to draw: `pet_wolf_3` for an evolved one. */
export const coatOf = (player: PlayerState, look: string): string => { const kind = player.branch === "naturalist" ? kindOf(look) : null; const at = kind ? breedAt(player, kind) : 0; return at > 0 ? `pet_${look}_${at}` : look; };
export const plainLook = (look: string): string => /^pet_(wolf|bear)_\d$/.exec(look)?.[1] ?? look;
/** The spells that call each kind: one of them has to be as high as the breed, up to this level. */
export const CALLS: Record<Kind, string[]> = { wolf: ["naturalist_42", "naturalist_32"], bear: ["naturalist_22", "naturalist_72"] };
const ENOUGH = 45;
export const callNeeds = (breed: Breed): number => Math.min(ENOUGH, breed.level);

/** Share of the master's health that each body has. */
const BODIES: Record<string, number> = { bear: 0.58, dragon: 1.2, me: 0.7, mute_wraith: 0.34, vault_bat: 0.35, wolf: 0.36, quarry_golem: 1.2, skeleton: 0.4, living_lantern: 0.5, glass_stag: 0.65, dune_harpy: 0.65, reed_stalker: 0.55 };
const WILD: Record<Kind, number> = { wolf: 0.75, bear: 1.5 };
const steps = (rank: number): number => Math.min(4, rank - 1) + Math.max(0, rank - 5) / 2;
/** Health of an ally as it comes, before what the masteries add. */
export const petLife = (player: PlayerState, look: string, rank: number): number => {
  const kind = player.branch === "naturalist" ? kindOf(look) : null;
  return player.maxHp * (kind ? WILD[kind] * BREEDS[kind][breedAt(player, kind)].life * (1 + 0.12 * steps(rank)) : BODIES[look] ?? 0.4);
};
/** How much harder than the plain spell a beast bites. The spell itself already grows 12% a rank; a beast, twice that. */
export const petBite = (player: PlayerState, look: string, rank: number): number => {
  const breed = breedOf(player, look);
  return breed ? WILD_BITE * breed.bite * ((1 + 0.22 * steps(rank)) / (1 + 0.12 * steps(rank))) * (hasHabit(player, "wolf", "lord") ? 1.15 : 1) : 1;
};
const WILD_BITE = 1.85;
export const petName = (player: PlayerState, look: string, art: Art, young: boolean | undefined, lang: Lang): string => { const breed = breedOf(player, look); return breed ? `${breed.name[lang]}${young ? (lang === "pt" ? " (filhote)" : " (cub)") : ""}` : art.name; };

/** What is missing for the next breed, or null at the end of the road. */
export function nextBreed(player: PlayerState, kind: Kind, levelOf: (id: string) => number, owns: (materials: Breed["materials"]) => boolean, gold: number): { breed: Breed; rank: boolean; level: boolean; things: boolean; gold: boolean; ready: boolean } | null {
  const breed = BREEDS[kind][breedAt(player, kind) + 1];
  if (!breed) return null;
  const has = { rank: CALLS[kind].some((id) => levelOf(id) >= callNeeds(breed)), level: player.level >= breed.level, things: owns(breed.materials), gold: gold >= breed.gold };
  return { breed, ...has, ready: has.rank && has.level && has.things && has.gold };
}
