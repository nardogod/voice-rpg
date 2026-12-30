import * as THREE from "three";
import { solid } from "../art/solid";
import { LEAN } from "../art/lens";
import { isWhole, tallOf, wideOf } from "../art/sprite";
import { UNSEEN, inked, shadeOf } from "./materials";
import { QUAD, SUNWARD } from "./land";
import type { Body } from "../art/figures/dress";
import type { EquipmentState } from "../types";
import type { Thing } from "./things";

/** Carved pictures carry their own shade: they take more of the light of the scene. */
export const CARVED = 1.7;
/** Whoever moves stands out from what does not. */
const ALIVE = 2.05;
const textures = new WeakMap<HTMLCanvasElement, THREE.Texture>();
/** The drawing as something the graphics card can wear. The shaped picture replaces the small one when it is ready. */
export function textureOf(sprite: HTMLCanvasElement, plain = false): THREE.Texture {
  const picture = plain ? sprite : solid(sprite);
  let texture = textures.get(picture);
  if (!texture) {
    texture = new THREE.CanvasTexture(picture);
    texture.colorSpace = THREE.SRGBColorSpace;
    const rough = !isWhole(picture) && picture === sprite;
    texture.generateMipmaps = !rough;
    texture.magFilter = rough ? THREE.NearestFilter : THREE.LinearFilter;
    texture.minFilter = rough ? THREE.NearestFilter : THREE.LinearMipmapLinearFilter;
    textures.set(picture, texture);
  }
  return texture;
}

/** Somebody with a body: a person by what they wear, or a creature by its name. */
export type Who = { gear: EquipmentState; body: Body; cape: number; ghost?: string; /** One of the costumes of Jacinto (costumes.ts). */ costume?: string } | { beast: string };
/** Something that grows, by the name of its model. */
export interface Plant { name: string; size: number; turn: number; tint?: string; bark?: string }

export interface Look {
  key: string;
  /** A drawing on a standing sheet, for what has no body: signs, mostly. */
  sprite?: HTMLCanvasElement;
  who?: Who;
  plant?: Plant;
  thing?: Thing;
  /** Where it looks, in radians from the south; nothing if it does not matter. */
  face?: number | null;
  /** 0 to 1 while a blow comes down, below 0 otherwise. */
  strike?: number;
  cast?: boolean;
  /** Struck down, and lying there. */
  down?: boolean;
  /** The tile it stands on, with parts of a tile while it walks. */
  x: number;
  y: number;
  /** Bigger or smaller than its kind. */
  size?: number;
  /** 0 to 1: how white it flashes from a blow, or how gold it shines. */
  flash?: number;
  gold?: boolean;
  alpha?: number;
  lift?: number;
  /** Leaning over, in radians: a tree on its way down. */
  tilt?: number;
  /** No shadow of its own: doors, stairs and what is set in the ground. */
  flat?: boolean;
}

/** Something with a body of its own: a vein, a stump, a lookout. */
export interface Block { key: string; shape: THREE.BufferGeometry; x: number; y: number; turn?: number; size?: number; shake?: number }

const DISC = new THREE.CircleGeometry(1, 20).rotateX(-Math.PI / 2);
const DARK = new THREE.MeshBasicMaterial({ color: 0x0a0810, transparent: true, opacity: 0.34, depthWrite: false });
/** Somebody or something in the picture, drawn as a standing sheet with a shadow in its own shape. */
export class Figure3 {
  readonly group = new THREE.Group();
  private readonly seen: THREE.Mesh<THREE.BufferGeometry, THREE.MeshLambertMaterial>;
  private readonly shade = new THREE.Mesh(QUAD, UNSEEN);
  private readonly foot = new THREE.Mesh(DISC, DARK);
  private map: THREE.Texture | null = null;
  stamp = 0;

  constructor(sprite: HTMLCanvasElement) {
    this.seen = new THREE.Mesh(QUAD, inked(textureOf(sprite), false, false, true));
    this.shade.castShadow = true;
    this.shade.rotation.y = SUNWARD;
    this.foot.position.y = 0.05;
    this.foot.renderOrder = 4;
    this.group.add(this.seen, this.shade, this.foot);
  }
  wear({ sprite, x, y, size = 1, flash = 0, gold, alpha = 1, lift = 0, tilt = 0, flat }: Look & { sprite: HTMLCanvasElement }): void {
    const map = textureOf(sprite);
    if (map !== this.map) { this.map = map; this.seen.material.map = map; this.shade.customDepthMaterial = shadeOf(map); }
    // A finished picture brings its own shadows and its own outline, so it only needs the light.
    const whole = isWhole(sprite) || isWhole(solid(sprite));
    this.seen.material.userData.whole.value = whole ? 1 : 0;
    this.seen.material.color.setScalar(whole ? (flat ? CARVED : ALIVE) : 1);
    const grow = size * (isWhole(sprite) ? 1.1 : 1);
    const [w, h] = [(wideOf(sprite) / 32) * grow, (tallOf(sprite) / 32) * grow];
    this.seen.scale.set(w, h * LEAN, 1);
    this.shade.scale.set(w, h * 1.15, 1);
    this.foot.scale.set(w * 0.3, 1, w * 0.17);
    this.foot.visible = this.shade.visible = !flat;
    this.seen.position.y = lift;
    this.seen.rotation.z = this.shade.rotation.z = tilt;
    this.group.position.set(x, 0, y + 0.2);
    const { emissive } = this.seen.material;
    emissive.set(gold ? 0xffb020 : 0xffffff);
    this.seen.material.emissiveIntensity = flash;
    const faint = alpha < 0.98;
    if (this.seen.material.transparent !== faint) { this.seen.material.transparent = faint; this.seen.material.needsUpdate = true; }
    this.seen.material.opacity = alpha;
  }
  drop(): void { this.seen.material.dispose(); }
}
