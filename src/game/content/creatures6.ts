import { loreOf, spell, templatesOf, type Entry } from "./creatures2";
import { REALMS, blowAt, lifeAt, payAt, type RealmBeast } from "./realms";
import { TOMB_BEASTS } from "./tombs";
import type { ZoneId } from "../types";

/** The beasts of the seven realms (realms.ts). Health, blow and pay follow from the level; a lord is worth several. */
const round = (value: number, to = 10) => Math.round(value / to) * to;
export const strengthAt = (level: number, kind: "common" | "boss" | "lord"): Pick<Entry, "hp" | "atk" | "xp" | "gold"> => {
  const [hp, atk, xp, gold] = { common: [1, 1, 1, 0.2], boss: [2.5, 0.9, 3.4, 0.3], lord: [5.4, 0.92, 6.4, 0.24] }[kind];
  const pay = round(payAt(level) * xp);
  return { hp: round(lifeAt(level) * hp), atk: [Math.round(blowAt(level) * atk * 0.91), Math.round(blowAt(level) * atk * 1.09)], xp: pay, gold: [round(pay * gold * 0.8), round(pay * gold * 1.2)] };
};
const entry = (realm: string, beast: RealmBeast, boss: boolean): Entry => ({
  id: beast.id, names: [...beast.names], level: beast.level, zone: `${realm}_${beast.part}` as ZoneId, ...strengthAt(beast.level, boss ? "boss" : "common"),
  wits: beast.wits, weak: beast.weak, resist: beast.resist, magic: spell(...beast.magic), colors: beast.colors, type: beast.type, lore: [...beast.lore], ...(boss ? { boss: true } : {}),
});
export const REALM_ENTRIES: Entry[] = REALMS.flatMap(({ id, beasts, boss }) => [...beasts.map((beast) => entry(id, beast, false)), entry(id, boss, true)]);
/** The dead of the Necropolis (tombs.ts) follow the same measure. */
const TOMB_ENTRIES: Entry[] = TOMB_BEASTS.map(({ id, names, level, zone, wits, weak, resist, magic, colors, type, lore }) => ({ id, names, level, zone, ...strengthAt(level, "common"), wits, weak, resist, magic: spell(...magic), colors, type, lore }));
export const REALM_MONSTERS = templatesOf([...REALM_ENTRIES, ...TOMB_ENTRIES]);
export const REALM_LORE = loreOf([...REALM_ENTRIES, ...TOMB_ENTRIES]);
export const REALM_LOOK: Record<string, { of: string; size: number; colors: [string, string]; as?: string }> = Object.fromEntries([...REALMS.flatMap(({ beasts, boss }) => [...beasts, boss]), ...TOMB_BEASTS].map(({ id, of, size, colors, as }) => [id, { of, size, colors, ...(as ? { as } : {}) }]));
