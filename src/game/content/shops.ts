import type { JourneyTab, Lang } from "../types";
import type { NpcId } from "./world";

/** What somebody in front of a shop does for whoever talks to them. */
export type Service = "shop" | "potions" | "charts" | "forge" | "craft" | "contracts" | "gather" | "spells" | "depot" | "heal" | "looks";
export interface Shop { service: Service; label: Record<Lang, string>; says: Record<Lang, string> }

/** The people of the city who keep a shop. Where they stand is in `NPCS`; the picture on the sign is in art/signs.ts. */
export const SHOPS: Partial<Record<NpcId, Shop>> = {
  duarte: { service: "shop", label: { pt: "Mercador", en: "Merchant" }, says: { pt: "Compro o que você trouxer. Não pergunto de quem era. Isso está incluído no preço.", en: "I buy whatever you bring. I do not ask whose it was. That is included in the price." } },
  livia: { service: "potions", label: { pt: "Poções", en: "Potions" }, says: { pt: "Vermelha para a vida, azul para a mana. A transparente não está à venda, e pare de perguntar.", en: "Red for life, blue for mana. The clear one is not for sale, and stop asking." } },
  caio: { service: "charts", label: { pt: "Mapas", en: "Maps" }, says: { pt: "Vendo mapa de quase tudo. O que falta não é que eu não conheça: é que já conheci.", en: "I sell maps of almost everything. What is missing is not what I do not know: it is what I used to." } },
  dalva: { service: "forge", label: { pt: "Forja", en: "Forge" }, says: { pt: "Deixe a peça na bigorna. Se quebrar, foi você que escolheu bater mais uma vez.", en: "Leave the piece on the anvil. If it breaks, it was you who chose one more blow." } },
  tomas: { service: "craft", label: { pt: "Oficina", en: "Workshop" }, says: { pt: "Traga o material. Faço arma, roupa, livro de magia e asa. A peça sai com o seu nome. É mais fácil saber de quem é, depois.", en: "Bring the material. I make arms, clothes, books of spells and wings. The piece leaves with your name on it. It makes it easier to know whose it is, afterwards." } },
  greta: { service: "contracts", label: { pt: "Caça", en: "Hunt" }, says: { pt: "Tenho trabalho para quem sabe voltar. O último que não sabia me deve uma lança.", en: "I have work for those who know how to come back. The last one who did not owes me a spear." } },
  joana: { service: "gather", label: { pt: "Coleta", en: "Gathering" }, says: { pt: "Madeira, pedra, fibra e couro. A cidade precisa de tudo, e nunca pergunta de quem eram as mãos.", en: "Wood, stone, fibre and hide. The city needs it all, and never asks whose hands they were." } },
  elias: { service: "spells", label: { pt: "Magias", en: "Spells" }, says: { pt: "Uma palavra bem dita vale mais que um machado. E, como o machado, não se desdiz.", en: "A word well said is worth more than an axe. And, like the axe, it cannot be unsaid." } },
  otto: { service: "depot", label: { pt: "Depot", en: "Depot" }, says: { pt: "O que fica comigo, ninguém perde. Nem morrendo. Tenho prateleiras de gente que ainda não veio buscar.", en: "What stays with me is never lost. Not even in death. I have shelves of people who have yet to come back for theirs." } },
  jacinto: { service: "looks", label: { pt: "Skins e montarias", en: "Skins and mounts" }, says: { pt: "Pode olhar. Nada disto está à venda, e não é por falta de quem pague.", en: "You may look. None of this is for sale, and not for want of buyers." } },
  aurora: { service: "heal", label: { pt: "Cura", en: "Healing" }, says: { pt: "Respire. Já passou. Eu digo isso a todos, e quase sempre é verdade.", en: "Breathe. It is over. I tell everybody that, and it is nearly always true." } },
};

/** The services that are a tab of the journey window. */
export const SERVICE_TAB: Partial<Record<Service, JourneyTab>> = { shop: "shop", forge: "forge", craft: "craft", contracts: "contracts", gather: "gather" };
