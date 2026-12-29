import { chebyshev } from "../combat/combat";
import { MONSTERS } from "../content/data";
import { LINES } from "../content/tiers";
import { MATERIAL_DROPS } from "./progress";
import { toolTier } from "./crafting";
import { hasHide, hideStep, skin, toolNote, tradeSkill } from "./gathering";
import type { Lang, MapMonster, MaterialId, PlayerState } from "../types";

/** The body of a beast stays on the ground for a while, and its hide is taken by hand. Nobody else can take it again. */
export interface Carcass { uid: string; templateId: string; x: number; y: number; until: number }
/** The knife is at work: on which body, since when and until when, and from where. */
export interface Flay { uid: string; from: number; until: number; x: number; y: number }

export const LIES_MS = 60_000;
const MOST = 12;
export const lyingOf = (player: PlayerState, now = Date.now()): Carcass[] => (player.carcasses ?? []).filter((body) => body.until > now);
export function leaveCarcass(player: PlayerState, monster: Pick<MapMonster, "uid" | "templateId" | "x" | "y">, now = Date.now()): PlayerState {
  if (!hasHide(monster.templateId)) return player;
  const { uid, templateId, x, y } = monster;
  return { ...player, carcasses: [...lyingOf(player, now).filter((body) => body.uid !== uid), { uid, templateId, x, y, until: now + LIES_MS }].slice(-MOST) };
}
/** Somebody else took it, or it is done. */
export function dropCarcass(player: PlayerState, uid: string): PlayerState {
  if (!player.carcasses?.some((body) => body.uid === uid)) return player;
  const { flay, ...rest } = player;
  return { ...rest, ...(flay && flay.uid !== uid ? { flay } : {}), carcasses: player.carcasses.filter((body) => body.uid !== uid) };
}
/** The body within reach of the hands: the same tile or beside it. */
export const carcassNear = (player: PlayerState, now = Date.now()): Carcass | null => lyingOf(player, now).filter((body) => chebyshev(body.x, body.y, player.x, player.y) <= 1).sort((a, b) => Math.hypot(a.x - player.x, a.y - player.y) - Math.hypot(b.x - player.x, b.y - player.y))[0] ?? null;

const HIDE_IDS = new Set<MaterialId>(LINES.leather.raw.map(({ id }) => id));
/** The hide that a beast always has, which only the knife brings out. */
export const underSkin = (templateId: string): [MaterialId, number] | null => { const drop = MATERIAL_DROPS[templateId]; return drop && hasHide(templateId) && HIDE_IDS.has(drop[0]) ? drop : null; };

/** Big beasts take longer; skill and a good knife make it short. */
export const flayMs = (player: PlayerState, templateId: string): number => Math.max(800, Math.round((1500 + MONSTERS[templateId].level * 45) * (1 - tradeSkill(player, "skinning").level * 0.01) * (1 - toolTier(player, "skinning") * 0.12)));

type Step = { ok: boolean; player: PlayerState; message: string; got?: [MaterialId, number] | null };
export function startFlay(player: PlayerState, uid: string | undefined, inFight: boolean, lang: Lang, now = Date.now()): Step {
  const pt = lang === "pt";
  const body = uid ? lyingOf(player, now).find((entry) => entry.uid === uid) : carcassNear(player, now);
  if (!body || chebyshev(body.x, body.y, player.x, player.y) > 1) return { ok: false, player, message: pt ? "Não há animal para esfolar ao seu lado." : "There is no animal to skin beside you." };
  if (inFight) return { ok: false, player, message: pt ? "Termine a luta antes de esfolar." : "Finish the fight before skinning." };
  const note = toolNote(player, "skinning", hideStep(player, body.templateId), lang);
  if (note) return { ok: false, player, message: note };
  if (player.flay?.uid === body.uid) return { ok: false, player, message: "" };
  return { ok: true, player: { ...player, flay: { uid: body.uid, from: now, until: now + flayMs(player, body.templateId), x: player.x, y: player.y }, facing: body.x > player.x ? "east" : body.x < player.x ? "west" : body.y > player.y ? "south" : body.y < player.y ? "north" : player.facing }, message: "" };
}
/** The knife stops: with the hide in hand, or with nothing when the hands had to leave it. */
export function endFlay(player: PlayerState, inFight: boolean, lang: Lang, now = Date.now(), random: () => number = Math.random): Step {
  const pt = lang === "pt";
  const { flay, ...rest } = player;
  if (!flay) return { ok: false, player, message: "" };
  const body = lyingOf(player, flay.from).find((entry) => entry.uid === flay.uid);
  if (!body || player.dead || inFight || player.x !== flay.x || player.y !== flay.y) return { ok: false, player: rest, message: pt ? "Você parou de esfolar." : "You stopped skinning." };
  if (now + 60 < flay.until) return { ok: false, player, message: "" };
  const work = skin(rest, body.templateId, lang, random);
  const [id, base] = work.got!;
  // What used to fall with the beast is now under its skin.
  const own = underSkin(body.templateId);
  const { materials } = work.player.progress;
  const qty = base + (own?.[0] === id ? own[1] : 0);
  const more = own && own[0] !== id ? { [own[0]]: (materials[own[0]] ?? 0) + own[1] } : {};
  return { ok: true, got: [id, qty], player: dropCarcass({ ...work.player, progress: { ...work.player.progress, materials: { ...materials, ...more, [id]: (materials[id] ?? 0) + qty } } }, body.uid), message: work.lines.join(" ") };
}
