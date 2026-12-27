import type { DungeonId, EquipmentState, HuntRoute } from "../types";
import { dungeonById, foesOf } from "../adventure/dungeons";
import type { Body } from "./figures/dress";
import { hash, mix, smoothNoise } from "./pixelArt";
import { tallOf, wideOf } from "./sprite";
import { characterSprite, monsterSprite } from "./sprites";
import { booth } from "./booth";
import { cast } from "./cast/studio";
import type { Shot } from "../art3d/photo";

/** The little stage of the AFK hunt: the place, the character and who waits there. While the character is away the fight goes on. */
export const STAGE = { w: 640, h: 190, floor: 164 };
const CELL = 2;
/** Far wall, floor, light and what stands around. */
const PLACES: Record<DungeonId, { wall: string; floor: string; light: string; stuff: "trees" | "beams" | "graves" | "stakes" | "webs" | "spires" }> = {
  den: { wall: "#1c2a20", floor: "#3a4028", light: "#9fc08a", stuff: "trees" },
  mine: { wall: "#2a2522", floor: "#4a4038", light: "#ffb45e", stuff: "beams" },
  tomb: { wall: "#23272e", floor: "#444a50", light: "#9fc4d8", stuff: "graves" },
  warcamp: { wall: "#33231b", floor: "#5a4430", light: "#ff8f45", stuff: "stakes" },
  nest: { wall: "#241f30", floor: "#3e3848", light: "#b9a4e0", stuff: "webs" },
  abyss: { wall: "#2a1714", floor: "#3f2a26", light: "#ff6a30", stuff: "spires" },
};
const grounds = new Map<DungeonId, HTMLCanvasElement>();
function groundOf(id: DungeonId): HTMLCanvasElement {
  const known = grounds.get(id);
  if (known) return known;
  const canvas = document.createElement("canvas");
  [canvas.width, canvas.height] = [STAGE.w, STAGE.h];
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  const { wall, floor, light, stuff } = PLACES[id];
  const seed = id.charCodeAt(0) + id.length;
  const line = 112;
  const dot = (x: number, y: number, color: string, w = CELL, h = CELL) => { ctx.fillStyle = color; ctx.fillRect(Math.round(x), Math.round(y), w, h); };
  for (let y = 0; y < STAGE.h; y += CELL) {
    for (let x = 0; x < STAGE.w; x += CELL) {
      const low = y > line + (smoothNoise(x, 1, 30, seed) - 0.5) * 12;
      const rough = smoothNoise(x, y * (low ? 2.4 : 1), low ? 16 : 26, seed + 3);
      const glow = Math.max(0, 1 - Math.hypot((x - STAGE.w * 0.5) / 330, (y - 120) / 105));
      const base = mix(low ? floor : wall, "#000000", 0.5 - rough * 0.42 + (low ? 0 : (1 - y / line) * 0.3));
      const crack = low && Math.abs(smoothNoise(x, y * 2, 11, seed + 8) - 0.5) < 0.018;
      dot(x, y, mix(crack ? mix(base, "#000000", 0.45) : base, light, Math.max(0, glow * 0.24 + (hash(x, y, seed) - 0.5) * 0.04)));
    }
  }
  const dark = mix(wall, "#000000", 0.62);
  const lit = mix(wall, light, 0.22);
  for (let i = 0; i < 15; i += 1) {
    const x = 14 + i * 44 + (hash(i, 1, seed) - 0.5) * 26;
    const y = line + 4 + hash(i, 2, seed) * 8;
    const tall = 34 + hash(i, 3, seed) * 46;
    if (stuff === "trees") { for (let s = 0; s < tall + 30; s += CELL) dot(x + Math.sin(s / 13 + i) * 3, y - s, dark, 7 - s / 26, CELL); for (let b = 0; b < 5; b += 1) for (let s = 0; s < 18; s += CELL) dot(x + (b % 2 ? s : -s), y - tall * 0.5 - b * 11 - s * 0.7, dark, 3, CELL); }
    if (stuff === "beams" && i % 2) { dot(x, 18, dark, 9, y - 18); dot(x + 6, 18, lit, 2, y - 18); dot(x - 26, 22, dark, 62, 8); dot(x - 26, 28, lit, 62, 2); }
    if (stuff === "graves" && i % 2 === 0) { const h = tall * 0.6; dot(x, y - h, dark, 20, h); dot(x + 2, y - h - 4, dark, 16, 4); dot(x + 17, y - h, lit, 2, h); dot(x + 8, y - h + 7, lit, 3, 12); dot(x + 5, y - h + 10, lit, 9, 3); }
    if (stuff === "stakes") for (let k = 0; k < 4; k += 1) { const h = tall * 0.7 + hash(i, k + 6, seed) * 14; dot(x + k * 9, y - h, dark, 7, h); dot(x + k * 9 + 2, y - h - 5, dark, 3, 5); dot(x + k * 9 + 5, y - h, lit, 1, h); }
    if (stuff === "webs" && i % 2) { for (let a = 0; a < 7; a += 1) for (let s = 0; s < 44; s += CELL) dot(x + Math.cos(a * 0.45) * s, Math.sin(a * 0.45) * s, mix(wall, "#d8d0ea", 0.4), 1, 1); for (let r = 12; r < 44; r += 10) for (let a = 0; a < 2.7; a += 0.05) dot(x + Math.cos(a) * r, Math.sin(a) * r, mix(wall, "#d8d0ea", 0.34), 1, 1); }
    if (stuff === "spires") { for (let s = 0; s < tall + 18; s += CELL) { const w = Math.max(2, (tall + 18 - s) * 0.34); dot(x - w / 2, y - s, dark, w, CELL); dot(x + w / 2 - 2, y - s, mix(dark, light, 0.4), 2, CELL); } }
  }
  // Fires at both ends, where there would be some.
  if (stuff !== "trees" && stuff !== "webs") for (const x of [40, STAGE.w - 46]) { dot(x, line - 26, "#2a1c12", 4, 34); for (const [r, a] of [[46, 0.1], [28, 0.14], [14, 0.24]]) { ctx.globalAlpha = a; ctx.fillStyle = light; ctx.beginPath(); ctx.arc(x + 2, line - 32, r, 0, 7); ctx.fill(); } ctx.globalAlpha = 1; dot(x - 2, line - 36, "#ff9a3c", 8, 10); dot(x, line - 38, "#ffe08a", 4, 8); }
  const edge = ctx.createRadialGradient(STAGE.w / 2, STAGE.h * 0.62, 120, STAGE.w / 2, STAGE.h * 0.62, 380);
  edge.addColorStop(0, "rgba(0,0,0,0)"); edge.addColorStop(1, "rgba(0,0,0,0.72)");
  ctx.fillStyle = edge; ctx.fillRect(0, 0, STAGE.w, STAGE.h);
  grounds.set(id, canvas);
  return canvas;
}

export interface Scene {
  dungeon: DungeonId; route: HuntRoute; gear: EquipmentState; body: Body;
  /** How far the dungeon being fought has got, from 0 to 1. Without it the two sides only stand and look. */
  share: number | null;
}
const BLOW = 1500;

export function drawArena(ctx: CanvasRenderingContext2D, scene: Scene, now: number, still: boolean): void {
  const { dungeon, route, gear, body, share } = scene;
  const foes = foesOf(dungeonById(dungeon), route);
  ctx.drawImage(groundOf(dungeon), 0, 0);
  const put = (sprite: HTMLCanvasElement, x: number, y: number, size: number, alpha = 1, white = 0) => {
    // Not carved yet: nobody, and no shadow either.
    if (sprite.width < 8) return;
    const [w, h] = [wideOf(sprite) * size, tallOf(sprite) * size];
    ctx.globalAlpha = alpha * 0.45; ctx.fillStyle = "#000"; ctx.beginPath(); ctx.ellipse(x, y - 2, Math.min(34, w * 0.3), 6, 0, 0, 7); ctx.fill();
    ctx.globalAlpha = alpha;
    ctx.filter = `brightness(${1.45 + white})`;
    ctx.drawImage(sprite, x - w / 2, y - h, w, h);
    ctx.filter = "none"; ctx.globalAlpha = 1;
  };
  /** The bodies of the map on this stage; the small drawings where that look is off. */
  const stand = (shot: Shot, old: () => HTMLCanvasElement, x: number, y: number, size: number, alpha = 1, white = 0) => {
    if (!cast.on) { put(old(), x, y, size, alpha, white); return; }
    const photo = booth.current?.snap(shot);
    if (!photo) return;
    const w = photo.span * 27 * size;
    ctx.globalAlpha = alpha * 0.45; ctx.fillStyle = "#000"; ctx.beginPath(); ctx.ellipse(x, y - 2, Math.min(46, w * 0.22), 6, 0, 0, 7); ctx.fill();
    ctx.globalAlpha = alpha;
    ctx.filter = `brightness(${1.1 + white})`;
    ctx.drawImage(photo.canvas, x - w / 2, y - w * 0.89, w, w);
    ctx.filter = "none"; ctx.globalAlpha = 1;
  };
  const hero = { gear, body, cape: 0 };
  const beat = still ? 0 : Math.floor(now / 520) % 2;
  const bar = (x: number, y: number, part: number, color: string) => { ctx.fillStyle = "#0b0908"; ctx.fillRect(x - 25, y, 50, 6); ctx.fillStyle = color; ctx.fillRect(x - 24, y + 1, 48 * Math.max(0, Math.min(1, part)), 4); };
  const { floor } = STAGE;
  const SIZE = 1.9;
  if (share === null) {
    stand({ who: hero, face: 1.1, at: beat * 0.5 }, () => characterSprite(gear, "east", beat ? "breathe" : "idle", 0, body), 150, floor, SIZE);
    const step = Math.min(92, 390 / foes.length);
    foes.forEach((id, i) => stand({ who: { beast: id }, face: -0.9, at: beat * 0.5 }, () => monsterSprite(id, beat, true), 300 + step * i, floor - (i % 2) * 14, SIZE * (i === foes.length - 1 ? 1.12 : 0.95)));
    return;
  }
  const at = Math.min(foes.length - 1, Math.floor(share * foes.length));
  const inside = share * foes.length - at;
  // Blow for blow: the character strikes first, and what it fights answers half a turn later.
  const t = still ? 0.9 : (now % BLOW) / BLOW;
  const lunge = (from: number) => { const k = (t - from) / 0.26; return k > 0 && k < 1 ? Math.sin(k * Math.PI) : 0; };
  const [mine, theirs] = [lunge(0.02), lunge(0.52)];
  const swing = mine > 0 ? (["swing0", "swing1", "swing2", "swing3"] as const)[Math.min(3, Math.floor(((t - 0.02) / 0.26) * 4))] : beat ? "breathe" : "idle";
  foes.slice(at + 1).forEach((id, i) => stand({ who: { beast: id }, face: -0.9, at: beat * 0.5 }, () => monsterSprite(id, beat, true), 440 + i * 62, floor - 20 + (i % 2) * 8, SIZE * 0.72, 0.5));
  const [hx, fx] = [240 + mine * 26 - theirs * 5, 345 - theirs * 26 + mine * 6];
  stand(theirs > 0 ? { who: { beast: foes[at] }, face: -1.2, move: "strike", at: Math.floor(((t - 0.52) / 0.26) * 6) / 6 } : { who: { beast: foes[at] }, face: -1.2, at: beat * 0.5 }, () => monsterSprite(foes[at], theirs > 0 ? 2 : beat, true), fx, floor, SIZE * 1.12, 1, mine > 0.7 ? 1.2 : 0);
  stand(mine > 0 ? { who: hero, face: 1.25, move: "strike", at: Math.floor(((t - 0.02) / 0.26) * 6) / 6 } : { who: hero, face: 1.25, at: beat * 0.5 }, () => characterSprite(gear, "east", swing, 0, body), hx, floor, SIZE, 1, theirs > 0.7 ? 0.8 : 0);
  bar(hx, floor + 6, 1 - 0.55 * inside * (0.5 + at / foes.length / 2), "#62b56f");
  bar(fx, floor + 6, 1 - inside, "#cf4638");
  if (mine > 0.35) { ctx.strokeStyle = "#ffe9b0"; ctx.lineWidth = 3; ctx.globalAlpha = mine; ctx.beginPath(); ctx.arc(fx - 26, floor - 34, 24, -1.1, 0.9); ctx.stroke(); ctx.globalAlpha = 1; }
}
