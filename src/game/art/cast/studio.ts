import type { Picture } from "../relief";
import { wholeCanvas } from "../sprite";
import { OUT } from "./carve";
import { paint, type Order } from "./paint";

/**
 * Hands out the grown-up pictures. They take a few hundredths of a second each, so they are carved by
 * workers: until one is ready, the last picture of the same body stands in for it.
 */
export const cast = { /** Whether the 2.5D picture, and the look that goes with it, is on. */ on: false };
export interface Sitting { /** This very picture. */ key: string; /** Whoever is in it, whatever the pose. */ who: string; order: () => Order }

type Done = (canvas: HTMLCanvasElement) => void;
interface Task { key: string; order: () => Order; done: Done[] }
const ready = new Map<string, HTMLCanvasElement>();
const latest = new Map<string, HTMLCanvasElement>();
const asked = new Map<string, Task>();
/** What an open window is waiting for goes first. */
const first: Task[] = [];
const soon: Task[] = [];
const later: Task[] = [];
let empty: HTMLCanvasElement | null = null;
const nobody = (): HTMLCanvasElement => (empty ??= wholeCanvas({ data: new Uint8ClampedArray(2 * 2 * 4), w: 2, h: 2 }, 48 * OUT));

interface Hand { worker: Worker; busy: Task | null }
let hands: Hand[] | null = null;
function hire(): Hand[] {
  if (hands) return hands;
  hands = [];
  const many = (navigator.hardwareConcurrency ?? 2) >= 6 ? 2 : 1;
  try {
    for (let i = 0; i < many; i += 1) {
      const hand: Hand = { worker: new Worker(new URL("./castWorker.ts", import.meta.url), { type: "module" }), busy: null };
      hand.worker.onmessage = ({ data }: MessageEvent<Picture>) => { const task = hand.busy; hand.busy = null; if (task) finish(task, data); work(); };
      // Without workers the pictures are carved here, one at a time.
      hand.worker.onerror = () => { const task = hand.busy; hands = (hands ?? []).filter((entry) => entry !== hand); if (task) { soon.unshift(task); } work(); };
      hands.push(hand);
    }
  } catch { hands = []; }
  return hands;
}
function finish(task: Task, picture: Picture): void {
  const canvas = wholeCanvas(picture, 48 * OUT);
  asked.delete(task.key);
  for (const done of task.done) done(canvas);
}
let alone = 0;
function work(): void {
  const crew = hire();
  if (crew.length === 0) {
    if (alone || first.length + soon.length + later.length === 0) return;
    alone = window.setTimeout(() => { alone = 0; const task = first.shift() ?? soon.shift() ?? later.shift(); if (task) finish(task, paint(task.order())); work(); }, 0);
    return;
  }
  for (const hand of crew) {
    if (hand.busy) continue;
    const task = first.shift() ?? soon.shift() ?? later.shift();
    if (!task) return;
    hand.busy = task;
    hand.worker.postMessage({ id: 0, order: task.order() });
  }
}
function send(key: string, order: () => Order, done: Done, hurry: boolean): void {
  const known = asked.get(key);
  if (known) {
    known.done.push(done);
    const at = hurry ? later.indexOf(known) : -1;
    if (at >= 0) { later.splice(at, 1); soon.push(known); }
    return;
  }
  const task: Task = { key, order, done: [done] };
  asked.set(key, task);
  (hurry ? soon : later).push(task);
  work();
}

const MANY = 1600;
/** The picture, or the nearest thing to it that is ready. */
export function sit({ key, who, order }: Sitting, hurry = true): HTMLCanvasElement {
  const known = ready.get(key);
  if (known) { if (hurry) latest.set(who, known); return known; }
  const waiting = asked.get(key);
  if (!waiting || (hurry && later.includes(waiting))) send(key, order, waiting ? () => {} : (canvas) => { if (ready.size > MANY) ready.clear(); ready.set(key, canvas); if (!latest.has(who)) latest.set(who, canvas); }, hurry);
  return latest.get(who) ?? nobody();
}
/** For the windows: tells when it is ready. */
export function whenReady(sitting: Sitting, tell: Done): void {
  const known = ready.get(sitting.key);
  if (known) { tell(known); return; }
  sit(sitting);
  const task = asked.get(sitting.key);
  if (!task) return;
  task.done.push(tell);
  for (const line of [soon, later]) {
    const at = line.indexOf(task);
    if (at >= 0) { line.splice(at, 1); first.push(task); }
  }
}

/** Things that stand still keep the small drawing they were placed with; the carved one takes its place when it is done. */
const plans = new WeakMap<HTMLCanvasElement, () => Order>();
let count = 0;
export const plan = (sprite: HTMLCanvasElement, order: () => Order): void => { plans.set(sprite, order); };
export const planned = (sprite: HTMLCanvasElement): boolean => cast.on && plans.has(sprite);
export function carvePlan(sprite: HTMLCanvasElement, done: Done): void { send(`plan${(count += 1)}`, plans.get(sprite)!, done, true); }
