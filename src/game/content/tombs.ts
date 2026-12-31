import { roll } from "./grown";
import type { DamageElement, Lang, MonsterWit } from "../types";
import type { CreatureClass } from "./creatures";

/**
 * The Necropolis. Pharaoh Ankhemar heard of the Hush before anybody else: the thing that eats names. So he had his own
 * cut into every stone of a pyramid, two hundred thousand times. The Hush came, and could not swallow the name; it ate
 * all the rest. Above, on the third floor, sits a name with no man in it. Below, on the third floor down, sits the man,
 * who remembers everything but what he was called. The two lesser pyramids are his queens' and his scarabs'.
 *
 * Everything the place is made of is here: floors, beasts, owners, doors and what opens them.
 */
const t = (pt: string, en: string): Record<Lang, string> => ({ pt, en });

// ---------------------------------------------------------------- floors

export type TombZone = "tomb" | "undertomb" | "queens" | "scarabs";
export const TOMB_IDS = ["tomb", "tombup1", "tombup2", "tombup3", "tombdn1", "tombdn2", "tombdn3", "queens", "scarabs"] as const;
export type TombId = (typeof TOMB_IDS)[number];
interface Plan { zone: TombZone; seed: number; w: number; h: number; cols: number; rows: number; /** Second ground, and what lies in the middle of some rooms. */ patch: string; pool: string; depth: number; /** Chests, counted without the great one. */ chests: number; great?: boolean; names: Record<Lang, string> }
/** Going up a pyramid grows narrow. This one goes down as well, and there it grows wide. */
export const TOMBS: Record<TombId, Plan> = {
  tomb: { zone: "tomb", seed: 3001, w: 77, h: 40, cols: 5, rows: 3, patch: "k", pool: "W", depth: 1, chests: 3, names: t("Grande Pirâmide, térreo", "The Great Pyramid, ground floor") },
  tombup1: { zone: "tomb", seed: 3011, w: 77, h: 34, cols: 5, rows: 3, patch: "k", pool: "s", depth: 1, chests: 3, names: t("Grande Pirâmide, 1º andar", "The Great Pyramid, 1st floor") },
  tombup2: { zone: "tomb", seed: 3021, w: 67, h: 34, cols: 5, rows: 3, patch: "k", pool: "s", depth: 2, chests: 4, names: t("Grande Pirâmide, 2º andar", "The Great Pyramid, 2nd floor") },
  tombup3: { zone: "tomb", seed: 3031, w: 57, h: 34, cols: 3, rows: 3, patch: "k", pool: "L", depth: 3, chests: 2, great: true, names: t("Grande Pirâmide, 3º andar", "The Great Pyramid, 3rd floor") },
  tombdn1: { zone: "undertomb", seed: 3041, w: 77, h: 34, cols: 5, rows: 3, patch: "s", pool: "W", depth: 1, chests: 3, names: t("Pirâmide Invertida, subsolo 1", "The Inverted Pyramid, 1st below") },
  tombdn2: { zone: "undertomb", seed: 3051, w: 77, h: 40, cols: 5, rows: 3, patch: "s", pool: "W", depth: 2, chests: 4, names: t("Pirâmide Invertida, subsolo 2", "The Inverted Pyramid, 2nd below") },
  tombdn3: { zone: "undertomb", seed: 3061, w: 77, h: 40, cols: 5, rows: 3, patch: "s", pool: "L", depth: 3, chests: 3, great: true, names: t("Pirâmide Invertida, subsolo 3", "The Inverted Pyramid, 3rd below") },
  queens: { zone: "queens", seed: 3071, w: 57, h: 34, cols: 3, rows: 3, patch: "s", pool: "W", depth: 2, chests: 4, great: true, names: t("Pirâmide das Três Rainhas", "Pyramid of the Three Queens") },
  scarabs: { zone: "scarabs", seed: 3081, w: 57, h: 34, cols: 3, rows: 3, patch: "k", pool: "s", depth: 2, chests: 4, great: true, names: t("Pirâmide do Enxame", "Pyramid of the Swarm") },
};
export interface TombFloor { rows: string[]; back: [number, number]; /** The way on, or both ways on. */ on: [number, number][]; doors: [number, number][]; chests: [number, number][]; great?: [number, number]; scale?: [number, number] }
/** Floors with something written by the way in. */
const WALLS = new Set<TombId>(["tomb", "tombup1", "tombup3", "tombdn1", "tombdn2", "tombdn3"]);
/** Halls in rows, the left the mirror of the right, as whoever built them wanted it. */
function lay(id: TombId): TombFloor {
  const { seed, w, h, cols, rows, patch, pool, chests, great } = TOMBS[id];
  const main = TOMBS[id].zone === "undertomb" || id === "queens" ? "k" : "s";
  const grid = Array.from({ length: h }, () => Array.from({ length: w }, () => "C"));
  const mid = (cols - 1) / 2;
  const [cw, ch] = [(w - 4) / cols, (h - 7) / rows];
  const hall = Array.from({ length: rows }, (_, r) => Array.from({ length: cols }, (_, c) => {
    const twin = Math.min(c, cols - 1 - c);
    const left = Math.round(2 + (twin + 0.5) * cw);
    const chief = c === mid && r === 0;
    return { x: c === mid ? (w - 1) / 2 : c < mid ? left : w - 1 - left, y: Math.round(5 + (r + 0.5) * ch), rx: chief ? Math.floor(cw / 2) - 1 : Math.min(Math.floor(cw / 2) - 1, 4 + Math.floor(roll(seed, twin, r, 1) * 4)), ry: Math.min(Math.floor(ch / 2) - 1, chief ? 9 : 3 + Math.floor(roll(seed, twin, r, 2) * 2)) };
  }));
  const dig = (x0: number, y0: number, x1: number, y1: number) => { for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y += 1) for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x += 1) grid[y][x] = main; };
  for (const { x, y, rx, ry } of hall.flat()) dig(x - rx, y - ry, x + rx, y + ry);
  // Every way between two halls, and then some of them walled up again, both sides alike, as long as nobody is shut in.
  type Way = [a: number, b: number];
  const ways: Way[] = [];
  for (let r = 0; r < rows; r += 1) for (let c = 0; c < cols; c += 1) { if (c + 1 < cols) ways.push([r * cols + c, r * cols + c + 1]); if (r + 1 < rows) ways.push([r * cols + c, (r + 1) * cols + c]); }
  const twinOf = (n: number) => Math.floor(n / cols) * cols + cols - 1 - (n % cols);
  const whole = (list: Way[]) => { const seen = new Set([0]); for (let grew = true; grew;) { grew = false; for (const [a, b] of list) if (seen.has(a) !== seen.has(b)) { seen.add(a); seen.add(b); grew = true; } } return seen.size === cols * rows; };
  let open = ways;
  for (const [a, b] of ways) {
    if (roll(seed, Math.min(a, twinOf(b)), Math.min(b, twinOf(a)), 3) > 0.4) continue;
    const less = open.filter(([i, j]) => !(i === a && j === b) && !(Math.min(twinOf(a), twinOf(b)) === Math.min(i, j) && Math.max(twinOf(a), twinOf(b)) === Math.max(i, j)));
    if (whole(less)) open = less;
  }
  const at = (n: number) => hall[Math.floor(n / cols)][n % cols];
  for (const [a, b] of open) { const [p, q] = [at(a), at(b)]; if (p.y === q.y) dig(p.x, p.y - 1, q.x, p.y + 1); else dig(p.x - 1, p.y, p.x + 1, q.y); }
  for (let y = 1; y < h - 1; y += 1) for (let x = 1; x < w - 1; x += 1) if (grid[y][x] === main && roll(seed, Math.min(x, w - 1 - x) >> 2, y >> 1, 9) < 0.28) grid[y][x] = patch;
  // Chests in the lower corners of the halls furthest from the way in, one to a hall.
  const gate = hall[rows - 1][mid];
  const order = hall.flat().filter((room) => room !== gate && room !== hall[0][mid]).sort((a, b) => Math.hypot(b.x - gate.x, b.y - gate.y) - Math.hypot(a.x - gate.x, a.y - gate.y) || a.x - b.x);
  const boxes = Array.from({ length: chests }, (_, i): [number, number] => { const room = order[Math.floor((i * order.length) / chests)]; return [room.x + (room.x < w / 2 ? 1 - room.rx : room.rx - 1), room.y + room.ry - 1]; });
  const chief = hall[0][mid];
  const prize: [number, number] | undefined = great ? [chief.x, chief.y - chief.ry + 1] : undefined;
  const kept = [...boxes, ...(prize ? [prize] : []), [gate.x, gate.y] as [number, number]];
  const spoken: [number, number][] = [[gate.x - 3, gate.y], ...(prize && (id === "queens" || id === "scarabs") ? [[prize[0] + 4, prize[1]] as [number, number]] : []), ...(id === "tombdn2" ? [[chief.x + 3, chief.y] as [number, number]] : [])];
  const clear = (x: number, y: number) => [...kept, ...spoken].every(([i, j]) => Math.max(Math.abs(i - x), Math.abs(j - y)) > 1);
  for (const [n, room] of hall.flat().entries()) {
    const { x, y, rx, ry } = room;
    for (const s of [-1, 1]) if (clear(x + s * rx, y - ry) && ry > 2) grid[y - ry][x + s * rx] = "T";
    if (room !== gate && room !== chief && pool !== main && pool !== "s" && (Math.min(n % cols, cols - 1 - (n % cols)) + Math.floor(n / cols)) % 2 === 0) { for (let i = -1; i <= 1; i += 1) grid[y][x + i] = pool; }
    if (ry >= 3) for (let k = 3; k < rx; k += 3) for (const s of [-1, 1]) for (const v of [-1, 1]) if (clear(x + s * k, y + v * 2)) grid[y + v * 2][x + s * k] = "K";
  }
  for (const [x, y] of kept.slice(0, -1)) grid[y][x] = "R";
  // The dowry of the lesser two, once for each character, beside the great chest; and the wall that tells the story.
  if (id === "queens" || id === "scarabs") grid[prize![1]][prize![0] + 4] = "R";
  if (WALLS.has(id)) grid[gate.y][gate.x - 3] = "e";
  if (id === "tombdn2") grid[chief.y][chief.x + 3] = "l";
  grid[gate.y][gate.x] = "<";
  // The ways on lie in the wall over the first row, behind a door where there is one.
  const over = (room: { x: number; y: number; ry: number }, door: boolean): [number, number] => { const top = room.y - room.ry; grid[top - 3][room.x] = ">"; grid[top - 2][room.x] = main; grid[top - 1][room.x] = door ? "Q" : main; return [room.x, top - 3]; };
  const doors = id === "tomb" ? [true, false] : [id === "tombdn1" || id === "tombdn2"];
  const on = id === "tomb" ? [over(hall[0][0], true), over(hall[0][cols - 1], false)] : great ? [] : [over(chief, doors[0])];
  return { rows: grid.map((row) => row.join("")), back: [gate.x, gate.y], on, doors: on.flatMap(([x, y], i): [number, number][] => (doors[i] ? [[x, y + 2]] : [])), chests: boxes, ...(prize ? { great: prize } : {}), ...(id === "tombdn2" ? { scale: [chief.x + 3, chief.y] as [number, number] } : {}) };
}
export const TOMB_FLOORS = Object.fromEntries(TOMB_IDS.map((id) => [id, lay(id)])) as Record<TombId, TombFloor>;
export const isTombZone = (zone: string): zone is TombZone => zone === "tomb" || zone === "undertomb" || zone === "queens" || zone === "scarabs";

// ---------------------------------------------------------------- the land outside

const [LAND_W, LAND_H] = [34, 32];
/** Where the three stand on their land: their first tile, the rock under them, and how many of its rows the pyramid covers: before the lesser two runs a short passage. */
export const PEAKS = [
  { x: 9, y: 3, w: 15, h: 11, deep: 11, tall: 6.6 },
  { x: 2, y: 17, w: 9, h: 6, deep: 4, tall: 3.6 },
  { x: 22, y: 17, w: 9, h: 6, deep: 4, tall: 3.6 },
] as const;
/** The mouths: the great one stands open, the lesser two have a door two steps before the stair. */
export const TOMB_MOUTHS: { to: TombId; x: number; y: number; door: boolean }[] = [{ to: "tomb", x: 16, y: 13, door: false }, { to: "queens", x: 6, y: 20, door: true }, { to: "scarabs", x: 26, y: 20, door: true }];
/** Where Nefa has her camp. */
export const CAMP = { x: 16, y: 21 };
export const NECROPOLIS: string[] = (() => {
  const g: string[][] = Array.from({ length: LAND_H }, (_, y) => Array.from({ length: LAND_W }, (_, x) => (roll(3100, x >> 2, y >> 2, 1) < 0.16 ? "d" : "s")));
  const blocked = (x: number, y: number) => PEAKS.some((peak) => x >= peak.x - 2 && x <= peak.x + peak.w + 1 && y >= peak.y - 2 && y <= peak.y + peak.h + 2) || Math.abs(x - CAMP.x) < 4;
  for (let y = 2; y < LAND_H - 2; y += 1) for (let x = 2; x < LAND_W - 2; x += 1) if (!blocked(x, y) && [-1, 0, 1].every((j) => [-1, 0, 1].every((i) => !"cK".includes(g[y + j][x + i]))) && roll(3100, x, y, 2) < 0.09) g[y][x] = roll(3100, x, y, 3) < 0.5 ? "c" : "K";
  for (const { x, y, w, h } of PEAKS) for (let j = 0; j < h; j += 1) for (let i = 0; i < w; i += 1) g[y + j][x + i] = "C";
  for (const { x, y, door } of TOMB_MOUTHS) { g[y][x] = ">"; if (door) { g[y + 1][x] = "s"; g[y + 2][x] = "Q"; } }
  // An avenue of guardians from the camp to the great door.
  for (const y of [15, 17, 19]) for (const s of [-1, 1]) g[y][CAMP.x + s * 3] = "r";
  g[CAMP.y - 1][CAMP.x - 3] = "E"; g[CAMP.y][CAMP.x + 3] = "q"; g[CAMP.y + 2][CAMP.x - 3] = "q";
  return g.map((row) => row.join(""));
})();

// ---------------------------------------------------------------- beasts

export interface TombBeast { id: string; names: [pt: string, en: string]; level: number; zone: TombZone; of: string; size: number; colors: [string, string]; as?: string; type: CreatureClass; wits: MonsterWit[]; weak: DamageElement[]; resist: DamageElement[]; magic: [pt: string, en: string, element: DamageElement]; lore: [pt: string, en: string] }
const beast = (id: string, names: [string, string], level: number, zone: TombZone, [of, size, body, eye, as]: [string, number, string, string, string?], type: CreatureClass, wits: string, weak: string, resist: string, magic: TombBeast["magic"], lore: [string, string]): TombBeast =>
  ({ id, names, level, zone, of, size, colors: [body, eye], ...(as ? { as } : {}), type, wits: wits.split(" ") as MonsterWit[], weak: weak.split(" ") as DamageElement[], resist: resist.split(" ") as DamageElement[], magic, lore });
export const TOMB_BEASTS: TombBeast[] = [
  beast("gold_scarab", ["Escaravelho Dourado", "Gilded Scarab"], 20, "tomb", ["bronze_scarab", 1.1, "#e8b83a", "#3affc8"], "vermin", "pack guard swift", "ice earth", "physical", ["Asa de Lâmina", "Bladewing", "earth"], ["Empurram o sol de um lado para o outro do corredor, porque ali dentro ele nunca nasce.", "They roll the sun from one end of the corridor to the other, since in there it never rises."]),
  beast("wrapped_servant", ["Servo Enfaixado", "Wrapped Servant"], 21, "tomb", ["bandaged_king", 0.92, "#d8c8a0", "#8affe0"], "undead", "tend web pack", "fire holy", "death", ["Atadura Viva", "Living Bandage", "death"], ["Prometeram a ele servir por uma vida. Ninguém disse a de quem.", "He was hired to serve for a lifetime. Nobody said whose."]),
  beast("sand_jackal", ["Chacal de Areia", "Sand Jackal"], 22, "tomb", ["ash_hound", 1, "#c89a52", "#ffe27a"], "beast", "pack swift frenzy", "ice physical", "earth", ["Uivo Seco", "Dry Howl", "physical"], ["Guia os mortos até a porta certa. Às vezes tem fome no caminho.", "It leads the dead to the right door. Sometimes it gets hungry on the way."]),
  beast("jackal_guard", ["Guarda-Chacal", "Jackal Guard"], 23, "tomb", ["minotaur", 1, "#2a2430", "#ffd84a", "jackal"], "humanoid", "charge guard rage", "holy ice", "death", ["Alabarda da Porta", "Halberd of the Door", "physical"], ["Faz a mesma pergunta a todos: quem vem lá? Nunca ouviu uma resposta de que gostasse.", "He asks everybody the same thing: who goes there? He has never heard an answer he liked."]),
  beast("sun_falcon", ["Falcão do Sol", "Sun Falcon"], 24, "tomb", ["dune_harpy", 1.05, "#ffb83a", "#ff5a1c"], "beast", "swift caster blink", "ice energy", "fire", ["Mergulho do Meio-Dia", "Noon Dive", "fire"], ["Voa em círculos num teto pintado de céu, e jura que falta pouco para achar a saída.", "It circles under a ceiling painted as sky, and swears the way out is near."]),
  beast("sun_priest", ["Sacerdote do Sol", "Priest of the Sun"], 26, "tomb", ["hollow_priest", 1.05, "#f0d8a0", "#ff9a2c"], "undead", "caster ignite tend", "ice death", "fire holy", ["Disco em Chamas", "Burning Disc", "fire"], ["Reza o nome do Faraó o dia inteiro. Quando perguntam quem foi, ele recomeça do início.", "He prays the Pharaoh's name all day. Asked who that was, he starts again from the beginning."]),
  beast("stone_colossus", ["Colosso Talhado", "Carved Colossus"], 27, "tomb", ["quarry_golem", 1.15, "#c8a878", "#5affe0"], "giant", "throw charge", "energy ice", "earth", ["Mil Blocos", "A Thousand Blocks", "earth"], ["Cada bloco dele tem o mesmo nome escrito. Ele acha que é o seu.", "Every block of him has the same name on it. He believes it is his own."]),
  beast("sphinx", ["Esfinge Menor", "Lesser Sphinx"], 29, "tomb", ["glass_stag", 1, "#e0b870", "#3ad8ff", "sphinx"], "beast", "mute charge guard", "ice energy", "holy earth", ["Pergunta sem Resposta", "Question with No Answer", "holy"], ["Só conhece um enigma, e esqueceu a resposta. Devora quem acerta e quem erra, por via das dúvidas.", "It knows a single riddle and has forgotten the answer. It eats the right and the wrong alike, to be safe."]),

  beast("grave_robber", ["Saqueador Perdido", "Lost Robber"], 24, "undertomb", ["ghoul", 1, "#7a6a50", "#ffd84a"], "humanoid", "throw skittish frenzy", "fire holy", "earth", ["Pá nas Costas", "Shovel in the Back", "physical"], ["Desceu para uma noite de trabalho. Ainda carrega o saco cheio, e continua descendo.", "He came down for one night's work. The sack is still full, and he is still going down."]),
  beast("crypt_asp", ["Naja da Cripta", "Crypt Asp"], 25, "undertomb", ["tide_serpent", 0.72, "#3a6a3a", "#ffd84a"], "reptile", "venom swift web", "ice fire", "earth", ["Beijo Verde", "Green Kiss", "earth"], ["Dorme enrolada em braços de estátua. As rainhas a chamavam de joia.", "It sleeps wound around the arms of statues. The queens called it jewellery."]),
  beast("black_scarab", ["Escaravelho Negro", "Black Scarab"], 26, "undertomb", ["bronze_scarab", 1.25, "#1c1a2a", "#a86aff"], "vermin", "pack leech guard", "holy fire", "physical death", ["Rolar a Noite", "Roll the Night", "death"], ["Se os de cima empurram o sol, alguém tem que empurrar a noite.", "If those above push the sun, somebody has to push the night."]),
  beast("embalmer", ["Embalsamador", "The Embalmer"], 31, "undertomb", ["last_confessor", 1, "#8a5a3a", "#8affa0"], "undead", "sap venom tend", "fire holy", "death earth", ["Gancho e Sal", "Hook and Salt", "death"], ["Tira tudo o que estraga: o coração, a dúvida, a saudade. Trabalha muito bem.", "He takes out whatever spoils: the heart, the doubt, the longing. His work is excellent."]),
  beast("living_jar", ["Vaso Vivo", "Living Jar"], 32, "undertomb", ["powder_keg", 1.15, "#c87a4a", "#6affd8", "jar"], "vermin", "volatile mend manaburn", "physical energy", "ice", ["Tampa Aberta", "Open Lid", "death"], ["Guarda um pedaço de alguém. Balança quando ouve a voz do dono.", "It holds a piece of somebody. It rocks when it hears its owner's voice."]),
  beast("shadow_vizier", ["Vizir das Sombras", "Shadow Vizier"], 34, "undertomb", ["mute_wraith", 1.15, "#2a1c4a", "#ffb03a"], "undead", "caster mute dispel", "holy fire", "death physical", ["Decreto Apagado", "Struck Decree", "death"], ["Assinou a ordem de esquecer o Faraó, por ordem do Faraó.", "He signed the order to forget the Pharaoh, by order of the Pharaoh."]),
  beast("heart_eater", ["Devora-Corações", "The Heart Eater"], 38, "undertomb", ["tide_serpent", 1.25, "#5a7a3a", "#ff3a4a", "eater"], "beast", "charge leech frenzy", "ice holy", "earth death", ["Mais Pesado que a Pluma", "Heavier than the Feather", "physical"], ["Fica embaixo da balança, de boca aberta. Faz séculos que ninguém passa na prova.", "It waits under the scales with its mouth open. Nobody has passed the test in centuries."]),
  beast("unnamed_king", ["Rei sem Linhagem", "King of No Line"], 40, "undertomb", ["bandaged_king", 1.2, "#6a5a8a", "#ffd84a"], "undead", "rage summon sap", "fire holy", "death ice", ["Trono Vazio", "Empty Throne", "death"], ["Reinou antes do primeiro da lista. Alguém começou a lista depois dele, de propósito.", "He reigned before the first one on the list. Somebody began the list after him, on purpose."]),

  beast("handmaiden", ["Aia das Rainhas", "Handmaiden of the Queens"], 26, "queens", ["velvet_vampire", 0.98, "#c83a6a", "#ffe08a"], "undead", "leech tend mute", "holy fire", "death", ["Pente de Osso", "Comb of Bone", "death"], ["Provou a taça antes delas, como mandava o costume. O costume foi quem a matou.", "She tasted the cup before they did, as custom had it. It was the custom that killed her."]),
];

/** Who owns each of the four. They count as owners of caves (caveLords.ts): each fall is a mark. */
export interface TombLord { id: string; zone: TombZone; of: string; as?: string; size: number; level: number; names: [string, string]; title: [string, string]; wits: string; weak: string; resist: string; magic: [string, string, DamageElement]; colors: [string, string]; lore: [string, string] }
export const NAME_ALONE = "pharaoh_name", MAN_ALONE = "pharaoh_man";
export const TOMB_LORDS: TombLord[] = [
  { id: NAME_ALONE, zone: "tomb", of: "bandaged_king", as: "pharaoh", size: 1.3, level: 30, names: ["Ankhemar, Só o Nome", "Ankhemar, the Name Alone"], title: ["Quebra-Cartucho", "Cartouche Breaker"], wits: "caster summon guard", weak: "ice death", resist: "holy fire", magic: ["Duzentas Mil Vezes", "Two Hundred Thousand Times", "holy"], colors: ["#ffd24a", "#3a6ad8"], lore: ["Gravou o nome em cada pedra para o Silêncio não comer. O Silêncio comeu o resto. Pergunte qualquer coisa: ele responde com o próprio nome.", "He cut his name into every stone so the Hush could not eat it. The Hush ate the rest. Ask him anything: he answers with his own name."] },
  { id: MAN_ALONE, zone: "undertomb", of: "bandaged_king", as: "pharaoh", size: 1.4, level: 42, names: ["Aquele que Foi Ankhemar", "The One Who Was Ankhemar"], title: ["Peso da Pluma", "Weight of a Feather"], wits: "sap rage dispel", weak: "holy fire", resist: "death physical", magic: ["Eu Lembro de Tudo", "I Remember Everything", "death"], colors: ["#3a2a5a", "#ff5a7a"], lore: ["Lembra das três esposas, do gosto das tâmaras, de cada homem que morreu carregando pedra. Só não lembra como o chamavam, e pergunta com educação antes de atacar.", "He remembers his three wives, the taste of dates, every man who died carrying stone. Only not what they called him, and he asks politely before he strikes."] },
  { id: "first_queen", zone: "queens", of: "velvet_vampire", as: "queen", size: 1.25, level: 28, names: ["A Primeira Rainha", "The First Queen"], title: ["Terceira Mortalha", "The Third Shroud"], wits: "caster venom mute", weak: "fire holy", resist: "death earth", magic: ["Taça das Três", "Cup of the Three", "death"], colors: ["#3aa8a0", "#ffe08a"], lore: ["Betina costurou as três mortalhas antes de elas adoecerem. Esta leu a etiqueta.", "Betina sewed the three shrouds before they fell ill. This one read the label."] },
  { id: "night_pusher", zone: "scarabs", of: "bronze_scarab", size: 2.4, level: 27, names: ["A que Empurra a Noite", "She Who Pushes the Night"], title: ["Fim do Enxame", "End of the Swarm"], wits: "charge summon guard", weak: "ice holy", resist: "physical earth", magic: ["Amanhecer Adiado", "Dawn Put Off", "earth"], colors: ["#e0a02a", "#8a5aff"], lore: ["Cem filhas caídas a acordaram. Ela não está com raiva: está com pressa, porque já devia ser de noite.", "A hundred fallen daughters woke her. She is not angry: she is late, since it should be night by now."] },
];

/** What lives on each floor, band by band, the weakest nearest to the way in (world.ts). */
export const TOMB_BANDS: Record<TombId, [kinds: string, many: number][]> = {
  tomb: [["gold_scarab", 6], ["wrapped_servant", 6], ["gold_scarab", 6], ["sand_jackal", 7], ["wrapped_servant", 6], ["wrapped_servant sand_jackal", 6], ["sand_jackal", 7], ["gold_scarab", 6]],
  tombup1: [["sand_jackal", 6], ["wrapped_servant", 6], ["jackal_guard", 5], ["sun_falcon", 5], ["jackal_guard sand_jackal", 6], ["jackal_guard", 5], ["sun_falcon", 6]],
  tombup2: [["sun_falcon", 5], ["jackal_guard", 5], ["sun_priest", 5], ["sun_priest jackal_guard", 6], ["stone_colossus", 4], ["sun_priest", 5], ["stone_colossus", 4]],
  tombup3: [["sun_priest", 5], ["stone_colossus", 4], ["sphinx", 4], ["sphinx sun_priest", 5], ["sphinx", 4]],
  tombdn1: [["grave_robber", 6], ["crypt_asp", 6], ["grave_robber", 6], ["black_scarab", 6], ["grave_robber crypt_asp", 6], ["crypt_asp", 6], ["black_scarab", 7]],
  tombdn2: [["embalmer", 5], ["living_jar", 6], ["embalmer", 6], ["living_jar embalmer", 6], ["shadow_vizier", 5], ["living_jar", 6], ["shadow_vizier", 5], ["shadow_vizier embalmer", 6]],
  tombdn3: [["shadow_vizier", 5], ["heart_eater", 4], ["heart_eater", 5], ["unnamed_king", 4], ["heart_eater unnamed_king", 5], ["heart_eater", 5], ["unnamed_king", 5], ["unnamed_king", 5]],
  queens: [["crypt_asp", 5], ["handmaiden", 5], ["crypt_asp", 5], ["handmaiden", 6], ["handmaiden crypt_asp", 6]],
  scarabs: [["gold_scarab", 7], ["black_scarab", 6], ["gold_scarab black_scarab", 7], ["black_scarab", 7], ["black_scarab", 7]],
};

// ---------------------------------------------------------------- doors, and what opens them somewhere else

export type TombDoor = "light" | "water" | "scale" | "queens" | "scarabs";
/** The doors between the open air and each floor. */
export const BEHIND: Record<TombId, TombDoor[]> = { tomb: [], tombup1: ["light"], tombup2: ["light"], tombup3: ["light"], tombdn1: [], tombdn2: ["water"], tombdn3: ["water", "scale"], queens: ["queens"], scarabs: ["scarabs"] };
/** Floors where one of a kind lives. */
export const floorsWith = (beastId: string): TombId[] => TOMB_IDS.filter((id) => TOMB_BANDS[id].some(([names]) => names.split(" ").includes(beastId)) || (TOMBS[id].great && TOMB_LORDS.some((lord) => lord.id === beastId && lord.zone === TOMBS[id].zone)));
/** Scarabs of the tomb that have to fall before their mother lets anybody in. */
export const SWARM = { need: 100, kinds: ["gold_scarab", "black_scarab"] };
type DevicePlace = "canyon" | "oasis" | "ruins" | "cistern3" | "lake" | "tombdn2";
export interface DeviceDef { id: string; what: "mirror" | "sluice" | "feather" | "scale"; place: DevicePlace; x: number; y: number; name: Record<Lang, string>; verb: Record<Lang, string> }
const verb = { mirror: t("Virar", "Turn"), sluice: t("Abrir", "Open"), feather: t("Pegar", "Take"), scale: t("Pesar", "Weigh") };
/** Two of the places are grown, and there the spot is found by whoever lays them (atlas.ts). */
export const DEVICES: DeviceDef[] = [
  { id: "mirror_canyon", what: "mirror", place: "canyon", x: 5, y: 2, name: t("Espelho do Sol, no Cânion", "Sun Mirror, in the Canyon"), verb: verb.mirror },
  { id: "mirror_oasis", what: "mirror", place: "oasis", x: 3, y: 4, name: t("Espelho do Sol, no Oásis", "Sun Mirror, at the Oasis"), verb: verb.mirror },
  { id: "mirror_ruins", what: "mirror", place: "ruins", x: 9, y: 9, name: t("Espelho do Sol, nas Ruínas", "Sun Mirror, in the Ruins"), verb: verb.mirror },
  { id: "sluice", what: "sluice", place: "cistern3", x: -1, y: -1, name: t("Comporta Antiga", "Ancient Sluice"), verb: verb.sluice },
  { id: "feather", what: "feather", place: "lake", x: 10, y: 8, name: t("Ninho de Garça", "Heron's Nest"), verb: verb.feather },
  { id: "scale", what: "scale", place: "tombdn2", x: TOMB_FLOORS.tombdn2.scale![0], y: TOMB_FLOORS.tombdn2.scale![1], name: t("Balança do Julgamento", "Scales of Judgment"), verb: verb.scale },
];
export const MIRRORS = DEVICES.filter(({ what }) => what === "mirror").map(({ id }) => id);
export const TOMB_DOOR_NAMES: Record<TombDoor, Record<Lang, string>> = {
  light: t("Porta da Luz", "Door of Light"), water: t("Porta da Água", "Door of Water"), scale: t("Porta da Pluma", "Door of the Feather"), queens: t("Porta das Três Rainhas", "Door of the Three Queens"), scarabs: t("Porta dos Cem", "Door of the Hundred"),
};
/** Words cut into the walls: the story, and what each door waits for. */
export const TOMB_WRITINGS: { id: string; place: TombId; name: Record<Lang, string>; text: Record<Lang, string> }[] = [
  { id: "tomb_wall_1", place: "tomb", name: t("Parede do Primeiro Pátio", "Wall of the First Court"), text: t(
    "\"ANKHEMAR. ANKHEMAR. ANKHEMAR.\" O mesmo nome, do chão ao teto. Só no rodapé alguém gravou outra coisa: \"A Porta da Luz só acorda com o sol, e aqui dentro não há sol. Ponha três espelhos a olhar para cá: um no cânion, um no oásis, um nas ruínas.\"",
    "\"ANKHEMAR. ANKHEMAR. ANKHEMAR.\" The same name, floor to ceiling. Only by the skirting did somebody carve something else: \"The Door of Light wakes only for the sun, and in here there is no sun. Set three mirrors to look this way: one in the canyon, one at the oasis, one in the ruins.\"") },
  { id: "tomb_wall_2", place: "tombup1", name: t("Lista dos Carregadores", "List of the Bearers"), text: t(
    "Uma lista de quem carregou as pedras. Todos os nomes foram trocados pelo do Faraó. Embaixo, riscado com unha: \"Se só o dele pode ficar, que fique só ele\".",
    "A list of those who carried the stones. Every name was replaced with the Pharaoh's. Below, scratched with a fingernail: \"If only his may stay, then let him stay alone\".") },
  { id: "tomb_wall_3", place: "tombup3", name: t("Oração Sem Fim", "Prayer Without End"), text: t(
    "\"O Silêncio veio na noite prometida. Não conseguiu engolir o nome: estava em pedra demais. Então comeu o que sobrava, o rosto, a voz, o motivo. O que ficou sentado no trono responde quando chamam. É só isso que ele sabe fazer.\"",
    "\"The Hush came on the promised night. It could not swallow the name: that was in too much stone. So it ate what was left, the face, the voice, the reason. What stayed on the throne answers when called. That is all it knows how to do.\"") },
  { id: "tomb_wall_4", place: "tombdn1", name: t("Marca de Água", "Water Mark"), text: t(
    "Um risco azul na altura do joelho. \"A água do oásis passava por aqui e abria a porta sozinha. Fecharam a comporta lá embaixo, no fundo da cisterna, para que ele não ouvisse o rio.\"",
    "A blue line at knee height. \"The water of the oasis ran through here and opened the door by itself. They shut the sluice down there, at the bottom of the cistern, so that he would not hear the river.\"") },
  { id: "tomb_wall_5", place: "tombdn2", name: t("Regra da Balança", "Rule of the Scales"), text: t(
    "\"De um lado, o coração de quem está sentado lá em cima. Do outro, uma pluma que nunca viu o deserto: as garças de um lago do norte deixam cair uma por ano.\" Outra letra: \"Ele já perdeu este julgamento. Pese de novo.\"",
    "\"On one side, the heart of the one seated above. On the other, a feather that never saw the desert: the herons of a lake in the north drop one a year.\" Another hand: \"He lost this trial already. Weigh it again.\"") },
  { id: "tomb_wall_6", place: "tombdn3", name: t("O Que Ele Lembra", "What He Remembers"), text: t(
    "Não há nome nenhum nesta sala. Só cenas, desenhadas por alguém sem jeito: três mulheres rindo, uma tigela de tâmaras, uma fila de homens com pedras nas costas. Debaixo da fila: \"Eram eles que eu devia ter escrito\".",
    "There is no name at all in this hall. Only scenes, drawn by somebody with no gift for it: three women laughing, a bowl of dates, a line of men with stones on their backs. Under the line: \"Theirs were the names I should have written\".") },
];
/** Beside a pillarless stretch of the hall by the way in: two steps to its left. */
export const writingSpot = (place: TombId): [number, number] => { const [x, y] = TOMB_FLOORS[place].back; return [x - 3, y]; };
