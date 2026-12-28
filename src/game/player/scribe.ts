import { ARTS, specialOf } from "../battle/arts";
import { FORGED, FORGED_LEVELS } from "../battle/forged";
import { rankOf, withSpecial } from "../battle/state";
import { REALMS, type Realm } from "../content/realms";
import { MONSTERS } from "../content/data";
import { goldFromStacks, spendGoldValue } from "./coins";
import { hasMaterials, ownedMaterial, spendMaterials } from "./materials";
import type { BranchId, Lang, MaterialId, PlayerState } from "../types";

/**
 * The spells nobody sells and nobody teaches: a character writes them, with ingredients that only fall for whoever
 * still needs them. Each calling asks for others, so two friends of different callings hunt in different places.
 */
type Text = Record<Lang, string>;
export type ReagentId = "living_wax" | "jade_tear" | "shadow_thread" | "oath_iron" | "storm_plume" | "old_voice" | "ever_ember" | "unmelting_ice" | "bottled_light" | "deep_scale" | "face_glass" | "dead_star" | "caught_thunder" | "named_amber" | "giant_marrow" | "liquid_silence" | "turned_ink" | "struck_letter" | EssenceId;
export type EssenceId = "raw_idea" | "warm_drop" | "spare_minute" | "high_salt" | "waking_seed" | "true_word" | "said_name";
export interface Reagent { name: Text; color: string; /** Who carries it, and how often. */ from: string[]; chance: number }
const r = (pt: string, en: string, color: string, chance: number, ...from: string[]): Reagent => ({ name: { pt, en }, color, chance, from });
export const REAGENTS: Record<ReagentId, Reagent> = {
  living_wax: r("Cera Viva", "Living Wax", "#ffc84a", 0.15, "honey_drone", "wax_soldier", "royal_larva"),
  jade_tear: r("Lágrima de Jade", "Jade Tear", "#5ad8a0", 0.15, "jade_frog", "mirror_eel", "well_drowned"),
  shadow_thread: r("Fio de Sombra", "Shadow Thread", "#8a6ad0", 0.15, "ghoul", "living_lantern", "choir_of_teeth", "velvet_vampire"),
  oath_iron: r("Ferro de Juramento", "Oath Iron", "#c8a070", 0.15, "orc", "orc_berserker", "minotaur", "bridge_ogre"),
  storm_plume: r("Pluma de Tempestade", "Storm Plume", "#8fd8ff", 0.15, "dune_harpy", "sand_ray", "bronze_scarab"),
  old_voice: r("Voz Antiga", "Old Voice", "#ffe9b0", 1, "bell_ringer", "hive_queen", "necromancer", "old_hill", "orc_warlord", "architect", "cistern_keeper", "bull_king", "dragon", "scarab_queen"),
  ever_ember: r("Brasa Eterna", "Everlasting Ember", "#ff7a2c", 0.13, "magma_crab", "cinder_smith", "lava_wisp", "slag_giant"),
  unmelting_ice: r("Gelo que Não Derrete", "Unmelting Ice", "#a8e8ff", 0.13, "rime_weaver", "mute_wraith", "frost_hydra"),
  bottled_light: r("Luz Engarrafada", "Bottled Light", "#fff0a0", 0.13, "elder_lantern", "hollow_priest", "sun_moth"),
  deep_scale: r("Escama do Fundo", "Scale of the Deep", "#3f8ad8", 0.13, "angler", "abyss_ray", "pressure_diver", "tide_serpent"),
  face_glass: r("Vidro com Rosto", "Glass with a Face", "#ffb0e0", 0.13, "glass_stag", "mirror_twin", "thorn_gardener", "hourglass"),
  dead_star: r("Estrela Morta", "Dead Star", "#d8c8ff", 1, "smelter", "ice_bride", "core_worm", "dead_sun", "eclipse_lord", "dry_captain", "head_gardener", "bone_leviathan"),
  caught_thunder: r("Trovão Preso", "Caught Thunder", "#c8d0ff", 0.12, "storm_ram", "bolt_raptor"),
  named_amber: r("Âmbar com Nome", "Named Amber", "#ffb03a", 0.12, "amber_bear", "sap_golem"),
  giant_marrow: r("Medula de Gigante", "Giant's Marrow", "#f0e0c8", 0.12, "marrow_hound", "rib_colossus"),
  liquid_silence: r("Silêncio Líquido", "Liquid Silence", "#6a5a9a", 0.12, "empty_villager", "eraser", "star_eater", "last_confessor"),
  turned_ink: r("Tinta do Avesso", "Turned Ink", "#b05af0", 0.12, "echo_wolf", "echo_orc", "echo_skeleton", "echo_minotaur", "echo_dune_harpy", "echo_cyclops", "echo_slag_giant", "echo_coral_knight", "echo_mirror_twin"),
  // One for each realm: with it a spell already written is written again, better.
  ...(Object.fromEntries(REALMS.map(({ essence, beasts, boss, lord }) => [essence.id, r(essence.names[0], essence.names[1], essence.color, 0.14, ...beasts.map(({ id }) => id), boss.id, lord.id)])) as Record<EssenceId, Reagent>),
  struck_letter: r("Letra Riscada", "Struck Letter", "#ff5a7a", 1, "the_bottom", "clockmaker", "blind_astronomer", "hunger", "nameless_king", "missing_name", "echo_orc_warlord", "echo_bull_king", "echo_dragon", "echo_eclipse_lord"),
};
export const isReagent = (id: string): id is ReagentId => Object.hasOwn(REAGENTS, id);

const PAIRS: Record<BranchId, [ReagentId, ReagentId][]> = {
  guardian: [["oath_iron", "living_wax"], ["ever_ember", "bottled_light"], ["giant_marrow", "named_amber"]],
  berserker: [["oath_iron", "storm_plume"], ["ever_ember", "deep_scale"], ["giant_marrow", "caught_thunder"]],
  assassin: [["shadow_thread", "jade_tear"], ["unmelting_ice", "face_glass"], ["liquid_silence", "turned_ink"]],
  hunter: [["storm_plume", "living_wax"], ["face_glass", "bottled_light"], ["caught_thunder", "named_amber"]],
  elemental: [["storm_plume", "jade_tear"], ["ever_ember", "unmelting_ice"], ["caught_thunder", "liquid_silence"]],
  curse: [["shadow_thread", "oath_iron"], ["deep_scale", "unmelting_ice"], ["liquid_silence", "giant_marrow"]],
  classic: [["jade_tear", "oath_iron"], ["bottled_light", "deep_scale"], ["named_amber", "turned_ink"]],
  naturalist: [["living_wax", "jade_tear"], ["deep_scale", "face_glass"], ["named_amber", "liquid_silence"]],
};
export interface Recipe { id: string; branch: BranchId; level: number; gold: number; reagents: Partial<Record<ReagentId, number>>; materials: Partial<Record<MaterialId, number>> }
const HEARTS: ReagentId[] = ["old_voice", "dead_star", "struck_letter"];
const COSTS = [{ gold: 2500, each: 4, hearts: 1, materials: { dust: 8 } }, { gold: 9000, each: 5, hearts: 2, materials: { dust: 16, crest: 2 } }, { gold: 25_000, each: 6, hearts: 3, materials: { dust: 30, crest: 5 } }] as const;
export const RECIPES_OF_SPELLS: Recipe[] = FORGED.map(({ id, branch, pick }) => {
  const [one, two] = PAIRS[branch!][pick];
  const { gold, each, hearts, materials } = COSTS[pick];
  return { id, branch: branch!, level: FORGED_LEVELS[pick], gold, reagents: { [one]: each, [two]: each, [HEARTS[pick]]: hearts }, materials };
});
/** Each realm lets every written spell be written once more: seven times in all. */
export const REWRITES = REALMS.length;
export interface Rewrite { rank: number; level: number; gold: number; reagents: Partial<Record<ReagentId, number>>; materials: Partial<Record<MaterialId, number>>; realm: Realm }
export function rewriteOf(player: PlayerState, id: string): Rewrite | null {
  const rank = rankOf(player, id);
  const realm = REALMS[rank - 1];
  if (!realm) return null;
  return { rank: rank + 1, level: realm.from + 4, gold: realm.from * 700, reagents: { [realm.essence.id]: 10 }, materials: { dust: 20 + rank * 4, crest: 3 + rank }, realm };
}
export const recipesFor = (branch: BranchId): Recipe[] => RECIPES_OF_SPELLS.filter((recipe) => recipe.branch === branch);

export const reagentsOf = (player: PlayerState): Partial<Record<string, number>> => player.progress.reagents ?? {};
/** What is still short for the spells of this calling. Hearts of a lower spell are no use for a higher one, so each is counted apart. */
export function lacking(player: PlayerState): Map<ReagentId, number> {
  const out = new Map<ReagentId, number>();
  for (const recipe of recipesFor(player.branch)) {
    const mine = player.progress.owned?.includes(recipe.id);
    const next = mine ? rewriteOf(player, recipe.id) : recipe;
    if (!next) continue;
    // What is still wanted for a second and a third spell adds up.
    if (mine) { const [[id, need]] = Object.entries(next.reagents) as [ReagentId, number][]; const all = recipesFor(player.branch).filter((other) => player.progress.owned?.includes(other.id) && rewriteOf(player, other.id)?.reagents[id]).length * need; const short = all - (reagentsOf(player)[id] ?? 0); if (short > 0) out.set(id, short); continue; }
    for (const [id, need] of Object.entries(recipe.reagents) as [ReagentId, number][]) { const short = need - (reagentsOf(player)[id] ?? 0); if (short > 0) out.set(id, short); }
  }
  return out;
}

/** What a kill leaves for the book of spells: only what this character still needs. */
export function reagentDrops(player: PlayerState, templateId: string, lang: Lang, random: () => number = Math.random): { player: PlayerState; lines: string[]; found: ReagentId[] } {
  const lines: string[] = [];
  const found: ReagentId[] = [];
  let next = player;
  for (const [id, short] of lacking(player)) {
    const { from, chance, name } = REAGENTS[id];
    if (!from.includes(templateId) || random() >= chance) continue;
    const have = (reagentsOf(next)[id] ?? 0) + 1;
    next = { ...next, progress: { ...next.progress, reagents: { ...next.progress.reagents, [id]: have } } };
    found.push(id);
    lines.push(`${lang === "pt" ? "Ingrediente de magia" : "Spell ingredient"}: ${name[lang]} ${have}/${have + short - 1}.`);
  }
  return { player: next, lines, found };
}

export const canWrite = (player: PlayerState, recipe: Pick<Recipe, "level" | "gold" | "materials" | "reagents">): boolean => player.level >= recipe.level && goldFromStacks(player.inventory) >= recipe.gold && hasMaterials(player, recipe.materials) && (Object.entries(recipe.reagents) as [string, number][]).every(([id, need]) => (reagentsOf(player)[id] ?? 0) >= need);
export const materialShort = (player: PlayerState, recipe: Recipe): [MaterialId, number][] => (Object.entries(recipe.materials) as [MaterialId, number][]).filter(([id, need]) => ownedMaterial(player, id) < need);

export function writeSpell(player: PlayerState, id: string, inTown: boolean, lang: Lang): { ok: boolean; player: PlayerState; message: string } {
  const pt = lang === "pt";
  const no = (ptText: string, enText: string) => ({ ok: false, player, message: pt ? ptText : enText });
  const recipe = RECIPES_OF_SPELLS.find((entry) => entry.id === id);
  if (!recipe) return no("Não conheço essa magia.", "I do not know that spell.");
  const { name } = ARTS[id];
  if (recipe.branch !== player.branch) return no(`${name} é de outra classe.`, `${name} belongs to another calling.`);
  if (player.progress.owned?.includes(id)) return rewrite(player, id, inTown, lang);
  if (!inTown) return no("Magias se escrevem na cidade, com calma.", "Spells are written in the city, in peace.");
  if (player.level < recipe.level) return no(`${name} pede nível ${recipe.level}.`, `${name} needs level ${recipe.level}.`);
  if (!canWrite(player, recipe)) return no(`Ainda faltam ingredientes para ${name}.`, `Ingredients are still missing for ${name}.`);
  const reagents = { ...player.progress.reagents };
  for (const [reagent, need] of Object.entries(recipe.reagents)) { reagents[reagent] = (reagents[reagent] ?? 0) - need!; if (reagents[reagent]! <= 0) delete reagents[reagent]; }
  const paid = spendGoldValue(spendMaterials(player, recipe.materials)!, recipe.gold);
  if (!paid) return no(`${name} custa ${recipe.gold} de ouro.`, `${name} costs ${recipe.gold} gold.`);
  const written = withSpecial({ ...paid, progress: { ...paid.progress, reagents } }, id);
  return { ok: true, player: written, message: pt ? `Você escreveu ${name}. Ninguém ensinou: ela é sua. Já está na barra.` : `You wrote ${name}. Nobody taught you: it is yours. It is on the bar already.` };
}

/** The same spell, better. */
function rewrite(player: PlayerState, id: string, inTown: boolean, lang: Lang): { ok: boolean; player: PlayerState; message: string } {
  const pt = lang === "pt";
  const no = (ptText: string, enText: string) => ({ ok: false, player, message: pt ? ptText : enText });
  const { name } = ARTS[id];
  const next = rewriteOf(player, id);
  if (!next) return no(`${name} já está perfeita.`, `${name} is perfect already.`);
  if (!inTown) return no("Magias se escrevem na cidade, com calma.", "Spells are written in the city, in peace.");
  if (player.level < next.level) return no(`Reescrever ${name} pede nível ${next.level}.`, `Writing ${name} again needs level ${next.level}.`);
  if (!canWrite(player, next)) return no(`Ainda faltam ingredientes para reescrever ${name}.`, `Ingredients are still missing to write ${name} again.`);
  const reagents = { ...player.progress.reagents };
  for (const [reagent, need] of Object.entries(next.reagents)) { reagents[reagent] = (reagents[reagent] ?? 0) - need!; if (reagents[reagent]! <= 0) delete reagents[reagent]; }
  const paid = spendGoldValue(spendMaterials(player, next.materials)!, next.gold);
  if (!paid) return no(`Reescrever custa ${next.gold} de ouro.`, `Writing it again costs ${next.gold} gold.`);
  return { ok: true, player: { ...paid, progress: { ...paid.progress, reagents, ranks: { ...paid.progress.ranks, [id]: next.rank } } }, message: pt ? `${name} foi reescrita: grau ${next.rank}.` : `${name} was written again: rank ${next.rank}.` };
}

/** Who carries an ingredient, as told in the book: names and levels, the nearest to the level of the player first. */
export function carriersText(id: ReagentId, level: number, lang: Lang, most = 3): string {
  const known = REAGENTS[id].from.map((beast) => MONSTERS[beast]).filter(Boolean).sort((a, b) => Math.abs(a.level - level) - Math.abs(b.level - level));
  return known.slice(0, most).map((tpl) => `${lang === "pt" ? tpl.namePt : tpl.name} (${lang === "pt" ? "nv" : "lv"} ${tpl.level})`).join(", ");
}
export const isWritten = (id: string): boolean => specialOf(id)?.forged === true;
