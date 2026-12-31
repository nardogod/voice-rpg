import { ITEMS, type NpcId } from "../content/data";
import { EMPTY, blend } from "./figures/brush";
import { dressed, type Body } from "./figures/dress";
import { figureCanvas } from "./sprite";
import { cast, heroSitting, marenSitting } from "./cast";
import { sit, type Sitting } from "./cast/studio";
import type { EquipmentState, ItemDef } from "../types";

/** Clothes in any colour, on the same paper doll the players use. */
const dyed = (base: ItemDef, primary: string, secondary: string, accent: string): ItemDef => ({ ...base, visual: { ...base.visual, palette: { primary, secondary, accent } } });
const outfit = (parts: Partial<EquipmentState>): EquipmentState => ({ head: null, armor: null, legs: null, boots: ITEMS.leather_boots, weapon: null, shield: null, ...parts });

const OUTFITS: Record<NpcId, () => EquipmentState> = {
  maren: () => outfit({ armor: dyed(ITEMS.mage_robe, "#3f7f86", "#e0c060", "#f7efd8"), weapon: ITEMS.snakebite_rod }),
  rurik: () => outfit({ head: dyed(ITEMS.steel_helmet, "#8d95a3", "#565d6e", "#d9483f"), armor: ITEMS.chain_armor, legs: ITEMS.leather_legs, weapon: ITEMS.training_spear, shield: ITEMS.tower_shield }),
  tilda: () => outfit({ head: dyed(ITEMS.leather_helmet, "#f7f0e4", "#d8c7a8", "#f7f0e4"), armor: dyed(ITEMS.mage_robe, "#f0e6d2", "#c4584a", "#c4584a") }),
  ines: () => outfit({ head: dyed(ITEMS.mage_hat, "#6b4a86", "#e0a83a", "#f3dfae"), armor: dyed(ITEMS.mage_robe, "#8a5aa6", "#3a2a52", "#f3dfae") }),
  borin: () => outfit({ head: dyed(ITEMS.leather_helmet, "#a5482f", "#7a3025", "#e0a83a"), armor: dyed(ITEMS.leather_armor, "#6d482c", "#33262a", "#e0a83a"), legs: ITEMS.leather_legs, weapon: ITEMS.mace }),
  sela: () => outfit({ head: dyed(ITEMS.leather_helmet, "#dfe8d8", "#8fae8a", "#dfe8d8"), armor: dyed(ITEMS.mage_robe, "#5f8f5a", "#dfe8d8", "#f6c945") }),
  aldemar: () => outfit({ head: dyed(ITEMS.warlord_helmet, "#e8c25a", "#a86a1c", "#6fd0ff"), armor: dyed(ITEMS.arcane_robe, "#4a5a9a", "#e8c25a", "#ffffff") }),
  nadir: () => outfit({ head: dyed(ITEMS.leather_helmet, "#3a7ac8", "#e8dcc0", "#ffd84a"), armor: dyed(ITEMS.leather_armor, "#c98a4a", "#5a3a24", "#ffe08a"), legs: ITEMS.leather_legs }),
  brisa: () => outfit({ head: dyed(ITEMS.leather_helmet, "#2a4a7a", "#d8e8f0", "#ffd84a"), armor: dyed(ITEMS.leather_armor, "#3a6a9a", "#1a2a4a", "#ffffff"), legs: ITEMS.leather_legs }),
  olavo: () => outfit({ head: dyed(ITEMS.leather_helmet, "#5a5a6a", "#3a3a4a", "#ffb04a"), armor: dyed(ITEMS.mage_robe, "#4a4a5e", "#ffb04a", "#fff0c0"), weapon: ITEMS.training_spear }),
  iris: () => outfit({ armor: dyed(ITEMS.mage_robe, "#5ab0b8", "#f0d8c0", "#ffffff") }),
  varga: () => outfit({ head: dyed(ITEMS.leather_helmet, "#7a3a2a", "#4a241c", "#ffd84a"), armor: dyed(ITEMS.leather_armor, "#8a5a3a", "#3a2a22", "#c83a3a"), legs: ITEMS.leather_legs, weapon: ITEMS.training_spear }),
  menina: () => outfit({ armor: dyed(ITEMS.mage_robe, "#f0e0a0", "#c88a4a", "#ffffff") }),
  lapis: () => outfit({ armor: dyed(ITEMS.mage_robe, "#f4f0ff", "#2a2838", "#ff4a6a") }),
  amaro: () => outfit({ head: dyed(ITEMS.leather_helmet, "#e8e0d8", "#a8a098", "#a81c34"), armor: dyed(ITEMS.mage_robe, "#f0ece4", "#a81c34", "#ffffff") }),
  tique: () => outfit({ head: dyed(ITEMS.leather_helmet, "#c8963a", "#5a3a18", "#7ae0ff"), armor: dyed(ITEMS.leather_armor, "#3a4a5a", "#c8963a", "#ffe07a"), legs: ITEMS.leather_legs, weapon: ITEMS.mace }),
  nuno: () => outfit({ head: dyed(ITEMS.leather_helmet, "#4a7ab0", "#2a4a7a", "#ffffff"), armor: dyed(ITEMS.mage_robe, "#d8f4ff", "#4a7ab0", "#ffb04a"), weapon: ITEMS.training_spear }),
  urze: () => outfit({ armor: dyed(ITEMS.mage_robe, "#7a3a6a", "#3a5a3a", "#8affc0"), weapon: ITEMS.snakebite_rod }),
  salete: () => outfit({ armor: dyed(ITEMS.arcane_robe, "#2a2430", "#a81c1c", "#ffd84a") }),
  lia: () => outfit({ head: dyed(ITEMS.leather_helmet, "#d9483f", "#8a2a24", "#ffd84a"), armor: dyed(ITEMS.leather_armor, "#e0c070", "#6b4a2c", "#ffffff"), legs: ITEMS.leather_legs, weapon: ITEMS.training_spear }),
  bento: () => outfit({ head: dyed(ITEMS.leather_helmet, "#6a6f8a", "#3a3f5a", "#ffd45a"), armor: dyed(ITEMS.leather_armor, "#5a6a9a", "#2f3458", "#ffd45a"), legs: ITEMS.leather_legs, weapon: ITEMS.training_spear }),
  zara: () => outfit({ armor: dyed(ITEMS.mage_robe, "#c8482e", "#ffb03a", "#fff0a8"), weapon: ITEMS.snakebite_rod }),
  nefa: () => outfit({ head: dyed(ITEMS.leather_helmet, "#e8d8b0", "#8a6a3a", "#3ab0c8"), armor: dyed(ITEMS.leather_armor, "#c89a5a", "#5a3a24", "#3ab0c8"), legs: ITEMS.leather_legs, weapon: ITEMS.training_spear }),
  omar: () => outfit({ head: dyed(ITEMS.mage_hat, "#2f6f6a", "#e8dcc0", "#ffd84a"), armor: dyed(ITEMS.mage_robe, "#e8dcc0", "#2f6f6a", "#ffd84a") }),
  duarte: () => outfit({ head: dyed(ITEMS.leather_helmet, "#8a2f4a", "#5a1f34", "#ffd84a"), armor: dyed(ITEMS.leather_armor, "#4a7a4a", "#6b4226", "#ffd84a"), legs: ITEMS.leather_legs }),
  livia: () => outfit({ head: dyed(ITEMS.mage_hat, "#3f8f6a", "#24503c", "#b8f0a0"), armor: dyed(ITEMS.mage_robe, "#4fa87a", "#24503c", "#f6e08a") }),
  caio: () => outfit({ head: dyed(ITEMS.leather_helmet, "#b8843a", "#6b4226", "#fff0c0"), armor: dyed(ITEMS.mage_robe, "#4a6a9a", "#c89a5a", "#fff0c0") }),
  dalva: () => outfit({ armor: dyed(ITEMS.leather_armor, "#8a4a2c", "#33262a", "#e0a83a"), legs: ITEMS.leather_legs, weapon: ITEMS.mace }),
  tomas: () => outfit({ head: dyed(ITEMS.leather_helmet, "#4a5a8a", "#2a3454", "#d8e0f0"), armor: dyed(ITEMS.leather_armor, "#c8a06a", "#6b4a2c", "#4a5a8a"), legs: ITEMS.leather_legs }),
  greta: () => outfit({ head: dyed(ITEMS.leather_helmet, "#3a4a2c", "#26301e", "#c9483a"), armor: dyed(ITEMS.leather_armor, "#55663a", "#2c3420", "#c9483a"), legs: ITEMS.leather_legs, weapon: ITEMS.training_spear }),
  joana: () => outfit({ head: dyed(ITEMS.leather_helmet, "#e0c070", "#a8843a", "#7aa84a"), armor: dyed(ITEMS.leather_armor, "#7aa84a", "#6b4a2c", "#f0e0a0"), legs: ITEMS.leather_legs }),
  elias: () => outfit({ head: dyed(ITEMS.mage_hat, "#3a4a9a", "#ffd84a", "#ffffff"), armor: dyed(ITEMS.mage_robe, "#3a4a9a", "#ffd84a", "#ffffff"), weapon: ITEMS.snakebite_rod }),
  otto: () => outfit({ head: dyed(ITEMS.steel_helmet, "#a88a5a", "#6b4a2c", "#e0c060"), armor: dyed(ITEMS.leather_armor, "#6a5a7a", "#3a3044", "#e0c060"), legs: ITEMS.leather_legs }),
  ildra: () => outfit({ head: dyed(ITEMS.mage_hat, "#ffd84a", "#7a4a1a", "#ffffff"), armor: dyed(ITEMS.arcane_robe, "#ffe9a8", "#b8842a", "#ffffff"), weapon: ITEMS.training_spear }),
  jacinto: () => outfit({ head: dyed(ITEMS.mage_hat, "#c83a7a", "#3a1430", "#ffd84a"), armor: dyed(ITEMS.arcane_robe, "#7a2a8a", "#ffb0d8", "#ffd84a"), legs: ITEMS.leather_legs }),
  aurora: () => outfit({ head: dyed(ITEMS.leather_helmet, "#ffffff", "#d8c890", "#ffd84a"), armor: dyed(ITEMS.mage_robe, "#f8f4e8", "#e0b84a", "#d63a44") }),
  salim: () => outfit({ head: dyed(ITEMS.leather_helmet, "#f2ece0", "#c98a4a", "#d9483f"), armor: dyed(ITEMS.mage_robe, "#d98a3a", "#7a2a62", "#ffe08a") }),
};

/** Who they are under the clothes. */
const BODIES: Record<NpcId, Body> = {
  nefa: { girl: true, branch: "hunter" }, bento: { branch: "guardian", beard: true }, lapis: { girl: true, branch: "curse" }, amaro: { branch: "curse", beard: true }, tique: { branch: "assassin" }, nuno: { branch: "guardian", beard: true }, urze: { girl: true, branch: "curse" }, salete: { girl: true, branch: "guardian" }, lia: { girl: true, branch: "classic" },
  duarte: { branch: "guardian", beard: true }, livia: { girl: true, branch: "naturalist" }, caio: { branch: "hunter" }, dalva: { girl: true, branch: "berserker" }, tomas: { branch: "elemental", beard: true },
  greta: { girl: true, branch: "guardian" }, joana: { girl: true, branch: "elemental" }, elias: { branch: "classic", beard: true }, otto: { branch: "berserker", beard: true }, aurora: { girl: true, branch: "classic" }, jacinto: { branch: "hunter", beard: true }, ildra: { girl: true, branch: "elemental" },
  maren: { girl: true, branch: "berserker" }, tilda: { girl: true, branch: "classic" }, ines: { girl: true, branch: "curse" }, sela: { girl: true, branch: "naturalist" },
  rurik: { branch: "guardian" }, borin: { branch: "berserker" }, aldemar: { branch: "curse", beard: true }, salim: { branch: "elemental" }, nadir: { branch: "hunter" }, brisa: { girl: true, branch: "hunter" }, olavo: { branch: "guardian", beard: true }, iris: { girl: true, branch: "classic" }, varga: { girl: true, branch: "berserker" }, menina: { girl: true, branch: "elemental" }, zara: { girl: true, branch: "elemental" }, omar: { branch: "classic", beard: true },
};

const worn = new Map<NpcId, EquipmentState>();
export function npcSitting(id: NpcId, frame: number): Sitting {
  if (id === "maren") return marenSitting(frame);
  let gear = worn.get(id);
  if (!gear) worn.set(id, (gear = OUTFITS[id]()));
  return heroSitting(gear, "south", frame % 2 ? "breathe" : "idle", 0, BODIES[id], id === "aldemar" ? "ghost" : undefined);
}

/** The same people for the scene, where they have a body. */
export function npcWho(id: NpcId): { gear: EquipmentState; body: Body; cape: number; ghost?: string } {
  let gear = worn.get(id);
  if (!gear) worn.set(id, (gear = OUTFITS[id]()));
  return { gear, body: BODIES[id], cape: 0, ...(id === "aldemar" ? { ghost: "#8ac8ff" } : {}) };
}

const canvases = new Map<string, HTMLCanvasElement>();
export function npcSprite(id: NpcId, frame: number): HTMLCanvasElement {
  if (cast.on) return sit(npcSitting(id, frame));
  const key = `${id}|${frame % 2}`;
  let sprite = canvases.get(key);
  if (!sprite) {
    const figure = dressed(OUTFITS[id](), "south", frame % 2 ? "breathe" : "idle", 0, BODIES[id]);
    // King Aldemar has been dead for a while.
    if (id === "aldemar") figure.c.forEach((color, i) => { if (color !== EMPTY) figure.c[i] = blend(color, 0xa8d8ff, 0.55); });
    canvases.set(key, (sprite = figureCanvas(figure)));
  }
  return sprite;
}
