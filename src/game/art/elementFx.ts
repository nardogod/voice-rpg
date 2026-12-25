import { beam, glow, star } from "./glow";
import { ART_SCALE, hash } from "./pixelArt";
import type { CombatEffects, DamageElement, PlayerState } from "../types";

/**
 * What a spell leaves on a monster: flames, ice, sparks. A hit shows for a moment, and a lasting
 * effect (burning, poison, chill) stays on the body for as long as it works.
 */
export type Aura = Exclude<DamageElement, "physical"> | "blood" | "stun" | "roots" | "mark" | "weak" | "web";

const HIT_MS = 1100;
const hits = new Map<string, { aura: Aura; until: number }>();

export function markElement(uid: string, element: DamageElement, now = performance.now()): void {
  if (element === "physical") return;
  if (hits.size > 50) hits.clear();
  hits.set(uid, { aura: element, until: now + HIT_MS });
}

export function aurasOf(uid: string, active: boolean, effects: CombatEffects, { branch, progress }: Pick<PlayerState, "branch" | "progress">, now: number): Aura[] {
  const list = new Set<Aura>();
  const hit = hits.get(uid);
  if (hit && hit.until > now) list.add(hit.aura);
  if (active) {
    if (effects.burnTicks > 0) list.add("fire");
    if (effects.poisonTicks > 0) list.add("earth");
    if (effects.bleedTicks > 0) list.add("blood");
    if (effects.weakTicks > 0) list.add(branch === "elemental" && (progress.path ?? "ice") === "ice" ? "ice" : branch === "naturalist" ? "roots" : "weak");
    if (effects.snareTicks > 0) list.add("roots");
    if (effects.blindTicks > 0 || effects.dazeActions > 0) list.add("stun");
    if (effects.markTicks > 0) list.add("mark");
  }
  return [...list];
}

/** Paints one aura over a 16x16 art-pixel body whose top-left corner is at px, py. */
export function drawAura(ctx: CanvasRenderingContext2D, aura: Aura, px: number, py: number, now: number): void {
  const frame = Math.floor(now / 90);
  const X = (x: number) => px + x * ART_SCALE;
  const Y = (y: number) => py + y * ART_SCALE;
  /** Particles that rise or fall through the body, each on its own beat. */
  const drift = (count: number, life: number, paint: (x: number, t: number, i: number) => void) => {
    for (let i = 0; i < count; i += 1) {
      const age = now / life + i / count;
      paint(1 + hash(i, Math.floor(age), 41) * 13, age % 1, i);
    }
  };
  const fade = (t: number) => Math.sin(t * Math.PI);
  ctx.save();
  ctx.globalCompositeOperation = "lighter";

  if (aura === "fire") {
    glow(ctx, X(8), Y(13), 24, "#ff6a1e", 0.4, 0.6);
    drift(13, 620, (x, t) => glow(ctx, X(x) + Math.sin(t * 7 + x) * 2, Y(15 - t * 15), 8.5 - t * 6, t < 0.25 ? "#ffd866" : t < 0.6 ? "#ff8a2a" : "#d83a1a", (1 - t) * 0.8, 1.4));
    drift(4, 900, (x, t) => glow(ctx, X(x), Y(8 - t * 14), 2, "#ffcf5a", 1 - t));
  } else if (aura === "ice") {
    glow(ctx, X(8), Y(8), 24, "#5ac8ff", 0.34);
    ctx.globalCompositeOperation = "source-over";
    for (const [x, tall] of [[1, 6], [4, 4], [8, 5], [12, 7], [15, 4]]) {
      for (const [side, tone] of [[-2.6, "#eafcff"], [2.6, "#5fb8e6"]] as const) {
        ctx.globalAlpha = 0.9;
        ctx.fillStyle = tone;
        ctx.beginPath();
        ctx.moveTo(X(x), Y(16.4));
        ctx.lineTo(X(x) + side, Y(15.4));
        ctx.lineTo(X(x) + (x - 8) * 0.4, Y(16 - tall));
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "lighter";
    drift(3, 1400, (x, t) => star(ctx, X(x), Y(3 + t * 9), 7, "#c8f4ff", fade(t)));
  } else if (aura === "energy") {
    glow(ctx, X(8), Y(8), 22, "#8a6aff", 0.35);
    for (let bolt = 0; bolt < 2; bolt += 1) {
      const points = Array.from({ length: 7 }, (_, i) => [X(8 + (hash(bolt * 31 + i, frame, 22) - 0.5) * 13), Y(i * 2.6)] as const);
      beam(ctx, () => points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))), bolt ? "#a47aff" : "#ffe27a", 1, 0.9);
    }
  } else if (aura === "earth") {
    glow(ctx, X(8), Y(12), 22, "#5ab83a", 0.3, 0.7);
    ctx.globalCompositeOperation = "source-over";
    drift(6, 1100, (x, t, i) => {
      const size = 2 + (i % 3);
      ctx.globalAlpha = fade(t) * 0.85;
      ctx.fillStyle = "#6fcf3f";
      ctx.beginPath(); ctx.arc(X(x), Y(15 - t * 15), size, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#efffc8";
      ctx.beginPath(); ctx.arc(X(x) - size * 0.35, Y(15 - t * 15) - size * 0.35, size * 0.32, 0, Math.PI * 2); ctx.fill();
    });
  } else if (aura === "holy") {
    glow(ctx, X(8), Y(2), 15, "#ffe28a", 0.65, 2.3);
    drift(6, 900, (x, t) => star(ctx, X(x), Y(14 - t * 17), 9, "#ffe08a", fade(t)));
  } else if (aura === "death") {
    glow(ctx, X(8), Y(10), 24, "#7a3ad8", 0.35);
    drift(8, 1200, (x, t, i) => glow(ctx, X(x + Math.sin(t * 6 + i) * 2.4), Y(14 - t * 17), 6 - t * 3, i % 3 ? "#9a4aff" : "#ff7ae0", fade(t) * 0.85, 1.5));
  } else if (aura === "blood") {
    ctx.globalCompositeOperation = "source-over";
    drift(5, 800, (x, t) => {
      ctx.globalAlpha = 1 - t * 0.6;
      ctx.fillStyle = "#c8142c";
      ctx.beginPath(); ctx.ellipse(X(x), Y(5 + t * 10), 1.5, 2.8, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#ff8a94";
      ctx.fillRect(X(x) - 0.8, Y(5 + t * 10) - 1.4, 0.9, 1.2);
    });
  } else if (aura === "roots") {
    ctx.globalCompositeOperation = "source-over";
    ctx.lineCap = "round";
    for (let i = 0; i < 6; i += 1) {
      const x = X(i * 3.1);
      const tall = 8 + ((i * 5) % 7);
      const curl = (i % 2 ? 1 : -1) * (4 + Math.sin(now / 400 + i) * 1.4);
      for (const [width, tone, shift] of [[3.6, "#3a2414", 0], [2.4, "#6f8f3a", 0], [0.9, "#b8dc6a", -0.6]] as const) {
        ctx.strokeStyle = tone;
        ctx.lineWidth = width;
        ctx.beginPath();
        ctx.moveTo(x + shift, Y(16));
        ctx.quadraticCurveTo(x + curl + shift, Y(16) - tall * 0.7, x - curl * 0.4 + shift, Y(16) - tall);
        ctx.stroke();
      }
    }
  } else if (aura === "stun") {
    for (let i = 0; i < 4; i += 1) {
      const angle = now / 260 + (i * Math.PI) / 2;
      star(ctx, X(8 + Math.cos(angle) * 7), Y(-1 + Math.sin(angle) * 2), 8 + Math.sin(angle) * 2, "#ffd84a");
    }
  } else if (aura === "mark") {
    const beat = 1.5 + Math.sin(now / 160);
    for (const [x, y, sx, sy] of [[0, 0, 1, 1], [16, 0, -1, 1], [0, 16, 1, -1], [16, 16, -1, -1]]) {
      const [cx, cy] = [X(x) - sx * beat, Y(y) - sy * beat];
      beam(ctx, () => { ctx.moveTo(cx + sx * 8, cy); ctx.lineTo(cx, cy); ctx.lineTo(cx, cy + sy * 8); }, "#ff4a70", 1.5);
    }
  } else if (aura === "weak") {
    drift(4, 900, (x, t) => {
      const [cx, cy] = [X(x), Y(1 + t * 11)];
      beam(ctx, () => { ctx.moveTo(cx, cy - 6); ctx.lineTo(cx, cy); ctx.moveTo(cx - 3.4, cy - 3); ctx.lineTo(cx, cy + 0.6); ctx.lineTo(cx + 3.4, cy - 3); }, "#6aa8f0", 1.3, fade(t));
    });
  } else if (aura === "web") {
    for (let i = 0; i < 4; i += 1) {
      const angle = (i * Math.PI) / 4;
      beam(ctx, () => { ctx.moveTo(X(8 - Math.cos(angle) * 9), Y(8 - Math.sin(angle) * 9)); ctx.lineTo(X(8 + Math.cos(angle) * 9), Y(8 + Math.sin(angle) * 9)); }, "#b8bcd0", 0.8, 0.8);
    }
    for (const radius of [3, 5.5, 8]) {
      beam(ctx, () => { for (let i = 0; i <= 8; i += 1) ctx.lineTo(X(8 + Math.cos((i * Math.PI) / 4) * radius), Y(8 + Math.sin((i * Math.PI) / 4) * radius)); }, "#b8bcd0", 0.7, 0.75);
    }
  }
  ctx.restore();
}
