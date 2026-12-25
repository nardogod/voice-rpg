import { ownedMaterial, spendMaterials } from "../player/materials";
import { isCityZone } from "../helpers";
import { BRANCHES } from "../content/data";
import type { DamageElement, Lang, MaterialId, PathId, PlayerState, SpellDef } from "../types";

/**
 * The Elementalist's paths. Before choosing one, the first spells give a taste of each element. The path
 * then turns the whole book: those spells take the shape of its element (`FORMS`) and the stronger ones
 * open. A wand of another element covers what the path is weak against.
 */
export const PATHS: Record<PathId, { pt: string; en: string; element: DamageElement; spells: string[]; gift: Record<Lang, string> }> = {
  fire: { pt: "Fogo", en: "Fire", element: "fire", spells: ["flame_wave", "meteor", "furnace", "sunfall"], gift: { pt: "Magias de fogo 25% mais fortes, e o que queima queima o dobro.", en: "Fire spells 25% stronger, and burns hurt twice as much." } },
  lightning: { pt: "Raio", en: "Lightning", element: "energy", spells: ["static_spark", "chain_lightning", "storm_eye", "falling_star"], gift: { pt: "Magias de raio 25% mais fortes, e recarregam um turno antes.", en: "Lightning spells 25% stronger, and ready one turn sooner." } },
  ice: { pt: "Gelo", en: "Ice", element: "ice", spells: ["frostbite", "glacial_grip", "white_silence", "winter_crown"], gift: { pt: "Magias de gelo 15% mais fortes, e o frio dura um turno a mais.", en: "Ice spells 15% stronger, and the cold lasts one more turn." } },
};
export const PATH_IDS = Object.keys(PATHS) as PathId[];
export const PATH_LEVEL = 5;
/** The first choice is free; after that the master asks for dust. */
export const PATH_DUST = 12;

/** The first spells, by what they are before any path, and what each path makes of them. */
export const FORMS: Record<string, Record<PathId, string>> = {
  fireball: { fire: "fireball", lightning: "volt_orb", ice: "ice_orb" },
  energy_beam: { fire: "fire_breath", lightning: "energy_beam", ice: "ice_ray" },
  ice_spike: { fire: "ember_lance", lightning: "volt_lance", ice: "ice_spike" },
  magic_shield: { fire: "flame_shield", lightning: "storm_shield", ice: "ice_shield" },
  arcane_burst: { fire: "eruption", lightning: "tempest", ice: "avalanche" },
};
const BASE_OF = new Map(Object.entries(FORMS).flatMap(([base, forms]) => [base, ...Object.values(forms)].map((id) => [id, base] as const)));

/** The shape a spell has for whoever walks this path. Paying for one shape pays for all of them. */
export function formOf(path: PathId | undefined, spellId: string): string {
  const base = BASE_OF.get(spellId);
  return base ? (path ? FORMS[base][path] : base) : spellId;
}
/** Whether two ids are shapes of one spell. */
export const sameSpell = (a: string, b: string): boolean => a === b || (BASE_OF.has(a) && BASE_OF.get(a) === BASE_OF.get(b));
const pathOfPlayer = (player: PlayerState): PathId | undefined => (player.branch === "elemental" ? player.progress.path : undefined);
/** The spell this character casts when that one is asked for, by voice or by number. */
export function inForm(player: PlayerState, spell: SpellDef): SpellDef {
  const id = player.branch === "elemental" ? formOf(pathOfPlayer(player), spell.id) : spell.id;
  return id === spell.id ? spell : (BRANCHES.elemental.spells.find((entry) => entry.id === id) ?? spell);
}
/** The book in the order of the bar and the keys: the first spells, then those of the path. */
export function bookOf(player: PlayerState): SpellDef[] {
  const own = BRANCHES[player.branch].spells;
  if (player.branch !== "elemental") return own;
  const shared = own.filter((spell) => !PATH_OF.has(spell.id) && (BASE_OF.get(spell.id) ?? spell.id) === spell.id);
  return [...shared.map((spell) => inForm(player, spell)), ...own.filter((spell) => PATH_OF.has(spell.id) && onPath(player, spell.id))];
}
export const learnedInForm = (learned: string[], path: PathId | undefined): string[] => [...new Set(learned.map((id) => formOf(path, id)))];

const PATH_OF = new Map(PATH_IDS.flatMap((path) => PATHS[path].spells.map((spell) => [spell, path] as const)));
export const pathOfSpell = (spellId: string): PathId | null => PATH_OF.get(spellId) ?? null;
/** Whether the path this character walks lets the spell be used. */
export const onPath = (player: PlayerState, spellId: string): boolean => {
  if (player.branch === "elemental" && formOf(player.progress.path, spellId) !== spellId) return false;
  const path = pathOfSpell(spellId);
  return path === null || player.progress.path === path;
};

export function pathPower(player: PlayerState | undefined, element: DamageElement): number {
  const path = player?.branch === "elemental" ? player.progress.path : undefined;
  if (!path || PATHS[path].element !== element) return 1;
  return path === "ice" ? 1.15 : 1.25;
}
/** Whoever gave the whole book to one element goes through what resists it. */
export const pierces = (player: PlayerState | undefined, element: DamageElement): boolean => player?.branch === "elemental" && player.progress.path !== undefined && PATHS[player.progress.path].element === element;
export const pathCooldown = (player: PlayerState | undefined, spell: SpellDef, element: DamageElement): number =>
  spell.cooldown && spell.cooldown > 1 && player?.branch === "elemental" && player.progress.path === "lightning" && element === "energy" ? spell.cooldown - 1 : (spell.cooldown ?? 0);

export function choosePath(player: PlayerState, path: PathId, lang: Lang): { ok: boolean; player: PlayerState; message: string } {
  const pt = lang === "pt";
  const no = (ptText: string, enText: string) => ({ ok: false, player, message: pt ? `REGRA BLOQUEADA: ${ptText}` : `RULE BLOCKED: ${enText}` });
  const name = PATHS[path][lang];
  if (player.branch !== "elemental") return no("Só o Elemental escolhe um caminho.", "Only the Elemental chooses a path.");
  if (!isCityZone(player.x, player.y)) return no("Escolha o caminho com o Mestre de Magias, na cidade.", "Choose the path with the Spell Trainer, in the village.");
  if (player.level < PATH_LEVEL) return no(`Os caminhos abrem no nível ${PATH_LEVEL}.`, `The paths open at level ${PATH_LEVEL}.`);
  if (player.progress.path === path) return no(`Você já está no caminho do ${name}.`, `You already walk the path of ${name}.`);
  const paid = player.progress.path ? spendMaterials(player, { dust: PATH_DUST }) : player;
  if (!paid) return no(`Trocar de caminho pede ${PATH_DUST} de Poeira Elemental. Você tem ${ownedMaterial(player, "dust")}.`, `Changing paths takes ${PATH_DUST} Elemental Dust. You have ${ownedMaterial(player, "dust")}.`);
  return { ok: true, player: { ...paid, learnedSpells: learnedInForm(paid.learnedSpells, path), progress: { ...paid.progress, path } }, message: pt ? `Caminho do ${name}! ${PATHS[path].gift.pt} Suas magias agora são todas deste elemento e atravessam a resistência a ele. As mais fortes que você já aprendeu nele voltam com ele.` : `The path of ${name}! ${PATHS[path].gift.en} All your spells are now of this element and go through resistance to it. What you already learned on it comes back with it.` };
}

/** Dust falls from anything strong enough, for every class: friends can pass it on. */
export function dustFrom(level: number, boss = false, random: () => number = Math.random): [MaterialId, number][] {
  if (boss) return [["dust", 3]];
  return level >= 5 && random() < 0.15 ? [["dust", 1]] : [];
}
