import { isleOf, isle, pierNear } from "../adventure/home";
import { at, TILE_GRID } from "../content/atlas";
import type { IsleId, Lang, PlayerState, SkillId, VocationId } from "../types";
import { SKILL_LABELS, trainSkill, triesForNextSkill } from "./skills";

/**
 * The training yard: a boat takes one there from any pier, and a straw man takes the blows. The road is Tibia's
 * own, three times as fast: a blow every two seconds there, and mana as slow as it comes back to each calling.
 * It goes on with the game closed, for half a day at a time.
 */
export const TRAIN_FASTER = 3;
export const TRAIN_AWAY_MS = 12 * 3_600_000;
/** Each blow one sees, as in Tibia. */
export const TRAIN_BEAT = 2000;

/** Mana that comes back in an hour in Tibia, before any promotion. */
const MANA_HOUR: Record<VocationId, number> = { mage: 2400, healer: 2400, archer: 1800, knight: 1200 };
/** What a skill asks here beside what it asks there, for the same level: our tables start elsewhere. */
const SCALE: Record<SkillId, number> = { sword: 1, axe: 1, club: 1, distance: 50 / 30, shielding: 50 / 100, magic: 400 / 1600 };
/** Learnt in an hour before a straw man, in the coin of the skill: blows, or mana. */
export function trainRate(vocation: VocationId, skill: SkillId): number {
  // A shield there meets two blows at each turn.
  const there = skill === "magic" ? MANA_HOUR[vocation] : 3_600_000 / TRAIN_BEAT * (skill === "shielding" ? 2 : 1);
  return there * SCALE[skill] * TRAIN_FASTER;
}
/** Until the next level, in milliseconds. */
export const trainLeft = (player: PlayerState, skill: SkillId): number => {
  const { level, tries } = player.skills[skill];
  return (Math.max(0, triesForNextSkill(player.vocation, skill, level) - tries) / trainRate(player.vocation, skill)) * 3_600_000;
};

export const YARD_STEP = at("yard", 9, 8);
export const inYard = (player: Pick<PlayerState, "x" | "y">): boolean => { const corner = at("yard", 0, 0); return player.x >= corner.x && player.x < corner.x + 30 && player.y >= corner.y && player.y < corner.y + 17; };
/** The straw man within reach of the arm. */
export function dummyNear({ x, y }: Pick<PlayerState, "x" | "y">): { x: number; y: number } | null {
  for (const [i, j] of [[0, -1], [0, 1], [1, 0], [-1, 0], [1, -1], [-1, -1], [1, 1], [-1, 1]]) if (TILE_GRID[y + j]?.[x + i] === "dummy") return { x: x + i, y: y + j };
  return null;
}

type Result = { ok: boolean; player: PlayerState; message: string };
const no = (player: PlayerState, lang: Lang, pt: string, en: string): Result => ({ ok: false, player, message: lang === "pt" ? `REGRA BLOQUEADA: ${pt}` : `RULE BLOCKED: ${en}` });
const without = (player: PlayerState): PlayerState => { const { train: _over, ...progress } = player.progress; return { ...player, progress }; };

export function toYard(player: PlayerState, busy: boolean, lang: Lang): Result {
  const here = pierNear(player);
  if (busy || !here) return no(player, lang, "O barco para a Área de Treino sai do píer. Fale com o capitão na ponta dele.", "The boat to the Training Yard leaves from the pier. Talk to the captain at the end of it.");
  return { ok: true, player: { ...player, ...YARD_STEP, facing: "east", progress: { ...player.progress, yardFrom: here.id } }, message: lang === "pt" ? "Área de Treino. Chegue perto de um boneco e escolha o que treinar." : "Training Yard. Walk up to a straw man and choose what to train." };
}
export const yardHome = (player: PlayerState): IsleId => player.progress.yardFrom ?? (inYard(player) ? "vale" : isleOf(player));
export function fromYard(player: PlayerState, lang: Lang): Result {
  if (!inYard(player)) return no(player, lang, "Você não está na Área de Treino.", "You are not in the Training Yard.");
  const { names, pier } = isle(yardHome(player));
  return { ok: true, player: { ...without(player), ...pier, facing: "east" }, message: lang === "pt" ? `De volta ao píer: ${names.pt}.` : `Back at the pier: ${names.en}.` };
}

export function startTraining(player: PlayerState, skill: SkillId, busy: boolean, lang: Lang, now = Date.now()): Result {
  const dummy = dummyNear(player);
  if (busy || !dummy) return no(player, lang, "Chegue perto de um boneco da Área de Treino para treinar. O barco sai de qualquer píer.", "Walk up to a straw man of the Training Yard to train. The boat leaves from any pier.");
  const facing = Math.abs(dummy.x - player.x) > Math.abs(dummy.y - player.y) ? (dummy.x > player.x ? "east" : "west") : dummy.y > player.y ? "south" : "north";
  return { ok: true, player: { ...player, facing, progress: { ...player.progress, train: { skill, x: player.x, y: player.y, at: now } } }, message: lang === "pt" ? `Treinando ${SKILL_LABELS[skill].pt}. Pode sair do jogo: o treino continua por até 12 horas.` : `Training ${SKILL_LABELS[skill].en}. You can leave the game: it goes on for up to 12 hours.` };
}

/** Counts what has been learnt since the last look, and ends the training of whoever has walked away. */
export function settleTraining(player: PlayerState, lang: Lang, now = Date.now()): { player: PlayerState; messages: string[]; from: number; to: number; ms: number; ended: boolean } {
  const { train } = player.progress;
  if (!train) return { player, messages: [], from: 0, to: 0, ms: 0, ended: false };
  const { skill } = train;
  const from = player.skills[skill].level;
  const ms = Math.max(0, Math.min(TRAIN_AWAY_MS, now - train.at));
  const each = 3_600_000 / trainRate(player.vocation, skill);
  const tries = Math.floor(ms / each);
  const learnt = trainSkill(player, skill, tries, lang);
  const ended = player.x !== train.x || player.y !== train.y || Boolean(player.dead);
  // What is short of a whole blow waits for the next look; past half a day, or on a clock set back, it starts anew.
  const seen = now < train.at || now - train.at > TRAIN_AWAY_MS ? now : Math.round(train.at + tries * each);
  const next = ended ? without(learnt.player) : { ...learnt.player, progress: { ...learnt.player.progress, train: { ...train, at: seen } } };
  return { player: next, messages: learnt.messages, from, to: next.skills[skill].level, ms, ended };
}
export function endTraining(player: PlayerState, lang: Lang, now = Date.now()): Result & { messages: string[] } {
  if (!player.progress.train) return { ...no(player, lang, "Você não está treinando.", "You are not training."), messages: [] };
  const done = settleTraining(player, lang, now);
  return { ok: true, player: without(done.player), messages: done.messages, message: lang === "pt" ? "Você parou de treinar." : "You stopped training." };
}
/** Hours and minutes, the way a clock on the wall would say it. */
export function spanText(ms: number): string {
  const minutes = Math.max(1, Math.ceil(ms / 60_000));
  const hours = Math.floor(minutes / 60);
  return hours >= 48 ? `${Math.round(hours / 24)} d` : hours > 0 ? `${hours} h${minutes % 60 ? ` ${minutes % 60} min` : ""}` : `${minutes} min`;
}
export function sanitizeTrain(raw: unknown): PlayerState["progress"]["train"] {
  const { skill, x, y, at: since } = (raw && typeof raw === "object" ? raw : {}) as { skill?: SkillId; x?: number; y?: number; at?: number };
  if (!skill || !(skill in SKILL_LABELS) || !Number.isInteger(x) || !Number.isInteger(y) || !Number.isFinite(since) || since! <= 0) return undefined;
  return { skill, x: x!, y: y!, at: Math.min(since!, Date.now()) };
}
