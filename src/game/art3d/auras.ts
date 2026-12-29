import { GLORY, WINGS_FROM, gloryTier } from "../adventure/grades";
import { SHINE } from "../art/wonders";
import type { GiftKind } from "../battle/arts";
import type { Buff } from "../battle/state";
import type { Magic } from "./magic";

/**
 * The light a blessing leaves on whoever wears it, and the moment it comes over them. Every blessing has its own colour,
 * its own sign on the ground and its own movement, so that one look at a friend tells what is on them.
 */
export interface Folk { x: number; z: number; auras: ReadonlySet<Buff>; /** How far the weapon in hand is forged. */ shine?: number; /** What the grades of the dungeons come to, and where it looks. */ glory?: number; face?: number; /** The colour of the great state of the calling. */ tint?: string; /** Fights with the shield in both hands. */ bash?: boolean }
const FORCE = "#ff8a3c", GUARD = "#6ab4ff", LIFE = "#5ae08a", GOLD = "#ffd45a";
const TAU = Math.PI * 2;
type Dot = readonly [x: number, y: number];
const line = (dots: readonly Dot[], n = 6): Dot[] => dots.slice(1).flatMap(([x, y], i) => Array.from({ length: n }, (_, k): Dot => { const t = k / n; return [dots[i][0] + (x - dots[i][0]) * t, dots[i][1] + (y - dots[i][1]) * t]; }));
/** Signs that rise over the head: a sword, a shield, a cross. */
const SWORD = [...line([[0, -0.5], [0, 0.55]], 12), ...line([[-0.24, -0.2], [0.24, -0.2]], 7)];
const SHIELD = line([[0, 0.5], [0.42, 0.4], [0.4, 0], [0, -0.45], [-0.4, 0], [-0.42, 0.4], [0, 0.5]], 5);
const CROSS = [...line([[0, -0.42], [0, 0.42]], 10), ...line([[-0.36, 0.1], [0.36, 0.1]], 9)];

/** A blessing comes down on somebody. */
export function boon(m: Magic, who: { x: number; z: number }, gifts: readonly GiftKind[], heal: boolean): void {
  const { shapes } = m;
  const { x, z } = who;
  const sign = (dots: readonly Dot[], tint: string, wait: number) => { for (const [dx, dy] of dots) shapes.after(wait, () => m.spray({ look: "glow", n: 1, at: [who.x + dx * 0.9, 2 + dy * 0.8, who.z], up: 0.35, life: 0.75, size: 0.24, to: 0.7, color: "#ffffff", color2: tint })); };
  const fall = (tint: string, wait: number) => shapes.after(wait, () => {
    shapes.beam(who.x, who.z, 1.5, 6, tint, 0.75, 1.1);
    shapes.ring(who.x, who.z, 1.5, tint, 0.5, 1.5);
    m.light(who.x, who.z, 4, tint, 600, 1);
    m.spray({ look: "streak", n: 22, at: [who.x, 0.1, who.z], wide: 0.75, rim: true, up: 3, life: 0.6, size: 0.45, aim: true, color: "#ffffff", color2: tint });
  });
  let wait = 0;
  const show = (tint: string, dots: readonly Dot[], mark: "sun" | "runes" | "circle" | "flowers") => { fall(tint, wait); sign(dots, tint, wait + 0.12); shapes.after(wait, () => shapes.mark(mark, who.x, who.z, 1.35, tint, 1, { spin: 2.4, follow: who, power: 1.2 })); wait += 0.22; };
  if (gifts.includes("might") || gifts.includes("bless")) show(FORCE, SWORD, "sun");
  if (gifts.includes("aegis") || gifts.includes("ward")) show(GUARD, SHIELD, "runes");
  if (gifts.includes("flow") || gifts.includes("regen")) show(LIFE, CROSS, "flowers");
  if (gifts.includes("cleanse")) { m.spray({ look: "bubble", n: 26, at: [x, 0.2, z], wide: 0.6, up: 2, swirl: 5, life: 0.9, size: 0.26, color: "#ffffff", color2: "#7ff0c0" }); shapes.ring(x, z, 1.3, "#7ff0c0", 0.5, 1.2); }
  if (heal && wait === 0) {
    shapes.beam(x, z, 1.1, 4.2, "#bfffd0", 0.55, 0.9);
    shapes.ring(x, z, 1.2, LIFE, 0.45, 1.2);
    m.light(x, z, 3, LIFE, 450, 0.8);
    m.spray({ look: "cross", n: 14, at: [x, 0.3, z], wide: 0.6, up: 1.9, life: 0.9, size: 0.3, color: "#ffffff", color2: LIFE });
  }
}

/** What goes on around somebody for as long as it lasts. `key` tells people apart. */
export function worn(m: Magic, key: string, who: Folk, now: number, dt: number): void {
  const { auras, shine = 0 } = who;
  const tier = gloryTier(who.glory ?? 0);
  if (auras.size === 0 && shine < 4 && tier === 0) return;
  const { shapes } = m;
  const some = (n: number, s: Omit<Parameters<Magic["spray"]>[0], "n">) => { const owed = n * dt; const many = Math.floor(owed) + (Math.random() < owed % 1 ? 1 : 0); if (many > 0) m.spray({ ...s, n: many }); };
  const at: [number, number, number] = [who.x, 0.05, who.z];
  // A sign turning under the feet: each one a little larger than the one inside it. It is drawn again before it fades.
  const ground = (id: string, mark: "sun" | "runes" | "circle" | "flowers", r: number, tint: string, spin: number) => { if (m.every(`${key}${id}`, 2.1, now)) shapes.mark(mark, who.x, who.z, r, tint, 3, { spin, follow: who, power: 0.62, from: 0.9 }); };
  if (shine >= 4) some((shine - 3) * 2.4, { look: "star", at: [who.x + 0.35, 0.55, who.z + 0.2], wide: 0.3, up: 0.7, life: 0.8, size: 0.1 + shine * 0.012, spin: 2, color: "#ffffff", color2: SHINE[Math.min(8, shine)] });
  if (shine >= 7) m.light(who.x, who.z, 2, SHINE[Math.min(8, shine)], 90, 0.35);
  if (tier > 0) {
    const { color } = GLORY[tier - 1];
    ground("glory", "circle", 0.62 + tier * 0.05, color, 0.4);
    some(3 + tier * 2, { look: "glow", at, wide: 0.45, rim: true, up: 0.8, life: 1.1, size: 0.13, color: "#ffffff", color2: color });
    if (tier >= 2) m.light(who.x, who.z, 1.8 + tier * 0.2, color, 90, 0.3);
    const id = `${key}wings${tier}`;
    if (tier >= WINGS_FROM && !m.domes.has(id)) { m.domes.add(id); shapes.wings(who, color, 1.35 + tier * 0.1, () => m.domes.has(id)); }
  }
  /** Lights that go round the body. */
  const round = (n: number, r: number, y: number, speed: number, tint: string, size: number) => { for (let i = 0; i < n; i += 1) { const a = (now / 1000) * speed + (i / n) * TAU; m.spray({ look: "glow", n: 1, at: [who.x + Math.sin(a) * r, y + Math.sin(a * 2) * 0.12, who.z + Math.cos(a) * r], life: 0.26, size, to: 0.2, color: "#ffffff", color2: tint }); } };
  if (auras.has("might")) { ground("might", "sun", 0.98, FORCE, 0.9); some(9, { look: "ember", at, wide: 0.5, rim: true, up: 1.5, swirl: 1.6, life: 1, size: 0.1, color: "#ffe0a0", color2: FORCE }); round(1, 0.52, 1.05, 3.4, FORCE, 0.34); }
  if (auras.has("aegis")) { ground("aegis", "runes", 0.8, GUARD, -0.8); round(2, 0.62, 0.7, -2.4, GUARD, 0.36); }
  if (auras.has("flow")) { ground("flow", "flowers", 0.62, LIFE, 0.5); some(4, { look: "cross", at, wide: 0.42, up: 0.9, life: 1.2, size: 0.17, color: "#e8ffe8", color2: LIFE }); }
  for (const [buff, tint] of [["shield", "#8fb4ff"], ["reflect", "#c39bff"]] as const) if (auras.has(buff) && !m.domes.has(`${key}${buff}`)) { m.domes.add(`${key}${buff}`); shapes.dome(who, 0.95, tint, 60, () => m.domes.has(`${key}${buff}`)); }
  if (auras.has("rage")) { some(34, { look: "flame", at, wide: 0.5, rim: true, up: 1.9, life: 0.5, size: 0.42, color: "#ffb05a", color2: "#d01c1c" }); m.light(who.x, who.z, 2.4, "#ff5a3c", 90, 0.5); }
  if (auras.has("haste")) some(26, { look: "streak", at: [who.x, 0.2, who.z], wide: 0.55, tall: 0.9, up: 1.4, swirl: 9, life: 0.35, size: 0.4, aim: true, color: "#fff6c0", color2: "#ffd84a" });
  if (auras.has("undying")) { some(30, { look: "flame", at, wide: 0.7, rim: true, up: 2.6, swirl: 3, life: 0.6, size: 0.6, color: "#ffd24a", color2: "#ff5a1c" }); m.light(who.x, who.z, 3, "#ff8a3c", 90, 0.7); }
  // The great state: a column that roars, a sun under the feet and three lights that chase each other.
  if (auras.has("surge")) { const tint = who.tint ?? GOLD; ground("surge", "sun", 1.5, tint, 1.8); some(46, { look: "flame", at, wide: 0.75, rim: true, up: 3.4, swirl: 4, life: 0.7, size: 0.62, color: "#ffffff", color2: tint }); some(10, { look: "streak", at, wide: 0.9, rim: true, up: 5, life: 0.5, size: 0.5, aim: true, color: "#ffffff", color2: tint }); round(3, 0.95, 0.9, 5, tint, 0.42); m.light(who.x, who.z, 4, tint, 90, 0.9); }
  if (auras.has("veil")) { if (!m.domes.has(`${key}veil`)) { m.domes.add(`${key}veil`); shapes.dome(who, 0.8, "#5a9aff", 60, () => m.domes.has(`${key}veil`)); } round(2, 0.6, 0.55, 1.5, "#8fc4ff", 0.2); }
  if (auras.has("regen")) { ground("regen", "sun", 0.7, GOLD, 0.6); some(12, { look: "cross", at, wide: 0.5, up: 1.6, life: 0.8, size: 0.2, color: "#d8ffd8", color2: "#4ad070" }); }
}
