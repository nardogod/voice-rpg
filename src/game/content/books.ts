import { ARTS } from "../battle/arts";
import type { BranchId, ItemDef } from "../types";

/** The spells that are written: each is a book first, and whoever reads it has the spell (player/scribe.ts). */
const COVERS: Record<BranchId, [string, string]> = {
  guardian: ["#7a8aa8", "#ffd45a"], berserker: ["#8a2a22", "#ffb04a"], elemental: ["#2a5aa8", "#8ae8ff"], curse: ["#5a3a7a", "#d08aff"],
  classic: ["#d8c890", "#fffbe0"], naturalist: ["#3a7a3a", "#c8f08a"], assassin: ["#2a2a3a", "#8affb0"], hunter: ["#8a5a2a", "#ffd88a"],
};
const BRANCH_PT: Record<BranchId, string> = { guardian: "Guardião", berserker: "Berserker", elemental: "Elementalista", curse: "Maldição", classic: "Curandeiro", naturalist: "Naturalista", assassin: "Assassino", hunter: "Caçador" };
const BRANCH_EN: Record<BranchId, string> = { guardian: "Guardian", berserker: "Berserker", elemental: "Elementalist", curse: "Curse", classic: "Healer", naturalist: "Naturalist", assassin: "Assassin", hunter: "Hunter" };
export const bookId = (art: string): string => `book_${art}`;
/** Two callings may call different spells by the same name. */
const seen = new Set<string>();
const titled = (name: string, twin: string): string => { const title = seen.has(name) ? `${name} (${twin})` : name; seen.add(name); return title; };
export const BOOKS: Record<string, ItemDef> = Object.fromEntries(Object.values(ARTS).filter(({ branch, slot, id }) => branch && ([5, 2, 6, 3, 7].includes(slot) || slot === 11) && COVERS[branch] && !id.startsWith("beast")).map((art) => {
  const [cover, seal] = COVERS[art.branch!];
  const id = bookId(art.id);
  const [en, pt] = [titled(`Book: ${art.name}`, BRANCH_EN[art.branch!]), titled(`Livro: ${art.name}`, BRANCH_PT[art.branch!])];
  return [id, { id, name: en, namePt: pt, kind: "consumable", book: art.id, weight: 1, value: 10, visual: { shape: "book", palette: { primary: cover, secondary: "#efe6cc", accent: seal } }, aliases: [`book of ${art.name.toLowerCase()}`, `livro de ${art.name.toLowerCase()}`, `livro ${art.name.toLowerCase()}`] } as ItemDef];
}));
