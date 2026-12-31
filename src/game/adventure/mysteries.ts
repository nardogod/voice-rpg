import { REALM_IDS } from "../content/realms";
import { FAR_THINGS, BELLS, BELL_CALL, BRAZIERS, KING, KING_LISTENS, LIT_AT_FIRST, NAME_PIECES, RIFTS, SLABS, WAYSTONES, ALTARS, LEVERS, LEVER_ORDER, OFFERING, OIL_QUEST, REWARDS, STONE_DOORS, THINGS, type MysteryId, type Thing } from "../content/mysteries";
import { MIRRORS, SWARM, TOMB_DOOR_NAMES, type TombDoor } from "../content/tombs";
import { NAME_ALONE } from "../content/tombs";
import { PLACES } from "../content/places";
import { CASES } from "../content/cases";
import { ITEMS, MONSTERS, isTurned, turnSpot, zoneAt } from "../content/data";
import { canCarry, overweightMessage, tryAddItem } from "../player/capacity";
import { addGoldValue } from "../player/coins";
import { MATERIALS } from "../player/progress";
import { gainXp } from "./story";
import { cofferShut, cofferWait, openCoffer } from "./coffers";
import type { GameState, Lang, MaterialId, PlayerState, ZoneId } from "../types";

/** The rules of the mysteries in content/mysteries.ts: pure steps from one player to the next. */
export interface Touch { ok: boolean; player: PlayerState; message: string; /** Something opened. */ solved?: boolean }

const KNOWN = new Set([...LEVERS.map(({ id }) => `pull:${id}`), ...ALTARS.map(({ id }) => `gave:${id}`), ...THINGS.flatMap((thing) => (thing.kind === "hoard" ? [thing.id] : thing.kind === "device" ? [`far:${thing.id}`] : [])), "open:pyramid", "open:sanctum", "open:reef", "name:spoken", "seen:mirage", "seen:greyport", "seen:lastport", "seen:homeport", ...REALM_IDS.map((id) => `seen:${id}_port`), ...BRAZIERS.map(({ n }) => `turned:${n}`), ...SLABS.map(({ piece }) => `name:${piece}`), ...WAYSTONES.map(({ isle }) => `way:${isle}`), ...CASES.map(({ id }) => `case:${id}`), ...THINGS.flatMap((thing) => (thing.kind === "writing" ? [`read:${thing.id}`] : []))]);
const PLACE = /^place:[a-z_]+$/;
const RUNG = /^rung:[0-2]{1,4}$/;
export const sanitizeSecrets = (raw: unknown): string[] => (Array.isArray(raw) ? [...new Set(raw.map(String))].filter((secret) => KNOWN.has(secret) || RUNG.test(secret) || (PLACE.test(secret) && Object.hasOwn(PLACES, secret.slice(6)))) : []);

export const knows = (player: PlayerState, secret: string): boolean => (player.progress.secrets ?? []).includes(secret);
const learn = (player: PlayerState, ...secrets: string[]): PlayerState => ({ ...player, progress: { ...player.progress, secrets: [...new Set([...(player.progress.secrets ?? []), ...secrets])] } });
export { learn as rememberSecret };

const spots = new Map(THINGS.map((thing) => [`${thing.x},${thing.y}`, thing]));
export const thingAt = (x: number, y: number): Thing | null => spots.get(`${x},${y}`) ?? null;
export const thingBeside = (player: PlayerState): Thing | null => [[0, -1], [1, 0], [0, 1], [-1, 0]].map(([dx, dy]) => thingAt(player.x + dx, player.y + dy)).find((thing) => thing !== null) ?? null;

/** How far somebody is with a door of the Necropolis: done, out of how many. */
export function doorTally(player: PlayerState, door: TombDoor): [done: number, need: number] {
  if (door === "light") return [MIRRORS.filter((id) => knows(player, `far:${id}`)).length, MIRRORS.length];
  if (door === "water") return [knows(player, "far:sluice") ? 1 : 0, 1];
  if (door === "scale") return [knows(player, "far:scale") ? 1 : 0, 1];
  if (door === "queens") return [ALTARS.filter(({ id }) => knows(player, `gave:${id}`)).length, ALTARS.length];
  return [Math.min(SWARM.need, SWARM.kinds.reduce((sum, id) => sum + (player.progress.kills[id] ?? 0), 0)), SWARM.need];
}
const isTombDoor = (mystery: MysteryId): mystery is TombDoor => mystery in TOMB_DOOR_NAMES;
/** What a shut door of the Necropolis is waiting for. It is always something done elsewhere. */
export function doorTale(player: PlayerState, door: TombDoor, lang: Lang): string {
  const pt = lang === "pt";
  const [done, need] = doorTally(player, door);
  const tale: Record<TombDoor, [string, string]> = {
    light: ["vire os três Espelhos do Sol: no Cânion Vermelho, no Oásis das Tendas e nas Ruínas Caladas", "turn the three Sun Mirrors: in the Red Canyon, at the Oasis and in the Hushed Ruins"],
    water: ["abra a Comporta Antiga, no andar 3 da Cisterna dos Espelhos, embaixo do Oásis", "open the Ancient Sluice, on floor 3 of the Cistern of Mirrors, under the Oasis"],
    scale: ["pese o coração do Faraó (3º andar da Grande Pirâmide) contra uma pluma do Lago das Garças, na balança desta sala", "weigh the heart of the Pharaoh (3rd floor of the Great Pyramid) against a feather from Heron Lake, on the scales in this hall"],
    queens: ["acenda os quatro altares da cripta das Ruínas Caladas: Betina costurou as mortalhas delas", "light the four altars in the crypt of the Hushed Ruins: Betina sewed their shrouds"],
    scarabs: ["derrube cem escaravelhos dourados ou negros, dentro da Grande Pirâmide", "fell a hundred gilded or black scarabs, inside the Great Pyramid"],
  };
  return `${TOMB_DOOR_NAMES[door][lang]}: ${tale[door][pt ? 0 : 1]}${need > 1 ? ` (${done}/${need})` : ""}.`;
}
export const isSolved = (player: PlayerState, mystery: MysteryId): boolean => (isTombDoor(mystery) ? doorTally(player, mystery)[0] >= doorTally(player, mystery)[1] : mystery === "ruins" ? ALTARS.every(({ id }) => knows(player, `gave:${id}`)) : knows(player, `open:${mystery}`));
/** Pieces of the king's name read so far, in the order of the name. */
export const nameRead = (player: PlayerState): string[] => NAME_PIECES.filter((piece) => knows(player, `name:${piece}`));
export const worldTurns = (player: PlayerState): boolean => knows(player, "name:spoken");
/** The fires that burn now: those of old, turned by every touch since. */
export const fires = (player: PlayerState): boolean[] => {
  if (isSolved(player, "sanctum")) return BRAZIERS.map(() => true);
  const touched = BRAZIERS.map(({ n }) => knows(player, `turned:${n}`));
  return BRAZIERS.map(({ n }) => [n, (n + 1) % 5, (n + 4) % 5].reduce((lit, i) => lit !== touched[i], LIT_AT_FIRST.includes(n)));
};
/** Whoever has understood a place finds more in it: the guards no longer hide what they keep. */
const KEPT: Partial<Record<ZoneId, MysteryId>> = { pyramid: "pyramid", ruins: "ruins", sanctum: "sanctum", reef: "reef" };
export const INSIGHT = 1.5;
export const insight = (player: PlayerState): number => { const mystery = KEPT[zoneAt(player.x, player.y)]; return mystery && isSolved(player, mystery) ? INSIGHT : 1; };
export function stoneDoorOpen(player: PlayerState, x: number, y: number): boolean {
  const door = STONE_DOORS.find((entry) => entry.x === x && entry.y === y);
  // Nobody is ever shut in: whoever was brought to the far side by a friend walks out.
  return door !== undefined && (isSolved(player, door.mystery) || (isTombDoor(door.mystery) && player.x === x && player.y < y));
}
/** The words on a door that stays shut, where it has some. */
export function doorWords(player: PlayerState, x: number, y: number, lang: Lang): string | null {
  const door = STONE_DOORS.find((entry) => entry.x === x && entry.y === y);
  return door && isTombDoor(door.mystery) ? doorTale(player, door.mystery, lang) : null;
}
export const hasOil = (player: PlayerState): boolean => player.progress.story[OIL_QUEST] === "done";
const pulled = (player: PlayerState): string[] => (player.progress.secrets ?? []).filter((secret) => secret.startsWith("pull:")).map((secret) => secret.slice(5));

/** Whether a lever is down, an altar served or a chest open: the picture follows it. */
export function isSpent(player: PlayerState, thing: Thing): boolean {
  if (thing.kind === "lever") return isSolved(player, "pyramid") || leversDown(player).includes(thing.id);
  if (thing.kind === "altar") return knows(player, `gave:${thing.id}`);
  if (thing.kind === "brazier") return fires(player)[thing.n];
  if (thing.kind === "slab") return knows(player, `name:${thing.piece}`);
  if (thing.kind === "stone") return knows(player, `way:${thing.isle}`);
  if (thing.kind === "rift") return worldTurns(player);
  if (thing.kind === "device") return knows(player, `far:${thing.id}`);
  if (thing.kind === "coffer") return cofferShut(player, thing, Date.now());
  return thing.kind === "hoard" && knows(player, thing.id);
}

const SAID = { mirror: ["virar espelho", "turn the mirror"], sluice: ["abrir comporta", "open the sluice"], feather: ["pegar pluma", "take the feather"], scale: ["pesar", "weigh"] } as const;
/** What one sees without touching anything. */
export function describe(player: PlayerState, thing: Thing, lang: Lang): string {
  const pt = lang === "pt";
  const name = thing.name[lang];
  if (thing.kind === "writing") return `${name}. ${thing.text[lang]}`;
  if (thing.kind === "slab") return `${name}. ${isSpent(player, thing) ? thing.text[lang] : pt ? 'Há letras nela. Diga "ler".' : 'There are letters on it. Say "read".'}`;
  if (thing.kind === "brazier") return isSpent(player, thing) ? (pt ? `${name} aceso.` : `${name}, burning.`) : pt ? `${name} apagado. Diga "acender".` : `${name}, out. Say "light".`;
  if (thing.kind === "coffer") return `${name}. ${cofferWait(player, thing, Date.now(), lang) ?? (pt ? 'Diga "abrir".' : 'Say "open".')}`;
  if (thing.kind === "device") return isSpent(player, thing) ? (pt ? `${name}. Já está feito.` : `${name}. It is done.`) : pt ? `${name}. Diga "${SAID[thing.what][0]}".` : `${name}. Say "${SAID[thing.what][1]}".`;
  if (thing.kind === "bell") return pt ? `${name}. Diga "tocar".` : `${name}. Say "ring".`;
  if (thing.kind === "stone") return isSpent(player, thing) ? (pt ? `${name}. Ela já conhece você: diga "Via" e o nome da ilha, de qualquer lugar.` : `${name}. It knows you already: say "Via" and the name of the isle, from anywhere.`) : pt ? `${name}. Diga "tocar pedra".` : `${name}. Say "touch the stone".`;
  if (thing.kind === "rift") return isSpent(player, thing) ? (pt ? `${name}. Diga "atravessar".` : `${name}. Say "cross over".`) : pt ? "O trono está virado para a parede. Alguém riscou o nome dele com muita força." : "The throne faces the wall. Somebody scratched out its name with great force.";
  if (thing.kind === "lever") return isSpent(player, thing) ? (pt ? `${name}. Está abaixada.` : `${name}. It is down.`) : pt ? `${name}. Diga "puxar".` : `${name}. Say "pull".`;
  if (thing.kind === "altar") return isSpent(player, thing) ? (pt ? `${name}. Uma luz calma arde sobre ele.` : `${name}. A calm light burns on it.`) : pt ? `${name}. Está vazio. Diga "oferecer" e o material.` : `${name}. It is empty. Say "offer" and the material.`;
  return isSpent(player, thing) ? (pt ? `${name}. Está vazio.` : `${name}. It is empty.`) : pt ? `${name}. Diga "abrir tesouro".` : `${name}. Say "open the hoard".`;
}

/** The levers that are down in the right order. What an older version left down in another order counts for nothing. */
export const leversDown = (player: PlayerState): string[] => { const done = pulled(player); const wrong = LEVER_ORDER.findIndex((id, i) => done[i] !== id); return LEVER_ORDER.slice(0, wrong < 0 ? LEVER_ORDER.length : wrong); };
/** The clue of the book in as few words as it goes, for whoever has read it. */
export const leverClue = (player: PlayerState, lang: Lang): string => !knows(player, "read:book_bull")
  ? (lang === "pt" ? "A ordem está no livro da estante da esquerda, atrás de Omar, em Miragem" : "The order is in the book of the left shelf, behind Omar, in Mirage")
  : lang === "pt" ? "O livro: alguém derreteu a serra, o rio encheu, o touro se levantou, a lua chegou" : "The book: somebody melted the hills, the river filled, the bull got up, the moon arrived";

function pull(player: PlayerState, id: string, lang: Lang): Touch {
  const pt = lang === "pt";
  const lever = LEVERS.find((entry) => entry.id === id)!;
  const done = leversDown(player);
  if (isSolved(player, "pyramid") || done.includes(id)) return { ok: false, player, message: pt ? `${lever.name.pt}: já está abaixada.` : `${lever.name.en}: already down.` };
  if (lever.rusty && !hasOil(player)) return { ok: false, player, message: pt ? "A ferrugem segura a alavanca. Com óleo de lanterna ela cederia. Em Miragem há quem cuide das lanternas." : "Rust holds the lever. Lamp oil would loosen it. Somebody in Mirage looks after the lamps." };
  const cleared = { ...player, progress: { ...player.progress, secrets: (player.progress.secrets ?? []).filter((secret) => !secret.startsWith("pull:")) } };
  const kept = learn(cleared, ...done.map((entry) => `pull:${entry}`));
  // A wrong one springs back at once, and those that are right stay where they are.
  if (LEVER_ORDER[done.length] !== id) return { ok: false, player: kept, message: `${pt ? `${lever.name.pt}: ela desce e volta sozinha. Ainda não é a vez dela.` : `${lever.name.en}: it goes down and springs back. It is not its turn yet.`} ${leverClue(player, lang)}.` };
  const n = done.length + 1;
  if (n < LEVER_ORDER.length) return { ok: true, player: learn(kept, `pull:${id}`), message: pt ? `${lever.name.pt} travou embaixo. ${n} de ${LEVER_ORDER.length}.` : `${lever.name.en} holds. ${n} of ${LEVER_ORDER.length}.` };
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
  const { gold, xp, items, guard } = REWARDS[mystery]!;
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

function stir(player: PlayerState, n: number, lang: Lang): Touch {
  const pt = lang === "pt";
  if (isSolved(player, "sanctum")) return { ok: false, player, message: pt ? "Os cinco fogos ardem firmes. Não há mais o que mexer." : "The five fires burn steady. There is nothing left to stir." };
  const secret = `turned:${n}`;
  const secrets = player.progress.secrets ?? [];
  const next = { ...player, progress: { ...player.progress, secrets: secrets.includes(secret) ? secrets.filter((entry) => entry !== secret) : [...secrets, secret] } };
  const lit = fires(next).filter(Boolean).length;
  if (lit < BRAZIERS.length) return { ok: true, player: next, message: pt ? `O fogo muda, e os dois vizinhos também. ${lit} de 5 acesos.` : `The fire changes, and so do both its neighbours. ${lit} of 5 are burning.` };
  const clean = { ...next, progress: { ...next.progress, secrets: (next.progress.secrets ?? []).filter((entry) => !entry.startsWith("turned:")) } };
  return { ok: true, solved: true, player: learn(clean, "open:sanctum"), message: pt ? "Os cinco fogos se erguem juntos. Atrás do poço, uma laje mostra o que tinha escondido." : "The five fires rise together. Behind the pit, a slab shows what it was hiding." };
}

/** The far ends of the doors of the Necropolis. */
function work(player: PlayerState, id: string, lang: Lang): Touch {
  const pt = lang === "pt";
  const thing = FAR_THINGS.find((entry) => entry.id === id)!;
  if (isSpent(player, thing)) return { ok: false, player, message: describe(player, thing, lang) };
  if (thing.what === "scale") {
    const [heart, feather] = [(player.progress.kills[NAME_ALONE] ?? 0) > 0, knows(player, "far:feather")];
    if (!heart || !feather) return { ok: false, player, message: [pt ? "Os dois pratos estão vazios." : "Both pans are empty.", ...(heart ? [] : [pt ? "Falta o coração: vença Ankhemar, Só o Nome, no 3º andar." : "The heart is missing: beat Ankhemar, the Name Alone, on the 3rd floor."]), ...(feather ? [] : [pt ? "Falta a pluma: há um ninho na ilhota do Lago das Garças, no Vale." : "The feather is missing: there is a nest on the islet of Heron Lake, in the Vale."])].join(" ") };
  }
  const next = learn(player, `far:${id}`);
  if (thing.what === "mirror") {
    const [done, need] = doorTally(next, "light");
    return { ok: true, solved: done === need, player: next, message: done < need ? (pt ? `O espelho gira e solta um risco de luz sobre a areia. ${done} de ${need}.` : `The mirror turns and lets a line of light go over the sand. ${done} of ${need}.`) : pt ? "O terceiro risco encontra os outros dois. Longe, na Grande Pirâmide, a Porta da Luz abriu." : "The third line meets the other two. Far away, in the Great Pyramid, the Door of Light has opened." };
  }
  if (thing.what === "sluice") return { ok: true, solved: true, player: next, message: pt ? "A comporta sobe gemendo e a água corre no escuro, na direção do deserto. A Porta da Água, no subsolo da Grande Pirâmide, abriu." : "The sluice rises groaning, and the water runs into the dark, towards the desert. The Door of Water, below the Great Pyramid, has opened." };
  if (thing.what === "feather") return { ok: true, solved: true, player: next, message: pt ? "Uma pluma branca, leve como desculpa. A garça olha para você e deixa. Ela vai para a Balança do Julgamento, na Pirâmide Invertida." : "A white feather, light as an excuse. The heron looks at you and lets you. It belongs on the Scales of Judgment, in the Inverted Pyramid." };
  return { ok: true, solved: true, player: next, message: pt ? "O coração desce, para, e sobe: não pesa nada, porque não sobrou nada dentro. A Porta da Pluma abriu. Quem espera lá embaixo ouviu." : "The heart sinks, stops, and rises: it weighs nothing, for nothing was left inside. The Door of the Feather has opened. Whoever waits below has heard." };
}

function ring(player: PlayerState, tone: number, lang: Lang): Touch {
  const pt = lang === "pt";
  const name = BELLS[tone].name[lang];
  if (isSolved(player, "reef")) return { ok: true, player, message: pt ? `${name}. Longe, alguma coisa responde.` : `${name}. Far away, something answers.` };
  const secrets = (player.progress.secrets ?? []).filter((secret) => !secret.startsWith("rung:"));
  const rung = [...((player.progress.secrets ?? []).find((secret) => secret.startsWith("rung:"))?.slice(5) ?? ""), String(tone)].map(Number);
  const cleared = { ...player, progress: { ...player.progress, secrets } };
  if (rung.length < BELL_CALL.length) return { ok: true, player: { ...cleared, progress: { ...cleared.progress, secrets: [...secrets, `rung:${rung.join("")}`] } }, message: pt ? `${name}. ${rung.length} de ${BELL_CALL.length} toques.` : `${name}. ${rung.length} of ${BELL_CALL.length} strokes.` };
  if (rung.some((entry, i) => entry !== BELL_CALL[i])) return { ok: false, player: cleared, message: pt ? "O quarto toque morre no ar. A maré não veio. É preciso começar de novo." : "The fourth stroke dies in the air. The tide did not come. It has to be started over." };
  return { ok: true, solved: true, player: learn(cleared, "open:reef"), message: pt ? "Quatro toques, e o chão fica úmido por um instante. Ao sul do recife, a areia descobriu uma laje." : "Four strokes, and the ground turns damp for a moment. South of the reef, the sand has uncovered a slab." };
}

function readSlab(player: PlayerState, id: string, lang: Lang): Touch {
  const pt = lang === "pt";
  const slab = SLABS.find((entry) => entry.id === id)!;
  const { mystery, quest } = slab.needs ?? {};
  if ((mystery && !isSolved(player, mystery)) || (quest && player.progress.story[quest] !== "done")) return { ok: false, player, message: slab.shut[lang] };
  const next = learn(player, `name:${slab.piece}`);
  const read = nameRead(next);
  const whole = read.length === NAME_PIECES.length;
  return { ok: true, solved: whole && nameRead(player).length < read.length, player: next, message: `${slab.text[lang]} ${whole ? (pt ? "Os quatro pedaços formam um nome. Só falta dizer, em voz alta, a quem ele pertence." : "The four pieces make a name. All that is left is to say it aloud to the one it belongs to.") : pt ? `${read.length} de 4 pedaços do nome.` : `${read.length} of 4 pieces of the name.`}` };
}

/** Uses whatever stands beside the player, or the thing pointed at. */
export function touch(player: PlayerState, lang: Lang, how: { material?: MaterialId; at?: { x: number; y: number } } = {}): Touch {
  const pt = lang === "pt";
  const near = how.at ? thingAt(how.at.x, how.at.y) : thingBeside(player);
  if (!near || Math.abs(near.x - player.x) + Math.abs(near.y - player.y) !== 1) return { ok: false, player, message: pt ? "Não há nada para usar ao seu lado." : "There is nothing to use beside you." };
  if (near.kind === "lever") return pull(player, near.id, lang);
  if (near.kind === "altar") return offer(player, near.id, how.material, lang);
  if (near.kind === "hoard") return openHoard(player, near.mystery, near.id, lang);
  if (near.kind === "coffer") return openCoffer(player, near, Date.now(), Math.random, lang);
  if (near.kind === "device") return work(player, near.id, lang);
  if (near.kind === "brazier") return stir(player, near.n, lang);
  if (near.kind === "bell") return ring(player, near.tone, lang);
  if (near.kind === "slab") return readSlab(player, near.id, lang);
  if (near.kind === "stone") {
    const known = isSpent(player, near);
    return { ok: true, solved: !known, player: learn(player, `way:${near.isle}`), message: known ? describe(player, near, lang) : pt ? `${near.name.pt}. A pedra esquenta e aprende a sua voz. De qualquer lugar, diga "Via" e o nome da ilha para voltar.` : `${near.name.en}. The stone grows warm and learns your voice. From anywhere, say "Via" and the name of the isle to return.` };
  }
  if (near.kind === "rift") {
    if (!worldTurns(player)) return { ok: false, player, message: describe(player, near, lang) };
    const landing = turnSpot(player.x, player.y);
    return { ok: true, solved: true, player: { ...player, ...landing }, message: isTurned(landing.y) ? (pt ? "O teto vira chão. Você está no Avesso." : "The ceiling becomes the floor. You are in the Turned World.") : pt ? "O chão volta a ser chão. Você está de volta." : "The floor is the floor again. You are back." };
  }
  // Whatever is read stays with the reader: the chronicles keep it.
  if (knows(player, `read:${near.id}`)) return { ok: true, player, message: describe(player, near, lang) };
  // Curiosity is worth something: the first reading teaches.
  const xp = readingXp(player);
  const grown = gainXp(learn(player, `read:${near.id}`), xp, lang);
  return { ok: true, player: grown.player, message: [describe(player, near, lang), `+${xp} XP.`, ...grown.lines].join(" ") };
}
export const readingXp = (player: PlayerState): number => Math.max(5, Math.round((player.nextXp * 0.04) / 5) * 5);
/** There is still something here for this character: a sign floats over it. */
export const isNews = (player: PlayerState, thing: Thing): boolean => (thing.kind === "writing" ? !knows(player, `read:${thing.id}`) : thing.kind === "bell" ? !isSolved(player, "reef") : thing.kind === "rift" ? worldTurns(player) : !isSpent(player, thing));
/** What the hand does with it, for a button. */
export function deedOf(player: PlayerState, thing: Thing, lang: Lang): string {
  const pt = lang === "pt";
  const [verb, en] = ({ device: thing.kind === "device" ? [thing.verb.pt, thing.verb.en] : ["Usar", "Use"], writing: ["Ler", "Read"], slab: ["Ler", "Read"], lever: ["Puxar", "Pull"], altar: ["Olhar", "Look at"], hoard: ["Abrir", "Open"], coffer: ["Abrir", "Open"], brazier: ["Mexer no", "Stir the"], bell: ["Tocar", "Ring"], stone: isSpent(player, thing) ? ["Olhar", "Look at"] : ["Acordar", "Wake"], rift: worldTurns(player) ? ["Atravessar", "Cross"] : ["Olhar", "Look at"] } as const)[thing.kind];
  return `${pt ? verb : en}: ${thing.name[lang]}`;
}

/** Saying the king's name. It only means something to him, when he is worn out enough to listen. */
export function speakName(state: GameState, lang: Lang): { ok: boolean; message: string; /** The fight ends here. */ king?: string } {
  const pt = lang === "pt";
  const { player } = state;
  const no = (ptText: string, enText: string) => ({ ok: false, message: pt ? ptText : enText });
  const missing = NAME_PIECES.length - nameRead(player).length;
  if (missing > 0) return no(`Um nome dito sem saber de onde veio não chama ninguém. Faltam ${missing} pedaços: leia as lajes riscadas.`, `A name said without knowing where it came from calls nobody. ${missing} pieces are missing: read the scratched slabs.`);
  if (worldTurns(player)) return no("Ele já lembra. O trono na cidadela agora leva ao Avesso.", "He remembers already. The throne in the citadel now leads to the Turned World.");
  const [throne] = RIFTS;
  if (zoneAt(player.x, player.y) !== "citadel" || isTurned(player.y) || Math.abs(player.x - throne.x) > 9) return no("O nome ecoa e se perde. É preciso dizê-lo a ele, na sala do trono da cidadela.", "The name echoes and is lost. It has to be said to him, in the throne room of the citadel.");
  const king = state.monsters.find((monster) => monster.templateId === KING && monster.hp > 0);
  if (!king) return no("O trono está vazio. Espere ele voltar: ele sempre volta.", "The throne is empty. Wait for him to come back: he always does.");
  if (state.activeMonsterUid !== king.uid) return no("Ele vira a cabeça, mas a mão já está na espada. Vai ser preciso cansá-lo antes.", "He turns his head, but his hand is already on the sword. He will have to be worn out first.");
  if (king.hp > king.maxHp * KING_LISTENS) return no("Ele hesita... e ataca de novo. Ainda está inteiro demais para ouvir.", "He falters... and strikes again. He is still too whole to hear.");
  return { ok: true, king: king.uid, message: pt ? "\"Aurélio.\" O rei para no meio do golpe." : "\"Aurelio.\" The king stops in the middle of a blow." };
}
