import * as THREE from "three";
import { clock, heroAt, PEEK_DECL, WORLD } from "./materials";
import { nature, props } from "./models";

/** Trees, bushes and grass, and the models of things put down many at a time. */
const worn = new Map<string, THREE.MeshLambertMaterial>();
/** Whoever walks behind a tree is seen through it. */
const VEIL = "float ahead=vP.z-heroAt.y;if(ahead>.3&&ahead<5.5&&vP.y>.5){float near=length(vec2((vP.x-heroAt.x)*.9,(vP.y-ahead*1.15-.9)*.62));float thin=smoothstep(1.7,.9,near)*.8;vec2 g=mod(floor(gl_FragCoord.xy),4.);float order=mod(g.x*2.+g.y*3.+floor(g.y*.5),4.)*.25+.12*mod(g.x+g.y,2.);if(thin>order+.05)discard;}";
function dressed(base: THREE.MeshLambertMaterial, leaf: boolean, sway: number): THREE.MeshLambertMaterial {
  const key = `${base.uuid}${sway}`;
  const known = worn.get(key);
  if (known) return known;
  const material = base.clone();
  material.alphaToCoverage = leaf;
  material.customProgramCacheKey = () => `wild${leaf}${sway}`;
  material.onBeforeCompile = (s) => {
    s.uniforms.heroAt = heroAt; s.uniforms.clock = clock;
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vP;uniform float clock;").replace("#include <begin_vertex>", `#include <begin_vertex>\n${WORLD}{float bend=position.y*position.y*${sway.toFixed(4)};transformed.x+=bend*(sin(clock*1.3+vP.x*.5+vP.z*.9)+.35*sin(clock*3.1+vP.x*2.+position.y));}`);
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\n${PEEK_DECL}`)
      .replace("#include <map_fragment>", `#include <map_fragment>\n${VEIL}`)
      .replace("#include <color_fragment>", `#include <color_fragment>\n{vec3 c=diffuseColor.rgb;float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l)*vec3(1.05,1.,.88),c,.78);c*=mix(.62,${leaf ? "1.42" : "1.1"},smoothstep(0.,${leaf ? "2.8" : "1.6"},vP.y));diffuseColor.rgb=c;}`);
  };
  worn.set(key, material);
  return material;
}
const shades = new Map<string, THREE.MeshDepthMaterial>();
const shadeFor = (base: THREE.MeshLambertMaterial): THREE.MeshDepthMaterial => { let m = shades.get(base.uuid); if (!m) shades.set(base.uuid, (m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: base.map, alphaTest: 0.45, side: THREE.DoubleSide }))); return m; };

/** Lumps of a plant ready to be worn by a single tree, such as one that is being felled. */
export function limbsOf(name: string, sway = 0.0035): { shape: THREE.BufferGeometry; wear: THREE.MeshLambertMaterial; shade: THREE.MeshDepthMaterial | null; leaf: boolean }[] {
  return (nature.get(name) ?? []).map(({ shape, wear, leaf }) => ({ shape, wear: dressed(wear, leaf, sway), shade: leaf ? shadeFor(wear) : null, leaf }));
}

export interface Seed { name: string; x: number; z: number; y?: number; size: number; turn: number; lean?: number; tint?: THREE.Color; bark?: THREE.Color }
/** Many plants, as few pictures for the card as there are kinds. */
export function sow(seeds: Seed[], shadows: boolean, sway = 0.0035): THREE.InstancedMesh[] {
  const kinds = new Map<string, Seed[]>();
  for (const seed of seeds) { const list = kinds.get(seed.name); if (list) list.push(seed); else kinds.set(seed.name, [seed]); }
  const out: THREE.InstancedMesh[] = [];
  const [m, q, e, white] = [new THREE.Matrix4(), new THREE.Quaternion(), new THREE.Euler(), new THREE.Color(1, 1, 1)];
  for (const [name, list] of kinds) for (const { shape, wear, shade, leaf } of limbsOf(name, sway)) {
    const mesh = new THREE.InstancedMesh(shape, wear, list.length);
    list.forEach(({ x, z, y = 0, size, turn, lean = 0, tint, bark }, i) => { mesh.setMatrixAt(i, m.compose(new THREE.Vector3(x, y, z), q.setFromEuler(e.set(lean, turn, lean * 0.6)), new THREE.Vector3(size, size, size))); mesh.setColorAt(i, (leaf ? tint : bark) ?? white); });
    mesh.castShadow = shadows; mesh.receiveShadow = true;
    if (shade) mesh.customDepthMaterial = shade;
    mesh.computeBoundingSphere();
    out.push(mesh);
  }
  return out;
}
/** Things of stone and wood, put down many at a time. */
export interface Put { name: string; x: number; z: number; y?: number; size: number | [number, number, number]; turn?: number; tint?: THREE.Color }
export function put(list: Put[], material: THREE.Material): THREE.InstancedMesh[] {
  const kinds = new Map<string, Put[]>();
  for (const one of list) { const known = kinds.get(one.name); if (known) known.push(one); else kinds.set(one.name, [one]); }
  const [m, q, up, white] = [new THREE.Matrix4(), new THREE.Quaternion(), new THREE.Vector3(0, 1, 0), new THREE.Color(1, 1, 1)];
  return [...kinds].flatMap(([name, all]) => {
    const shape = props.get(name);
    if (!shape) return [];
    const mesh = new THREE.InstancedMesh(shape, material, all.length);
    all.forEach(({ x, z, y = 0, size, turn = 0, tint }, i) => { const [a, b, c] = typeof size === "number" ? [size, size, size] : size; mesh.setMatrixAt(i, m.compose(new THREE.Vector3(x, y, z), q.setFromAxisAngle(up, turn), new THREE.Vector3(a, b, c))); mesh.setColorAt(i, tint ?? white); });
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.computeBoundingSphere();
    return [mesh];
  });
}
