import * as THREE from "three";
import { MAP_H, MAP_W, VIEW_H, VIEW_W, hasSky, isRoom, isTurned, sheetOf } from "../content/data";
import { daylight } from "../player/light";
import { isOpenNow } from "../art/props";
import { lens, rowsSeen, TILT } from "../art/lens";
import { view } from "../art/render";
import { qualityNow, type Quality } from "../art/quality";
import type { Buff } from "../battle/state";
import { TURN, type Happening } from "../battle/engine";
import type { GameState } from "../types";
import { Body3, isReady, type Plan } from "./body";
import { Figure3, type Block, type Look } from "./figure";
import { dressPlan, monsterPlan } from "./plans";
import { Stand3 } from "./stand";
import { thingOf } from "./things";
import { BEYOND, SEA, parcelInSteps, seaOf, type Parcel } from "./land";
import { Magic } from "./magic";
import { climateAt } from "../art/grim";
import { PAINT, clock, heroAt, rimOf } from "./materials";

/** From the best picture down to the one an old machine can still draw. */
const MOST_POINTS = 2_600_000;
const GRADES = [{ sharp: 1.5, shadow: 2048, rich: 1 }, { sharp: 1, shadow: 1024, rich: 0.6 }, { sharp: 0.75, shadow: 0, rich: 0.35 }];
/** A phone has small, slow and hot hands: fewer points, and steady 30 pictures a second rather than 45 that stumble. `gap` is the least time between two. */
const PHONE_POINTS = 1_100_000, GRADE_KEY = "voice-rpg-grade";
const PHONE_GRADES = [{ sharp: 1.5, shadow: 1024, rich: 0.6, gap: 0 }, { sharp: 1.05, shadow: 512, rich: 0.5, gap: 0 }, { sharp: 1.05, shadow: 512, rich: 0.4, gap: 32 }, { sharp: 0.8, shadow: 0, rich: 0.3, gap: 32 }, { sharp: 0.58, shadow: 0, rich: 0.15, gap: 32 }];
/** The light of day and of the lamps, multiplied over the finished picture. */
const VEIL = new THREE.ShaderMaterial({
  uniforms: { map: { value: null } }, depthTest: false, depthWrite: false, toneMapped: false, transparent: true,
  blending: THREE.CustomBlending, blendSrc: THREE.DstColorFactor, blendDst: THREE.ZeroFactor, blendEquation: THREE.AddEquation,
  vertexShader: "varying vec2 at; void main() { at = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
  fragmentShader: "uniform sampler2D map; varying vec2 at; void main() { gl_FragColor = vec4(texture2D(map, at).rgb, 1.0); }",
});

/** The 2.5D picture: a real scene seen by a camera that never turns, with the drawings of the game standing in it. */
export class World3 {
  readonly magic = new Magic();
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.OrthographicCamera(-12, 12, 8, -8, 1, 160);
  private readonly sky = new THREE.HemisphereLight(0xf4f8ff, 0x7c6c58, 2);
  private readonly sun = new THREE.DirectionalLight(0xfff0d8, 2.4);
  private readonly flares: THREE.PointLight[];
  private readonly veil = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), VEIL);
  private readonly over = new THREE.Scene();
  private veilMap: THREE.CanvasTexture | null = null;
  private readonly phone: boolean;
  private readonly lamps = [0, 1].map(() => new THREE.PointLight(0xffffff, 0, 9, 1.4));
  private readonly sea = new THREE.Mesh(new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), SEA);
  private readonly ring = new THREE.Mesh(new THREE.RingGeometry(0.44, 0.54, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#ff5252", transparent: true, opacity: 0.95, depthWrite: false }));
  private readonly own = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.56, 36).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#a8dcff", transparent: true, opacity: 0.85, depthWrite: false }));
  /** Under the friend the player has chosen. */
  private readonly mate = new THREE.Mesh(new THREE.RingGeometry(0.46, 0.57, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#5af0a0", transparent: true, opacity: 0.95, depthWrite: false }));
  /** Everybody whose blessings show. */
  folk: { key: string; x: number; y: number; auras: readonly Buff[]; shine?: number; glory?: number; face?: number; tint?: string; bash?: boolean }[] = [];
  mateAt: { x: number; y: number } | null = null;
  /** The turn: it fills while the arm gets ready for the next blow. */
  private readonly turn = new THREE.Mesh(new THREE.RingGeometry(0.57, 0.67, 48, 1, Math.PI / 2, Math.PI * 2).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#ffd060", transparent: true, opacity: 0.95, depthWrite: false }));
  private readonly parcels = new Map<string, Parcel & { used: number }>();
  private readonly figures = new Map<string, Figure3>();
  private readonly bodies = new Map<string, Body3>();
  private readonly fallen: Body3[] = [];
  private readonly stands = new Map<string, Stand3>();
  private readonly blocks = new Map<string, THREE.Mesh>();
  private last = 0;
  /** How grim the place is, 0 to 1; it turns slowly as one walks out of it. */
  private gloom = -1;
  private frame = 0;
  private slow = 16;
  private grade = 0;
  private since = 0;
  private width = 0;
  private height = 0;
  /** Anything but "auto" stays where the player put it. */
  private quality = qualityNow();
  private get grades() { return this.phone ? PHONE_GRADES : GRADES; }
  /** The least time between two pictures, in ms. */
  get gap(): number { return this.phone ? PHONE_GRADES[this.grade].gap : 0; }

  constructor(canvas: HTMLCanvasElement, phone = false) {
    this.phone = phone;
    this.flares = phone ? this.lamps.slice(0, 1) : this.lamps;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: !phone, powerPreference: "high-performance" });
    this.renderer.shadowMap.enabled = true;
    // Asking each program whether it is well made stops the phone for a moment every time something new comes into view.
    this.renderer.debug.checkShaderErrors = import.meta.env?.DEV ?? false;
    this.renderer.shadowMap.type = phone ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.setClearColor(0x07050c);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.bias = -0.0008;
    this.sun.shadow.normalBias = 0.05;
    Object.assign(this.sun.shadow.camera, { left: -20, right: 20, top: 18, bottom: -18, near: 1, far: 70 });
    this.over.add(this.veil);
    this.veil.frustumCulled = false;
    // A phone starts one step above where it came to rest the last time, and need not stumble all the way down again.
    const rest = phone ? Number((() => { try { return localStorage.getItem(GRADE_KEY); } catch { return 0; } })()) || 0 : 0;
    this.toGrade(this.quality === "light" ? (phone ? 3 : 1) : this.quality === "high" ? 0 : Math.max(0, Math.min(PHONE_GRADES.length, rest) - 1));
    this.sea.position.y = -0.28;
    this.ring.position.y = 0.07;
    this.ring.renderOrder = 7;
    this.scene.add(this.sky, this.sun, this.sun.target, ...this.flares, this.sea, this.ring, this.own, this.turn, this.mate, this.magic.group);
  }

  private fit(): void {
    // Asking the page for the size makes it lay itself out again: now and then is enough.
    if (this.width > 0 && this.frame % 15 !== 0) return;
    const canvas = this.renderer.domElement;
    const [width, height] = [canvas.clientWidth || 960, canvas.clientHeight || 640];
    lens.shape = width / height;
    const sharp = Math.min(window.devicePixelRatio || 1, 2) * this.grades[this.grade].sharp / 1.5 * (window.devicePixelRatio < 1.3 ? 1.25 : 1);
    // A picture over the whole page has many more points to paint: past this many the eye does not see the difference.
    const wide = Math.round(Math.min(width * sharp, Math.sqrt((this.phone ? PHONE_POINTS : MOST_POINTS) * lens.shape)));
    const high = Math.round(wide / lens.shape);
    if (wide === this.width && high === this.height) return;
    this.width = wide;
    this.height = high;
    this.renderer.setSize(wide, high, false);
  }
  /** Steps down when frames take too long, and stays there. */
  private pace(now: number, took: number): void {
    if (took <= 0 || took > 400) return;
    this.slow = this.slow * 0.96 + took * 0.04;
    this.since += took;
    void now;
    if (this.quality !== "auto" || this.since < (this.phone ? 2500 : 4000) || this.grade >= this.grades.length - 1) return;
    // A phone that cannot keep 45 a second goes down at once; one that is held at 30 goes down when it misses them.
    if (this.slow <= (this.phone ? (this.gap > 0 ? 40 : 22) : 34)) return;
    this.toGrade(this.grade + 1);
    if (this.phone) try { localStorage.setItem(GRADE_KEY, String(this.grade)); } catch { /* private window */ }
  }
  setQuality(quality: Quality): void {
    this.quality = quality;
    this.toGrade(quality === "light" ? (this.phone ? 3 : 1) : 0);
  }
  private toGrade(grade: number): void {
    this.grade = grade;
    this.since = 0;
    this.slow = 16;
    const { shadow, rich } = this.grades[grade];
    this.magic.sparks.rich = rich;
    this.sun.castShadow = shadow > 0;
    if (shadow > 0) { this.sun.shadow.mapSize.set(shadow, shadow); this.sun.shadow.map?.dispose(); this.sun.shadow.map = null; }
    this.width = 0;
  }

  /** The pieces of land still being made. */
  private readonly coming = new Map<string, Generator<void, Parcel>>();
  /** Goes on with a piece for so many milliseconds; gives it back once it is whole. */
  private made(key: string, col: number, row: number, now: number, ms: number): (Parcel & { used: number }) | null {
    let work = this.coming.get(key);
    if (!work) this.coming.set(key, (work = parcelInSteps(col, row)));
    const until = performance.now() + ms;
    do {
      const step = work.next();
      if (!step.done) continue;
      this.coming.delete(key);
      const piece = { ...step.value, used: now };
      this.parcels.set(key, piece);
      this.scene.add(piece.group);
      return piece;
    } while (performance.now() < until);
    return null;
  }
  /** What lies just past the picture is made before anybody gets there, a little in every frame. */
  private ahead(now: number, west: number, east: number, north: number, south: number, middle: number): void {
    if (isRoom(middle) || this.frame < 30) return;
    const [cx, cy] = [view.x + lens.w / 2, view.y + rowsSeen() / 2];
    let next: { key: string; col: number; row: number; far: number } | null = null;
    for (let row = north - 1; row <= south + 1; row += 1) for (let col = west - 1; col <= east + 1; col += 1) {
      const top = row * VIEW_H;
      if (col < 0 || row < 0 || col * VIEW_W >= MAP_W || top >= MAP_H || sheetOf(top) !== sheetOf(middle)) continue;
      const key = `${col},${row}`;
      const known = this.parcels.get(key);
      if (known) { if (known.used !== now) known.used = Math.max(known.used, now - 1); continue; }
      const far = Math.max(Math.abs((col + 0.5) * VIEW_W - cx) / VIEW_W, Math.abs((row + 0.5) * VIEW_H - cy) / VIEW_H);
      if (!next || far < next.far) next = { key, col, row, far };
    }
    if (this.coming.size > 12) for (const key of [...this.coming.keys()].slice(0, 6)) if (key !== next?.key) this.coming.delete(key);
    if (!next) return;
    const piece = this.made(next.key, next.col, next.row, now, Math.min(10, Math.max(2, this.slow * 0.12)));
    if (!piece) return;
    piece.group.visible = false;
    for (const sheet of piece.sheets) this.renderer.initTexture(sheet);
  }
  private land(now: number): Parcel[] {
    const rows = rowsSeen();
    const [west, east] = [Math.floor(Math.max(0, view.x - 1) / VIEW_W), Math.floor(Math.min(MAP_W - 1, view.x + lens.w + 1) / VIEW_W)];
    const [north, south] = [Math.floor(Math.max(0, view.y - 1) / VIEW_H), Math.floor(Math.min(MAP_H - 1, view.y + rows + 3) / VIEW_H)];
    const middle = Math.floor(view.y + rows / 2);
    const seen: Parcel[] = [];
    let made = 0;
    for (let row = north; row <= south; row += 1) for (let col = west; col <= east; col += 1) {
      const top = row * VIEW_H;
      if (isRoom(middle) ? !isRoom(top) || col !== Math.floor((view.x + lens.w / 2) / VIEW_W) || row !== Math.floor(middle / VIEW_H) : sheetOf(top) !== sheetOf(middle)) continue;
      const key = `${col},${row}`;
      let piece = this.parcels.get(key);
      if (!piece) {
        // The first picture needs all of them; while walking, one a frame is enough.
        if (made > 0 && this.frame > 3) continue;
        made += 1;
        // It was being made already: what is left of it, now.
        piece = this.made(key, col, row, now, Infinity)!;
      }
      piece.used = now;
      piece.group.visible = true;
      for (const tuft of piece.lawn) tuft.visible = this.grade < (this.phone ? 3 : 2);
      seen.push(piece);
    }
    if (made === 0) this.ahead(now, west, east, north, south, middle);
    for (const [key, piece] of this.parcels) {
      if (piece.used === now) continue;
      piece.group.visible = false;
      if (this.parcels.size > (this.phone ? 20 : 34) && now - piece.used > 4000) { this.scene.remove(piece.group); piece.drop(); this.parcels.delete(key); }
    }
    return seen;
  }

  /** What somebody looks like. */
  private planOf(who: NonNullable<Look["who"]>): Plan | null { return "beast" in who ? monsterPlan(who.beast) : dressPlan(who.gear, who.body, who.cape, who.ghost, who.costume); }
  private move(look: Look, dt: number): void {
    const plan = this.planOf(look.who!);
    if (!plan || !isReady(plan)) return;
    let body = this.bodies.get(look.key);
    // The beast that has just fallen is the body that stays on the ground: it does not fall twice.
    if (!body && look.down && look.key.startsWith("c")) { const was = `m${look.key.slice(1)}`; const old = this.bodies.get(was); if (old && old.stamp !== this.frame) { this.bodies.delete(was); this.bodies.set(look.key, old); body = old; } }
    if (body && (body.key !== plan.key || (body.fallen >= 0 && !look.down))) { this.scene.remove(body.group); body.drop(); body = undefined; }
    if (!body) { body = new Body3(plan); this.bodies.set(look.key, body); this.scene.add(body.group); }
    body.stamp = this.frame;
    body.group.scale.setScalar(look.size ?? 1);
    if (look.down) { body.fall(Math.min(dt, Math.max(0, 1.7 - body.fallen))); return; }
    body.step({ x: look.x, y: look.y, face: look.face ?? null, strike: look.strike ?? -1, cast: look.cast, flash: look.flash ?? 0, gold: Boolean(look.gold), alpha: look.alpha ?? 1, lift: look.lift }, dt);
  }
  /** How high somebody stands in the picture, in tiles, for what is written over their heads. */
  highOf(key: string): number { return this.bodies.get(key)?.high ?? 1.4; }

  draw(state: GameState, looks: Look[], blocks: Block[], hero: { x: number; y: number }, target: { x: number; y: number } | null, now: number, fresh: readonly Happening[]): void {
    const dt = Math.min(0.06, Math.max(0.001, (now - this.last) / 1000));
    this.pace(now, now - this.last);
    this.last = now;
    this.frame += 1;
    this.fit();
    clock.value = (now / 1000) % 1000;
    heroAt.value.set(hero.x, hero.y);
    const rows = rowsSeen();
    const { magic } = this;
    const [cx, cz] = [view.x + lens.w / 2 - 0.5, view.y + rows / 2 - 0.5];

    const pieces = this.land(now);
    const wall = Date.now();
    const sky = hasSky(state.player.x, state.player.y);
    const day = daylight(wall);
    // The map of light over the picture brings the night; the scene itself only gets cooler and softer.
    this.sun.intensity = sky ? 2.1 + day * 1.9 : 1.3;
    this.sun.color.set(sky ? (day > 0.6 ? 0xfff2dc : 0xffd0a8) : 0xd8d0f0);
    this.sky.intensity = sky ? 1.75 : 2.7;
    const wanted = climateAt(hero.x, hero.y)?.cloud ?? 0;
    this.gloom = this.gloom < 0 ? wanted : this.gloom + (wanted - this.gloom) * Math.min(1, dt * 1.2);
    rimOf.value = 1;
    if (this.gloom > 0) { this.sun.intensity *= 1 + 0.1 * this.gloom; this.sky.intensity *= 1 - 0.1 * this.gloom; }
    const texel = 40 / this.sun.shadow.mapSize.x;
    const [sx, sz] = [Math.round(cx / texel) * texel, Math.round(cz / texel) * texel];
    this.sun.position.set(sx - 13, 24, sz + 7);
    this.sun.target.position.set(sx, 0, sz);
    const night = day < 0.6 || !sky;
    for (const piece of pieces) for (const pane of piece.panes) pane.visible = piece.grim || night || day < 0.95;

    const all = [...looks];
    for (const piece of pieces) for (const { tile, x, y } of piece.live) { const thing = thingOf(tile, x, y, isOpenNow(tile, x, y)); if (thing) all.push({ key: `t${x},${y}`, thing, x, y: y + (tile === "cave_wall" ? 0.5 : 0) }); }
    for (const look of all) {
      if (look.who) this.move(look, dt);
      else if (look.thing || look.plant) {
        let stand = this.stands.get(look.key);
        if (!stand) { stand = new Stand3(); this.stands.set(look.key, stand); this.scene.add(stand.group); }
        stand.stamp = this.frame;
        stand.wear(look, now);
      } else if (look.sprite) {
        let figure = this.figures.get(look.key);
        if (!figure) { figure = new Figure3(look.sprite); this.figures.set(look.key, figure); this.scene.add(figure.group); }
        figure.stamp = this.frame;
        figure.wear({ ...look, sprite: look.sprite });
      }
    }
    for (const [key, figure] of this.figures) if (figure.stamp !== this.frame) { this.scene.remove(figure.group); figure.drop(); this.figures.delete(key); }
    for (const [key, stand] of this.stands) if (stand.stamp !== this.frame) { this.scene.remove(stand.group); stand.drop(); this.stands.delete(key); }
    for (const [key, body] of this.bodies) {
      if (body.stamp === this.frame) continue;
      this.bodies.delete(key);
      // Whoever is gone from the world fell; whoever only left the picture did not.
      const dead = key.startsWith("m") && !state.monsters.some((m) => `m${m.uid}` === key && m.hp > 0);
      if (dead) this.fallen.push(body); else { this.scene.remove(body.group); body.drop(); }
    }
    for (let i = this.fallen.length - 1; i >= 0; i -= 1) { const body = this.fallen[i]; if (!body.fall(dt)) { this.scene.remove(body.group); body.drop(); this.fallen.splice(i, 1); } }

    const kept = new Set(blocks.map((block) => block.key));
    for (const { key, shape, x, y, turn = 0, size = 1, shake = 0 } of blocks) {
      let mesh = this.blocks.get(key);
      if (!mesh) { mesh = new THREE.Mesh(shape, PAINT); mesh.castShadow = mesh.receiveShadow = true; this.blocks.set(key, mesh); this.scene.add(mesh); }
      mesh.geometry = shape;
      mesh.position.set(x + (shake > 0 ? Math.sin(now / 18) * 0.05 * shake : 0), 0, y);
      mesh.rotation.y = turn;
      mesh.scale.setScalar(size);
    }
    for (const [key, mesh] of this.blocks) if (!kept.has(key)) { this.scene.remove(mesh); this.blocks.delete(key); }

    this.own.position.set(hero.x, 0.06, hero.y + 0.12);
    this.own.renderOrder = 6;
    const { swing = 0, foes = {} } = state.battle ?? {};
    const ready = 1 - Math.min(1, Math.max(0, (swing - Date.now()) / TURN));
    this.turn.visible = Object.keys(foes).length > 0;
    this.turn.position.copy(this.own.position);
    this.turn.renderOrder = 7;
    this.turn.geometry.setDrawRange(0, Math.round(ready * 48) * 6);
    this.mate.visible = this.mateAt !== null;
    if (this.mateAt) { this.mate.position.set(this.mateAt.x, 0.07, this.mateAt.y + 0.12); this.mate.renderOrder = 7; this.mate.scale.setScalar(1.05 + Math.sin(now / 200) * 0.05); }
    this.ring.visible = target !== null;
    if (target) { this.ring.position.set(target.x, 0.07, target.y + 0.12); this.ring.scale.setScalar(1 + Math.sin(now / 160) * 0.06); }

    // Fires breathe sparks, fountains throw water.
    for (const { fires, wells, smokes } of pieces) {
      for (const { x, y, z } of smokes) if (Math.random() < dt * 3.6) magic.sparks.add({ look: "smoke", n: 1, at: [x, y, z], wide: 0.08, up: 0.7, push: [0.32, 0, 0], jitter: 0.12, life: 3.4, size: 0.42, to: 3.2, color: "#8c8a90", color2: "#4a4850" });
      for (const { x, y } of fires) if (Math.random() < dt * 7) magic.sparks.add({ look: "ember", n: 1, at: [x, 1.5, y + 0.1], wide: 0.1, up: 1.3, jitter: 0.5, life: 0.9, size: 0.07, color: "#fff0a0", color2: "#ff5a1c" });
      for (const { x, y } of wells) if (Math.random() < dt * 60) magic.sparks.add({ look: "drop", n: 1, at: [x, 1.7, y], out: 0.75, up: 1.9, fall: 6, life: 0.72, size: 0.11, color: "#e8f8ff", color2: "#7ac4ff" });
    }
    magic.hero.x = hero.x;
    magic.hero.z = hero.y;
    const seen = new Set(this.folk.map(({ key }) => key));
    for (const key of magic.folk.keys()) if (!seen.has(key)) magic.folk.delete(key);
    // The same object stays with everybody, because what lies under their feet walks along with it.
    for (const { key, x, y, auras, shine, glory, face, tint, bash } of this.folk) { const known = magic.folk.get(key); if (known) Object.assign(known, { x, z: y, auras: new Set(auras), shine, glory, face, tint, bash }); else magic.folk.set(key, { x, z: y, auras: new Set(auras), shine, glory, face, tint, bash }); }
    magic.show(fresh);
    magic.step(state, dt, this.renderer.domElement.width / lens.w);
    const bright = [...magic.lights].sort((a, b) => b.power * (b.until - wall) - a.power * (a.until - wall));
    this.flares.forEach((flare, i) => {
      const light = bright[i];
      flare.intensity = light ? light.power * 4.2 * Math.min(1, Math.max(0, (light.until - wall) / (light.until - light.from))) : 0;
      if (light) { flare.color.set(light.color); flare.position.set(light.x, 1.4, light.y); flare.distance = light.radius * 1.6; }
    });

    this.sea.material = isTurned(state.player.y) ? BEYOND : seaOf(state.player.x, state.player.y);
    this.sea.visible = !isRoom(Math.round(state.player.y));
    this.sea.position.set(Math.round(cx), -0.28, Math.round(cz));
    const quake = magic.shake;
    this.camera.left = -lens.w / 2; this.camera.right = lens.w / 2; this.camera.top = lens.h / 2; this.camera.bottom = -lens.h / 2;
    const [qx, qy] = [(Math.random() - 0.5) * quake, (Math.random() - 0.5) * quake];
    this.camera.position.set(cx + qx, 60 * TILT, cz + 60 * Math.sqrt(1 - TILT * TILT) + qy);
    this.camera.lookAt(cx + qx, 0, cz + qy);
    this.camera.updateProjectionMatrix();
    // The shadows of a phone are drawn again every third picture: they keep their place on the ground meanwhile.
    if (this.phone) { this.sun.shadow.autoUpdate = false; this.sun.shadow.needsUpdate = this.frame % 3 === 1 || this.frame < 10; }
    this.renderer.autoClear = true;
    this.renderer.render(this.scene, this.camera);
  }
  /** Lays the map of light over the picture. Done here and not by the page: blending two full screens is the dearest thing one can ask of a phone. */
  shade(light: HTMLCanvasElement): void {
    if (!this.veilMap || this.veilMap.image !== light) {
      this.veilMap?.dispose();
      this.veilMap = new THREE.CanvasTexture(light);
      this.veilMap.generateMipmaps = false;
      this.veilMap.minFilter = this.veilMap.magFilter = THREE.LinearFilter;
      VEIL.uniforms.map.value = this.veilMap;
    }
    this.veilMap.needsUpdate = true;
    this.renderer.autoClear = false;
    this.renderer.render(this.over, this.camera);
  }

  drop(): void {
    for (const piece of this.parcels.values()) piece.drop();
    for (const figure of this.figures.values()) figure.drop();
    for (const body of [...this.bodies.values(), ...this.fallen]) body.drop();
    this.veilMap?.dispose();
    this.renderer.dispose();
  }
}
