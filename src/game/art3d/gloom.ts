import * as THREE from "three";
import { clock } from "./materials";

/**
 * The grim look: old stone, moss, slate and lamplight (art/grim.ts says where). The ground itself is in
 * floor.ts.
 */

/** The colours of a cheerful town after a hundred years of rain: darker, greyer, a little colder, and the reds rusty. */
export function weather(r: number, g: number, b: number): [number, number, number] {
  const grey = r * 0.3 + g * 0.59 + b * 0.11;
  const keep = 0.66;
  const [x, y, z] = [r, g, b].map((v) => grey + (v - grey) * keep);
  // Darks sink and lights stay, so carved stone keeps its shape.
  return [x, y * 0.95, z * 0.93].map((v) => Math.min(1, v ** 1.1 * 0.94)) as [number, number, number];
}

/** The desert: the colours only lose their polish. */
export const sunbaked = (r: number, g: number, b: number): [number, number, number] => { const grey = r * 0.3 + g * 0.59 + b * 0.11; return [r, g, b].map((v, i) => (grey + (v - grey) * 0.78) * [0.98, 0.94, 0.9][i]) as [number, number, number]; };

let soft: THREE.Texture | null = null;
/** The dark where a wall meets the ground, which no sun reaches. */
export function footings(list: { x: number; z: number; w: number; d: number; turn?: number }[]): THREE.InstancedMesh | null {
  if (list.length === 0) return null;
  if (!soft) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 64;
    const c = canvas.getContext("2d")!;
    const image = c.createImageData(64, 64);
    for (let i = 0; i < 4096; i += 1) { const [u, v] = [Math.abs((i % 64) - 31.5) / 32, Math.abs(Math.floor(i / 64) - 31.5) / 32]; const t = Math.min(1, Math.max(0, (1 - (u ** 4 + v ** 4) ** 0.25) / 0.38)); image.data[i * 4 + 3] = 255 * t * t * (3 - 2 * t); }
    c.putImageData(image, 0, 0);
    soft = new THREE.CanvasTexture(canvas);
  }
  const mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: soft, color: 0x050407, transparent: true, opacity: 0.68, depthWrite: false }), list.length);
  const [m, up, q] = [new THREE.Matrix4(), new THREE.Vector3(0, 1, 0), new THREE.Quaternion()];
  list.forEach(({ x, z, w, d, turn = 0 }, i) => mesh.setMatrixAt(i, m.compose(new THREE.Vector3(x, 0.03, z), q.setFromAxisAngle(up, turn), new THREE.Vector3(w, 1, d))));
  mesh.renderOrder = 2;
  mesh.frustumCulled = false;
  return mesh;
}

let halo: THREE.Texture | null = null;
/** The light that hangs in the damp air around a lamp or a window. */
export function halos(list: { x: number; y: number; z: number; size: number; power: number }[]): THREE.InstancedMesh | null {
  if (list.length === 0) return null;
  if (!halo) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 128;
    const c = canvas.getContext("2d")!;
    const fade = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    for (const [at, alpha] of [[0, 1], [0.08, 0.72], [0.22, 0.34], [0.5, 0.1], [1, 0]]) fade.addColorStop(at, `rgba(255,255,255,${alpha})`);
    c.fillStyle = fade; c.fillRect(0, 0, 128, 128);
    halo = new THREE.CanvasTexture(canvas);
  }
  const material = new THREE.MeshBasicMaterial({ map: halo, color: "#ff9a3c", transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending });
  material.customProgramCacheKey = () => "halo";
  material.onBeforeCompile = (s) => {
    s.uniforms.clock = clock;
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nuniform float clock;varying float vB;").replace("#include <begin_vertex>", "#include <begin_vertex>\nfloat seed=instanceMatrix[3].x*3.1+instanceMatrix[3].z;vB=.88+.08*sin(clock*2.3+seed)+.05*sin(clock*7.1+seed*2.);");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vB;").replace("#include <map_fragment>", "#include <map_fragment>\ndiffuseColor.a*=vB;");
  };
  const mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), material, list.length);
  const m = new THREE.Matrix4();
  list.forEach(({ x, y, z, size, power }, i) => { mesh.setMatrixAt(i, m.makeScale(size, size * 1.35, 1).setPosition(x, y, z)); mesh.setColorAt(i, new THREE.Color(power, power, power)); });
  mesh.renderOrder = 9;
  mesh.frustumCulled = false;
  return mesh;
}
