import * as THREE from "three";
import { paintWing } from "../art/glory";
import { LIGHT, lensNow, through, tone } from "./sparks";

/** Flat things on the ground, arcs in the air, bolts and beams: whatever of a spell is not a speck. */
type Mark = "circle" | "runes" | "scorch" | "crack" | "frost" | "pool" | "vines" | "sun" | "web" | "trap" | "flowers" | "eye";
const SIZE = 256;
const sheets = new Map<string, THREE.Texture>();

function markOf(kind: Mark): THREE.Texture {
  const known = sheets.get(kind);
  if (known) return known;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SIZE;
  const c = canvas.getContext("2d")!;
  c.translate(128, 128);
  c.strokeStyle = c.fillStyle = "#fff";
  c.lineCap = "round";
  const ring = (r: number, w: number) => { c.lineWidth = w; c.beginPath(); c.arc(0, 0, r, 0, 7); c.stroke(); };
  const haze = (stops: [number, string][]) => { const g = c.createRadialGradient(0, 0, 0, 0, 0, 126); for (const [at, color] of stops) g.addColorStop(at, color); c.save(); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 126, 0, 7); c.fill(); c.restore(); };
  const dice = (i: number) => { const v = Math.sin(i * 91.7 + kind.length * 13.1) * 43758.5; return v - Math.floor(v); };
  const star = (points: number, skip: number, r: number, w: number) => { c.lineWidth = w; c.beginPath(); for (let i = 0; i <= points; i += 1) { const a = (i * skip * Math.PI * 2) / points; c.lineTo(Math.sin(a) * r, -Math.cos(a) * r); } c.stroke(); };
  const glyphs = (n: number, r: number, s: number) => { for (let i = 0; i < n; i += 1) { c.save(); c.rotate((i / n) * Math.PI * 2); c.translate(0, -r); c.lineWidth = 3.4; c.beginPath(); const k = Math.floor(dice(i) * 5); c.moveTo(-s / 2, s); c.lineTo(-s / 2, -s); if (k > 0) c.lineTo(s / 2, -s / 3); if (k > 1) c.lineTo(-s / 2, s / 4); if (k > 2) { c.moveTo(0, 0); c.lineTo(s / 2, s); } if (k > 3) { c.moveTo(s / 2, -s); c.lineTo(s / 2, -s * 0.7); } c.stroke(); c.restore(); } };
  if (kind === "circle") { haze([[0, "#ffffff10"], [0.8, "#ffffff22"], [0.92, "#ffffff55"], [1, "#ffffff00"]]); ring(112, 5); ring(98, 2); }
  if (kind === "runes") { haze([[0, "#ffffff30"], [0.7, "#ffffff10"], [1, "#ffffff00"]]); ring(120, 4); ring(94, 3); glyphs(14, 107, 8); star(3, 1, 90, 3.4); c.rotate(Math.PI); star(3, 1, 90, 3.4); ring(44, 3); ring(16, 3); }
  if (kind === "sun") { haze([[0, "#ffffffc0"], [0.35, "#ffffff40"], [1, "#ffffff00"]]); ring(74, 5); ring(64, 2); for (let i = 0; i < 16; i += 1) { c.save(); c.rotate((i * Math.PI) / 8); c.beginPath(); c.moveTo(-9, -78); c.lineTo(0, i % 2 ? -104 : -124); c.lineTo(9, -78); c.fill(); c.restore(); } }
  if (kind === "scorch") { haze([[0, "#000000e6"], [0.45, "#0a0402c0"], [0.8, "#1a0a0450"], [1, "#00000000"]]); c.globalCompositeOperation = "destination-out"; for (let i = 0; i < 40; i += 1) { const a = dice(i) * 6.3; const r = 86 + dice(i + 50) * 40; c.beginPath(); c.arc(Math.cos(a) * r, Math.sin(a) * r, 6 + dice(i + 9) * 13, 0, 7); c.fill(); } }
  if (kind === "crack") { for (let i = 0; i < 9; i += 1) { let a = (i / 9) * 6.28 + dice(i) * 0.5; let [x, y] = [0, 0]; for (let j = 0; j < 7; j += 1) { const [nx, ny] = [x + Math.cos(a) * 17, y + Math.sin(a) * 17]; c.lineWidth = 11 - j * 1.4; c.beginPath(); c.moveTo(x, y); c.lineTo(nx, ny); c.stroke(); if (j === 3) { c.lineWidth = 3; c.beginPath(); c.moveTo(nx, ny); c.lineTo(nx + Math.cos(a + 0.9) * 26, ny + Math.sin(a + 0.9) * 26); c.stroke(); } [x, y] = [nx, ny]; a += (dice(i * 7 + j) - 0.5) * 1.1; } } }
  if (kind === "frost") { haze([[0, "#ffffffa0"], [0.6, "#ffffff60"], [0.9, "#ffffff18"], [1, "#ffffff00"]]); for (let i = 0; i < 12; i += 1) { c.save(); c.rotate((i * Math.PI) / 6); c.lineWidth = 4; const l = i % 2 ? 84 : 120; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -l); for (const d of [0.45, 0.65, 0.82]) { c.moveTo(0, -l * d); c.lineTo(l * 0.16, -l * (d + 0.15)); c.moveTo(0, -l * d); c.lineTo(-l * 0.16, -l * (d + 0.15)); } c.stroke(); c.restore(); } }
  if (kind === "pool") { for (let i = 0; i < 22; i += 1) { const a = dice(i) * 6.3; const r = dice(i + 30) * 74; const s = 22 + dice(i + 60) * 26; const g = c.createRadialGradient(Math.cos(a) * r, Math.sin(a) * r, 0, Math.cos(a) * r, Math.sin(a) * r, s); g.addColorStop(0, "#ffffffb0"); g.addColorStop(0.75, "#ffffff70"); g.addColorStop(1, "#ffffff00"); c.fillStyle = g; c.beginPath(); c.arc(Math.cos(a) * r, Math.sin(a) * r, s, 0, 7); c.fill(); } }
  if (kind === "vines" || kind === "flowers") { for (let i = 0; i < 9; i += 1) { let a = (i / 9) * 6.28; let [x, y] = [0, 0]; for (let j = 0; j < 15; j += 1) { const [nx, ny] = [x + Math.cos(a) * 8.4, y + Math.sin(a) * 8.4]; c.lineWidth = 8 - j * 0.42; c.beginPath(); c.moveTo(x, y); c.lineTo(nx, ny); c.stroke(); if (j % 3 === 2) { c.beginPath(); c.ellipse(nx + Math.cos(a + 1.5) * 9, ny + Math.sin(a + 1.5) * 9, 8, 4, a + 1.5, 0, 7); c.fill(); } [x, y] = [nx, ny]; a += 0.2 + (dice(i + j) - 0.5) * 0.35; } if (kind === "flowers") for (let k = 0; k < 5; k += 1) { c.beginPath(); c.arc(x * 0.8 + Math.cos(k * 1.26) * 9, y * 0.8 + Math.sin(k * 1.26) * 9, 7, 0, 7); c.fill(); } } }
  if (kind === "web") { for (let i = 0; i < 10; i += 1) { c.lineWidth = 3; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos((i / 10) * 6.283) * 122, Math.sin((i / 10) * 6.283) * 122); c.stroke(); } for (let r = 22; r < 122; r += 20) { c.lineWidth = 2.6; c.beginPath(); for (let i = 0; i <= 10; i += 1) { const a = (i / 10) * 6.283; if (i === 0) c.moveTo(r, 0); else c.quadraticCurveTo(Math.cos(a - 0.314) * r * 0.86, Math.sin(a - 0.314) * r * 0.86, Math.cos(a) * r, Math.sin(a) * r); } c.stroke(); } }
  if (kind === "trap") { ring(96, 9); ring(40, 5); for (let i = 0; i < 18; i += 1) { c.save(); c.rotate((i / 18) * 6.283); c.beginPath(); c.moveTo(-12, -92); c.lineTo(0, -60); c.lineTo(12, -92); c.fill(); c.restore(); } }
  if (kind === "eye") { haze([[0, "#ffffff70"], [0.5, "#ffffff20"], [1, "#ffffff00"]]); ring(116, 4); c.lineWidth = 7; c.beginPath(); c.moveTo(-96, 0); c.quadraticCurveTo(0, -84, 96, 0); c.quadraticCurveTo(0, 84, -96, 0); c.stroke(); c.beginPath(); c.arc(0, 0, 26, 0, 7); c.fill(); glyphs(10, 100, 6); }
  const texture = new THREE.CanvasTexture(canvas);
  texture.anisotropy = 4;
  sheets.set(kind, texture);
  return texture;
}

const wingSheets = new Map<string, THREE.Texture>();
function wingOf(color: string): THREE.Texture {
  const known = wingSheets.get(color);
  if (known) return known;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SIZE;
  const c = canvas.getContext("2d")!;
  c.translate(6, 140);
  paintWing(c, 200, color);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  wingSheets.set(color, texture);
  return texture;
}
/** Its root is where the wing meets the back. */
const WING = new THREE.PlaneGeometry(1, 1).translate(0.477, 0.047, 0);

interface Piece { mesh: THREE.Object3D; age: number; life: number; step: (t: number, dt: number, age: number) => void; end?: () => void }
const FLAT = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
const UPRIGHT = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0);
const DOME = new THREE.SphereGeometry(1, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2);
const SPIKE = new THREE.ConeGeometry(0.16, 1, 5).translate(0, 0.5, 0);
const ROCK = (() => { const g = new THREE.IcosahedronGeometry(1, 1); const p = g.attributes.position; for (let i = 0; i < p.count; i += 1) { const k = 0.82 + Math.abs(Math.sin(p.getX(i) * 7 + p.getY(i) * 13 + p.getZ(i) * 5)) * 0.32; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); } g.computeVertexNormals(); return g; })();

const wave = `uniform vec3 color;uniform float t;uniform float power;varying vec2 vU;`;
const vert = "varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}";
const noise = "float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}";
const lit = (fragment: string, extra: Record<string, { value: unknown }> = {}) => (color: string) => new THREE.ShaderMaterial({ uniforms: { color: { value: tone(color) }, t: { value: 0 }, power: { value: 1 }, ...Object.fromEntries(Object.entries(extra).map(([k, v]) => [k, { value: v.value }])) }, vertexShader: vert, fragmentShader: `${wave}${noise}${Object.keys(extra).map((k) => `uniform float ${k};`).join("")}void main(){${fragment}\n#include <colorspace_fragment>\ngl_FragColor.a*=.8;}`, transparent: true, depthWrite: false, side: THREE.DoubleSide, ...LIGHT });
/** A blade of light that sweeps: `vU.x` runs along the cut. */
const cutOf = lit("vec2 p=vU*2.-1.;float r=length(p);float a=atan(p.x,p.y);float open=span*.5;float along=(a+open)/span;if(along<0.||along>1.||r>1.)discard;float head=t*1.5;float seen=smoothstep(head-.75,head-.05,along)*(1.-smoothstep(head-.05,head,along));float body=smoothstep(.45,.93,r)*(1.-smoothstep(.93,1.,r));float edge=smoothstep(.84,.94,r)*(1.-smoothstep(.95,1.,r));float k=seen*(body*.75+edge*1.6)*(.75+.5*n(vec2(a*9.,r*16.)))*(1.-t*.4);vec3 deep=pow(color,vec3(2.1));gl_FragColor=vec4(mix(deep,mix(color,vec3(1.),.6),edge*.85)*min(k*power,1.25),min(1.,k*1.15));", { span: { value: 2 } });
/** A front of fire, snow or light going out over the ground in a wedge. */
const frontOf = lit("vec2 p=vU*2.-1.;float r=length(p);float a=atan(p.x,p.y);if(abs(a)>span*.5||r>1.)discard;float far=t*1.15;float side=1.-smoothstep(span*.3,span*.5,abs(a));float w=n(vec2(a*7.,r*7.-t*9.))*.6+n(vec2(a*17.,r*15.-t*16.))*.4;float front=smoothstep(far-.5,far-.04,r)*(1.-smoothstep(far-.04,far+.04,r));float k=front*side*(w*1.5+.12)*(1.-t*t*t);gl_FragColor=vec4(mix(color,vec3(1.,.97,.85),smoothstep(.55,.95,w*front))*min(k*power,1.3),min(1.,k));", { span: { value: 1.6 } });
const ringOf = lit("float x=vU.x;vec2 p=vU*2.-1.;float r=length(p);float k=smoothstep(.72,.93,r)*(1.-smoothstep(.93,1.,r))*(1.-t)*(.7+.5*n(p*9.+t*4.));k+=smoothstep(.45,.9,r)*.06*(1.-t)*step(r,.95);gl_FragColor=vec4(mix(pow(color,vec3(1.7)),vec3(1.),smoothstep(.9,.95,r)*.45)*min(k*power,1.25),min(1.,k));");
const beamOf = lit("float x=abs(vU.x*2.-1.);float g=n(vec2(vU.x*8.,vU.y*3.-t*7.));float k=(exp(-x*x*7.)*.75+exp(-x*x*60.)*1.3)*(.7+.5*g);float fade=t<.12?t/.12:1.-(t-.12)/.88;k*=fade*(1.-smoothstep(.72,1.,vU.y))*smoothstep(0.,.03,vU.y);gl_FragColor=vec4(mix(color,vec3(1.),exp(-x*x*40.))*k*power,k);");
const domeOf = lit("vec2 g=vU*vec2(30.,11.);g.x+=mod(floor(g.y),2.)*.5;vec2 c=abs(fract(g)-.5);float hex=smoothstep(.4,.5,max(c.x*1.1,c.y));float rim=pow(1.-abs(vU.y-.0),3.);float sweep=smoothstep(.12,0.,abs(fract(vU.y-t*2.4)-.5)-.38);float k=(hex*.5+rim*.55+sweep*.12)*(t<.1?t*10.:1.);gl_FragColor=vec4(color*k*power,k);");
const boltOf = lit("float x=abs(vU.x*2.-1.);float k=exp(-x*x*9.)*.5+exp(-x*x*90.)*1.6;gl_FragColor=vec4(mix(color,vec3(1.),exp(-x*x*50.))*k*power,k);");
/** The skin of a tornado: bands of dust that climb and turn. */
const windOf = lit("float turn=vU.x*6.2832;float s=clock*9.;float band=.5+.5*sin(turn*2.+vU.y*13.-s);float fine=.5+.5*sin(turn*5.+vU.y*31.-s*1.7);float g=n(vec2(cos(turn-s*.5)*2.+vU.y*9.,sin(turn-s*.5)*2.+vU.y*4.-clock*3.));float light=band*.55+fine*.2+g*.45;float fade=smoothstep(0.,.05,vU.y)*(1.-smoothstep(.78,1.,vU.y+g*.12));float k=(.62+.5*smoothstep(.25,.95,light))*fade*(t<.08?t/.08:1.)*(t>.88?(1.-t)/.12:1.)*power;vec3 c=mix(color*.22,mix(color,vec3(1.),.7),smoothstep(.35,1.,light));gl_FragColor=vec4(c,min(1.,k*1.3));", { clock: { value: 0 } });
const FUNNEL = new THREE.LatheGeometry(Array.from({ length: 15 }, (_, i) => new THREE.Vector2(0.24 + 0.76 * (i / 14) ** 1.6, i / 14)), 28);
/** The warning under a blow that is coming: it fills up until it falls. */
const warnOf = lit("vec2 p=vU*2.-1.;float d,f;if(form<.5){d=length(p);f=d;}else if(form<1.5){float a=abs(atan(p.x,p.y));if(a>span*.5)discard;d=max(length(p),a/(span*.5));f=length(p);}else{if(p.y<0.||abs(p.x)>span)discard;d=max(abs(p.x)/span,p.y);f=p.y;}if(d>1.)discard;float edge=smoothstep(.9,.97,d);float fill=step(f,t)*.34+.13;float beat=.85+.15*sin(t*40.);float k=(edge*.95+fill)*beat;gl_FragColor=vec4(color*k*power,k*.9);", { form: { value: 0 }, span: { value: 1.5 } });

export class Shapes {
  readonly group = new THREE.Group();
  private pieces: Piece[] = [];
  private readonly turn = new THREE.Quaternion();

  private put(mesh: THREE.Object3D, life: number, step: Piece["step"], end?: () => void): void {
    this.group.add(mesh);
    // What it sheds on its way keeps the colours it left with.
    const glass = lensNow();
    this.pieces.push({ mesh, age: 0, life, step: glass ? (t, dt, age) => through(glass, () => step(t, dt, age)) : step, end: glass && end ? () => through(glass, end) : end });
    step(0, 0, 0);
  }

  /** A drawing on the ground. */
  mark(kind: Mark, x: number, z: number, radius: number, color: string, life: number, o: { spin?: number; dark?: boolean; from?: number; power?: number; y?: number; follow?: { x: number; z: number } } = {}): void {
    const material = new THREE.MeshBasicMaterial({ map: markOf(kind), color: kind === "scorch" ? 0xffffff : tone(color), transparent: true, depthWrite: false, blending: THREE.NormalBlending });
    const mesh = new THREE.Mesh(FLAT, material);
    mesh.position.set(x, o.y ?? 0.035 + Math.random() * 0.02, z);
    mesh.rotation.y = Math.random() * 6;
    mesh.renderOrder = 5;
    this.put(mesh, life, (t, dt, age) => {
      const grow = Math.min(1, age / 0.22);
      mesh.scale.setScalar(radius * ((o.from ?? 0.3) + (1 - (o.from ?? 0.3)) * (1 - (1 - grow) ** 3)));
      mesh.rotation.y += (o.spin ?? 0) * dt;
      material.opacity = (o.power ?? 1) * Math.min(1, age * 8) * (t > 0.7 ? (1 - t) / 0.3 : 1);
      if (o.follow) mesh.position.set(o.follow.x, mesh.position.y, o.follow.z);
    }, () => material.dispose());
  }

  private glow(make: (color: string) => THREE.ShaderMaterial, geometry: THREE.BufferGeometry, color: string, life: number, power: number, set: (mesh: THREE.Mesh, uniforms: THREE.ShaderMaterial["uniforms"]) => void, each?: (mesh: THREE.Mesh, t: number, age: number) => void, order = 18): void {
    const material = make(color);
    material.uniforms.power.value = power;
    const mesh = new THREE.Mesh(geometry, material);
    mesh.renderOrder = order;
    mesh.frustumCulled = false;
    set(mesh, material.uniforms);
    this.put(mesh, life, (t, _dt, age) => { material.uniforms.t.value = t; each?.(mesh, t, age); }, () => material.dispose());
  }

  ring(x: number, z: number, radius: number, color: string, life = 0.5, power = 1, y = 0.06): void {
    this.glow(ringOf, FLAT, color, life, power, (m) => m.position.set(x, y, z), (m, t) => m.scale.setScalar(Math.max(0.05, radius * (1 - (1 - t) ** 3))));
  }
  /** The mark of a blade. `angle` is where it looks, `span` how wide it opens. */
  cut(x: number, y: number, z: number, angle: number, reach: number, span: number, color: string, life = 0.28, power = 1.5, tilt = 0, back = false): void {
    this.glow(cutOf, FLAT, color, life, power, (m, u) => { u.span.value = span; m.position.set(x, y, z); m.rotation.set(0, angle + Math.PI, tilt, "YXZ"); m.scale.set(reach * (back ? -1 : 1), 1, reach); });
  }
  front(x: number, z: number, angle: number, reach: number, span: number, color: string, life = 0.6, power = 1.6, y = 0.12): void {
    this.glow(frontOf, FLAT, color, life, power, (m, u) => { u.span.value = span; m.position.set(x, y, z); m.rotation.y = angle + Math.PI; m.scale.set(reach, 1, reach); });
  }
  funnel(at: { x: number; z: number }, reach: number, high: number, color: string, life: number): void {
    for (const [size, power] of [[1, 0.9], [0.62, 1]] as const)
      this.glow(windOf, FUNNEL, color, life, power, (m) => { (m.material as THREE.ShaderMaterial).blending = THREE.NormalBlending; m.scale.set(reach * size, high, reach * size); }, (m, _t, age) => {
        (m.material as THREE.ShaderMaterial).uniforms.clock.value = age * (size < 1 ? 1.4 : 1);
        m.position.set(at.x, 0, at.z);
        m.rotation.set(Math.sin(age * 4.1) * 0.1, 0, Math.sin(age * 5.3) * 0.16);
      }, 17);
  }
  beam(x: number, z: number, wide: number, high: number, color: string, life = 0.8, power = 1): void {
    this.glow(beamOf, UPRIGHT, color, life, power, (m) => { m.position.set(x, 0, z); m.scale.set(wide, high * 1.52, 1); });
  }
  /** A tongue of fire that stands: three blades, one inside the other, that never hold still. */
  blaze(x: number, z: number, life: number, seed: number): void {
    const g = new THREE.Group();
    const parts = ([[0.5, 1.9, "#e8400c", 0.82], [0.36, 1.45, "#ff8a1c", 0.9], [0.2, 0.95, "#ffe27a", 1]] as const).map(([wide, high, color, opacity], k) => {
      const mesh = new THREE.Mesh(new THREE.ConeGeometry(wide, high, 6, 3).translate(0, high / 2, 0), new THREE.MeshBasicMaterial({ color: tone(color), transparent: true, opacity, depthWrite: k === 2 }));
      g.add(mesh);
      return mesh;
    });
    g.position.set(x, 0, z);
    this.put(g, life, (_t, _dt, age) => {
      const swell = Math.min(1, age / 0.25) * Math.min(1, Math.max(0, life - age) / 0.4);
      parts.forEach((mesh, k) => { const t = age * (9 + k * 3) + seed * 1.7 + k; mesh.scale.set(swell * (1 + Math.sin(t * 1.3) * 0.12), Math.max(0.01, swell * (0.85 + Math.sin(t) * 0.22)), swell * (1 + Math.cos(t) * 0.12)); mesh.rotation.set(Math.sin(t * 0.6) * 0.12, t * 0.25, Math.cos(t * 0.7) * 0.12); });
    }, () => { for (const mesh of parts) { mesh.geometry.dispose(); mesh.material.dispose(); } });
  }
  warn(shape: "around" | "line" | "cone", x: number, z: number, angle: number, reach: number, ms: number, color = "#ff3a24"): void {
    this.glow(warnOf, FLAT, color, ms / 1000, 1, (m, u) => { u.form.value = shape === "around" ? 0 : shape === "cone" ? 1 : 2; u.span.value = shape === "cone" ? 1.5 : 0.7 / reach; m.position.set(x, 0.045, z); m.rotation.y = angle + Math.PI; m.scale.set(reach, 1, reach); }, undefined, 6);
  }
  dome(at: { x: number; z: number }, radius: number, color: string, life: number, alive: () => boolean, power = radius > 2 ? 0.34 : 0.8): void {
    this.glow(domeOf, DOME, color, life, power, (m) => m.scale.set(radius, radius * 1.7, radius), (m, _t, age) => { m.position.set(at.x, 0, at.z); if (age > 0.4 && !alive()) (m.material as THREE.ShaderMaterial).uniforms.power.value *= 0.8; });
  }

  /** Two wings on the back of somebody, for as long as they are earned. */
  wings(who: { x: number; z: number; face?: number }, color: string, size: number, alive: () => boolean): void {
    const pair = new THREE.Group();
    const material = new THREE.MeshBasicMaterial({ map: wingOf(color), transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
    const sides = [-1, 1].map((side) => { const hinge = new THREE.Group(); const mesh = new THREE.Mesh(WING, material); mesh.scale.set(side * size, size, 1); mesh.renderOrder = 16; hinge.add(mesh); pair.add(hinge); return { side, hinge }; });
    let turn = who.face ?? 0;
    const life = 1e6;
    this.put(pair, life, (_t, dt, age) => {
      if (age > 0.1 && !alive()) { this.drop(pair); return; }
      const to = who.face ?? 0;
      turn += Math.atan2(Math.sin(to - turn), Math.cos(to - turn)) * Math.min(1, dt * 10);
      pair.position.set(who.x - Math.sin(turn) * 0.16, 0.95, who.z - Math.cos(turn) * 0.16);
      pair.rotation.y = turn;
      const flap = 0.3 + Math.sin(age * 2.4) * 0.16;
      for (const { side, hinge } of sides) hinge.rotation.y = side * flap;
    }, () => material.dispose());
  }
  /** Ends a piece before its time. */
  private drop(mesh: THREE.Object3D): void { for (const piece of this.pieces) if (piece.mesh === mesh) piece.life = 0; }

  /** Lightning between two points: a broken ribbon that finds a new way many times a second. */
  bolt(from: THREE.Vector3, to: THREE.Vector3, color: string, life = 0.3, wide = 0.32, rough = 0.5, power = 1.6): void {
    const n = Math.max(4, Math.round(from.distanceTo(to) * 2.4));
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array((n + 1) * 6), 3));
    geometry.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(Array.from({ length: n + 1 }, (_, i) => [0, i / n, 1, i / n]).flat()), 2));
    geometry.setIndex(Array.from({ length: n }, (_, i) => [i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2]).flat());
    const p = geometry.attributes.position as THREE.BufferAttribute;
    // Across the way it goes, as seen from the camera.
    const way = to.clone().sub(from);
    const across = way.clone().cross(new THREE.Vector3(0, 0.755, 0.656)).normalize();
    const up = across.clone().cross(way).normalize();
    let last = -1;
    const shake = () => { for (let i = 0; i <= n; i += 1) { const t = i / n; const free = Math.sin(t * Math.PI) ** 0.5; const [a, b] = [(Math.random() - 0.5) * rough * free, (Math.random() - 0.5) * rough * free]; const w = wide * (0.6 + Math.random() * 0.6); const c = from.clone().addScaledVector(way, t).addScaledVector(across, a).addScaledVector(up, b); p.setXYZ(i * 2, c.x - across.x * w, c.y - across.y * w, c.z - across.z * w); p.setXYZ(i * 2 + 1, c.x + across.x * w, c.y + across.y * w, c.z + across.z * w); } p.needsUpdate = true; };
    this.glow(boltOf, geometry, color, life, power, () => shake(), (m, t, age) => { const beat = Math.floor(age / 0.045); if (beat !== last) { last = beat; shake(); } (m.material as THREE.ShaderMaterial).uniforms.power.value = power * (1 - t) * (0.6 + Math.random() * 0.6); }, 22);
  }

  /** Crystals, thorns or roots that break out of the ground. */
  spikes(x: number, z: number, radius: number, n: number, color: string, life: number, o: { high?: number; dark?: boolean; delay?: (far: number) => number; at?: [number, number][]; lean?: number } = {}): void {
    const material = new THREE.MeshLambertMaterial({ color: tone(color), emissive: tone(color), emissiveIntensity: o.dark ? 0.12 : 0.55, flatShading: true, transparent: !o.dark, opacity: o.dark ? 1 : 0.88 });
    const mesh = new THREE.InstancedMesh(SPIKE, material, n);
    mesh.castShadow = true;
    mesh.frustumCulled = false;
    const seeds = Array.from({ length: n }, (_, i) => { const a = Math.random() * 6.3; const r = Math.sqrt((i + 0.5) / n) * radius; const [px, pz] = o.at?.[i % o.at.length] ?? [Math.sin(a) * r, Math.cos(a) * r]; const far = Math.hypot(px, pz); return { x: x + px + (o.at ? (Math.random() - 0.5) * 0.5 : 0), z: z + pz + (o.at ? (Math.random() - 0.5) * 0.5 : 0), high: (o.high ?? 0.9) * (0.5 + Math.random() * 0.8), tilt: (Math.random() - 0.5) * 0.9 * (o.lean ?? 1), roll: (Math.random() - 0.5) * 0.9 * (o.lean ?? 1), late: o.delay?.(far) ?? 0 }; });
    const m = new THREE.Matrix4();
    const e = new THREE.Euler();
    this.put(mesh, life, (_t, _dt, age) => {
      seeds.forEach((s, i) => {
        const up = Math.min(1, Math.max(0, (age - s.late) / 0.13));
        const down = Math.max(0, Math.min(1, (life - age) / 0.3));
        const k = Math.max(0.001, (1 - (1 - up) ** 3) * down);
        m.compose(new THREE.Vector3(s.x, 0, s.z), this.turn.setFromEuler(e.set(s.tilt, 0, s.roll)), new THREE.Vector3(0.8 + s.high * 0.5, s.high * k, 0.8 + s.high * 0.5));
        mesh.setMatrixAt(i, m);
      });
      mesh.instanceMatrix.needsUpdate = true;
    }, () => { material.dispose(); mesh.dispose(); });
  }

  /** A burning rock on its way down. */
  rock(x: number, z: number, size: number, life: number, each: (x: number, y: number, z: number) => void, color = "#5a2a18", glow = "#ff5a1c"): void {
    const material = new THREE.MeshLambertMaterial({ color: tone(color), emissive: tone(glow), emissiveIntensity: 1.1, flatShading: true });
    const mesh = new THREE.Mesh(ROCK, material);
    mesh.castShadow = true;
    mesh.scale.setScalar(size);
    this.put(mesh, life, (t, dt) => { const u = t * t; mesh.position.set(x + 7 * (1 - u), 13 * (1 - u) + size * 0.4, z - 3 * (1 - u)); mesh.rotation.x += dt * 6; mesh.rotation.z += dt * 4; each(mesh.position.x, mesh.position.y, mesh.position.z); }, () => material.dispose());
  }

  /** Something that flies from one spot to another, drawn by whoever asks. */
  fly(from: THREE.Vector3, to: THREE.Vector3, seconds: number, arc: number, each: (at: THREE.Vector3, t: number, dt: number) => void, end?: () => void, mesh: THREE.Object3D = new THREE.Object3D()): void {
    const at = new THREE.Vector3();
    this.put(mesh, Math.max(0.05, seconds), (t, dt) => { const old = at.clone(); at.lerpVectors(from, to, t); at.y += Math.sin(t * Math.PI) * arc; mesh.position.copy(at); if (t > 0 && at.distanceToSquared(old) > 1e-6) mesh.lookAt(at.clone().multiplyScalar(2).sub(old)); each(at, t, dt); }, end);
  }
  private late: { at: number; run: () => void }[] = [];
  private clock = 0;
  /** Does something a moment later, on the same clock as everything else here. */
  after(seconds: number, run: () => void): void { const glass = lensNow(); this.late.push({ at: this.clock + seconds, run: glass ? () => through(glass, run) : run }); }

  step(dt: number): void {
    this.clock += dt;
    const due = this.late.filter((entry) => entry.at <= this.clock);
    if (due.length > 0) { this.late = this.late.filter((entry) => entry.at > this.clock); for (const { run } of due) run(); }
    const ended: Piece[] = [];
    for (const piece of [...this.pieces]) {
      piece.age += dt;
      const done = piece.age >= piece.life;
      piece.step(done ? 1 : piece.age / piece.life, dt, Math.min(piece.age, piece.life));
      if (done) ended.push(piece);
    }
    if (ended.length === 0) return;
    this.pieces = this.pieces.filter((piece) => piece.age < piece.life);
    for (const piece of ended) { this.group.remove(piece.mesh); piece.end?.(); }
  }
}
