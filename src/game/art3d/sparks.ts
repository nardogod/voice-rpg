import * as THREE from "three";

/** What one speck of magic looks like: its place in a small sheet painted at start. */
const LOOKS = ["glow", "star", "flame", "smoke", "shard", "leaf", "snow", "rune", "drop", "bubble", "streak", "wisp", "petal", "feather", "ember", "cross"] as const;
export type Look = (typeof LOOKS)[number];
const CELL = 64;
/** Light that also covers a little of what is behind it: it keeps its colour over pale sand and snow, where pure light would only turn white. */
export const LIGHT = { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor } as const;

function sheet(): THREE.Texture {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = CELL * 4;
  const c = canvas.getContext("2d")!;
  const paint: Record<Look, () => void> = {
    glow: () => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 31); g.addColorStop(0, "#fff"); g.addColorStop(0.25, "#ffffffb0"); g.addColorStop(0.6, "#ffffff30"); g.addColorStop(1, "#ffffff00"); c.fillStyle = g; c.fillRect(0, 0, 64, 64); },
    star: () => { paint.glow(); c.fillStyle = "#fff"; for (const [w, h] of [[2.4, 31], [31, 2.4]]) { c.beginPath(); c.moveTo(32 - w, 32); c.quadraticCurveTo(32, 32, 32, 32 - h); c.quadraticCurveTo(32, 32, 32 + w, 32); c.quadraticCurveTo(32, 32, 32, 32 + h); c.quadraticCurveTo(32, 32, 32 - w, 32); c.fill(); } },
    flame: () => { c.filter = "blur(2px)"; for (const [k, alpha] of [[1, 0.35], [0.8, 0.6], [0.55, 1]] as const) { c.save(); c.translate(32, 40); c.scale(k, k); c.translate(-32, -40); c.globalAlpha = alpha; c.fillStyle = k < 0.6 ? "#fff" : k < 0.9 ? "#ffd8b0" : "#ff9a78"; c.beginPath(); c.moveTo(34, 3); c.bezierCurveTo(33, 16, 56, 26, 52, 44); c.bezierCurveTo(48, 61, 16, 61, 12, 44); c.bezierCurveTo(10, 34, 22, 32, 21, 20); c.bezierCurveTo(27, 22, 34, 16, 34, 3); c.fill(); c.restore(); } c.filter = "none"; c.globalAlpha = 1; },
    smoke: () => { for (const [x, y, r] of [[24, 34, 18], [40, 30, 17], [33, 22, 15], [32, 42, 16]]) { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, "#ffffff70"); g.addColorStop(1, "#ffffff00"); c.fillStyle = g; c.fillRect(0, 0, 64, 64); } },
    shard: () => { c.fillStyle = "#ffffffd0"; c.beginPath(); c.moveTo(32, 3); c.lineTo(44, 30); c.lineTo(34, 61); c.lineTo(21, 32); c.fill(); c.fillStyle = "#fff"; c.beginPath(); c.moveTo(32, 3); c.lineTo(34, 61); c.lineTo(21, 32); c.fill(); },
    leaf: () => { c.fillStyle = "#fff"; c.beginPath(); c.moveTo(32, 6); c.quadraticCurveTo(58, 30, 32, 58); c.quadraticCurveTo(6, 30, 32, 6); c.fill(); c.strokeStyle = "#0006"; c.lineWidth = 3; c.beginPath(); c.moveTo(32, 10); c.lineTo(32, 56); c.stroke(); },
    snow: () => { c.strokeStyle = "#fff"; c.lineWidth = 4; c.lineCap = "round"; for (let i = 0; i < 6; i += 1) { c.save(); c.translate(32, 32); c.rotate((i * Math.PI) / 3); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -27); c.moveTo(0, -17); c.lineTo(8, -24); c.moveTo(0, -17); c.lineTo(-8, -24); c.stroke(); c.restore(); } },
    rune: () => { c.strokeStyle = "#fff"; c.lineWidth = 6; c.beginPath(); c.moveTo(20, 58); c.lineTo(20, 8); c.lineTo(46, 24); c.lineTo(20, 38); c.moveTo(32, 32); c.lineTo(48, 56); c.stroke(); },
    drop: () => { c.fillStyle = "#fff"; c.beginPath(); c.moveTo(32, 4); c.quadraticCurveTo(54, 36, 46, 48); c.quadraticCurveTo(32, 64, 18, 48); c.quadraticCurveTo(10, 36, 32, 4); c.fill(); },
    bubble: () => { c.strokeStyle = "#fff"; c.lineWidth = 5; c.beginPath(); c.arc(32, 32, 22, 0, 7); c.stroke(); c.fillStyle = "#ffffff38"; c.fill(); c.fillStyle = "#fff"; c.beginPath(); c.arc(24, 24, 5, 0, 7); c.fill(); },
    streak: () => { const g = c.createLinearGradient(0, 0, 0, 64); g.addColorStop(0, "#ffffff00"); g.addColorStop(0.5, "#fff"); g.addColorStop(1, "#ffffff00"); c.fillStyle = g; c.beginPath(); c.moveTo(32, 0); c.lineTo(37, 32); c.lineTo(32, 64); c.lineTo(27, 32); c.fill(); },
    wisp: () => { paint.glow(); c.globalCompositeOperation = "destination-out"; c.fillStyle = "#000c"; for (const x of [25, 39]) { c.beginPath(); c.ellipse(x, 30, 4.5, 7, 0, 0, 7); c.fill(); } c.beginPath(); c.ellipse(32, 43, 3.5, 5, 0, 0, 7); c.fill(); c.globalCompositeOperation = "source-over"; },
    petal: () => { c.fillStyle = "#fff"; c.beginPath(); c.moveTo(32, 58); c.bezierCurveTo(4, 36, 14, 4, 32, 16); c.bezierCurveTo(50, 4, 60, 36, 32, 58); c.fill(); },
    feather: () => { c.fillStyle = "#fff"; c.beginPath(); c.moveTo(34, 60); c.bezierCurveTo(10, 40, 18, 12, 38, 4); c.bezierCurveTo(52, 22, 46, 46, 34, 60); c.fill(); c.strokeStyle = "#0005"; c.lineWidth = 2; c.beginPath(); c.moveTo(38, 6); c.lineTo(33, 60); c.stroke(); },
    ember: () => { c.fillStyle = "#fff"; c.fillRect(20, 20, 24, 24); },
    cross: () => { c.fillStyle = "#fff"; c.fillRect(25, 8, 14, 48); c.fillRect(8, 25, 48, 14); },
  };
  LOOKS.forEach((look, i) => { c.save(); c.beginPath(); c.rect((i % 4) * CELL, Math.floor(i / 4) * CELL, CELL, CELL); c.clip(); c.translate((i % 4) * CELL, Math.floor(i / 4) * CELL); paint[look](); c.restore(); });
  const texture = new THREE.CanvasTexture(canvas);
  texture.flipY = false;
  return texture;
}

export interface Spray {
  look: Look;
  n: number;
  at: [number, number, number];
  /** How far from the spot they are born, over the ground and in height. */
  wide?: number;
  tall?: number;
  /** Born on the rim of the circle and not inside it. */
  rim?: boolean;
  /** Tiles a second: away from the spot, straight up, and in one direction. */
  out?: number;
  up?: number;
  push?: [number, number, number];
  jitter?: number;
  fall?: number;
  drag?: number;
  /** Round the spot. */
  swirl?: number;
  life?: number;
  size?: number;
  /** Size at the end, as a share of the first. */
  to?: number;
  color: string;
  color2?: string;
  spin?: number;
  /** Paint instead of light: smoke, leaves, stones. */
  solid?: boolean;
  /** Turned the way it flies. */
  aim?: boolean;
  delay?: number;
}

interface Speck { x: number; y: number; z: number; vx: number; vy: number; vz: number; cx: number; cz: number; swirl: number; fall: number; drag: number; age: number; life: number; size: number; to: number; spin: number; turn: number; aim: boolean; look: number; a: THREE.Color; b: THREE.Color }

const colors = new Map<string, THREE.Color>();
/**
 * A spell of the second degree is the same picture seen through a glass (battle/ascend.ts): every colour in it is
 * carried over to the hue of the new one, and what was grey or white takes a breath of it. Light and dark stay.
 */
export interface Lens { from: number; to: number; pale: boolean }
let lens: Lens | null = null;
const hsl = { h: 0, s: 0, l: 0 };
const lenses = new Map<string, Lens>();
export function lensFor(from: string, to: string): Lens {
  const key = from + to;
  let made = lenses.get(key);
  if (!made) { const a = new THREE.Color(from).getHSL({ h: 0, s: 0, l: 0 }); lenses.set(key, (made = { from: a.h, to: new THREE.Color(to).getHSL({ h: 0, s: 0, l: 0 }).h, pale: a.s < 0.35 })); }
  return made;
}
export const lensNow = (): Lens | null => lens;
/** Runs with these colours over everything it paints, and gives the old ones back. */
export function through(glass: Lens | null, run: () => void): void { const old = lens; lens = glass; try { run(); } finally { lens = old; } }
/** One colour as it is seen now. */
export function seen(hex: string): string {
  if (!lens || !hex.startsWith("#")) return hex;
  const key = `${hex}${lens.from.toFixed(3)}${lens.to.toFixed(3)}`;
  let out = turned.get(key);
  if (!out) {
    const color = new THREE.Color(hex);
    color.getHSL(hsl);
    const grey = hsl.s < 0.2 || lens.pale;
    // Neighbours stay neighbours, only closer together, so that the whole picture turns and not each speck.
    const apart = grey ? 0 : (((hsl.h - lens.from + 1.5) % 1) - 0.5) * 0.35;
    const white = hsl.l > 0.96;
    color.setHSL((lens.to + apart + 1) % 1, white ? hsl.s : Math.max(hsl.s, 0.75), white ? hsl.l : Math.min(hsl.l, 0.86));
    turned.set(key, (out = `#${color.getHexString()}`));
  }
  return out;
}
const turned = new Map<string, string>();
export function tone(plain: string): THREE.Color { const hex = seen(plain); let c = colors.get(hex); if (!c) colors.set(hex, (c = new THREE.Color(hex))); return c; }

/** All the specks in the air, in two drawings: one of light and one of paint. */
export class Sparks {
  private readonly pools: { list: Speck[]; points: THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>; most: number }[];
  readonly group = new THREE.Group();
  /** Fewer specks on slow machines. */
  rich = 1;

  constructor() {
    const map = sheet();
    this.pools = [false, true].map((solid) => {
      const most = solid ? 1600 : 4200;
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(most * 3), 3).setUsage(THREE.DynamicDrawUsage));
      geometry.setAttribute("tint", new THREE.BufferAttribute(new Float32Array(most * 4), 4).setUsage(THREE.DynamicDrawUsage));
      geometry.setAttribute("form", new THREE.BufferAttribute(new Float32Array(most * 3), 3).setUsage(THREE.DynamicDrawUsage));
      const material = new THREE.ShaderMaterial({
        uniforms: { map: { value: map }, unit: { value: 40 } },
        transparent: true, depthWrite: false, depthTest: solid, ...(solid ? { blending: THREE.NormalBlending } : LIGHT),
        vertexShader: "attribute vec4 tint;attribute vec3 form;varying vec4 vT;varying vec2 vF;uniform float unit;void main(){vT=tint;vF=form.yz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=max(1.,form.x*unit);}",
        fragmentShader: `uniform sampler2D map;varying vec4 vT;varying vec2 vF;void main(){vec2 p=gl_PointCoord-.5;float s=sin(vF.y),c=cos(vF.y);p=vec2(p.x*c-p.y*s,p.x*s+p.y*c)*1.12+.5;if(p.x<0.||p.y<0.||p.x>1.||p.y>1.)discard;vec4 t=texture2D(map,(p+vec2(mod(vF.x,4.),floor(vF.x/4.)))/4.);gl_FragColor=vec4(vT.rgb*t.rgb,vT.a*t.a);
#include <colorspace_fragment>
${solid ? "" : "float a=gl_FragColor.a;gl_FragColor=vec4(gl_FragColor.rgb*a,a*.88);"}}`,
      });
      const points = new THREE.Points(geometry, material);
      points.frustumCulled = false;
      points.renderOrder = solid ? 20 : 21;
      this.group.add(points);
      return { list: [], points, most };
    });
  }

  add(s: Spray): void {
    const pool = this.pools[s.solid ? 1 : 0];
    const n = Math.max(1, Math.round(s.n * (s.n > 3 ? this.rich : 1)));
    const look = LOOKS.indexOf(s.look);
    for (let i = 0; i < n; i += 1) {
      const a = Math.random() * Math.PI * 2;
      const r = (s.wide ?? 0) * (s.rim ? 0.92 + Math.random() * 0.16 : Math.sqrt(Math.random()));
      const j = s.jitter ?? 0;
      const out = (s.out ?? 0) * (0.45 + Math.random() * 0.8);
      if (pool.list.length >= pool.most) pool.list.shift();
      pool.list.push({
        x: s.at[0] + Math.sin(a) * r, y: s.at[1] + Math.random() * (s.tall ?? 0), z: s.at[2] + Math.cos(a) * r, cx: s.at[0], cz: s.at[2],
        vx: Math.sin(a) * out + (s.push?.[0] ?? 0) + (Math.random() - 0.5) * j, vy: (s.up ?? 0) * (0.5 + Math.random()) + (s.push?.[1] ?? 0) + (Math.random() - 0.5) * j, vz: Math.cos(a) * out + (s.push?.[2] ?? 0) + (Math.random() - 0.5) * j,
        swirl: s.swirl ?? 0, fall: s.fall ?? 0, drag: s.drag ?? 0, age: -(s.delay ?? 0) * (0.6 + Math.random() * 0.8), life: (s.life ?? 0.6) * (0.65 + Math.random() * 0.7), size: (s.size ?? 0.3) * (0.65 + Math.random() * 0.7), to: s.to ?? 0.2,
        spin: (s.spin ?? 0) * (Math.random() - 0.5) * 2, turn: s.aim ? 0 : s.spin === undefined ? 0 : Math.random() * 6.3, aim: Boolean(s.aim), look, a: tone(s.color), b: tone(s.color2 ?? s.color),
      });
    }
  }

  step(dt: number, unit: number): void {
    for (const { list, points } of this.pools) {
      const { position, tint, form } = points.geometry.attributes as Record<string, THREE.BufferAttribute>;
      let kept = 0;
      let drawn = 0;
      for (const p of list) {
        p.age += dt;
        if (p.age >= p.life) continue;
        list[kept++] = p;
        if (p.age < 0) continue;
        const slow = Math.exp(-p.drag * dt);
        p.vx *= slow; p.vz *= slow; p.vy = p.vy * slow - p.fall * dt;
        if (p.swirl) { const [dx, dz] = [p.x - p.cx, p.z - p.cz]; const [s, c] = [Math.sin(p.swirl * dt), Math.cos(p.swirl * dt)]; p.x = p.cx + dx * c - dz * s; p.z = p.cz + dx * s + dz * c; }
        p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        // Stones and embers hop once on the floor.
        if (p.y < 0.03 && p.fall > 0) { p.y = 0.03; p.vy = Math.abs(p.vy) * 0.3; p.vx *= 0.5; p.vz *= 0.5; }
        p.turn += p.spin * dt;
        const t = p.age / p.life;
        position.setXYZ(drawn, p.x, p.y, p.z);
        const light = Math.min(1, t * 9) * (1 - t * t);
        tint.setXYZW(drawn, p.a.r + (p.b.r - p.a.r) * t, p.a.g + (p.b.g - p.a.g) * t, p.a.b + (p.b.b - p.a.b) * t, light);
        form.setXYZ(drawn, p.size * (1 + (p.to - 1) * t), p.look, p.aim ? Math.atan2(p.vx, p.vy * 0.656 - p.vz * 0.755) * 1 : p.turn);
        drawn += 1;
      }
      list.length = kept;
      points.geometry.setDrawRange(0, drawn);
      position.needsUpdate = tint.needsUpdate = form.needsUpdate = true;
      points.material.uniforms.unit.value = unit;
      points.visible = drawn > 0;
    }
  }
  get count(): number { return this.pools[0].list.length + this.pools[1].list.length; }
}
