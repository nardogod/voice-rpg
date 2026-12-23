import { ART_SCALE, hash } from "./pixelArt";
import type { CombatEffects, DamageElement, BranchId } from "../types";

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

export function aurasOf(uid: string, active: boolean, effects: CombatEffects, branch: BranchId, now: number): Aura[] {
  const list = new Set<Aura>();
  const hit = hits.get(uid);
  if (hit && hit.until > now) list.add(hit.aura);
  if (active) {
    if (effects.burnTicks > 0) list.add("fire");
    if (effects.poisonTicks > 0) list.add("earth");
    if (effects.bleedTicks > 0) list.add("blood");
    if (effects.weakTicks > 0) list.add(branch === "elemental" ? "ice" : branch === "naturalist" ? "roots" : "weak");
    if (effects.snareTicks > 0) list.add("roots");
    if (effects.blindTicks > 0 || effects.dazeActions > 0) list.add("stun");
    if (effects.markTicks > 0) list.add("mark");
  }
  return [...list];
}

/** Paints one aura over a 16x16 art-pixel body whose top-left corner is at px, py. */
export function drawAura(ctx: CanvasRenderingContext2D, aura: Aura, px: number, py: number, now: number): void {
  const frame = Math.floor(now / 90);
  const dot = (x: number, y: number, color: string, w = 1, h = 1) => {
    ctx.fillStyle = color;
    ctx.fillRect(px + Math.round(x) * ART_SCALE, py + Math.round(y) * ART_SCALE, w * ART_SCALE, h * ART_SCALE);
  };
  /** Particles that rise or fall through the body, each on its own beat. */
  const drift = (count: number, life: number, paint: (x: number, t: number, i: number) => void) => {
    for (let i = 0; i < count; i += 1) {
      const age = now / life + i / count;
      paint(1 + hash(i, Math.floor(age), 41) * 13, age % 1, i);
    }
  };

  if (aura === "fire") {
    for (let i = 0; i < 6; i += 1) {
      const height = 3 + Math.floor(hash(i, frame, 11) * 5);
      const x = 1 + i * 2.4;
      dot(x, 15 - height, "#e8431f", 2, height);
      dot(x, 16 - height, "#ff9a2e", 2, Math.max(1, height - 2));
      dot(x + (i % 2), 14, "#ffe45c", 1, 2);
    }
    drift(4, 700, (x, t) => dot(x, 8 - t * 11, t < 0.5 ? "#ffcf5a" : "#e8431f"));
  } else if (aura === "ice") {
    ctx.globalAlpha = 0.3;
    dot(4, 2, "#8fe3ff", 8, 13);
    dot(2, 5, "#8fe3ff", 12, 10);
    ctx.globalAlpha = 1;
    for (const [x, h] of [[1, 5], [4, 3], [8, 4], [12, 6], [14, 3]]) {
      dot(x, 16 - h, "#5fc4ee", 2, h);
      dot(x, 16 - h, "#eaffff", 1, Math.max(1, h - 2));
    }
    const glint = frame % 14;
    if (glint < 4) dot(4 + glint * 2, 9 - glint, "#ffffff");
  } else if (aura === "energy") {
    for (let bolt = 0; bolt < 2; bolt += 1) {
      let x = 2 + hash(bolt, frame, 21) * 11;
      for (let y = 0; y < 16; y += 2) {
        dot(x, y, bolt ? "#c39bff" : "#fff6a8", 1, 2);
        x = Math.max(0, Math.min(15, x + Math.round(hash(bolt * 31 + y, frame, 22) * 4 - 2)));
      }
    }
  } else if (aura === "earth") {
    drift(6, 1000, (x, t, i) => {
      const size = i % 2 ? 2 : 1;
      dot(x, 14 - t * 15, "#3f7d1c", size + 1, size + 1);
      dot(x, 14 - t * 15, "#b5f04a", size, size);
    });
  } else if (aura === "holy") {
    ctx.globalAlpha = 0.22;
    dot(6, -6, "#fff0a8", 4, 21);
    dot(4, -2, "#fff0a8", 8, 17);
    dot(2, 4, "#fff0a8", 12, 11);
    ctx.globalAlpha = 1;
    drift(5, 900, (x, t) => {
      dot(x - 1, 14 - t * 16, "#ffd84a", 3, 1);
      dot(x, 13 - t * 16, "#fffbe0", 1, 3);
    });
  } else if (aura === "death") {
    drift(6, 1100, (x, t, i) => dot(x + Math.sin(t * 6 + i) * 2, 13 - t * 15, t < 0.5 ? "#8b3fc4" : "#4a1f6b", 2, 2));
    drift(3, 800, (x, t) => dot(x, 12 - t * 12, "#f07ad0"));
  } else if (aura === "blood") {
    drift(4, 800, (x, t) => dot(x, 6 + t * 9, "#d61f3a", 1, 2));
  } else if (aura === "roots") {
    for (let i = 0; i < 5; i += 1) {
      const height = 4 + ((i * 3) % 4);
      dot(i * 3.4, 16 - height, "#4a7a2c", 1, height);
      dot(i * 3.4 + 1, 17 - height, "#8a5a2c", 1, height - 1);
      dot(i * 3.4 - 1, 16 - height, "#8fd04a", 2, 1);
    }
  } else if (aura === "stun") {
    for (let i = 0; i < 3; i += 1) {
      const angle = now / 260 + (i * Math.PI * 2) / 3;
      const x = 7.5 + Math.cos(angle) * 6;
      const y = -1 + Math.sin(angle) * 2;
      dot(x - 1, y, "#ffd84a", 3, 1);
      dot(x, y - 1, "#fff6a8", 1, 3);
    }
  } else if (aura === "mark") {
    const beat = frame % 8 < 4 ? 0 : 1;
    for (const [x, y] of [[0, 0], [13, 0], [0, 13], [13, 13]]) {
      dot(x + (x ? beat : -beat), y + (y ? beat : -beat) + (y ? 2 : 0), "#ff5a7a", 3, 1);
      dot(x + (x ? beat + 2 : -beat), y + (y ? beat : -beat), "#ff5a7a", 1, 3);
    }
  } else if (aura === "weak") {
    drift(3, 900, (x, t) => {
      dot(x, 1 + t * 10, "#7db4e8", 1, 3);
      dot(x - 1, 3 + t * 10, "#7db4e8", 3, 1);
    });
  } else if (aura === "web") {
    for (let i = 0; i < 16; i += 1) {
      dot(i, i, "#e6e6f0");
      dot(15 - i, i, "#e6e6f0");
      if (i > 2 && i < 13) for (const edge of [3, 12]) dot(i, edge, "#b9b9cc");
      if (i > 2 && i < 13) for (const edge of [3, 12]) dot(edge, i, "#b9b9cc");
    }
  }
}
