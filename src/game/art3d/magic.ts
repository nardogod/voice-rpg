import { gloryTier } from "../adventure/grades";
import { boon, worn, type Folk } from "./auras";
import * as THREE from "three";
import { ARTS, isGrand, type Art } from "../battle/arts";
import { artOfZone, battleOf, wallOf, type Battle } from "../battle/state";
import type { Happening } from "../battle/engine";
import type { DamageElement, GameState } from "../types";
import { HEAL_SLOT } from "../battle/arts";
import { castNew, fallNew, landNew, stayNew, strikeNew } from "./trails";
import { Shapes } from "./shapes";
import { Sparks, lensFor, seen, through, tone, type Spray } from "./sparks";
import { byColor } from "../battle/ascend";

/** First halves of trails that were made anew: their pictures are with the new ones. */
const CHANGED = new Set(["naturalist_01", "naturalist_11", "naturalist_21", "naturalist_31", "naturalist_12"]);

type Vec = { x: number; y: number };
const PALE: Record<DamageElement, [main: string, light: string, dark: string]> = {
  physical: ["#ffe2b8", "#ffffff", "#8a7a68"], fire: ["#ff7a1c", "#ffe27a", "#7a1c08"], ice: ["#7ad4ff", "#f0fcff", "#2a6aa8"], energy: ["#b48cff", "#fff6c0", "#4a3aa8"],
  earth: ["#8ade4a", "#e4ffa0", "#2a5a1c"], holy: ["#ffd45a", "#fffbe4", "#b07818"], death: ["#b45cf0", "#ffc8f4", "#3a1458"],
};
const HAND = 0.9;

/**
 * Turns what the engine tells into light. Every spell has a picture of its own: how it leaves the
 * hand, how it travels, how it lands and what it leaves on the ground.
 */
export class Magic {
  readonly sparks = new Sparks();
  readonly shapes = new Shapes();
  readonly group = new THREE.Group();
  /** The picture trembles by this much, in tiles. */
  shake = 0;
  /** Flashes of light for the map of light: they also brighten the night. */
  lights: { x: number; y: number; radius: number; color: string; until: number; from: number; power: number }[] = [];
  hero = { x: 0, z: 0 };
  /** Everybody in the picture and what is at work on them: "me", and the friends as `p` and their name in the room. */
  readonly folk = new Map<string, Folk>();
  readonly domes = new Set<string>();
  /** Where somebody is drawn right now, while walking between two tiles. */
  spotOf: (uid: string) => Vec | null = () => null;
  private now = 0;
  private walkers = new Map<number, { x: number; z: number }>();
  private beats = new Map<string, number>();

  constructor() { this.group.add(this.sparks.group, this.shapes.group); }

  spray(s: Spray): void { this.sparks.add(s); }
  light(x: number, y: number, radius: number, color: string, ms = 350, power = 1): void { this.lights.push({ x, y, radius, color: seen(color), from: this.now, until: this.now + ms, power }); }
  quake(much: number): void { this.shake = Math.min(0.5, Math.max(this.shake, much)); }
  /** True every so many seconds, for whatever keeps going. */
  every(key: string, seconds: number, now: number): boolean { if ((this.beats.get(key) ?? 0) > now) return false; this.beats.set(key, now + seconds * 1000); return true; }

  // ---------------------------------------------------------------- blows

  /** The mark every hit leaves, by what it is made of. `size` 1 to 3. */
  hit(x: number, z: number, element: DamageElement, size: number, color = PALE[element][0]): void {
    const [, light, dark] = PALE[element];
    const at: [number, number, number] = [x, 0.7, z];
    this.light(x, z, 2 + size * 1.2, color, 220 + size * 90, 0.8);
    this.spray({ look: "glow", n: 1, at, size: 1.5 * size, to: 1.7, life: 0.16, color: light });
    if (element === "physical") {
      this.spray({ look: "streak", n: 7 + size * 4, at, out: 5 + size, up: 1, jitter: 2, drag: 5, life: 0.26, size: 0.5, color: light, color2: color, aim: true });
      this.spray({ look: "ember", n: 5 * size, at, out: 2.6, up: 2.8, fall: 9, life: 0.5, size: 0.09, to: 0.7, color: "#ffd0a0", color2: "#c04a3a" });
    } else if (element === "fire") {
      this.spray({ look: "flame", n: 9 * size, at, wide: 0.25 * size, out: 1.6 * size, up: 1.6, drag: 3, life: 0.45, size: 0.62, color: "#ffd24a", color2: "#e01c04" });
      this.spray({ look: "ember", n: 9 * size, at, out: 3, up: 3.4, fall: 7, life: 0.8, size: 0.08, color: "#fff0a0", color2: "#ff5a1c" });
      this.spray({ look: "smoke", n: 3 * size, at, wide: 0.3, up: 1.2, life: 0.9, size: 0.9, to: 2, color: "#2a1c1c", solid: true, delay: 0.08 });
    } else if (element === "ice") {
      this.spray({ look: "shard", n: 9 * size, at, out: 3.4, up: 2.4, fall: 8, drag: 1, life: 0.55, size: 0.28, to: 0.6, spin: 9, color: "#ffffff", color2: "#5ac0ff" });
      this.spray({ look: "snow", n: 5 * size, at, wide: 0.4, out: 0.8, up: 0.5, life: 0.9, size: 0.24, spin: 2, color: "#e8faff" });
      this.spray({ look: "smoke", n: 3, at, wide: 0.3, out: 0.8, life: 0.7, size: 1, to: 1.8, color: "#a8e0ff" });
    } else if (element === "energy") {
      for (let i = 0; i < 2 + size; i += 1) { const a = Math.random() * 6.3; this.shapes.bolt(new THREE.Vector3(x, 0.7, z), new THREE.Vector3(x + Math.sin(a) * 1.1, 0.2 + Math.random(), z + Math.cos(a) * 1.1), color, 0.2, 0.09, 0.4); }
      this.spray({ look: "star", n: 5 * size, at, out: 3, drag: 4, life: 0.32, size: 0.42, spin: 4, color: "#ffffff", color2: color });
    } else if (element === "earth") {
      this.spray({ look: "drop", n: 7 * size, at, out: 2.6, up: 2.6, fall: 8, life: 0.55, size: 0.2, color: light, color2: color });
      this.spray({ look: "leaf", n: 4 * size, at, out: 2.2, up: 1.6, fall: 2.4, drag: 2, life: 0.8, size: 0.22, spin: 6, color: "#a4d85a", color2: "#3a7a2c", solid: true });
      this.spray({ look: "bubble", n: 3 * size, at, wide: 0.4, up: 1.1, life: 0.7, size: 0.2, to: 1.4, color });
    } else if (element === "holy") {
      this.spray({ look: "star", n: 7 * size, at, out: 2.4, up: 1, drag: 3, life: 0.45, size: 0.5, spin: 2, color: "#ffffff", color2: color });
      this.shapes.beam(x, z, 0.7 + size * 0.25, 2.2 + size, color, 0.35, 0.8);
      this.spray({ look: "streak", n: 5 * size, at, wide: 0.4, up: 3, life: 0.5, size: 0.5, aim: true, color: "#fff6d0" });
    } else {
      this.spray({ look: "wisp", n: 2 + size, at, wide: 0.3, out: 0.9, up: 1.6, life: 0.8, size: 0.6, to: 1.2, color: light, color2: color });
      this.spray({ look: "smoke", n: 4 * size, at, wide: 0.3, out: 1, up: 0.8, life: 0.7, size: 0.9, to: 1.6, color: dark, solid: true });
      this.spray({ look: "glow", n: 6 * size, at, out: 2.6, drag: 3, life: 0.4, size: 0.24, color });
    }
    if (size >= 2) { this.shapes.ring(x, z, 0.9 + size * 0.6, color, 0.42); this.quake(0.05 * size); }
  }

  /** What an area spell looks like the moment it goes off. */
  private blast(x: number, z: number, element: DamageElement, reach: number, color: string): void {
    const [, light] = PALE[element];
    this.shapes.ring(x, z, reach * 1.15, color, 0.55, 1.5);
    this.shapes.ring(x, z, reach * 0.75, light, 0.4, 0.9);
    this.light(x, z, reach + 2.5, color, 600, 1.2);
    this.spray({ look: "glow", n: 1, at: [x, 0.8, z], size: reach * 2.2, to: 1.3, life: 0.2, color: light });
    this.quake(0.1 + reach * 0.03);
  }

  // ---------------------------------------------------------------- what flies

  /** One shot. The engine decides when it hits; here it only has to get there in the same time. */
  private shot(from: Vec, to: Vec, ms: number, element: DamageElement, color: string, art?: Art): void {
    const [main, light, dark] = PALE[element];
    const [a, b] = [new THREE.Vector3(from.x, HAND, from.y), new THREE.Vector3(to.x, 0.75, to.y)];
    const far = a.distanceTo(b);
    const go = Math.max(0.06, ms / 1000);
    const trail = (look: Spray["look"], o: Partial<Spray>, rate = 60) => { let owed = 0; return (at: THREE.Vector3, dt: number) => { owed += dt * rate; const n = Math.floor(owed); owed -= n; if (n > 0) this.spray({ look, n, at: [at.x, at.y, at.z], life: 0.35, size: 0.3, color: light, color2: color, ...o }); }; };
    const head = (size: number, tint: string) => { const g = new THREE.Object3D(); return { g, each: (at: THREE.Vector3) => { this.spray({ look: "glow", n: 2, at: [at.x, at.y, at.z], life: 0.07, size, to: 0.8, color: tint }); } }; };
    this.light(from.x, from.y, 2.4, color, 200, 0.6);
    const name = art?.id ?? "";
    if (name === "naturalist_01" || name === "legend_draco" || name === "berserker_71") return;
    if (name === "guardian_00" || name.startsWith("assassin")) {
      // Something thrown: it spins and shines.
      const spin = trail("star", { size: 0.2, life: 0.18, color: "#ffffff" }, 40);
      let turn = 0;
      this.shapes.fly(a, b, go, 0.5, (at, _t, dt) => { turn += dt * 26; const r = name === "guardian_00" ? 0.5 : 0.26; this.shapes.cut(at.x, at.y, at.z, turn, r, 3.4, color, 0.12, 1.4); spin(at, dt); if (element === "earth") this.spray({ look: "drop", n: 1, at: [at.x, at.y, at.z], fall: 5, life: 0.4, size: 0.14, color }); });
      return;
    }
    if (element === "physical" || art?.branch === "hunter") { this.arrow(a, b, go, color, (art && isGrand(art)) ? 2.4 : art ? 1.25 : 1, art); return; }
    if (element === "energy" && art?.shape === "chain") {
      // Lightning is there at once; the wait before it only shows the jump.
      const early = Math.max(0, go - 0.1);
      this.shapes.after(early, () => { for (let i = 0; i < 3; i += 1) this.shapes.bolt(a, b, i ? "#b8a0ff" : color, 0.32, i ? 0.12 : 0.34, i ? 1.1 : 0.55); this.light((a.x + b.x) / 2, (a.z + b.z) / 2, 4, color, 250, 1); });
      return;
    }
    if (name === "naturalist_00" || name === "curse_01") {
      // A whip, a vine or a stolen thread of life: it stays between the two for a moment.
      const drain = name === "curse_01";
      const n = Math.round(far * 5);
      for (let i = 0; i <= n; i += 1) this.shapes.after((go * i) / n, () => { const t = i / n; const w = Math.sin(t * Math.PI * 3) * 0.28 * Math.sin(t * Math.PI); const at: [number, number, number] = [a.x + (b.x - a.x) * t + w, a.y + (b.y - a.y) * t + Math.abs(w), a.z + (b.z - a.z) * t + w * 0.6]; if (drain) this.spray({ look: "glow", n: 2, at, wide: 0.07, life: 0.5, size: 0.34, color: "#ffb0dc", color2: color, push: [(a.x - b.x) * 0.9, 0.3, (a.z - b.z) * 0.9] }); else this.spray({ look: "leaf", n: 2, at, wide: 0.08, life: 0.55, size: 0.3, spin: 3, color: "#a8e060", color2: "#2f6a24", solid: true }); if (!drain && i % 3 === 0) this.spray({ look: "shard", n: 1, at, life: 0.4, size: 0.22, spin: 4, color: "#e4ffa0" }); });
      if (drain) this.shapes.after(go, () => { for (let i = 0; i < 7; i += 1) this.shapes.fly(b, new THREE.Vector3(this.hero.x, HAND, this.hero.z), 0.35 + i * 0.05, 0.5 + Math.random(), (at) => this.spray({ look: "glow", n: 1, at: [at.x, at.y, at.z], life: 0.16, size: 0.32, color: "#ff8ac8", color2: color })); });
      return;
    }
    if (element === "fire") {
      const [flames, embers, smoke] = [trail("flame", { size: 0.95, wide: 0.12, life: 0.38, color: "#ffd24a", color2: "#e01c04" }, 90), trail("ember", { size: 0.08, jitter: 1.6, life: 0.5, fall: 3, color: "#ffe9a0", color2: main }, 40), trail("smoke", { size: 0.9, to: 2, life: 0.6, color: "#3a2420", solid: true, up: 0.4 }, 16)];
      const { g, each } = head(1.5, "#ffb03a");
      this.shapes.fly(a, b, go, 0.35, (at, _t, dt) => { each(at); flames(at, dt); embers(at, dt); smoke(at, dt); }, undefined, g);
    } else if (element === "ice") {
      const [cold, bits] = [trail("smoke", { size: 1, life: 0.5, to: 1.7, color: "#8ad8ff" }, 34), trail("snow", { size: 0.28, jitter: 0.8, life: 0.55, spin: 3, color: "#ffffff" }, 34)];
      const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.3).scale(0.75, 0.75, 2.1), new THREE.MeshLambertMaterial({ color: tone("#bff0ff"), emissive: tone("#4ab8ff"), emissiveIntensity: 0.9, flatShading: true }));
      this.shapes.fly(a, b, go, 0.1, (at, _t, dt) => { cold(at, dt); bits(at, dt); this.spray({ look: "glow", n: 1, at: [at.x, at.y, at.z], life: 0.07, size: 1.2, color: "#7ad4ff" }); }, () => (crystal.material as THREE.Material).dispose(), crystal);
    } else if (element === "holy") {
      const [stars, line] = [trail("star", { size: 0.5, life: 0.45, jitter: 0.5, spin: 2 }, 44), trail("glow", { size: 0.7, life: 0.3, to: 0.1 }, 90)];
      const { each } = head(1.35, "#ffe9a0");
      this.shapes.fly(a, b, go, 0.25, (at, _t, dt) => { each(at); stars(at, dt); line(at, dt); });
    } else if (element === "earth") {
      const [goo, mist] = [trail("bubble", { size: 0.32, jitter: 0.8, up: 0.4, life: 0.45 }, 38), trail("glow", { size: 0.75, life: 0.36, color, color2: dark }, 80)];
      const { each } = head(1.15, light);
      this.shapes.fly(a, b, go, 0.6, (at, _t, dt) => { each(at); goo(at, dt); mist(at, dt); });
    } else {
      const [ghost, dust] = [trail("smoke", { size: 1.1, life: 0.5, to: 1.6, color: dark, solid: true }, 40), trail("glow", { size: 0.45, life: 0.36, jitter: 0.6, color: light, color2: color }, 60)];
      let turn = 0;
      this.shapes.fly(a, b, go, 0.2, (at, _t, dt) => { turn += dt * 16; ghost(at, dt); dust(at, dt); this.spray({ look: "wisp", n: 1, at: [at.x, at.y, at.z], life: 0.07, size: 1.15, color: light }); for (const s of [0, Math.PI]) this.spray({ look: "glow", n: 1, at: [at.x + Math.cos(turn + s) * 0.24, at.y + Math.sin(turn + s) * 0.24, at.z], life: 0.22, size: 0.2, color }); });
    }
    if (art?.id === "curse_02") this.shapes.after(go, () => this.shapes.mark("eye", to.x, to.y, 0.9, color, 1.6, { spin: 1 }));
  }

  arrow(a: THREE.Vector3, b: THREE.Vector3, seconds: number, color: string, size: number, art?: Art): void {
    const g = new THREE.Group();
    const wood = new THREE.MeshLambertMaterial({ color: "#e8cfa0", emissive: tone(color), emissiveIntensity: art ? 0.5 : 0.1 });
    const stick = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.62), wood);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.2, 4).rotateX(Math.PI / 2).translate(0, 0, 0.38), wood);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.02, 0.16).translate(0, 0, -0.27), new THREE.MeshLambertMaterial({ color: art ? tone(color) : "#c8452f" }));
    g.add(stick, tip, tail);
    g.scale.setScalar(size);
    const fire = art?.element === "fire";
    let owed = 0;
    this.shapes.fly(a, b, seconds, (art && isGrand(art)) ? 0 : 0.25, (at, _t, dt) => {
      if (!art) return;
      owed += dt * 70;
      const n = Math.floor(owed); owed -= n;
      if (n <= 0) return;
      this.spray({ look: fire ? "flame" : "glow", n, at: [at.x, at.y, at.z], life: 0.28, size: 0.24 * size, color: "#ffffff", color2: color });
      if (isGrand(art)) this.spray({ look: "star", n, at: [at.x, at.y, at.z], jitter: 1.4, life: 0.4, size: 0.4, spin: 3, color: "#ffe9c0", color2: color });
    }, () => { wood.dispose(); (tail.material as THREE.Material).dispose(); }, g);
  }

  // ---------------------------------------------------------------- spells of the character

  /** The moment a spell leaves the hand. Everything that is not a shot or a landing is drawn here. */
  private cast(art: Art, x: number, z: number, to: Vec | null, angle: number): void {
    const { color, element, reach } = art;
    const grand = isGrand(art);
    const [main, light, dark] = PALE[element];
    const me = this.hero;
    const [fx, fz] = [Math.sin(angle), Math.cos(angle)];
    const at: [number, number, number] = [x, 0.1, z];
    // A ring of signs under whoever casts: larger the stronger the spell.
    if (element !== "physical" || grand) this.shapes.mark(grand ? "runes" : "circle", x, z, grand ? 1.7 : 0.85, color, grand ? 1.5 : 0.5, { spin: grand ? 1.6 : 3, follow: me, power: grand ? 1.3 : 0.9 });
    if (grand) { this.light(x, z, 5, color, 900, 1); this.spray({ look: "streak", n: 26, at, wide: 1.4, rim: true, up: 3.4, life: 0.7, size: 0.55, aim: true, color: light, color2: color }); this.quake(0.12); }
    const along = (n: number, each: (px: number, pz: number, t: number) => void, seconds: number) => { for (let i = 1; i <= n; i += 1) this.shapes.after((seconds * i) / n, () => each(x + (fx * reach * i) / n, z + (fz * reach * i) / n, i / n)); };
    const slash = (tint: string, r: number, span: number, o: { life?: number; y?: number; tilt?: number; back?: boolean; power?: number } = {}) => this.shapes.cut(x, o.y ?? 0.7, z, angle, r, span, tint, o.life ?? 0.3, o.power ?? 1.7, o.tilt ?? 0, o.back);
    const aura = (tint: string, looks: Spray["look"], n = 30) => { this.spray({ look: looks, n, at, wide: 0.7, rim: true, up: 2.2, swirl: 4, life: 0.8, size: 0.32, spin: 3, color: "#ffffff", color2: tint }); this.shapes.ring(x, z, 1.5, tint, 0.5, 1.4); this.light(x, z, 3.5, tint, 500, 0.9); };
    const pillar = (tint: string, wide = 1.6, high = 5) => { this.shapes.beam(x, z, wide, high, tint, 0.9, 1.2); this.light(x, z, 4.5, tint, 800, 1.1); };

    if ((art.slot > 3 && art.slot !== HEAL_SLOT) || CHANGED.has(art.id)) return castNew(this, art, x, z, to, angle);
    switch (art.id) {
      // Guardian: gold, stone and weight
      case "guardian_00": slash("#ffe08a", 1.5, 1.6, { tilt: 0.3, power: 1.5 }); break;
      case "guardian_01": slash("#fff6d0", 1.9, 1.8, { power: 2 }); if (to) this.shapes.after(0.08, () => this.shapes.beam(to.x, to.y, 1.1, 4.5, "#ffe9a0", 0.5, 1.2)); break;
      case "guardian_02": slash("#a8c8ff", 2.6, 2.9, { life: 0.36, power: 1.5 }); slash("#ffd45a", 2.2, 2.7, { life: 0.42, y: 0.45 }); this.dust(x, z, 8); break;
      case "guardian_10": this.blast(x, z, "physical", reach, color); this.shapes.mark("crack", x, z, reach, "#ffb05a", 1.4, { from: 0.1 }); this.shapes.spikes(x, z, reach, 16, "#8a6a48", 0.9, { dark: true, high: 0.7, delay: (far) => far * 0.05 }); this.debris(x, z, 22, "#9a8468"); break;
      case "guardian_11": this.shapes.front(x, z, angle, reach * 1.15, 1.5, "#ffe08a", 0.65, 2.2); this.shapes.front(x, z, angle, reach, 1.3, "#ffffff", 0.5, 1); along(7, (px, pz) => { this.shapes.beam(px, pz, 0.7, 2.4, "#fff0b0", 0.4); this.spray({ look: "star", n: 4, at: [px, 0.5, pz], wide: 0.7, up: 1.5, life: 0.5, size: 0.36, spin: 2, color: "#ffffff", color2: color }); }, 0.3); this.light(x + fx * 2, z + fz * 2, 5, color, 600); break;
      case "guardian_12": for (let i = 0; i < 4; i += 1) this.shapes.after(i * 0.09, () => this.shapes.ring(me.x, me.z, reach * (1 - i * 0.22), i % 2 ? "#ffe0a0" : color, 0.4, 1.3, 0.5)); this.spray({ look: "streak", n: 60, at: [x, 0.5, z], wide: reach, rim: true, out: -8, life: 0.42, size: 0.5, aim: true, color: "#ffe9c0", color2: color }); this.quake(0.1); break;
      case "guardian_20": aura("#8fb4ff", "star"); break;
      case "guardian_21": case "berserker_21": case "assassin_21": break;
      case "guardian_22": aura("#c39bff", "shard"); break;
      case "guardian_30": pillar("#bfe0ff", 2.2, 6); aura("#8fb4ff", "cross", 44); this.shapes.mark("sun", x, z, 2.3, "#a8ccff", 1.8, { spin: 0.6, follow: me }); break;
      case "guardian_31": break;
      case "guardian_32": this.blast(x, z, "physical", reach, "#ffb05a"); this.shapes.mark("crack", x, z, reach * 1.15, "#ff8a2c", 2.6, { from: 0.1, power: 1.4 }); this.shapes.mark("scorch", x, z, reach, "", 3, {}); this.shapes.spikes(x, z, reach, 40, "#7a5a3c", 1.5, { dark: true, high: 1.3, delay: (far) => far * 0.07 }); this.debris(x, z, 60, "#8a7458"); this.dust(x, z, 26, reach); this.quake(0.5); break;
      // Berserker: blood, iron and wind
      case "berserker_00": slash("#ff4a5e", 2, 2.2, { tilt: -0.6, power: 2.2 }); if (to) this.blood(to.x, to.y, 16); break;
      case "berserker_02": slash("#ff8a5a", 2.7, 2.8, { life: 0.34, power: 2.2 }); this.shapes.after(0.07, () => slash("#ffe0c8", 2.3, 2.4, { back: true, y: 0.5 })); this.dust(x, z, 8); break;
      case "berserker_01": slash("#ffffff", 2.4, 2.2, { power: 2.2, life: 0.34 }); along(11, (px, pz, t) => { this.shapes.cut(px - fx * 0.7, 0.65, pz - fz * 0.7, angle, 1.25 + t * 0.4, 1.9, t > 0.5 ? "#bfd4ea" : "#f4faff", 0.26, 2.1 - t * 0.7, 0.1); this.spray({ look: "streak", n: 3, at: [px, 0.6, pz], wide: 0.5, push: [fx * 6, 0.2, fz * 6], drag: 4, life: 0.25, size: 0.5, aim: true, color: "#ffffff", color2: "#9ab4d0" }); if (t > 0.15) this.shapes.mark("crack", px, pz, 0.45, "#c8d8ea", 0.9); }, 0.24); break;
      case "berserker_10": along(9, (px, pz, t) => { this.shapes.cut(px, 0.5, pz, angle + (t * 9) % 1 - 0.5, 1.1, 3, "#ff4a5e", 0.3, 1.8, 0.6); this.blood(px, pz, 5); this.shapes.mark("crack", px, pz, 0.7, "#a01828", 1.2); }, 0.28); break;
      case "berserker_11": for (let i = 0; i < 5; i += 1) this.shapes.after(i * 0.07, () => this.shapes.ring(me.x, me.z, reach * (0.6 + i * 0.15), i % 2 ? "#ffd48a" : color, 0.5, 1.5, 0.4 + i * 0.1)); this.dust(x, z, 30, reach); this.spray({ look: "streak", n: 50, at: [x, 0.8, z], out: 9, drag: 3, life: 0.45, size: 0.6, aim: true, color: "#fff0d0", color2: color }); this.quake(0.32); break;
      case "berserker_12": this.whirl(reach, color, 0.5); for (let i = 0; i < 8; i += 1) { const a = (i / 8) * 6.28; const [px, pz] = [x + Math.sin(a) * 1.15, z + Math.cos(a) * 1.15]; this.shapes.after(i * 0.025, () => { this.shapes.cut(px, 0.7, pz, a + 1.4, 0.75, 2.4, i % 2 ? "#ffffff" : "#ff8a6a", 0.3, 1.7, 0.15); this.spray({ look: "streak", n: 4, at: [px, 0.6, pz], push: [Math.sin(a) * 4, 0.6, Math.cos(a) * 4], drag: 4, life: 0.3, size: 0.5, aim: true, color: "#ffffff", color2: "#ff6a4a" }); }); } this.quake(0.12); break;
      case "berserker_20": this.blood(x, z, 34); this.spray({ look: "drop", n: 34, at: [x, 0.2, z], wide: 1, rim: true, up: 2.6, swirl: 5, life: 0.8, size: 0.2, color: "#ff6a7a", color2: "#a00c20" }); this.shapes.mark("runes", x, z, 1.4, "#ff2a3c", 1.3, { spin: -2, follow: me }); this.light(x, z, 4, color, 600); break;
      case "berserker_22": for (let i = 0; i < 3; i += 1) this.shapes.after(i * 0.08, () => this.shapes.ring(me.x, me.z, 1.5, color, 0.35, 1.5, 0.3 + i * 0.4)); aura(color, "streak", 40); break;
      case "berserker_30": this.spray({ look: "flame", n: 90, at, wide: 1.1, up: 3, swirl: 3, life: 0.9, size: 0.8, color: "#ffd24a", color2: "#d01c08" }); pillar("#ff5a2c", 2.4, 5); this.shapes.mark("crack", x, z, 2.2, "#ff4a1c", 1.8); this.quake(0.35); break;
      case "berserker_31": slash("#ff2a4a", 2.6, 2.6, { tilt: 1.1, life: 0.42, power: 2.8 }); if (to) { this.shapes.beam(to.x, to.y, 0.9, 5, "#ff2a3c", 0.45, 1.4); this.shapes.after(0.12, () => { this.blood(to.x, to.y, 46); this.shapes.mark("crack", to.x, to.y, 1.6, "#ff2a3c", 1.6); this.quake(0.35); }); } break;
      // Elemental
      case "elemental_10": this.spray({ look: "flame", n: 40, at: [x, 0.5, z], wide: 0.4, out: 2.4, up: 1.6, life: 0.5, size: 0.7, color: "#ffd24a", color2: "#e01c04" }); this.light(x, z, 4, "#ff8a2c", 350, 1); break;
      case "elemental_11": { const [p, q] = [new THREE.Vector3(x + fx * 0.4, HAND, z + fz * 0.4), new THREE.Vector3(x + fx * reach, 0.6, z + fz * reach)]; for (let i = 0; i < 5; i += 1) this.shapes.bolt(p, q, i > 2 ? "#b8a0ff" : "#ffe85c", 0.42, i ? 0.16 : 0.62, 0.25 + i * 0.3, i ? 1.4 : 2.2); along(8, (px, pz) => { this.hit(px, pz, "energy", 1, "#ffe85c"); }, 0.05); this.light(x + fx * 4, z + fz * 4, 8, "#ffe85c", 350, 1.6); this.quake(0.16); break; }
      case "elemental_21": this.shapes.bolt(new THREE.Vector3(x, 5, z), new THREE.Vector3(x, 0, z), color, 0.35, 0.4, 0.8, 2); this.hit(x, z, "energy", 2, color); break;
      case "elemental_22": this.blast(x, z, "ice", reach, "#8fe3ff"); this.shapes.mark("frost", x, z, reach * 1.1, "#a5ecff", 2.6, { from: 0.05, power: 1.2 }); this.shapes.spikes(x, z, reach, 34, "#a5ecff", 2.1, { high: 0.8, delay: (far) => far * 0.05 }); this.spray({ look: "snow", n: 40, at, wide: reach, up: 1.6, life: 1.2, size: 0.26, spin: 3, color: "#ffffff" }); break;
      case "elemental_32": this.shapes.front(x, z, angle, reach * 1.1, 1.7, "#dff6ff", 1, 2.6); this.shapes.front(x, z, angle, reach, 1.5, "#8fd8ff", 0.85, 2, 0.4); along(14, (px, pz, t) => { const w = t * reach * 0.42; this.spray({ look: "smoke", n: 10, at: [px, 0.4, pz], wide: w, up: 1.4, push: [fx * 4, 0, fz * 4], drag: 2, life: 0.9, size: 1.5, to: 1.7, color: "#eaf8ff", solid: true }); this.spray({ look: "shard", n: 8, at: [px, 0.5, pz], wide: w, up: 3, push: [fx * 3, 0, fz * 3], fall: 8, life: 0.8, size: 0.32, spin: 8, color: "#ffffff", color2: "#5ac0ff" }); this.shapes.spikes(px, pz, Math.max(0.5, w), 5 + Math.round(w * 3), "#c8f0ff", 1.9 - t * 0.6, { high: 1.1 + t * 0.5 }); }, 0.55); this.shapes.after(0.3, () => this.quake(0.45)); this.light(x + fx * 3.5, z + fz * 3.5, 8, "#bfeaff", 1100, 1.2); break;
      // Curse
      case "curse_11": this.shapes.mark("eye", x, z, reach, "#ff5a8c", 1.1, { spin: -1.4 }); this.spray({ look: "glow", n: 80, at: [x, 0.6, z], wide: reach, rim: true, out: -4.6, swirl: 2.4, life: 0.75, size: 0.36, color: "#ffb0c8", color2: "#c01858" }); this.shapes.ring(x, z, reach, "#ff5a8c", 0.6, 1.4); this.light(x, z, 5, color, 700); break;
      case "curse_20": this.shapes.mark("eye", x, z, reach * 1.05, "#8a6af0", 1.9, { spin: 0.7, power: 1.4 }); this.spray({ look: "smoke", n: 60, at: [x, 0.3, z], wide: reach, up: 0.8, swirl: 1.6, life: 1.3, size: 1.5, to: 1.6, color: "#1a0c30", solid: true }); this.spray({ look: "wisp", n: 14, at: [x, 0.5, z], wide: reach, up: 1.6, life: 1.2, size: 0.6, color: "#b8a0ff" }); this.shapes.ring(x, z, reach, color, 0.7, 1.8); break;
      case "curse_21": this.blood(x, z, 20); this.shapes.mark("runes", x, z, 1.5, "#ff3a5a", 1.5, { spin: -1.6, follow: me }); aura("#b01848", "wisp", 16); break;
      case "curse_22": case "curse_32": this.shapes.mark("runes", x, z, 1.6, "#8fb8ff", 1.5, { spin: 1.4 }); this.spray({ look: "wisp", n: 18, at, wide: 1.2, up: 2, life: 1.1, size: 0.7, color: "#c8dcff", color2: "#5a7ad8" }); pillar("#8fb8ff", 1.8, 4); break;
      case "curse_31": this.shapes.cut(x, 0.6, z, angle, reach, 2.3, "#cfd3ea", 0.55, 2.8, 0.15); this.shapes.cut(x, 0.35, z, angle, reach * 0.85, 2.2, "#8a5cf0", 0.65, 2); along(7, (px, pz, t) => { this.spray({ look: "smoke", n: 8, at: [px, 0.3, pz], wide: t * 2, up: 0.8, life: 0.9, size: 1.2, color: "#2a1440", solid: true }); this.spray({ look: "wisp", n: 2, at: [px, 0.5, pz], wide: t * 2, up: 2, life: 0.9, size: 0.6, color: "#d8c8ff" }); }, 0.3); this.quake(0.3); break;
      // Classic healer
      case "classic_01": { const [p, q] = [new THREE.Vector3(x + fx * 0.4, HAND, z + fz * 0.4), new THREE.Vector3(x + fx * reach, 0.7, z + fz * reach)]; this.shapes.bolt(p, q, "#ffd45a", 0.38, 0.55, 0.02, 1.9); this.shapes.bolt(p, q, "#ffffff", 0.3, 0.2, 0.02, 2.2); along(7, (px, pz) => this.spray({ look: "star", n: 5, at: [px, 0.8, pz], out: 1.4, life: 0.5, size: 0.36, spin: 2, color: "#ffffff", color2: color }), 0.12); this.light(x + fx * 3, z + fz * 3, 6, color, 400, 1.2); break; }
      case "classic_10": this.shapes.mark("sun", x, z, reach * 1.05, "#ffe08a", 1.3, { spin: 0.9 }); this.blast(x, z, "holy", reach, "#ffe08a"); this.spray({ look: "streak", n: 50, at, wide: reach, up: 3.6, life: 0.9, size: 0.6, aim: true, color: "#fffbe0", color2: "#ffc84a" }); break;
      case "classic_20": for (const side of [-1, 1]) for (let i = 0; i < 16; i += 1) this.shapes.after(i * 0.018, () => this.spray({ look: "feather", n: 2, at: [me.x + side * i * 0.1, 0.8 + Math.sin((i / 16) * 2.6) * 1.2, me.z + 0.1], up: 0.5, life: 0.8, size: 0.4, spin: 0.5, color: "#fff0b0", color2: "#ff6a1c" })); this.spray({ look: "flame", n: 34, at, wide: 0.7, up: 2.4, swirl: 3, life: 0.8, size: 0.5, color: "#ffd24a", color2: "#ff7a2c" }); this.light(x, z, 4.5, color, 800); break;
      case "classic_21": case "assassin_22x": aura("#ffe08a", "cross", 28); this.shapes.mark("sun", x, z, 1.5, "#ffe08a", 0.9, { spin: 1, follow: me }); break;
      case "classic_22": aura("#7ff0c0", "bubble", 34); this.shapes.ring(x, z, 2, "#c8ffe8", 0.6, 1.4); pillar("#a8ffe0", 1.4, 3.6); break;
      case "classic_30": pillar("#ffffff", 3, 8); pillar("#ffe9a0", 5, 8); this.shapes.mark("sun", x, z, 3, "#fff0b0", 2.2, { spin: 0.5, follow: me, power: 1.4 }); this.spray({ look: "feather", n: 34, at: [x, 3.6, z], wide: 2, up: -0.7, jitter: 0.7, life: 2, size: 0.4, spin: 2, to: 0.9, color: "#ffffff" }); this.spray({ look: "cross", n: 26, at, wide: 1.6, up: 2.2, life: 1.2, size: 0.32, color: "#fff6c0", color2: "#7be08a" }); break;
      case "classic_32": this.shapes.beam(x, z, reach * 1.6, 9, "#ffb03a", 1.1, 1.3); this.shapes.mark("sun", x, z, reach * 1.2, "#ffd45a", 2.4, { spin: 0.5, from: 0.05, power: 1.6 }); this.shapes.after(0.12, () => { this.blast(x, z, "holy", reach, "#ffb03a"); this.spray({ look: "flame", n: 70, at, wide: reach, up: 2.4, life: 0.8, size: 0.7, color: "#fffbe0", color2: "#ff9a1c" }); this.quake(0.45); }); break;
      // Naturalist
      case "naturalist_20": this.shapes.spikes(x, z, 0.8, 14, "#8a5a34", 0.8, { dark: true, high: 1.1, lean: 0.4 }); aura("#c8925a", "leaf", 20); break;
      case "naturalist_22": case "naturalist_32": this.shapes.mark("vines", x, z, 1.8, "#8ad05a", 1.6, { spin: 0.6 }); this.spray({ look: "leaf", n: 40, at, wide: 1.4, up: 2.4, swirl: 5, life: 1, size: 0.32, spin: 6, color: "#c8f08a", color2: "#3a7a2c", solid: true }); this.dust(x, z, 14, 1.4); break;
      case "naturalist_30": this.shapes.mark("flowers", x, z, reach * 1.1, "#ffa8c8", 3, { from: 0.05, power: 1.4 }); this.shapes.mark("vines", x, z, reach, "#8ae06a", 2.6, { from: 0.05 }); this.blast(x, z, "earth", reach, "#ff9ab8"); this.spray({ look: "petal", n: 130, at, wide: reach, up: 3, swirl: 1.8, fall: 1.4, life: 2, size: 0.34, spin: 5, to: 0.8, color: "#fff0f6", color2: "#ff7aa4" }); pillar("#c8ffa8", 3, 5); break;
      // Assassin
      case "assassin_00": slash("#a8f04a", 1.9, 1.9, { power: 2.2 }); if (to) { this.shapes.mark("pool", to.x, to.y, 0.8, "#8ade2a", 1.4, {}); this.spray({ look: "drop", n: 14, at: [to.x, 0.8, to.y], out: 2.4, up: 2.4, fall: 8, life: 0.6, size: 0.2, color: "#d8ff8a", color2: "#5aa01c" }); } break;
      case "assassin_01": if (to) { this.shapes.bolt(new THREE.Vector3(x, 0.8, z), new THREE.Vector3(x + (to.x - x) * 1.6, 0.7, z + (to.y - z) * 1.6), "#e8eeff", 0.2, 0.22, 0, 2.6); this.hit(to.x, to.y, "physical", 1, "#d9e0ee"); } break;
      case "assassin_02": for (let i = -3; i <= 3; i += 1) { const a = angle + i * 0.17; this.shot({ x, y: z }, { x: x + Math.sin(a) * reach, y: z + Math.cos(a) * reach }, 170, "physical", "#e8eef5", art); } break;
      case "assassin_11": this.whirl(reach, "#c8a0ff", 0.42); for (let i = 0; i < 8; i += 1) { const a = (i / 8) * 6.28; this.spray({ look: "shard", n: 2, at: [x + Math.sin(a), 0.6, z + Math.cos(a)], out: 0, push: [Math.sin(a) * 6, 0, Math.cos(a) * 6], drag: 4, life: 0.4, size: 0.3, spin: 8, color: "#f0e4ff" }); } break;
      case "assassin_20": case "hunter_20": this.dust(x, z, 16, 0.8); this.shapes.ring(x, z, 1.4, color, 0.35, 1.4); this.spray({ look: art.branch === "hunter" ? "feather" : "streak", n: 14, at: [x, 0.7, z], out: 2.4, up: 1, life: 0.6, size: 0.36, spin: 3, color: "#ffffff", color2: color }); break;
      case "assassin_22": this.spray({ look: "smoke", n: 40, at: [x, 0.3, z], wide: 0.8, out: 1.6, up: 1, drag: 2, life: 1.1, size: 1.5, to: 1.8, color: "#241638", solid: true }); this.spray({ look: "wisp", n: 6, at, wide: 0.6, up: 1.8, life: 0.8, size: 0.5, color: "#a890ff" }); break;
      case "assassin_31": slash("#ff4a5e", 2.3, 2.4, { tilt: 0.9, power: 2.6 }); this.shapes.after(0.09, () => slash("#ffffff", 2.3, 2.4, { tilt: -0.9, power: 2.4, back: true })); if (to) this.shapes.after(0.16, () => { this.blood(to.x, to.y, 40); this.shapes.beam(to.x, to.y, 0.6, 4, "#ff2a4a", 0.35, 1.4); this.quake(0.28); }); break;
      case "assassin_32": this.shapes.mark("runes", x, z, 2.4, "#ff5ac8", 1.4, { spin: 3 }); break;
      // Hunter
      case "hunter_02": for (const d of [-0.24, 0, 0.24]) this.shot({ x, y: z }, { x: x + Math.sin(angle + d) * reach, y: z + Math.cos(angle + d) * reach }, 230, "physical", color, art); break;
      case "hunter_10": this.shot({ x, y: z }, { x: x + fx * reach, y: z + fz * reach }, 220, "physical", "#dfe8ff", art); this.shapes.bolt(new THREE.Vector3(x, HAND, z), new THREE.Vector3(x + fx * reach, 0.75, z + fz * reach), "#dfe8ff", 0.32, 0.26, 0.02, 1.6); along(6, (px, pz) => this.shapes.ring(px, pz, 0.55, "#dfe8ff", 0.3, 1.4, 0.75), 0.18); break;
      case "hunter_31": pillar("#ffe27a", 2, 6); aura("#ffe27a", "feather", 40); this.shapes.mark("eye", x, z, 1.7, "#ffd45a", 1.6, { spin: 1, follow: me }); break;
      case "hunter_22": this.spray({ look: "feather", n: 26, at: [x, 1.4, z], wide: 0.8, up: 0.8, swirl: 4, life: 1, size: 0.34, spin: 3, color: "#ffe9b0", color2: "#c88a3c" }); break;
      case "hunter_30": this.spray({ look: "streak", n: 40, at: [x, HAND, z], wide: 1.6, rim: true, out: -5, life: 0.3, size: 0.5, aim: true, color: "#fff0d8", color2: color }); this.shapes.mark("eye", x, z, 1.8, color, 1, { spin: 2 }); if (to) this.shapes.mark("trap", to.x, to.y, 0.9, "#ff5a3c", 0.7, { spin: 2 }); this.quake(0.2); break;
      case "vita": pillar("#6fe08a", 1.5, 4); this.spray({ look: "cross", n: 14, at, wide: 0.6, up: 2, life: 0.9, size: 0.3, color: "#e8ffe8", color2: "#4ad070" }); this.spray({ look: "leaf", n: 10, at, wide: 0.7, up: 1.6, swirl: 5, life: 0.9, size: 0.2, spin: 4, color: "#a8ffb8", color2: "#3aa858" }); break;
      default:
        if (art.shape === "one" && reach <= 2) slash(color, 1.9, 2);
        else if (art.shape === "cone") this.shapes.front(x, z, angle, reach, 1.5, main, 0.6, 2);
        else if (art.shape === "around") { this.blast(x, z, element, reach, color); this.shapes.mark("circle", x, z, reach, dark, 0.7); }
        else if (art.shape === "self") aura(color, "star");
    }
  }

  /** What falls from the sky on an area: first the way down, timed to end when the engine lands it. */
  private falling(art: Art, x: number, z: number, ms: number): void {
    const s = ms / 1000;
    const { reach, color } = art;
    const drops = (n: number, make: (px: number, pz: number, at: number) => void) => { for (let i = 0; i < n; i += 1) { const a = Math.random() * 6.3; const r = Math.sqrt(Math.random()) * reach; make(x + Math.sin(a) * r, z + Math.cos(a) * r, (i / n) * s); } };
    if (art.slot > 3) return fallNew(this, art, x, z, ms);
    if (art.id === "elemental_30") {
      this.shapes.mark("runes", x, z, reach * 1.1, "#ff5a1c", s + 0.3, { spin: 1.2, power: 1.5 });
      this.shapes.warn("around", x, z, 0, reach, ms, "#ff8a2c");
      this.shapes.rock(x, z, 1.05, s, (px, py, pz) => { this.spray({ look: "flame", n: 5, at: [px, py, pz], wide: 0.6, tall: 0.6, push: [2, 3, -1], life: 0.6, size: 1.3, color: "#ffd24a", color2: "#e01c04" }); this.spray({ look: "smoke", n: 2, at: [px, py, pz], wide: 0.5, life: 1.2, size: 1.4, to: 2.2, color: "#2a1814", solid: true }); this.spray({ look: "ember", n: 2, at: [px, py, pz], jitter: 3, life: 0.9, size: 0.1, color: "#fff0a0", color2: "#ff5a1c" }); this.light(x, z, 4, "#ff8a3c", 80, 0.7); });
      return;
    }
    if (art.branch === "hunter") { this.shapes.mark("circle", x, z, reach, color, s + 0.4, { spin: 1 }); if (art.element === "fire") this.shot({ x: this.hero.x, y: this.hero.z }, { x, y: z }, ms, "fire", color, art); else drops(16, (px, pz, at) => this.shapes.after(at, () => this.arrow(new THREE.Vector3(px + 1.6, 7, pz - 1), new THREE.Vector3(px, 0.1, pz), 0.24, color, 1.2, art))); return; }
    if (art.element === "holy") { this.shapes.mark("sun", x, z, reach, color, s + 0.5, { spin: 1.4 }); drops(9, (px, pz, at) => this.shapes.after(at, () => this.shapes.beam(px, pz, 0.6, 7, "#fff0b0", 0.4))); return; }
    if (art.element === "ice") { this.shapes.mark("frost", x, z, reach, "#a8e4ff", s + 0.8); this.spray({ look: "snow", n: 60, at: [x, 3.4, z], wide: reach, up: -7, life: 0.5, size: 0.3, spin: 3, to: 0.9, color: "#ffffff" }); return; }
    if (art.id === "naturalist_10") { this.shapes.mark("vines", x, z, reach * 1.05, "#c8a05a", s + 1.6, { from: 0.05 }); return; }
    this.shapes.mark("runes", x, z, reach, color, s + 0.5, { spin: 2 });
  }

  private landing(art: Art, x: number, z: number): void {
    const { reach, color, element } = art;
    this.blast(x, z, element, reach, color);
    if (art.slot > 3) return landNew(this, art, x, z);
    const at: [number, number, number] = [x, 0.2, z];
    switch (art.id) {
      case "elemental_30":
        this.quake(0.5); this.light(x, z, 9, "#ff8a3c", 1300, 1.8);
        this.shapes.mark("scorch", x, z, reach * 1.2, "", 5, {}); this.shapes.mark("crack", x, z, reach * 1.05, "#ff5a1c", 3.6, { from: 0.1, power: 1.6 });
        this.spray({ look: "glow", n: 1, at: [x, 1, z], size: 9, to: 1.2, life: 0.32, color: "#fff0b0" });
        this.spray({ look: "flame", n: 120, at, wide: 0.6, out: 6, up: 3, drag: 3, life: 0.9, size: 1.3, color: "#ffd24a", color2: "#e01c04" });
        this.spray({ look: "ember", n: 90, at, out: 6, up: 6, fall: 8, life: 1.4, size: 0.12, color: "#fff0a0", color2: "#ff4a0c" });
        this.spray({ look: "smoke", n: 34, at, wide: reach * 0.6, out: 2, up: 1.6, life: 2, size: 1.9, to: 2, color: "#2a1c1a", solid: true, delay: 0.15 });
        this.debris(x, z, 40, "#4a2a20"); for (let i = 1; i < 4; i += 1) this.shapes.after(i * 0.07, () => this.shapes.ring(x, z, reach * (1 + i * 0.25), "#ff9a3c", 0.5, 1.4));
        break;
      case "elemental_12": this.shapes.spikes(x, z, reach, 26, "#bfeaff", 1.7, { high: 0.7 }); this.spray({ look: "smoke", n: 26, at, wide: reach, out: 1.4, up: 0.8, life: 1.1, size: 1.4, to: 1.7, color: "#eaf8ff", solid: true }); this.shapes.mark("frost", x, z, reach, "#d8f4ff", 2.4); break;
      case "guardian_31": this.shapes.beam(x, z, reach * 1.3, 10, "#ffe27a", 1, 1.8); this.shapes.beam(x, z, 1.4, 10, "#ffffff", 0.7, 2); this.shapes.mark("sun", x, z, reach * 1.15, "#ffd45a", 2, { spin: 0.6, from: 0.1, power: 1.5 }); this.spray({ look: "streak", n: 70, at, wide: reach, up: 5, life: 0.9, size: 0.8, aim: true, color: "#fffbe0", color2: "#ffc03a" }); this.debris(x, z, 26, "#d8c08a"); this.quake(0.5); break;
      case "classic_12": this.shapes.beam(x, z, reach * 1.2, 7, "#fff0b0", 0.7, 1.3); this.spray({ look: "star", n: 36, at, wide: reach, up: 2.4, life: 0.8, size: 0.44, spin: 2, color: "#ffffff", color2: "#ffe08a" }); break;
      case "curse_12": this.shapes.mark("web", x, z, reach, "#b8a8f0", 2.4, { spin: 0.3 }); for (let i = 0; i < 7; i += 1) { const a = (i / 7) * 6.28; this.shapes.bolt(new THREE.Vector3(x + Math.sin(a) * reach, 0.1, z + Math.cos(a) * reach), new THREE.Vector3(x, 1.4, z), "#a79bd6", 0.9, 0.12, 0.25, 1.2); } break;
      case "curse_30": this.spray({ look: "bubble", n: 60, at, wide: reach, up: 2.6, life: 0.9, size: 0.46, to: 1.6, color: "#ffb0f0", color2: "#8ade2a" }); this.spray({ look: "drop", n: 60, at, wide: reach * 0.7, out: 4, up: 4, fall: 9, life: 1, size: 0.26, color: "#e4ff8a", color2: "#d84ab8" }); this.shapes.mark("pool", x, z, reach * 1.1, "#9ade3a", 3, { power: 1.2 }); this.quake(0.45); break;
      case "naturalist_10": this.shapes.spikes(x, z, reach, 40, "#7a5230", 2, { dark: true, high: 1.3 }); this.debris(x, z, 22, "#6a4a2c"); this.dust(x, z, 16, reach); break;
      case "hunter_11": this.hit(x, z, "fire", 3, color); this.shapes.mark("scorch", x, z, reach, "", 2.6, {}); this.debris(x, z, 18, "#4a3a30"); this.quake(0.2); break;
      default: this.dust(x, z, 10, reach);
    }
  }

  /** Chips, sparks and leaves of a blow at a tree, a vein or a plant. */
  private work({ x, y: z, trade, color, strike, last }: Extract<Happening, { kind: "work" }>): void {
    const n = last ? 4 : strike ? 2.4 : 1;
    const a = Math.atan2(this.hero.x - x, this.hero.z - z);
    const at: [number, number, number] = [x + Math.sin(a) * 0.3, trade === "harvesting" ? 0.35 : 0.6, z + Math.cos(a) * 0.3];
    if (trade === "woodcutting") {
      this.spray({ look: "shard", n: 11 * n, at, out: 2.4, up: 3, push: [Math.sin(a) * 1.4, 0, Math.cos(a) * 1.4], fall: 9, life: 0.7, size: 0.24, to: 0.9, spin: 9, color: "#f4dca4", color2: "#a87446", solid: true });
      this.shapes.cut(this.hero.x, 0.75, this.hero.z, a + Math.PI, 1.05, 1.9, "#fff0c8", 0.2, 1.7, 1.1);
      this.dust(at[0], at[2], 2, 0.15);
      this.spray({ look: "leaf", n: 5 * n, at: [x, 2.1, z], wide: 0.8, up: -0.3, jitter: 0.8, fall: 0.7, life: 1.3, size: 0.22, spin: 4, color: color, color2: "#4a8a34", solid: true });
      if (last) { this.shapes.after(0.75, () => { this.dust(x + 1, z, 26, 1.2); this.spray({ look: "leaf", n: 40, at: [x + 1.4, 0.4, z], wide: 1.1, out: 1.6, up: 2.2, fall: 3, life: 1.4, size: 0.28, spin: 5, color: "#8ac85a", color2: "#3a7a2c", solid: true }); this.quake(0.22); }); }
    } else if (trade === "mining") {
      this.spray({ look: "streak", n: 12 * n, at, out: 5, up: 2.4, fall: 6, life: 0.36, size: 0.5, aim: true, color: "#fff6d0", color2: "#ffb04a" });
      this.spray({ look: "shard", n: 4 * n, at, out: 2.2, up: 2.8, fall: 10, life: 0.7, size: 0.17, to: 0.9, spin: 8, color: "#9a90a0", color2: color, solid: true });
      this.shapes.cut(this.hero.x, 0.7, this.hero.z, a + Math.PI, 1.05, 1.7, "#e8f0ff", 0.18, 1.6, 1.2);
      this.spray({ look: "glow", n: 1, at, size: 1.1, to: 0.6, life: 0.1, color: "#fff0b0" });
      this.dust(at[0], at[2], 3, 0.2);
      this.light(x, z, 2.2, "#ffd08a", 140, 0.7);
      if (last) { this.debris(x, z, 26, "#7a7080"); this.dust(x, z, 14, 0.6); this.quake(0.14); }
    } else if (trade === "straw") {
      this.shapes.cut(this.hero.x, 0.75, this.hero.z, a + Math.PI, 1.05, 1.8, "#fff0c8", 0.2, 1.6, 1.1);
      this.spray({ look: "leaf", n: 7, at: [at[0], 1, at[2]], wide: 0.2, out: 1.3, up: 1.4, fall: 3, life: 0.8, size: 0.16, spin: 7, color, color2: "#a8803a", solid: true });
    } else {
      this.shapes.cut(this.hero.x, 0.4, this.hero.z, a + Math.PI, 1.05, 2.2, "#fff6c0", 0.2, 1.5, 0.1);
      this.spray({ look: "leaf", n: 9 * n, at, wide: 0.3, out: 1, up: 1.7, fall: 2.4, life: 0.9, size: 0.2, spin: 6, color: "#a8d870", color2: "#4a8a34", solid: true });
      this.spray({ look: "petal", n: 3 * n, at, wide: 0.3, out: 0.7, up: 1.5, fall: 1.2, life: 1.1, size: 0.16, spin: 4, color, color2: color });
    }
    if (strike) { this.shapes.ring(x, z, 1.1, "#ffd45a", 0.4, 1.6); this.spray({ look: "star", n: 8 * n, at, out: 2.4, up: 1, life: 0.5, size: 0.4, spin: 3, color: "#ffffff", color2: "#ffd45a" }); this.light(x, z, 2.4, "#ffd45a", 260, 0.8); }
  }

  // ---------------------------------------------------------------- what lasts

  private lasting(battle: Battle, now: number, dt: number): void {
    const rate = (n: number) => { const owed = n * dt; return Math.floor(owed) + (Math.random() < owed % 1 ? 1 : 0); };
    const some = (n: number, s: Omit<Spray, "n">) => { const many = rate(n); if (many > 0) this.spray({ ...s, n: many }); };
    if (battle.zones.length === 0 && this.walkers.size > 0) this.walkers.clear();
    for (const zone of battle.zones) {
      const art = ARTS[zone.art];
      if (!art) continue;
      const two = zone.two ? artOfZone(zone) : null;
      through(two ? lensFor(art.color, two.color) : null, () => {
      // What walks by itself slides between the places the engine gives it.
      let walker = this.walkers.get(zone.id);
      if (art.fx.roam) { if (!walker) this.walkers.set(zone.id, (walker = { x: zone.x, z: zone.y })); const k = Math.min(1, dt * 9); walker.x += (zone.x - walker.x) * k; walker.z += (zone.y - walker.z) * k; }
      const [x, z] = art.fx.follow && !zone.far ? [this.hero.x, this.hero.z] : walker ? [walker.x, walker.z] : [zone.x, zone.y];
      const at: [number, number, number] = [x, 0.05, z];
      const { reach, color } = art;
      const key = `z${zone.id}`;
      const left = (zone.until - now) / 1000;
      const first = this.every(`${key}start`, 60, now);
      this.light(x, z, reach + 1.6, color, 90, 0.55);
      const strike = (seconds: number, make: (px: number, pz: number) => void) => { if (this.every(key, seconds, now)) { const a = Math.random() * 6.3; const r = Math.sqrt(Math.random()) * reach; make(x + Math.sin(a) * r, z + Math.cos(a) * r); } };
      switch (zone.art) {
        case "elemental_10": {
          const tiles = wallOf(zone, zone.wide ?? art.fx.wall ?? 3);
          for (const [i, t] of tiles.entries()) {
            const foot: [number, number, number] = [t.x, 0.05, t.y];
            if (first) { this.shapes.mark("scorch", t.x, t.y, 0.95, "", left, {}); this.shapes.blaze(t.x, t.y, left, i); }
            this.light(t.x, t.y, i % 2 ? 0 : 2.2, "#ff8a2c", 70, 0.4);
            some(30, { look: "flame", at: foot, wide: 0.42, up: 3, life: 0.62, size: 0.95, color: "#ffd24a", color2: "#e01c04" });
            some(6, { look: "ember", at: foot, wide: 0.4, up: 3, jitter: 0.8, life: 1.1, size: 0.09, color: "#fff0a0", color2: "#ff5a1c" });
            some(2, { look: "smoke", at: [t.x, 1.4, t.y], wide: 0.4, up: 1.1, life: 1.2, size: 0.8, to: 1.8, color: "#2a1a18", solid: true });
          }
          break;
        }
        case "elemental_20": if (first) { this.shapes.mark("scorch", x, z, reach * 1.15, "", left, {}); this.shapes.mark("crack", x, z, reach, "#ff5a1c", left, { power: 1.4 }); } some(110, { look: "flame", at, wide: reach, up: 1.9, life: 0.7, size: 0.8, color: "#ffd24a", color2: "#e01c04" }); some(26, { look: "ember", at, wide: reach, up: 2.4, jitter: 0.8, life: 1.2, size: 0.09, color: "#fff0a0", color2: "#ff5a1c" }); some(9, { look: "smoke", at: [x, 0.6, z], wide: reach, up: 1.1, life: 1.4, size: 1, to: 1.8, color: "#2a1c1a", solid: true }); break;
        case "elemental_31": {
          if (first) this.shapes.mark("runes", x, z, reach * 1.05, "#a88cff", left, { spin: 0.6, follow: walker });
          // The cloud: a dark belly, a lighter top, and rain under it.
          some(80, { look: "smoke", at: [x, 2.9, z], wide: reach * 0.62, tall: 0.5, life: 0.8, size: 2.3, to: 1.2, color: "#241f42", solid: true, swirl: 0.8 });
          some(44, { look: "smoke", at: [x, 3.6, z - 0.2], wide: reach * 0.5, tall: 0.4, life: 0.7, size: 1.6, to: 1.2, color: "#6a62a0", solid: true, swirl: 0.8 });
          some(44, { look: "streak", at: [x, 3, z], wide: reach * 0.8, up: -9, life: 0.32, size: 0.45, color: "#a8b8ff" });
          strike(0.13, (px, pz) => { const tint = Math.random() > 0.5 ? "#c39bff" : "#ffe85c"; this.spray({ look: "glow", n: 1, at: [px, 3.4, pz], size: 2.4, to: 1.2, life: 0.14, color: tint }); this.shapes.bolt(new THREE.Vector3(px + (Math.random() - 0.5), 3.5, pz - 0.2), new THREE.Vector3(px, 0, pz), tint, 0.28, 0.36, 0.8, 2.2); this.hit(px, pz, "energy", 1, "#c39bff"); this.shapes.mark("scorch", px, pz, 0.6, "", 1.4, {}); this.quake(0.1); });
          break;
        }
        case "berserker_32": if (this.every(key, 0.13, now)) this.whirl(reach, color, 0.26, false); some(60, { look: "streak", at: [x, 0.5, z], wide: reach, rim: true, swirl: 11, up: 0.6, life: 0.5, size: 0.6, aim: true, color: "#fff0e8", color2: color }); some(22, { look: "smoke", at, wide: reach, swirl: 6, up: 0.9, life: 0.7, size: 0.9, to: 1.6, color: "#8a7a68", solid: true }); break;
        case "classic_11": case "classic_31": if (first) { this.shapes.mark("sun", x, z, reach * 1.05, "#ffd45a", left, { spin: 0.35, power: 1.1 }); if (zone.art === "classic_31") { this.shapes.mark("runes", x, z, reach * 1.02, "#fff0b0", left, { spin: -0.3 }); this.shapes.dome({ x, z }, reach, "#ffd98a", left, () => true, 0.3); } } some(28, { look: "streak", at, wide: reach, up: 2.4, life: 1, size: 0.55, aim: true, color: "#fffbe0", color2: "#ffc84a" }); some(9, { look: "cross", at, wide: reach, up: 1.4, life: 1.1, size: 0.24, color: "#fff6c0", color2: "#8ae08a" }); break;
        case "naturalist_31": if (first) { this.shapes.mark("vines", x, z, reach * 1.08, "#7ad05a", left, { from: 0.05 }); this.shapes.mark("flowers", x, z, reach * 0.8, "#ffd0e0", left, { from: 0.05, power: 0.7 }); this.shapes.spikes(x, z, reach, zone.art === "naturalist_31" ? 54 : 20, "#3f8a3a", left, { dark: true, high: zone.art === "naturalist_31" ? 1.4 : 0.6, delay: (far) => far * 0.08 }); } some(22, { look: "leaf", at, wide: reach, up: 1.5, swirl: 1.4, life: 1.1, size: 0.26, spin: 4, color: "#b8f07a", color2: "#3a7a2c", solid: true }); some(16, { look: "glow", at, wide: reach, up: 1.2, life: 1.2, size: 0.2, color: "#e4ffa0", color2: "#5ac04a" }); break;
        case "assassin_10": if (first) this.shapes.mark("pool", x, z, reach * 1.1, "#6aa81c", left, { power: 0.8 }); some(44, { look: "smoke", at: [x, 0.25, z], wide: reach, up: 0.5, swirl: 0.7, life: 1.4, size: 1.5, to: 1.4, color: "#5a8a24", solid: true }); some(16, { look: "bubble", at, wide: reach, up: 0.9, life: 0.9, size: 0.24, to: 1.5, color: "#c8f04a" }); break;
        case "hunter_21": if (first) { this.shapes.mark("trap", x, z, reach * 1.05, "#cfd8e2", left, { power: 1.2 }); this.shapes.spikes(x, z, reach, 26, "#b8c4d0", left, { dark: true, high: 0.4, lean: 0.4 }); } some(6, { look: "star", at, wide: reach, life: 0.5, size: 0.3, color: "#ffffff" }); break;
        case "hunter_32": if (first) this.shapes.mark("trap", x, z, reach * 1.05, "#bcd0e8", left, { spin: 0.4 }); strike(0.055, (px, pz) => { this.arrow(new THREE.Vector3(px + 1.8, 7, pz - 1.2), new THREE.Vector3(px, 0.1, pz), 0.24, color, 1.25, art); this.shapes.after(0.24, () => this.dust(px, pz, 2, 0.2)); }); break;
        default: if (art.slot > 3 || CHANGED.has(art.id)) stayNew(this, art, x, z, first, left, some, strike, walker); else some(30, { look: "glow", at, wide: reach, up: 1, life: 0.8, size: 0.4, color });
      }
      });
    }
    const { buffs } = battle;
    const on = (at: number | undefined) => at !== undefined && at > now;
    const [x, z] = [this.hero.x, this.hero.z];
    const at: [number, number, number] = [x, 0.05, z];
    for (const [key, who] of this.folk) worn(this, key, who, now, dt);
    for (const id of this.domes) { if (id.includes("wings")) { const [who, tier] = id.split("wings"); if (gloryTier(this.folk.get(who)?.glory ?? 0) !== Number(tier)) this.domes.delete(id); continue; } const buff = id.endsWith("shield") ? "shield" : id.endsWith("veil") ? "veil" : "reflect"; if (!this.folk.get(id.slice(0, -buff.length))?.auras.has(buff)) this.domes.delete(id); }
    if (on(buffs.next)) some(18, { look: "star", at: [x, HAND, z], wide: 0.3, life: 0.35, size: 0.3, spin: 3, color: "#ffffff", color2: "#ffd45a" });
    if (on(buffs.hide) || on(buffs.unseen)) some(on(buffs.hide) ? 16 : 7, { look: "smoke", at, wide: 0.5, up: 0.8, life: 0.8, size: 0.7, color: "#2a1c40", solid: true });
    if (on(battle.curses.root)) some(16, { look: "leaf", at, wide: 0.5, rim: true, up: 0.4, life: 0.5, size: 0.24, color: "#5a8a3c", solid: true });
    for (const [uid, mind] of Object.entries(battle.foes)) {
      const spot = this.spotOf(uid);
      if (!spot) continue;
      const foot: [number, number, number] = [spot.x, 0.1, spot.y];
      if (mind.dot && mind.dot.until > now) some(14, { look: mind.dot.element === "fire" || mind.dot.color === "#ff7a30" || /^#ff[5-9]/.test(mind.dot.color) ? "flame" : "bubble", at: foot, wide: 0.35, tall: 0.7, up: 1.2, life: 0.5, size: 0.3, color: "#ffffff", color2: mind.dot.color });
      if (on(mind.stun)) for (let i = 0; i < 2; i += 1) { const a = now / 160 + i * Math.PI; if (rate(30)) this.spray({ look: "star", n: 1, at: [spot.x + Math.sin(a) * 0.42, 1.75, spot.y + Math.cos(a) * 0.42], life: 0.25, size: 0.26, color: "#ffe85c" }); }
      if (on(mind.root)) some(12, { look: "leaf", at: foot, wide: 0.45, rim: true, up: 0.3, life: 0.6, size: 0.26, color: "#6aa84a", solid: true });
      if (on(mind.slow)) some(9, { look: "snow", at: foot, wide: 0.4, tall: 0.6, up: 0.3, life: 0.6, size: 0.18, color: "#d8f4ff" });
      if (on(mind.weak)) some(5, { look: "smoke", at: [spot.x, 1.2, spot.y], wide: 0.3, up: -0.6, life: 0.8, size: 0.5, color: "#6a4a8a", solid: true });
      if (on(mind.mark) && this.every(`mark${uid}`, 1.1, now)) this.shapes.mark("eye", spot.x, spot.y, 0.7, "#c58aff", 1.1, { spin: 1 });
      if (on(mind.taunt)) { some(10, { look: "ember", at: [spot.x, 1.5, spot.y], wide: 0.25, up: 1.1, life: 0.5, size: 0.13, color: "#ffd45a", color2: "#ff3a1c" }); if (this.every(`taunt${uid}`, 1, now)) this.shapes.ring(spot.x, spot.y, 0.75, "#ff6a2c", 0.8, 1.1); }
      if (on(mind.fear)) some(7, { look: "drop", at: [spot.x, 1.3, spot.y], wide: 0.3, out: 1, up: 1, fall: 5, life: 0.5, size: 0.16, color: "#bfe6ff" });
    }
    if (this.beats.size > 300) this.beats.clear();
  }

  private lastBattle: Battle | null = null;

  // ---------------------------------------------------------------- small pieces

  blood(x: number, z: number, n: number): void { this.spray({ look: "drop", n, at: [x, 0.8, z], out: 2.8, up: 2.6, fall: 9, life: 0.6, size: 0.17, color: "#e02a3c", color2: "#7a0c1c", solid: true }); }
  debris(x: number, z: number, n: number, color: string): void { this.spray({ look: "shard", n, at: [x, 0.2, z], wide: 0.4, out: 3.4, up: 4.4, fall: 11, life: 0.9, size: 0.22, to: 0.8, spin: 9, color, color2: color, solid: true }); }
  dust(x: number, z: number, n: number, wide = 0.6): void { this.spray({ look: "smoke", n, at: [x, 0.12, z], wide, out: 1.2, up: 0.5, drag: 2, life: 0.75, size: 0.7, to: 1.9, color: "#c8b89a", solid: true }); }
  /** The dust a tornado drags along; its body is `shapes.funnel`. */
  twister(x: number, z: number, reach: number, color: string, dust: string, some: (n: number, s: Omit<Spray, "n">) => void): void {
    const high = 1.6 + reach * 1.1;
    some(46, { look: "smoke", at: [x, 0.15, z], wide: reach * 0.7, rim: true, swirl: 8, up: 0.5, life: 0.5, size: 0.8, to: 1.6, color: dust, solid: true });
    some(18, { look: "streak", at: [x, 0.3, z], wide: reach * 0.7, rim: true, tall: high * 0.7, swirl: 12, up: 2.6, life: 0.35, size: 0.4, aim: true, color, color2: color });
    some(14, { look: "ember", at: [x, 0.3, z], wide: reach * 0.5, rim: true, tall: high * 0.5, swirl: 11, up: 2.2, life: 0.6, size: 0.12, color: "#6a4a30", color2: "#6a4a30", solid: true });
  }
  private whirl(reach: number, color: string, life: number, dusty = true): void { const a = Math.random() * 6; const { x, z } = this.hero; for (let i = 0; i < 3; i += 1) this.shapes.cut(x, 0.45 + i * 0.22, z, a + i * 2.1, reach * (1.05 - i * 0.08), 5.6, color, life, 1.45, (i - 1) * 0.12); if (dusty) { this.dust(x, z, 14, reach * 0.7); this.shapes.ring(x, z, reach, color, 0.4, 1.2); } }

  /** Takes what the engine told and turns it into pictures. `fresh` holds only what is new. */
  show(fresh: readonly Happening[]): void {
    for (const e of fresh) {
      const two = e.kind === "cast" ? (e.art.second ? e.art : null) : e.kind === "ground" || e.kind === "bolt" || e.kind === "burst" ? byColor(e.art, e.color) : null;
      if (!two) { this.paint(e); continue; }
      // The second degree is the first seen through a glass, with a spark of its other half where it lands.
      const { color } = ARTS[two.id];
      through(lensFor(color, two.color), () => this.paint(e.kind === "cast" ? { ...e, art: { ...e.art, color } } : ({ ...e, color } as Happening)));
      if (e.kind === "burst" && (two.shape !== "zone" || Math.random() < 0.3)) this.hit(e.x, e.y, e.element === two.second ? two.element : two.second!, e.size >= 3 ? 2 : 1);
    }
  }
  private paint(e: Happening): void {
      if (e.kind === "cast") {
        // The spell of a friend rises from the friend.
        const mine = this.hero;
        if (e.by) this.hero = { x: e.x, z: e.y };
        this.cast(e.art, e.x, e.y, e.to, e.angle);
        this.hero = mine;
      }
      else if (e.kind === "bolt") { if (e.ms > 0) this.shot(e.from, e.to, e.ms, e.element, e.color || PALE[e.element][0], e.art ? ARTS[e.art] : undefined); else if (e.color === "") { const a = Math.atan2(e.to.x - e.from.x, e.to.y - e.from.y); this.shapes.after(0.08, () => this.shapes.cut(e.to.x - Math.sin(a) * 0.35, 0.8, e.to.y - Math.cos(a) * 0.35, a, 0.8, 2.2, "#ffd8c8", 0.2, 1.3, 0.5)); } }
      else if (e.kind === "work") this.work(e);
      else if (e.kind === "taunt") this.roar(e.x, e.y, e.reach, e.foes);
      else if (e.kind === "boon") boon(this, this.folk.get(!e.to || e.to === "me" ? "me" : `p${e.to}`) ?? { x: e.x, z: e.y }, e.gifts, Boolean(e.heal));
      else if (e.kind === "swing") { const { x, z } = e.from ? { x: e.from.x, z: e.from.y } : this.hero; const a = Math.atan2(e.to.x - x, e.to.y - z); if (this.folk.get(e.by ? `p${e.by}` : "me")?.bash) this.bash(x, z, a, Math.hypot(e.to.x - x, e.to.y - z)); else if (Math.hypot(e.to.x - x, e.to.y - z) < 2.3) this.shapes.cut(x, 0.7, z, a, 1.35, 2, "#ffffff", 0.2, 1.1, (Math.random() - 0.5) * 1.2, Math.random() > 0.5); }
      else if (e.kind === "ground") {
        if (e.foe && e.ms > 300) this.shapes.warn(e.shape, e.x, e.y, e.angle, e.reach, e.ms, e.color);
        else if (e.foe) { this.shapes.ring(e.x, e.y, e.reach, e.color, 0.35, 1.2); this.dust(e.x, e.y, 8, e.reach * 0.5); }
        else { const art = e.art ? ARTS[e.art] : undefined; if (art?.shape === "rain") this.falling(art, e.x, e.y, e.ms); else if (art?.shape === "rush") { this.blast(e.x, e.y, "physical", e.reach, e.color); this.shapes.mark("crack", e.x, e.y, e.reach, e.color, 1.2); this.debris(e.x, e.y, 14, "#9a8468"); } }
      } else if (e.kind === "burst") {
        if (e.size >= 3 && e.art) this.landing(ARTS[e.art], e.x, e.y);
        else { this.hit(e.x, e.y, e.element, e.size, e.color); if (e.art && (ARTS[e.art].slot > 3 || CHANGED.has(e.art))) strikeNew(this, ARTS[e.art], e.x, e.y); if (e.art === "elemental_00" || e.art === "hunter_11") this.shapes.mark("scorch", e.x, e.y, 0.8, "", 1.8, {}); if (e.art === "elemental_02") this.shapes.spikes(e.x, e.y, 0.55, 7, "#a5ecff", 1.2, { high: 0.8 }); if (e.art === "naturalist_00" || e.art === "naturalist_01") this.shapes.spikes(e.x, e.y, 0.55, 8, "#4a8a34", 1.2, { dark: true, high: 0.8 }); if (e.art === "hunter_30") { this.shapes.ring(e.x, e.y, 2.4, "#ffb08a", 0.5, 1.6); this.spray({ look: "star", n: 30, at: [e.x, 0.8, e.y], out: 6, drag: 3, life: 0.6, size: 0.6, spin: 3, color: "#ffffff", color2: "#ff7a54" }); this.quake(0.3); } }
      }
  }

  /** The guardian calls: a roar that rolls over the ground, and a golden line from each who heard. */
  private roar(x: number, z: number, reach: number, foes: readonly { x: number; y: number }[]): void {
    this.quake(0.4);
    this.light(x, z, reach, "#ffcf4a", 900, 1.6);
    this.shapes.mark("runes", x, z, 1.9, "#ffcf4a", 1.7, { spin: 2.2, power: 1.7, follow: this.hero });
    this.shapes.beam(x, z, 1.5, 5, "#ffd86a", 0.7, 1.1);
    for (let i = 0; i < 4; i += 1) this.shapes.after(i * 0.1, () => this.shapes.ring(x, z, reach * (0.55 + i * 0.15), i % 2 ? "#ff7a2c" : "#ffe08a", 0.6, 2.2 - i * 0.3));
    this.spray({ look: "streak", n: 70, at: [x, HAND, z], wide: 0.4, rim: true, out: 11, drag: 2, life: 0.45, size: 0.75, aim: true, color: "#fff0b8", color2: "#ff9a2c" });
    this.dust(x, z, 26, 1.6);
    for (const foe of foes) this.shapes.after(0.1 + Math.hypot(foe.x - x, foe.y - z) * 0.045, () => {
      this.shapes.bolt(new THREE.Vector3(foe.x, 0.9, foe.y), new THREE.Vector3(x, HAND, z), "#ffb83a", 0.55, 0.2, 0.06, 1.7);
      this.shapes.ring(foe.x, foe.y, 1.1, "#ff4a2c", 0.5, 2);
      this.shapes.mark("eye", foe.x, foe.y, 0.85, "#ff5a2c", 1, { spin: -1, power: 1.4 });
      this.spray({ look: "ember", n: 14, at: [foe.x, 1.3, foe.y], out: 1.6, up: 1.8, life: 0.6, size: 0.14, color: "#ffe08a", color2: "#ff3a1c" });
    });
  }

  /** The shield lands: the air is pushed aside, the ground jumps and sparks fly off the rim. */
  private bash(x: number, z: number, angle: number, apart: number): void {
    const reach = Math.min(1.5, Math.max(0.8, apart - 0.35));
    const [sx, sz] = [Math.sin(angle), Math.cos(angle)];
    const [hx, hz] = [x + sx * reach, z + sz * reach];
    this.spray({ look: "streak", n: 7, at: [x - sx * 0.3, 0.5, z - sz * 0.3], wide: 0.35, up: 0.1, life: 0.22, size: 0.5, aim: true, color: "#ffffff", color2: "#8fd0ff" });
    this.shapes.after(0.19, () => {
      this.shapes.cut(hx - sx * 0.55, 0.62, hz - sz * 0.55, angle, 1.05, 2.3, "#bfe6ff", 0.26, 1.5, 0.15);
      this.shapes.ring(hx, hz, 1.15, "#8fd0ff", 0.34, 1.5);
      this.dust(hx, hz, 7, 0.5);
      this.spray({ look: "star", n: 12, at: [hx, 0.75, hz], wide: 0.2, up: 1.9, life: 0.4, size: 0.24, spin: 5, color: "#ffffff", color2: "#ffd45a" });
      this.light(hx, hz, 2.4, "#bfe6ff", 160, 0.9);
    });
  }

  step(state: GameState, dt: number, unit: number): void {
    this.now = Date.now();
    this.lastBattle = battleOf(state);
    this.lasting(this.lastBattle, this.now, dt);
    this.shapes.step(dt);
    this.sparks.step(dt, unit);
    this.shake *= Math.exp(-dt * 7);
    if (this.shake < 0.004) this.shake = 0;
    this.lights = this.lights.filter((light) => light.until > this.now);
  }
}
