import * as THREE from "three";
import { Body3, isReady } from "../../src/game/art3d/body";
import { loadModels } from "../../src/game/art3d/models";
import { dressPlan } from "../../src/game/art3d/plans";
import { SKINS } from "../../src/game/content/looks";
import { TONES } from "../../src/game/art/figures/tones";
import { bodyOf, gearOf } from "../../src/game/art/lookGear";
declare const GLB: Record<string, string>;
const real: Record<string, string> = {};
for (const [k, v] of Object.entries(GLB)) { const bin = atob(v); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i += 1) u[i] = bin.charCodeAt(i); real[k] = URL.createObjectURL(new Blob([u])); }
THREE.DefaultLoadingManager.setURLModifier((url) => { const m = /albion\/(\w+)\.glb/.exec(url); if (!m) return url; return real[m[1]] ?? (m[1] === "village" || m[1] === "nature" ? real.props : real.rogue); });
const CELL = 128, OVER = 3, TILE = 48, FOOT = 116;
const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
renderer.setSize(CELL * OVER, CELL * OVER, false); renderer.setClearColor(0, 0);
const scene = new THREE.Scene();
const key = new THREE.DirectionalLight(0xfff0d8, 3.1), back = new THREE.DirectionalLight(0x9ab8ff, 1.5); key.position.set(-3, 6, 6); back.position.set(4, 4, -5);
const fill = new THREE.DirectionalLight(0xfff4ec, 1.5); fill.position.set(0.5, 0.2, 8);
scene.add(new THREE.HemisphereLight(0xf4f8ff, 0x8c7c78, 2.1), key, back, fill);
// As tall as anybody else in the drawn world.
const GROW = 0.94, span = CELL / TILE / GROW;
const camera = new THREE.OrthographicCamera(-span / 2, span / 2, span * (FOOT / CELL), -span * (1 - FOOT / CELL), 0.1, 40);
camera.position.set(0, 4, 12); camera.lookAt(0, 0, 0);
const POSES = [["idle", 0], ["idle", 0.5], ["walk", 0.02], ["walk", 0.52], ["strike", 0.08], ["strike", 0.32], ["strike", 0.55], ["strike", 0.85]] as const;
const WAYS = [0.22, 1.32, Math.PI - 0.22];
(window as never as { ids: string[] }).ids = SKINS.map((s) => s.id);
(window as never as { bake: unknown }).bake = (id: string, girl: boolean, tone: number) => {
  const skin = SKINS.find((s) => s.id === id)!;
  const planOf = (part: string) => dressPlan(gearOf(skin, girl), bodyOf(skin, girl, tone), 0, undefined, id + part);
  if (!isReady(planOf(""))) return null;
  const sheet = document.createElement("canvas"); sheet.width = CELL * OVER * POSES.length; sheet.height = CELL * OVER * (WAYS.length + 1);
  const c = sheet.getContext("2d")!;
  const shoot = (part: string, move: "idle" | "walk" | "strike", at: number, face: number, col: number, row: number) => { const body = new Body3(planOf(part)); body.pose(move, at, face); scene.add(body.group); body.group.updateMatrixWorld(true); renderer.render(scene, camera); scene.remove(body.group); body.drop(); c.drawImage(renderer.domElement, col * CELL * OVER, row * CELL * OVER); };
  WAYS.forEach((face, row) => POSES.forEach(([move, at], col) => shoot("", move, at, face, col, row)));
  // The last row: the outfit alone, with one addon, with the other, and whole; from the front and from behind.
  [WAYS[0], WAYS[2]].forEach((face, half) => ["/0", "/1", "/2", ""].forEach((part, i) => shoot(part, "idle", 0, face, half * 4 + i, 3)));
  return sheet.toDataURL();
};
void TONES;
loadModels().then(() => { document.title = "ready"; });
