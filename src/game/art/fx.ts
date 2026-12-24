import { beam, glow, star } from "./glow";
import { hash } from "./pixelArt";
import type { BranchId, CombatFxKind, ItemDef, SpellDef } from "../types";

export const COMBAT_FX_MS = 540;
export const LEVEL_UP_FX_MS = 1900;

export function weaponFxKind(weapon: ItemDef | null, branch: BranchId): CombatFxKind {
  if (!weapon) return "blunt";
  if (weapon.weaponFamily === "wand") {
    if (weapon.element === "fire") return "fire_bolt";
    if (weapon.element === "death") return "death_bolt";
    return "energy_bolt";
  }
  if (weapon.weaponFamily === "rod") {
    if (weapon.element === "ice") return "ice_bolt";
    if (weapon.element === "death") return "death_bolt";
    return "earth_bolt";
  }
  if (weapon.weaponFamily === "bow") {
    if (branch === "hunter") return "snare_arrow";
    return "arrow";
  }
  if (weapon.weaponFamily === "club") return "blunt";
  return "slash";
}

export function spellFxKind(spell: SpellDef): CombatFxKind {
  if (spell.fx) return spell.fx;
  if (spell.kind === "light") return "heal_sparkles";
  if (spell.kind === "heal") return spell.id === "regrowth" ? "regen_sparkles" : "heal_sparkles";
  if (spell.kind === "shield" || spell.effect === "shield_slam") return "shield_wave";
  if (spell.effect === "bleed") return "bleed_slash";
  if (spell.effect === "poison" || spell.id === "thorn_lash") return "poison_bubbles";
  if (spell.effect === "blind") return "sigil";
  if (spell.effect === "precision") return "crit_arrow";
  if (spell.effect === "snare") return "snare_arrow";
  if (spell.effect === "double_shot") return "arrow";
  if (spell.id === "fireball") return "fire_burst";
  if (spell.id === "energy_beam") return "lightning";
  if (spell.id === "heavy_strike") return "slash";
  return "slash";
}

interface Fx { id?: number; kind: CombatFxKind; fromX: number; fromY: number; toX: number; toY: number; bornAt: number; durationMs: number }
interface Spot { cx: number; cy: number }

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const between = (p: number, start: number, end: number) => Math.max(0, Math.min(1, (p - start) / (end - start)));
const out = (t: number) => 1 - (1 - t) ** 3;

/** When a thrown thing arrives, as a share of the whole effect. */
const LANDS = 0.42;

/** Kinds that are cast: their colour lights a circle on the ground. */
const CAST: Partial<Record<CombatFxKind, string>> = {
  energy_bolt: "#7ab8ff", fire_bolt: "#ff8a3a", fire_burst: "#ff7a2a", death_bolt: "#b070ff", earth_bolt: "#8ad05a", poison_bubbles: "#7ade5a",
  ice_bolt: "#8fe0ff", frost: "#8fe0ff", lightning: "#a9b8ff", sigil: "#c890ff", heal_sparkles: "#ffe08a", regen_sparkles: "#8affb0", shield_wave: "#ffd070", level_up: "#ffd860",
};

/** A circle of runes lying on the ground: two rings that turn against each other and a star inside. */
function circle(ctx: CanvasRenderingContext2D, at: Spot, radius: number, color: string, turn: number, alpha: number): void {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.translate(at.cx, at.cy + 11);
  ctx.scale(1, 0.56);
  ctx.globalAlpha = alpha;
  glow(ctx, 0, 0, radius * 1.35, color, 0.55);
  beam(ctx, () => ctx.arc(0, 0, radius, 0, Math.PI * 2), color, 1.3, 0.95);
  beam(ctx, () => ctx.arc(0, 0, radius * 0.74, 0, Math.PI * 2), color, 0.8, 0.8);
  for (const flip of [0, Math.PI]) {
    beam(ctx, () => {
      for (let i = 0; i <= 3; i += 1) {
        const angle = turn + flip + (i * Math.PI * 2) / 3;
        ctx.lineTo(Math.cos(angle) * radius * 0.74, Math.sin(angle) * radius * 0.74);
      }
    }, color, 0.8, 0.8);
  }
  for (let i = 0; i < 10; i += 1) {
    const angle = -turn * 1.4 + (i * Math.PI) / 5;
    const tick = i % 2 ? 0.05 : 0.12;
    beam(ctx, () => ctx.arc(0, 0, radius * 0.87, angle, angle + tick), color, 2, 0.9);
  }
  ctx.restore();
}

/** Goes under everybody's feet, before the sprites. */
export function drawFloorFx(ctx: CanvasRenderingContext2D, fx: Fx, nowMs: number, tile: number): void {
  const color = CAST[fx.kind];
  const p = (nowMs - fx.bornAt) / fx.durationMs;
  if (!color || p < 0 || p > 1) return;
  const from = { cx: fx.fromX * tile + tile / 2, cy: fx.fromY * tile + tile / 2 };
  const to = { cx: fx.toX * tile + tile / 2, cy: fx.toY * tile + tile / 2 };
  const own = fx.fromX === fx.toX && fx.fromY === fx.toY;
  const big = fx.kind === "level_up";
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  const fade = Math.min(between(p, 0, 0.12), 1 - between(p, 0.72, 1));
  circle(ctx, from, (big ? 30 : own ? 22 : 17) * out(between(p, 0, 0.3)), color, p * (big ? 5 : 2.4), fade * (own ? 1 : 0.75));
  // The mark that a heavy spell leaves where it lands.
  if (!own && p > LANDS) {
    const q = between(p, LANDS, 1);
    ctx.globalAlpha = (1 - q) * 0.9;
    glow(ctx, to.cx, to.cy + 11, 16 + q * 26, color, 0.8, 0.5);
  }
  ctx.restore();
}

/** Sparks that fly out of a blow, slow down and fall. */
function sparks(ctx: CanvasRenderingContext2D, at: Spot, q: number, colors: string[], count: number, seed: number, reach = 26, drop = 14): void {
  if (q <= 0 || q >= 1) return;
  for (let i = 0; i < count; i += 1) {
    const angle = hash(i, seed, 51) * Math.PI * 2;
    const far = reach * (0.45 + hash(i, seed, 52) * 0.75);
    const spot = (t: number) => ({ x: at.cx + Math.cos(angle) * far * out(t), y: at.cy + Math.sin(angle) * far * 0.8 * out(t) + drop * t * t });
    const a = spot(q);
    const b = spot(Math.max(0, q - 0.13));
    beam(ctx, () => { ctx.moveTo(b.x, b.y); ctx.lineTo(a.x, a.y); }, colors[i % colors.length], 1.5 * (1 - q) + 0.4, 1 - q);
  }
}

/** The instant of the blow: a white flash, a star and a ring that opens on the ground. */
function impact(ctx: CanvasRenderingContext2D, at: Spot, q: number, color: string, size = 1): void {
  if (q <= 0 || q >= 1) return;
  glow(ctx, at.cx, at.cy, 30 * size * (0.6 + q * 0.6), color, (1 - q) * 0.9);
  if (q < 0.45) star(ctx, at.cx, at.cy, 34 * size * (1 - q), color, 1 - q * 2);
  const ring = 6 + out(q) * 24 * size;
  beam(ctx, () => ctx.ellipse(at.cx, at.cy + 4, ring, ring * 0.62, 0, 0, Math.PI * 2), color, 2.2 * (1 - q), (1 - q) * 0.8);
}

/** Something thrown, with the tail it leaves behind. Returns how far along the blow is. */
function thrown(ctx: CanvasRenderingContext2D, from: Spot, to: Spot, p: number, color: string, core: string, size: number, wave = 0): number {
  const t = between(p, 0, LANDS);
  const at = (k: number): [number, number] => {
    const bend = Math.sin(k * Math.PI * 2.5) * wave * Math.sin(k * Math.PI);
    const far = Math.hypot(to.cx - from.cx, to.cy - from.cy) || 1;
    return [lerp(from.cx, to.cx, k) - ((to.cy - from.cy) / far) * bend, lerp(from.cy, to.cy, k) + ((to.cx - from.cx) / far) * bend - Math.sin(k * Math.PI) * 5];
  };
  if (t < 1) {
    for (let i = 9; i >= 1; i -= 1) {
      const k = t - i * 0.05;
      if (k > 0) glow(ctx, ...at(k), size * (1.5 - i * 0.12), color, 0.5 - i * 0.045);
    }
    const [x, y] = at(t);
    glow(ctx, x, y, size * 2.6, color, 0.75);
    glow(ctx, x, y, size * 1.15, core, 1);
    glow(ctx, x, y, size * 0.7, "#ffffff", 1);
  }
  return between(p, LANDS * 0.94, 1);
}

function fork(ctx: CanvasRenderingContext2D, from: Spot, to: Spot, seed: number, color: string, width: number, alpha: number, rough = 9): void {
  const steps = Math.max(5, Math.round(Math.hypot(to.cx - from.cx, to.cy - from.cy) / 11));
  const points = Array.from({ length: steps + 1 }, (_, i) => {
    const loose = i === 0 || i === steps ? 0 : rough;
    return [lerp(from.cx, to.cx, i / steps) + (hash(i, seed, 61) - 0.5) * 2 * loose, lerp(from.cy, to.cy, i / steps) + (hash(i, seed, 62) - 0.5) * loose] as const;
  });
  beam(ctx, () => points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))), color, width, alpha);
  for (let i = 2; i < steps - 1; i += 2) {
    const [x, y] = points[i];
    beam(ctx, () => { ctx.moveTo(x, y); ctx.lineTo(x + (hash(i, seed, 63) - 0.5) * 26, y + 5 + hash(i, seed, 64) * 11); }, color, width * 0.45, alpha * 0.8);
  }
}

/** Solid shapes: drawn as matter, not as light. */
function solidly(ctx: CanvasRenderingContext2D, paint: () => void): void {
  ctx.globalCompositeOperation = "source-over";
  paint();
  ctx.globalCompositeOperation = "lighter";
}

/** Ice that breaks out of the ground around the target. */
function spikes(ctx: CanvasRenderingContext2D, at: Spot, q: number, seed: number): void {
  if (q <= 0) return;
  const grow = out(Math.min(1, q * 3.2));
  solidly(ctx, () => {
    ctx.globalAlpha = Math.min(1, (1 - q) * 2.4);
    for (let i = 0; i < 7; i += 1) {
      const x = at.cx - 15 + i * 5 + (hash(i, seed, 71) - 0.5) * 3;
      const base = at.cy + 13 + (i % 2) * 3;
      const tall = (i % 2 ? 13 : 20) * (0.7 + hash(i, seed, 72) * 0.6) * grow;
      const lean = (i - 3) * 1.7;
      for (const [side, tone] of [[-3.4, "#e9fbff"], [3.4, "#4fa9dc"]] as const) {
        ctx.fillStyle = tone;
        ctx.beginPath();
        ctx.moveTo(x, base);
        ctx.lineTo(x + side, base - tall * 0.18);
        ctx.lineTo(x + lean, base - tall);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  });
}

/** Fire is a pile of soft blobs that rise and cool down. */
function blaze(ctx: CanvasRenderingContext2D, at: Spot, q: number, seed: number, size: number): void {
  if (q <= 0) return;
  for (let i = 0; i < 16; i += 1) {
    const t = q * 1.25 - hash(i, seed, 81) * 0.25;
    if (t <= 0 || t >= 1) continue;
    const x = at.cx + (hash(i, seed, 82) - 0.5) * 26 * size * (0.6 + t * 0.6);
    const y = at.cy + 8 - t * 34 * size * (0.5 + hash(i, seed, 83));
    glow(ctx, x, y, (11 - t * 7) * size, t < 0.3 ? "#ffd866" : t < 0.6 ? "#ff8a2a" : "#d83a1a", (1 - t) * 0.85, 1.25);
  }
}

function crescent(ctx: CanvasRenderingContext2D, at: Spot, aim: number, p: number, color: string, flip: number): void {
  const swing = out(between(p, 0, 0.42));
  const fade = 1 - between(p, 0.38, 0.85);
  if (fade <= 0) return;
  const start = aim - 1.5 * flip;
  const end = start + 3 * flip * swing;
  // A blade of light: thick in the middle and sharp at both ends.
  const parts = 14;
  for (let i = 0; i < parts; i += 1) {
    const a = lerp(start, end, i / parts);
    const b = lerp(start, end, (i + 1.15) / parts);
    const width = Math.sin(((i + 0.5) / parts) * Math.PI) * 5.2 * (0.4 + fade * 0.6);
    beam(ctx, () => ctx.arc(at.cx, at.cy, 17, a, b, flip < 0), color, width, fade * (0.35 + (i / parts) * 0.65));
  }
}

function arrow(ctx: CanvasRenderingContext2D, from: Spot, to: Spot, p: number, aim: number, light: string): void {
  const t = between(p, 0, LANDS * 0.85);
  if (t >= 1) return;
  const x = lerp(from.cx, to.cx, t);
  const y = lerp(from.cy, to.cy, t) - Math.sin(t * Math.PI) * 6;
  beam(ctx, () => { ctx.moveTo(x - Math.cos(aim) * Math.min(38, t * 90), y - Math.sin(aim) * Math.min(38, t * 90)); ctx.lineTo(x, y); }, light, 1.6, 0.5);
  solidly(ctx, () => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(aim);
    ctx.fillStyle = "#6b4426";
    ctx.fillRect(-12, -0.9, 19, 1.8);
    ctx.fillStyle = "#c79a62";
    ctx.fillRect(-12, -0.9, 19, 0.7);
    ctx.fillStyle = "#eef3f8";
    ctx.beginPath(); ctx.moveTo(12, 0); ctx.lineTo(5, -3); ctx.lineTo(6.5, 0); ctx.fill();
    ctx.fillStyle = "#8f9bab";
    ctx.beginPath(); ctx.moveTo(12, 0); ctx.lineTo(5, 3); ctx.lineTo(6.5, 0); ctx.fill();
    ctx.fillStyle = light;
    for (const side of [-1, 1]) { ctx.beginPath(); ctx.moveTo(-7, 0); ctx.lineTo(-12, side * 3.2); ctx.lineTo(-14.5, side * 3); ctx.lineTo(-12, 0); ctx.fill(); }
    ctx.restore();
  });
}

function rising(ctx: CanvasRenderingContext2D, at: Spot, p: number, color: string, count: number, seed: number, tall: number, wide = 13): void {
  for (let i = 0; i < count; i += 1) {
    const t = p * 1.35 - hash(i, seed, 91) * 0.35;
    if (t <= 0 || t >= 1) continue;
    const angle = i * 2.4 + t * 3.2;
    const x = at.cx + Math.cos(angle) * wide * (0.6 + hash(i, seed, 92) * 0.5);
    const y = at.cy + 14 + Math.sin(angle) * 4 - t * tall * (0.6 + hash(i, seed, 93) * 0.6);
    if (i % 3 === 0) star(ctx, x, y, 8 * (1 - t * 0.5), color, Math.sin(t * Math.PI));
    else glow(ctx, x, y, 3.6, color, Math.sin(t * Math.PI));
  }
}

/** A column of light that stands on the ground. */
function pillar(ctx: CanvasRenderingContext2D, at: Spot, width: number, tall: number, color: string, alpha: number): void {
  if (alpha <= 0.01) return;
  const before = ctx.globalAlpha;
  const base = at.cy + 14;
  const fade = ctx.createLinearGradient(0, base - tall, 0, base);
  fade.addColorStop(0, `${color}00`);
  fade.addColorStop(0.6, `${color}70`);
  fade.addColorStop(1, `${color}c0`);
  ctx.fillStyle = fade;
  // Many thin slices: the edge of the column melts into the air.
  for (let i = 1; i <= 9; i += 1) {
    const share = i / 9;
    ctx.globalAlpha = before * alpha * 0.2;
    ctx.beginPath();
    ctx.ellipse(at.cx, base, width * share, width * share * 0.4, 0, 0, Math.PI);
    ctx.lineTo(at.cx - width * share * 0.8, base - tall);
    ctx.lineTo(at.cx + width * share * 0.8, base - tall);
    ctx.fill();
  }
  ctx.globalAlpha = before;
}

/** Everything that happens above the ground, painted after the light so that it shines. */
export function drawCombatFx(ctx: CanvasRenderingContext2D, fx: Fx, nowMs: number, tile: number): void {
  const p = Math.max(0, Math.min(1, (nowMs - fx.bornAt) / fx.durationMs));
  const from = { cx: fx.fromX * tile + tile / 2, cy: fx.fromY * tile + tile / 2 };
  const to = { cx: fx.toX * tile + tile / 2, cy: fx.toY * tile + tile / 2 };
  const aim = Math.atan2(to.cy - from.cy, to.cx - from.cx);
  const seed = Math.floor(fx.bornAt % 9973);
  const after = between(p, 0.3, 1);
  ctx.save();
  ctx.globalCompositeOperation = "lighter";

  switch (fx.kind) {
    case "energy_bolt": {
      const q = thrown(ctx, from, to, p, "#4a90ff", "#cfe6ff", 6, 7);
      impact(ctx, to, q, "#5aa4ff", 0.85);
      if (q > 0 && q < 0.7) for (let i = 0; i < 3; i += 1) {
        const angle = hash(i, seed + Math.floor(p * 14), 65) * Math.PI * 2;
        fork(ctx, to, { cx: to.cx + Math.cos(angle) * 22, cy: to.cy + Math.sin(angle) * 18 }, seed + i + Math.floor(p * 14), "#8ab8ff", 1.1, 1 - q, 5);
      }
      break;
    }
    case "fire_bolt":
    case "fire_burst": {
      const big = fx.kind === "fire_burst" ? 1.35 : 0.95;
      const q = thrown(ctx, from, to, p, "#ff6a1e", "#ffd866", 6.5 * big);
      impact(ctx, to, q, "#ff8a34", big);
      blaze(ctx, to, q, seed, big);
      sparks(ctx, to, q, ["#ffb04a", "#ff7a2a"], fx.kind === "fire_burst" ? 14 : 8, seed, 30 * big);
      break;
    }
    case "death_bolt": {
      const q = thrown(ctx, from, to, p, "#7a3ad8", "#e0a8ff", 6.5, 5);
      impact(ctx, to, q, "#9a4aff", 0.9);
      // Souls that leave the body in a spiral.
      for (let i = 0; i < 5; i += 1) {
        if (q <= 0) break;
        const angle = i * 1.26 + q * 5;
        glow(ctx, to.cx + Math.cos(angle) * (18 - q * 8), to.cy + 6 - q * 30 + Math.sin(angle) * 6, 5.5 * (1 - q * 0.6), i % 2 ? "#ff8ae0" : "#a86aff", 1 - q, 1.5);
      }
      break;
    }
    case "earth_bolt":
    case "poison_bubbles": {
      const q = thrown(ctx, from, to, p, "#4ab83a", "#d8ff9a", 5.5);
      impact(ctx, to, q, "#7ade5a", 0.8);
      solidly(ctx, () => {
        for (let i = 0; i < 9 && q > 0; i += 1) {
          const t = Math.min(1, q * 1.3 - hash(i, seed, 75) * 0.3);
          if (t <= 0 || t >= 1) continue;
          const x = to.cx + (hash(i, seed, 76) - 0.5) * 30;
          const y = to.cy + 12 - t * 30 * (0.5 + hash(i, seed, 77) * 0.7);
          const size = 2 + hash(i, seed, 78) * 3.4;
          ctx.globalAlpha = (1 - t) * 0.85;
          ctx.fillStyle = "#5fc83c";
          ctx.beginPath(); ctx.arc(x, y, size, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "#e6ffc0";
          ctx.beginPath(); ctx.arc(x - size * 0.35, y - size * 0.35, size * 0.32, 0, Math.PI * 2); ctx.fill();
        }
        ctx.globalAlpha = 1;
      });
      break;
    }
    case "ice_bolt":
    case "frost": {
      const q = thrown(ctx, from, to, p, "#5ac8ff", "#e6fbff", 5.5);
      impact(ctx, to, q, "#8fe0ff", 0.85);
      spikes(ctx, to, q, seed);
      sparks(ctx, to, q, ["#c8f2ff", "#7ad0ff"], 7, seed, 24, 20);
      break;
    }
    case "lightning": {
      const flick = Math.floor(p * 11);
      const alpha = p < 0.62 ? (flick % 3 === 2 ? 0.45 : 1) : 1 - between(p, 0.62, 0.9);
      const sky = { cx: to.cx + 14, cy: to.cy - 150 };
      fork(ctx, sky, to, seed + flick, "#8aa4ff", 2.6, alpha, 13);
      fork(ctx, from, to, seed + flick + 9, "#a9c0ff", 1.2, alpha * 0.7, 7);
      impact(ctx, to, between(p, 0.04, 0.9), "#9ab0ff", 1.2);
      sparks(ctx, to, between(p, 0.06, 1), ["#dfe8ff", "#8aa4ff"], 9, seed);
      break;
    }
    case "arrow":
    case "crit_arrow":
    case "snare_arrow": {
      const light = fx.kind === "crit_arrow" ? "#ffd040" : fx.kind === "snare_arrow" ? "#9ad84a" : "#f0ead8";
      arrow(ctx, from, to, p, aim, light);
      const q = between(p, LANDS * 0.85, 1);
      impact(ctx, to, q, light, fx.kind === "crit_arrow" ? 1.25 : 0.65);
      sparks(ctx, to, q, [light, "#ffffff"], fx.kind === "crit_arrow" ? 14 : 6, seed, 22);
      break;
    }
    case "slash":
    case "bleed_slash": {
      const blood = fx.kind === "bleed_slash";
      const flip = seed % 2 ? 1 : -1;
      const middle = { cx: to.cx - Math.cos(aim) * 5, cy: to.cy - Math.sin(aim) * 5 };
      crescent(ctx, middle, aim, p, blood ? "#ff4a4a" : "#a8d0ff", flip);
      if (blood) crescent(ctx, middle, aim + 0.5, between(p, 0.16, 1), "#ff6a5a", -flip);
      impact(ctx, to, between(p, 0.14, 0.8), blood ? "#ff5a4a" : "#ffe2a8", 0.7);
      sparks(ctx, to, between(p, 0.16, 1), blood ? ["#ff3a3a", "#ff8a6a"] : ["#ffe8b0", "#ffffff"], 9, seed, 24);
      break;
    }
    case "blunt": {
      impact(ctx, to, after, "#ffc46a", 1.05);
      sparks(ctx, to, after, ["#ffe0a0", "#ffffff"], 10, seed, 26);
      break;
    }
    case "shield_wave": {
      const q = out(p);
      for (const late of [0, 0.18]) {
        const t = between(p, late, 1);
        beam(ctx, () => ctx.ellipse(to.cx, to.cy + 6, 6 + out(t) * 26, (6 + out(t) * 26) * 0.66, 0, 0, Math.PI * 2), "#ffc850", 3.4 * (1 - t), 1 - t);
      }
      glow(ctx, to.cx, to.cy, 26 * q, "#ffd070", (1 - p) * 0.8);
      sparks(ctx, to, p, ["#ffe8a8", "#ffc040"], 9, seed, 30, 2);
      break;
    }
    case "sigil": {
      circle(ctx, { cx: to.cx, cy: to.cy - 11 }, 20 * out(between(p, 0, 0.3)), "#c078ff", p * 4, 1 - between(p, 0.6, 1));
      star(ctx, to.cx, to.cy, 30 * Math.sin(p * Math.PI), "#ffd850", Math.sin(p * Math.PI));
      break;
    }
    case "heal_sparkles":
    case "regen_sparkles": {
      const color = fx.kind === "regen_sparkles" ? "#5af08a" : "#ffd860";
      pillar(ctx, to, 15, 62, color, Math.sin(p * Math.PI) * 0.95);
      rising(ctx, to, p, color, 14, seed, 46);
      break;
    }
    case "level_up": {
      const swell = Math.min(1, p * 5) * (1 - between(p, 0.66, 1));
      pillar(ctx, to, 12 + 12 * out(Math.min(1, p * 3)), 170, "#ffd860", swell);
      for (const late of [0, 0.16, 0.32]) {
        const t = between(p, late, late + 0.5);
        if (t > 0 && t < 1) beam(ctx, () => ctx.ellipse(to.cx, to.cy + 12, 8 + out(t) * 52, (8 + out(t) * 52) * 0.5, 0, 0, Math.PI * 2), "#ffe08a", 3 * (1 - t), 1 - t);
      }
      rising(ctx, to, p, "#ffe690", 30, seed, 90, 22);
      break;
    }
  }
  ctx.restore();
}
