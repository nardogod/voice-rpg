import * as THREE from "three";
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js";
import { bodyOf, joined, moves, PEOPLE, props, unpack } from "./models";
import { TILT } from "../art/lens";
import { heroAt, PEEK_DECL } from "./materials";

/** Something held in a hand or fixed to a bone. */
export interface Piece { /** Which addon of a costume it is. */ addon?: 1 | 2; bone: "handslot.r" | "handslot.l" | "head" | "chest" | "hips" | "root"; shape: THREE.BufferGeometry; at?: [number, number, number]; turn?: [number, number, number]; size?: number | [number, number, number]; glow?: boolean; /** How far down a tail it is: it follows the one before it. */ sway?: number }
/** How somebody is put together. The same plan is worn by everybody who looks alike. */
export interface Plan {
  key: string;
  /** A model with bones, or none for what only hops and floats about. */
  model?: string;
  still?: THREE.BufferGeometry;
  /** Tiles high. */
  tall: number;
  /** Parts of the model that show; the others stay in the chest. */
  shows?: RegExp;
  /** New colours for the squares of the paint sheet ("column,row"), or for the coats of a beast. */
  dye?: Record<string, string>;
  pieces?: Piece[];
  /** Seen through, in this colour. */
  ghost?: string;
  /** Broader or slimmer than the model. */
  broad?: number;
  long?: number;
  lift?: number;
  /** For what has no bones. */
  gait?: "hop" | "float" | "roll" | "waddle" | /** Bones above, a tail below. */ "swim";
  attack?: string;
  /** Fights with the shield in both hands: a rush behind it, and every third blow from above. */
  bash?: boolean;
  idle?: string;
  walk?: string;
  /** Bones made larger or smaller than they came: a smaller head makes a grown man. */
  bones?: Record<string, number>;
  /** A part of another model on the same bones, with its own paint: a helmet from the knight. */
  /** The head of its own stays off: the borrowed piece brings one. */
  headless?: boolean;
  borrow?: { model: string; part: string; dye: Record<string, string> };
  /** Leaning of the whole model, for those that were carved standing up. */
  pitch?: number;
}
export interface Act { x: number; y: number; face: number | null; strike: number; cast?: boolean; flash: number; gold: boolean; alpha: number; lift?: number; sits?: boolean; block?: boolean }

const NOISE3 = "float hh3(vec3 p){return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5);}float nn3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hh3(i),hh3(i+vec3(1,0,0)),f.x),mix(hh3(i+vec3(0,1,0)),hh3(i+vec3(1,1,0)),f.x),f.y),mix(mix(hh3(i+vec3(0,0,1)),hh3(i+vec3(1,0,1)),f.x),mix(hh3(i+vec3(0,1,1)),hh3(i+vec3(1,1,1)),f.x),f.y),f.z);}";
/** The light that catches the shoulders of whoever walks, and the shade at their feet. */
function alive(ghost: string | undefined, flat: boolean, map: THREE.Texture | null): THREE.MeshLambertMaterial {
  const material = new THREE.MeshLambertMaterial({ map, vertexColors: !map, flatShading: flat });
  if (ghost) { material.transparent = true; material.opacity = 0.72; material.emissive.set(ghost); material.emissiveIntensity = 0.35; }
  material.customProgramCacheKey = () => `alive${Boolean(ghost)}`;
  const tint = new THREE.Color(ghost ?? "#ffffff");
  material.onBeforeCompile = (s) => {
    s.uniforms.heroAt = heroAt; s.uniforms.ghost = { value: tint };
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vP;").replace("#include <project_vertex>", "#include <project_vertex>\nvP=(modelMatrix*vec4(transformed,1.)).xyz;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\n${PEEK_DECL}uniform vec3 ghost;${NOISE3}`)
      .replace("#include <map_fragment>", `#include <map_fragment>\n${ghost ? "" : ""}`)
      .replace("#include <color_fragment>", `#include <color_fragment>\n{vec3 c=diffuseColor.rgb;float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,.95);${ghost ? "c=mix(vec3(l)*1.4+.04,c,.35)*mix(vec3(1.),ghost,.75);" : ""}c*=.86+.2*nn3(vP*vec3(5.,3.,5.));c*=mix(.62,1.08,smoothstep(0.,1.3,vP.y));diffuseColor.rgb=c;}`)
      .replace("#include <opaque_fragment>", "{float edge=1.-abs(dot(normal,normalize(vViewPosition)));outgoingLight+=pow(edge,3.)*vec3(.20,.19,.17)*smoothstep(-.2,.7,normal.y);}\n#include <opaque_fragment>")
      .replace("varying vec3 vViewPosition;", "varying vec3 vViewPosition;");
  };
  return material;
}

const sheets = new Map<string, THREE.Texture>();
/** The paint sheet of a model with some squares painted over, light and shade kept. */
function sheet(name: string, base: THREE.Texture, dye: Record<string, string> | undefined): THREE.Texture {
  const key = name + JSON.stringify(dye ?? {});
  const known = sheets.get(key);
  if (known) return known;
  const image = base.image as HTMLImageElement | ImageBitmap;
  const canvas = document.createElement("canvas");
  canvas.width = image.width; canvas.height = image.height;
  const c = canvas.getContext("2d", { willReadFrequently: true })!;
  c.drawImage(image, 0, 0);
  const [w, h] = [canvas.width / 8, canvas.height / 4];
  for (const [square, color] of Object.entries(dye ?? {})) {
    const [i, j] = square.split(",").map(Number);
    const patch = c.getImageData(i * w, j * h, w, h);
    const { data } = patch;
    const [r, g, b] = new THREE.Color(color).convertLinearToSRGB().toArray().map((v) => v * 255);
    // The square goes from light at the top to dark at the foot; the new colour does the same.
    for (let y = 0; y < h; y += 1) { const shade = 1.24 - 0.62 * (y / h); for (let x = 0; x < w; x += 1) { const o = (y * w + x) * 4; data[o] = Math.min(255, r * shade); data[o + 1] = Math.min(255, g * shade); data[o + 2] = Math.min(255, b * (shade * 0.94 + 0.06)); } }
    c.putImageData(patch, i * w, j * h);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.flipY = false;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.generateMipmaps = false;
  texture.minFilter = texture.magFilter = THREE.LinearFilter;
  sheets.set(key, texture);
  return texture;
}

interface Sewn { skins: { bones: string; shape: THREE.BufferGeometry }[]; rigid: { bone: string; shape: THREE.BufferGeometry; matrix: THREE.Matrix4 }[]; high: number; wide: number; foot: number; map: THREE.Texture | null }
const sewn = new Map<string, Sewn>();
const GEAR = /Sword|Shield|Axe|Mug|Wand|Staff|Spellbook|Knife|Crossbow|Throwable|Helmet|Hat|Cape|Hood$|Cloak/;
const bonesKey = (mesh: THREE.SkinnedMesh) => mesh.skeleton.bones.map((bone) => bone.name).join();
/** Everything of a model that shows, as few lumps as can be. */
function sew(plan: Plan): Sewn | null {
  const gltf = bodyOf(plan.model!);
  if (!gltf) return null;
  const key = `${plan.model}|${plan.shows?.source ?? ""}${plan.headless ? "-" : ""}|${PEOPLE.includes(plan.model!) ? "" : JSON.stringify(plan.dye ?? {})}`;
  const known = sewn.get(key);
  if (known) return known;
  gltf.scene.updateMatrixWorld(true);
  const groups = new Map<string, THREE.BufferGeometry[]>();
  const rigid: Sewn["rigid"] = [];
  let map: THREE.Texture | null = null;
  const color = new THREE.Color();
  const human = PEOPLE.includes(plan.model!);
  const box = new THREE.Box3();
  gltf.scene.traverse((node) => {
    const mesh = node as THREE.SkinnedMesh;
    if (!mesh.isMesh) return;
    const own = mesh.name || mesh.parent!.name;
    const name = human && !/_|Sword|Shield|Axe|Mug|Wand|Staff|Spellbook|Knife|Crossbow|Throwable/.test(own) ? mesh.parent!.name : own;
    if (GEAR.test(name) && !/Head_Hooded/.test(name) && !plan.shows?.test(name)) return;
    const material = mesh.material as THREE.MeshStandardMaterial;
    if (material.map && human) map = material.map;
    const shape = unpack(mesh, null);
    if (!shape.attributes.normal) shape.computeVertexNormals();
    const n = shape.attributes.position.count;
    if (human) { shape.deleteAttribute("color"); if (!shape.attributes.uv) shape.setAttribute("uv", new THREE.Float32BufferAttribute(Array.from({ length: n * 2 }, (_, i) => (i % 2 ? 0.95 : 0.94)), 2)); }
    else {
      shape.deleteAttribute("uv"); shape.deleteAttribute("color");
      const coat = plan.dye?.[material.name];
      color.copy(coat ? new THREE.Color(coat) : material.color);
      shape.setAttribute("color", new THREE.Float32BufferAttribute(Array.from({ length: n * 3 }, (_, i) => [color.r, color.g, color.b][i % 3]), 3));
    }
    if (mesh.isSkinnedMesh) {
      const list = groups.get(bonesKey(mesh)) ?? [];
      if (!(plan.headless && /_Head$/.test(name))) { list.push(shape); groups.set(bonesKey(mesh), list); }
      mesh.computeBoundingBox(); box.union(mesh.boundingBox!.clone().applyMatrix4(mesh.matrixWorld));
    } else rigid.push({ bone: mesh.parent!.name, shape, matrix: /Hat/.test(name) ? mesh.matrix.clone().premultiply(new THREE.Matrix4().makeScale(0.8, 0.9, 0.8)) : mesh.matrix.clone() });
  });
  const skins = [...groups].map(([bones, list]) => ({ bones, shape: list.length > 1 ? joined(list.map((g) => (list.some((o) => !o.index) && g.index ? g.toNonIndexed() : g))) : list[0] }));
  const out = { skins, rigid, high: box.max.y - box.min.y, wide: Math.min(box.max.x - box.min.x, box.max.z - box.min.z), foot: box.min.y, map };
  sewn.set(key, out);
  return out;
}

const DISC = new THREE.CircleGeometry(1, 20).rotateX(-Math.PI / 2);
const DARK = new THREE.MeshBasicMaterial({ color: 0x0a0810, transparent: true, opacity: 0.3, depthWrite: false });
const PLAIN = (name: string) => name.replace(/[[\].:/]/g, "");
type Move = "idle" | "walk" | "run" | "strike" | "hurt" | "death" | "sit" | "cast";
const FINDS: Record<Move, RegExp> = { idle: /(^|_)Idle$|Flying$|^Swim$|ZombieIdle/, walk: /Walk(ing_A)?$|Flying$|^Swim$/, run: /Gallop$|Run(ning_A)?$/, strike: /Attack|Bite/, hurt: /HitReact|HitRecieve|_Hit$|Hit_A/, death: /Death/, sit: /Sit/, cast: /Spellcast_Shoot/ };

const SQUASH = Math.sqrt(1 - TILT * TILT);
const LIMBS: Record<string, number> = { lowerlegl: 1.16, lowerlegr: 1.16, footl: 1.14, footr: 1.14, chest: 1.06, lowerarml: 1.06, lowerarmr: 1.06 };
const turnTo = (from: number, to: number, k: number) => { const d = Math.atan2(Math.sin(to - from), Math.cos(to - from)); return from + d * k; };

/** Somebody with a body: it stands, walks, strikes, flinches and falls. */
export class Body3 {
  readonly group = new THREE.Group();
  readonly key: string;
  stamp = 0;
  /** Seconds since it fell; below 0 while it stands. */
  fallen = -1;
  private readonly inner = new THREE.Group();
  private readonly wears: THREE.MeshLambertMaterial[] = [];
  private readonly shaped: [bone: THREE.Object3D, size: number][] = [];
  private readonly longer: { bone: THREE.Object3D; k: number; raw: THREE.Vector3; put: THREE.Vector3 }[] = [];
  private rise = 0;
  private standing = 1;
  private readonly shade = new THREE.Mesh(DISC, DARK);
  private readonly mixer: THREE.AnimationMixer | null = null;
  private readonly acts = new Map<string, THREE.AnimationAction>();
  private now: THREE.AnimationAction | null = null;
  private heading = 0;
  private wasAt: { x: number; y: number } | null = null;
  private pace = 0;
  private busy = 0;
  private wasStriking = -1;
  private wasFlash = 0;
  private age = Math.random() * 9;
  private blow = 0;

  readonly plan: Plan;

  constructor(plan: Plan) {
    this.plan = plan;
    this.key = plan.key;
    const { inner } = this;
    this.group.add(inner, this.shade);
    this.shade.position.y = 0.045;
    this.shade.renderOrder = 4;
    if (plan.still) {
      const wear = alive(plan.ghost, true, null);
      this.wears.push(wear);
      plan.still.computeBoundingBox();
      const { max, min } = plan.still.boundingBox!;
      const mesh = new THREE.Mesh(plan.still, wear);
      mesh.castShadow = !plan.ghost; mesh.receiveShadow = true;
      mesh.scale.setScalar(plan.tall / (max.y - min.y));
      inner.add(mesh);
      for (const { shape } of plan.pieces ?? []) { const bright = new THREE.Mesh(shape, GLOWS); bright.scale.copy(mesh.scale); inner.add(bright); }
      const wide = (max.x - min.x) * mesh.scale.x;
      this.shade.scale.set(wide * 0.42, 1, wide * 0.32);
      return;
    }
    const parts = sew(plan)!;
    const gltf = bodyOf(plan.model!)!;
    const scene = clone(gltf.scene) as THREE.Group;
    const human = PEOPLE.includes(plan.model!);
    const wear = alive(plan.ghost, false, human && parts.map ? sheet(plan.model!, parts.map, plan.dye) : null);
    this.wears.push(wear);
    const old: THREE.Object3D[] = [];
    const placed = new Set<string>();
    const names = new Map<string, THREE.Object3D>();
    scene.traverse((node) => { if (!names.has(PLAIN(node.name))) names.set(PLAIN(node.name), node); });
    scene.traverse((node) => {
      const mesh = node as THREE.SkinnedMesh;
      if (!mesh.isMesh) return;
      const bones = mesh.isSkinnedMesh ? bonesKey(mesh) : "";
      const skin = mesh.isSkinnedMesh && !placed.has(bones) ? parts.skins.find((entry) => entry.bones === bones) : undefined;
      if (!skin) { old.push(mesh); return; }
      placed.add(bones);
      mesh.geometry = skin.shape;
      mesh.material = wear;
      mesh.visible = true;
      mesh.castShadow = !plan.ghost; mesh.receiveShadow = true;
      mesh.frustumCulled = false;
    });
    for (const mesh of old) mesh.removeFromParent();
    for (const { bone, shape, matrix } of parts.rigid) {
      const mesh = new THREE.Mesh(shape, wear);
      mesh.castShadow = !plan.ghost;
      mesh.applyMatrix4(matrix);
      (names.get(PLAIN(bone)) ?? scene).add(mesh);
    }
    const small: Record<string, number> = { ...(human ? { head: 0.88 } : {}), ...plan.bones };
    for (const [bone, grow] of Object.entries(small)) { const node = names.get(PLAIN(bone)); if (node) this.shaped.push([node, grow]); }
    const size = plan.tall / parts.high * (human ? 1.08 : 1);
    // Carved as toys, they are drawn out to the build of grown people.
    if (human) for (const [bone, k] of Object.entries(LIMBS)) { const node = names.get(bone); if (node) { this.longer.push({ bone: node, k, raw: node.position.clone(), put: new THREE.Vector3(NaN) }); if (bone === "lowerlegl" || bone === "footl") this.rise += node.position.length() * (k - 1) * size; } }
    let own: THREE.MeshLambertMaterial | null = null;
    for (const { bone, shape, at = [0, 0, 0], turn = [0, 0, 0], size: grow = 1, glow, sway } of plan.pieces ?? []) {
      if (!own && !glow) { own = alive(plan.ghost, true, null); this.wears.push(own); }
      const mesh = new THREE.Mesh(shape, glow ? GLOWS : own!);
      mesh.castShadow = !glow && !plan.ghost;
      if (sway !== undefined) this.tail.push({ mesh, sway, at: [at[0], at[1], at[2]] });
      mesh.position.set(at[0], at[1], at[2]); mesh.rotation.set(turn[0], turn[1], turn[2]);
      if (typeof grow === "number") mesh.scale.setScalar(grow); else mesh.scale.set(...grow);
      (bone === "root" ? scene : names.get(PLAIN(bone)) ?? names.get("Head") ?? scene).add(mesh);
    }
    scene.position.y = -parts.foot * size;
    scene.scale.set(size * (plan.broad ?? 1), size, size * (plan.long ?? plan.broad ?? 1));
    scene.rotation.x = plan.pitch ?? 0;
    inner.add(scene);
    const { borrow } = plan;
    if (borrow) {
      const giver = bodyOf(borrow.model);
      giver?.scene.updateMatrixWorld(true);
      giver?.scene.traverse((node) => {
        const from = node as THREE.Mesh;
        if (!from.isMesh || (from.name !== borrow.part && from.parent!.name !== borrow.part)) return;
        const paint = (from.material as THREE.MeshStandardMaterial).map;
        if (!paint) return;
        const wearing = alive(plan.ghost, false, sheet(borrow.model, paint, borrow.dye));
        this.wears.push(wearing);
        // A hood is sewn to its body: it is taken to where the head of that body stands.
        const neck = giver.scene.getObjectByName("head");
        const sewn = from as THREE.SkinnedMesh;
        const shape = unpack(from, sewn.isSkinnedMesh ? null : from.matrix);
        if (sewn.isSkinnedMesh && neck) {
          // Packed numbers only mean something once the bones have placed them.
          sewn.skeleton.update();
          const [spot, back] = [new THREE.Vector3(), neck.matrixWorld.clone().invert().multiply(sewn.matrixWorld)];
          const position = shape.attributes.position as THREE.BufferAttribute;
          for (let i = 0; i < position.count; i += 1) { sewn.getVertexPosition(i, spot); spot.applyMatrix4(back); position.setXYZ(i, spot.x, spot.y, spot.z); }
          shape.computeVertexNormals();
        }
        const mesh = new THREE.Mesh(shape, wearing);
        mesh.castShadow = true;
        names.get("head")?.add(mesh);
      });
    }
    const wide = plan.tall * (human ? 0.24 : Math.min(0.42, (0.4 * parts.wide) / parts.high)) * (plan.broad ?? 1);
    this.shade.scale.set(wide * 1.15, 1, wide * 0.85);
    this.mixer = new THREE.AnimationMixer(scene);
    for (const clip of human ? moves() : gltf.animations) this.acts.set(clip.name, this.mixer.clipAction(clip));
    this.play(this.clip("idle"));
    this.mixer.update(this.age);
    this.shape();
  }
  /** The moves know nothing of our proportions, so they are put right after every one. */
  private shape(): void {
    // A move that stands still leaves our own numbers in place, so the carved ones are kept aside.
    for (const long of this.longer) { const { position } = long.bone; if (!position.equals(long.put)) long.raw.copy(position); position.copy(long.raw).multiplyScalar(long.k); long.put.copy(position); }
    for (const [bone, size] of this.shaped) bone.scale.setScalar(size);
  }

  /** The name of the clip for a move, whatever the model calls it. */
  private clip(move: Move): string | null {
    const wanted = move === "strike" ? this.plan.attack : move === "idle" ? this.plan.idle : move === "walk" ? this.plan.walk : undefined;
    if (wanted && this.acts.has(wanted)) return wanted;
    for (const name of this.acts.keys()) if (FINDS[move].test(name)) return name;
    if (move === "run") return this.clip("walk");
    if (move === "walk") for (const name of this.acts.keys()) if (/Jump$/.test(name)) return name;
    return null;
  }
  private play(name: string | null, once = 0, speed = 1): void {
    const act = name ? this.acts.get(name) : undefined;
    if (!act) return;
    if (this.now === act && !once) { act.timeScale = speed; return; }
    act.reset().setEffectiveWeight(1).fadeIn(once ? 0.07 : 0.16);
    act.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, once ? 1 : Infinity);
    act.clampWhenFinished = once > 0;
    act.timeScale = once ? act.getClip().duration / once : speed;
    act.play();
    if (this.now && this.now !== act) this.now.fadeOut(once ? 0.07 : 0.16);
    this.now = act;
  }

  private readonly tail: { mesh: THREE.Mesh; sway: number; at: [number, number, number] }[] = [];
  /** Seconds since the last blow began, and how many there were. */
  private struck = 9;
  private blows = 0;
  private glide = 0;
  private stroke = 0;
  private get slams(): boolean { return this.blows % 3 === 0; }

  /** From the feet to over the head as the camera sees it, in tiles. */
  get high(): number { const { plan } = this; return ((plan.tall * (plan.model && PEOPLE.includes(plan.model) ? 1.12 : 1) + (plan.lift ?? 0)) * SQUASH) + 0.12; }

  /** One picture further. */
  step(act: Act, dt: number): void {
    const { plan } = this;
    this.age += dt;
    const from = this.wasAt ?? act;
    const [dx, dy] = [act.x - from.x, act.y - from.y];
    const gone = Math.hypot(dx, dy);
    this.wasAt = { x: act.x, y: act.y };
    const speed = gone > 1.5 ? 0 : gone / dt;
    // A step at a time makes the pace jump about; it is smoothed over a few pictures.
    this.pace += (speed - this.pace) * Math.min(1, dt * (speed > this.pace ? 18 : 9));
    const walks = this.pace > 0.35;
    if (act.strike >= 0 && act.face !== null) this.heading = act.face;
    else if (walks && gone > 0.002 && gone < 1.5 && act.strike < 0) this.heading = Math.atan2(dx, dy);
    else if (!walks && act.face !== null) this.heading = act.face;
    this.group.rotation.y = this.wasAt && this.age > 0 ? turnTo(this.group.rotation.y, this.heading, Math.min(1, dt * 13)) : this.heading;
    this.group.position.set(act.x, 0, act.y + 0.12);

    this.busy = Math.max(0, this.busy - dt);
    const strikes = act.strike >= 0 && (this.wasStriking < 0 || act.strike < this.wasStriking);
    if (strikes) { this.busy = 0.46; this.blow = 1; this.struck = 0; this.blows += 1; if (plan.bash && !act.cast) this.play(this.slams ? "2H_Melee_Attack_Chop" : "Block", this.slams ? 0.5 : 0.6); else this.play(act.cast ? this.clip("cast") ?? this.clip("strike") : this.clip("strike"), 0.5); }
    else if (act.flash > this.wasFlash + 0.2 && this.busy <= 0 && !walks) { this.busy = 0.26; this.play(this.clip("hurt"), 0.32); }
    this.wasStriking = act.strike;
    this.wasFlash = act.flash;
    this.blow = Math.max(0, this.blow - dt * 2.6);
    this.struck += dt;
    if (this.busy <= 0) {
      if (act.sits) this.play(this.clip("sit"));
      else if (!walks || plan.gait === "swim") this.play(this.clip("idle"));
      else if (this.pace > 3.1) this.play(this.clip("run"), 0, Math.min(1.7, this.pace / 4.3));
      else this.play(this.clip("walk"), 0, Math.min(2, Math.max(0.7, this.pace / 1.7)));
    }
    this.mixer?.update(dt);
    this.shape();

    // What has no legs still has a way of its own to get about.
    const { inner } = this;
    const beat = this.age * (walks ? 9 : 2.4);
    let high = (plan.lift ?? 0) + (act.lift ?? 0);
    if (plan.gait === "hop") { const jump = walks ? Math.abs(Math.sin(beat)) : 0; high += jump * 0.28; const press = walks ? 0.88 + jump * 0.2 : 1 + Math.sin(beat) * 0.025; inner.scale.set(1 / Math.sqrt(press), press, 1 / Math.sqrt(press)); }
    else if (plan.gait === "float") { high += 0.18 + Math.sin(this.age * 2.1) * 0.08; inner.rotation.z = Math.sin(this.age * 1.6) * 0.06; }
    else if (plan.gait === "roll") inner.rotation.z = walks ? Math.sin(beat) * 0.2 : Math.sin(beat) * 0.02;
    else if (plan.gait === "waddle") { inner.rotation.z = walks ? Math.sin(beat) * 0.13 : 0; high += walks ? Math.abs(Math.cos(beat)) * 0.06 : 0; }
    else if (plan.gait === "swim") {
      // Leaning into the current, with a wave that starts at the hips and ends in the fluke.
      this.glide += (Math.min(1, this.pace / 2.2) - this.glide) * Math.min(1, dt * 5);
      this.stroke += dt * (2.2 + this.glide * 5.2);
      high += 0.07 + this.glide * 0.06 + Math.sin(this.age * 1.9) * 0.035;
      this.swim();
    }
    if ((plan.gait && plan.gait !== "swim") || !this.clip("strike")) { const lunge = Math.sin(Math.min(1, this.blow) * Math.PI); inner.rotation.x = lunge * 0.42; inner.position.z = lunge * 0.25; }
    // The whole body goes behind the shield: it leans back, throws itself forward, and stops against whoever is there.
    if (plan.bash) {
      const t = Math.min(1, this.struck / 0.5);
      const push = t < 0.26 ? -0.2 * Math.sin((t / 0.26) * Math.PI * 0.5) : t < 0.44 ? -0.2 + 0.78 * (1 - (1 - (t - 0.26) / 0.18) ** 2) : 0.58 * (1 - (t - 0.44) / 0.56) ** 1.6;
      inner.position.z = push;
      inner.rotation.x = push * (this.slams ? 0.75 : 0.42);
      inner.rotation.y = this.slams ? 0 : -push * 0.9;
      if (this.slams && t < 0.44) high += Math.sin((t / 0.44) * Math.PI) * 0.34;
    }
    this.standing += ((act.sits ? 0.25 : 1) - this.standing) * Math.min(1, dt * 6);
    inner.position.y = high + this.rise * this.standing;
    this.wear(act.flash, act.gold, act.alpha);
  }

  /** Puts the tail where the stroke has it. */
  private swim(): void {
    this.inner.rotation.x = this.glide * 0.34;
    this.inner.rotation.z = Math.sin(this.stroke * 0.5) * 0.035;
    for (const { mesh, sway, at } of this.tail) {
      const wave = Math.sin(this.stroke - sway * 0.75) * (0.035 + this.glide * 0.05) * sway;
      mesh.position.set(at[0] + wave - this.glide * sway * 0.11, at[1] + this.glide * sway * 0.055, at[2] - this.glide * sway * 0.18);
      mesh.rotation.y = wave * 0.9;
    }
  }

  /** Holds still at one moment of a move, for a picture. */
  pose(move: "idle" | "strike" | "walk", at: number, face: number): void {
    const swims = this.plan.gait === "swim";
    const name = this.clip(swims && move === "walk" ? "idle" : move);
    const act = name ? this.acts.get(name) : undefined;
    this.mixer?.stopAllAction();
    if (act) { act.reset().setEffectiveWeight(1).play(); act.time = act.getClip().duration * Math.min(0.98, at); }
    this.mixer?.update(0);
    this.shape();
    const lunge = !act && move === "strike" ? Math.sin(at * Math.PI) : 0;
    this.inner.position.set(0, (this.plan.lift ?? 0) + this.rise, lunge * 0.25);
    this.inner.rotation.x = lunge * 0.42;
    if (swims) { this.glide = move === "walk" ? 0.7 : 0; this.stroke = at * Math.PI * 2; this.swim(); }
    this.group.rotation.y = face;
    this.shade.visible = false;
    this.wear(0, false, 1);
  }

  private wear(flash: number, gold: boolean, alpha: number): void {
    for (const wear of this.wears) {
      const faint = alpha < 0.98 || Boolean(this.plan.ghost);
      if (wear.transparent !== faint) { wear.transparent = faint; wear.needsUpdate = true; }
      wear.opacity = this.plan.ghost ? 0.74 * alpha : alpha;
      if (flash > 0) { wear.emissive.set(gold ? 0xffb020 : 0xffe8d8); wear.emissiveIntensity = flash * (gold ? 0.9 : 0.5); }
      else if (this.plan.ghost) { wear.emissive.set(this.plan.ghost); wear.emissiveIntensity = 0.28; }
      else wear.emissiveIntensity = 0;
    }
  }

  /** Falls, lies there and sinks. Says whether it is still to be seen. */
  fall(dt: number): boolean {
    if (this.fallen < 0) { this.fallen = 0; this.play(this.clip("death"), 0.8); this.wear(0, false, 1); }
    this.fallen += dt;
    this.mixer?.update(dt);
    this.shape();
    const { inner } = this;
    if (!this.clip("death")) { const t = Math.min(1, this.fallen / 0.45); inner.rotation.z = t * t * 1.45; inner.position.y = 0.1; }
    else inner.position.y = this.rise * Math.max(0, 1 - this.fallen / 0.6);
    const sink = Math.max(0, this.fallen - 1.9);
    this.group.position.y = -sink * 0.9;
    this.shade.visible = sink <= 0;
    return this.fallen < 3;
  }
  drop(): void { for (const wear of this.wears) wear.dispose(); this.mixer?.stopAllAction(); }
}
export const GLOWS = new THREE.MeshBasicMaterial({ vertexColors: true });
/** Whether everything this plan needs is here. */
export const isReady = (plan: Plan): boolean => Boolean(plan.still) || sew(plan) !== null;
export { props };
