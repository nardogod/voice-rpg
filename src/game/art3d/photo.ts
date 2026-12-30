import * as THREE from "three";
import { Body3, isReady } from "./body";
import type { Who } from "./figure";
import { loadModels } from "./models";
import { dressPlan, monsterPlan } from "./plans";

/** Pictures of single bodies, for the windows: the same people as on the map, in front of nothing. */
export interface Shot { who: Who; /** Radians from the front. */ face?: number; move?: "idle" | "strike"; /** How far into the move, 0 to 1. */ at?: number }
export interface Photo { canvas: HTMLCanvasElement; /** Tiles across; the picture is as high as it is wide. */ span: number }
const PX = 224;
let booth: { renderer: THREE.WebGLRenderer; scene: THREE.Scene; camera: THREE.OrthographicCamera } | null = null;
const taken = new Map<string, Photo>();
const planOf = (who: Who) => ("beast" in who ? monsterPlan(who.beast) : dressPlan(who.gear, who.body, who.cape, who.ghost, who.costume));

function open(): NonNullable<typeof booth> {
  if (booth) return booth;
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
  renderer.setSize(PX, PX, false);
  renderer.setClearColor(0, 0);
  const scene = new THREE.Scene();
  const [key, back] = [new THREE.DirectionalLight(0xfff0d8, 3), new THREE.DirectionalLight(0x9ab8ff, 1.6)];
  key.position.set(-3, 5, 6); back.position.set(4, 4, -5);
  scene.add(new THREE.HemisphereLight(0xf4f8ff, 0x7c6c58, 2.2), key, back);
  return (booth = { renderer, scene, camera: new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 40) });
}
/** The picture if it can be taken now; nothing while the body is still on its way. */
export function snap({ who, face = 0.35, move = "idle", at = 0 }: Shot): Photo | null {
  const plan = planOf(who);
  if (!plan) return null;
  const key = `${plan.key}|${face}|${move}|${at}`;
  const known = taken.get(key);
  if (known) return known;
  if (!isReady(plan)) return null;
  const { renderer, scene, camera } = open();
  const body = new Body3(plan);
  body.pose(move, at, face);
  scene.add(body.group);
  body.group.updateMatrixWorld(true);
  // Crowns, ears and antlers need room over the head.
  const room = "costume" in who && who.costume ? 1.22 : 1;
  const span = Math.max(plan.tall * (plan.model ? 1.45 : 1.3) * room, 1) + (plan.lift ?? 0);
  const middle = plan.tall * (room > 1 ? 0.66 : 0.56) + (plan.lift ?? 0);
  Object.assign(camera, { left: -span / 2, right: span / 2, top: span / 2, bottom: -span / 2 });
  camera.position.set(0, middle + 4, 12);
  camera.lookAt(0, middle, 0);
  camera.updateProjectionMatrix();
  renderer.render(scene, camera);
  scene.remove(body.group);
  body.drop();
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = PX;
  canvas.getContext("2d", { willReadFrequently: true })!.drawImage(renderer.domElement, 0, 0);
  const photo = { canvas, span };
  taken.set(key, photo);
  if (taken.size > 260) taken.delete(taken.keys().next().value!);
  return photo;
}
/** Cut close around whoever is in it, so that a rat fills its frame as well as a dragon. */
function trimmed(from: HTMLCanvasElement): HTMLCanvasElement {
  const { data } = from.getContext("2d")!.getImageData(0, 0, PX, PX);
  let [left, right, top, foot] = [PX, 0, PX, 0];
  for (let y = 0; y < PX; y += 1) for (let x = 0; x < PX; x += 1) if (data[(y * PX + x) * 4 + 3] > 12) { left = Math.min(left, x); right = Math.max(right, x); top = Math.min(top, y); foot = Math.max(foot, y); }
  if (right <= left) return from;
  const side = Math.max(right - left, foot - top) + 6;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 160;
  const c = canvas.getContext("2d")!;
  c.imageSmoothingQuality = "high";
  c.drawImage(from, (left + right - side) / 2, (top + foot - side) / 2, side, side, 0, 0, 160, 160);
  return canvas;
}
/** Waits for the body, then takes the picture. */
export async function portrait(shot: Shot): Promise<string | null> {
  await loadModels();
  for (let n = 0; n < 80; n += 1) { const photo = snap(shot); if (photo) return trimmed(photo.canvas).toDataURL(); await new Promise((go) => setTimeout(go, 120)); }
  return null;
}
