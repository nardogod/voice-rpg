import * as THREE from "three";
import { GLTFLoader, type GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/**
 * The carved models the world is built from: people and beasts with bones, and things that stand still.
 * They come from Kay Lousberg (KayKit) and Quaternius, both given away for any use (CC0).
 */
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const at = (name: string) => `${import.meta.env?.BASE_URL ?? "/"}albion/${name}.glb`;

/** One lump of a tree or a bush: its shape and what it wears. */
export interface Limb { shape: THREE.BufferGeometry; wear: THREE.MeshLambertMaterial; leaf: boolean }
export const props = new Map<string, THREE.BufferGeometry>();
export const nature = new Map<string, Limb[]>();
const bodies = new Map<string, GLTF>();
const coming = new Map<string, Promise<void>>();

export const PEOPLE = ["knight", "barbarian", "mage", "rogue", "hooded", "bones", "boneguard", "bonemage", "bonethief"];
/** The body if it is here already; if not, it is sent for and whoever asked waits with its drawing. */
export function bodyOf(name: string): GLTF | null {
  const known = bodies.get(name);
  if (!known && !coming.has(name)) coming.set(name, loader.loadAsync(at(name)).then((gltf) => { bodies.set(name, gltf); }).catch(() => { setTimeout(() => coming.delete(name), 8000); }));
  return known ?? null;
}
/** The common moves of everybody with two legs and two hands. */
export const moves = (): THREE.AnimationClip[] => bodies.get("knight")?.animations ?? [];

const plain = (attribute: THREE.BufferAttribute | THREE.InterleavedBufferAttribute, n: number): THREE.Float32BufferAttribute => {
  const out = new Float32Array(attribute.count * n);
  for (let i = 0; i < attribute.count; i += 1) { out[i * n] = attribute.getX(i); if (n > 1) out[i * n + 1] = attribute.getY(i); if (n > 2) out[i * n + 2] = attribute.getZ(i); if (n > 3) out[i * n + 3] = attribute.getW(i); }
  return new THREE.Float32BufferAttribute(out, n);
};
/** Unpacked numbers, so that pieces can be joined. */
export function unpack(mesh: THREE.Mesh, move: THREE.Matrix4 | null): THREE.BufferGeometry {
  const { attributes, index } = mesh.geometry;
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", plain(attributes.position, 3));
  if (attributes.normal) g.setAttribute("normal", plain(attributes.normal, 3));
  if (attributes.uv) g.setAttribute("uv", plain(attributes.uv, 2));
  if (attributes.color) g.setAttribute("color", plain(attributes.color, 3));
  if (attributes.skinIndex) { g.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(Uint16Array.from({ length: attributes.skinIndex.count * 4 }, (_, i) => attributes.skinIndex.getComponent(Math.floor(i / 4), i % 4)), 4)); g.setAttribute("skinWeight", plain(attributes.skinWeight, 4)); }
  if (index) g.setIndex([...index.array]);
  if (move) g.applyMatrix4(move);
  return g;
}
export const joined = (list: THREE.BufferGeometry[]): THREE.BufferGeometry => mergeGeometries(list, false) ?? list[0];

function readProps(gltf: GLTF): void {
  gltf.scene.updateMatrixWorld(true);
  gltf.scene.traverse((node) => {
    if (!(node as THREE.Mesh).isMesh) return;
    const mesh = node as THREE.Mesh;
    let g = unpack(mesh, mesh.matrixWorld);
    g = g.toNonIndexed();
    // The cut trees came in emerald; the meadow here is warmer.
    if (/tree[AB]$/.test(mesh.name || mesh.parent!.name)) { const c = g.attributes.color; for (let i = 0; i < c.count; i += 1) { const v = c.getY(i); if (v > c.getX(i) * 1.2) c.setXYZ(i, v * 0.5, v * 0.92, v * 0.13); } }
    g.computeVertexNormals();
    g.computeBoundingBox();
    // Everything stands with its foot on the ground and its middle over its tile.
    const box = g.boundingBox!;
    const name = mesh.name || mesh.parent!.name;
    if (!/^[ws]_/.test(name)) g.translate(-(box.min.x + box.max.x) / 2, -box.min.y, -(box.min.z + box.max.z) / 2);
    g.computeBoundingBox();
    props.set(name, g);
  });
}
function readNature(gltf: GLTF): void {
  gltf.scene.updateMatrixWorld(true);
  const worn = new Map<THREE.Material, THREE.MeshLambertMaterial>();
  for (const top of gltf.scene.children) {
    const limbs: Limb[] = [];
    top.traverse((node) => {
      if (!(node as THREE.Mesh).isMesh) return;
      const mesh = node as THREE.Mesh;
      const old = mesh.material as THREE.MeshStandardMaterial;
      const leaf = old.alphaTest > 0 || old.transparent;
      let wear = worn.get(old);
      if (!wear) {
        if (old.map) old.map.anisotropy = 4;
        worn.set(old, (wear = new THREE.MeshLambertMaterial({ map: old.map, color: old.color, alphaTest: leaf ? 0.45 : 0, side: leaf ? THREE.DoubleSide : THREE.FrontSide })));
        wear.name = old.name;
      }
      const shape = unpack(mesh, mesh.matrixWorld);
      if (!shape.attributes.normal) shape.computeVertexNormals();
      // Leaves take the light of the whole crown, not each its own: the tree reads as one soft lump.
      if (leaf) {
        shape.computeBoundingBox();
        const middle = shape.boundingBox!.getCenter(new THREE.Vector3());
        const [p, n, v] = [shape.attributes.position, shape.attributes.normal, new THREE.Vector3()];
        for (let i = 0; i < p.count; i += 1) { v.fromBufferAttribute(p, i).sub(middle); v.y = v.y * 0.8 + 0.25 * shape.boundingBox!.max.y; v.normalize(); n.setXYZ(i, v.x, v.y, v.z); }
      }
      limbs.push({ shape, wear, leaf });
    });
    nature.set(top.name, limbs);
  }
}

/** A handful of blades: grass one can put down by the thousand. */
{
  const [p, c]: number[][] = [[], []];
  for (let i = 0; i < 6; i += 1) { const a = i * 1.047 + (i % 2) * 0.3; const [x, z] = [Math.cos(a) * 0.1, Math.sin(a) * 0.1]; const [w, h] = [0.045, 0.62 + (i % 3) * 0.2]; p.push(x - Math.sin(a) * w, 0, z + Math.cos(a) * w, x + Math.sin(a) * w, 0, z - Math.cos(a) * w, x * 3, h, z * 3); c.push(0.55, 0.6, 0.5, 0.55, 0.6, 0.5, 1.15, 1.15, 1.05); }
  // Both sides look up to the light, or half of the blades would be black.
  for (let i = 0, n = p.length; i < n; i += 9) for (const j of [0, 2, 1]) { p.push(...p.slice(i + j * 3, i + j * 3 + 3)); c.push(...c.slice(i + j * 3, i + j * 3 + 3)); }
  const shape = new THREE.BufferGeometry();
  shape.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
  shape.setAttribute("color", new THREE.Float32BufferAttribute(c, 3));
  shape.setAttribute("normal", new THREE.Float32BufferAttribute(p.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  nature.set("tuft", [{ shape, wear: new THREE.MeshLambertMaterial({ vertexColors: true }), leaf: true }]);
}

let all: Promise<void> | null = null;
/** Everything the first picture needs. Beasts come later, when somebody meets them. */
export function loadModels(): Promise<void> {
  all ??= Promise.all([
    loader.loadAsync(at("props")).then(readProps), loader.loadAsync(at("village")).then(readProps), loader.loadAsync(at("nature")).then(readNature),
    ...PEOPLE.map((name) => loader.loadAsync(at(name)).then((gltf) => { bodies.set(name, gltf); })),
  ]).then(() => undefined).catch((error) => { all = null; throw error; });
  return all;
}
/** The size of a still thing, to put it down at the size its tile asks for. */
export const sizeOfProp = (name: string): THREE.Vector3 => props.get(name)?.boundingBox?.getSize(new THREE.Vector3()) ?? new THREE.Vector3(1, 1, 1);
