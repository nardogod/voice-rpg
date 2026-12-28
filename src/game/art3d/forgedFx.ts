import * as THREE from "three";
import type { Art } from "../battle/arts";
import type { DamageElement } from "../types";
import type { Magic } from "./magic";
import type { Spray } from "./sparks";

/**
 * The pictures of the spells that belong to one calling. They are put together from what the spell is made of, how it
 * reaches and what it does, so each of them has a look of its own without a drawing of its own.
 */
type Look = Spray["look"];
const MATTER: Record<DamageElement, { look: Look; more: Look; mark: Parameters<Magic["shapes"]["mark"]>[0]; light: string }> = {
  physical: { look: "streak", more: "shard", mark: "crack", light: "#ffffff" }, fire: { look: "flame", more: "ember", mark: "scorch", light: "#ffe07a" }, ice: { look: "snow", more: "shard", mark: "frost", light: "#ffffff" },
  energy: { look: "glow", more: "star", mark: "runes", light: "#ffffff" }, earth: { look: "leaf", more: "bubble", mark: "vines", light: "#eaffb0" }, holy: { look: "star", more: "feather", mark: "sun", light: "#ffffff" }, death: { look: "smoke", more: "wisp", mark: "eye", light: "#f0c8ff" },
};
const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const TAU = Math.PI * 2;
export const isForged = (art: Art): boolean => art.slot >= 9 && art.branch !== null;

export function castForged(m: Magic, art: Art, x: number, z: number, to: { x: number; y: number } | null, angle: number): void {
  const { shapes } = m;
  const { color, reach, fx } = art;
  const { look, more, mark, light } = MATTER[art.element];
  const me = m.hero;
  const [sx, sz] = [Math.sin(angle), Math.cos(angle)];
  const burst = (n: number, o: Partial<Spray>) => m.spray({ look, n, at: [x, 0.2, z], color: light, color2: color, life: 0.9, size: 0.5, ...o });
  m.quake(art.slot === 11 ? 0.3 : 0.18);
  m.light(x, z, 8, color, 1300, 1.6);
  shapes.mark("circle", x, z, 2.2, color, 1.3, { spin: -2, follow: me, power: 1.2 });
  switch (art.shape) {
    case "self":
      for (let i = 0; i < 5; i += 1) shapes.after(i * 0.08, () => shapes.ring(me.x, me.z, 2.6 - i * 0.45, i % 2 ? light : color, 0.5, 1.5, 0.2 + i * 0.35));
      shapes.beam(x, z, 2, 7, color, 0.9, 1.3);
      burst(60, { wide: 0.9, rim: true, up: 3, swirl: 6, spin: 3 });
      if (fx.vow) shapes.dome(me, 1.3, color, fx.vow, () => true);
      if (fx.rewind) for (let i = 0; i < 12; i += 1) shapes.after(i * 0.04, () => { const a = -(i / 12) * TAU; shapes.beam(me.x + Math.sin(a) * 1.8, me.z + Math.cos(a) * 1.8, 0.3, 1.6, light, 0.5, 1.4); });
      break;
    case "ally":
      shapes.mark("runes", x, z, 3, color, 2.2, { spin: 1.4, power: 1.5 });
      for (let i = 0; i < 6; i += 1) { const a = (i / 6) * TAU; shapes.after(i * 0.06, () => shapes.bolt(v3(x + Math.sin(a) * 2.4, 0.1, z + Math.cos(a) * 2.4), v3(x, 2.6, z), color, 0.5, 0.2, 0.3, 1.8)); }
      burst(70, { wide: 1.6, rim: true, up: 3.4, swirl: 5 });
      break;
    case "around":
      m.quake(0.7);
      shapes.mark(mark, x, z, reach * 1.1, color, 3, { from: 0.05, power: 1.4 });
      for (let i = 0; i < 5; i += 1) shapes.after(i * 0.09, () => shapes.ring(x, z, reach * (0.4 + i * 0.16), i % 2 ? light : color, 0.7, 1.8, 0.1 + i * 0.15));
      shapes.spikes(x, z, reach, 40, color, 1.6, { dark: art.element === "earth" || art.element === "physical", high: 1, delay: (far) => far * 0.06 });
      burst(120, { out: 7, up: 3, drag: 1.6, size: 0.7 });
      m.debris(x, z, 24, "#9a8468");
      break;
    case "line":
      for (const [i, tint] of (fx.dot && fx.slow ? ["#ff6a2c", "#ffe85c", "#6ad0ff"] : [color, light, color]).entries()) { const off = (i - 1) * 0.3; shapes.bolt(v3(x + sz * off, 0.9, z - sx * off), v3(x + sx * reach + sz * off, 0.7, z + sz * reach - sx * off), tint, 0.55, 0.5, 0.06, 2.2); }
      shapes.front(x, z, angle, reach, 0.5, color, 0.6, 2);
      for (let i = 1; i <= 12; i += 1) shapes.after(i * 0.022, () => { const [px, pz] = [x + (sx * reach * i) / 12, z + (sz * reach * i) / 12]; m.spray({ look: more, n: 8, at: [px, 0.7, pz], out: 2.4, up: 1.4, life: 0.7, size: 0.35, spin: 4, color: light, color2: color }); shapes.mark(mark, px, pz, 0.8, color, 1.4); });
      break;
    case "one": case "chain": case "rush":
      shapes.cut(x, 0.7, z, angle, 2.6, 2.6, color, 0.4, 2.6, 0.6);
      if (to) shapes.after(0.12, () => { shapes.beam(to.x, to.y, 0.9, 8, light, 0.5, 1.8); shapes.beam(to.x, to.y, 2, 8, color, 0.7, 1.1); shapes.ring(to.x, to.y, 2.2, color, 0.5, 1.7); m.spray({ look: more, n: 40, at: [to.x, 0.8, to.y], out: 5, up: 2.4, drag: 2, life: 0.8, size: 0.45, spin: 4, color: light, color2: color }); });
      break;
    default:
      shapes.beam(x, z, 1.4, 5, color, 0.6, 1.1);
      burst(30, { wide: 0.8, up: 2.6, swirl: 4 });
  }
}

/** Between the call and the fall, and the fall itself. */
export function fallForged(m: Magic, art: Art, x: number, z: number, ms: number): void {
  const s = ms / 1000;
  const { light } = MATTER[art.element];
  m.shapes.mark("runes", x, z, art.reach * 1.05, art.color, s + 0.5, { spin: art.fx.pull ? -5 : 2, power: 1.5 });
  for (let i = 0; i < 12; i += 1) { const a = (i / 12) * TAU; const [px, pz] = [x + Math.sin(a) * art.reach * 0.8, z + Math.cos(a) * art.reach * 0.8]; m.shapes.after((s * i) / 16, () => m.shapes.fly(v3(px + 2, 9, pz - 2), v3(px, 0.2, pz), s * 0.4, 0, (p) => m.spray({ look: "star", n: 2, at: [p.x, p.y, p.z], life: 0.4, size: 0.5, color: light, color2: art.color }))); }
}
export function landForged(m: Magic, art: Art, x: number, z: number): void {
  const { look, mark, light } = MATTER[art.element];
  m.quake(0.7);
  m.light(x, z, 10, art.color, 1200, 2);
  m.shapes.beam(x, z, art.reach * 1.3, 11, art.color, 1, 1.4);
  m.shapes.mark(mark, x, z, art.reach * 1.1, art.color, 3, { from: 0.05, power: 1.4 });
  for (let i = 0; i < 4; i += 1) m.shapes.after(i * 0.08, () => m.shapes.ring(x, z, art.reach * (0.5 + i * 0.2), i % 2 ? light : art.color, 0.6, 1.8));
  m.spray({ look, n: 110, at: [x, 0.4, z], out: art.fx.pull ? -5 : 7, up: 4, fall: 4, drag: 1.2, life: 1, size: 0.6, color: light, color2: art.color });
}

/** What stays on the ground, or walks. */
export function stayForged(m: Magic, art: Art, x: number, z: number, first: boolean, left: number, some: (n: number, s: Omit<Spray, "n">) => void, beat: (seconds: number, make: (px: number, pz: number) => void) => void, walker?: { x: number; z: number }): void {
  const { shapes } = m;
  const { reach, color, fx } = art;
  const { look, more, mark, light } = MATTER[art.element];
  const at: [number, number, number] = [x, 0.1, z];
  const follow = walker ?? (fx.follow ? m.hero : undefined);
  if (first) {
    m.quake(0.25);
    shapes.mark(mark, x, z, reach * 1.05, color, left, { spin: 0.4, power: 1.2, ...(follow ? { follow } : {}) });
    shapes.mark("circle", x, z, reach, light, left, { spin: fx.pull ? -3 : -0.5, ...(follow ? { follow } : {}) });
    if (fx.guard) shapes.dome(follow ?? { x, z }, reach, color, left, () => true);
  }
  if (fx.pull) { some(70, { look: "glow", at: [x, 0.7, z], wide: reach, rim: true, out: -4.5, swirl: 5, life: 0.7, size: 0.4, color: light, color2: color }); some(20, { look: "smoke", at: [x, 0.8, z], wide: 0.3, life: 0.4, size: 1.8, color: "#08040f", solid: true }); return; }
  if (fx.roam) { some(70, { look: "ember", at: [x, 0.9, z], wide: reach * 0.7, swirl: 9, up: 0.4, life: 0.5, size: 0.14, color: "#fff0a0", color2: color }); beat(0.18, (px, pz) => shapes.cut(px, 0.8, pz, Math.random() * 6, 0.6, 2, color, 0.2, 1.4)); return; }
  some(34, { look, at, wide: reach, up: 1.6, swirl: 1.4, life: 0.9, size: art.element === "death" ? 1.1 : 0.45, color: light, color2: color, ...(art.element === "death" ? { solid: true, color: "#1a1028" } : {}) });
  some(12, { look: more, at: [x, 0.6, z], wide: reach, rim: true, up: 1.2, life: 1, size: 0.34, spin: 3, color: light, color2: color });
  if (art.power >= 1) beat(0.16, (px, pz) => { shapes.fly(v3(px + 1.4, 7, pz - 1.4), v3(px, 0.1, pz), 0.3, 0, (p) => m.spray({ look: "flame", n: 2, at: [p.x, p.y, p.z], life: 0.35, size: 0.6, color: light, color2: color })); shapes.after(0.3, () => { shapes.ring(px, pz, 1.2, color, 0.35, 1.7); shapes.mark("scorch", px, pz, 0.8, "", 1.4, {}); }); });
  else if (art.power > 0) beat(0.22, (px, pz) => shapes.beam(px, pz, 0.4, 2.4, color, 0.35, 1));
}
