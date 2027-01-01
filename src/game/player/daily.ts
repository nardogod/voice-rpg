import { DEPTHS } from "../content/depths";
import { ITEMS, MONSTERS } from "../content/data";
import { canMeet } from "../adventure/story";
import type { Lang, PlayerState } from "../types";
import { addGoldValue } from "./coins";
import { putOnGround } from "./ground";
import { MONSTER_LEVEL } from "./progress";
import { tryAddItem } from "./capacity";

/**
 * Three small tasks a day that pay by themselves, and the rest that gathers while the player is away. Neither
 * ever punishes: up to two missed days wait for the player, and rest only adds to what a kill gives anyway.
 */
export type DailyKind = "kill" | "gather" | "mighty";
export interface DailyTask { kind: DailyKind; templateId?: string; required: number; progress: number }
export interface Daily { day: string; /** Whole days still waiting behind this one. */ more: number; /** How many days this character has done. */ n: number; tasks: DailyTask[] }
/** Missed days that are kept. */
export const KEPT_DAYS = 2;

export const dayOf = (now: number): string => { const d = new Date(now); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const between = (from: string, to: string): number => Math.max(0, Math.round((Date.parse(`${to}T12:00:00Z`) - Date.parse(`${from}T12:00:00Z`)) / 86_400_000));
const over = (task: DailyTask) => task.progress >= task.required;

function tasksFor(player: PlayerState, day: string, n: number): DailyTask[] {
  const salt = [...day].reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) >>> 0, 7) + n * 13;
  const near = Object.keys(MONSTER_LEVEL).filter((id) => !MONSTERS[id].boss && MONSTER_LEVEL[id] <= player.level + 1 && canMeet(player, id)).slice(-6);
  return [
    { kind: "kill", templateId: near[salt % near.length], required: 10, progress: 0 },
    { kind: "gather", required: 15, progress: 0 },
    { kind: "mighty", required: 1, progress: 0 },
  ];
}

/** Brings the tasks up to today. The same player comes back when nothing changed. */
export function openDay(player: PlayerState, now = Date.now()): PlayerState {
  const today = dayOf(now);
  const old = player.progress.daily;
  if (old && old.day >= today) {
    // Somebody who has grown since this morning gets prey to match, if the hunt has not begun.
    const outgrown = old.tasks.some((task) => task.templateId && task.progress === 0 && MONSTER_LEVEL[task.templateId] < player.level - 4);
    return outgrown ? { ...player, progress: { ...player.progress, daily: { ...old, tasks: old.tasks.map((task, i) => (task.templateId ? tasksFor(player, old.day, old.n)[i] : task)) } } } : player;
  }
  const days = old ? between(old.day, today) : 1;
  const fresh = !old || old.tasks.every(over);
  const daily: Daily = fresh
    ? { day: today, more: Math.min(KEPT_DAYS, (old?.more ?? 0) + days - 1), n: old?.n ?? 0, tasks: tasksFor(player, today, old?.n ?? 0) }
    : { ...old, day: today, more: Math.min(KEPT_DAYS, old.more + days) };
  return { ...player, progress: { ...player.progress, daily } };
}

/** What each task pays: a tenth of the level in hand, and some gold. */
export const dailyPay = (player: PlayerState): { gold: number; xp: number } => ({ gold: 60 + player.level * 45, xp: Math.round(player.nextXp * 0.14) });
/** The key that the third task of a day brings. */
export function dailyKey(player: PlayerState): string {
  const near = [...DEPTHS.map(({ id, level }) => ({ id: `${id}_key`, level })), { id: "ringer_key", level: 8 }, { id: "maze_key", level: 12 }].filter(({ level }) => level <= player.level + 2).sort((a, b) => b.level - a.level).slice(0, 2);
  const n = player.progress.daily?.n ?? 0;
  return near[n % Math.max(1, near.length)]?.id ?? "strong_health_potion";
}
export const dailyText = (task: DailyTask, lang: Lang): string => {
  const pt = lang === "pt";
  if (task.kind === "gather") return pt ? `Colete ${task.required} materiais` : `Gather ${task.required} materials`;
  if (task.kind === "mighty") return pt ? "Vença um campeão dourado ou um chefe" : "Beat a golden champion or a boss";
  const monster = MONSTERS[task.templateId!];
  return pt ? `Derrote ${task.required}x ${monster.namePt}` : `Defeat ${task.required}x ${monster.name}`;
};

/** Something was done that may count. Gold is paid here; the experience is for whoever calls to give. */
export function advanceDaily(player: PlayerState, deed: { kind: "kill"; templateId: string; mighty: boolean } | { kind: "gather"; much: number }, lang: Lang): { player: PlayerState; xp: number; lines: string[] } {
  const { daily } = player.progress;
  if (!daily || daily.tasks.every(over)) return { player, xp: 0, lines: [] };
  const pt = lang === "pt";
  const step = (task: DailyTask): number => (deed.kind === "gather" ? (task.kind === "gather" ? deed.much : 0) : task.kind === "mighty" ? Number(deed.mighty) : task.templateId === deed.templateId ? 1 : 0);
  const tasks = daily.tasks.map((task) => { const more = over(task) ? 0 : step(task); return more > 0 ? { ...task, progress: Math.min(task.required, task.progress + more) } : task; });
  if (tasks.every((task, i) => task === daily.tasks[i])) return { player, xp: 0, lines: [] };
  const pay = dailyPay(player);
  const lines: string[] = [];
  let next: PlayerState = { ...player, progress: { ...player.progress, daily: { ...daily, tasks } } };
  let xp = 0;
  tasks.forEach((task, i) => {
    if (!over(task) || over(daily.tasks[i])) return;
    next = addGoldValue(next, pay.gold);
    xp += pay.xp;
    lines.push(pt ? `Tarefa do dia cumprida: ${dailyText(task, lang)}. +${pay.gold}g, +${pay.xp} XP.` : `Task of the day done: ${dailyText(task, lang)}. +${pay.gold}g, +${pay.xp} XP.`);
  });
  if (tasks.every(over)) {
    const key = ITEMS[dailyKey(next)];
    const got = tryAddItem(next, key, 1, lang);
    next = got.taken > 0 ? got.player : putOnGround(next, key.id, 1, next);
    const n = daily.n + 1;
    // A day that was missed comes right after.
    next = { ...next, progress: { ...next.progress, daily: daily.more > 0 ? { day: daily.day, more: daily.more - 1, n, tasks: tasksFor(next, daily.day, n) } : { ...daily, tasks, n } } };
    lines.push(pt ? `As três tarefas do dia estão feitas! Prêmio: ${key.namePt}.${daily.more > 0 ? " As de um dia que você perdeu já estão na lista." : ""}` : `All three tasks of the day are done! Prize: ${key.name}.${daily.more > 0 ? " Those of a day you missed are on the list now." : ""}`);
  }
  return { player: next, xp, lines };
}
export const sanitizeDaily = (raw: unknown): { daily?: Daily } => {
  const row = raw as Daily | undefined;
  const num = (value: unknown, most: number) => (typeof value === "number" && Number.isFinite(value) ? Math.max(0, Math.min(most, Math.floor(value))) : 0);
  if (!row || typeof row !== "object" || !/^\d{4}-\d\d-\d\d$/.test(String(row.day)) || !Array.isArray(row.tasks)) return {};
  const tasks = row.tasks.slice(0, 3).flatMap((task): DailyTask[] => (task && (task.kind === "gather" || task.kind === "mighty" || (task.kind === "kill" && Object.hasOwn(MONSTERS, String(task.templateId)))) ? [{ kind: task.kind, ...(task.kind === "kill" ? { templateId: task.templateId } : {}), required: Math.max(1, num(task.required, 99)), progress: num(task.progress, 99) }] : []));
  return tasks.length === 3 ? { daily: { day: row.day, more: num(row.more, KEPT_DAYS), n: num(row.n, 100_000), tasks } } : {};
};

// ---------------------------------------------------------------- rest

const HOUR = 3_600_000;
/** Away for less than this is not a rest. */
const NAP = HOUR / 2;
/** Of a level, for each hour away, and the most that gathers. */
export const REST_RATE = 0.05;
export const REST_MOST = 1;
/** What a kill gives on top while the rest lasts: as much again. Whoever has an hour to play finds it worth two. */
export const REST_BONUS = 1;
/** Rest gathered in so many hours, on top of what there is. */
export function restFor(player: PlayerState, hours: number): { player: PlayerState; gained: number } {
  const { rested = 0 } = player.progress;
  const total = Math.max(rested, Math.min(Math.round(player.nextXp * REST_MOST), rested + Math.round(player.nextXp * REST_RATE * Math.max(0, hours))));
  return { player: { ...player, progress: { ...player.progress, rested: total } }, gained: total - rested };
}
export function wakeUp(player: PlayerState, now = Date.now()): { player: PlayerState; gained: number } {
  const { seenAt } = player.progress;
  const seen: PlayerState = { ...player, progress: { ...player.progress, seenAt: now } };
  const away = seenAt ? now - seenAt : 0;
  if (away < NAP) return { player: seen, gained: 0 };
  return restFor(seen, away / HOUR);
}
/** The part of the rest that goes with this much experience. */
export function spendRest(player: PlayerState, xp: number): { player: PlayerState; bonus: number } {
  const pool = player.progress.rested ?? 0;
  const bonus = Math.min(pool, Math.round(xp * REST_BONUS));
  return bonus > 0 ? { player: { ...player, progress: { ...player.progress, rested: pool - bonus } }, bonus } : { player, bonus: 0 };
}
