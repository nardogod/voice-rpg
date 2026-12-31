import { eachZone, type RealmId } from "../content/realms";
import { isDeep, isRoom, isTurned, zoneAt } from "../content/data";
import type { ZoneId } from "../types";
import { rockTheme } from "./figures/scene";

/**
 * How the weather weighs on each place of the open land. `cloud` is how grey the day is and `lamps` whether
 * they burn by day; `tone` is what the painted soils are multiplied by. The desert stays bright: with
 * everything dark, nothing is.
 */
export interface Climate { cloud: number; lamps: boolean; tone: readonly [number, number, number]; /** What paving is cut from, against the grey stone of the Vale. */ stone?: readonly [number, number, number] }
const VALE: Climate = { cloud: 0.62, lamps: false, tone: [0.7, 0.68, 0.66] };
const TOWN: Climate = { cloud: 1, lamps: true, tone: [0.62, 0.6, 0.58] };
const DESERT: Climate = { cloud: 0.12, lamps: false, tone: [0.8, 0.74, 0.7], stone: [2.1, 1.72, 1.2] };
const ICE: Climate = { cloud: 0.5, lamps: false, tone: [0.74, 0.77, 0.82], stone: [0.95, 1.05, 1.22] };
const EMBER: Climate = { cloud: 0.8, lamps: false, tone: [0.74, 0.68, 0.66] };
const REEF: Climate = { cloud: 0.4, lamps: false, tone: [0.72, 0.72, 0.72] };
const NIGHTLY: Climate = { cloud: 0.7, lamps: true, tone: [0.7, 0.68, 0.76] };
const REALM_AIR: Record<RealmId, Climate> = {
  draft: { cloud: 0.15, lamps: true, tone: [0.96, 0.95, 1] }, body: { cloud: 0.3, lamps: true, tone: [1, 0.72, 0.66] }, works: { cloud: 0.5, lamps: true, tone: [0.92, 0.76, 0.5] }, upper: { cloud: 0, lamps: false, tone: [0.86, 0.96, 1] },
  spore: { cloud: 0.8, lamps: true, tone: [0.56, 0.7, 0.72] }, court: { cloud: 0.9, lamps: true, tone: [0.82, 0.62, 0.56] }, hush: { cloud: 1, lamps: true, tone: [0.6, 0.56, 0.78] }, school: { cloud: 0.45, lamps: true, tone: [0.82, 0.8, 0.98] },
};
const OWN: Partial<Record<ZoneId, Climate>> = { ...eachZone(({ id }) => REALM_AIR[id]), village: TOWN, greyport: { ...ICE, cloud: 0.8, lamps: true }, lastport: { ...REEF, cloud: 0.7, lamps: true }, mirage: { ...DESERT, lamps: false },
  homeport: { ...VALE, cloud: 0.4, lamps: true }, thunder: { cloud: 1, lamps: true, tone: [0.56, 0.58, 0.7] }, amber: { cloud: 0.1, lamps: false, tone: [0.98, 0.8, 0.5] }, homestead: { cloud: 0.75, lamps: true, tone: [0.7, 0.72, 0.74] },
  ribs: { cloud: 0.35, lamps: false, tone: [0.86, 0.8, 0.72] }, brink: { cloud: 0.2, lamps: false, tone: [0.92, 0.9, 0.98] },
};
const THEMES = { plain: VALE, desert: DESERT, ice: ICE, ember: EMBER, eclipse: NIGHTLY, glass: REEF, reef: REEF, honey: DESERT, amber: DESERT, abyss: NIGHTLY, paper: ICE, flesh: DESERT, brass: DESERT, sky: ICE, spore: NIGHTLY, ash: EMBER, void: NIGHTLY } as const;

/** Whether the ground here belongs to the open land, which wears the grim look. */
export const isOpenLand = (x: number, y: number): boolean => !isTurned(y) && !isRoom(y) && !isDeep(y) && x >= 0 && y >= 0;
export function climateAt(x: number, y: number): Climate | null {
  const [tx, ty] = [Math.round(x), Math.round(y)];
  return isOpenLand(tx, ty) ? OWN[zoneAt(tx, ty)] ?? THEMES[rockTheme(tx, ty)] : null;
}
