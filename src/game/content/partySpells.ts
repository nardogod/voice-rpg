import type { BranchId, SpellDef } from "../types";

/**
 * What a healer does for the others. Alone they still have attacks, heals and shields of their own;
 * these are the reason a party wants one. Every one of them uses the spell of the turn, so in a
 * fight there is a choice to make: strike, heal, protect or strengthen.
 */
export type AidKind = "heal" | "ward" | "bless" | "cleanse" | "regen" | "revive" | "prism";

export interface PartySpellDef {
  spell: SpellDef;
  aid: AidKind;
  branch?: BranchId;
  level: number;
  gold: number;
  /** Everybody near, the healer included, instead of one person. */
  everyone?: boolean;
  /** With nobody around, it works on the healer. */
  selfToo?: boolean;
  /** Real time until it can be cast again: a friend's fight has its own turns. */
  waitMs: number;
}

const entry = (
  id: string,
  [namePt, name]: [string, string],
  aid: AidKind,
  level: number,
  gold: number,
  manaCost: number,
  [minVal, maxVal]: [number, number],
  waitMs: number,
  [pt, en]: [string, string],
  aliases: string[],
  rest: Partial<Pick<PartySpellDef, "branch" | "everyone" | "selfToo">> = {},
): PartySpellDef => ({
  aid, level, gold, waitMs, ...rest,
  spell: { id, name, namePt, level, goldCost: gold, manaCost, kind: aid === "ward" ? "shield" : maxVal > 0 ? "heal" : "buff", minVal, maxVal, fxColor: "#2ecc71", blurb: { pt, en }, aliases },
});

export const PARTY_SPELLS: PartySpellDef[] = [
  entry("exura_sio", ["Exura Sio", "Exura Sio"], "heal", 4, 100, 10, [18, 24], 1200, ["Cura quem do grupo está mais ferido por perto.", "Heals the most wounded party member nearby."], ["exura sio", "sio", "curar amigo", "heal friend"]),
  entry("exura_gran_sio", ["Exura Gran Sio", "Exura Gran Sio"], "heal", 8, 350, 17, [36, 46], 1200, ["Cura forte em quem do grupo está mais ferido.", "Strong heal on the most wounded party member."], ["exura gran sio", "gran sio"]),
  entry("exura_vis_sio", ["Exura Vis Sio", "Exura Vis Sio"], "heal", 12, 800, 28, [70, 88], 1200, ["A maior cura de amigo que existe.", "The greatest heal there is for a friend."], ["exura vis sio", "vis sio"], { branch: "classic" }),
  entry("purity", ["Purificação", "Purification"], "cleanse", 5, 140, 8, [10, 14], 3000, ["Tira veneno e teia de um aliado e cura um pouco. Sozinho, limpa você.", "Removes poison and web from an ally and heals a little. Alone, it cleans you."], ["purificar", "purificacao", "limpar", "tirar maldicao", "cleanse", "purification"], { selfToo: true }),
  entry("bastion", ["Proteger Aliado", "Protect Ally"], "ward", 5, 140, 12, [0, 0], 14000, ["Um aliado recebe metade do dano por 3 turnos.", "An ally takes half damage for 3 turns."], ["proteger aliado", "proteger amigo", "protect ally", "protect friend"], { branch: "classic" }),
  entry("glory", ["Bênção de Guerra", "War Blessing"], "bless", 6, 200, 12, [0, 0], 18000, ["Um aliado bate 50% mais forte por 3 turnos.", "An ally hits 50% harder for 3 turns."], ["bencao de guerra", "abencoar", "war blessing", "bless"], { branch: "classic" }),
  entry("miracle", ["Ressurreição", "Resurrection"], "revive", 9, 450, 40, [0, 0], 180000, ["Levanta um aliado caído ali mesmo, com 40% da vida e o XP que ele perdeu.", "Raises a fallen ally on the spot, with 40% health and the XP they lost."], ["ressuscitar", "ressurreicao", "reviver amigo", "resurrect", "resurrection", "revive friend"], { branch: "classic" }),
  entry("harmony", ["Cura em Grupo", "Group Heal"], "heal", 10, 550, 30, [34, 44], 6000, ["Cura todo o grupo por perto, você também.", "Heals the whole party nearby, you included."], ["cura em grupo", "curar grupo", "group heal", "mass healing"], { branch: "classic", everyone: true }),
  entry("prism_veil", ["Véu de Prisma", "Prism Veil"], "prism", 7, 260, 20, [0, 0], 4000, ["Segura parte da magia dos monstros contra o grupo todo por 10 turnos, seus e deles. Cresce com o nível de magia.", "Holds back part of the monsters' magic against the whole party for 10 turns, yours and theirs. Grows with magic level."], ["veu de prisma", "prism veil"], { everyone: true }),
  entry("springtime", ["Seiva da Vida", "Sap of Life"], "regen", 6, 200, 15, [10, 14], 9000, ["O grupo todo se cura agora e por mais 3 turnos de luta, você também.", "The whole party heals now and for 3 more turns of fighting, you included."], ["seiva da vida", "sap of life"], { branch: "naturalist", everyone: true }),
];

export const partySpell = (id: string): PartySpellDef | undefined => PARTY_SPELLS.find((found) => found.spell.id === id);
