import type { BranchId, CombatFxKind, ItemDef, SpellDef } from "./types";

export const COMBAT_FX_MS = 420;
export const LEVEL_UP_FX_MS = 1400;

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
    if (branch === "sniper") return "crit_arrow";
    if (branch === "hunter") return "snare_arrow";
    return "arrow";
  }
  if (weapon.weaponFamily === "club") return "blunt";
  return "slash";
}

export function spellFxKind(spell: SpellDef): CombatFxKind {
  if (spell.kind === "heal") return spell.id === "regrowth" ? "regen_sparkles" : "heal_sparkles";
  if (spell.kind === "shield" || spell.effect === "shield_slam") return "shield_wave";
  if (spell.effect === "bleed") return "bleed_slash";
  if (spell.effect === "poison" || spell.id === "thorn_lash") return "poison_bubbles";
  if (spell.effect === "blind") return "sigil";
  if (spell.effect === "precision" || spell.id === "aimed_shot") return "crit_arrow";
  if (spell.effect === "snare") return "snare_arrow";
  if (spell.effect === "double_shot") return "arrow";
  if (spell.id === "fireball") return "fire_burst";
  if (spell.id === "energy_beam") return "lightning";
  if (spell.id === "heavy_strike") return "slash";
  return "slash";
}

function tileCenter(x: number, y: number, tile: number): { cx: number; cy: number } {
  return { cx: x * tile + tile / 2, cy: y * tile + tile / 2 };
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function drawJaggedBolt(
  ctx: CanvasRenderingContext2D,
  from: { cx: number; cy: number },
  to: { cx: number; cy: number },
  p: number,
  color: string,
  core: string,
) {
  const t = Math.min(1, p / 0.58);
  const x = lerp(from.cx, to.cx, t);
  const y = lerp(from.cy, to.cy, t);
  const mx = (from.cx + x) / 2 + Math.sin(p * 28) * 5;
  const my = (from.cy + y) / 2 + Math.cos(p * 22) * 5;
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(from.cx, from.cy);
  ctx.lineTo(mx, my);
  ctx.lineTo(x, y);
  ctx.stroke();
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(x, y, 3.5, 0, Math.PI * 2);
  ctx.fill();
}

function drawFlameBolt(
  ctx: CanvasRenderingContext2D,
  from: { cx: number; cy: number },
  to: { cx: number; cy: number },
  p: number,
) {
  const t = Math.min(1, p / 0.6);
  const x = lerp(from.cx, to.cx, t);
  const y = lerp(from.cy, to.cy, t);
  const angle = Math.atan2(to.cy - from.cy, to.cx - from.cx);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = "#fb923c";
  ctx.beginPath();
  ctx.moveTo(8, 0);
  ctx.quadraticCurveTo(0, -6, -8, 0);
  ctx.quadraticCurveTo(0, 6, 8, 0);
  ctx.fill();
  ctx.fillStyle = "#fef3c7";
  ctx.beginPath();
  ctx.arc(1, 0, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawOrb(
  ctx: CanvasRenderingContext2D,
  from: { cx: number; cy: number },
  to: { cx: number; cy: number },
  p: number,
  fill: string,
  rim: string,
) {
  const t = Math.min(1, p / 0.62);
  const x = lerp(from.cx, to.cx, t);
  const y = lerp(from.cy, to.cy, t);
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(x, y, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = rim;
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function drawShard(
  ctx: CanvasRenderingContext2D,
  from: { cx: number; cy: number },
  to: { cx: number; cy: number },
  p: number,
) {
  const t = Math.min(1, p / 0.58);
  const x = lerp(from.cx, to.cx, t);
  const y = lerp(from.cy, to.cy, t);
  const angle = Math.atan2(to.cy - from.cy, to.cx - from.cx);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = "#e0f2fe";
  ctx.strokeStyle = "#38bdf8";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(8, 0);
  ctx.lineTo(0, -4);
  ctx.lineTo(-7, 0);
  ctx.lineTo(0, 4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawBurst(
  ctx: CanvasRenderingContext2D,
  at: { cx: number; cy: number },
  p: number,
  color: string,
  sparks: number,
) {
  if (p < 0.42) return;
  const q = (p - 0.42) / 0.58;
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(at.cx, at.cy, 6 + q * 14, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < sparks; i++) {
    const angle = (i / sparks) * Math.PI * 2 + q;
    const r = 8 + q * 16;
    ctx.fillRect(at.cx + Math.cos(angle) * r, at.cy + Math.sin(angle) * r, 2, 2);
  }
}

function drawBubbles(ctx: CanvasRenderingContext2D, at: { cx: number; cy: number }, p: number) {
  if (p < 0.4) return;
  const q = (p - 0.4) / 0.6;
  ctx.strokeStyle = "#4ade80";
  ctx.fillStyle = "rgba(34,197,94,0.35)";
  for (let i = 0; i < 5; i++) {
    const angle = (i / 5) * Math.PI * 2;
    const r = 4 + q * 12;
    ctx.beginPath();
    ctx.arc(at.cx + Math.cos(angle) * r, at.cy + Math.sin(angle) * r - q * 6, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
}

function drawCrystals(ctx: CanvasRenderingContext2D, at: { cx: number; cy: number }, p: number) {
  if (p < 0.42) return;
  const q = (p - 0.42) / 0.58;
  ctx.strokeStyle = "#bae6fd";
  ctx.fillStyle = "#e0f2fe";
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2 + q;
    const r = 7 + q * 12;
    const x = at.cx + Math.cos(angle) * r;
    const y = at.cy + Math.sin(angle) * r;
    ctx.beginPath();
    ctx.moveTo(x, y - 3);
    ctx.lineTo(x + 2, y);
    ctx.lineTo(x, y + 3);
    ctx.lineTo(x - 2, y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
}

export function drawCombatFx(
  ctx: CanvasRenderingContext2D,
  fx: { kind: CombatFxKind; fromX: number; fromY: number; toX: number; toY: number; bornAt: number; durationMs: number },
  nowMs: number,
  tile: number,
): void {
  const p = Math.max(0, Math.min(1, (nowMs - fx.bornAt) / fx.durationMs));
  const from = tileCenter(fx.fromX, fx.fromY, tile);
  const to = tileCenter(fx.toX, fx.toY, tile);
  const aim = Math.atan2(to.cy - from.cy, to.cx - from.cx);
  ctx.save();
  ctx.globalAlpha = p < 0.8 ? 1 : 1 - (p - 0.8) / 0.2;

  switch (fx.kind) {
    case "energy_bolt":
      drawJaggedBolt(ctx, from, to, p, "#38bdf8", "#e0f2fe");
      drawBurst(ctx, to, p, "#7dd3fc", 6);
      break;
    case "fire_bolt":
    case "fire_burst":
      drawFlameBolt(ctx, from, to, p);
      drawBurst(ctx, to, p, "#ef4444", 7);
      break;
    case "death_bolt":
      drawOrb(ctx, from, to, p, "#1e1b4b", "#7c3aed");
      drawBurst(ctx, to, p, "#4c1d95", 5);
      break;
    case "earth_bolt":
      drawOrb(ctx, from, to, p, "#16a34a", "#bbf7d0");
      drawBubbles(ctx, to, p);
      break;
    case "poison_bubbles":
      drawOrb(ctx, from, to, p, "#22c55e", "#bbf7d0");
      drawBubbles(ctx, to, p);
      break;
    case "ice_bolt":
    case "frost":
      drawShard(ctx, from, to, p);
      drawCrystals(ctx, to, p);
      break;
    case "lightning": {
      ctx.strokeStyle = "#67e8f9";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(from.cx, from.cy);
      ctx.lineTo((from.cx + to.cx) / 2 + 7, (from.cy + to.cy) / 2 - 9);
      ctx.lineTo((from.cx + to.cx) / 2 - 5, (from.cy + to.cy) / 2 + 6);
      ctx.lineTo(to.cx, to.cy);
      ctx.stroke();
      drawBurst(ctx, to, p, "#22d3ee", 5);
      break;
    }
    case "arrow":
    case "crit_arrow":
    case "snare_arrow": {
      const t = Math.min(1, p / 0.52);
      const x = lerp(from.cx, to.cx, t);
      const y = lerp(from.cy, to.cy, t);
      const color = fx.kind === "crit_arrow" ? "#facc15" : fx.kind === "snare_arrow" ? "#84cc16" : "#e7e5e4";
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(aim);
      ctx.strokeStyle = color;
      ctx.fillStyle = color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-11, 0);
      ctx.lineTo(8, 0);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(8, 0);
      ctx.lineTo(3, -3);
      ctx.lineTo(3, 3);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-11, 0);
      ctx.lineTo(-15, -3);
      ctx.moveTo(-11, 0);
      ctx.lineTo(-15, 3);
      ctx.stroke();
      ctx.restore();
      if (fx.kind === "crit_arrow") drawBurst(ctx, to, p, "#facc15", 8);
      if (fx.kind === "snare_arrow") drawBurst(ctx, to, p, "#65a30d", 6);
      break;
    }
    case "slash":
    case "bleed_slash": {
      ctx.strokeStyle = fx.kind === "bleed_slash" ? "#dc2626" : "#e5e7eb";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(to.cx, to.cy, 12 + p * 6, aim - 0.9, aim + 0.9);
      ctx.stroke();
      if (fx.kind === "bleed_slash") {
        ctx.beginPath();
        ctx.arc(to.cx + 2, to.cy + 2, 8 + p * 5, aim + 2.1, aim + 3.7);
        ctx.stroke();
      }
      break;
    }
    case "blunt":
    case "shield_wave": {
      ctx.strokeStyle = fx.kind === "shield_wave" ? "#fbbf24" : "#d6d3d1";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(to.cx, to.cy, 8 + p * 16, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(to.cx, to.cy, 4 + p * 8, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }
    case "sigil": {
      ctx.strokeStyle = "#c084fc";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(to.cx, to.cy, 14, p * 2, p * 2 + Math.PI * 1.6);
      ctx.stroke();
      ctx.strokeStyle = "#facc15";
      ctx.beginPath();
      ctx.arc(to.cx, to.cy, 8 + p * 4, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 4; i++) {
        const angle = (i / 4) * Math.PI * 2 + p * 2;
        ctx.fillStyle = i % 2 === 0 ? "#c084fc" : "#facc15";
        ctx.fillRect(to.cx + Math.cos(angle) * 14 - 1, to.cy + Math.sin(angle) * 14 - 1, 3, 3);
      }
      break;
    }
    case "heal_sparkles":
    case "regen_sparkles": {
      ctx.fillStyle = fx.kind === "regen_sparkles" ? "#34d399" : "#fbbf24";
      for (let i = 0; i < 6; i++) {
        const x = to.cx - 8 + i * 3;
        const y = to.cy + 8 - p * 18 - (i % 2) * 4;
        ctx.fillRect(x, y, 2, 2);
      }
      break;
    }
    case "level_up": {
      const ring = 8 + p * 28;
      ctx.strokeStyle = "#fbbf24";
      ctx.lineWidth = 3;
      ctx.globalAlpha = (p < 0.8 ? 1 : 1 - (p - 0.8) / 0.2) * (1 - p * 0.35);
      ctx.beginPath();
      ctx.arc(to.cx, to.cy, ring, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = "#fde68a";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(to.cx, to.cy, ring * 0.62, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = "rgba(251, 191, 36, 0.18)";
      ctx.beginPath();
      ctx.arc(to.cx, to.cy, 10 + p * 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#fde68a";
      for (let i = 0; i < 10; i++) {
        const angle = (i / 10) * Math.PI * 2 + p * 1.4;
        const rise = p * 26 + (i % 3) * 3;
        const x = to.cx + Math.cos(angle) * (8 + p * 14);
        const y = to.cy + 8 - rise;
        ctx.fillRect(x, y, 2, 2);
      }
      ctx.font = "bold 11px monospace";
      ctx.textAlign = "center";
      ctx.fillStyle = "#fef3c7";
      ctx.strokeStyle = "#92400e";
      ctx.lineWidth = 3;
      const labelY = to.cy - 18 - p * 16;
      ctx.strokeText("LEVEL UP!", to.cx, labelY);
      ctx.fillText("LEVEL UP!", to.cx, labelY);
      break;
    }
  }
  ctx.restore();
}
