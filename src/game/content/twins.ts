import type { BeastId, ItemDef } from "../types";

/**
 * Weapons made after others. Each bow of a step has a short sister, quicker and closer; and each rod has four
 * beast staves, one for each body a Naturalist may take. They cost, weigh and level as the one they come from.
 */
export const BEASTS: Record<BeastId, { pt: string; en: string; stone: string }> = {
  werewolf: { pt: "Lobisomem", en: "Werewolf", stone: "#b8c8ff" },
  bear: { pt: "Urso", en: "Bear", stone: "#ffa84a" },
  panther: { pt: "Pantera", en: "Panther", stone: "#b06aff" },
  ent: { pt: "Ente", en: "Ent", stone: "#7ae05a" },
};
export const BEAST_IDS = Object.keys(BEASTS) as BeastId[];
/** The steps whose bows and rods have twins. Those of the realms are added by their ending. */
const STEPS = ["wolf", "widow", "lord", "ancient", "tidal", "eclipse", "dawn"];
const stepOf = (id: string, what: "bow" | "rod"): string | null => {
  if (!id.endsWith(`_${what}`)) return null;
  const step = id.slice(0, -what.length - 1);
  return STEPS.includes(step) || /_(low|high)$/.test(step) ? step : null;
};
export const shortOf = (id: string): string | null => { const step = stepOf(id, "bow"); return step ? `${step}_shortbow` : null; };
export const stavesOf = (id: string): string[] => { const step = stepOf(id, "rod"); return step ? BEAST_IDS.map((beast) => `${step}_${beast}_staff`) : []; };

const shorten = (bow: ItemDef, id: string): ItemDef => ({
  ...bow, id, short: true, visual: { ...bow.visual, build: "light" }, range: 4, weight: Math.round(bow.weight * 0.7),
  name: bow.name.replace("Bow", "Short Bow"), namePt: bow.namePt?.replace("Arco", "Arco Curto"),
});
const awaken = (rod: ItemDef, id: string, beast: BeastId): ItemDef => ({
  ...rod, id, beast,
  name: rod.name.replace("Rod", `${BEASTS[beast].en} Staff`), namePt: rod.namePt?.replace("Cajado", `Cajado do ${BEASTS[beast].pt}`).replace("do Pantera", "da Pantera"),
  visual: { ...rod.visual, palette: { ...rod.visual.palette, accent: BEASTS[beast].stone, glow: BEASTS[beast].stone } },
});
/** Every twin of a list of items. */
export function twinsOf(items: Record<string, ItemDef>): Record<string, ItemDef> {
  const out: Record<string, ItemDef> = {};
  for (const [id, item] of Object.entries(items)) {
    const short = shortOf(id);
    if (short) out[short] = shorten(item, short);
    stavesOf(id).forEach((staff, i) => { out[staff] = awaken(item, staff, BEAST_IDS[i]); });
  }
  // The first ones, from the shop.
  if (items.hunter_bow) out.short_bow = { ...shorten(items.hunter_bow, "short_bow"), name: "Short Bow", namePt: "Arco Curto", value: 20 };
  if (items.snakebite_rod) out.wild_staff = { ...awaken(items.snakebite_rod, "wild_staff", "werewolf"), name: "Wild Werewolf Staff", namePt: "Cajado do Lobisomem Bravio" };
  return out;
}
