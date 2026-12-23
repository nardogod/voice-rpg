import { drawChips, throwChips } from "./chips";
import { drawShadows, type Standing } from "./shadows";
import { EXITS, NPCS, VIEW_H, VIEW_W, TILE_GRID, TILE_PX, npcAt, type NpcDef } from "../content/data";
import { buildItemIcon } from "./itemIcons";
import { npcSprite } from "./npcArt";
import { QUEST_ITEMS, hasGateKey, npcMark, visibleSpots } from "../adventure/story";
import { drawCombatFx } from "./fx";
import { peerToPlayerState, type RemotePeer } from "../online/multiplayer";
import { aurasOf, drawAura } from "./elementFx";
import { WALK_STEP_MS } from "../ui/heldWalk";
import { MONSTER_LEVEL, threatColor } from "../player/progress";
import { ART_SCALE, Pix } from "./pixelArt";
import { drawPixelText } from "./pixelFont";
import { CHAR_BASELINE, characterSprite, monsterEyes, monsterSprite, type Pose } from "./pixelSprites";
import { GATHER_NODES, capeTier, nodeReady, type GatherNode } from "../player/gathering";
import { gravestoneSprite, groundCanvas, nodeSprite, objectSprite, showGateOpen, showOpenDoors } from "./pixelTiles";
import { CRAWL_LIST, gateIsOpen, isCleared } from "../adventure/crawl";
import { drawAmbience } from "./ambience";
import { getZoneAt, getZoneName } from "../helpers";
import { activeLight } from "../player/light";
import { LAMP, drawLighting, drawVignette, isDark, sceneLamps, visibility } from "./lighting";
import type {
  CombatFx,
  FloatingFx,
  GameState,
  Lang,
  MapMonster,
  PlayerState,
  SpellFlash,
} from "../types";

function drawExit(ctx: CanvasRenderingContext2D, exit: (typeof EXITS)[number], now: number) {
  const push = Math.floor(now / 300) % 3;
  for (const [offset, color] of [[2, "#1b1424"], [0, "#ffd84a"]] as const) {
    ctx.fillStyle = color;
    for (let i = -4; i <= 4; i += 1) {
      const along = (4 - Math.abs(i) + push) * ART_SCALE - 8;
      ctx.fillRect(
        exit.x * TILE_PX + (exit.dx ? exit.dx * along : i * ART_SCALE) - 2,
        exit.y * TILE_PX + (exit.dy ? exit.dy * along : i * ART_SCALE) - 2 + offset,
        4,
        4,
      );
    }
  }
}

/** Screen on show, as its top-left tile. */
const view = { x: 0, y: 0 };

const MAX_WALK_MS = 700;
/** Longer jumps are respawns or room syncs, not steps. */
const MAX_WALK_TILES = 6;

interface Motion {
  x: number;
  y: number;
  fromX: number;
  fromY: number;
  startedAt: number;
  durationMs: number;
}

const motions = new Map<string, Motion>();

/** The rules move whole tiles at once; this only slides the drawing between them. */
function glide(id: string, x: number, y: number, now: number): { x: number; y: number; moving: boolean } {
  let motion = motions.get(id);
  if (!motion) {
    if (motions.size > 200) motions.clear();
    motion = { x, y, fromX: x, fromY: y, startedAt: now, durationMs: 0 };
    motions.set(id, motion);
  }
  const at = (entry: Motion) => {
    const p = entry.durationMs > 0 ? Math.min(1, Math.max(0, (now - entry.startedAt) / entry.durationMs)) : 1;
    return { x: entry.fromX + (entry.x - entry.fromX) * p, y: entry.fromY + (entry.y - entry.fromY) * p, moving: p < 1 };
  };
  if (motion.x !== x || motion.y !== y) {
    const from = at(motion);
    const tiles = Math.max(Math.abs(x - from.x), Math.abs(y - from.y));
    const walk = tiles <= MAX_WALK_TILES;
    motion = {
      x,
      y,
      fromX: walk ? from.x : x,
      fromY: walk ? from.y : y,
      startedAt: now,
      durationMs: walk ? Math.min(MAX_WALK_MS, WALK_STEP_MS * (tiles < 2 ? 1 : tiles)) : 0,
    };
    motions.set(id, motion);
  }
  return at(motion);
}

/** Keeps sprites on the art-pixel grid while they slide. */
function snap(value: number): number {
  return Math.round(value / ART_SCALE) * ART_SCALE;
}

function drawSprite(ctx: CanvasRenderingContext2D, sprite: HTMLCanvasElement, x: number, y: number) {
  ctx.drawImage(sprite, x, y, sprite.width * ART_SCALE, sprite.height * ART_SCALE);
}

const HIT_MS = 170;
const LUNGE_MS = 190;
const PUFF_MS = 620;
const MELEE = new Set(["slash", "blunt", "bleed_slash", "shield_wave"]);
const wounds = new Map<string, { hp: number; at: number; loss: number; thrown: boolean }>();

/** 1 right after losing health, fading to 0. */
function sting(id: string, hp: number, now: number): number {
  const last = wounds.get(id);
  if (!last || hp > last.hp) wounds.set(id, { hp, at: last?.at ?? -HIT_MS, loss: 0, thrown: true });
  else if (hp < last.hp) wounds.set(id, { hp, at: now, loss: last.hp - hp, thrown: false });
  return Math.max(0, 1 - (now - wounds.get(id)!.at) / HIT_MS);
}

/** Once per blow, the bits that fly away from whoever gave it. */
function chip(id: string, sprite: HTMLCanvasElement, px: number, py: number, away: number, maxHp: number, now: number): void {
  const wound = wounds.get(id);
  if (!wound || wound.thrown) return;
  wound.thrown = true;
  throwChips(sprite, px + 16, py + 16, away, wound.loss / Math.max(1, maxHp), now);
}

const silhouettes = new WeakMap<HTMLCanvasElement, HTMLCanvasElement>();

/** The whole sprite in white, for the instant of a hit. */
function silhouette(sprite: HTMLCanvasElement): HTMLCanvasElement {
  let white = silhouettes.get(sprite);
  if (!white) {
    white = document.createElement("canvas");
    white.width = sprite.width;
    white.height = sprite.height;
    const ctx = white.getContext("2d");
    if (ctx) {
      ctx.drawImage(sprite, 0, 0);
      ctx.globalCompositeOperation = "source-in";
      ctx.fillStyle = "#fff4e4";
      ctx.fillRect(0, 0, white.width, white.height);
    }
    silhouettes.set(sprite, white);
  }
  return white;
}

type Shift = { x: number; y: number };
const STILL: Shift = { x: 0, y: 0 };

/** A quick step towards the target and back. */
function lunge(from: Shift, to: Shift, age: number): Shift {
  if (age < 0 || age > LUNGE_MS) return STILL;
  const reach = Math.sin((age / LUNGE_MS) * Math.PI) * 10;
  return { x: Math.sign(to.x - from.x) * reach, y: Math.sign(to.y - from.y) * reach };
}

const seenMonsters = new Map<string, Shift>();
let puffs: (Shift & { at: number })[] = [];

/** Whoever was on screen a moment ago and is gone now leaves a cloud of dust. */
function trackFallen(monsters: MapMonster[], now: number): void {
  for (const [uid, at] of seenMonsters) if (!monsters.some((m) => m.uid === uid)) puffs.push({ ...at, at: now });
  seenMonsters.clear();
  for (const m of monsters) seenMonsters.set(m.uid, { x: m.x, y: m.y });
  puffs = puffs.filter((puff) => now - puff.at < PUFF_MS);
}

function drawPuffs(ctx: CanvasRenderingContext2D, now: number): void {
  for (const puff of puffs) {
    const t = (now - puff.at) / PUFF_MS;
    for (let i = 0; i < 12; i += 1) {
      const angle = (i / 12) * Math.PI * 2 + 0.4;
      const reach = 6 + (1 - (1 - t) ** 3) * (16 + (i % 3) * 6);
      const size = Math.max(1, Math.round((1 - t) * (i % 2 ? 4 : 3))) * ART_SCALE;
      ctx.globalAlpha = 1 - t;
      ctx.fillStyle = ["#fff4d8", "#d8c4e8", "#ffd84a"][i % 3];
      ctx.fillRect(snap(puff.x * TILE_PX + 16 + Math.cos(angle) * reach), snap(puff.y * TILE_PX + 18 + Math.sin(angle) * reach * 0.7 - t * 14), size, size);
    }
  }
  ctx.globalAlpha = 1;
}

/** A dark line under the feet, so nobody floats. The long shadow comes from `drawShadows`. */
function drawShadow(ctx: CanvasRenderingContext2D, px: number, py: number, width: number) {
  ctx.fillStyle = "rgba(20, 12, 32, 0.3)";
  ctx.fillRect(px + 16 - width / 2 + 2, py + 28, width - 4, 4);
}

const monsterFrame = (m: MapMonster, moving: boolean, now: number) => Math.floor(now / (moving ? 110 : 420) + m.x) % 2;

function playerPose(moving: boolean, now: number): Pose {
  if (moving) return (["stepA", "idle", "stepB", "idle"] as const)[Math.floor(now / 115) % 4];
  return Math.floor(now / 560) % 2 === 0 ? "idle" : "breathe";
}

const playerSprite = (player: PlayerState, moving: boolean, now: number) => characterSprite(player.equipment, player.facing, playerPose(moving, now), player.cape ?? capeTier(player));

function drawMonster(
  ctx: CanvasRenderingContext2D,
  m: MapMonster,
  at: { x: number; y: number; moving: boolean },
  isActive: boolean,
  facingWest: boolean,
  now: number,
  shift: Shift,
) {
  const hurt = sting(`m:${m.uid}`, m.hp, now);
  const px = snap(at.x * TILE_PX + shift.x + (hurt > 0 ? Math.sin(now / 14) * 4 * hurt : 0));
  const py = snap(at.y * TILE_PX + shift.y);
  if (isActive) {
    ctx.fillStyle = "#ff5252";
    for (const [cx, cy, sx, sy] of [
      [0, 0, 1, 1],
      [30, 0, -1, 1],
      [0, 30, 1, -1],
      [30, 30, -1, -1],
    ]) {
      ctx.fillRect(px + cx + (sx < 0 ? -6 : 0), py + cy, 8, 2);
      ctx.fillRect(px + cx, py + cy + (sy < 0 ? -6 : 0), 2, 8);
    }
  }
  const sprite = monsterSprite(m.templateId, monsterFrame(m, at.moving, now), facingWest);
  chip(`m:${m.uid}`, sprite, px, py, facingWest ? 1 : -1, m.maxHp, now);
  drawShadow(ctx, px, py, 26);
  drawSprite(ctx, hurt > 0.35 ? silhouette(sprite) : sprite, px + 16 - sprite.width, py + 32 - sprite.height * ART_SCALE);
}

const HEAVY = new Pix(9, 11);
HEAVY.stamp(["rrr", "rrr", "rrr", "rrr", "rrr", ".r.", "...", "rrr", "rrr"], 3, 1, { r: "#ff5252" });
const GUARD = new Pix(11, 11);
GUARD.stamp(["sssssssss", "slllsddds", "slllsddds", "slllsddds", "slllsddds", ".sllsdds.", "..slsds..", "...sss..."], 1, 1, { s: "#e8eef4", l: "#8fb4d9", d: "#5a7ea8" });
const intents = new Map<Pix, HTMLCanvasElement>();

/** Beside the head: "!" for a heavy blow on its way, a shield for a raised guard. */
function drawIntent(ctx: CanvasRenderingContext2D, px: number, py: number, heavy: boolean, now: number) {
  const pix = heavy ? HEAVY : GUARD;
  let sprite = intents.get(pix);
  if (!sprite) {
    sprite = pix.outline("#1b1424").toCanvas();
    intents.set(pix, sprite);
  }
  drawSprite(ctx, sprite, px + 26, py - 6 - (heavy ? (Math.floor(now / 160) % 3) * ART_SCALE : 0));
}

function drawHealthBar(ctx: CanvasRenderingContext2D, px: number, py: number, ratio: number, colors: [string, string, string]) {
  ctx.fillStyle = "#1b1424";
  ctx.fillRect(px + 4, py, 24, 6);
  ctx.fillStyle = "#4a3b4f";
  ctx.fillRect(px + 6, py + 2, 20, 2);
  ctx.fillStyle = ratio > 0.5 ? colors[0] : ratio > 0.25 ? colors[1] : colors[2];
  ctx.fillRect(px + 6, py + 2, ratio > 0 ? Math.max(2, snap(20 * ratio)) : 0, 2);
}

function drawPlayer(
  ctx: CanvasRenderingContext2D,
  player: PlayerState,
  at: { x: number; y: number; moving: boolean },
  now: number,
  shift: Shift = STILL,
  hurt = 0,
) {
  const px = snap(at.x * TILE_PX + shift.x + (hurt > 0 ? Math.sin(now / 14) * 4 * hurt : 0));
  const py = snap(at.y * TILE_PX + shift.y);
  drawShadow(ctx, px, py, 22);
  const sprite = playerSprite(player, at.moving, now);
  drawSprite(ctx, hurt > 0.35 ? silhouette(sprite) : sprite, px + 16 - sprite.width, py + 32 - (CHAR_BASELINE + 1) * ART_SCALE);
  if (player.shieldTurns > 0) drawGuardRing(ctx, px, py, now);
}

function drawSpeechBubble(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  speech: string,
  speechUntil: number,
  nowMs: number,
) {
  if (!speech || nowMs >= speechUntil) return;
  const px = x * TILE_PX;
  const py = y * TILE_PX;
  const remain = speechUntil - nowMs;
  const alpha = remain < 600 ? remain / 600 : 1;
  const text = speech.length > 28 ? `${speech.slice(0, 27)}…` : speech;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = "bold 10px monospace";
  const width = Math.min(120, Math.max(36, ctx.measureText(text).width + 10));
  const bx = Math.max(view.x * TILE_PX + 2, Math.min((view.x + VIEW_W) * TILE_PX - width - 2, px + 16 - width / 2));
  const by = Math.max(view.y * TILE_PX + 2, py - 44);
  ctx.fillStyle = "#ffe45e";
  ctx.strokeStyle = "#1f2937";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.rect(bx, by, width, 16);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#1f2937";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, bx + width / 2, by + 8);
  ctx.restore();
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
}

const PARTY_BADGE = new Pix(9, 7);
PARTY_BADGE.stamp(["y..y..y", "yy.y.yy", "yyyyyyy", "ooooooo"], 1, 1, { y: "#ffd84a", o: "#c98a2a" });
PARTY_BADGE.outline("#1b1424");
let partyBadge: HTMLCanvasElement | null = null;

/** Small crown above party members. */
function drawPartyBadge(ctx: CanvasRenderingContext2D, x: number, y: number) {
  partyBadge ??= PARTY_BADGE.toCanvas();
  drawSprite(ctx, partyBadge, snap(x * TILE_PX) + 22, snap(y * TILE_PX) - 14);
}

const GUARD_FRAMES = 3;
let guardRings: HTMLCanvasElement[] | null = null;

/** Blue ring around a player whose guard is up. */
function drawGuardRing(ctx: CanvasRenderingContext2D, px: number, py: number, now: number) {
  guardRings ??= Array.from({ length: GUARD_FRAMES }, (_, frame) => {
    const pix = new Pix(26, 26);
    for (let y = 0; y < 26; y += 1) {
      for (let x = 0; x < 26; x += 1) {
        const distance = Math.hypot(x - 12.5, y - 12.5);
        if (distance < 11.2 || distance > 12.4) continue;
        const turn = Math.floor(((Math.atan2(y - 12.5, x - 12.5) + Math.PI) / (Math.PI * 2)) * 12);
        pix.set(x, y, (turn + frame) % GUARD_FRAMES === 0 ? "#d9f2ff" : "#4aa3de");
      }
    }
    return pix.toCanvas();
  });
  drawSprite(ctx, guardRings[Math.floor(now / 140) % GUARD_FRAMES], px - 10, py - 12);
}

let effectLayer: CanvasRenderingContext2D | null = null;

/** Paints vector effects at art resolution with hard edges, so they match the sprites. */
function drawPixelated(ctx: CanvasRenderingContext2D, paint: (layer: CanvasRenderingContext2D) => void) {
  if (!effectLayer) {
    const canvas = document.createElement("canvas");
    canvas.width = (VIEW_W * TILE_PX) / ART_SCALE;
    canvas.height = (VIEW_H * TILE_PX) / ART_SCALE;
    effectLayer = canvas.getContext("2d", { willReadFrequently: true });
  }
  if (!effectLayer) return;
  const { width, height } = effectLayer.canvas;
  effectLayer.clearRect(0, 0, width, height);
  effectLayer.save();
  effectLayer.scale(1 / ART_SCALE, 1 / ART_SCALE);
  effectLayer.translate(-view.x * TILE_PX, -view.y * TILE_PX);
  paint(effectLayer);
  effectLayer.restore();
  const image = effectLayer.getImageData(0, 0, width, height);
  for (let i = 3; i < image.data.length; i += 4) image.data[i] = image.data[i] >= 90 ? 255 : 0;
  effectLayer.putImageData(image, 0, 0);
  drawSprite(ctx, effectLayer.canvas, view.x * TILE_PX, view.y * TILE_PX);
}

function drawFriendOverlay(ctx: CanvasRenderingContext2D, peer: RemotePeer, nowMs: number, inParty = false) {
  const px = snap(peer.x * TILE_PX);
  const py = snap(peer.y * TILE_PX);
  const ratio = Math.max(0, peer.hp / Math.max(1, peer.maxHp));
  drawHealthBar(ctx, px, py - 14, ratio, ["#34d399", "#fbbf24", "#ef4444"]);

  const label = `${peer.name} ${peer.level}`;
  ctx.font = "bold 9px monospace";
  ctx.textAlign = "center";
  ctx.lineWidth = 3;
  ctx.strokeStyle = "#042f2e";
  ctx.fillStyle = "#5eead4";
  ctx.strokeText(label, px + 16, py - 17);
  ctx.fillText(label, px + 16, py - 17);
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";

  if (inParty) drawPartyBadge(ctx, peer.x, peer.y);
  if (peer.speech && peer.speechUntil) {
    drawSpeechBubble(ctx, peer.x, peer.y, peer.speech, peer.speechUntil, nowMs);
  }
}

const splats = new Map<string, HTMLCanvasElement>();

/** Old RuneScape hit marker: a spiky splat with the number in the middle. */
function drawSplat(ctx: CanvasRenderingContext2D, text: string, cx: number, cy: number, color: string) {
  const outer = text.length > 3 ? 9.2 : 7.8;
  const key = `${color}|${outer}`;
  let splat = splats.get(key);
  if (!splat) {
    const pix = new Pix(22, 22);
    for (let y = 0; y < 22; y += 1) {
      for (let x = 0; x < 22; x += 1) {
        const turn = (Math.atan2(y - 10.5, x - 10.5) / (Math.PI * 2) + 1) * 8;
        const spike = Math.abs((turn % 1) - 0.5) * 2;
        if (Math.hypot(x - 10.5, y - 10.5) <= outer * (0.6 + 0.4 * spike)) pix.set(x, y, color);
      }
    }
    splat = pix.outline("#0f172a").toCanvas();
    splats.set(key, splat);
  }
  drawSprite(ctx, splat, cx - splat.width, cy - splat.height);
  ctx.font = "bold 12px monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#000000";
  ctx.fillText(text, cx + 1, cy + 1);
  ctx.fillStyle = "#ffffff";
  ctx.fillText(text, cx, cy);
}

const FLAMES = [["..r.", ".ro.", "royo", "oywo", ".oy."], [".r..", ".or.", "oyor", "owyo", ".yo."]];
const carried = new Map<string, HTMLCanvasElement>();

/** The light a character carries: a torch in the free hand, or a small star that floats along. */
function drawCarriedLight(ctx: CanvasRenderingContext2D, at: Shift, torch: boolean, now: number): void {
  const frame = Math.floor(now / 120) % 2;
  const key = `${torch}|${frame}`;
  let sprite = carried.get(key);
  if (!sprite) {
    const pix = new Pix(8, 12);
    if (torch) {
      pix.rect(3, 6, 2, 5, "#8a5a36");
      pix.outline("#1b1424");
      pix.stamp(FLAMES[frame], 2, 1, { r: "#e8482f", o: "#ff8a2e", y: "#ffd04a", w: "#fff6cf" });
    } else pix.stamp(frame ? ["...y...", ".y.w.y.", "..www..", "ywwwwwy", "..www..", ".y.w.y.", "...y..."] : [".......", "..ywy..", ".ywwwy.", ".wwwww.", ".ywwwy.", "..ywy..", "......."], 0, 2, { y: "#ffe28a", w: "#ffffff" });
    sprite = pix.toCanvas();
    carried.set(key, sprite);
  }
  const px = at.x * TILE_PX;
  const py = at.y * TILE_PX;
  if (torch) drawSprite(ctx, sprite, snap(px - 6), snap(py + 2));
  else drawSprite(ctx, sprite, snap(px + 10 + Math.cos(now / 620) * 18), snap(py - 18 + Math.sin(now / 410) * 5));
}

const BANNER_MS = 2600;
let banner = { zone: "", since: 0 };

/** Names the place for a moment when somebody walks into it, instead of labels that cover the map. */
function drawBanner(ctx: CanvasRenderingContext2D, zone: string, name: string, now: number): void {
  if (banner.zone !== zone) banner = { zone, since: now };
  const age = now - banner.since;
  if (age > BANNER_MS) return;
  const middle = (VIEW_W * TILE_PX) / 2;
  const open = Math.min(1, age / 260);
  ctx.globalAlpha = Math.min(1, age / 220, (BANNER_MS - age) / 500);
  const half = Math.round(open * 190);
  ctx.fillStyle = "rgba(16, 9, 26, 0.74)";
  ctx.fillRect(middle - half, 30, half * 2, 42);
  ctx.fillStyle = "#c9923a";
  ctx.fillRect(middle - half, 30, half * 2, 2);
  ctx.fillRect(middle - half, 70, half * 2, 2);
  ctx.fillStyle = "#ffe28a";
  for (const side of [-1, 1]) ctx.fillRect(middle + side * half - 4, 47, 8, 8);
  drawPixelText(ctx, name.toUpperCase(), middle, 41, "#ffd98a", 3);
  ctx.globalAlpha = 1;
}

function drawNpc(ctx: CanvasRenderingContext2D, npc: NpcDef, now: number): void {
  const sprite = npcSprite(npc.id, Math.floor(now / 900 + npc.x) % 2);
  if (npc.id === "aldemar") ctx.globalAlpha = 0.72 + Math.sin(now / 600) * 0.12;
  drawSprite(ctx, sprite, npc.x * TILE_PX + 16 - sprite.width, (npc.y + 1) * TILE_PX - CHAR_BASELINE * ART_SCALE);
  ctx.globalAlpha = 1;
}

const spotSprites = new Map<string, HTMLCanvasElement>();

/** A quest item waiting on the ground, with a glint so it is not missed. */
function drawSpot(ctx: CanvasRenderingContext2D, itemId: string, x: number, y: number, now: number): void {
  let sprite = spotSprites.get(itemId);
  if (!sprite) spotSprites.set(itemId, (sprite = buildItemIcon(QUEST_ITEMS[itemId].visual).trimmed().toCanvas()));
  const lift = snap(Math.sin(now / 320 + x) * 3);
  ctx.fillStyle = "rgba(18, 8, 30, 0.35)";
  ctx.fillRect(x * TILE_PX + 8, y * TILE_PX + 26, 16, 4);
  ctx.drawImage(sprite, x * TILE_PX + 4, y * TILE_PX + 2 + lift, 24, 24);
  const glint = (now / 900 + x * 0.3) % 1;
  if (glint < 0.35) {
    ctx.fillStyle = "#fff6cf";
    const size = glint < 0.18 ? 2 : 4;
    ctx.fillRect(x * TILE_PX + 24, y * TILE_PX + 2 + lift - size, 2, size * 2 + 2);
    ctx.fillRect(x * TILE_PX + 24 - size, y * TILE_PX + 2 + lift, size * 2 + 2, 2);
  }
}

/** A vein, a fallen log or flax. Spent ones are pale; the one being worked shakes. */
function drawNode(ctx: CanvasRenderingContext2D, node: GatherNode, ready: boolean, worked: boolean, now: number): void {
  const sprite = nodeSprite(node.material);
  const shake = worked && Math.floor(now / 90) % 6 === 0 ? 2 : 0;
  ctx.fillStyle = "rgba(18, 8, 30, 0.3)";
  ctx.fillRect(node.x * TILE_PX + 5, node.y * TILE_PX + 26, 22, 4);
  ctx.globalAlpha = ready ? 1 : 0.4;
  drawSprite(ctx, sprite, node.x * TILE_PX + 16 - sprite.width + shake, (node.y + 1) * TILE_PX - 2 - sprite.height * ART_SCALE);
  ctx.globalAlpha = 1;
}

/** Who the monster is after: a red arrow over the head, and dots walking from one to the other. */
function drawAim(ctx: CanvasRenderingContext2D, from: Shift, to: Shift, now: number): void {
  ctx.fillStyle = "#ff5a4a";
  for (let i = 0; i < 4; i += 1) {
    const t = ((now / 900 + i / 4) % 1) * 0.8 + 0.1;
    ctx.fillRect(snap((from.x + (to.x - from.x) * t) * TILE_PX + 15), snap((from.y + (to.y - from.y) * t) * TILE_PX + 14), 4, 4);
  }
  const x = snap(to.x * TILE_PX + 16);
  const y = snap(to.y * TILE_PX - 30 + Math.abs(Math.sin(now / 220)) * 4);
  for (const [color, grow] of [["#1b1424", 2], ["#ff5a4a", 0]] as const) {
    ctx.fillStyle = color;
    for (let row = 0; row < 5; row += 1) ctx.fillRect(x - (5 - row) * 2 - grow, y + row * 2 - grow, (5 - row) * 4 + grow * 2, 2 + grow * 2);
  }
}

/** Still picture of one screen and its landmarks, for the world map window. */
export function paintScreen(canvas: HTMLCanvasElement, col: number, row: number): void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.imageSmoothingEnabled = false;
  drawSprite(ctx, groundCanvas(col, row), 0, 0);
  for (let y = 0; y < VIEW_H; y += 1) {
    for (let x = 0; x < VIEW_W; x += 1) {
      const wx = col * VIEW_W + x;
      const wy = row * VIEW_H + y;
      const sprite = objectSprite(TILE_GRID[wy][wx], wx, wy, 0);
      if (sprite) drawSprite(ctx, sprite, x * TILE_PX + 16 - sprite.width, (y + 1) * TILE_PX - sprite.height * ART_SCALE);
      const npc = npcAt(wx, wy);
      if (npc) {
        const body = npcSprite(npc.id, 0);
        drawSprite(ctx, body, x * TILE_PX + 16 - body.width, (y + 1) * TILE_PX - CHAR_BASELINE * ART_SCALE);
      }
    }
  }
}

export function renderWorld(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  lang: Lang,
  now: number,
  flashes: SpellFlash[],
  fxList: FloatingFx[],
  combatFx: CombatFx[] = [],
  remotes: RemotePeer[] = [],
  localSpeech?: { text: string; until: number; x: number; y: number } | null,
  partyIds: string[] = [],
): { flashes: SpellFlash[]; fxList: FloatingFx[]; combatFx: CombatFx[] } {
  ctx.clearRect(0, 0, VIEW_W * TILE_PX, VIEW_H * TILE_PX);
  ctx.imageSmoothingEnabled = false;
  const col = Math.floor(state.player.x / VIEW_W);
  const row = Math.floor(state.player.y / VIEW_H);
  view.x = col * VIEW_W;
  view.y = row * VIEW_H;
  const right = view.x + VIEW_W;
  const bottom = view.y + VIEW_H;
  const onScreen = (entry: { x: number; y: number }) =>
    entry.x >= view.x && entry.x < right && entry.y >= view.y && entry.y < bottom;
  // Someone walking in from the next screen is still outside for half a step.
  const rowOf = (y: number) => Math.max(view.y, Math.min(bottom - 1, Math.round(y)));

  // Everything up to the matching restore is drawn in world coordinates.
  ctx.save();
  ctx.translate(-view.x * TILE_PX, -view.y * TILE_PX);
  drawSprite(ctx, groundCanvas(col, row), view.x * TILE_PX, view.y * TILE_PX);
  for (const exit of EXITS) if (onScreen(exit)) drawExit(ctx, exit, now);

  const playerAt = glide(`me:${state.profileId}`, state.player.x, state.player.y, now);
  const monstersAt = state.monsters.filter(onScreen).map((m) => ({ m, at: glide(`m:${m.uid}`, m.x, m.y, now) }));
  const wall = Date.now();
  const lamps = sceneLamps(col, row, now, combatFx, wall);
  /** Everybody carries a faint glow, so nobody ever loses sight of their own character. */
  const carry = (at: Shift, light: PlayerState["light"]) => {
    lamps.push({ x: at.x + 0.5, y: at.y + 0.5, radius: 1.7, color: "#8f86a8", power: 0.7 });
    const lit = activeLight({ light }, wall);
    if (!lit) return;
    const flicker = lit.kind === "torch" ? Math.sin(now / 90) * 0.1 : Math.sin(now / 800) * 0.08;
    lamps.push({ x: at.x + 0.5, y: at.y + 0.4, radius: lit.radius + 0.5 + flicker, color: lit.kind === "torch" ? LAMP.torch : lit.radius > 8 ? LAMP.vis : LAMP.spell });
  };
  carry(playerAt, state.player.light);
  trackFallen(state.monsters.filter(onScreen), now);
  const pain = sting(`me:${state.profileId}`, state.player.hp, now);
  const strike = combatFx.find((fx) => MELEE.has(fx.kind) && wall - fx.bornAt < LUNGE_MS && fx.fromX === state.player.x && fx.fromY === state.player.y);
  const playerShift = strike ? lunge({ x: strike.fromX, y: strike.fromY }, { x: strike.toX, y: strike.toY }, wall - strike.bornAt) : STILL;
  const answer = pain > 0 ? (1 - pain) * HIT_MS : -1;
  const peersAt = remotes.filter(onScreen).map((peer) => ({ peer, at: glide(`p:${peer.id}`, peer.x, peer.y, now) }));

  for (const { peer, at } of peersAt) carry(at, peer.light);
  const lit = (at: Shift) => !isDark(visibility(at.x, at.y, lamps, wall));
  /** A tree or a roof turns see-through while it covers somebody. */
  const covers = (x: number, y: number) =>
    [playerAt, ...monstersAt.map((entry) => entry.at), ...peersAt.map((entry) => entry.at)].some((at) => Math.abs(at.x - x) < 0.9 && at.y < y && at.y > y - 1.6);

  drawAmbience(ctx, view.x, view.y, now, wall, false);
  showGateOpen(hasGateKey(state.player));
  showOpenDoors((x, y) => (TILE_GRID[y][x] === "chest" ? isCleared(state.player) : gateIsOpen(state.player, x)));
  const spots = visibleSpots(state.player).filter(onScreen);
  const people = NPCS.filter(onScreen);
  const nodes = GATHER_NODES.filter(onScreen);

  const standing: Standing[] = [];
  const stand = (sprite: HTMLCanvasElement, x: number, feet: number) => standing.push({ sprite, x: (x - view.x) * TILE_PX + 16 - sprite.width, feet: (feet - view.y) * TILE_PX });
  for (let y = view.y; y < bottom; y++) {
    for (let x = view.x; x < right; x++) {
      const sprite = objectSprite(TILE_GRID[y][x], x, y, now);
      if (sprite) stand(sprite, x, y + 1);
    }
  }
  for (const npc of people) stand(npcSprite(npc.id, 0), npc.x, npc.y + 1);
  for (const { m, at } of monstersAt) stand(monsterSprite(m.templateId, monsterFrame(m, at.moving, now), state.player.x < m.x), at.x, at.y + 1);
  for (const { peer, at } of peersAt) stand(playerSprite(peerToPlayerState(peer), at.moving, now), at.x, at.y + 1);
  stand(playerSprite(state.player, playerAt.moving, now), playerAt.x, playerAt.y + 1);
  ctx.translate(view.x * TILE_PX, view.y * TILE_PX);
  drawShadows(ctx, standing, VIEW_W * TILE_PX, VIEW_H * TILE_PX);
  ctx.translate(-view.x * TILE_PX, -view.y * TILE_PX);

  // Row by row from the north, so whoever stands further south covers what is behind.
  for (let y = view.y; y < bottom; y++) {
    for (let x = view.x; x < right; x++) {
      const sprite = objectSprite(TILE_GRID[y][x], x, y, now);
      if (!sprite) continue;
      ctx.globalAlpha = sprite.height > 24 && covers(x, y) ? 0.5 : 1;
      drawSprite(ctx, sprite, x * TILE_PX + 16 - sprite.width, (y + 1) * TILE_PX - sprite.height * ART_SCALE);
      ctx.globalAlpha = 1;
    }
    for (const node of nodes) if (node.y === y) drawNode(ctx, node, nodeReady(state.player, node, wall), state.player.dig?.node === node.id, now);
    for (const spot of spots) if (spot.y === y) drawSpot(ctx, spot.itemId, spot.x, spot.y, now);
    for (const npc of people) if (npc.y === y) drawNpc(ctx, npc, now);
    for (const stone of state.gravestones ?? []) {
      if (stone.y === y && onScreen(stone) && stone.items.length > 0) drawSprite(ctx, gravestoneSprite(), stone.x * TILE_PX, y * TILE_PX);
    }
    for (const { m, at } of monstersAt) {
      if (rowOf(at.y) === y) drawMonster(ctx, m, at, m.uid === state.activeMonsterUid, state.player.x < m.x, now, m.uid === state.activeMonsterUid ? lunge(m, state.player, answer) : STILL);
    }
    for (const { peer, at } of peersAt) {
      if (rowOf(at.y) === y) drawPlayer(ctx, peerToPlayerState(peer), at, now);
    }
    if (rowOf(playerAt.y) === y) drawPlayer(ctx, state.player, playerAt, now, playerShift, pain);
  }

  for (const { at, light } of [{ at: playerAt, light: state.player.light }, ...peersAt.map(({ peer, at }) => ({ at, light: peer.light }))]) {
    const held = activeLight({ light }, wall);
    if (held) drawCarriedLight(ctx, at, held.kind === "torch", now);
  }
  const foe = state.monsters.find((m) => m.uid === state.activeMonsterUid);
  chip(`me:${state.profileId}`, playerSprite(state.player, false, now), playerAt.x * TILE_PX, playerAt.y * TILE_PX, foe && foe.x > state.player.x ? -1 : 1, state.player.maxHp, now);
  drawPuffs(ctx, now);
  ctx.restore();
  drawLighting(ctx, col, row, lamps, now, wall);
  drawVignette(ctx);
  ctx.save();
  ctx.translate(-view.x * TILE_PX, -view.y * TILE_PX);
  drawAmbience(ctx, view.x, view.y, now, wall, true);
  drawChips(ctx, now);

  for (const npc of people) {
    const mark = npcMark(state.player, npc.id);
    if (mark) drawPixelText(ctx, mark, npc.x * TILE_PX + 16, npc.y * TILE_PX - 24 + snap(Math.sin(now / 260) * 3), mark === "?" ? "#7be08a" : "#ffd84a", 3);
  }
  for (const { door, level } of CRAWL_LIST) if (onScreen(door)) drawPixelText(ctx, String(level), door.x * TILE_PX + 16, door.y * TILE_PX - 30, threatColor(level, state.player.level), 3);
  for (const { m, at } of monstersAt) {
    const px = snap(at.x * TILE_PX);
    const py = snap(at.y * TILE_PX);
    const active = m.uid === state.activeMonsterUid;
    if (!active && !lit(at)) {
      // In the dark there is only a pair of eyes: bring a light to know what it is.
      const eyes = monsterEyes(m.templateId, Math.floor(now / 420 + m.x) % 2, state.player.x < m.x);
      if (Math.floor(now / 180 + m.x * 7) % 19 !== 0) drawSprite(ctx, eyes, px + 16 - eyes.width, py + 32 - eyes.height * ART_SCALE);
      continue;
    }
    for (const aura of aurasOf(m.uid, active, state.effects, state.player.branch, now)) drawAura(ctx, aura, px, py, now);
    drawHealthBar(ctx, px, py - 8, Math.max(0, m.hp / m.maxHp), ["#2ecc71", "#f39c12", "#e74c3c"]);
    const level = MONSTER_LEVEL[m.templateId];
    drawPixelText(ctx, String(level), px + 16, py - 22, threatColor(level, state.player.level));
    if (active && (state.effects.foeCharge > 0 || state.effects.foeGuard > 0)) drawIntent(ctx, px, py, state.effects.foeCharge > 0, now);
  }
  if (state.effects.webTicks > 0 && state.activeMonsterUid) drawAura(ctx, "web", snap(playerAt.x * TILE_PX), snap(playerAt.y * TILE_PX), now);
  const overlayNow = Date.now();
  for (const { peer, at } of peersAt) {
    drawFriendOverlay(ctx, { ...peer, x: at.x, y: at.y }, overlayNow, partyIds.includes(peer.id));
  }
  for (const [uid, id] of Object.entries(state.player.run?.targets ?? {})) {
    const from = monstersAt.find((entry) => entry.m.uid === uid)?.at;
    const to = id === "me" ? playerAt : peersAt.find((entry) => entry.peer.id === id)?.at;
    if (from && to) drawAim(ctx, from, to, now);
  }
  if (partyIds.length >= 2) {
    drawPartyBadge(ctx, playerAt.x, playerAt.y);
  }
  if (localSpeech) {
    drawSpeechBubble(ctx, localSpeech.x, localSpeech.y, localSpeech.text, localSpeech.until, Date.now());
  }

  const nowMs = Date.now();
  const nextCombatFx = combatFx.filter((fx) => nowMs - fx.bornAt < fx.durationMs);
  const nextFlashes = flashes.filter((fl: SpellFlash) => nowMs - fl.bornAt < fl.durationMs);
  if (nextCombatFx.length + nextFlashes.length > 0) {
    drawPixelated(ctx, (layer) => {
      for (const fl of nextFlashes) {
        const p = Math.max(0, Math.min(1, (nowMs - fl.bornAt) / fl.durationMs));
        layer.strokeStyle = fl.color;
        layer.lineWidth = Math.max(2, 8 * (1 - p));
        layer.beginPath();
        layer.arc(fl.x * TILE_PX + 16, fl.y * TILE_PX + 16, 8 + p * 20, 0, Math.PI * 2);
        layer.stroke();
      }
      for (const fx of nextCombatFx) drawCombatFx(layer, fx, nowMs, TILE_PX);
    });
  }

  for (const fx of nextCombatFx) {
    if (fx.kind !== "level_up") continue;
    const p = (nowMs - fx.bornAt) / fx.durationMs;
    drawPixelText(ctx, "LEVEL UP!", fx.toX * TILE_PX + 16, Math.max(view.y * TILE_PX + 10, snap(fx.toY * TILE_PX - 12 - p * 16)), "#ffd84a");
  }

  const nextFx = fxList.filter((fx: FloatingFx) => nowMs - fx.bornAt < fx.durationMs);
  for (const fx of nextFx) {
    const p = Math.max(0, Math.min(1, (nowMs - fx.bornAt) / fx.durationMs));
    ctx.globalAlpha = p < 0.65 ? 1 : 1 - (p - 0.65) / 0.35;
    drawSplat(ctx, fx.text, fx.x * TILE_PX + 16, snap(fx.y * TILE_PX + 10 - p * 26), fx.color);
  }
  ctx.restore();
  ctx.globalAlpha = 1;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";

  if (pain > 0) {
    ctx.fillStyle = `rgba(200, 30, 40, ${0.16 * pain})`;
    ctx.fillRect(0, 0, VIEW_W * TILE_PX, VIEW_H * TILE_PX);
  }
  const zone = getZoneAt(state.player.x, state.player.y);
  if (!state.activeMonsterUid) drawBanner(ctx, zone, getZoneName(zone, lang), now);

  if (state.player.dead) {
    ctx.fillStyle = "rgba(18, 8, 8, 0.72)";
    ctx.fillRect(0, 0, VIEW_W * TILE_PX, VIEW_H * TILE_PX);
    drawPixelText(ctx, lang === "pt" ? "VOCÊ MORREU" : "YOU DIED", (VIEW_W * TILE_PX) / 2, (VIEW_H * TILE_PX) / 2 - 34, "#ff5252", 4);
    ctx.textAlign = "center";
    ctx.fillStyle = "#f5f5f5";
    ctx.font = "13px monospace";
    ctx.fillText(
      lang === "pt" ? 'Clique em "Reviver" ou diga "reviver"' : 'Tap "Respawn" or say "respawn"',
      (VIEW_W * TILE_PX) / 2,
      (VIEW_H * TILE_PX) / 2 + 18,
    );
    ctx.textAlign = "left";
  }

  return { flashes: nextFlashes, fxList: nextFx, combatFx: nextCombatFx };
}
