import { ownedMaterial, spendMaterials } from "../player/materials";
import { getZoneAt } from "../helpers";
import type { DamageElement, Lang, MaterialId, PathId, PlayerState, SpellDef } from "../types";

/**
 * The Elementalist's paths. The first spell of each element belongs to everybody of the class; the
 * stronger ones ask for a path, chosen with the Spell Trainer. A wand of another element, and those
 * first spells, cover what the path is weak against.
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

const PATH_OF = new Map(PATH_IDS.flatMap((path) => PATHS[path].spells.map((spell) => [spell, path] as const)));
export const pathOfSpell = (spellId: string): PathId | null => PATH_OF.get(spellId) ?? null;
/** Whether the path this character walks lets the spell be used. */
export const onPath = (player: PlayerState, spellId: string): boolean => {
  const path = pathOfSpell(spellId);
  return path === null || player.progress.path === path;
};

export function pathPower(player: PlayerState | undefined, element: DamageElement): number {
  const path = player?.branch === "elemental" ? player.progress.path : undefined;
  if (!path || PATHS[path].element !== element) return 1;
  return path === "ice" ? 1.15 : 1.25;
}
export const pathCooldown = (player: PlayerState | undefined, spell: SpellDef, element: DamageElement): number =>
  spell.cooldown && spell.cooldown > 1 && player?.branch === "elemental" && player.progress.path === "lightning" && element === "energy" ? spell.cooldown - 1 : (spell.cooldown ?? 0);

export function choosePath(player: PlayerState, path: PathId, lang: Lang): { ok: boolean; player: PlayerState; message: string } {
  const pt = lang === "pt";
  const no = (ptText: string, enText: string) => ({ ok: false, player, message: pt ? `REGRA BLOQUEADA: ${ptText}` : `RULE BLOCKED: ${enText}` });
  const name = PATHS[path][lang];
  if (player.branch !== "elemental") return no("Só o Elemental escolhe um caminho.", "Only the Elemental chooses a path.");
  if (getZoneAt(player.x, player.y) !== "village") return no("Escolha o caminho com o Mestre de Magias, na vila.", "Choose the path with the Spell Trainer, in the village.");
  if (player.level < PATH_LEVEL) return no(`Os caminhos abrem no nível ${PATH_LEVEL}.`, `The paths open at level ${PATH_LEVEL}.`);
  if (player.progress.path === path) return no(`Você já está no caminho do ${name}.`, `You already walk the path of ${name}.`);
  const paid = player.progress.path ? spendMaterials(player, { dust: PATH_DUST }) : player;
  if (!paid) return no(`Trocar de caminho pede ${PATH_DUST} de Poeira Elemental. Você tem ${ownedMaterial(player, "dust")}.`, `Changing paths takes ${PATH_DUST} Elemental Dust. You have ${ownedMaterial(player, "dust")}.`);
  return { ok: true, player: { ...paid, progress: { ...paid.progress, path } }, message: pt ? `Caminho do ${name}! ${PATHS[path].gift.pt} As magias que você já aprendeu nele voltam com ele.` : `The path of ${name}! ${PATHS[path].gift.en} What you already learned on it comes back with it.` };
}

/** Dust falls from anything strong enough, for every class: friends can pass it on. */
export function dustFrom(level: number, boss = false, random: () => number = Math.random): [MaterialId, number][] {
  if (boss) return [["dust", 3]];
  return level >= 5 && random() < 0.15 ? [["dust", 1]] : [];
}
