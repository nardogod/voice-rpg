import * as THREE from "three";
import { GLOWS } from "./body";
import type { Look } from "./figure";
import { MODEL, PAINT } from "./materials";
import { limbsOf } from "./wild";
import { tone } from "./sparks";

const TONGUE = new THREE.SphereGeometry(0.5, 10, 8).translate(0, 0.5, 0);
{ const p = TONGUE.attributes.position; for (let i = 0; i < p.count; i += 1) { const y = p.getY(i); const slim = 1 - y * 0.72; p.setXYZ(i, p.getX(i) * slim * 0.72, y * 1.35, p.getZ(i) * slim * 0.72); } }
const fires = new Map<string, THREE.MeshBasicMaterial>();
const fire = (color: string) => { let m = fires.get(color); if (!m) fires.set(color, (m = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.86, blending: THREE.AdditiveBlending, depthWrite: false }))); return m; };

/** Something of the land with a state of its own: a door, a fire, a tree on its way down. */
export class Stand3 {
  readonly group = new THREE.Group();
  stamp = 0;
  private what: unknown = null;
  private readonly tongues: THREE.Mesh[] = [];
  private own: THREE.Material[] = [];

  private build({ thing, plant }: Look): void {
    this.group.clear();
    this.tongues.length = 0;
    for (const material of this.own) material.dispose();
    this.own = [];
    if (plant) {
      for (const { shape, wear, shade, leaf } of limbsOf(plant.name)) {
        const own = wear.clone();
        own.onBeforeCompile = wear.onBeforeCompile;
        own.customProgramCacheKey = wear.customProgramCacheKey;
        const tint = leaf ? plant.tint : plant.bark;
        if (tint) own.color.copy(tone(tint)).multiplyScalar(leaf ? 1.7 : 1.2);
        this.own.push(own);
        const mesh = new THREE.Mesh(shape, own);
        mesh.castShadow = mesh.receiveShadow = true;
        if (shade) mesh.customDepthMaterial = shade;
        this.group.add(mesh);
      }
      return;
    }
    if (!thing) return;
    const mesh = new THREE.Mesh(thing.shape, thing.model ? MODEL : PAINT);
    mesh.castShadow = mesh.receiveShadow = true;
    this.group.add(mesh);
    if (thing.glow) this.group.add(new THREE.Mesh(thing.glow, GLOWS));
    if (thing.flame) for (const [k, color] of [[1, thing.flame.color ?? "#ff6a1c"], [0.6, thing.flame.color ? "#e8f8ff" : "#ffd060"]] as const) { const tongue = new THREE.Mesh(TONGUE, fire(color)); tongue.position.y = thing.flame.y - 0.12; tongue.userData.size = thing.flame.size * k; tongue.renderOrder = 6; this.tongues.push(tongue); this.group.add(tongue); }
  }
  wear(look: Look, now: number): void {
    const what = look.thing ?? `${look.plant!.name}${look.plant!.tint}`;
    if (what !== this.what) { this.what = what; this.build(look); }
    const { group } = this;
    const size = (look.size ?? 1) * (look.thing?.size ?? look.plant?.size ?? 1);
    group.position.set(look.x, look.lift ?? 0, look.y);
    group.rotation.set(0, look.thing?.turn ?? 0, look.tilt ?? 0);
    if (look.plant) for (const limb of group.children) limb.rotation.y = look.plant.turn;
    group.scale.setScalar(size);
    this.tongues.forEach((tongue, i) => { const t = now / 90 + look.x * 3 + look.y + i * 2; const s = tongue.userData.size as number; tongue.scale.set(s * (0.86 + Math.sin(t * 1.3) * 0.12), s * (1.3 + Math.sin(t) * 0.2 + Math.sin(t * 2.3) * 0.12), s); tongue.rotation.z = Math.sin(t * 0.7) * 0.12; });
  }
  drop(): void { for (const material of this.own) material.dispose(); }
}
