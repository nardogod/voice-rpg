import type { JourneyTab, Lang } from "../types";
import type { NpcId } from "./world";

/** What somebody in front of a shop does for whoever talks to them. */
export type Service = "shop" | "potions" | "charts" | "forge" | "craft" | "contracts" | "gather" | "spells" | "depot" | "heal";
export interface Shop { service: Service; label: Record<Lang, string>; says: Record<Lang, string> }

/** The people of the city who keep a shop. Where they stand is in `NPCS`; the picture on the sign is in art/signs.ts. */
export const SHOPS: Partial<Record<NpcId, Shop>> = {
  duarte: { service: "shop", label: { pt: "Mercador", en: "Merchant" }, says: { pt: "Compro o que você trouxer e vendo o que tiver. Vamos ver.", en: "I buy what you bring and sell what I have. Let us see." } },
  livia: { service: "potions", label: { pt: "Poções", en: "Potions" }, says: { pt: "Vermelha para a vida, azul para a mana. Não troque as duas no escuro.", en: "Red for life, blue for mana. Do not mix them up in the dark." } },
  caio: { service: "charts", label: { pt: "Mapas", en: "Maps" }, says: { pt: "Vendo mapa de quase tudo. Do resto, compro histórias.", en: "I sell maps of almost everything. Of the rest, I buy stories." } },
  dalva: { service: "forge", label: { pt: "Forja", en: "Forge" }, says: { pt: "Deixe a peça na bigorna. O fogo já está quente.", en: "Leave the piece on the anvil. The fire is hot already." } },
  tomas: { service: "craft", label: { pt: "Oficina", en: "Workshop" }, says: { pt: "Traga o material. A peça sai com o seu nome.", en: "Bring the material. The piece leaves with your name on it." } },
  greta: { service: "contracts", label: { pt: "Caça", en: "Hunt" }, says: { pt: "Tenho trabalho para quem sabe voltar.", en: "I have work for those who know how to come back." } },
  joana: { service: "gather", label: { pt: "Coleta", en: "Gathering" }, says: { pt: "Madeira, pedra, fibra e couro. A cidade precisa de tudo.", en: "Wood, stone, fibre and hide. The city needs it all." } },
  elias: { service: "spells", label: { pt: "Magias", en: "Spells" }, says: { pt: "Uma palavra bem dita vale mais que um machado. Qual você quer aprender?", en: "A word well said is worth more than an axe. Which one will you learn?" } },
  otto: { service: "depot", label: { pt: "Depot", en: "Depot" }, says: { pt: "O que fica comigo, ninguém perde. Nem morrendo.", en: "What stays with me is never lost. Not even in death." } },
  aurora: { service: "heal", label: { pt: "Cura", en: "Healing" }, says: { pt: "Respire. Já passou.", en: "Breathe. It is over." } },
};

/** The services that are a tab of the journey window. */
export const SERVICE_TAB: Partial<Record<Service, JourneyTab>> = { shop: "shop", forge: "forge", craft: "craft", contracts: "contracts", gather: "gather" };
