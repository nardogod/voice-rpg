import { NEW_MONSTERS } from "./creatures";
import { DROPS } from "./drops";
import type { MonsterDraft, MonsterTemplate } from "../types";

const DRAFT: Record<string, MonsterDraft> = {
  ...NEW_MONSTERS,
  rat: {
    id: "rat",
    name: "Rat",
    namePt: "Rato",
    level: 1,
    weak: ["fire"],
    zone: "meadows",
    maxHp: 18,
    minAtk: 4,
    maxAtk: 6,
    xp: 18,
    minGold: 5,
    maxGold: 10,
    bodyColor: "#8d6e63",
    eyeColor: "#ff5252",
  },
  wolf: {
    id: "wolf",
    name: "Wolf",
    namePt: "Lobo",
    level: 2,
    wits: ["pack", "swift"],
    weak: ["fire"],
    resist: ["ice"],
    zone: "meadows",
    maxHp: 42,
    minAtk: 8,
    maxAtk: 12,
    xp: 34,
    minGold: 9,
    maxGold: 15,
    bodyColor: "#78909c",
    eyeColor: "#ffca28",
  },
  dwarf: {
    id: "dwarf",
    name: "Dwarf",
    namePt: "Anão",
    level: 4,
    wits: ["guard"],
    weak: ["ice"],
    resist: ["earth"],
    zone: "caves",
    maxHp: 88,
    minAtk: 14,
    maxAtk: 19,
    xp: 62,
    minGold: 15,
    maxGold: 24,
    bodyColor: "#a1887f",
    eyeColor: "#ffd54f",
  },
  dwarf_soldier: {
    id: "dwarf_soldier",
    name: "Dwarf Soldier",
    namePt: "Soldado Anão",
    level: 6,
    wits: ["guard", "throw"],
    weak: ["energy"],
    resist: ["fire"],
    zone: "caves",
    maxHp: 155,
    minAtk: 20,
    maxAtk: 27,
    xp: 100,
    minGold: 22,
    maxGold: 34,
    bodyColor: "#607d8b",
    eyeColor: "#ffab40",
  },
  orc: {
    id: "orc",
    name: "Orc",
    namePt: "Orc",
    level: 7,
    wits: ["rage", "charge"],
    weak: ["holy", "death"],
    zone: "havoc",
    maxHp: 205,
    minAtk: 24,
    maxAtk: 32,
    xp: 150,
    minGold: 28,
    maxGold: 44,
    bodyColor: "#558b2f",
    eyeColor: "#ff1744",
  },
  giant_spider: {
    id: "giant_spider",
    name: "Giant Spider",
    namePt: "Aranha Gigante",
    level: 9,
    wits: ["web", "venom"],
    weak: ["fire"],
    resist: ["earth"],
    zone: "havoc",
    maxHp: 275,
    minAtk: 32,
    maxAtk: 41,
    xp: 220,
    minGold: 45,
    maxGold: 70,
    bodyColor: "#37474f",
    eyeColor: "#ff1744",
  },
  orc_warlord: {
    id: "orc_warlord",
    name: "Orc Warlord",
    namePt: "Senhor da Guerra",
    boss: true,
    level: 12,
    wits: ["charge", "rage", "guard", "throw"],
    weak: ["ice"],
    resist: ["fire"],
    zone: "havoc",
    maxHp: 660,
    minAtk: 39,
    maxAtk: 49,
    xp: 900,
    minGold: 250,
    maxGold: 400,
    bodyColor: "#8a2f2a",
    eyeColor: "#ffd54f",
  },
};

const between = (level: number, from: number, to: number): number => Math.max(0, Math.min(1, (level - from) / (to - from)));
/** Past the Brink nothing is tame: whoever goes there has every spell, and the realms bite accordingly. */
export const fierceAt = (level: number): number => 1 + between(level, 30, 34) * 0.15 + between(level, 50, 60) * 0.45;
/** From level 12 on the wild asks for the gear of its own level. Bosses have numbers of their own. */
export function hardship(level: number): { hp: number; atk: number } {
  const deep = Math.max(0, Math.min(1, (level - 11) / 4));
  return { hp: (1 + deep * 0.2) * (1 + between(level, 30, 34) * 0.2), atk: (1 + deep * 0.1) * fierceAt(level) };
}
export const MONSTERS: Record<string, MonsterTemplate> = Object.fromEntries(
  Object.entries(DRAFT).map(([id, tpl]) => {
    const { hp, atk } = hardship(tpl.boss ? 0 : tpl.level);
    // Harder prey pays better.
    const worth = tpl.boss ? 1 : 1 + between(tpl.level, 30, 34) * 0.25;
    return [id, { ...tpl, drops: DROPS[id], maxHp: Math.round(tpl.maxHp * hp), xp: Math.round(tpl.xp * worth), minGold: Math.round(tpl.minGold * worth), maxGold: Math.round(tpl.maxGold * worth), minAtk: Math.round(tpl.minAtk * atk), maxAtk: Math.round(tpl.maxAtk * atk) }];
  }),
);
