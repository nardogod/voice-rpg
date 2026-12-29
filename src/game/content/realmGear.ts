import { ring, wear, weapon } from "./craftItems";
import { REALMS, type Realm } from "./realms";
import type { ItemDef, ItemPalette, PerkKind, WeaponFamily } from "../types";

/**
 * What is worn from level 31 to 100: two whole wardrobes for each realm. The first lies with those of the open land,
 * the finer one with those of the hall and of the far end; only the finer one carries the gift of its realm.
 */
type Names = [en: string, pt: string];
export type Step = "low" | "high";
export const stepLevel = (realm: Realm, step: Step): number => realm.from + (step === "low" ? 4 : 9);
const FAMILIES: [WeaponFamily, Names][] = [["sword", ["Sword", "Espada"]], ["axe", ["Axe", "Machado"]], ["club", ["Mace", "Maça"]], ["bow", ["Bow", "Arco"]], ["spear", ["Spear", "Lança"]], ["dagger", ["Dagger", "Adaga"]], ["wand", ["Wand", "Varinha"]], ["rod", ["Rod", "Cajado"]]];
const SLOTS = ["helmet", "armor", "legs", "boots"] as const;
const MAKES = {
  plate: { names: [["Helm", "Elmo"], ["Plate", "Peitoral"], ["Greaves", "Grevas"], ["Boots", "Botas"]], guard: [18, 28, 19, 13], weight: [28, 105, 55, 24] },
  leather: { names: [["Hood", "Capuz"], ["Coat", "Casaco"], ["Trousers", "Calça"], ["Shoes", "Sapatos"]], guard: [15, 25, 17, 12], weight: [9, 40, 20, 10] },
  cloth: { names: [["Hat", "Chapéu"], ["Robe", "Manto"], ["Skirt", "Saiote"], ["Slippers", "Sandálias"]], guard: [9, 14, 10, 7], weight: [9, 22, 14, 8] },
} as const satisfies Record<string, { names: readonly (readonly [string, string])[]; guard: readonly number[]; weight: readonly number[] }>;
const POWER = [46, 59, 44, 38], MAGIC = [5, 8, 5, 3], MANA = [2, 3, 1, 1];
type Row = [string, ItemDef];

function wardrobe(realm: Realm, step: Step): Row[] {
  const level = stepLevel(realm, step);
  const far = level / 30;
  const [hit, power, guard] = [far ** 0.9, far ** 0.8, far ** 0.62];
  const suffix = realm[step];
  const [primary, secondary, accent] = realm.palette[step === "low" ? 0 : 1];
  const palette: ItemPalette = { primary, secondary, accent };
  const id = (what: string) => `${realm.id}_${step}_${what}`;
  const name = ([en, pt]: readonly [string, string]): Names => [`${suffix[1]} ${en}`, `${pt} ${suffix[0]}`];
  const n = (value: number, by: number) => Math.round(value * by);
  const gifts = step === "high" ? [{ kind: realm.gift[0] as PerkKind, value: realm.gift[1] }] : undefined;
  const more = gifts ? { gifts } : {};
  const resist = { [realm.element]: step === "low" ? 6 : 8 };
  const out: Row[] = FAMILIES.map(([family, names]): Row => {
    const vocation = family === "wand" ? "mage" : family === "rod" ? "healer" : ["bow", "spear", "dagger"].includes(family) ? "archer" : "knight";
    const strike: [number, number, number] = family === "club" ? [n(20, hit), n(29, hit), n(32, hit)] : family === "wand" || family === "rod" ? [n(42, hit), n(67, hit), n(54, hit)] : family === "axe" ? [n(41, hit), n(66, hit), n(75, hit)] : family === "spear" ? [n(48, hit), n(64, hit), n(79, hit)] : [n(46, hit), n(61, hit), n(75, hit)];
    const own: Partial<ItemDef> = family === "sword" ? { defense: n(19, guard), weight: 44 } : family === "axe" ? { defense: n(16, guard), weight: 46 } : family === "club" ? { defense: n(21, guard), stun: Math.min(48, 40 + Math.floor(level / 14)), weight: 44 } : family === "bow" ? { range: 6 } : family === "spear" ? { range: 5, weight: 22 } : family === "dagger" ? { weight: 12 } : { range: 3, spellBonus: n(family === "wand" ? 27 : 32, power) };
    return weapon(id(family), name(names), level, family, vocation, strike, palette, { ...own, element: realm.element, value: 400 + level * 60, ...more });
  });
  for (const [make, { names, guard: guards, weight }] of Object.entries(MAKES) as [keyof typeof MAKES, (typeof MAKES)[keyof typeof MAKES]][]) SLOTS.forEach((slot, i) => {
    const cloth = make === "cloth";
    const shape = cloth && slot === "helmet" ? "hat" : cloth && slot === "armor" ? "robe" : slot;
    const [key, item] = wear(id(`${make}_${slot}`), name(names[i]), slot, n(guards[i], guard), weight[i], palette, n(POWER[i], power), {
      minLevel: level, make, value: 300 + level * 45, resist, ...(cloth ? { magicLevel: n(MAGIC[i], far ** 0.7), manaRegen: n(MANA[i], far ** 0.6) } : {}), ...(slot === "armor" ? more : {}),
    }, shape);
    out.push([key, { ...item, visual: { shape, palette: cloth ? { primary: accent, secondary: primary, accent: secondary } : palette, ...(make === "plate" ? { finish: "metal" as const } : {}) } }]);
  });
  out.push(wear(id("shield"), name(["Shield", "Escudo"]), "shield", n(21, guard), 84, palette, n(38, power), { minLevel: level, resist, value: 300 + level * 45 }));
  out.push(ring(id("ring"), name(["Ring", "Anel"]), level, n(15, guard), n(46, power), palette));
  return out;
}
const amulet = (id: string, [pt, en]: readonly [string, string], minLevel: number, palette: ItemPalette, element: string, gifts: [PerkKind, number][]): Row => [id, { id, name: en, namePt: pt, kind: "amulet", weight: 1, power: Math.round(35 * (minLevel / 30) ** 0.8), resist: { [element]: 18, death: 10, energy: 10 }, minLevel, visual: { shape: "amulet", palette }, value: 800 + minLevel * 90, aliases: [en.toLowerCase(), pt.toLowerCase()], gifts: gifts.map(([kind, value]) => ({ kind, value })) }];
const potion = (id: string, en: string, pt: string, restores: Partial<ItemDef>, value: number, primary: string, secondary: string, accent: string): Row => [id, { id, name: en, namePt: pt, kind: "consumable", weight: 3.6, visual: { shape: "potion", palette: { primary, secondary, accent } }, value, aliases: [en.toLowerCase(), pt.toLowerCase()], ...restores }];

export const charmOf = (realm: Realm): string => `${realm.id}_charm`;
/** Every piece of a step, by what it is. */
export const piecesOf = (realm: Realm, step: Step): string[] => [...FAMILIES.map(([family]) => `${realm.id}_${step}_${family}`), ...Object.keys(MAKES).flatMap((make) => SLOTS.map((slot) => `${realm.id}_${step}_${make}_${slot}`)), `${realm.id}_${step}_shield`, `${realm.id}_${step}_ring`];
export const REALM_GEAR: Record<string, ItemDef> = Object.fromEntries([
  ...REALMS.flatMap((realm) => [...wardrobe(realm, "low"), ...wardrobe(realm, "high"), amulet(charmOf(realm), realm.boss.charm, realm.boss.level, { primary: realm.boss.colors[0], secondary: realm.palette[0][1], accent: realm.boss.colors[1] }, realm.element, realm.boss.gifts)]),
  ...REALMS.map(({ spoil: { id, names, colors }, from }): Row => [id, { id, name: names[1], namePt: names[0], kind: "product", weight: 1, value: 700 + from * 22, visual: { shape: "gem", palette: { primary: colors[0], secondary: colors[1], accent: colors[2] } }, aliases: [] }]),
  potion("elixir_health", "Elixir of Health", "Elixir de Vida", { healHp: 290 }, 260, "#ff2a5a", "#4a0018", "#fff0c0"),
  potion("elixir_mana", "Elixir of Mana", "Elixir de Mana", { healMana: 260 }, 260, "#3a5aff", "#0a0a4a", "#c0ffff"),
  potion("nectar_health", "Nectar of Health", "Néctar de Vida", { healHp: 400 }, 480, "#ff7ab0", "#5a1030", "#ffffff"),
  potion("nectar_mana", "Nectar of Mana", "Néctar de Mana", { healMana: 440 }, 480, "#a08aff", "#1c0a5a", "#ffffff"),
]);
/** The potion for each stretch of the road past level 30. */
export const potionFor = (level: number, what: "health" | "mana"): string => (level < 45 ? `great_${what}_potion` : level < 72 ? `elixir_${what}` : `nectar_${what}`);
