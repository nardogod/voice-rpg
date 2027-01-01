import { CAVE_LORDS, caveLordOf } from "../content/caveLords";
import { potionFor } from "../content/realmGear";
import type { Coffer } from "../content/mysteries";
import { ITEMS } from "../content/data";
import { gearFits } from "../combat/weapons";
import { canCarry, overweightMessage, tryAddItem } from "../player/capacity";
import { addGoldValue } from "../player/coins";
import { MATERIALS } from "../player/progress";
import type { Lang, MaterialId, PlayerState } from "../types";

/**
 * What lies at the bottom of the caves. The first floor has no chest; the second has two plain ones, which fill up
 * again by themselves; the third has the great one, which opens once for each time the owner of the cave falls.
 * Every one of those victories is also a mark, and the Hunt Master gives something for them.
 */
export const REFILL_MS = 4 * 3_600_000;
/** How often the great chest holds a weapon of its level, and a plain one a piece of armour. */
export const GREAT_BLADE = 0.1, PLAIN_PIECE = 0.15;

type Told = { ok: boolean; player: PlayerState; message: string; solved?: boolean };
const WORN = new Set(["armor", "helmet", "legs", "boots", "shield"]);
const near = (player: PlayerState, kinds: (kind: string) => boolean, low: number, top: number): string[] => {
  const all = Object.values(ITEMS).filter((item) => kinds(item.kind) && !item.id.startsWith("wayfarer") && (item.minLevel ?? 0) >= low && (item.minLevel ?? 0) <= top);
  const mine = all.filter((item) => gearFits(player, item));
  return (mine.length > 0 ? mine : all).map(({ id }) => id);
};
/** Armour of some levels ago, and a weapon of the level itself: always something this character can use. */
export const plainNear = (player: PlayerState, level: number): string[] => { const top = Math.max(4, level - 5); const list = near(player, (kind) => WORN.has(kind), top - 5, top); return list.length > 0 ? list : near(player, (kind) => WORN.has(kind), 0, top); };
export const bladesNear = (player: PlayerState, level: number): string[] => { for (let low = level - 4; low > -5; low -= 4) { const list = near(player, (kind) => kind === "weapon", low, level); if (list.length > 0) return list; } return []; };

const falls = (player: PlayerState, cave: string): number => player.progress.kills[caveLordOf(cave).id] ?? 0;
/** Nothing in it for this character right now. */
export const cofferShut = (player: PlayerState, coffer: Coffer, now: number): boolean => cofferWait(player, coffer, now, "pt") !== null;
/** Why it stays shut, or null when it opens. */
export function cofferWait(player: PlayerState, { id, cave, great }: Coffer, now: number, lang: Lang): string | null {
  const pt = lang === "pt";
  const last = player.progress.coffers?.[id] ?? 0;
  if (great) { const name = caveLordOf(cave).names[pt ? 0 : 1]; return falls(player, cave) > last ? null : pt ? `trancado: vença ${name}` : `locked: beat ${name}`; }
  const left = last + REFILL_MS - now;
  if (left <= 0) return null;
  const minutes = Math.ceil(left / 60_000);
  return pt ? `vazio, volta em ${minutes >= 60 ? `${Math.floor(minutes / 60)} h ` : ""}${minutes % 60} min` : `empty, back in ${minutes >= 60 ? `${Math.floor(minutes / 60)} h ` : ""}${minutes % 60} min`;
}
export function openCoffer(player: PlayerState, coffer: Coffer, now: number, random: () => number, lang: Lang): Told {
  const pt = lang === "pt";
  const wait = cofferWait(player, coffer, now, lang);
  if (wait) return { ok: false, player, message: `${coffer.name[lang]}: ${wait}.` };
  const { great, cave, id } = coffer;
  const { level, gold: [low, high] } = caveLordOf(cave);
  const gold = Math.round((low + random() * (high - low)) * (great ? 1 : 0.2));
  const one = (list: string[]) => list[Math.floor(random() * list.length)];
  const potion = (what: "health" | "mana") => (level < 14 ? `strong_${what}_potion` : potionFor(level, what));
  const loot: [string, number][] = [[potion("health"), great ? 2 : 1], [potion("mana"), great ? 2 : 1]];
  if (great || random() < PLAIN_PIECE) { const piece = one(plainNear(player, level)); if (piece) loot.push([piece, 1]); }
  if (great && random() < GREAT_BLADE) { const blade = one(bladesNear(player, level)); if (blade) loot.push([blade, 1]); }
  let next = player;
  for (const [item, qty] of loot) {
    if (!canCarry(next, ITEMS[item], qty)) return { ok: false, player, message: overweightMessage(ITEMS[item], qty, next, lang) };
    next = tryAddItem(next, ITEMS[item], qty, lang).player;
  }
  const stuff: Partial<Record<MaterialId, number>> = great ? { dust: 4 + Math.floor(level / 10), crest: 1 } : { dust: 1 + Math.floor(level / 25) };
  const materials = { ...next.progress.materials };
  for (const [what, much] of Object.entries(stuff) as [MaterialId, number][]) materials[what] = (materials[what] ?? 0) + much;
  next = addGoldValue({ ...next, progress: { ...next.progress, materials, coffers: { ...next.progress.coffers, [id]: great ? falls(player, cave) : now } } }, gold) as PlayerState;
  const names = [...loot.map(([item, qty]) => `${ITEMS[item][pt ? "namePt" : "name"]}${qty > 1 ? ` x${qty}` : ""}`), ...(Object.entries(stuff) as [MaterialId, number][]).map(([what, much]) => `${MATERIALS[what][pt ? "namePt" : "name"]} x${much}`)].join(", ");
  return { ok: true, solved: great, player: next, message: pt ? `${coffer.name.pt}: ${gold} de ouro, ${names}.` : `${coffer.name.en}: ${gold} gold, ${names}.` };
}

// ---------------------------------------------------------------- marks

/** Marks are the victories themselves, so nobody can lose them: only what was handed over is written down. */
export const marksOf = (player: Pick<PlayerState, "progress">): number => Math.max(0, CAVE_LORDS.reduce((sum, { id }) => sum + (player.progress.kills[id] ?? 0), 0) + (player.progress.marks?.found ?? 0) - (player.progress.marks?.spent ?? 0));
export const sealsOf = (player: Pick<PlayerState, "progress">): number => player.progress.marks?.seals ?? 0;
export type Trade = "seal" | "piece" | "blade";
export const TRADES_FOR: Record<Trade, { marks: number; name: Record<Lang, string>; tells: Record<Lang, string> }> = {
  seal: { marks: 3, name: { pt: "Lacre Ancestral", en: "Ancestral Seal" }, tells: { pt: "Leve a Bento, na Ilha dos Mestres: na bigorna fria ele leva uma magia ao nível II.", en: "Take it to Bento, on the Isle of the Masters: on the cold anvil it takes a spell to degree II." } },
  piece: { marks: 2, name: { pt: "Peça simples do seu nível", en: "Plain piece near your level" }, tells: { pt: "Uma peça de armadura que a sua classe usa.", en: "A piece of armour your calling wears." } },
  blade: { marks: 10, name: { pt: "Arma rara do seu nível", en: "Rare weapon of your level" }, tells: { pt: "Certa, sem sorte: uma arma que a sua classe usa.", en: "For sure, no luck involved: a weapon your calling uses." } },
};
export function tradeMarks(player: PlayerState, what: Trade, random: () => number, lang: Lang): Told {
  const pt = lang === "pt";
  const { marks, name } = TRADES_FOR[what];
  const have = marksOf(player);
  if (have < marks) return { ok: false, player, message: pt ? `Faltam marcas: ${name.pt} custa ${marks}, e você tem ${have}. Vença os donos das cavernas, no andar 3, ou mande o personagem para a Caça AFK.` : `Not enough marks: ${name.en} costs ${marks}, and you have ${have}. Beat the owners of the caves, on floor 3, or send the character on an AFK hunt.` };
  const paid = (next: PlayerState, seals = 0): PlayerState => ({ ...next, progress: { ...next.progress, marks: { ...next.progress.marks, spent: (next.progress.marks?.spent ?? 0) + marks, seals: sealsOf(next) + seals } } });
  if (what === "seal") return { ok: true, player: paid(player, 1), message: pt ? `Você recebeu 1 ${name.pt}. Agora tem ${sealsOf(player) + 1}.` : `You received 1 ${name.en}. You now have ${sealsOf(player) + 1}.` };
  const list = what === "piece" ? plainNear(player, player.level + 3) : bladesNear(player, player.level);
  const item = ITEMS[list[Math.floor(random() * list.length)]];
  if (!item) return { ok: false, player, message: pt ? "Greta não tem nada para você agora." : "Greta has nothing for you now." };
  if (!canCarry(player, item, 1)) return { ok: false, player, message: overweightMessage(item, 1, player, lang) };
  return { ok: true, player: paid(tryAddItem(player, item, 1, lang).player), message: pt ? `Greta entrega: ${item.namePt}.` : `Greta hands you: ${item.name}.` };
}
