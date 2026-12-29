import { MONSTERS } from "./monsters";
import { INITIAL_SPAWNS } from "./world";
import type { MapMonster, QuestState } from "../types";

/** Everything the game is made of, by subject. The rest of the code imports it from here. */
export * from "./items";
export * from "./branches";
export * from "./vocations";
export * from "./spells";
export * from "./monsters";
export * from "./world";

export function createInitialMonsters(): MapMonster[] {
  return INITIAL_SPAWNS.map((s) => {
    const tpl = MONSTERS[s.templateId];
    return {
      uid: s.uid,
      templateId: s.templateId,
      x: s.x,
      y: s.y,
      hp: tpl.maxHp,
      maxHp: tpl.maxHp,
    };
  });
}

export function createInitialQuests(): QuestState[] {
  return [
    {
      id: "q_meadows",
      title: "Hunt 3 Rats or Wolves in Green Meadows",
      titlePt: "Caçar 3 Ratos ou Lobos nos Campos Verdes",
      targetIds: ["rat", "wolf"],
      required: 3,
      progress: 0,
      rewardGold: 60,
      rewardXp: 60,
      completed: false,
    },
    {
      id: "q_caves",
      title: "Defeat 2 Dwarves in Dwarf Caves",
      titlePt: "Derrotar 2 Anões nas Cavernas",
      targetIds: ["dwarf", "dwarf_soldier"],
      required: 2,
      progress: 0,
      rewardGold: 120,
      rewardXp: 110,
      completed: false,
    },
    {
      id: "q_havoc",
      title: "Slay 1 Orc or Giant Spider in Plains of Havoc",
      titlePt: "Abater 1 Orc ou Aranha Gigante nas Planícies do Caos",
      targetIds: ["orc", "giant_spider"],
      required: 1,
      progress: 0,
      rewardGold: 220,
      rewardXp: 220,
      completed: false,
    },
  ];
}
