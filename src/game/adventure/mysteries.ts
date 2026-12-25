import { ALTARS, LEVERS, LEVER_ORDER, OFFERING, OIL_QUEST, REWARDS, STONE_DOORS, THINGS, type MysteryId, type Thing } from "../content/mysteries";
import { ITEMS, MONSTERS } from "../content/data";
import { canCarry, overweightMessage, tryAddItem } from "../player/capacity";
import { addGoldValue } from "../player/coins";
import { MATERIALS } from "../player/progress";
import { gainXp } from "./story";
import type { Lang, MaterialId, PlayerState } from "../types";

/** The rules of the mysteries in content/mysteries.ts: pure steps from one player to the next. */
export interface Touch { ok: boolean; player: PlayerState; message: string; /** Something opened. */ solved?: boolean }

const KNOWN = new Set([...LEVERS.map(({ id }) => `pull:${id}`), ...ALTARS.map(({ id }) => `gave:${id}`), ...THINGS.flatMap((thing) => (thing.kind === "hoard" ? [thing.id] : [])), "open:pyramid", "seen:mirage"]);
export const sanitizeSecrets = (raw: unknown): string[] => (Array.isArray(raw) ? [...new Set(raw.map(String))].filter((secret) => KNOWN.has(secret)) : []);

export const knows = (player: PlayerState, secret: string): boolean => (player.progress.secrets ?? []).includes(secret);
const learn = (player: PlayerState, ...secrets: string[]): PlayerState => ({ ...player, progress: { ...player.progress, secrets: [...new Set([...(player.progress.secrets ?? []), ...secrets])] } });
export { learn as rememberSecret };

const spots = new Map(THINGS.map((thing) => [`${thing.x},${thing.y}`, thing]));
export const thingAt = (x: number, y: number): Thing | null => spots.get(`${x},${y}`) ?? null;
export const thingBeside = (player: PlayerState): Thing | null => [[0, -1], [1, 0], [0, 1], [-1, 0]].map(([dx, dy]) => thingAt(player.x + dx, player.y + dy)).find((thing) => thing !== null) ?? null;

export const isSolved = (player: PlayerState, mystery: MysteryId): boolean => (mystery === "pyramid" ? knows(player, "open:pyramid") : ALTARS.every(({ id }) => knows(player, `gave:${id}`)));
export function stoneDoorOpen(player: PlayerState, x: number, y: number): boolean {
  const door = STONE_DOORS.find((entry) => entry.x === x && entry.y === y);
  return door !== undefined && isSolved(player, door.mystery);
}
export const hasOil = (player: PlayerState): boolean => player.progress.story[OIL_QUEST] === "done";
const pulled = (player: PlayerState): string[] => (player.progress.secrets ?? []).filter((secret) => secret.startsWith("pull:")).map((secret) => secret.slice(5));

/** Whether a lever is down, an altar served or a chest open: the picture follows it. */
export function isSpent(player: PlayerState, thing: Thing): boolean {
  if (thing.kind === "lever") return isSolved(player, "pyramid") || pulled(player).includes(thing.id);
  if (thing.kind === "altar") return knows(player, `gave:${thing.id}`);
  return thing.kind === "hoard" && knows(player, thing.id);
}

/** What one sees without touching anything. */
export function describe(player: PlayerState, thing: Thing, lang: Lang): string {
  const pt = lang === "pt";
  const name = thing.name[lang];
  if (thing.kind === "writing") return `${name}. ${thing.text[lang]}`;
  if (thing.kind === "lever") return isSpent(player, thing) ? (pt ? `${name}. Está abaixada.` : `${name}. It is down.`) : pt ? `${name}. Diga "puxar".` : `${name}. Say "pull".`;
  if (thing.kind === "altar") return isSpent(player, thing) ? (pt ? `${name}. Uma luz calma arde sobre ele.` : `${name}. A calm light burns on it.`) : pt ? `${name}. Está vazio. Diga "oferecer" e o material.` : `${name}. It is empty. Say "offer" and the material.`;
  return isSpent(player, thing) ? (pt ? `${name}. Está vazio.` : `${name}. It is empty.`) : pt ? `${name}. Diga "abrir tesouro".` : `${name}. Say "open the hoard".`;
}

function pull(player: PlayerState, id: string, lang: Lang): Touch {
  const pt = lang === "pt";
  const lever = LEVERS.find((entry) => entry.id === id)!;
  const done = pulled(player);
  if (isSolved(player, "pyramid") || done.includes(id)) return { ok: false, player, message: pt ? `${lever.name.pt}: já está abaixada.` : `${lever.name.en}: already down.` };
  if (lever.rusty && !hasOil(player)) return { ok: false, player, message: pt ? "A ferrugem segura a alavanca. Com óleo de lanterna ela cederia. Em Miragem há quem cuide das lanternas." : "Rust holds the lever. Lamp oil would loosen it. Somebody in Mirage looks after the lamps." };
  const order = [...done, id];
  if (order.length < LEVER_ORDER.length) return { ok: true, player: learn(player, `pull:${id}`), message: pt ? `${lever.name.pt} abaixada. Já são ${order.length} de ${LEVER_ORDER.length}.` : `${lever.name.en} is down. That makes ${order.length} of ${LEVER_ORDER.length}.` };
  const cleared = { ...player, progress: { ...player.progress, secrets: (player.progress.secrets ?? []).filter((secret) => !secret.startsWith("pull:")) } };
  if (order.some((entry, i) => entry !== LEVER_ORDER[i])) return { ok: false, player: cleared, message: pt ? "Um estalo, e as quatro alavancas voltam para cima. A ordem não era essa." : "A click, and the four levers go back up. That was not the order." };
  return { ok: true, solved: true, player: learn(cleared, "open:pyramid"), message: pt ? "A pedra ronca. A porta no meio do andar desceu para dentro do chão." : "The stone rumbles. The door in the middle of the floor sank into the ground." };
}

function offer(player: PlayerState, id: string, material: MaterialId | undefined, lang: Lang): Touch {
  const pt = lang === "pt";
  const altar = ALTARS.find((entry) => entry.id === id)!;
  if (isSpent(player, altar) || !material) return { ok: !material, player, message: describe(player, altar, lang) };
  const name = MATERIALS[material][pt ? "namePt" : "name"];
  const held = player.progress.materials[material] ?? 0;
  if (held < OFFERING) return { ok: false, player, message: pt ? `O altar pede ${OFFERING} de cada vez. Você tem ${held} de ${name} na bolsa.` : `The altar takes ${OFFERING} at a time. You carry ${held} ${name}.` };
  // A wrong gift costs nothing: guessing is allowed, reading is quicker.
  if (altar.wants !== material) return { ok: false, player, message: pt ? `Você oferece ${name}. Nada acontece, e o altar devolve tudo.` : `You offer ${name}. Nothing happens, and the altar gives it all back.` };
  const given = learn({ ...player, progress: { ...player.progress, materials: { ...player.progress.materials, [material]: held - OFFERING } } }, `gave:${id}`);
  const lit = ALTARS.filter((entry) => isSpent(given, entry)).length;
  if (lit < ALTARS.length) return { ok: true, player: given, message: pt ? `O altar aceita ${name} e se acende. ${lit} de ${ALTARS.length} acesos.` : `The altar takes the ${name} and lights up. ${lit} of ${ALTARS.length} are lit.` };
  return { ok: true, solved: true, player: given, message: pt ? "O quarto altar se acende. Alguma coisa pesada se move no meio da cripta: a porta de pedra está aberta." : "The fourth altar lights up. Something heavy moves in the middle of the crypt: the stone door is open." };
}

function openHoard(player: PlayerState, mystery: MysteryId, id: string, lang: Lang): Touch {
  const pt = lang === "pt";
  if (knows(player, id)) return { ok: false, player, message: pt ? "O baú está vazio." : "The chest is empty." };
  const { gold, xp, items, guard } = REWARDS[mystery];
  if (guard && !player.progress.kills[guard]) return { ok: false, player, message: pt ? `Não com ${MONSTERS[guard].namePt} de pé.` : `Not while ${MONSTERS[guard].name} stands.` };
  const things = Object.entries(items);
  const load = things.map(([item, qty]) => ({ item: ITEMS[item], qty }));
  let next = player;
  for (const { item, qty } of load) {
    if (!canCarry(next, item, qty)) return { ok: false, player, message: overweightMessage(item, qty, next, lang) };
    next = tryAddItem(next, item, qty, lang).player;
  }
  next = learn(addGoldValue(next, gold), id);
  const grown = gainXp(next, xp, lang);
  const names = load.map(({ item, qty }) => `${pt ? item.namePt : item.name}${qty > 1 ? ` x${qty}` : ""}`).join(", ");
  return { ok: true, solved: true, player: grown.player, message: [pt ? `Mistério resolvido! ${gold} de ouro, ${xp} XP, ${names}.` : `Mystery solved! ${gold} gold, ${xp} XP, ${names}.`, ...grown.lines].join(" ") };
}

/** Uses whatever stands beside the player, or the thing pointed at. */
export function touch(player: PlayerState, lang: Lang, how: { material?: MaterialId; at?: { x: number; y: number } } = {}): Touch {
  const pt = lang === "pt";
  const near = how.at ? thingAt(how.at.x, how.at.y) : thingBeside(player);
  if (!near || Math.abs(near.x - player.x) + Math.abs(near.y - player.y) !== 1) return { ok: false, player, message: pt ? "Não há nada para usar ao seu lado." : "There is nothing to use beside you." };
  if (near.kind === "lever") return pull(player, near.id, lang);
  if (near.kind === "altar") return offer(player, near.id, how.material, lang);
  if (near.kind === "hoard") return openHoard(player, near.mystery, near.id, lang);
  return { ok: true, player, message: describe(player, near, lang) };
}
