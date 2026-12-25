import { around, type Brush } from "./artIcons";

/** Pictures of the second half of each trail. Same brush, same measures: 0 to 100, middle at 50, 50. */
const Q = Math.PI / 4;
const TAU = Math.PI * 2;
/** A fist, a banner, a wave: things only these pictures need. */
const banner = (b: Brush, x: number, y: number, k: number, cloth: string) => b.at(x, y, k, 0, (g) => g.body([[-3, -42], [3, -42], [3, 44], [-3, 44]], "#8a5630", { halo: 2 }).body([[3, -38], [38, -34], [30, -20], [38, -4], [3, -2]], cloth, { shine: 0.6 }).disc(0, -44, 5, "#ffd45a", 1, 4));
const wave = (b: Brush, y: number, color: string, h = 10) => b.body([[-4, y], [14, y - h], [32, y], [50, y - h], [68, y], [86, y - h], [104, y], [104, 104], [-4, 104]], color, { round: true, halo: 6 });
const claw = (b: Brush, color: string, turn = 0) => b.at(50, 50, 1, turn, (g) => { for (const x of [-20, 0, 20]) g.body([[x - 8, -36], [x + 9, -26], [x + 5, 8], [x - 7, 40], [x - 5, 4]], color, { halo: 12, shine: 0.8 }); });
const drops = (b: Brush, color: string, spots: [number, number, number][]) => { for (const [x, y, k] of spots) b.drop(x, y, k, color); };
const snake = (b: Brush, color: string) => b.vine([[14, 84], [40, 92], [70, 80], [40, 62], [22, 46], [50, 34], [66, 30]], 13, color).body([[58, 20], [82, 18], [92, 30], [80, 42], [58, 40]], color, { round: true }).ray([[90, 31], [98, 28]], 1.6, "#ff5a5a").glow(78, 26, 6, "#fff04a", 1);
const hand = (b: Brush, x: number, y: number, k: number, color: string) => b.at(x, y, k, 0, (g) => { for (const [i, h, t] of [[-15, -26, -0.35], [-6, -34, -0.12], [4, -35, 0.08], [13, -28, 0.3]] as const) g.at(i, -4, 1, t, (f) => f.body([[-3.5, 4], [-3.5, h * 0.7], [0, h], [3.5, h * 0.7], [3.5, 4]], color, { round: true, halo: 4 })); g.body([[-19, -6], [17, -6], [15, 18], [8, 40], [-10, 40], [-16, 18]], color, { round: true, halo: 6 }); });
const tomb = (b: Brush, x: number, y: number, k: number) => b.at(x, y, k, 0, (g) => g.body([[-14, 22], [-14, -10], [-8, -20], [8, -20], [14, -10], [14, 22]], "#8f96b4", { halo: 6 }).ray([[0, -10], [0, 8]], 2, "#dfe8ff").ray([[-6, -4], [6, -4]], 2, "#dfe8ff"));
const wing = (b: Brush, x: number, y: number, k: number, side: 1 | -1, color: string) => b.at(x, y, k, 0, (g) => { for (const [a, l] of [[1.9, 34], [1.5, 42], [1.1, 46], [0.7, 44]] as const) g.at(0, 0, 1, side * a, (f) => f.body([[-5, 0], [-7, -l * 0.6], [0, -l], [7, -l * 0.6], [5, 0]], color, { round: true, halo: 6, shine: 0.9 })); });

export const DRAW2: Record<string, (b: Brush) => void> = {
  // Guardian
  guardian_40: (b) => { b.shield(38, 52, 0.8, "#5b86e8").star(76, 42, 22, "#ffffff"); for (const r of [26, 38]) b.cut(50, 48, r, -0.8, 0.8, 7, "#a8c4ff"); },
  guardian_41: (b) => b.sun(50, 26, 12, "#ffd45a", 10).at(50, 58, 0.95, Math.PI, (g) => g.sword(0, 0, 1, 0, "#fff3c4")),
  guardian_42: (b) => { b.ray([[4, 88], [62, 34]], 7, "#ffd0a0", 0.8).body([[8, 84], [62, 30], [66, 34], [12, 88]], "#8a5630", { halo: 2 }).at(74, 26, 1, Q, (g) => g.body([[0, -26], [10, -4], [0, 14], [-10, -4]], "#dfe8f4", { shine: 0.9 })); },
  guardian_50: (b) => { for (const x of [18, 50, 82]) b.body([[x - 11, 84], [x - 11, 42], [x - 11, 34], [x - 4, 34], [x - 4, 40], [x + 4, 40], [x + 4, 34], [x + 11, 34], [x + 11, 84]], "#8fa8d8", { halo: 5 }); b.hoop(50, 82, 42, 5, 0.26, "#a8ccff").star(50, 18, 12, "#ffffff"); },
  guardian_51: (b) => { b.sun(50, 50, 15, "#ffb02a", 10); around(6, 40, (x, y, a) => b.ray([[x, y], [50 + Math.cos(a) * 22, 50 + Math.sin(a) * 22]], 4, "#fff0b0")); b.heart(50, 52, 0.42, "#ff5a5a"); },
  guardian_52: (b) => { banner(b, 34, 52, 0.98, "#e0482c"); b.hoop(40, 92, 36, 4, 0.2, "#ff9a5a").star(56, 34, 9, "#ffe27a"); },
  guardian_60: (b) => { b.hoop(50, 50, 40, 4, 1, "#cfe0ff"); b.eye(50, 38, 0.8, "#5b86e8"); b.cross(50, 74, 0.45, "#7be08a"); },
  guardian_61: (b) => b.flame(50, 48, 1.4, "#ffa82a").sword(50, 52, 0.8, 0, "#fff6d0"),
  guardian_62: (b) => { b.boot(56, 52, 1, "#b8803a"); wing(b, 34, 44, 0.8, -1, "#fff0d0"); for (const y of [60, 74]) b.ray([[6, y], [28, y]], 3, "#ffd48a"); },
  guardian_70: (b) => { b.glow(50, 46, 50, "#c8d8ff", 0.7).body([[24, 96], [18, 50], [30, 34], [40, 32], [40, 14], [60, 14], [60, 32], [70, 34], [82, 50], [76, 96]], "#9aa6c4").body([[42, 18], [58, 18], [56, 32], [44, 32]], "#c8d2e8", { halo: 0 }).ray([[44, 24], [48, 25]], 2.4, "#5ad0ff").ray([[56, 24], [52, 25]], 2.4, "#5ad0ff").ray([[34, 46], [46, 62], [40, 80]], 2.4, "#8fd0ff").ray([[66, 48], [58, 66]], 2, "#8fd0ff"); },
  guardian_71: (b) => { b.body([[-4, -4], [104, -4], [104, 18], [70, 26], [50, 18], [30, 28], [-4, 20]], "#fff3c4", { round: true }); for (const x of [18, 34, 66, 82]) b.ray([[x, 14], [x, 88]], 4, "#ffd45a", 0.8); b.ray([[50, 0], [50, 92]], 16, "#fff0a8").hoop(50, 90, 40, 5, 0.22, "#ffd45a"); },
  guardian_72: (b) => { b.cracks(50, 66, 1.2, "#ff8a2c"); for (const [x, y, k, t] of [[22, 56, 0.7, 0.4], [78, 56, 0.75, 1], [50, 40, 1, 0], [34, 24, 0.45, 2], [70, 22, 0.5, 0.7]] as const) b.rock(x, y, k, "#a07848", t); b.glow(50, 78, 30, "#ff7a1c", 0.9); },
  // Berserker
  berserker_40: (b) => { claw(b, "#ff2a44", 0.35); drops(b, "#c80f2c", [[22, 84, 0.45], [80, 82, 0.5]]); },
  berserker_41: (b) => { b.star(50, 80, 26, "#ffc8a8").hammer(50, 40, 1, Math.PI, "#c8a89a").cracks(50, 86, 0.8, "#ff8a5a"); },
  berserker_42: (b) => { for (const [y, r] of [[82, 9], [68, 16], [53, 23], [37, 30], [20, 37]]) b.cut(50 + (y % 7) - 3, y, r, 0.1, 5.4, 8, y % 2 ? "#ffffff" : "#ffa890"); },
  berserker_50: (b) => { around(8, 32, (x, y, a) => b.at(x, y, 0.62, a + Math.PI / 2, (g) => g.drop(0, 0, 1, "#e01232"))); b.star(50, 50, 30, "#ff8a9a").heart(50, 52, 0.5, "#c00a28"); },
  berserker_51: (b) => { b.body([[14, 6], [22, 6], [22, 92], [14, 92]], "#6b3f28").body([[78, 6], [86, 6], [86, 92], [78, 92]], "#6b3f28").body([[12, 4], [88, 4], [88, 12], [12, 12]], "#8a5630").body([[24, 24], [76, 24], [76, 44], [24, 66]], "#dbe4f0", { shine: 0.9 }).ray([[24, 66], [76, 44]], 3, "#ff5a6a"); drops(b, "#e01232", [[40, 82, 0.5], [60, 74, 0.4]]); },
  berserker_52: (b) => { b.at(50, 34, 1.05, 0, (g) => g.boot(0, 0, 1, "#8a4a2c")); for (const r of [24, 36, 48]) b.hoop(50, 78, r, 4, 0.28, "#ff9a5a"); b.rock(16, 58, 0.35).rock(86, 56, 0.4, "#8d7a68", 1); },
  berserker_60: (b) => { b.hoop(50, 50, 40, 4, 1, "#ff3b4a"); b.heart(50, 52, 0.95, "#d01030").ray([[14, 52], [34, 52], [42, 34], [52, 70], [60, 46], [66, 52], [88, 52]], 3.4, "#ffd0d8"); },
  berserker_61: (b) => { b.hood(50, 48, 1.05, "#5a1024", "#ff3b4a").at(76, 66, 0.62, 0.5, (g) => g.axe(0, 0)); },
  berserker_62: (b) => { for (const y of [30, 48, 66, 82]) b.ray([[2, y], [40 + (y % 9) * 2, y]], 4, "#ffd84a", 0.8); b.beast(66, 50, 0.86, "#a8542c", "#ffe04a", true).cut(60, 50, 40, -0.9, 0.9, 8, "#ffe9a0"); },
  berserker_70: (b) => { b.cut(50, 50, 40, 0.2, 2.8, 14, "#ff1f3c").cut(50, 50, 40, 3.34, 5.94, 14, "#ff1f3c").cut(50, 50, 26, 1.8, 4.2, 10, "#ff8a9a"); b.skull(50, 50, 0.62, "#ffe0e0", "#ff1f3c"); drops(b, "#d00f2c", [[14, 18, 0.35], [88, 84, 0.4]]); },
  berserker_71: (b) => { for (const [x, y, t] of [[26, 34, -0.6], [50, 26, 0], [74, 34, 0.6]] as const) b.at(x, y + 10, 0.75, t, (g) => g.axe(0, 0, 1, 0, "#f0c0c8")); b.skull(50, 78, 0.52, "#f3ecf4", "#ff1f3c").ray([[6, 60], [94, 60]], 4, "#ff2f4a"); },
  berserker_72: (b) => { b.sun(50, 34, 16, "#ff5a1c", 14); wave(b, 74, "#5a2018", 12); for (const [x, k] of [[20, 0.7], [44, 0.95], [70, 0.8], [88, 0.55]]) b.flame(x, 72, k, "#ff5a1c"); b.ray([[60, 0], [48, 30], [58, 32], [44, 62]], 4, "#ffe9a0"); },
  // Elemental: fire
  elemental_40: (b) => { for (const [x, y, k, t] of [[34, 70, 0.95, 0], [66, 72, 0.9, 1], [50, 52, 0.85, 2]] as const) b.rock(x, y, k, "#5a2a20", t).glow(x, y, 17, "#ff6a1c", 1).ray([[x - 8, y - 4], [x, y + 3], [x + 8, y - 2]], 2, "#ffc04a"); b.flame(50, 26, 0.7, "#ff7a1c"); },
  elemental_50: (b) => { around(12, 42, (x, y, a) => b.body([[50 + Math.cos(a - 0.2) * 16, 50 + Math.sin(a - 0.2) * 16], [x, y], [50 + Math.cos(a + 0.2) * 16, 50 + Math.sin(a + 0.2) * 16]], "#ff6a1c", { halo: 8, rim: 1 })); b.disc(50, 50, 21, "#ffb02a", 1, 20).glow(50, 50, 24, "#fff6d0", 1); },
  elemental_60: (b) => { b.body([[12, 92], [12, 34], [24, 16], [76, 16], [88, 34], [88, 92]], "#6a4438").body([[26, 88], [26, 50], [38, 36], [62, 36], [74, 50], [74, 88]], "#1a0a08", { halo: 0 }); b.flame(50, 72, 1, "#ff7a1c").flame(36, 78, 0.55, "#ff5a1c").flame(64, 78, 0.55, "#ff5a1c"); },
  elemental_70: (b) => { b.flame(50, 22, 0.95, "#ff5a1c").body([[-4, 100], [30, 42], [40, 46], [50, 40], [60, 46], [70, 42], [104, 100]], "#5a3028").ray([[44, 46], [40, 64], [28, 82], [24, 98]], 5, "#ff7a1c").ray([[56, 46], [62, 66], [58, 80], [70, 98]], 5, "#ffb02a"); b.rock(20, 22, 0.3, "#8a4a30").rock(82, 18, 0.36, "#8a4a30", 1); },
  // lightning
  elemental_41: (b) => b.hoop(50, 50, 34, 4, 1, "#b48cff").bolt([[60, 8], [40, 46], [58, 48], [42, 92]], 7, "#d8c0ff").disc(50, 48, 7, "#ffffff", 1, 18),
  elemental_51: (b) => { b.disc(50, 50, 24, "#8a5cf0", 1, 24).glow(44, 42, 16, "#ffffff", 0.9); around(6, 44, (x, y, a, i) => b.ray([[50 + Math.cos(a) * 20, 50 + Math.sin(a) * 20], [50 + Math.cos(a + 0.2) * 31, 50 + Math.sin(a + 0.2) * 31], [x, y]], 3, i % 2 ? "#ffe85c" : "#d0b8ff")); },
  elemental_61: (b) => { b.glow(50, 50, 46, "#ffe85c", 0.6).body([[34, 24], [66, 24], [66, 90], [34, 90]], "#4a4470").body([[42, 14], [58, 14], [58, 24], [42, 24]], "#a89ad8", { halo: 2 }).bolt([[56, 32], [42, 58], [55, 59], [44, 84]], 6, "#ffe85c"); for (const [x, y] of [[14, 30], [86, 34], [12, 72], [88, 74]]) b.star(x, y, 8, "#fff3a0"); },
  elemental_71: (b) => { b.smoke(50, 14, 1.4, "#5a4a98", 1).bolt([[58, 10], [36, 46], [62, 50], [40, 96]], 15, "#fff0a0").glow(42, 92, 34, "#ffe85c", 0.9).ray([[24, 26], [14, 48], [22, 50], [10, 74]], 3, "#c8b0ff").ray([[80, 24], [90, 44], [80, 48], [92, 70]], 3, "#c8b0ff"); },
  // ice
  elemental_42: (b) => { for (const [x, k] of [[14, 0.45], [30, 0.65], [50, 0.9], [74, 1.2]]) b.crystal(x, 90 - 26 * k, k, 0.12, "#8fdcff"); b.ray([[2, 92], [98, 92]], 4, "#dff8ff"); },
  elemental_52: (b) => { b.disc(50, 62, 44, "#7ac8f0", 0.5, 10); for (let i = 0; i < 6; i += 1) { const a = (i / 6) * TAU; b.ray([[50, 60], [50 + Math.cos(a) * 36, 60 + Math.sin(a) * 18]], 2.4, "#ffffff"); } b.crystal(30, 40, 0.65, -0.3).crystal(70, 40, 0.65, 0.3).crystal(50, 30, 0.8, 0); },
  elemental_62: (b) => { b.body([[50, 6], [82, 22], [82, 66], [50, 94], [18, 66], [18, 22]], "#a8e4ff", { shine: 0.95, halo: 16 }).body([[50, 18], [70, 28], [70, 62], [50, 80], [30, 62], [30, 28]], "#e8faff", { halo: 0, shine: 0.6 }).ray([[36, 60], [56, 30]], 5, "#ffffff").ray([[50, 66], [62, 48]], 3, "#ffffff"); },
  elemental_72: (b) => { b.glow(50, 50, 50, "#a8e4ff", 0.7); for (let i = 0; i < 6; i += 1) { const a = (i / 6) * TAU - Math.PI / 2; const at = (r: number, o = 0): [number, number] => [50 + Math.cos(a + o) * r, 50 + Math.sin(a + o) * r]; b.ray([[50, 50], at(43)], 5, "#8fdcff").ray([at(36, -0.24), at(26), at(36, 0.24)], 3, "#ffffff"); } b.crystal(50, 52, 0.55, 0, "#ffffff"); },
  // Curse: plague
  curse_40: (b) => { snake(b, "#6ab82a"); drops(b, "#8ade3a", [[92, 58, 0.4], [82, 74, 0.32]]); },
  curse_50: (b) => { wave(b, 62, "#5a6a1c", 7); for (const [x, y, r] of [[24, 72, 9], [54, 80, 12], [80, 70, 8], [40, 58, 5]]) b.disc(x, y, r, "#9ab82a", 1, 6).glow(x - 3, y - 3, 4, "#ffffff", 0.7); hand(b, 62, 42, 0.62, "#a8b87a"); },
  curse_60: (b) => { for (const [x, y, k, c] of [[36, 50, 1, "#8ac05a"], [66, 60, 0.75, "#c88a5a"], [52, 28, 0.55, "#a8e07a"]] as const) b.at(x, y, k, 0, (g) => g.body([[-7, 0], [7, 0], [9, 32], [-9, 32]], "#f0e8d0", { halo: 2 }).body([[-28, 4], [-22, -14], [0, -26], [22, -14], [28, 4]], c, { round: true }).disc(-8, -10, 4, "#fff6d0", 1, 0).disc(9, -7, 3.4, "#fff6d0", 1, 0)); b.sparks(10, 3, "#d8ff8a"); },
  curse_70: (b) => { b.skull(50, 44, 1.1, "#d8f0a0", "#5a9a1a"); around(9, 42, (x, y, _a, i) => b.disc(x, y, 5 + (i % 3) * 2, "#a8d82a", 1, 8)); b.smoke(50, 84, 1, "#7a9a2a", 0.8); },
  // pact
  curse_41: (b) => { hand(b, 40, 56, 0.95, "#8a2a5a"); b.heart(66, 28, 0.72, "#ff2a5a"); drops(b, "#e01a4a", [[74, 58, 0.4], [68, 76, 0.32]]); },
  curse_51: (b) => { wave(b, 84, "#3a0a24", 6); hand(b, 24, 66, 0.62, "#a83a6a"); hand(b, 78, 66, 0.62, "#a83a6a"); hand(b, 50, 50, 0.92, "#c04a7a"); b.glow(50, 92, 40, "#ff2a7a", 0.6); },
  curse_61: (b) => { b.hoop(34, 50, 21, 7, 1, "#ff5a8a").hoop(66, 50, 21, 7, 1, "#c02a6a"); b.heart(50, 52, 0.45, "#ff8ab0").ray([[4, 50], [14, 50]], 3).ray([[86, 50], [96, 50]], 3); },
  curse_71: (b) => { for (const [r, a] of [[44, 0], [35, 1], [26, 2]] as const) b.cut(50, 50, r, a, a + 4.4, 9, r === 35 ? "#ff8ae0" : "#a02a8a"); b.disc(50, 50, 20, "#08030c", 1, 26).glow(50, 50, 30, "#c03aa8", 0.35); b.sparks(14, 8, "#ffb0f0"); },
  // spectre
  curse_42: (b) => { b.ghost(28, 52, 0.72, "#8aa8ff"); for (const r of [26, 38, 50]) b.cut(36, 50, r, -0.75, 0.75, 7, "#c8d8ff"); },
  curse_52: (b) => { b.hoop(50, 50, 42, 3, 1, "#8a9af0"); around(3, 26, (x, y) => b.ghost(x, y, 0.52, "#a8b8ff"), Math.PI / 6); b.eye(50, 50, 0.42, "#ff5a8a"); },
  curse_62: (b) => { b.c.save(); b.c.globalAlpha = 0.45; b.ghost(30, 50, 0.95, "#9ab0ff"); b.c.globalAlpha = 0.65; b.ghost(48, 50, 0.95, "#b8c8ff"); b.c.restore(); b.ghost(66, 50, 0.95, "#eaf0ff"); },
  curse_72: (b) => { wave(b, 86, "#26284a", 5); tomb(b, 20, 66, 0.8); tomb(b, 80, 66, 0.8); tomb(b, 50, 58, 1.1); b.ghost(50, 22, 0.55, "#b8c8ff").glow(50, 84, 40, "#8a9aff", 0.5); },
  // Classic: light
  classic_40: (b) => { around(8, 46, (x, y, a) => b.body([[50 + Math.cos(a - 0.12) * 14, 50 + Math.sin(a - 0.12) * 14], [x, y], [50 + Math.cos(a + 0.12) * 14, 50 + Math.sin(a + 0.12) * 14]], "#fff0b0", { halo: 6, rim: 0.8 })); b.eye(50, 50, 0.72, "#ffb02a"); },
  classic_50: (b) => { for (let i = 0; i < 7; i += 1) { const a = Math.PI + (i / 6) * Math.PI; b.ray([[50 + Math.cos(a) * 28, 66 + Math.sin(a) * 28], [50 + Math.cos(a) * 48, 66 + Math.sin(a) * 48]], 4, "#ffc87a"); } b.disc(50, 66, 22, "#ffb84a", 1, 18); wave(b, 74, "#b8603a", 5); wave(b, 86, "#7a3a34", 4); },
  classic_60: (b) => { b.body([[36, 30], [64, 30], [74, 52], [72, 84], [28, 84], [26, 52]], "#ffd8a0", { round: true }).body([[40, 14], [60, 14], [60, 32], [40, 32]], "#c8905a", { halo: 2 }).cross(50, 60, 0.6, "#ffffff"); b.sparks(8, 5, "#fff0c0"); },
  classic_70: (b) => { b.ray([[50, 0], [50, 96]], 18, "#fff6d0", 0.7); wing(b, 42, 56, 0.95, -1, "#ffffff"); wing(b, 58, 56, 0.95, 1, "#ffffff"); b.disc(50, 34, 9, "#ffe0a0", 1, 14).body([[42, 46], [58, 46], [66, 84], [34, 84]], "#fff3d0").hoop(50, 18, 13, 3, 0.35, "#ffd45a"); },
  // protection
  classic_41: (b) => { b.disc(50, 50, 38, "#d8a83a", 1, 14).disc(50, 50, 29, "#f0d080", 1, 0); b.cross(50, 50, 0.75, "#a8602a").sparks(6, 4); },
  classic_51: (b) => { for (const x of [16, 38, 62, 84]) b.ray([[x, 8], [x, 92]], 8, "#ffe0a0", 0.9); b.cut(50, 130, 96, -2.2, -0.94, 10, "#ffffff"); b.ray([[24, 60], [4, 60]], 3).ray([[76, 60], [96, 60]], 3); },
  classic_61: (b) => { wing(b, 30, 74, 1.15, 1, "#fff3d0"); wing(b, 70, 74, 1.15, -1, "#fff3d0"); b.heart(50, 66, 0.5, "#ffb05a"); },
  classic_71: (b) => { b.glow(50, 60, 48, "#ffd98a", 0.7).body([[50, 2], [92, 28], [8, 28]], "#ffe0a0").body([[8, 28], [92, 28], [92, 36], [8, 36]], "#e8c070"); for (const x of [18, 39, 61, 82]) b.body([[x - 5, 38], [x + 5, 38], [x + 5, 82], [x - 5, 82]], "#fff0d0", { halo: 3 }); b.body([[4, 82], [96, 82], [96, 94], [4, 94]], "#e8c070"); },
  // judgement
  classic_42: (b) => { b.vine([[16, 90], [30, 60], [64, 66], [70, 36], [44, 20], [86, 10]], 6, "#e8a83a").ray([[26, 70], [62, 62], [68, 38], [50, 22], [84, 12]], 3, "#ffe9a0"); for (const [x, y] of [[62, 62], [50, 22], [84, 12]]) b.star(x, y, 12, "#ffffff"); },
  classic_52: (b) => { b.ray([[50, 0], [50, 46]], 14, "#ffd45a", 0.8).body([[36, 92], [34, 70], [44, 58], [58, 60], [66, 72], [78, 74], [78, 92]], "#8a5a3a", { round: true }).disc(48, 50, 10, "#d8a070", 1, 6); b.hoop(54, 92, 34, 4, 0.2, "#ffc03a"); },
  classic_62: (b) => { b.sun(50, 50, 18, "#ff9a1c", 14); hand(b, 50, 54, 0.6, "#fff0d0"); },
  classic_72: (b) => { for (const [x, y, k, t] of [[20, 40, 0.62, 0.2], [80, 40, 0.62, -0.2], [50, 46, 0.98, 0]] as const) b.at(x, y, k, Math.PI + t, (g) => g.sword(0, 0, 1, 0, "#fff6d0", "#ffb02a")); b.hoop(50, 90, 42, 5, 0.2, "#ffd45a").glow(50, 88, 34, "#ffc03a", 0.7); },
  // Rare and legendary
  sold_twin: (b) => { b.body([[50, 6], [80, 20], [86, 54], [72, 88], [28, 88], [14, 54], [20, 20]], "#c89a3a", { round: true }).body([[50, 14], [72, 26], [77, 54], [66, 80], [34, 80], [23, 54], [28, 26]], "#5a8ab8", { round: true, halo: 14 }); b.hood(42, 54, 0.52, "#2a4a7a", "#ffffff").hood(62, 54, 0.52, "#a8d8ff", "#ff5ad8").ray([[30, 66], [46, 24]], 3, "#ffffff", 0.7); },
  sold_oasis: (b) => { b.disc(50, 78, 42, "#2fa8b8", 0.42, 16).disc(50, 76, 30, "#7ff0e0", 0.36, 8); b.vine([[62, 72], [58, 46], [66, 24]], 7, "#8a5a34"); for (const t of [-1.6, -0.9, 0, 0.9, 1.6]) b.leaf(66 + Math.sin(t) * 16, 24 - Math.cos(t) * 10, 0.72, t, "#4fb05a"); b.drop(32, 44, 0.8, "#8ff0ff").glow(50, 74, 30, "#d8fff4", 0.5); },
  sold_cronos: (b) => { b.sun(50, 50, 25, "#e0a83a", 12).disc(50, 50, 29, "#fff0c8", 1, 12); around(12, 23, (x, y) => b.disc(x, y, 1.9, "#5a3a1c", 1, 0)); b.ray([[50, 50], [50, 32]], 4, "#8a3a1c").ray([[50, 50], [37, 57]], 4, "#8a3a1c"); b.cut(50, 50, 43, 0.4, -3.6, 9, "#ffd45a"); },
  sold_nova: (b) => { b.glow(50, 50, 52, "#ff7a2c", 1).sun(50, 50, 22, "#ffb04a", 16).star(50, 50, 34, "#fff4d0").hoop(50, 50, 44, 5, 0.45, "#ffd08a").sparks(14, 9, "#fff0c0"); },
  legend_draco: (b) => { b.flame(22, 70, 0.9, "#ff5a1c").flame(80, 72, 0.8, "#ff5a1c"); for (const s of [-1, 1]) b.at(50, 34, 1, s * 0.5, (g) => g.body([[s * 10, 0], [s * 16, -30], [s * 26, -36], [s * 22, -4]], "#f0dcb0", { halo: 4 })); b.body([[50, 20], [72, 32], [76, 54], [62, 76], [56, 92], [44, 92], [38, 76], [24, 54], [28, 32]], "#d8402a", { round: true, halo: 16 }).ray([[32, 48], [45, 55]], 4, "#ffe04a").ray([[68, 48], [55, 55]], 4, "#ffe04a").disc(45, 82, 2.4, "#1b0a08", 1, 0).disc(55, 82, 2.4, "#1b0a08", 1, 0); },
  legend_leviathan: (b) => { b.vine([[4, 96], [22, 62], [44, 44], [70, 34], [66, 14]], 17, "#2f8ab8").body([[52, 8], [86, 4], [96, 20], [82, 34], [56, 30]], "#3fa8d8", { round: true, halo: 12 }).disc(76, 16, 3.6, "#ffe04a", 1, 6); b.body([[-4, 84], [14, 70], [32, 84], [50, 68], [68, 84], [86, 70], [104, 84], [104, 104], [-4, 104]], "#8fe8ff", { round: true, halo: 8 }).sparks(8, 3, "#e0fbff"); },
  legend_eternity: (b) => { b.hoop(50, 50, 44, 4, 1, "#d8c0ff"); b.body([[24, 12], [76, 12], [76, 20], [56, 46], [56, 54], [76, 80], [76, 88], [24, 88], [24, 80], [44, 54], [44, 46], [24, 20]], "#b89aff", { halo: 16 }).body([[34, 22], [66, 22], [51, 42], [49, 42]], "#ffe8a0", { halo: 2 }); for (const y of [50, 58, 66]) b.disc(50, y, 2.4, "#fff4c0", 1, 6); b.star(50, 80, 10, "#ffffff"); },
  // Naturalist: thorns
  naturalist_40: (b) => { for (const [x, k] of [[12, 1.4], [30, 2], [50, 2.6], [72, 3.3], [92, 2.4]]) b.thorn(x, 84 - k * 4, 0.15, k, "#8ab84a"); b.vine([[-4, 90], [30, 84], [60, 92], [104, 84]], 8, "#4f8a36"); },
  naturalist_50: (b) => { b.vine([[6, 92], [20, 60], [50, 72], [76, 56], [94, 84]], 6); for (const [x, y, r] of [[30, 48, 15], [66, 40, 18], [52, 74, 13]]) { b.disc(x, y, r, "#e8325a", 1, 8).hoop(x, y, r * 0.5, 2, 1, "#ffb0c0", 0.9).glow(x, y, r * 0.5, "#ffd0dc", 0.6); } b.thorn(14, 62, -0.8, 1.2).thorn(88, 62, 0.8, 1.2).leaf(84, 80, 0.5, 2).leaf(16, 82, 0.5, -2); },
  naturalist_60: (b) => { b.leaf(50, 34, 1.5, 0, "#6cc04a").drop(50, 70, 1.05, "#ffc84a").glow(50, 70, 20, "#fff0b0", 0.7); },
  naturalist_70: (b) => { b.disc(50, 88, 46, "#2a5a24", 0.22, 6); around(9, 24, (x, _y, a) => b.at(50 + (x - 50) * 1.2, 80, 1, a * 0.001 + (x - 50) / 42, (g) => g.body([[-6, 10], [0, -58], [6, 10]], "#5aa83a", { halo: 5 }))); b.disc(50, 72, 10, "#ff8fa8", 1, 14); },
  // roots
  naturalist_41: (b) => { b.hoop(50, 50, 43, 4, 1, "#b8d0ff"); b.disc(68, 24, 13, "#fff6d8", 1, 18).beast(48, 56, 1.1, "#7c8698", "#ffe04a"); },
  naturalist_51: (b) => { b.cut(46, 74, 44, -2.6, -0.5, 10, "#d8e08a").beast(68, 40, 0.8, "#8a94a4", "#ffd45a").star(22, 82, 13, "#ffffff").smoke(24, 90, 0.9, "#c8ac84", 0.8); },
  naturalist_61: (b) => { b.hoop(50, 50, 43, 4, 1, "#a8f0ff"); for (const s of [-1, 1]) b.vine([[50 + s * 7, 44], [50 + s * 20, 30], [50 + s * 18, 10]], 5, "#d86ab0").vine([[50 + s * 17, 28], [50 + s * 32, 18]], 4, "#d86ab0"); b.body([[36, 42], [64, 42], [60, 66], [54, 84], [46, 84], [40, 66]], "#bfe8f8", { round: true, halo: 12 }).disc(42, 54, 3.4, "#1b1424", 1, 0).disc(58, 54, 3.4, "#1b1424", 1, 0); },
  naturalist_71: (b) => { b.glow(50, 50, 50, "#b06aff", 0.7); for (const [x, t] of [[24, -0.5], [38, -0.2], [62, 0.2], [76, 0.5]] as const) b.at(x, 30, 1, t, (g) => g.body([[-6, 12], [0, -28], [6, 12]], "#c88aff", { halo: 8 })); b.beast(50, 58, 1.22, "#3a2a5a", "#ff4af0").sparks(10, 7, "#e8c8ff"); },
  // beast
  naturalist_42: (b) => { b.beast(50, 50, 1.2, "#8a94a4", "#ffd45a").sparks(5, 2, "#e8f0ff"); },
  naturalist_52: (b) => { for (const [x, y, k] of [[24, 38, 0.52], [76, 38, 0.52], [50, 54, 0.8]]) { for (const s of [-1, 1]) b.at(x, y - 8 * k, k, 0, (g) => g.body([[s * 18, -14], [s * 40, -22], [s * 44, -40], [s * 32, -32], [s * 16, -26]], "#f0e4c8", { halo: 2 })); b.beast(x, y, k, "#8a6440", "#ff7a3a", true); } b.smoke(50, 92, 1.4, "#c8ac84", 0.9); },
  naturalist_62: (b) => { b.heart(50, 54, 1.05, "#ffb02a"); b.beast(50, 52, 0.62, "#6a5038", "#fff0a0").hoop(50, 50, 44, 4, 1, "#ffe0a0"); },
  naturalist_72: (b) => { b.beast(22, 40, 0.62, "#8a5a34", "#ffcf5a", true).beast(78, 40, 0.62, "#8a5a34", "#ffcf5a", true).beast(50, 60, 1.02, "#c89058", "#ff5a2a", true); b.star(50, 12, 11, "#ffe9a0"); },
  // Assassin: poison
  assassin_40: (b) => { b.at(50, 50, 0.95, 0, (g) => { g.c.translate(-50, -50); snake(g, "#4f9a24"); }); b.dagger(28, 24, 0.55, -0.7, "#d8ff9a", "#3f7a2a"); },
  assassin_50: (b) => { b.at(28, 40, 1, 0.9, (g) => g.body([[-10, -22], [10, -22], [10, -10], [18, 14], [-18, 14], [-10, -10]], "#c8e0f0", { round: true, halo: 4 }).body([[-13, 0], [13, 0], [17, 14], [-17, 14]], "#d0f03a", { halo: 4 })); b.body([[52, 46], [72, 50], [92, 66], [96, 92], [60, 94], [56, 72]], "#c0e02a", { round: true }); drops(b, "#e0ff4a", [[78, 36, 0.5], [92, 50, 0.35]]); },
  assassin_60: (b) => { b.body([[38, 34], [62, 34], [78, 66], [70, 90], [30, 90], [22, 66]], "#c8f0dc", { round: true }).body([[28, 58], [72, 58], [76, 70], [68, 87], [32, 87], [24, 70]], "#4ad08a", { round: true, halo: 6 }).body([[41, 12], [59, 12], [59, 36], [41, 36]], "#c8f0dc", { halo: 2 }).body([[39, 6], [61, 6], [61, 16], [39, 16]], "#8a5630", { halo: 0 }).cross(50, 72, 0.4, "#ffffff"); },
  assassin_70: (b) => { b.vine([[30, 86], [10, 60], [22, 26], [54, 12], [78, 28]], 13, "#8aa81c").body([[70, 22], [90, 24], [86, 56], [76, 40]], "#5a7a10").disc(48, 80, 20, "#8aa81c", 0.7, 10).body([[62, 78], [84, 62], [96, 70], [82, 76], [94, 84], [72, 90]], "#a0c020"); drops(b, "#d8ff4a", [[86, 70, 0.4]]); b.glow(42, 74, 5, "#ff3b2a", 1).glow(54, 74, 5, "#ff3b2a", 1); },
  // shadow
  assassin_41: (b) => { b.eye(50, 56, 0.95, "#a45cf0").ray([[12, 12], [88, 92]], 8, "#ffffff").ray([[12, 12], [88, 92]], 14, "#a45cf0", 0.5).dagger(20, 20, 0.6, 2.3, "#e4c4ff"); },
  assassin_51: (b) => { b.glow(50, 50, 50, "#6a4fd0", 0.5).disc(54, 48, 33, "#c8b8ff", 1, 20).disc(66, 42, 29, "#140a24", 1, 0); for (const [x, y] of [[20, 20], [84, 74], [72, 16]]) b.star(x, y, 7, "#e8dcff"); b.smoke(50, 90, 1.2, "#2a1a48", 0.95); },
  assassin_61: (b) => { b.c.save(); for (const [x, a] of [[26, 0.3], [40, 0.5]] as const) { b.c.globalAlpha = a; b.hood(x, 50, 0.95, "#6a5ac8", "#ffffff"); } b.c.restore(); b.hood(62, 50, 0.98, "#3a2470", "#e0a0ff"); },
  assassin_71: (b) => { b.disc(50, 50, 40, "#0a0512", 1, 20); around(6, 34, (x, y, a) => b.dagger(x, y, 0.55, a - Math.PI / 2, "#d8c0ff", "#4a1f7a")); b.eye(50, 50, 0.5, "#c03aff"); },
  // blades
  assassin_42: (b) => { for (const y of [38, 62]) b.ray([[4, y + 10], [62, y]], 2.6, "#ffffff", 0.6); b.at(52, 48, 1.15, Math.PI / 2 - 0.14, (g) => g.dagger(0, 0, 1.2, 0, "#f0f4ff")); b.star(92, 42, 12, "#ffffff"); },
  assassin_52: (b) => { around(4, 21, (x, y, a) => b.dagger(x, y, 0.85, a + Math.PI / 2, "#ffe0f0", "#a02a6a")); b.disc(50, 50, 7, "#ffb0dc", 1, 10); for (const a of [0.3, 1.87, 3.44, 5.01]) b.cut(50, 50, 43, a, a + 1, 7, "#ff8ad0"); },
  assassin_62: (b) => { hand(b, 50, 58, 0.95, "#e8b8a0"); for (const [x, t] of [[22, -0.6], [42, -0.15], [62, 0.15], [82, 0.6]] as const) b.dagger(x, 24, 0.5, t, "#f4e8ff"); },
  assassin_72: (b) => { for (let i = 0; i < 11; i += 1) b.dagger(12 + ((i * 37) % 80), 14 + ((i * 53) % 76), 0.42, 0.6 + (i % 3) * 0.2, i % 2 ? "#ffffff" : "#ffc0e4", "#c02a8a"); b.cut(50, 50, 40, 0.6, 3.4, 8, "#ff6ac8").cut(50, 50, 40, 3.8, 6.4, 8, "#ff6ac8"); },
  // Hunter: precision
  hunter_40: (b) => { for (const o of [-10, 0, 10]) b.ray([[6, 94 - o], [50 + o, 50]], 3, "#ffd48a", 0.6); b.arrow(56, 44, 1.05, Q, "#ffffff", "#ffb04a").glow(84, 16, 18, "#ffe0b0", 1); },
  hunter_50: (b) => { b.hoop(50, 50, 36, 4, 1, "#ffb04a").hoop(50, 50, 21, 3, 1, "#ff6a3a").disc(50, 50, 8, "#ff3b2a", 1, 14); b.arrow(68, 32, 0.8, Math.PI + Q, "#fff0c0", "#d86a2a"); b.star(50, 50, 14, "#ffffff"); },
  hunter_60: (b) => { for (const r of [40, 29, 18]) b.hoop(50, 60, r, 3, 0.42, "#ffe8c0", 0.8); b.drop(50, 34, 1, "#a8e0ff").glow(50, 60, 22, "#fff6e0", 0.7); },
  hunter_70: (b) => { b.ray([[0, 100], [70, 30]], 20, "#ffc84a", 0.7).ray([[0, 88], [66, 28]], 6, "#fff0c0").ray([[12, 100], [72, 34]], 6, "#fff0c0").star(76, 24, 24, "#ffffff").glow(76, 24, 30, "#ffe9a0", 1).sparks(12, 6, "#ffe9a0"); },
  // traps
  hunter_41: (b) => { b.at(50, 52, 1, 0, (g) => { for (let i = -3; i <= 3; i += 1) { g.ray([[i * 13 - 20, -40], [i * 13 + 20, 40]], 2.2, "#e0c898").ray([[i * 13 + 20, -40], [i * 13 - 20, 40]], 2.2, "#e0c898"); } }); for (const [x, y] of [[12, 14], [88, 14], [12, 90], [88, 90]]) b.disc(x, y, 8, "#8d95a3", 1, 4); },
  hunter_51: (b) => { b.disc(48, 60, 27, "#4a4652", 1, 8); around(6, 27, (x, y, a) => b.at(x, y, 1, a + Math.PI / 2, (g) => g.thorn(0, -3, 0, 0.8, "#a8a4b4")), 0, 48, 60); b.vine([[56, 36], [66, 18], [80, 20]], 4, "#c8a878").star(82, 18, 15, "#ffb02a").glow(40, 50, 12, "#ffffff", 0.5).disc(48, 60, 8, "#ff4a2a", 1, 16); },
  hunter_61: (b) => { for (const [x, y, k, t] of [[16, 30, 1, -0.6], [84, 30, 1, 0.6], [30, 76, 1.1, -2.2], [72, 78, 1.1, 2.2], [50, 16, 1, 0], [10, 62, 0.8, -1.5], [90, 60, 0.8, 1.5]] as const) b.leaf(x, y, k, t, "#5a8a3c"); b.hood(50, 52, 0.62, "#4a6a34", "#ffe9a0"); },
  hunter_71: (b) => { b.jaws(26, 34, 0.6, "#b8a88a").jaws(74, 34, 0.6, "#b8a88a").jaws(50, 66, 0.98, "#d8c49a"); b.glow(50, 74, 26, "#ff8a3c", 0.5); },
  // tempest
  hunter_42: (b) => { for (const t of [-0.5, 0, 0.5]) b.at(30, 72, 1, Q + t, (g) => g.arrow(0, -34, 0.78, 0, "#e0f4ff", "#4a90d8")); around(3, 14, (x, y) => b.star(x + 26, y - 26, 7, "#ffffff")); },
  hunter_52: (b) => { for (const [y, r] of [[28, 13], [52, 17], [76, 12]]) b.cut(70, y, r, -2.2, 1.9, 8, "#c8f0ff").ray([[6, y - r + 1], [68, y - r + 1]], 4, "#c8f0ff", 0.9); b.arrow(40, 52, 0.85, Math.PI / 2, "#ffffff", "#8fd8f0"); },
  hunter_62: (b) => { b.boot(58, 50, 0.95, "#6a9a8a"); wing(b, 36, 40, 0.75, -1, "#d8fff0"); for (const r of [36, 46]) b.cut(50, 60, r, 1.6, 3, 6, "#b0ffe8"); },
  hunter_72: (b) => { b.smoke(50, 14, 1.5, "#2c3a5c", 1); for (let i = 0; i < 9; i += 1) b.arrow(12 + ((i * 29) % 82), 40 + ((i * 41) % 48), 0.5, Math.PI + 0.25, "#ffffff", "#5a90d8"); },
};
