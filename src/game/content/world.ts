import type { TileType, ZoneId } from "../types";

/**
 * The world: fifteen screens on one grid, who lives there and what lies on the ground. Everything is
 * plain data, so a new screen only needs a map, an entry in SCREENS and a zone.
 */
export const TILE_PX = 32;
/** The camera shows one screen at a time; walking off an edge moves to the next one. */
export const VIEW_W = 18;
export const VIEW_H = 12;

export const SCREENS = [
  { id: "vale", col: 0, row: 0, name: "Vale", namePt: "Vale", level: "1–7", sky: true },
  { id: "mine", col: 1, row: 0, name: "Abandoned Mine", namePt: "Mina Abandonada", level: "4–9", sky: false },
  { id: "lair", col: 2, row: 0, name: "Dragon's Lair", namePt: "Covil do Dragão", level: "13+", sky: false },
  { id: "forest", col: 0, row: 1, name: "Wolf Forest", namePt: "Floresta dos Lobos", level: "2–4", sky: true },
  { id: "warroad", col: 1, row: 1, name: "War Road", namePt: "Estrada da Guerra", level: "6–9", sky: true },
  { id: "fortress", col: 2, row: 1, name: "Orc Fortress", namePt: "Fortaleza Orc", level: "9–12", sky: true },
  { id: "swamp", col: 0, row: 2, name: "Mist Swamp", namePt: "Pântano da Névoa", level: "2–4", sky: true },
  { id: "crypt", col: 1, row: 2, name: "Forgotten Crypt", namePt: "Cripta Esquecida", level: "5–10", sky: false },
  { id: "desert", col: 2, row: 2, name: "Minotaur Desert", namePt: "Deserto dos Minotauros", level: "8–10", sky: true },
  { id: "glacier", col: 0, row: 3, name: "Mute Glacier", namePt: "Geleira Muda", level: "15–18", sky: true },
  { id: "sanctum", col: 1, row: 3, name: "Temple of the Eclipse", namePt: "Templo do Eclipse", level: "17–20", sky: false },
  { id: "ashlands", col: 2, row: 3, name: "Slag Lands", namePt: "Terras de Escória", level: "13–16", sky: true },
  { id: "reef", col: 0, row: 4, name: "The Dry Reef", namePt: "Recife Seco", level: "19–21", sky: true },
  { id: "garden", col: 1, row: 4, name: "The Glass Garden", namePt: "Jardim de Vidro", level: "22–25", sky: true },
  { id: "citadel", col: 2, row: 4, name: "The Broken Citadel", namePt: "Cidadela Partida", level: "26–30", sky: false },
] as const;

/** Rooms of the dungeons people walk through, below the world on the same grid and off its map. */
export const ROOMS = [
  { id: "belfry1", col: 0, row: 5 },
  { id: "belfry2", col: 1, row: 5 },
  { id: "belfry3", col: 2, row: 5 },
  { id: "maze1", col: 0, row: 6 },
  { id: "maze2", col: 1, row: 6 },
  { id: "maze3", col: 2, row: 6 },
] as const;
type ScreenId = (typeof SCREENS)[number]["id"] | (typeof ROOMS)[number]["id"];
const ALL_SCREENS: readonly { id: ScreenId; col: number; row: number }[] = [...SCREENS, ...ROOMS];

/** The whole world is one grid, so distance, reach and collisions work the same everywhere. */
export const MAP_W = VIEW_W * 3;
/** Where the open world ends and the dungeon rooms begin. */
export const WORLD_H = VIEW_H * 5;
export const MAP_H = VIEW_H * 7;

// Legend:
// C cave_wall   f cave_floor  T torch      L lava        k crypt_floor  K tomb
// g grass       t tree        d dirt       W water       h dark_grass   X dead_tree
// # wall        . cobble      H house      F fountain    M merchant     B board
// i snow         a basalt (cold lava)
// O way into a dungeon   D barred door   $ chest
// m mud         b bog         s sand       c cactus      P palisade     E tent   G gate
const LEGEND: Record<string, TileType> = {
  C: "cave_wall", f: "cave_floor", T: "torch", L: "lava", k: "crypt_floor", K: "tomb",
  g: "grass", t: "tree", d: "dirt", W: "water", h: "dark_grass", X: "dead_tree",
  "#": "wall", ".": "cobble", H: "house", F: "fountain", M: "merchant", B: "board",
  i: "snow", a: "basalt",
  m: "mud", b: "bog", s: "sand", c: "cactus", P: "palisade", E: "tent", G: "gate",
  O: "crawl_door", D: "crawl_gate", $: "chest",
};
export const charToTile = (ch: string): TileType => LEGEND[ch] ?? "grass";

const MAPS: Record<ScreenId, string[]> = {
  /** Village in the southwest, dwarf caves above it, roads south to the forest and east to the mine. */
  vale: [
    "CCCCCCCCCtgdhhhhXh",
    "CTffffffCggdghhhhh",
    "CfffffffCtgdhhXhhh",
    "CffTffffCggdhhhhhX",
    "CfffffffCggddhhhhh",
    "CCCfffCCCtgddddddd",
    "###fff####gddddddd",
    "#H....B..#gdgWWghX",
    "#...F....dddWWWghh",
    "#..M....H#ddgWWghh",
    "#H.......#ddggghhX",
    "##########ddhhhhXt",
  ],
  mine: [
    "CCCCCCCCCCCCCCCCCC",
    "CCffffCCCCffffffCC",
    "CTffffffCffTffffTC",
    "CffffffffffffffffC",
    "CCfffCCCfffCCffffC",
    "fffffCWWCffCCCfffC",
    "ffffTCWWCfffCffffC",
    "CfffffCCffffffffCC",
    "CCffffffffCfffffCC",
    "CTffCfffffCCfffTCC",
    "CCffCCffCCCCCffCCC",
    "CCCCCCCCCCCCCffCCC",
  ],
  lair: [
    "CCCCCCCCCCCCCCCCCC",
    "CCLLLffffffffLLLCC",
    "CLLLfffffffffffLLC",
    "CLLffffffffffffLLC",
    "CLfffffffffffffffC",
    "CfffLLffffffLLfffC",
    "CfffLLLffffLLLfffC",
    "CTfffLLffffLLfffTC",
    "CCffffffffffffffCC",
    "CCCCffffffffffCCCC",
    "CCCCCCCTffTCCCCCCC",
    "CCCCCCCCffCCCCCCCC",
  ],
  forest: [
    "ttttttttttddtttttt",
    "tggggtgggggdggtggt",
    "tgggggtgggddgggggt",
    "tggWWWggggdgggtggt",
    "tgWWWWWgggddggggtt",
    "tgWWWWWWgggddddddd",
    "tggWWWWggtggdddddd",
    "tgggWWggggddgtggtt",
    "tgtgggggddddggggtt",
    "tggggddddggggtgggt",
    "tggtgddggtggggggXt",
    "tttttddttttttttttt",
  ],
  /** Orc land. Its east end is the gate of the fortress. */
  warroad: [
    "XttXhhtthhtXtddtXt",
    "thhhhhhhhhXhhddhht",
    "XhEhhhPPPPhhhddhPP",
    "thhhhhPEhPhhhhdhPP",
    "thXhhhPhhhhhhhdhPP",
    "dddddddddddddddddG",
    "ddddhhhddddddddddG",
    "thhdhXhhddhhEhhhPP",
    "XhhhhhhhddhhhhhhPP",
    "thEhhhhhddPPPhhhhX",
    "thhhXhhhddPEhhhXht",
    "XttttXttddtXtttXtt",
  ],
  /** Throne room in the middle, dragon stairs to the north. */
  fortress: [
    "PPPPPPPPddPPPPPPPP",
    "PEdddPPdddddPddddP",
    "PddddPddddddPdEddP",
    "PdEddddddddddddddP",
    "PPPPdddPPPPddddPPP",
    "dddddddPTdddddddEP",
    "dddddddPddddddddTP",
    "PPPPdddPPPdddPPPPP",
    "PddddddddPdddPdddP",
    "PdEdddEddddddddddP",
    "PddddddddPdddPddTP",
    "PPPPPPPPPPPPPPPPPP",
  ],
  swamp: [
    "tttttmmttttttttttt",
    "tmmmmmmmbbmmmtmmmt",
    "tbbbmmmmbbbmmmmmXt",
    "tbbbbmmmmbbmmXmmmt",
    "tmbbmmXmmmmmmmbbmt",
    "tmmmmmmmmXmmmbbbbt",
    "tmXmmbbmmmmmmmbbmt",
    "tmmmbbbbmmmmmmmmmm",
    "tmmmmbbmmmmXmmmmmm",
    "tmmXmmmmmmmmmmmXtt",
    "tmmmmmXmmbbmmXmmmt",
    "tttttttttttttttttt",
  ],
  crypt: [
    "CCCCCCCCkkCCCCCCCC",
    "CkkkkTCCkkCCTkkkkC",
    "CkKkKkkkkkkkkKkKkC",
    "CkkkkkCCkkCCkkkkkC",
    "CkKkKkCCkkCCkKkkkk",
    "Ckkkkkkkkkkkkkkkkk",
    "CCCCkkCTkkTCkkCCCC",
    "kkkkkkCkkkkCkkkkkC",
    "kkkkkkkkkkkkkKkKkC",
    "CkKkKkCkkkkCkkkkkC",
    "CkkkkTCCKKCCTkkkkC",
    "CCOCCCCCCCCCCCCCCC",
  ],
  /** The Ringer's crypt: a hall, the ossuary and the bell chamber. */
  belfry1: [
    "CCCCCCCCCCCCCCCCCC",
    "CkkkkTCCCCCCTkkkkC",
    "CkKkkkkkkkkkkkkKkC",
    "CkkkkkCkkkkCkkkkkC",
    "CkkkkkCkKKkCkkkkkC",
    "OkkkkkkkkkkkkkkkkD",
    "CkkkkkkkkkkkkkkkkD",
    "CkkkkkCkKKkCkkkkkC",
    "CkkkkkCkkkkCkkkkkC",
    "CkKkkkkkkkkkkkkKkC",
    "CkkkkTCCCCCCTkkkkC",
    "CCCCCCCCCCCCCCCCCC",
  ],
  belfry2: [
    "CCCCCCCCCCCCCCCCCC",
    "CCCCkkkkkCCkkkkkCC",
    "CCTkkKkkkkkkkKkkTC",
    "CkkkkkkkCCkkkkkkkC",
    "CkkCCkkkCCkkkCCkkC",
    "DkkkCkkkkkkkkkCkkD",
    "DkkkkkkkkkkkkkkkkD",
    "CkkCCkkkCCkkkCCkkC",
    "CkkkkkkkCCkkkkkkkC",
    "CCTkkKkkkkkkkKkkTC",
    "CCCCkkkkkCCkkkkkCC",
    "CCCCCCCCCCCCCCCCCC",
  ],
  belfry3: [
    "CCCCCCCCCCCCCCCCCC",
    "CCCCTkkkkkkkkTCCCC",
    "CCkkkkkkkkkkkkkkCC",
    "CkkKkkkkkkkkkkKkkC",
    "CkkkkkkkkkkkkkkkkC",
    "DkkkkkkkkkkkkkkT$C",
    "DkkkkkkkkkkkkkkkkC",
    "CkkkkkkkkkkkkkkkkC",
    "CkkKkkkkkkkkkkKkkC",
    "CCkkkkkkkkkkkkkkCC",
    "CCCCTkkkkkkkkTCCCC",
    "CCCCCCCCCCCCCCCCCC",
  ],
  /** The Buried Maze: broken halls of sand, and the drawing room of whoever built them. */
  maze1: [
    "CCCCCCCCCCCCCCCCCC",
    "CsssCsssssCsssssTC",
    "CsssCssssssssssssC",
    "CTssssssCCCsssCssC",
    "CCCssCssCssssCCssC",
    "OssssCssssssssssss",
    "Csssssssssssssssss",
    "CCCssCssCssssCCssC",
    "CTssssssCCCsssCssC",
    "CsssCssssssssssssC",
    "CsssCsssssCsssssTC",
    "CCCCCCCCCCCCCCCCCC",
  ],
  maze2: [
    "CCCCCCCCCCCCCCCCCC",
    "CTsssssCCCsssssssC",
    "CsssCsssssssssCssC",
    "CssCCCsssssssCCCsC",
    "CsssCssssssssssssC",
    "sssssssssssssssssD",
    "sssssssssssssssssD",
    "CsssCssssssssssssC",
    "CssCCCsssssssCCCsC",
    "CsssCsssssssssCssC",
    "CTsssssCCCsssssssC",
    "CCCCCCCCCCCCCCCCCC",
  ],
  maze3: [
    "CCCCCCCCCCCCCCCCCC",
    "CCCTsssssssssTCCCC",
    "CCssssssssssssssCC",
    "CsscssssssssssCssC",
    "CssssssssssssssssC",
    "DssssssssssssssT$C",
    "DssssssssssssssssC",
    "CssssssssssssssssC",
    "CsscssssssssssCssC",
    "CCssssssssssssssCC",
    "CCCTsssssssssTCCCC",
    "CCCCCCCCCCCCCCCCCC",
  ],
  desert: [
    "CCCCCCCCCCCCCCCCCC",
    "CssssssCCssssscssC",
    "CscssssssssssssscC",
    "CssssCCCCCCsssCCCC",
    "sssssCsssssssssssC",
    "ssssssssCCCsssccOC",
    "CsscsCssCWWssssssC",
    "CssssCssCWWgsCCssC",
    "CCssCCssCggssCsssC",
    "CsssssssssssscsssC",
    "CsscsssCCsssssssCC",
    "CCCCCCCCCCssCCCCCC",
  ],
  /** Below the desert, where the dragon's mountain once spilled. */
  ashlands: [
    "CCCCCCCCCCaaCCCCCC",
    "CaaaaaCaaaaaaaaXaC",
    "CaXaaaaaaaaaLLaaaC",
    "CaaLLaaaaaaLLLaaaC",
    "CaaLLLaaaaaaLaaaaC",
    "CaaaLaaaaCCaaaaXaC",
    "aaaaaaaaaCCaaaaaaC",
    "aaaaaXaaaaaaaaLaaC",
    "CaaaaaaaaaaaaLLaaC",
    "CaLLaaaaXaaaaaaaaC",
    "CaaLLaaaaaaaaXaaaC",
    "CCCCCCCCCCCCCCCCCC",
  ],
  /** Four halls around the pit where the sun was swallowed. */
  sanctum: [
    "CCCCCCCCCCCCCCCCCC",
    "CkkkkkkCCCCkkkkkkC",
    "CkKkkKkkkkkkKkkKkC",
    "CkkkkkkkTTkkkkkkkC",
    "CCCkkkkkkkkkkkkCCC",
    "CkkkkTkkkkkkTkkkkC",
    "kkkkkkkkWWkkkkkkkk",
    "kkkkkkkkWWkkkkkkkk",
    "CCCkkTkkkkkkTkkCCC",
    "CkkkkkkkkkkkkkkkkC",
    "CkKkkKkCCCCkKkkKkC",
    "CCCCCCCCCCCCCCCCCC",
  ],
  glacier: [
    "CCCCCCCCCCCCCCCCCC",
    "CiiiiiCCiiiiiiiiCC",
    "CiiXiiiiiiiiWWiiiC",
    "CiiiiiiiiiiWWWWiiC",
    "CCiiWWiiiiiiWWiiiC",
    "CiiWWWWiiiiiiiiiiC",
    "CiiiWWiiiXiiiiiiii",
    "CiiiiiiiiiiiiiXiii",
    "CiiXiiiiiiWWiiiiiC",
    "CiiiiiiiiWWWiiiiCC",
    "CCiiiCCiiiiiiiiXCC",
    "CCCCCCCCCiiCCCCCCC",
  ],
  /** A sea bed with no sea: the last pools and what stayed behind. */
  reef: [
    "CCCCCCCCCssCCCCCCC",
    "CsssscsssssssscssC",
    "CsWWsssssssssWWssC",
    "CWWWWssscsssWWWWsC",
    "CsWWsssssssssWWssC",
    "Cssssssmmsssssssss",
    "Cscsssmmmmssssscss",
    "CsssssmWWmsssssssC",
    "CWWsssmmmmssscsssC",
    "CWWWssscssssssWWsC",
    "CWWWsssssssscsWWWC",
    "CCCCCCCCCCCCCCCCCC",
  ],
  /** Lawns under glass, cut in the shape of a wheel. */
  garden: [
    "CCCCCCCCCCCCCCCCCC",
    "ChhhXhhhiihhhXhhhC",
    "ChttihhiiiihhittiC",
    "ChtihhhiWWihhhithC",
    "ChihhXhhiihhXhhihC",
    "hhhhhhhhhhhhhhhhhh",
    "hiihhhtthhtthhhiih",
    "ChhhhhhhhhhhhhhhhC",
    "ChihhXhhiihhXhhihC",
    "ChtihhhiWWihhhithC",
    "ChttihhiiiihhittiC",
    "CCCCCCCCCCCCCCCCCC",
  ],
  /** The throne at the far end, and a floor that is no longer all there. */
  citadel: [
    "CCCCCCCCCCCCCCCCCC",
    "CkkkKkkkkkkkCkkkkC",
    "CkTkkkkLLkkkkkTkkC",
    "CkkkkkLLLLkkCkkkkC",
    "CCCkkkkLLkkkCCkkCC",
    "kkkkkkkkkkkkkkkkkC",
    "kkkkKkkkkkkkkkkKkC",
    "CkkkkkkkkkkkkkkkkC",
    "CCCkkkkLLkkkCCkkCC",
    "CkkkkkLLLLkkCkkkkC",
    "CkTkkkkLLkkkkkTkkC",
    "CCCCCCCCCCCCCCCCCC",
  ],
};

export type NpcId = "maren" | "rurik" | "tilda" | "ines" | "borin" | "sela" | "aldemar" | "salim";

export interface NpcDef {
  id: NpcId;
  name: string;
  namePt: string;
  /** What to say to talk to them. */
  aliases: string[];
  x: number;
  y: number;
}

export const at = (screen: ScreenId, x: number, y: number) => {
  const { col, row } = ALL_SCREENS.find((entry) => entry.id === screen)!;
  return { x: col * VIEW_W + x, y: row * VIEW_H + y };
};

export const NPCS: NpcDef[] = [
  { id: "maren", name: "Elder Maren", namePt: "Anciã Maren", aliases: ["maren", "ancia", "elder"], ...at("vale", 6, 9) },
  { id: "tilda", name: "Tilda the Cook", namePt: "Tilda, a Cozinheira", aliases: ["tilda", "cozinheira", "cook"], ...at("vale", 2, 10) },
  { id: "ines", name: "Scholar Ines", namePt: "Professora Inês", aliases: ["ines", "professora", "scholar"], ...at("vale", 7, 7) },
  { id: "rurik", name: "Watchman Rurik", namePt: "Vigia Rurik", aliases: ["rurik", "vigia", "guarda", "watchman"], ...at("vale", 10, 7) },
  { id: "borin", name: "Borin the Smith", namePt: "Borin, o Ferreiro", aliases: ["borin", "ferreiro", "smith"], ...at("mine", 14, 1) },
  { id: "sela", name: "Sister Sela", namePt: "Irmã Sela", aliases: ["sela", "irma", "sister"], ...at("swamp", 1, 1) },
  { id: "aldemar", name: "King Aldemar", namePt: "Rei Aldemar", aliases: ["aldemar", "rei", "fantasma", "king", "ghost"], ...at("crypt", 4, 1) },
  { id: "salim", name: "Salim the Trader", namePt: "Salim, o Viajante", aliases: ["salim", "viajante", "trader"], ...at("desert", 3, 3) },
];
const npcTiles = new Map(NPCS.map((npc) => [`${npc.x},${npc.y}`, npc]));
export const npcAt = (x: number, y: number): NpcDef | null => npcTiles.get(`${x},${y}`) ?? null;

/** What the ground is made of, also under people and torches. */
export const GROUND_GRID: TileType[][] = Array.from({ length: MAP_H }, (_, y) =>
  Array.from({ length: MAP_W }, (_, x) => {
    const screen = ALL_SCREENS.find((entry) => entry.col === Math.floor(x / VIEW_W) && entry.row === Math.floor(y / VIEW_H))!;
    const tile = charToTile(MAPS[screen.id][y % VIEW_H][x % VIEW_W]);
    if (tile !== "torch") return tile;
    return screen.id === "fortress" ? "dirt" : screen.id === "crypt" || screen.id === "sanctum" || screen.id === "citadel" || screen.id.startsWith("belfry") ? "crypt_floor" : screen.id.startsWith("maze") ? "sand" : "cave_floor";
  }),
);

/** What stands on each tile. A person takes up the whole tile, like a wall. */
export const TILE_GRID: TileType[][] = GROUND_GRID.map((row, y) =>
  row.map((tile, x) => {
    const screen = ALL_SCREENS.find((entry) => entry.col === Math.floor(x / VIEW_W) && entry.row === Math.floor(y / VIEW_H))!;
    if (MAPS[screen.id][y % VIEW_H][x % VIEW_W] === "T") return "torch";
    return npcAt(x, y) ? "npc" : tile;
  }),
);

export const hasSky = (col: number, row: number): boolean => SCREENS.some((screen) => screen.sky && screen.col === col && screen.row === row);

export function zoneAt(x: number, y: number): ZoneId {
  if (y >= WORLD_H + VIEW_H) return "maze";
  if (y >= WORLD_H) return "belfry";
  const screen = SCREENS.find((entry) => entry.col === Math.floor(x / VIEW_W) && entry.row === Math.floor(y / VIEW_H));
  if (screen && screen.id !== "vale") return screen.id;
  if (x <= 9 && y >= 6) return "village";
  if (x <= 8) return "caves";
  if (x >= 12 && y <= 6) return "havoc";
  return "meadows";
}

export interface Exit { x: number; y: number; dx: number; dy: number }

/** Ways to the neighbouring screens, marked with an arrow on the ground. Each one is two tiles wide. */
export const EXITS: Exit[] = (() => {
  const solid = new Set<TileType>(["cave_wall", "wall", "tree", "dead_tree", "water", "bog", "lava", "palisade", "tent", "tomb", "cactus", "house", "torch", "npc"]);
  const open = (x: number, y: number) => TILE_GRID[y]?.[x] !== undefined && !solid.has(TILE_GRID[y][x]);
  const exits: Exit[] = [];
  for (let edge = VIEW_W; edge < MAP_W; edge += VIEW_W) {
    for (let y = 0; y + 1 < WORLD_H; y += 1) {
      if (![y, y + 1].every((row) => open(edge - 1, row) && open(edge, row))) continue;
      exits.push({ x: edge - 0.5, y: y + 1, dx: 1, dy: 0 }, { x: edge + 0.5, y: y + 1, dx: -1, dy: 0 });
    }
  }
  for (let edge = VIEW_H; edge < WORLD_H; edge += VIEW_H) {
    for (let x = 0; x + 1 < MAP_W; x += 1) {
      if (![x, x + 1].every((col) => open(col, edge - 1) && open(col, edge))) continue;
      exits.push({ x: x + 1, y: edge - 0.5, dx: 0, dy: 1 }, { x: x + 1, y: edge + 0.5, dx: 0, dy: -1 });
    }
  }
  return exits;
})();

export interface Spawn { uid: string; templateId: string; x: number; y: number }
export const spawn = (uid: string, templateId: string, screen: ScreenId, x: number, y: number): Spawn => ({ uid, templateId, ...at(screen, x, y) });

export const INITIAL_SPAWNS: Spawn[] = [
  spawn("m1", "rat", "vale", 12, 9),
  spawn("m2", "rat", "vale", 15, 9),
  spawn("m3", "snake", "vale", 16, 10),
  spawn("m4", "snake", "vale", 14, 11),
  spawn("m5", "wolf", "vale", 10, 2),
  spawn("m6", "wolf", "vale", 10, 4),
  spawn("m7", "rotworm", "vale", 2, 4),
  spawn("m8", "rotworm", "vale", 2, 2),
  spawn("m9", "dwarf", "vale", 6, 1),
  spawn("m10", "dwarf", "vale", 6, 3),
  spawn("m11", "orc", "vale", 13, 1),
  spawn("m12", "orc_spearman", "vale", 16, 2),
  spawn("m13", "orc", "vale", 14, 3),

  spawn("n1", "dwarf_soldier", "mine", 4, 8),
  spawn("n2", "dwarf_soldier", "mine", 7, 3),
  spawn("n3", "dwarf_soldier", "mine", 12, 2),
  spawn("n4", "giant_spider", "mine", 10, 6),
  spawn("n5", "giant_spider", "mine", 15, 5),
  spawn("n6", "giant_spider", "mine", 9, 8),
  spawn("n7", "dwarf", "mine", 3, 2),
  spawn("n8", "rotworm", "mine", 6, 9),

  spawn("f1", "goblin", "forest", 14, 2),
  spawn("f2", "goblin", "forest", 16, 2),
  spawn("f3", "goblin", "forest", 12, 8),
  spawn("f4", "goblin", "forest", 10, 10),
  spawn("f5", "wolf", "forest", 7, 3),
  spawn("f6", "wolf", "forest", 8, 6),
  spawn("f7", "wolf", "forest", 14, 9),
  spawn("f8", "bear", "forest", 4, 8),
  spawn("f9", "bear", "forest", 13, 10),

  spawn("w1", "orc_spearman", "warroad", 3, 3),
  spawn("w2", "orc", "warroad", 5, 8),
  spawn("w3", "orc_berserker", "warroad", 8, 3),
  spawn("w4", "orc_spearman", "warroad", 11, 8),
  spawn("w5", "orc", "warroad", 11, 3),
  spawn("w6", "orc_shaman", "warroad", 13, 10),
  spawn("w7", "orc_berserker", "warroad", 14, 8),

  spawn("o1", "orc_berserker", "fortress", 3, 2),
  spawn("o2", "orc_shaman", "fortress", 10, 3),
  spawn("o3", "orc_berserker", "fortress", 5, 8),
  spawn("o4", "orc_shaman", "fortress", 3, 10),
  spawn("o5", "orc_berserker", "fortress", 15, 8),
  spawn("o6", "orc_spearman", "fortress", 15, 1),
  spawn("o7", "orc", "fortress", 6, 5),
  spawn("boss1", "orc_warlord", "fortress", 13, 5),

  spawn("d1", "dragon", "lair", 9, 3),
  spawn("d2", "cyclops", "lair", 3, 7),
  spawn("d3", "cyclops", "lair", 14, 7),

  spawn("s1", "troll", "swamp", 10, 4),
  spawn("s2", "troll", "swamp", 7, 9),
  spawn("s3", "troll", "swamp", 12, 9),
  spawn("s4", "troll", "swamp", 14, 2),
  spawn("s5", "snake", "swamp", 2, 9),
  spawn("s6", "snake", "swamp", 3, 5),
  spawn("s7", "snake", "swamp", 9, 6),

  spawn("c1", "skeleton", "crypt", 3, 3),
  spawn("c2", "skeleton", "crypt", 14, 2),
  spawn("c3", "skeleton", "crypt", 4, 7),
  spawn("c4", "skeleton", "crypt", 13, 7),
  spawn("c5", "ghoul", "crypt", 15, 9),
  spawn("c6", "ghoul", "crypt", 8, 4),
  spawn("c7", "ghoul", "crypt", 13, 5),
  spawn("boss2", "necromancer", "crypt", 9, 8),

  spawn("e1", "minotaur", "desert", 7, 6),
  spawn("e2", "minotaur", "desert", 12, 4),
  spawn("e3", "minotaur", "desert", 3, 9),
  spawn("e4", "minotaur", "desert", 15, 6),
  spawn("e5", "cyclops", "desert", 10, 1),
  spawn("e6", "cyclops", "desert", 14, 9),

  spawn("x1", "mire_toad", "swamp", 4, 10),
  spawn("x2", "mire_toad", "swamp", 14, 10),
  spawn("x3", "reed_stalker", "swamp", 5, 3),
  spawn("x4", "walking_cap", "forest", 10, 7),
  spawn("x5", "walking_cap", "forest", 5, 2),
  spawn("x6", "vault_bat", "mine", 4, 5),
  spawn("x7", "vault_bat", "mine", 15, 8),
  spawn("x8", "quarry_golem", "mine", 14, 3),
  spawn("x9", "bandaged_king", "desert", 4, 1),
  spawn("x10", "bronze_scarab", "desert", 7, 9),
  spawn("x11", "dune_harpy", "desert", 15, 2),
  spawn("x12", "living_lantern", "crypt", 5, 5),
  spawn("x13", "velvet_vampire", "crypt", 14, 9),

  spawn("y1", "ember_newt", "ashlands", 7, 2),
  spawn("y2", "ember_newt", "ashlands", 14, 6),
  spawn("y3", "cinder_bones", "ashlands", 3, 2),
  spawn("y4", "cinder_bones", "ashlands", 11, 9),
  spawn("y5", "ash_hound", "ashlands", 6, 9),
  spawn("y6", "ash_hound", "ashlands", 7, 10),
  spawn("y7", "slag_giant", "ashlands", 15, 10),

  spawn("z1", "rime_weaver", "glacier", 9, 3),
  spawn("z2", "rime_weaver", "glacier", 6, 8),
  spawn("z3", "mute_wraith", "glacier", 13, 5),
  spawn("z4", "mute_wraith", "glacier", 3, 9),
  spawn("z5", "frost_hydra", "glacier", 2, 3),

  spawn("t1", "hollow_priest", "sanctum", 3, 4),
  spawn("t2", "elder_lantern", "sanctum", 4, 2),
  spawn("t3", "elder_lantern", "sanctum", 13, 9),
  spawn("t4", "hollow_priest", "sanctum", 13, 4),
  spawn("boss3", "eclipse_lord", "sanctum", 9, 9),

  spawn("p1", "thistle_imp", "forest", 6, 1),
  spawn("p2", "thistle_imp", "forest", 2, 9),
  spawn("p3", "ditch_crab", "swamp", 9, 8),
  spawn("p4", "ditch_crab", "swamp", 12, 5),
  spawn("p5", "gravel_mole", "mine", 13, 7),
  spawn("p6", "gravel_mole", "mine", 6, 3),
  spawn("p7", "bog_candle", "swamp", 12, 2),
  spawn("p8", "bog_candle", "swamp", 14, 7),
  spawn("p9", "rust_moth", "mine", 9, 2),
  spawn("p10", "rust_moth", "mine", 3, 9),
  spawn("p11", "war_drummer", "warroad", 3, 8),
  spawn("p12", "powder_keg", "fortress", 11, 9),
  spawn("p13", "bridge_ogre", "fortress", 5, 6),
  spawn("p14", "sand_ray", "desert", 4, 7),
  spawn("p15", "sand_ray", "desert", 6, 4),
  spawn("p16", "choir_of_teeth", "crypt", 3, 9),
  spawn("p17", "choir_of_teeth", "crypt", 10, 5),

  spawn("q1", "coral_knight", "reef", 5, 3),
  spawn("q2", "coral_knight", "reef", 11, 9),
  spawn("q3", "drowned_bell", "reef", 11, 5),
  spawn("q4", "tide_serpent", "reef", 4, 9),
  spawn("q5", "pearl_widow", "reef", 13, 1),
  spawn("q6", "tide_serpent", "reef", 3, 6),
  spawn("r1", "glass_stag", "garden", 6, 3),
  spawn("r2", "mirror_twin", "garden", 9, 5),
  spawn("r3", "thorn_gardener", "garden", 4, 9),
  spawn("r4", "sun_moth", "garden", 12, 3),
  spawn("r5", "hourglass", "garden", 11, 8),
  spawn("r6", "glass_stag", "garden", 6, 8),
  spawn("u1", "void_hound", "citadel", 4, 3),
  spawn("u2", "void_hound", "citadel", 5, 4),
  spawn("u3", "broken_sentinel", "citadel", 6, 6),
  spawn("u4", "star_eater", "citadel", 10, 1),
  spawn("u5", "last_confessor", "citadel", 10, 9),
  spawn("u6", "broken_sentinel", "citadel", 3, 9),
  spawn("boss4", "nameless_king", "citadel", 14, 6),
];

/** Things to pick up from the ground. They only show while a quest asks for them. */
export interface GatherSpot { id: string; itemId: string; x: number; y: number }
const gather = (itemId: string, screen: (typeof SCREENS)[number]["id"], ...tiles: [number, number][]): GatherSpot[] =>
  tiles.map(([x, y], i) => ({ id: `${itemId}_${i + 1}`, itemId, ...at(screen, x, y) }));

export const GATHER_SPOTS: GatherSpot[] = [
  ...gather("mushroom", "forest", [2, 1], [16, 1], [1, 7], [16, 9]),
  ...gather("swamp_lily", "swamp", [1, 4], [16, 6], [1, 10], [16, 1]),
  ...gather("pickaxe", "mine", [3, 1], [7, 10], [16, 6], [2, 10]),
  ...gather("grave_flower", "crypt", [1, 1], [16, 1], [1, 10], [16, 10]),
  ...gather("war_plan", "fortress", [4, 1], [16, 2], [1, 10], [16, 8]),
];
