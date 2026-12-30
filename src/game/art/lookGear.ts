import { ITEMS } from "../content/data";
import { SKINS, type Skin } from "../content/looks";
import type { EquipmentState } from "../types";
import { TONES } from "./figures/tones";
import type { Body } from "./figures/dress";

/** A skin of Jacinto as the painters want it: clothes in its colours, and the body under them. */
const dress = ({ head, bare, armor, weapon, shield, dye, herDye }: Skin, girl: boolean): EquipmentState => {
  const [chest, trim, detail, legs, feet] = (girl && herDye) || dye;
  const dyed = (id: string, primary: string, secondary = trim) => ({ ...ITEMS[id], visual: { ...ITEMS[id].visual, palette: { primary, secondary, accent: detail } } });
  return { head: head && !(girl && bare) ? dyed(head, chest) : null, armor: dyed(armor, chest), legs: dyed("leather_legs", legs), boots: dyed("leather_boots", feet), weapon: weapon ? ITEMS[weapon] : null, shield: shield ? dyed(shield, chest) : null };
};
const BONE = [0x4a4030, 0xb4b8a0, 0xdccfb2, 0xe6dcc4, 0xf4ecd8] as const;
const madeOf = ({ branch, beard, bone, hair }: Skin["body"], girl: boolean): Body => ({ branch, girl, ...(beard && !girl ? { beard } : {}), ...(bone ? { skin: BONE } : {}), ...(hair ? { hair: [0x1a1424, hair[girl ? 1 : 0], hair[girl ? 1 : 0], hair[girl ? 1 : 0], 0xffffff] as const } : {}) });
const BODIES = new Map(SKINS.flatMap(({ id, body }) => [false, true].map((girl) => [`${id}${girl}`, madeOf(body, girl)] as const)));
const GEARS = new Map(SKINS.flatMap((skin) => [false, true].map((girl) => [`${skin.id}${girl}`, dress(skin, girl)] as const)));
export const gearOf = (skin: Skin, girl: boolean): EquipmentState => GEARS.get(`${skin.id}${girl}`)!;
/** With the colour of the skin of whoever wears it, unless there is no skin left. */
export const bodyOf = (skin: Skin, girl: boolean, tone?: number): Body => { const body = BODIES.get(`${skin.id}${girl}`)!; return tone === undefined || skin.body.bone ? body : { ...body, skin: TONES[tone] }; };
