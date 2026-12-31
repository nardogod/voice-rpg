import { opensAt, trailArts } from "../battle/arts";
import { knowsArt, trailOf } from "../battle/state";
import { ARTS, specialOf } from "../battle/arts";
import { FORGED, FORGED_LEVELS } from "../battle/forged";
import { rankOf, withSpecial } from "../battle/state";
import { FAR_REALMS, REALMS, type Realm } from "../content/realms";
import { MONSTERS } from "../content/data";
import { goldFromStacks, spendGoldValue } from "./coins";
import { ownedMaterial, spendMaterials } from "./materials";
import { LINES, LINE_IDS } from "../content/tiers";
import { ITEMS } from "../content/data";
import { bookId } from "../content/books";
import { tryAddItem } from "./capacity";
import { callingLevel, trailName } from "./calling";
import { nextWings, type NextWings } from "./wings";
import { removeInventoryItem } from "../helpers";
import type { BranchId, ItemDef, Lang, MaterialId, PlayerState } from "../types";

/**
 * The spells nobody sells and nobody teaches: a character writes them, with ingredients that only fall for whoever
 * still needs them. Each calling asks for others, so two friends of different callings hunt in different places.
 */
type Text = Record<Lang, string>;
export type ReagentId = "living_wax" | "jade_tear" | "shadow_thread" | "oath_iron" | "storm_plume" | "old_voice" | "ever_ember" | "unmelting_ice" | "bottled_light" | "deep_scale" | "face_glass" | "dead_star" | "caught_thunder" | "named_amber" | "giant_marrow" | "liquid_silence" | "turned_ink" | "struck_letter" | EssenceId;
export type EssenceId = "raw_idea" | "warm_drop" | "spare_minute" | "high_salt" | "waking_seed" | "true_word" | "said_name" | "chalk_word";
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
  giant_marrow: r("Medula de Gigante", "Giant's Marrow", "#f0e0c8", 0.12, "marrow_hound", "rib_colossus", "stone_colossus", "heart_eater"),
  liquid_silence: r("Silêncio Líquido", "Liquid Silence", "#6a5a9a", 0.12, "empty_villager", "eraser", "star_eater", "last_confessor", "shadow_vizier", "sphinx"),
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
export const REWRITES = FAR_REALMS.length;
export interface Rewrite { rank: number; level: number; gold: number; reagents: Partial<Record<ReagentId, number>>; materials: Partial<Record<MaterialId, number>>; realm: Realm }
export function rewriteOf(player: PlayerState, id: string): Rewrite | null {
  const rank = rankOf(player, id);
  const realm = FAR_REALMS[rank - 1];
  if (!realm) return null;
  return { rank: rank + 1, level: realm.from + 4, gold: realm.from * 700, reagents: { [realm.essence.id]: 10 }, materials: { dust: 20 + rank * 4, crest: 3 + rank }, realm };
}
export const recipesFor = (branch: BranchId): Recipe[] => RECIPES_OF_SPELLS.filter((recipe) => recipe.branch === branch);

export const reagentsOf = (player: PlayerState): Partial<Record<string, number>> => player.progress.reagents ?? {};
/** What is still short for the spells of this calling. Hearts of a lower spell are no use for a higher one, so each is counted apart. */
export function lacking(player: PlayerState): Map<ReagentId, number> {
  const out = new Map<ReagentId, number>();
  const asked = new Map<ReagentId, number>();
  for (const recipe of recipesFor(player.branch)) {
    const mine = player.progress.owned?.includes(recipe.id);
    const next = mine ? rewriteOf(player, recipe.id) : recipe;
    if (!next) continue;
    // What is still wanted for a second and a third spell adds up.
    if (mine) { const [[id, need]] = Object.entries(next.reagents) as [ReagentId, number][]; const all = recipesFor(player.branch).filter((other) => player.progress.owned?.includes(other.id) && rewriteOf(player, other.id)?.reagents[id]).length * need; const short = all - (reagentsOf(player)[id] ?? 0); if (short > 0) out.set(id, short); continue; }
    for (const [id, need] of Object.entries(recipe.reagents) as [ReagentId, number][]) { const short = need - (reagentsOf(player)[id] ?? 0); if (short > 0) out.set(id, short); }
  }
  // The spells of the trail add to what the others ask for.
  const need = (list: { reagents: Recipe["reagents"] }[]) => { for (const { reagents } of list) for (const [id, n] of Object.entries(reagents) as [ReagentId, number][]) asked.set(id, (asked.get(id) ?? 0) + n); };
  need(toMake(player).filter(({ id }) => !hasBook(player, id)));
  const wings = wingsFor(player);
  if (wings && callingLevel(player) >= wings.needs - 4) need([wings]);
  for (const [id, n] of asked) { const have = reagentsOf(player)[id] ?? 0; const others = Math.max(0, ...recipesFor(player.branch).filter((recipe) => !player.progress.owned?.includes(recipe.id)).map((recipe) => recipe.reagents[id] ?? 0)); const short = n + others - have; if (short > (out.get(id) ?? 0)) out.set(id, short); }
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

/**
 * The spells of the trails. The first three come with the calling, and the other five are made: the higher the spell,
 * the longer the list. Each calling asks for its own things. Whoever has more gold than patience buys the word from Elias.
 */
const STUFF: Record<BranchId, [raw: MaterialId, trophy: MaterialId]> = {
  guardian: ["ore", "gem"], berserker: ["hide", "horn"], assassin: ["hide", "venom"], hunter: ["fiber", "claw"],
  elemental: ["fiber", "gem"], curse: ["fiber", "bone"], classic: ["fiber", "bone"], naturalist: ["fiber", "claw"],
};
export interface TrailRecipe extends Recipe { price: number }
export function trailRecipe(id: string): TrailRecipe | null {
  const art = ARTS[id];
  const { branch } = art ?? {};
  if (!branch || !STUFF[branch] || art.slot >= 8 || [0, 4, 1].includes(art.slot)) return null;
  const [raw, trophy] = STUFF[branch];
  const [one, two] = PAIRS[branch][0];
  const level = opensAt(art);
  const base = { id, branch, level };
  switch (art.slot) {
    case 5: return { ...base, gold: 120, price: 900, reagents: {}, materials: { [raw]: 8, [trophy]: 2 } };
    case 2: return { ...base, gold: 250, price: 1800, reagents: {}, materials: { [raw]: 12, [trophy]: 4 } };
    case 6: return { ...base, gold: 600, price: 4000, reagents: { [one]: 1 }, materials: { [trophy]: 6, dust: 4 } };
    case 3: return { ...base, gold: 1500, price: 9000, reagents: { [one]: 3, [two]: 1 }, materials: { [trophy]: 8, dust: 8 } };
    default: return { ...base, gold: 5000, price: 30_000, reagents: { [one]: 5, [two]: 5, old_voice: 1 }, materials: { [trophy]: 14, dust: 16, crest: 1 } };
  }
}
/** What is left to make in the trail the character follows. */
export const toMake = (player: PlayerState): TrailRecipe[] => trailArts(player.branch, trailOf(player)).filter((art) => !knowsArt(player, art)).map((art) => trailRecipe(art.id)!).filter(Boolean);
/** The next pair of wings, for this calling. */
export const wingsFor = (player: PlayerState): NextWings | null => nextWings(player, PAIRS[player.branch]);
export const hasBook = (player: PlayerState, id: string): boolean => player.inventory.some(({ item }) => item.book === id);
/** The mastery of the trail that a spell asks for, or the level when it belongs to none. */
export const reaches = (player: PlayerState, recipe: { id?: string; level: number }): boolean => (recipe.id && trailRecipe(recipe.id) ? callingLevel(player, ARTS[recipe.id].pick as 0 | 1 | 2) : player.level) >= recipe.level;
const tooGreen = (player: PlayerState, id: string, level: number, lang: Lang): string => {
  const pick = ARTS[id].pick as 0 | 1 | 2;
  return trailRecipe(id) ? (lang === "pt" ? `${ARTS[id].name} pede maestria ${level} em ${trailName(player, "pt", pick)}. A sua é ${callingLevel(player, pick)}.` : `${ARTS[id].name} needs mastery ${level} in ${trailName(player, "en", pick)}. Yours is ${callingLevel(player, pick)}.`) : lang === "pt" ? `${ARTS[id].name} pede nível ${level}.` : `${ARTS[id].name} needs level ${level}.`;
};
/** The book goes into the bag, and what was paid stays paid only if it fits. */
function bind(player: PlayerState, paid: PlayerState, id: string, lang: Lang, done: string): { ok: boolean; player: PlayerState; message: string } {
  const got = tryAddItem(paid, ITEMS[bookId(id)], 1, lang);
  if (got.taken < 1) return { ok: false, player, message: got.note ?? "" };
  return { ok: true, player: got.player, message: `${done} ${lang === "pt" ? "O livro está na bolsa: use-o para aprender a magia." : "The book is in the bag: use it to learn the spell."}` };
}
/** Reads a book: the spell is learned, and the book is gone. */
export function readBook(player: PlayerState, item: ItemDef, fighting: boolean, lang: Lang): { ok: boolean; player: PlayerState; message: string } {
  const pt = lang === "pt";
  const no = (message: string) => ({ ok: false, player, message });
  const art = item.book ? ARTS[item.book] : undefined;
  if (!art) return no(pt ? "As páginas estão em branco." : "The pages are blank.");
  if (fighting) return no(pt ? "Termine a luta antes de ler." : "Finish the fight before reading.");
  if (art.branch !== player.branch) return no(pt ? `${art.name} é de outra classe.` : `${art.name} belongs to another calling.`);
  const trail = trailRecipe(art.id);
  const level = trail?.level ?? RECIPES_OF_SPELLS.find(({ id }) => id === art.id)?.level ?? 1;
  if (trail ? player.progress.known?.includes(art.id) : player.progress.owned?.includes(art.id)) return no(pt ? `Você já tem ${art.name}.` : `You already have ${art.name}.`);
  if (!reaches(player, { id: art.id, level })) return no(tooGreen(player, art.id, level, lang));
  const read = { ...player, inventory: removeInventoryItem(player.inventory, item.id) };
  return { ok: true, player: trail ? learn(read, art.id) : withSpecial(read, art.id), message: pt ? `Você leu o livro e aprendeu ${art.name}! Já está na barra.` : `You read the book and learned ${art.name}! It is on the bar already.` };
}
const learn = (player: PlayerState, id: string): PlayerState => ({ ...player, progress: { ...player.progress, known: [...new Set([...(player.progress.known ?? []), id])] } });
/** Characters from before the craft keep what they could already cast, and whatever they put points into. */
export function keepArts(player: PlayerState): PlayerState {
  if (player.progress.known) return player;
  const known = [...trailArts(player.branch, trailOf(player)).filter((art) => opensAt(art) <= player.level).map((art) => art.id), ...Object.keys(player.progress.ranks ?? {})].filter((id) => trailRecipe(id));
  return { ...player, progress: { ...player.progress, known: [...new Set(known)] } };
}
/** Buys the word of a spell of the trails from the Spell Master. */
export function buyArt(player: PlayerState, id: string, inTown: boolean, lang: Lang): { ok: boolean; player: PlayerState; message: string } {
  const pt = lang === "pt";
  const no = (ptText: string, enText: string) => ({ ok: false, player, message: pt ? ptText : enText });
  const recipe = trailRecipe(id);
  if (!recipe) return no("Não conheço essa magia.", "I do not know that spell.");
  const { name } = ARTS[id];
  if (recipe.branch !== player.branch) return no(`${name} é de outra classe.`, `${name} belongs to another calling.`);
  if (knowsArt(player, ARTS[id])) return no(`Você já tem ${name}.`, `You already have ${name}.`);
  if (!inTown) return no("Só na cidade se compram magias.", "Spells are bought only in a city.");
  if (hasBook(player, id)) return no(`O livro de ${name} já está na sua bolsa. Use-o.`, `The book of ${name} is in your bag already. Use it.`);
  if (!reaches(player, recipe)) { const why = tooGreen(player, id, recipe.level, lang); return no(why, why); }
  const paid = spendGoldValue(player, recipe.price);
  if (!paid) return no(`${name} custa ${recipe.price} de ouro. Você tem ${goldFromStacks(player.inventory)}.`, `${name} costs ${recipe.price} gold. You have ${goldFromStacks(player.inventory)}.`);
  return bind(player, paid, id, lang, pt ? `Você comprou ${name}.` : `You bought ${name}.`);
}

/**
 * What counts for a book. A better hide, cloth or ore of the same line does the work of the plain one: a good knife no
 * longer brings plain hides home, and nobody should be worse off for learning. And the sticky gland that lies among the
 * loot is a gland too, while it is in the bag.
 */
const STAND_INS: Partial<Record<MaterialId, string[]>> = { venom: ["sticky_gland"] };
const ladderFrom = (id: MaterialId): MaterialId[] => { for (const line of LINE_IDS) { const at = LINES[line].raw.findIndex((entry) => entry.id === id); if (at >= 0) return LINES[line].raw.slice(at).map((entry) => entry.id); } return [id]; };
const inBag = (player: PlayerState, itemId: string): number => player.inventory.reduce((sum, stack) => sum + (stack.item.id === itemId ? stack.qty : 0), 0);
/** What else is taken in place of a material, for whoever reads the list. */
export const alsoTakes = (id: MaterialId): Record<Lang, string> | null => (STAND_INS[id] ? { pt: "Glândula Pegajosa na mochila também vale", en: "Sticky Gland in the bag counts too" } : ladderFrom(id).length > 1 ? { pt: "as melhores também valem", en: "better ones count too" } : null);
export const stuffFor = (player: PlayerState, id: MaterialId): number => ladderFrom(id).reduce((sum, step) => sum + ownedMaterial(player, step), 0) + (STAND_INS[id] ?? []).reduce((sum, item) => sum + inBag(player, item), 0);
export const hasStuff = (player: PlayerState, cost: Recipe["materials"]): boolean => (Object.entries(cost) as [MaterialId, number][]).every(([id, need]) => stuffFor(player, id) >= need);
/** Pays with the plainest first. */
export function spendStuff(player: PlayerState, cost: Recipe["materials"]): PlayerState | null {
  if (!hasStuff(player, cost)) return null;
  let next = player;
  for (const [id, need] of Object.entries(cost) as [MaterialId, number][]) {
    let left = need;
    for (const step of ladderFrom(id)) { const take = Math.min(left, ownedMaterial(next, step)); if (take > 0) next = spendMaterials(next, { [step]: take })!; left -= take; }
    for (const item of STAND_INS[id] ?? []) { const take = Math.min(left, inBag(next, item)); if (take > 0) next = { ...next, inventory: removeInventoryItem(next.inventory, item, take) }; left -= take; }
  }
  return next;
}
export const canWrite = (player: PlayerState, recipe: Pick<Recipe, "level" | "gold" | "materials" | "reagents"> & { id?: string }): boolean => reaches(player, recipe) && goldFromStacks(player.inventory) >= recipe.gold && hasStuff(player, recipe.materials) && (Object.entries(recipe.reagents) as [string, number][]).every(([id, need]) => (reagentsOf(player)[id] ?? 0) >= need);
export const materialShort = (player: PlayerState, recipe: Recipe): [MaterialId, number][] => (Object.entries(recipe.materials) as [MaterialId, number][]).filter(([id, need]) => stuffFor(player, id) < need);

export function writeSpell(player: PlayerState, id: string, inTown: boolean, lang: Lang): { ok: boolean; player: PlayerState; message: string } {
  const pt = lang === "pt";
  const no = (ptText: string, enText: string) => ({ ok: false, player, message: pt ? ptText : enText });
  const trail = trailRecipe(id);
  const recipe = trail ?? RECIPES_OF_SPELLS.find((entry) => entry.id === id);
  if (!recipe) return no("Não conheço essa magia.", "I do not know that spell.");
  const { name } = ARTS[id];
  if (recipe.branch !== player.branch) return no(`${name} é de outra classe.`, `${name} belongs to another calling.`);
  if (trail && knowsArt(player, ARTS[id])) return no(`Você já tem ${name}.`, `You already have ${name}.`);
  if (!trail && player.progress.owned?.includes(id)) return rewrite(player, id, inTown, lang);
  if (!inTown) return no("Magias se escrevem na cidade, com calma.", "Spells are written in the city, in peace.");
  if (hasBook(player, id)) return no(`O livro de ${name} já está na sua bolsa. Use-o.`, `The book of ${name} is in your bag already. Use it.`);
  if (!reaches(player, recipe)) { const why = tooGreen(player, id, recipe.level, lang); return no(why, why); }
  if (!canWrite(player, recipe)) return no(`Ainda faltam ingredientes para ${name}.`, `Ingredients are still missing for ${name}.`);
  const reagents = { ...player.progress.reagents };
  for (const [reagent, need] of Object.entries(recipe.reagents)) { reagents[reagent] = (reagents[reagent] ?? 0) - need!; if (reagents[reagent]! <= 0) delete reagents[reagent]; }
  const paid = spendGoldValue(spendStuff(player, recipe.materials)!, recipe.gold);
  if (!paid) return no(`${name} custa ${recipe.gold} de ouro.`, `${name} costs ${recipe.gold} gold.`);
  return bind(player, { ...paid, progress: { ...paid.progress, reagents } }, id, lang, trail ? (pt ? `Você escreveu ${name}.` : `You wrote ${name}.`) : pt ? `Você escreveu ${name}. Ninguém ensinou: ela é sua.` : `You wrote ${name}. Nobody taught you: it is yours.`);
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
  const paid = spendGoldValue(spendStuff(player, next.materials)!, next.gold);
  if (!paid) return no(`Reescrever custa ${next.gold} de ouro.`, `Writing it again costs ${next.gold} gold.`);
  return { ok: true, player: { ...paid, progress: { ...paid.progress, reagents, ranks: { ...paid.progress.ranks, [id]: next.rank } } }, message: pt ? `${name} foi reescrita: grau ${next.rank}.` : `${name} was written again: rank ${next.rank}.` };
}

/** Who carries an ingredient, as told in the book: names and levels, the nearest to the level of the player first. */
export function carriersText(id: ReagentId, level: number, lang: Lang, most = 3): string {
  const known = REAGENTS[id].from.map((beast) => MONSTERS[beast]).filter(Boolean).sort((a, b) => Math.abs(a.level - level) - Math.abs(b.level - level));
  return known.slice(0, most).map((tpl) => `${lang === "pt" ? tpl.namePt : tpl.name} (${lang === "pt" ? "nv" : "lv"} ${tpl.level})`).join(", ");
}
export const isWritten = (id: string): boolean => specialOf(id)?.forged === true;
