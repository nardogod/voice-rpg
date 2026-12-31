import { fleshOf } from "./figures/tones";
import { inHand } from "../combat/shieldArm";
import { SURGES, SURGE_GIVER } from "../content/surges";
import { breedOf, coatOf, plainLook } from "../battle/breeds";
import { holdLook } from "../battle/ways";
import { drawGlory } from "./glory";
import { gloryOf } from "../adventure/grades";
import { kinOf, levelFor } from "../combat/might";
import { titleById, titleOf, type Title } from "../player/titles";
import { forgeLevel } from "../player/progress";
import { SHINE, drawWonders } from "./wonders";
import { ITEMS } from "../content/items";
import type { GroundItem, ItemDef, SkillId } from "../types";
import { armSkill } from "../player/skills";
import { portalOpen } from "../adventure/portal";
import { isNews, isSpent, stoneDoorOpen, thingAt } from "../adventure/mysteries";
import { THINGS, type Thing } from "../content/mysteries";
import { carcassNear, lyingOf } from "../player/carcass";
import { homeOf } from "../adventure/home";
import { guideWay, questPrey, type Way } from "../adventure/guide";
import { huntIsOver } from "../adventure/dungeons";
import { drawChips, throwChips } from "./chips";
import { drawShadows, type Standing } from "./shadows";
import { MAP_H, MAP_W, NPCS, VIEW_H, VIEW_W, TILE_GRID, TILE_PX, cameraAt, depthAt, hasSky, type NpcDef } from "../content/data";
import { buildItemIcon } from "./itemIcons";
import { isCityZone } from "../helpers";
import { npcSprite, npcWho } from "./npcArt";
import { passersBy, type Passer } from "./crowd";
import { SHOPS } from "../content/shops";
import { chairSprite, signSpot, signSprite } from "./signs";
import { QUEST_ITEMS, hasGateKey, isGone, npcMark, visibleSpots } from "../adventure/story";
import { dimming, drawCombatFx, drawFloorFx, tremor } from "./fx";
import { glow, star } from "./glow";
import { stage } from "../battle/stage";
import { chosen } from "../online/chosen";
import { friendsScene } from "../online/sharedWorld";
import { floorOf, solid } from "./solid";
import { tallOf, unitOf, wideOf } from "./sprite";
import { peerToPlayerState, type RemotePeer } from "../online/multiplayer";
import { aurasOf, drawAura } from "./elementFx";
import { cornerAt, lens, rowsSeen, useLens } from "./lens";
import { stepMs } from "../player/pace";
import { natureOf } from "../battle/temper";
import { blessingsOf, battleOf, fighting, formOf, wayMarks, artOfZone, wallOf, type Zone, type Pet } from "../battle/state";
import { FORMS } from "../battle/arts";
import type { World3 } from "../art3d/world";
import type { Block, Look, Plant } from "../art3d/figure";
import { LOOKOUTS, LOST_PAGES, hasFound, riddleOf } from "../adventure/explore";
import { LINES, LINE_IDS } from "../content/tiers";
import { WALK_STEP_MS } from "../ui/heldWalk";
import { threatColor } from "../player/progress";
import { ART_SCALE, Pix, hash, lighter } from "./pixelArt";
import { drawPixelText } from "./pixelFont";
import { characterSprite, monsterEyes, monsterSprite, type Body, type Pose } from "./sprites";
import { GATHER_NODES, NODE_REST_MS, NODE_UNITS, backOf, nodeReady, tradeSkill, MARK_MS, type GatherNode } from "../player/gathering";
import { groundCanvas } from "./pixelTiles";
import { gravestoneSprite, nodeSprite, objectSprite, showGateOpen, showOpenDoors, showSpent } from "./props";
import { CRAWL_LIST, gateIsOpen, isCleared } from "../adventure/crawl";
import { drawAmbience } from "./ambience";
import { getZoneAt, placeName } from "../helpers";
import { activeLight } from "../player/light";
import { LAMP, drawLighting, drawVignette, lightMap, isDark, sceneLamps, showBurning, showGrim, visibility } from "./lighting";
import { climateAt } from "./grim";
import { cast, warm } from "./cast";
import type {
  CombatFx,
  FloatingFx,
  GameState,
  Lang,
  MapMonster,
  PlayerState,
  SpellFlash,
} from "../types";

/** The canvas has this many pixels for each one of the painter's: room for the shaped sprites. */
export const SHARP = 2.25;
const CALM = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/** Screen on show, as its top-left tile. */
/** The corner of the picture, in tiles. It glides along with the player. */
export const view = { x: 0, y: 0 };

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
function glide(id: string, x: number, y: number, now: number, pace: (x: number, y: number) => number = () => WALK_STEP_MS): { x: number; y: number; moving: boolean } {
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
      durationMs: walk ? Math.min(MAX_WALK_MS, pace(motion.x, motion.y) * (tiles < 2 ? 1 : tiles)) : 0,
    };
    motions.set(id, motion);
  }
  return at(motion);
}

/** The drawing takes as long as the rules say, so a walk never stops between two tiles. */
const ownPace = (state: GameState) => (x: number, y: number) => stepMs({ player: { ...state.player, x, y }, battle: state.battle }) + 12;

/** Keeps sprites on whole canvas pixels while they slide. */
function snap(value: number): number {
  return Math.round(value * SHARP) / SHARP;
}

function drawSprite(ctx: CanvasRenderingContext2D, sprite: HTMLCanvasElement, x: number, y: number) {
  const picture = solid(sprite);
  // An icon is stretched, and a figure waits for its shaped picture: both look better smooth.
  ctx.imageSmoothingEnabled = picture === sprite || unitOf(sprite) === ART_SCALE;
  ctx.drawImage(picture, snap(x), snap(y), wideOf(sprite), tallOf(sprite));
  ctx.imageSmoothingEnabled = false;
}

/** Centred on a tile and standing on its lower edge. */
function drawStanding(ctx: CanvasRenderingContext2D, sprite: HTMLCanvasElement, px: number, py: number) {
  drawSprite(ctx, sprite, px + 16 - wideOf(sprite) / 2, py + 32 - tallOf(sprite));
}

const arrivals = new Map<string, number>();
/**
 * The painted floor, in pieces of one view each. While a piece is on its way the small one stands in, and
 * the change is a short fade. Pieces just outside the picture are ordered before anybody gets there.
 */
function drawFloor(ctx: CanvasRenderingContext2D, now: number) {
  const [width, height] = [VIEW_W * TILE_PX, VIEW_H * TILE_PX];
  const each = (reach: number, visit: (col: number, row: number) => void) => {
    const [left, top] = [Math.max(0, view.x - reach), Math.max(0, view.y - reach)];
    for (let row = Math.floor(top / VIEW_H); row * VIEW_H < Math.min(MAP_H, view.y + VIEW_H + reach); row += 1)
      for (let col = Math.floor(left / VIEW_W); col * VIEW_W < Math.min(MAP_W, view.x + VIEW_W + reach); col += 1) visit(col, row);
  };
  const seen = new Set<string>();
  each(0, (col, row) => {
    const key = `${col},${row}`;
    seen.add(key);
    const [x, y] = [col * width, row * height];
    const floor = floorOf(col, row);
    if (!floor) arrivals.set(key, Infinity);
    else if (arrivals.get(key) === Infinity) arrivals.set(key, now);
    const shown = Math.min(1, (now - (arrivals.get(key) ?? -Infinity)) / 260);
    if (!(shown >= 1)) {
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(groundCanvas(col, row), x, y, width, height);
      ctx.imageSmoothingEnabled = false;
    }
    if (!floor || !(shown > 0)) return;
    ctx.globalAlpha = shown;
    // One pixel over the edge, or a hairline shows between two pieces.
    ctx.drawImage(floor, x, y, width + 1 / SHARP, height + 1 / SHARP);
    ctx.globalAlpha = 1;
  });
  each(5, (col, row) => { if (!seen.has(`${col},${row}`)) floorOf(col, row); });
}

const HIT_MS = 170;
const LUNGE_MS = 190;
const SWING_MS = 260;
const PUFF_MS = 620;
const MELEE = new Set(["slash", "blunt", "bleed_slash", "shield_wave", "fire_shield", "storm_shield", "ice_shield"]);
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

function drawFlash(ctx: CanvasRenderingContext2D, sprite: HTMLCanvasElement, x: number, y: number, hurt: number): void {
  ctx.globalAlpha = Math.min(1, hurt * 1.3);
  ctx.drawImage(silhouette(solid(sprite)), snap(x), snap(y), wideOf(sprite), tallOf(sprite));
  ctx.globalAlpha = 1;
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

function drawPuffs(ctx: CanvasRenderingContext2D, now: number, place: (at: Shift) => Shift = (at) => at): void {
  for (const fallen of puffs) {
    const puff = { ...fallen, ...place(fallen) };
    const t = (now - puff.at) / PUFF_MS;
    const [x, y] = [puff.x * TILE_PX + 16, puff.y * TILE_PX + 20];
    for (let i = 0; i < 12; i += 1) {
      const angle = (i / 12) * Math.PI * 2 + 0.4;
      const reach = 4 + (1 - (1 - t) ** 3) * (18 + (i % 3) * 7);
      glow(ctx, x + Math.cos(angle) * reach, y + Math.sin(angle) * reach * 0.6 - t * 16, 9 + t * 9, i % 3 ? "#d8c8e4" : "#fff0d0", (1 - t) * 0.6);
    }
    // What is left of it goes up.
    ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < 5; i += 1) star(ctx, x + Math.sin(i * 2.1 + t * 4) * 12, y - t * 40 - i * 3, 9 * (1 - t), "#ffe08a", 1 - t);
    ctx.globalCompositeOperation = "source-over";
  }
}

/** A soft patch under the feet, so nobody floats. The long shadow comes from `drawShadows`. */
function drawShadow(ctx: CanvasRenderingContext2D, px: number, py: number, width: number) {
  glow(ctx, px + 16, py + 30, width * 0.8, "#140c20", 0.75, 0.42);
}

/** Stands and breathes, or walks: one leg, together, the other leg, together. Two steps in a row would look like sliding. */
const GAIT = [2, 0, 3, 0];
const frameOf = (seed: number, moving: boolean, now: number) => (moving ? GAIT[Math.floor(now / 95 + seed * 1.7) % 4] : Math.floor(now / 420 + seed) % 2);
/** Every step lifts the body a little, so that those without legs move too. */
const bob = (seed: number, moving: boolean, now: number) => (moving ? Math.abs(Math.sin((now / 190 + seed * 0.85) * Math.PI)) * 0.075 : 0);
const monsterFrame = (m: MapMonster, moving: boolean, now: number) => frameOf(m.uid.length + (m.uid.charCodeAt(m.uid.length - 1) % 7), moving, now);
const formNow = (state: GameState, wall: number) => formOf(battleOf(state), wall);
let lastWest = false;
/** The character in its own body, or in the one it has taken. */
function heroSprite(state: GameState, player: PlayerState, moving: boolean, now: number, blow = -1): { sprite: HTMLCanvasElement; size: number } {
  const form = formNow(state, Date.now());
  if (player.facing === "west" || player.facing === "east") lastWest = player.facing === "west";
  if (!form) return { sprite: playerSprite(player, moving, now, blow), size: 1 };
  return { sprite: monsterSprite(form.flat ?? form.look, blow >= 0 && blow < 1 ? 2 : frameOf(0, moving, now), lastWest), size: form.size };
}
const strollerSprite = ({ x, gear, body, facing, walks }: Passer, wall: number) => characterSprite(gear, facing, walks ? (["stepA", "idle", "stepB", "idle"] as const)[Math.floor(wall / 115 + x) % 4] : Math.floor(wall / 900) % 2 ? "breathe" : "idle", 0, body);
const petSprite = (state: GameState, pet: { look: string; west?: boolean; id: string }, moving: boolean, now: number) =>
  pet.look === "me" ? playerSprite({ ...state.player, facing: pet.west ? "west" : "east" }, moving, now) : monsterSprite(plainLook(pet.look), frameOf(pet.id.length, moving, now), Boolean(pet.west));

function playerPose(moving: boolean, now: number): Pose {
  if (moving) return (["stepA", "idle", "stepB", "idle"] as const)[Math.floor(now / 115) % 4];
  return Math.floor(now / 560) % 2 === 0 ? "idle" : "breathe";
}

const bodyOf = (player: PlayerState): Body => ({ ...fleshOf(player), shine: player.shine ?? forgeLevel(player, inHand(player)), hold: player.hold ?? holdLook(player) });
const SWINGS: Pose[] = ["swing0", "swing1", "swing2", "swing3"];
/** `blow` runs from 0 to 1 while a weapon comes down. */
function playerSprite(player: PlayerState, moving: boolean, now: number, blow = -1): HTMLCanvasElement {
  const cape = player.cape ?? backOf(player);
  if (cast.on) warm(player.equipment, cape, bodyOf(player));
  const look = (pose: Pose) => characterSprite(player.equipment, player.facing, pose, cape, bodyOf(player));
  if (blow < 0 || blow >= 1) return look(playerPose(moving, now));
  return look(SWINGS[Math.floor(blow * SWINGS.length)]);
}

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
  const hop = snap(bob(m.uid.length, at.moving, now) * TILE_PX);
  chip(`m:${m.uid}`, sprite, px, py - hop, facingWest ? 1 : -1, m.maxHp, now);
  drawShadow(ctx, px, py, 26);
  if (m.rare) {
    // A golden rim around the body and a ring on the ground: rare at first sight, by day and by night.
    const pulse = 0.75 + Math.sin(now / 260) * 0.25;
    glow(ctx, px + 16, py + 20, 40, "#ffc030", 0.8 * pulse, 0.8);
    ctx.strokeStyle = `rgba(255, 216, 74, ${pulse})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(px + 16, py + 28, 19, 8, 0, 0, Math.PI * 2);
    ctx.stroke();
    const [left, top] = [px + 16 - wideOf(sprite) / 2, py + 32 - tallOf(sprite)];
    ctx.save();
    ctx.shadowColor = "#ffd23a";
    ctx.shadowBlur = 7 * SHARP * pulse;
    drawSprite(ctx, sprite, left, top - hop);
    drawSprite(ctx, sprite, left, top - hop);
    ctx.restore();
  }
  drawStanding(ctx, sprite, px, py - hop);
  if (hurt > 0) drawFlash(ctx, sprite, px + 16 - wideOf(sprite) / 2, py + 32 - tallOf(sprite), hurt);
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

/** Small numbers that must be read at a glance: real letters with a dark rim, not dots. */
function drawCrisp(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, color: string): void {
  ctx.save();
  ctx.font = `800 ${size}px "Trebuchet MS", Verdana, Arial, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  ctx.lineWidth = size * 0.3;
  ctx.strokeStyle = "#0d0812";
  ctx.strokeText(text, x, y);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
  ctx.restore();
}
/** A wide bar with the health in numbers over it, for a monster in a fight. */
function drawFoeBar(ctx: CanvasRenderingContext2D, px: number, py: number, hp: number, maxHp: number, active: boolean) {
  const ratio = Math.max(0, hp / maxHp);
  const wide = active ? 46 : 34;
  const x = px + 16 - wide / 2;
  ctx.fillStyle = "#120c1a"; ctx.fillRect(x - 1, py - 1, wide + 2, 7);
  ctx.fillStyle = "#5a1512"; ctx.fillRect(x, py, wide, 5);
  ctx.fillStyle = ratio > 0.5 ? "#2ecc40" : ratio > 0.25 ? "#f5a623" : "#ff4a3a"; ctx.fillRect(x, py, Math.max(hp > 0 ? 1 : 0, wide * ratio), 5);
  ctx.fillStyle = "rgba(255,255,255,.28)"; ctx.fillRect(x, py, wide * ratio, 1.6);
  drawCrisp(ctx, active ? `${hp} / ${maxHp}` : String(hp), px + 16, py - 7, active ? 10.5 : 9, active ? "#ffffff" : "#e4dcf0");
}

/** Marked by somebody who has beasts. */
const hunted = (state: GameState, m: MapMonster, wall: number): boolean => state.player.branch === "naturalist" && (battleOf(state).foes[m.uid]?.mark ?? 0) > wall;
/** Over a fallen beast: a knife, and a ring that fills while it works. */
function drawKnife(ctx: CanvasRenderingContext2D, x: number, y: number, now: number, near: boolean, part: number) {
  const k = (near ? 1.25 : 1) * (1 + Math.sin(now / 260) * 0.05);
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
  ctx.fillStyle = "#1a120ce0"; ctx.beginPath(); ctx.arc(0, 0, 10, 0, 7); ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = near ? "#ffd84a" : "#c8a878"; ctx.beginPath(); ctx.arc(0, 0, 10, 0, 7); ctx.stroke();
  if (part >= 0) { ctx.lineWidth = 3.5; ctx.strokeStyle = "#7be08a"; ctx.beginPath(); ctx.arc(0, 0, 10, -Math.PI / 2, -Math.PI / 2 + Math.min(1, part) * Math.PI * 2); ctx.stroke(); }
  ctx.rotate(-0.7 + (part >= 0 ? Math.sin(now / 70) * 0.25 : 0));
  ctx.fillStyle = "#e8eef4"; ctx.beginPath(); ctx.moveTo(-1.8, 1); ctx.lineTo(-1.8, -5); ctx.quadraticCurveTo(-1, -8, 2.2, -8.4); ctx.lineTo(2.2, 1); ctx.fill();
  ctx.fillStyle = "#a8683a"; ctx.fillRect(-1.6, 1.4, 3.4, 5.6);
  ctx.restore();
}
/** Something that still has a thing to say or to do: a small sheet or a spark that floats over it. */
function drawNews(ctx: CanvasRenderingContext2D, x: number, y: number, now: number, thing: Thing) {
  const lift = Math.sin(now / 420 + thing.x) * 2.5;
  ctx.save(); ctx.translate(x, y + lift);
  glow(ctx, 0, 0, 15, "#ffd98a", 0.55);
  if (thing.kind === "writing" || thing.kind === "slab") {
    ctx.fillStyle = "#1a120c"; ctx.fillRect(-7.5, -9, 15, 17);
    ctx.fillStyle = "#f4e6c0"; ctx.fillRect(-6, -7.5, 12, 14);
    ctx.fillStyle = "#8a6a3c"; for (const [i, w] of [8, 8, 5].entries()) ctx.fillRect(-4, -4.5 + i * 3.6, w, 1.5);
  } else {
    ctx.rotate(Math.PI / 4); ctx.fillStyle = "#1a120c"; ctx.fillRect(-6, -6, 12, 12); ctx.fillStyle = "#8fe0ff"; ctx.fillRect(-4.2, -4.2, 8.4, 8.4); ctx.fillStyle = "#ffffff"; ctx.fillRect(-2.6, -2.6, 3, 3);
  }
  ctx.restore();
}
/** How far the eye catches it. */
const CATCHES = 9;
function drawSigns(ctx: CanvasRenderingContext2D, state: GameState, now: number, wall: number, place: (at: Shift) => Shift, seen: (at: Shift) => boolean) {
  const { player } = state;
  for (const thing of THINGS) if (seen(thing) && Math.hypot(thing.x - player.x, thing.y - player.y) <= CATCHES && isNews(player, thing)) { const at = place(thing); drawNews(ctx, at.x * TILE_PX + 16, at.y * TILE_PX - 18, now, thing); }
  const near = carcassNear(player, wall);
  for (const body of lyingOf(player, wall)) if (seen(body)) {
    const at = place(body);
    const { flay } = player;
    drawKnife(ctx, at.x * TILE_PX + 16, at.y * TILE_PX - 4, now, near?.uid === body.uid, flay && flay.uid === body.uid ? (wall - flay.from) / (flay.until - flay.from) : -1);
  }
}
/** The paw over a prey that the beasts were sent at. */
/** Two red darts beside the level: this one stands among its own, and hits harder for it. */
function drawKin(ctx: CanvasRenderingContext2D, x: number, y: number) {
  for (const [wide, color] of [[4.4, "#1a0808"], [2, "#ff6a4a"]] as const) {
    ctx.strokeStyle = color; ctx.lineWidth = wide; ctx.lineJoin = "round"; ctx.lineCap = "round";
    ctx.beginPath();
    for (const j of [0, 4.5]) { ctx.moveTo(x - 3.6, y + j); ctx.lineTo(x, y + j - 3.4); ctx.lineTo(x + 3.6, y + j); }
    ctx.stroke();
  }
}
function drawPaw(ctx: CanvasRenderingContext2D, x: number, y: number, now: number) {
  const k = 1 + Math.sin(now / 140) * 0.1;
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
  for (const [grow, color] of [[1.4, "#1a0c08"], [0, "#ffb04a"]] as const) {
    ctx.fillStyle = color;
    for (const [dx, dy, r] of [[0, 2.5, 4.2], [-5.4, -2, 1.9], [-2, -4.8, 2], [2, -4.8, 2], [5.4, -2, 1.9]]) { ctx.beginPath(); ctx.ellipse(dx, dy, r + grow, (dy > 0 ? r * 0.85 : r * 1.25) + grow, 0, 0, 7); ctx.fill(); }
  }
  ctx.restore();
}
/** Over an ally: its health. It stays until this is empty. */
/** An evolved beast is larger than the last. */
const petSize = (player: PlayerState, look: string): number => breedOf(player, look)?.size ?? 1;
function drawPetBar(ctx: CanvasRenderingContext2D, px: number, py: number, pet: Pet, color = "#c8f0e0") {
  ctx.save();
  ctx.font = "bold 10px Inter, sans-serif"; ctx.textAlign = "center"; ctx.lineWidth = 3; ctx.strokeStyle = "#0c1420"; ctx.fillStyle = color;
  const text = !pet.id.includes("/") ? `${Math.ceil(pet.hp)}/${pet.maxHp}` : "";
  ctx.strokeText(text, px + 16, py - 4); ctx.fillText(text, px + 16, py - 4);
  ctx.restore();
  const [life, wide] = [Math.max(0, pet.hp / pet.maxHp), 32];
  const x = px + 16 - wide / 2;
  ctx.fillStyle = "#0c1420"; ctx.fillRect(x - 1, py - 1, wide + 2, 6);
  ctx.fillStyle = "#16363a"; ctx.fillRect(x, py, wide, 4);
  ctx.fillStyle = life > 0.5 ? "#4ad8c0" : life > 0.25 ? "#f5a623" : "#ff4a3a"; ctx.fillRect(x, py, Math.max(1, wide * life), 4);
  if (pet.until === undefined || !pet.span) return;
  // How long it still stays.
  ctx.fillStyle = "#0c1420"; ctx.fillRect(x - 1, py + 5, wide + 2, 3);
  ctx.fillStyle = "#a8e0ff"; ctx.fillRect(x, py + 5, wide * Math.max(0, Math.min(1, (pet.until - Date.now()) / pet.span)), 2);
}

function drawPlayer(
  ctx: CanvasRenderingContext2D,
  player: PlayerState,
  at: { x: number; y: number; moving: boolean },
  now: number,
  shift: Shift = STILL,
  hurt = 0,
  blow = -1,
) {
  const px = snap(at.x * TILE_PX + shift.x + (hurt > 0 ? Math.sin(now / 14) * 4 * hurt : 0));
  const py = snap(at.y * TILE_PX + shift.y);
  drawShadow(ctx, px, py, 22);
  // The forge shows on the weapon: a light of its own by the hand that holds it.
  const shine = bodyOf(player).shine ?? 0;
  if (shine >= 3 && !player.dead) glow(ctx, px + (player.facing === "west" ? 6 : 26), py + 12, 7 + shine + Math.sin(now / 240) * 1.5, SHINE[Math.min(8, shine)], 0.16 + shine * 0.05);
  const sprite = playerSprite(player, at.moving, now, blow);
  if (!player.dead) drawGlory(ctx, px, py, gloryOf(player), now);
  // Whoever is away in an AFK dungeon leaves only a faint figure behind.
  if (player.afk) ctx.globalAlpha = 0.65;
  drawStanding(ctx, sprite, px, py);
  ctx.globalAlpha = 1;
  if (hurt > 0) drawFlash(ctx, sprite, px + 16 - wideOf(sprite) / 2, py + 32 - tallOf(sprite), hurt);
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
  const width = Math.min(190, Math.max(36, ctx.measureText(text).width + 10));
  const bx = Math.max(view.x * TILE_PX + 2, Math.min((view.x + lens.w) * TILE_PX - width - 2, px + 16 - width / 2));
  const by = Math.max(view.y * lens.k * TILE_PX + 2, py - 44);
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

/** Over the head of whoever is away in an AFK dungeon. `ready` turns it green when there is a prize to claim. */
function drawAfkSign(ctx: CanvasRenderingContext2D, x: number, y: number, now: number, text: string, ready: boolean) {
  const width = text.length * 9 + 8;
  const left = snap(x * TILE_PX + 16 - width / 2);
  const top = snap(y * TILE_PX - 36 + (ready ? Math.abs(Math.sin(now / 300)) * -3 : 0));
  ctx.fillStyle = "#1b1424";
  ctx.fillRect(left - 2, top - 2, width + 4, 20);
  ctx.fillStyle = ready ? "#2f8f4a" : "#5a4a9a";
  ctx.fillRect(left, top, width, 16);
  ctx.fillStyle = ready ? "#7be08a" : "#8f7fd8";
  ctx.fillRect(left, top, width, 2);
  drawPixelText(ctx, text, left + width / 2, top + 4, "#ffffff", 1.5);
  if (ready) return;
  for (let i = 0; i < 2; i += 1) {
    const p = (now / 2200 + i / 2) % 1;
    ctx.globalAlpha = Math.sin(p * Math.PI);
    drawPixelText(ctx, "Z", left + width + 4 + p * 8, top + 4 - p * 18, "#c8bcff", 1 + p);
  }
  ctx.globalAlpha = 1;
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

/** The name of whoever is playing and how much life is left, small and over the head. */
/** The title of somebody, small and golden. */
function drawTitle(ctx: CanvasRenderingContext2D, x: number, y: number, title: Title | undefined, lang: Lang): void {
  if (!title) return;
  ctx.font = "600 6.5px Inter, system-ui, sans-serif";
  ctx.textAlign = "center"; ctx.lineWidth = 2.4; ctx.strokeStyle = "rgba(10, 8, 14, 0.85)"; ctx.fillStyle = "#f0c45a";
  ctx.strokeText(title.name[lang], x, y); ctx.fillText(title.name[lang], x, y);
}
function drawOwnPlate(ctx: CanvasRenderingContext2D, x: number, y: number, name: string, life: number, title: Title | undefined, lang: Lang): void {
  drawTitle(ctx, x, y - 5, title, lang);
  const lift = title ? 7.5 : 0;
  ctx.font = "600 7px Inter, system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.lineWidth = 2.4; ctx.strokeStyle = "rgba(10, 8, 14, 0.85)"; ctx.fillStyle = "#fff8e8";
  ctx.strokeText(name, x, y - 5 - lift); ctx.fillText(name, x, y - 5 - lift);
  ctx.fillStyle = "rgba(10, 8, 14, 0.9)"; ctx.fillRect(x - 14, y - 2.5, 28, 3.6);
  ctx.fillStyle = life > 0.5 ? "#7ed04a" : life > 0.25 ? "#f0b03c" : "#e0483a"; ctx.fillRect(x - 13.3, y - 1.8, 26.6 * Math.max(0, Math.min(1, life)), 2.2);
  ctx.textAlign = "left";
}

/** How far the way of the trail has come, under the name: a mark for each step, and all of them shine when it is full. */
function drawWay(ctx: CanvasRenderingContext2D, x: number, y: number, state: GameState, now: number, wall: number): void {
  const come = wayMarks(state, wall);
  if (!come || state.player.dead || (come.n === 0 && !fighting(state))) return;
  const { way, n } = come;
  const full = n >= way.most;
  const [gap, r] = [7, 2.6];
  for (let i = 0; i < way.most; i += 1) {
    const px = x + (i - (way.most - 1) / 2) * gap;
    if (i < n && full) glow(ctx, px, y, 7 + Math.sin(now / 110) * 1.5, way.color, 0.9);
    ctx.fillStyle = "rgba(10, 8, 14, 0.92)"; ctx.beginPath(); ctx.arc(px, y, r + 1.2, 0, 7); ctx.fill();
    ctx.fillStyle = i < n ? way.color : "#4a4a58"; ctx.beginPath(); ctx.arc(px, y, r, 0, 7); ctx.fill();
  }
}

function drawFriendOverlay(ctx: CanvasRenderingContext2D, peer: RemotePeer, nowMs: number, inParty = false, lang: Lang = "pt") {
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
  const title = titleById(peer.title);
  const lift = title ? 8 : 0;
  ctx.strokeText(label, px + 16, py - 17 - lift);
  ctx.fillText(label, px + 16, py - 17 - lift);
  drawTitle(ctx, px + 16, py - 17, title, lang);
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";

  if (chosen().friend === peer.id) { ctx.strokeStyle = "#5af0a0"; ctx.lineWidth = 2; ctx.strokeRect(px - 1, py - 16, 34, 8); }
  if (inParty) drawPartyBadge(ctx, peer.x, peer.y);
  if (peer.speech && peer.speechUntil) {
    drawSpeechBubble(ctx, peer.x, peer.y, peer.speech, peer.speechUntil, nowMs);
  }
}

/** A number that jumps out of the body, falls to one side and fades. */
/** Stains of the old kind: flat, with a dark rim and points all around. Drawn once for each kind. */
const STAINS = { /** A critical one. */ crit: ["#e8780c", "#7a3204", "#ffd060"], /** What one's allies do. */ pet: ["#148f86", "#0a4644", "#7af0e0"], hit: ["#c81e14", "#7a0c08", "#ff5a48"], mine: ["#c81e14", "#7a0c08", "#ff5a48"], miss: ["#2a4ed0", "#142a80", "#6a90ff"], venom: ["#2f9a1c", "#17560c", "#7ae05a"], heal: ["#a03ad8", "#561a80", "#dc92ff"] } as const;
const stains = new Map<string, HTMLCanvasElement>();
function stainOf(kind: keyof typeof STAINS): HTMLCanvasElement {
  let canvas = stains.get(kind);
  if (canvas) return canvas;
  const [main, dark, light] = STAINS[kind];
  canvas = document.createElement("canvas");
  canvas.width = canvas.height = 84;
  const c = canvas.getContext("2d")!;
  c.scale(3, 3);
  c.translate(14, 14);
  const shape = (k: number) => {
    c.beginPath();
    if (kind === "heal") { for (let a = 0; a <= 40; a += 1) { const t = (a / 40) * Math.PI * 2; const r = (9.6 + Math.sin(t * 8) * 0.9) * k; c.lineTo(Math.cos(t) * r * 1.12, Math.sin(t) * r); } }
    else if (kind === "miss") { c.moveTo(0, -11 * k); for (const [x, y] of [[9, -8], [10, 2], [6, 8], [0, 11.5], [-6, 8], [-10, 2], [-9, -8]]) c.lineTo(x * k, y * k); }
    else for (let i = 0; i < 20; i += 1) { const t = (i / 20) * Math.PI * 2 - Math.PI / 2; const long = [12.4, 10.6, 13, 11, 12][Math.floor(i / 2) % 5]; const r = (i % 2 ? 8 : long) * k; c.lineTo(Math.cos(t) * r * 1.08, Math.sin(t) * r); }
    c.closePath();
  };
  shape(1.1); c.fillStyle = "#120808"; c.fill();
  shape(1); c.fillStyle = dark; c.fill();
  shape(0.86); c.fillStyle = main; c.fill();
  c.save(); shape(0.86); c.clip(); c.globalAlpha = 0.45; c.fillStyle = light; c.beginPath(); c.ellipse(-2.5, -6, 8, 4, -0.3, 0, 7); c.fill(); c.restore();
  stains.set(kind, canvas);
  return canvas;
}
/** The four places a stain takes on a body, in dots from its middle. */
const SEATS = [[0, 0], [0, -25], [-21, -12], [21, -12]] as const;
function drawStain(ctx: CanvasRenderingContext2D, fx: FloatingFx, p: number): void {
  const [dx, dy] = SEATS[fx.seat ?? 0];
  const [x, y] = [fx.x * TILE_PX + 16 + dx, fx.y * TILE_PX + 8 + dy];
  const born = p < 0.07 ? 0.6 + (p / 0.07) * 0.6 : p < 0.13 ? 1.2 - ((p - 0.07) / 0.06) * 0.2 : 1;
  const size = (fx.splat === "crit" ? 48 : fx.text.length > 3 ? 40 : fx.text.length > 2 ? 35 : 31) * born;
  ctx.save();
  // It sits there and is gone, as it was in those years: no floating, no slow fading.
  ctx.globalAlpha = p > 0.92 ? (1 - p) / 0.08 : 1;
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(stainOf(fx.splat!), x - size / 2, y - size / 2, size, size);
  drawCrisp(ctx, fx.text, x, y + 0.8, (fx.text.length > 3 ? 11 : 12.5) * born, "#ffffff");
  ctx.restore();
}

function drawNumber(ctx: CanvasRenderingContext2D, fx: FloatingFx, p: number): void {
  if (fx.splat) return drawStain(ctx, fx, p);
  const isNumber = /^[-+]?\d+$/.test(fx.text);
  const side = isNumber ? (fx.id % 2 ? 1 : -1) * (0.7 + (fx.id % 3) * 0.25) : 0;
  const x = fx.x * TILE_PX + 16 + side * 20 * p;
  const y = fx.y * TILE_PX - 2 - (isNumber ? 4 * 24 * p * (1 - p * 0.86) : 22 * p);
  const pop = isNumber && p < 0.16 ? 3.6 - (p / 0.16) * 1.4 : isNumber ? 2.2 : fx.text.length > 14 ? 1 : 1.5;
  ctx.globalAlpha = p < 0.7 ? 1 : 1 - (p - 0.7) / 0.3;
  drawPixelText(ctx, fx.text.replace(/^-/, ""), x, y - pop * 3.5, isNumber ? lighter(fx.color, 0.3) : fx.color, pop);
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
  const middle = (lens.w * TILE_PX) / 2;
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
  const shop = SHOPS[npc.id];
  if (shop) { const at = signSpot(npc); drawStanding(ctx, signSprite(shop.service), at.x * TILE_PX, at.y * TILE_PX); }
  const sprite = npcSprite(npc.id, Math.floor(now / 900 + npc.x) % 2);
  if (npc.id === "aldemar") ctx.globalAlpha = 0.72 + Math.sin(now / 600) * 0.12;
  drawStanding(ctx, sprite, npc.x * TILE_PX, npc.y * TILE_PX);
  ctx.globalAlpha = 1;
}

const spotSprites = new Map<string, HTMLCanvasElement>();

/** A quest item waiting on the ground, with a glint so it is not missed. */
function drawSpot(ctx: CanvasRenderingContext2D, itemId: string, x: number, y: number, now: number): void {
  let sprite = spotSprites.get(itemId);
  if (!sprite) spotSprites.set(itemId, (sprite = buildItemIcon(QUEST_ITEMS[itemId].visual).trimmed().toCanvas()));
  const lift = snap(Math.sin(now / 320 + x) * 3);
  glow(ctx, x * TILE_PX + 16, y * TILE_PX + 28, 13, "#120820", 0.7, 0.4);
  ctx.drawImage(solid(sprite), x * TILE_PX + 4, y * TILE_PX + 2 + lift, 24, 24);
  const glint = (now / 900 + x * 0.3) % 1;
  if (glint < 0.4) {
    ctx.globalCompositeOperation = "lighter";
    star(ctx, x * TILE_PX + 23, y * TILE_PX + 5 + lift, 13, "#fff0b0", Math.sin((glint / 0.4) * Math.PI));
    ctx.globalCompositeOperation = "source-over";
  }
}

const FALL_MS = 850;
/** What one can gather, as the scene shows it: trees that come down, veins that wear away, plants that are cut. */
/** When each tree, vein or plant was last struck. */
const struck = new Map<string, number>();
/** What the hand holds while working. */
const toolItem = (id: string, primary: string, accent: string): ItemDef => ({ id, name: "", namePt: "", kind: "weapon", weight: 0, value: 0, weaponFamily: "axe", visual: { shape: "axe", palette: { primary, secondary: "#7a4f33", accent } }, aliases: [] });
/** Before the straw man everybody holds what is being learnt: their own, or one the yard lends. */
const LENT: Partial<Record<SkillId, string>> = { sword: "iron_sword", axe: "hand_axe", club: "wooden_club", distance: "training_bow" };
function inDrill(player: PlayerState): PlayerState {
  const { skill } = player.progress.train!;
  if (skill === "magic" || armSkill(player) === skill) return player;
  if (skill === "shielding") return { ...player, hold: "shield", equipment: { ...player.equipment, weapon: null, shield: player.equipment.shield ?? ITEMS.wooden_shield } };
  return { ...player, equipment: { ...player.equipment, weapon: ITEMS[LENT[skill]!] } };
}
const TOOLS: Record<string, ItemDef> = { woodcutting: toolItem("hand_hatchet", "#c8d2dc", "#ffffff"), mining: toolItem("hand_pick", "#8d95a3", "#d8dee8"), harvesting: toolItem("hand_sickle", "#e0c070", "#fff0b0"), skinning: toolItem("hand_knife", "#c8d2dc", "#ffffff") };
/** The trees one can fell, and the plants one can cut, each in the colour of what it gives. */
const FELLED: Record<string, Plant> = { wood: { name: "oak1", size: 0.46, turn: 0, tint: "#f4ffd8" }, oak: { name: "oak3", size: 0.5, turn: 0, tint: "#e89a4c", bark: "#c88a5a" }, ironwood: { name: "pine2", size: 0.5, turn: 0, tint: "#9ab0e8", bark: "#8a7c94" }, amberwood: { name: "birch2", size: 0.32, turn: 0, tint: "#ffc04a", bark: "#d8904c" }, glasswood: { name: "birch1", size: 0.28, turn: 0, tint: "#9cf4f4", bark: "#a0d8d8" } };
const REAPED: Record<string, Plant> = { fiber: { name: "flower1", size: 0.4, turn: 0, tint: "#c8dcff" }, cotton: { name: "flower2", size: 0.36, turn: 0, tint: "#fffff0" }, sunfiber: { name: "wheatgrass", size: 0.5, turn: 0, tint: "#ffe07a" }, moonfiber: { name: "flower1", size: 0.42, turn: 0, tint: "#a8d0ff" }, voidfiber: { name: "flower2", size: 0.38, turn: 0, tint: "#e08aff" } };
function nodeLooks(state: GameState, node: GatherNode, wall: number, now: number, looks: Look[], blocks: Block[]): void {
  const ready = nodeReady(state.player, node, wall);
  const dig = state.player.dig?.node === node.id ? state.player.dig : null;
  const since0 = now - (struck.get(`${node.x},${node.y}`) ?? -9e9);
  const shake = dig && since0 < 320 ? Math.sin(since0 / 24) * (1 - since0 / 320) * 1.6 : 0;
  const line = LINES[LINE_IDS.find((entry) => LINES[entry].trade === node.trade)!];
  const { palette } = line.raw.find((entry) => entry.id === node.material)!;
  const size = [1, 1.22, 1.5][node.grade];
  const seed = (node.x * 7 + node.y * 13) % 5;
  if (node.trade === "woodcutting") {
    const since = NODE_REST_MS - ((state.player.spent?.[node.id] ?? 0) - wall);
    if (!ready) blocks.push({ key: `s${node.id}`, shape: build3.current?.stump(palette.primary, palette.accent) as Block["shape"], x: node.x, y: node.y, size });
    // It goes over away from whoever cut it, and lies there for a breath.
    if (ready || since < FALL_MS + 500) looks.push({ key: `d${node.id}`, plant: { ...FELLED[node.material] ?? FELLED.wood, turn: seed * 1.3 }, x: node.x + shake * 0.05, y: node.y, size: 0.72 + size * 0.28, tilt: ready ? shake * 0.055 : -(state.player.x <= node.x ? 1 : -1) * Math.min(1, (since / FALL_MS) ** 2) * 1.45 });
  } else if (node.trade === "mining") {
    const left = !ready ? 0 : dig ? Math.max(1, Math.ceil((dig.left / NODE_UNITS[node.grade]) * 3)) : 3;
    blocks.push({ key: `s${node.id}`, shape: build3.current?.vein(palette.primary, palette.secondary, seed, left) as Block["shape"], x: node.x, y: node.y, size: size * 1.5, turn: seed, shake });
  } else for (let i = 0; i < 2 + node.grade; i += 1) looks.push({ key: `d${node.id}${i}`, plant: { ...REAPED[node.material] ?? REAPED.fiber, turn: seed + i * 2 }, x: node.x + [0, 0.42, -0.4, 0.1][i] + shake * 0.04, y: node.y + [0, 0.2, 0.12, -0.25][i], size: (ready ? 1.1 : 0.4) * (i ? 0.85 : 1) });
}
/** The builders of the scene come with it, and it only loads when it is wanted. */
export const build3: { current: typeof import("../art3d/buildings") | null } = { current: null };

/** A vein, a fallen log or flax. Spent ones are pale; the one being worked shakes. */
function drawNode(ctx: CanvasRenderingContext2D, node: GatherNode, ready: boolean, worked: boolean, now: number): void {
  const sprite = nodeSprite(node.material);
  const shake = worked && Math.floor(now / 90) % 6 === 0 ? 2 : 0;
  glow(ctx, node.x * TILE_PX + 16, node.y * TILE_PX + 28, 17, "#120820", 0.65, 0.4);
  ctx.globalAlpha = ready ? 1 : 0.4;
  drawStanding(ctx, sprite, node.x * TILE_PX + shake, node.y * TILE_PX - 2);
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

const lootSprites = new Map<string, HTMLCanvasElement>();
/** Something on the ground, a little apart from what fell on the same tile, with a glint now and then. */
function drawLoot(ctx: CanvasRenderingContext2D, entry: GroundItem, order: number, now: number): void {
  let icon = lootSprites.get(entry.itemId);
  if (!icon) lootSprites.set(entry.itemId, (icon = solid(buildItemIcon(ITEMS[entry.itemId].visual).trimmed().toCanvas())));
  const [x, y] = [entry.x * TILE_PX + 6 + ((order * 7) % 12) - 4, entry.y * TILE_PX + 11 + ((order * 5) % 7) - 3];
  ctx.fillStyle = "rgba(10, 6, 24, 0.4)";
  ctx.beginPath();
  ctx.ellipse(x + 10, y + 18, 9, 3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.drawImage(icon, snap(x), snap(y), 20, 20);
  const shine = (now / 1600 + order * 0.37) % 1;
  if (shine > 0.25) return;
  ctx.globalAlpha = Math.sin((shine / 0.25) * Math.PI);
  ctx.fillStyle = "#fff6c8";
  ctx.fillRect(snap(x + 14), snap(y), 2, 8);
  ctx.fillRect(snap(x + 11), snap(y + 3), 8, 2);
  ctx.globalAlpha = 1;
}

/** The portal of the spell home: an upright whirl of blue light. */
function drawPortal(ctx: CanvasRenderingContext2D, at: { x: number; y: number }, now: number): void {
  const [x, y] = [at.x * TILE_PX + 16, at.y * TILE_PX + 6];
  const breath = 1 + Math.sin(now / 320) * 0.05;
  for (const [w, h, color] of [[15, 25, "#152a5c"], [13, 22, "#2a5fc4"], [10, 18, "#4a9af0"], [6, 12, "#9fd0ff"], [3, 6, "#ffffff"]] as const) {
    ctx.fillStyle = color;
    // Stacked bars instead of a smooth curve keep it in the grain of the rest.
    for (let row = -h; row < h; row += 2) {
      const half = w * breath * Math.sqrt(1 - (row / h) ** 2);
      const sway = Math.sin(now / 200 + row / 5) * 1.5;
      ctx.fillRect(snap(x - half + sway), y + row, snap(half * 2), 2);
    }
  }
  for (let i = 0; i < 6; i += 1) {
    const turn = now / 700 + (i * Math.PI) / 3;
    ctx.fillStyle = i % 2 ? "#ffe27a" : "#d8f0ff";
    ctx.fillRect(snap(x + Math.cos(turn) * 16), snap(y + Math.sin(turn) * 25), 3, 3);
  }
}

const QUEST_GOLD = "#ffb52e";
/** A golden arrow head that hops over somebody or something a quest asks for. */
function drawQuestMark(ctx: CanvasRenderingContext2D, x: number, y: number, now: number, big = false, tone = QUEST_GOLD): void {
  const size = big ? 5 : 3.5;
  const top = y - size * 2 - Math.abs(Math.sin(now / 260)) * (big ? 5 : 3);
  for (const [color, grow] of [["#1b1424", 2], [tone, 0]] as const) {
    ctx.fillStyle = color;
    for (let row = 0; row < 5; row += 1) ctx.fillRect(x - (5 - row) * size * 0.4 - grow, top + row * size * 0.4 - grow, (5 - row) * size * 0.8 + grow * 2, size * 0.4 + grow * 2);
  }
}

/** Beside the character, an arrow turned to where the road goes; farther on, the place it leads to. */
function drawQuestWay(ctx: CanvasRenderingContext2D, from: Shift, { path, steps, exit }: Way, onTarget: boolean, now: number): void {
  if (path.length === 0 && steps === 0) return;
  const last = path[path.length - 1];
  if (last && steps > 1 && !onTarget) drawQuestMark(ctx, last.x * TILE_PX + 16, last.y * TILE_PX + 14, now, true);
  if (steps <= 1) return;
  // The whole way in sight, dot by dot on the ground: two for each tile, and a light that runs along them to where one goes.
  const way = [{ x: from.x, y: from.y }, ...path, ...(exit ? [exit] : [])];
  const dots: Shift[] = [];
  let over = 0.85;
  for (let i = 1; i < way.length; i += 1) {
    const [a, b] = [way[i - 1], way[i]];
    const long = Math.hypot(b.x - a.x, b.y - a.y);
    // Stairs and ships: the dots go on from the other side.
    if (long > 2.5) { over = 0; continue; }
    for (; over <= long; over += 0.55) {
      const dot = { x: a.x + ((b.x - a.x) * over) / long, y: a.y + ((b.y - a.y) * over) / long };
      // Not over the body of whoever walks.
      if (Math.abs(dot.x - from.x) > 0.6 || dot.y > from.y + 0.45 || dot.y < from.y - 1.75) dots.push(dot);
    }
    over -= long;
  }
  const head = (now / 55) % 26;
  ctx.save();
  dots.forEach((dot, i) => {
    const behind = (head - (i % 26) + 26) % 26;
    const lit = Math.max(0, 1 - behind / 6);
    const [x, y, r] = [dot.x * TILE_PX + 16, dot.y * TILE_PX + 20, 3.1 + lit * 1.9];
    ctx.beginPath(); ctx.ellipse(x, y + 0.8, r + 1.7, (r + 1.7) * 0.78, 0, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(24,16,30,0.85)"; ctx.fill();
    ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.78, 0, 0, Math.PI * 2);
    ctx.fillStyle = lit > 0.35 ? "#fff6cc" : QUEST_GOLD; ctx.fill();
  });
  // Where it leaves the screen, which way it goes on.
  const [end, prior] = [dots[dots.length - 1], dots[dots.length - 3]];
  if (exit && end && prior) {
    ctx.translate(end.x * TILE_PX + 16, end.y * TILE_PX + 20);
    ctx.rotate(Math.atan2(end.y - prior.y, end.x - prior.x));
    ctx.beginPath(); ctx.moveTo(11, 0); ctx.lineTo(-6, -9); ctx.lineTo(-2, 0); ctx.lineTo(-6, 9); ctx.closePath();
    ctx.fillStyle = QUEST_GOLD; ctx.strokeStyle = "#1b1424"; ctx.lineWidth = 4; ctx.lineJoin = "round"; ctx.stroke(); ctx.fill();
  }
  ctx.restore();
}

const toHex = (color: string) => (/^#[0-9a-f]{6}$/i.test(color) ? color : "#ffffff");

/** Light that slides over water, and the slow breath of lava. */
function drawShimmer(ctx: CanvasRenderingContext2D, now: number): void {
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (let y = Math.floor(view.y); y < view.y + VIEW_H; y += 1) {
    for (let x = Math.floor(view.x); x < view.x + VIEW_W; x += 1) {
      const tile = TILE_GRID[y]?.[x];
      if (tile === "water") {
        for (let i = 0; i < 2; i += 1) {
          const t = now / 2600 + hash(x, y, 101 + i);
          const at = t % 1;
          const round = Math.floor(t);
          glow(ctx, (x + 0.25 + hash(x + round, y, 103 + i) * 0.5) * TILE_PX + Math.sin(now / 900 + y) * 3, (y + 0.2 + hash(x, y + round, 105 + i) * 0.6) * TILE_PX, 11, "#bfe6ff", Math.sin(at * Math.PI) * 0.55, 0.16);
        }
      } else if (tile === "lava") glow(ctx, (x + 0.5) * TILE_PX, (y + 0.5) * TILE_PX, 26, "#ff5a1e", 0.12 + 0.1 * Math.sin(now / 700 + x * 1.7 + y * 2.3));
    }
  }
  ctx.restore();
}

let bloom: CanvasRenderingContext2D | null = null;
let slow = 0;
let plain = false;
let lastFrame = 0;

/** The brightest parts of the finished picture spill over their edges. Left out where frames are slow. */
function drawBloom(ctx: CanvasRenderingContext2D, now: number): void {
  const took = now - lastFrame;
  lastFrame = now;
  if (took > 0 && took < 400) slow = slow * 0.95 + took * 0.05;
  // Once a device proves too slow for it, it stays off.
  if (slow > 40) plain = true;
  if (plain) return;
  const width = VIEW_W * TILE_PX;
  const height = VIEW_H * TILE_PX;
  if (!bloom) {
    const canvas = document.createElement("canvas");
    canvas.width = width / 4;
    canvas.height = height / 4;
    bloom = canvas.getContext("2d");
  }
  if (!bloom) return;
  bloom.globalCompositeOperation = "copy";
  bloom.imageSmoothingEnabled = true;
  bloom.drawImage(ctx.canvas, 0, 0, width / 4, height / 4);
  // Multiplied by itself twice, only what is really bright is left.
  bloom.globalCompositeOperation = "multiply";
  bloom.drawImage(bloom.canvas, 0, 0);
  bloom.drawImage(bloom.canvas, 0, 0);
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.globalCompositeOperation = "lighter";
  ctx.globalAlpha = 0.13;
  ctx.drawImage(bloom.canvas, 0, 0, width, height);
  ctx.drawImage(bloom.canvas, -5, -5, width + 10, height + 10);
  ctx.restore();
}

function drawDefeat(ctx: CanvasRenderingContext2D, lang: Lang, width: number, height: number): void {
  ctx.fillStyle = "rgba(18, 8, 8, 0.72)";
  ctx.fillRect(0, 0, width, height);
  drawPixelText(ctx, lang === "pt" ? "VOCÊ MORREU" : "YOU DIED", width / 2, height / 2 - 34, "#ff5252", 4);
  ctx.textAlign = "center";
  ctx.fillStyle = "#f5f5f5";
  ctx.font = "13px monospace";
  ctx.fillText(lang === "pt" ? 'Clique em "Reviver" ou diga "reviver"' : 'Tap "Respawn" or say "respawn"', width / 2, height / 2 + 18);
  ctx.textAlign = "left";
}

/** Red where a blow comes, green where nothing does. */
const GROUNDS: Record<string, string> = { "#3ae07a": "58, 224, 122", "#c08aff": "192, 138, 255" };
/** Where a monster is about to strike, and the short words they shout. */
function drawWarnings(ctx: CanvasRenderingContext2D, now: number): void {
  for (const { event: e, at } of stage(now)) {
    if (e.kind !== "ground" || !e.foe || now - at > e.ms) continue;
    const t = Math.max(0, (now - at) / e.ms);
    const [x, y, r] = [e.x * TILE_PX + 16, e.y * TILE_PX + 16, (e.reach + 0.4) * TILE_PX];
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-e.angle);
    for (const [k, alpha] of [[1, 0.2], [t, 0.3]] as const) {
      ctx.fillStyle = `rgba(${GROUNDS[e.color] ?? "255, 58, 36"}, ${GROUNDS[e.color] ? alpha + 0.25 : alpha})`;
      ctx.beginPath();
      if (e.shape === "around") ctx.arc(0, 0, r * k, 0, Math.PI * 2);
      else if (e.shape === "cone") { ctx.moveTo(0, 0); ctx.arc(0, 0, r * k, Math.PI / 2 - 0.75, Math.PI / 2 + 0.75); }
      else ctx.rect(-22, 0, 44, r * k);
      ctx.fill();
    }
    ctx.restore();
  }
}
/** Spells that stay on the ground. */
function drawZones(ctx: CanvasRenderingContext2D, zones: Zone[], now: number): void {
  for (const zone of zones) {
    const { reach, color, fx } = artOfZone(zone);
    if (fx.wall) {
      for (const [i, spot] of wallOf(zone, zone.wide ?? fx.wall).sort((a, b) => a.y - b.y).entries()) {
        const [x, y] = [spot.x * TILE_PX + 16, spot.y * TILE_PX + 28];
        glow(ctx, x, y - 12, 34, color, 0.4);
        for (const [k, tone] of (zone.two ? [[1, "#1c4ad8"], [0.72, "#3a9aff"], [0.42, "#d0f0ff"]] : [[1, "#d8340c"], [0.72, "#ff8a1c"], [0.42, "#ffe27a"]]) as [number, string][]) {
          ctx.fillStyle = tone;
          ctx.beginPath();
          ctx.moveTo(x - 17 * k, y);
          for (let n = 0; n <= 4; n += 1) { const high = (n % 2 ? 40 : 18) * k * (0.85 + 0.25 * Math.sin(now / 90 + n * 1.9 + i * 2.3)); ctx.lineTo(x + (n - 2) * 7 * k, y - high); }
          ctx.lineTo(x + 17 * k, y);
          ctx.fill();
        }
      }
      continue;
    }
    const [x, y, r] = [zone.x * TILE_PX + 16, zone.y * TILE_PX + 16, (reach + 0.3) * TILE_PX];
    glow(ctx, x, y, r * 1.2, color, 0.35 + Math.sin(now / 180) * 0.08);
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.setLineDash([14, 9]);
    ctx.lineDashOffset = -now / 40;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}
function drawShouts(ctx: CanvasRenderingContext2D, now: number, spotOf: (uid: string) => { x: number; y: number } | null): void {
  for (const { event: e, at } of stage(now)) {
    if (e.kind !== "say") continue;
    const spot = spotOf(e.uid);
    if (!spot || now - at > 2200) continue;
    drawSpeechBubble(ctx, spot.x, spot.y - 0.35, e.text, 2000, 0);
  }
}

/** The world with what friends brought into it: their allies, their burning ground and what their foes called up. */
function withFriends(state: GameState, wall: number): GameState {
  const far = friendsScene(wall);
  if (!far || far.pets.length + far.zones.length + far.guests.length === 0) return state;
  const battle = battleOf(state);
  return { ...state, monsters: far.guests.length > 0 ? [...state.monsters, ...far.guests] : state.monsters, battle: { ...battle, pets: [...battle.pets, ...far.pets], zones: [...battle.zones, ...far.zones] } };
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
  state = withFriends(state, Date.now());
  useLens(false, state.player.y);
  showGrim(() => null);
  if (ctx.canvas.width !== VIEW_W * TILE_PX * SHARP) { ctx.canvas.width = VIEW_W * TILE_PX * SHARP; ctx.canvas.height = VIEW_H * TILE_PX * SHARP; }
  ctx.setTransform(SHARP, 0, 0, SHARP, 0, 0);
  ctx.clearRect(0, 0, VIEW_W * TILE_PX, VIEW_H * TILE_PX);
  ctx.imageSmoothingEnabled = false;
  const playerAt = glide(`me:${state.profileId}`, state.player.x, state.player.y, now, ownPace(state));
  // Whole pixels of the painter, or the floor would shiver while walking.
  const camera = cameraAt(playerAt.x, playerAt.y);
  view.x = snap(camera.x * TILE_PX) / TILE_PX;
  view.y = snap(camera.y * TILE_PX) / TILE_PX;
  const [left, top, right, bottom] = [Math.floor(view.x), Math.floor(view.y), Math.ceil(view.x + VIEW_W), Math.ceil(view.y + VIEW_H)];
  /** Something tall just below the picture still reaches into it. */
  const [west, east, south] = [Math.max(0, left - 2), Math.min(MAP_W, right + 2), Math.min(MAP_H, bottom + 3)];
  const onScreen = (entry: { x: number; y: number }) => entry.x >= west && entry.x < east && entry.y >= top - 1 && entry.y < bottom + 1;
  // Someone gliding in from outside is still there for half a step.
  const rowOf = (y: number) => Math.max(top, Math.min(south - 1, Math.round(y)));

  const quake = CALM ? 0 : tremor(combatFx, Date.now());
  if (quake > 0.1) {
    // A hair closer while it shakes, so the edge of the picture never shows.
    const zoom = 1 + (quake * 2) / (VIEW_H * TILE_PX);
    const [dx, dy] = [Math.sin(now / 17) * quake, Math.cos(now / 13) * quake];
    ctx.setTransform(SHARP * zoom, 0, 0, SHARP * zoom, SHARP * (dx - (VIEW_W * TILE_PX * (zoom - 1)) / 2), SHARP * (dy - (VIEW_H * TILE_PX * (zoom - 1)) / 2));
  }
  // Everything up to the matching restore is drawn in world coordinates.
  ctx.save();
  ctx.translate(-view.x * TILE_PX, -view.y * TILE_PX);
  drawFloor(ctx, now);
  drawShimmer(ctx, now);
  for (const fx of combatFx) drawFloorFx(ctx, fx, Date.now(), TILE_PX);
  drawZones(ctx, battleOf(state).zones, now);
  drawWarnings(ctx, now);
  const monstersAt = state.monsters.filter(onScreen).map((m) => ({ m, at: glide(`m:${m.uid}`, m.x, m.y, now, () => natureOf(m.templateId).pace) }));
  const wall = Date.now();
  const spentAt = (x: number, y: number) => { const thing = thingAt(x, y); return thing !== null && isSpent(state.player, thing); };
  showBurning(spentAt);
  const lamps = sceneLamps(left, top, right, bottom, now, combatFx, wall);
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
  const strike = combatFx.find((fx) => MELEE.has(fx.kind) && wall - fx.bornAt < SWING_MS && fx.fromX === state.player.x && fx.fromY === state.player.y);
  const playerShift = strike ? lunge({ x: strike.fromX, y: strike.fromY }, { x: strike.toX, y: strike.toY }, wall - strike.bornAt) : STILL;
  const answer = pain > 0 ? (1 - pain) * HIT_MS : -1;
  const peersAt = remotes.filter(onScreen).map((peer) => ({ peer, at: glide(`p:${peer.id}`, peer.x, peer.y, now) }));

  for (const { peer, at } of peersAt) carry(at, peer.light);
  const lit = (at: Shift) => !isDark(visibility(at.x, at.y, lamps, wall));
  /** A tree or a roof turns see-through while it covers somebody. */
  const covers = (x: number, y: number) =>
    [playerAt, ...monstersAt.map((entry) => entry.at), ...peersAt.map((entry) => entry.at)].some((at) => Math.abs(at.x - x) < 0.9 && at.y < y && at.y > y - 1.6);

  drawAmbience(ctx, left, top, now, wall, false);
  showGateOpen(hasGateKey(state.player));
  showOpenDoors((x, y) => (TILE_GRID[y][x] === "stone_door" ? stoneDoorOpen(state.player, x, y) : TILE_GRID[y][x] === "chest" ? isCleared(state.player) : gateIsOpen(state.player, x)));
  showSpent(spentAt);
  const portalAt = homeOf(state.player).portal;
  const portal = onScreen(portalAt) && portalOpen(state);
  const ground = (state.player.progress.ground ?? []).filter((entry) => onScreen(entry) && entry.until > Date.now());
  const spots = visibleSpots(state.player).filter(onScreen);
  const people = NPCS.filter((npc) => onScreen(npc) && !isGone(state.player, npc.id));
  const chairs = NPCS.filter((npc) => onScreen(npc) && isGone(state.player, npc.id));
  const nodes = GATHER_NODES.filter(onScreen);

  const standing: Standing[] = [];
  const stand = (sprite: HTMLCanvasElement, x: number, feet: number) => standing.push({ sprite, x: (x - view.x) * TILE_PX + 16 - wideOf(sprite) / 2, feet: (feet - view.y) * TILE_PX });
  for (let y = top; y < south; y++) {
    for (let x = west; x < east; x++) {
      const sprite = objectSprite(TILE_GRID[y][x], x, y, now);
      if (sprite) stand(sprite, x, y + 1);
    }
  }
  const passers = isCityZone(state.player.x, state.player.y) ? passersBy(onScreen, wall) : [];
  for (const npc of people) stand(npcSprite(npc.id, 0), npc.x, npc.y + 1);
  for (const { m, at } of monstersAt) stand(monsterSprite(m.templateId, monsterFrame(m, at.moving, now), state.player.x < m.x), at.x, at.y + 1);
  for (const { peer, at } of peersAt) stand(playerSprite(peerToPlayerState(peer), at.moving, now), at.x, at.y + 1);
  stand(playerSprite(state.player, playerAt.moving, now), playerAt.x, playerAt.y + 1);
  ctx.translate(view.x * TILE_PX, view.y * TILE_PX);
  drawShadows(ctx, standing, VIEW_W * TILE_PX, VIEW_H * TILE_PX);
  ctx.translate(-view.x * TILE_PX, -view.y * TILE_PX);

  // Row by row from the north, so whoever stands further south covers what is behind.
  for (let y = top; y < south; y++) {
    for (let x = west; x < east; x++) {
      const sprite = objectSprite(TILE_GRID[y][x], x, y, now);
      if (!sprite) continue;
      ctx.globalAlpha = tallOf(sprite) > 48 && covers(x, y) ? 0.5 : 1;
      drawStanding(ctx, sprite, x * TILE_PX, y * TILE_PX);
      ctx.globalAlpha = 1;
    }
    for (const tower of LOOKOUTS) if (tower.y === y && onScreen(tower)) drawStanding(ctx, objectSprite("waystone", tower.x, tower.y, now)!, tower.x * TILE_PX, tower.y * TILE_PX);
    for (const page of LOST_PAGES) if (page.y === y && onScreen(page) && !hasFound(state.player, page.id)) drawPage(ctx, page.x * TILE_PX + 16, page.y * TILE_PX + 18);
    for (const node of nodes) if (node.y === y) drawNode(ctx, node, nodeReady(state.player, node, wall), state.player.dig?.node === node.id, now);
    for (const [i, entry] of ground.entries()) if (entry.y === y) drawLoot(ctx, entry, i, now);
    if (portal && portalAt.y === y) drawPortal(ctx, portalAt, now);
    for (const spot of spots) if (spot.y === y) drawSpot(ctx, spot.itemId, spot.x, spot.y, now);
    for (const npc of people) if (npc.y === y) drawNpc(ctx, npc, now);
    for (const passer of passers) if (Math.ceil(passer.y) === y) drawStanding(ctx, strollerSprite(passer, wall), passer.x * TILE_PX, passer.y * TILE_PX);
    for (const stone of state.gravestones ?? []) {
      if (stone.y === y && onScreen(stone) && stone.items.length > 0) drawStanding(ctx, gravestoneSprite(), stone.x * TILE_PX, y * TILE_PX);
    }
    for (const { m, at } of monstersAt) {
      if (rowOf(at.y) === y) drawMonster(ctx, m, at, m.uid === state.activeMonsterUid, state.player.x < m.x, now, m.uid === state.activeMonsterUid ? lunge(m, state.player, answer) : STILL);
    }
    for (const npc of chairs) if (npc.y === y) drawStanding(ctx, chairSprite(), npc.x * TILE_PX, npc.y * TILE_PX);
    for (const body of lyingOf(state.player, wall)) if (body.y === y && onScreen(body)) { const sprite = monsterSprite(body.templateId, 0, false); ctx.save(); ctx.translate(body.x * TILE_PX + 16, body.y * TILE_PX + 24); ctx.rotate(Math.PI / 2); ctx.globalAlpha = 0.92; drawSprite(ctx, sprite, -wideOf(sprite) / 2 - 2, -tallOf(sprite) / 2); ctx.restore(); }
    for (const pet of battleOf(state).pets) if (pet.y === y) { ctx.globalAlpha = 0.9; const lean = pet.bit ? lunge(pet, pet.bit, (wall - pet.bit.at) * 0.7) : STILL; drawStanding(ctx, petSprite(state, pet, true, now), pet.x * TILE_PX + lean.x * 1.4, pet.y * TILE_PX + lean.y * 1.4); ctx.globalAlpha = 1; drawPetBar(ctx, pet.x * TILE_PX, pet.y * TILE_PX - 12, pet); }
    for (const { peer, at } of peersAt) {
      if (rowOf(at.y) === y) { ctx.save(); if (peer.auras?.includes("unseen")) ctx.globalAlpha = 0.45; drawPlayer(ctx, peerToPlayerState(peer), at, now); ctx.restore(); }
    }
    if (rowOf(playerAt.y) === y && formNow(state, wall)) { const { sprite } = heroSprite(state, state.player, playerAt.moving, now); drawStanding(ctx, sprite, playerAt.x * TILE_PX, playerAt.y * TILE_PX - snap(bob(0, playerAt.moving, now) * TILE_PX)); }
    else if (rowOf(playerAt.y) === y) {
      ctx.save();
      if (blessingsOf(battleOf(state), wall).includes("unseen")) ctx.globalAlpha = 0.45;
      drawPlayer(ctx, state.hunt ? { ...state.player, afk: true } : state.player, playerAt, now, playerShift, pain, strike ? (wall - strike.bornAt) / SWING_MS : -1);
      ctx.restore();
    }
  }

  for (const { at, light } of [{ at: playerAt, light: state.player.light }, ...peersAt.map(({ peer, at }) => ({ at, light: peer.light }))]) {
    const held = activeLight({ light }, wall);
    if (held) drawCarriedLight(ctx, at, held.kind === "torch", now);
  }
  const foe = state.monsters.find((m) => m.uid === state.activeMonsterUid);
  chip(`me:${state.profileId}`, playerSprite(state.player, false, now), playerAt.x * TILE_PX, playerAt.y * TILE_PX, foe && foe.x > state.player.x ? -1 : 1, state.player.maxHp, now);
  drawPuffs(ctx, now);
  drawSigns(ctx, state, now, wall, (at) => at, onScreen);
  drawWay(ctx, playerAt.x * TILE_PX + 16, playerAt.y * TILE_PX - 6, state, now, wall);
  ctx.restore();
  drawLighting(ctx, view.x, view.y, lamps, now, wall, hasSky(state.player.x, state.player.y));
  const dim = dimming(combatFx, wall);
  if (dim > 0) {
    ctx.fillStyle = `rgba(10, 6, 24, ${dim})`;
    ctx.fillRect(0, 0, VIEW_W * TILE_PX, VIEW_H * TILE_PX);
  }
  drawBloom(ctx, now);
  drawVignette(ctx);
  ctx.save();
  ctx.translate(-view.x * TILE_PX, -view.y * TILE_PX);
  drawAmbience(ctx, left, top, now, wall, true);
  drawChips(ctx, now);

  drawWonders(ctx, (at) => at, lang, wall);
  drawWork(ctx, state, nodes, wall, now, (at) => at);
  for (const npc of people) {
    const mark = npcMark(state.player, npc.id);
    if (mark) drawPixelText(ctx, mark, npc.x * TILE_PX + 16, npc.y * TILE_PX - 24 + snap(Math.sin(now / 260) * 3), mark === "?" ? "#7be08a" : "#ffd84a", npc.id === SURGE_GIVER ? 5 : 3);
    if (mark && npc.id === SURGE_GIVER) drawPixelText(ctx, lang === "pt" ? "MODO SUPER" : "SUPER MODE", npc.x * TILE_PX + 16, npc.y * TILE_PX - 46, "#ffd84a", 2);
  }
  for (const { door, level } of CRAWL_LIST) if (onScreen(door)) drawPixelText(ctx, String(level), door.x * TILE_PX + 16, door.y * TILE_PX - 30, threatColor(level, state.player.level), 3);
  const prey = questPrey(state.player, state.quests);
  const markOf = (m: MapMonster) => (prey.get(m.templateId) === "quest" ? QUEST_GOLD : "#b9c4d6");
  for (const { m, at } of monstersAt) {
    const px = snap(at.x * TILE_PX);
    const py = snap(at.y * TILE_PX);
    const active = m.uid === state.activeMonsterUid;
    if (!active && !lit(at)) {
      // In the dark there is only a pair of eyes: bring a light to know what it is.
      const eyes = monsterEyes(m.templateId, Math.floor(now / 420 + m.x) % 2, state.player.x < m.x);
      if (Math.floor(now / 180 + m.x * 7) % 19 !== 0) drawStanding(ctx, eyes, px, py);
      if (prey.has(m.templateId)) drawQuestMark(ctx, px + 16, py + 4, now, false, markOf(m));
      continue;
    }
    for (const aura of aurasOf(m.uid, active, state.effects, state.player, now)) drawAura(ctx, aura, px, py, now);
    const top = Math.min(py, py + 34 - tallOf(monsterSprite(m.templateId, 0, state.player.x < m.x)));
    const known = m.hp < m.maxHp || active;
    if (known) drawFoeBar(ctx, px, top - 8, m.hp, m.maxHp, active);
    if (hunted(state, m, wall)) drawPaw(ctx, px + 38, top - 8, now);
    const level = levelFor(state.player.level, m);
    if (m.rare) for (const side of [-1, 1]) {
      const [cx, cy] = [px + 16 + side * 17, top - 15];
      for (const [size, tone] of [[6, "#1b1424"], [4, "#ffd84a"], [1.5, "#fff8d8"]] as const) {
        ctx.fillStyle = tone;
        ctx.beginPath();
        ctx.moveTo(cx, cy - size); ctx.lineTo(cx + size, cy); ctx.lineTo(cx, cy + size); ctx.lineTo(cx - size, cy);
        ctx.fill();
      }
    }
    drawPixelText(ctx, String(level), px + 16, top - (known ? 38 : 16), threatColor(level, state.player.level));
    if (kinOf(m)) drawKin(ctx, px + 20 + String(level).length * 6, top - (known ? 34 : 12));
    if (prey.has(m.templateId)) drawQuestMark(ctx, px + 16, top - (known ? 44 : 28), now, false, markOf(m));
    if (active && (state.effects.foeCharge > 0 || state.effects.foeGuard > 0)) drawIntent(ctx, px, py, state.effects.foeCharge > 0, now);
  }
  if (state.effects.webTicks > 0 && state.activeMonsterUid) drawAura(ctx, "web", snap(playerAt.x * TILE_PX), snap(playerAt.y * TILE_PX), now);
  const quest = state.activeMonsterUid || state.player.run || state.player.dead || state.hunt ? null : guideWay(state.player, state.monsters, state.profileId ?? "");
  if (quest) drawQuestWay(ctx, playerAt, quest, monstersAt.some(({ m }) => m.x === quest.target.x && m.y === quest.target.y) || people.some((npc) => npc.x === quest.target.x && npc.y === quest.target.y), now);
  const overlayNow = Date.now();
  for (const { peer, at } of peersAt) {
    drawFriendOverlay(ctx, { ...peer, x: at.x, y: at.y }, overlayNow, partyIds.includes(peer.id), lang);
    if (peer.afk) drawAfkSign(ctx, at.x, at.y - 0.45, now, "AFK", false);
  }
  for (const [uid, id] of Object.entries(state.player.run?.targets ?? {})) {
    const from = monstersAt.find((entry) => entry.m.uid === uid)?.at;
    const to = id === "me" ? playerAt : peersAt.find((entry) => entry.peer.id === id)?.at;
    if (from && to) drawAim(ctx, from, to, now);
  }
  if (state.hunt) {
    const ready = huntIsOver(state.hunt, overlayNow);
    drawAfkSign(ctx, playerAt.x, playerAt.y, now, ready ? "AFK OK" : "AFK", ready);
  }
  if (partyIds.length >= 2) {
    drawPartyBadge(ctx, playerAt.x, playerAt.y);
  }
  drawShouts(ctx, now, (uid) => monstersAt.find((entry) => entry.m.uid === uid)?.at ?? null);
  if (localSpeech) {
    drawSpeechBubble(ctx, localSpeech.x, localSpeech.y, localSpeech.text, localSpeech.until, Date.now());
  }

  const nowMs = Date.now();
  const nextCombatFx = combatFx.filter((fx) => nowMs - fx.bornAt < fx.durationMs);
  const nextFlashes = flashes.filter((fl: SpellFlash) => nowMs - fl.bornAt < fl.durationMs);
  ctx.globalCompositeOperation = "lighter";
  for (const fl of nextFlashes) {
    const p = Math.max(0, Math.min(1, (nowMs - fl.bornAt) / fl.durationMs));
    glow(ctx, fl.x * TILE_PX + 16, fl.y * TILE_PX + 16, 14 + p * 26, toHex(fl.color), (1 - p) * 0.55);
  }
  ctx.globalCompositeOperation = "source-over";
  for (const fx of nextCombatFx) drawCombatFx(ctx, fx, nowMs, TILE_PX);

  for (const fx of nextCombatFx) {
    if (fx.kind !== "level_up") continue;
    const p = (nowMs - fx.bornAt) / fx.durationMs;
    drawPixelText(ctx, "LEVEL UP!", fx.toX * TILE_PX + 16, Math.max(view.y * TILE_PX + 10, snap(fx.toY * TILE_PX - 12 - p * 16)), "#ffd84a");
  }

  const nextFx = fxList.filter((fx: FloatingFx) => nowMs - fx.bornAt < fx.durationMs);
  for (const fx of nextFx) {
    const p = Math.max(0, Math.min(1, (nowMs - fx.bornAt) / fx.durationMs));
    drawNumber(ctx, fx, p);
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
  if (!state.activeMonsterUid) drawBanner(ctx, `${zone}${depthAt(state.player.x, state.player.y)}`, placeName(state.player.x, state.player.y, lang), now);

  if (state.player.dead) drawDefeat(ctx, lang, VIEW_W * TILE_PX, VIEW_H * TILE_PX);

  return { flashes: nextFlashes, fxList: nextFx, combatFx: nextCombatFx };
}

function drawPage(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  glow(ctx, x, y, 22, "#ffd45a", 0.4);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.25);
  for (const [color, grow] of [["#1b1424", 2], ["#f6ecd0", 0]] as const) { ctx.fillStyle = color; ctx.fillRect(-7 - grow, -9 - grow, 14 + grow * 2, 18 + grow * 2); }
  ctx.fillStyle = "#8a7450";
  for (let i = 0; i < 4; i += 1) ctx.fillRect(-4, -5 + i * 4, i === 3 ? 5 : 8, 1.5);
  ctx.restore();
}
/** What each spot gives, for whoever stands near, and the ring that closes on the right moment of a blow. */
function drawWork(ctx: CanvasRenderingContext2D, state: GameState, nodes: GatherNode[], wall: number, now: number, place: (at: { x: number; y: number }) => { x: number; y: number }): void {
  const { player } = state;
  for (const node of nodes) {
    const far = Math.hypot(node.x - player.x, node.y - player.y);
    if (far > 6 || !nodeReady(player, node, wall)) continue;
    const at = place(node);
    const [x, y] = [at.x * TILE_PX + 16, at.y * TILE_PX];
    const dig = player.dig?.node === node.id ? player.dig : null;
    if (dig?.mark && dig.mark > wall) {
      const t = (dig.mark - wall) / MARK_MS;
      ctx.lineWidth = 4;
      for (const [r, color] of [[17, "#ffffff"], [17 + t * 34, "#ffd45a"]] as const) { ctx.strokeStyle = color; ctx.beginPath(); ctx.arc(x, y + 8, r, 0, Math.PI * 2); ctx.stroke(); }
    }
    if (dig) { const share = dig.left / NODE_UNITS[node.grade]; ctx.fillStyle = "#1b1424"; ctx.fillRect(x - 17, y - 34, 34, 7); ctx.fillStyle = "#ffd45a"; ctx.fillRect(x - 15, y - 32, 30 * share, 3); }
    else if (far > 1.5) {
      const able = tradeSkill(player, node.trade).level >= node.needs;
const [mx, my] = [x, y - (node.trade === "woodcutting" ? 58 : 18) + Math.sin(now / 300 + node.x) * 2];
      if (!able) drawPixelText(ctx, String(node.needs), mx, my, "#a89aa8");
      else for (const [r, color] of [[7, "#1b1424"], [4.5, ["#e8f0d8", "#ffd45a", "#d08aff"][node.grade]]] as const) { ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(mx, my - r); ctx.lineTo(mx + r, my); ctx.lineTo(mx, my + r); ctx.lineTo(mx - r, my); ctx.fill(); }
    }
  }
}

let drawnUpTo = -1;
const WAYS_TO: Record<PlayerState["facing"], number> = { south: 0, east: Math.PI / 2, north: Math.PI, west: -Math.PI / 2 };
/**
 * The same world in 2.5D. The scene draws the land, the bodies and the magic; this canvas lies over it
 * and carries what has to stay sharp and flat: bars, numbers, marks, bubbles and names.
 */
export function renderDeep(
  world: World3,
  light: HTMLCanvasElement | null,
  ctx: CanvasRenderingContext2D,
  state: GameState,
  lang: Lang,
  now: number,
  fxList: FloatingFx[],
  combatFx: CombatFx[] = [],
  remotes: RemotePeer[] = [],
  localSpeech?: { text: string; until: number; x: number; y: number } | null,
  partyIds: string[] = [],
): { fxList: FloatingFx[]; combatFx: CombatFx[] } {
  const wall = Date.now();
  state = withFriends(state, wall);
  useLens(true, state.player.y);
  showGrim(climateAt);
  const [width, height] = [lens.w * TILE_PX, lens.h * TILE_PX];
  if (ctx.canvas.width !== Math.round(width * SHARP)) { ctx.canvas.width = Math.round(width * SHARP); ctx.canvas.height = Math.round(height * SHARP); }
  ctx.setTransform(SHARP, 0, 0, SHARP, 0, 0);
  ctx.clearRect(0, 0, width, height);
  ctx.imageSmoothingEnabled = false;
  const playerAt = glide(`me:${state.profileId}`, state.player.x, state.player.y, now, ownPace(state));
  const corner = cornerAt(playerAt.x, playerAt.y);
  view.x = snap(corner.x * TILE_PX) / TILE_PX;
  view.y = snap(corner.y * lens.k * TILE_PX) / TILE_PX / lens.k;
  const rows = rowsSeen();
  const onScreen = (entry: { x: number; y: number }) => entry.x >= view.x - 1.5 && entry.x < view.x + lens.w + 0.5 && entry.y >= view.y - 1 && entry.y < view.y + rows + 2;
  /** A place on the land as a place on this canvas, in tiles: feet come out where the scene puts them. */
  const flat = <T extends { x: number; y: number }>(at: T): T => ({ ...at, y: at.y * lens.k + 0.7 * lens.k - 1 });
  /** The same for what lies on the ground and is as flat as the ground. */
  const lying = <T extends { x: number; y: number }>(at: T): T => ({ ...at, y: (at.y + 0.5) * lens.k - 0.5 });

  showGateOpen(hasGateKey(state.player));
  showOpenDoors((x, y) => (TILE_GRID[y][x] === "stone_door" ? stoneDoorOpen(state.player, x, y) : TILE_GRID[y][x] === "chest" ? isCleared(state.player) : gateIsOpen(state.player, x)));
  const spentAt = (x: number, y: number) => { const thing = thingAt(x, y); return thing !== null && isSpent(state.player, thing); };
  showSpent(spentAt);
  showBurning(spentAt);

  const monstersAt = state.monsters.filter(onScreen).map((m) => ({ m, at: glide(`m:${m.uid}`, m.x, m.y, now, () => natureOf(m.templateId).pace) }));
  const petsAt = battleOf(state).pets.map((pet) => ({ pet, at: glide(`pet:${pet.id}`, pet.x, pet.y, now, () => 230) }));
  const peersAt = remotes.filter(onScreen).map((peer) => ({ peer, at: glide(`p:${peer.id}`, peer.x, peer.y, now) }));
  const people = NPCS.filter((npc) => onScreen(npc) && !isGone(state.player, npc.id));
  const chairs = NPCS.filter((npc) => onScreen(npc) && isGone(state.player, npc.id));
  const nodes = GATHER_NODES.filter(onScreen);
  trackFallen(state.monsters.filter(onScreen), now);

  // Blows shove both sides: whoever strikes leans in, whoever is hit shakes and flashes.
  const news = stage(now);
  const fresh = news.filter((entry) => entry.at > drawnUpTo);
  drawnUpTo = news.length > 0 ? Math.max(drawnUpTo, ...news.map((entry) => entry.at)) : drawnUpTo;
  let [swing, toward] = [-1, STILL];
  let [conjures, aimed]: [boolean, Shift | null] = [false, null];
  const striking = new Map<string, { part: number; at: Shift }>();
  /** The blows of friends. */
  const theirs = new Map<string, { part: number; at: Shift | null; cast: boolean }>();
  const leaning = new Map<string, Shift>();
  for (const { event: e, at } of news) {
    const age = now - at;
    // An axe at a tree comes down like an axe at an orc, and the tree feels it.
    if (e.kind === "work") { struck.set(`${e.x},${e.y}`, at); if (age < SWING_MS) { swing = age / SWING_MS; aimed = e; conjures = false; toward = lunge(playerAt, e, Math.min(age, LUNGE_MS)); } }
    if ((e.kind === "swing" || e.kind === "cast") && e.by) { if (age < SWING_MS) theirs.set(e.by, { part: age / SWING_MS, at: e.to, cast: e.kind === "cast" }); continue; }
    if ((e.kind === "swing" || e.kind === "cast") && age < SWING_MS) { swing = age / SWING_MS; conjures = e.kind === "cast"; const to = e.to; aimed = to ?? null; if (to) toward = lunge(playerAt, to, age); }
    if (e.kind === "bolt" && e.color === "" && age < LUNGE_MS) { const who = monstersAt.find(({ m }) => Math.abs(m.x - e.from.x) + Math.abs(m.y - e.from.y) < 1.2); if (who) { leaning.set(who.m.uid, lunge(e.from, e.to, age)); striking.set(who.m.uid, { part: age / LUNGE_MS, at: e.to }); } }
  }
  const looks: Look[] = [];
  const pain = sting(`me:${state.profileId}`, state.player.hp, now);
  const shake = (hurt: number) => (hurt > 0 ? Math.sin(now / 14) * 0.12 * hurt : 0);
  const digging = state.player.dig ? GATHER_NODES.find((node) => node.id === state.player.dig!.node) : undefined;
  const me = state.hunt ? { ...state.player, afk: true } : digging ? { ...state.player, equipment: { ...state.player.equipment, weapon: TOOLS[digging.trade], shield: null } } : state.player.progress.train ? inDrill(state.player) : state.player;
  const hidden = Math.max(battleOf(state).buffs.hide ?? 0, battleOf(state).buffs.unseen ?? 0) > wall;
  const form = formNow(state, wall);
  const wearing = (player: PlayerState): Look["who"] => ({ gear: player.equipment, body: bodyOf(player), cape: player.cape ?? backOf(player) });
  /** From one spot to another, as an angle from the south. */
  const angle = (from: Shift, to: Shift) => Math.atan2(to.x - from.x, to.y - from.y);
  looks.push({ key: "me", who: form ? { beast: form.look } : wearing(me), face: aimed ? angle(playerAt, aimed) : WAYS_TO[state.player.facing], strike: swing, cast: conjures, down: Boolean(state.player.dead), x: playerAt.x + (toward.x * 0.6) / TILE_PX + shake(pain), y: playerAt.y + (toward.y * 0.6) / TILE_PX, flash: pain * 0.5, alpha: me.afk ? 0.65 : hidden ? 0.4 : 1 });
  for (const { peer, at } of peersAt) looks.push({ key: `p${peer.id}`, who: peer.form ? { beast: FORMS[peer.form].look } : wearing(peerToPlayerState(peer)), face: theirs.get(peer.id)?.at ? angle(at, theirs.get(peer.id)!.at!) : WAYS_TO[peer.facing], strike: theirs.get(peer.id)?.part ?? -1, cast: theirs.get(peer.id)?.cast, down: peer.hp <= 0, x: at.x, y: at.y, alpha: peer.afk ? 0.65 : peer.auras?.includes("unseen") ? 0.4 : 1 });
  for (const { pet, at } of petsAt) {
    // A bite: it turns to the prey, throws itself at it and comes back.
    const age = pet.bit ? wall - pet.bit.at : Infinity;
    const lean = pet.bit ? lunge(at, pet.bit, age * 0.7) : STILL;
    looks.push({ key: pet.id, who: pet.look === "me" ? wearing(state.player) : { beast: pet.id.includes("/") ? pet.look : coatOf(state.player, pet.look) }, size: (pet.id.includes("/") ? 1 : petSize(state.player, pet.look)) * (pet.young ? 0.8 : 1), face: pet.bit && age < 900 ? angle(at, pet.bit) : pet.west ? -1.2 : 1.2, strike: age < SWING_MS ? age / SWING_MS : -1, x: at.x + (lean.x * 1.7) / TILE_PX, y: at.y + (lean.y * 1.7) / TILE_PX, alpha: pet.look === "mute_wraith" ? 0.75 : 0.99 });
  }
  for (const { m, at } of monstersAt) {
    const hurt = sting(`m:${m.uid}`, m.hp, now);
    const lean = leaning.get(m.uid) ?? STILL;
    const blow = striking.get(m.uid);
    const near = Math.hypot(playerAt.x - at.x, playerAt.y - at.y) < 6;
    looks.push({ key: `m${m.uid}`, who: { beast: m.templateId }, face: blow ? angle(at, blow.at) : near ? angle(at, playerAt) : null, strike: blow?.part ?? -1, x: at.x + (lean.x * 0.7) / TILE_PX + shake(hurt) * 0.5, y: at.y + (lean.y * 0.7) / TILE_PX, flash: hurt > 0 ? hurt * 0.55 : m.rare ? 0.16 + Math.sin(now / 260) * 0.08 : 0, gold: Boolean(m.rare) && hurt <= 0 });
  }
  for (const body of lyingOf(state.player, wall)) if (onScreen(body)) looks.push({ key: `c${body.uid}`, who: { beast: body.templateId }, down: true, x: body.x, y: body.y });
  const { things } = build3.current!;
  for (const npc of chairs) looks.push({ key: `c${npc.id}`, thing: things.bench(), x: npc.x, y: npc.y });
  for (const npc of people) { const shop = SHOPS[npc.id]; if (shop) looks.push({ key: `sign${npc.id}`, sprite: signSprite(shop.service), ...signSpot(npc), size: 0.8 }); }
  for (const npc of people) { const close = Math.hypot(npc.x - playerAt.x, npc.y - playerAt.y) < 4; looks.push({ key: `n${npc.id}`, who: npcWho(npc.id), face: close ? angle(npc, playerAt) : Math.sin(npc.x * 3) * 0.5, x: npc.x, y: npc.y }); }
  if (isCityZone(state.player.x, state.player.y)) for (const { id, x, y, gear, body, facing } of passersBy(onScreen, wall)) looks.push({ key: id, who: { gear, body, cape: 0 }, face: WAYS_TO[facing], x, y });
  const blocks: Block[] = [];
  for (const node of nodes) nodeLooks(state, node, wall, now, looks, blocks);
  for (const tower of LOOKOUTS) if (onScreen(tower)) blocks.push({ key: tower.id, shape: build3.current?.lookout(hasFound(state.player, tower.id)) as Block["shape"], x: tower.x, y: tower.y });
  for (const page of LOST_PAGES) if (onScreen(page) && !hasFound(state.player, page.id)) { const breath = Math.sin(now / 420 + page.x); if (Math.random() < 0.16) world.magic.sparks.add({ look: "star", n: 1, at: [page.x, 0.3, page.y], wide: 0.4, up: 0.9, life: 1, size: 0.3 + breath * 0.05, spin: 1, color: "#fffbe0", color2: "#ffd45a" }); }
  const riddle = riddleOf(state.player);
  if (riddle && onScreen(riddle) && Math.hypot(riddle.x - state.player.x, riddle.y - state.player.y) < 5) blocks.push({ key: "riddle", shape: build3.current?.pit() as Block["shape"], x: riddle.x, y: riddle.y });
  for (const stone of state.gravestones ?? []) if (onScreen(stone) && stone.items.length > 0) looks.push({ key: `g${stone.x},${stone.y}`, thing: things.grave(1), x: stone.x, y: stone.y });
  const target = monstersAt.find(({ m }) => m.uid === state.activeMonsterUid)?.at ?? null;
  world.folk = [{ key: "me", ...playerAt, auras: blessingsOf(battleOf(state), wall), shine: forgeLevel(state.player, inHand(state.player)), glory: form || state.player.dead ? 0 : gloryOf(state.player), face: aimed ? angle(playerAt, aimed) : WAYS_TO[state.player.facing], tint: SURGES[state.player.branch].color, bash: holdLook(state.player) === "shield" }, ...peersAt.map(({ peer, at }) => ({ key: `p${peer.id}`, x: at.x, y: at.y, auras: peer.auras ?? [], shine: peer.shine ?? 0, glory: peer.form || peer.hp <= 0 ? 0 : peer.glory ?? 0, face: WAYS_TO[peer.facing], tint: peer.branch ? SURGES[peer.branch].color : undefined, bash: peer.hold === "shield" })), ...people.filter((npc) => npc.id === SURGE_GIVER && npcMark(state.player, npc.id)).map((npc) => ({ key: "nildra", x: npc.x, y: npc.y, auras: ["surge" as const], tint: SURGES[state.player.branch].color }))];
  world.mateAt = peersAt.find(({ peer }) => peer.id === chosen().friend)?.at ?? null;
  world.magic.spotOf = (uid) => monstersAt.find((entry) => entry.m.uid === uid)?.at ?? null;
  world.draw(state, looks, blocks, playerAt, target, now, fresh.map((entry) => entry.event));

  // The light of day and of every lamp, laid over the scene by the page itself.
  const [left, top] = [Math.floor(view.x), Math.floor(view.y)];
  const lamps = sceneLamps(left, top, Math.ceil(view.x + lens.w), Math.ceil(view.y + rows), now, [], wall);
  const carry = (at: Shift, held: PlayerState["light"]) => {
    lamps.push({ x: at.x + 0.5, y: at.y + 0.5, radius: 2.2, color: "#a89c98", power: 0.6 });
    const lit = activeLight({ light: held }, wall);
    if (lit) lamps.push({ x: at.x + 0.5, y: at.y + 0.4, radius: lit.radius + 2 + Math.sin(now / 90) * 0.08, color: lit.kind === "torch" ? LAMP.torch : lit.radius > 8 ? LAMP.vis : LAMP.spell });
  };
  carry(playerAt, state.player.light);
  for (const { peer, at } of peersAt) carry(at, peer.light);
  for (const flare of world.magic.lights) lamps.push({ x: flare.x + 0.5, y: flare.y + 0.5, radius: flare.radius, color: flare.color, power: flare.power * Math.min(1, Math.max(0, (flare.until - wall) / (flare.until - flare.from))) });
  const lights = light && lightMap(view.x, view.y, lens.w, rows, lamps, now, wall, hasSky(state.player.x, state.player.y));
  if (light && lights) {
    if (light.width !== lights.width || light.height !== lights.height) { light.width = lights.width; light.height = lights.height; }
    const paint = light.getContext("2d");
    if (paint) { paint.globalCompositeOperation = "copy"; paint.drawImage(lights, 0, 0); }
  }

  ctx.save();
  ctx.translate(-view.x * TILE_PX, -view.y * lens.k * TILE_PX);
  for (const [i, entry] of (state.player.progress.ground ?? []).entries()) if (onScreen(entry) && entry.until > wall) drawLoot(ctx, lying(entry), i, now);
  const portal = homeOf(state.player).portal;
  if (onScreen(portal) && portalOpen(state)) drawPortal(ctx, flat(portal), now);
  for (const spot of visibleSpots(state.player).filter(onScreen)) { const at = lying(spot); drawSpot(ctx, spot.itemId, at.x, at.y, now); }
  drawPuffs(ctx, now, flat);
  drawSigns(ctx, state, now, wall, flat, onScreen);
  for (const npc of people) {
    const at = flat(npc);
    const mark = npcMark(state.player, npc.id);
    if (mark) drawPixelText(ctx, mark, at.x * TILE_PX + 16, at.y * TILE_PX + 14 - world.highOf(`n${npc.id}`) * TILE_PX + snap(Math.sin(now / 260) * 3), mark === "?" ? "#7be08a" : "#ffd84a", npc.id === SURGE_GIVER ? 5 : 3);
    if (mark && npc.id === SURGE_GIVER) drawPixelText(ctx, lang === "pt" ? "MODO SUPER" : "SUPER MODE", at.x * TILE_PX + 16, at.y * TILE_PX - 12 - world.highOf(`n${npc.id}`) * TILE_PX, "#ffd84a", 2);
  }
  for (const { door, level } of CRAWL_LIST) if (onScreen(door)) { const at = flat(door); drawPixelText(ctx, String(level), at.x * TILE_PX + 16, at.y * TILE_PX - 30, threatColor(level, state.player.level), 3); }
  for (const page of LOST_PAGES) if (onScreen(page) && !hasFound(state.player, page.id)) { const at = lying(page); drawPage(ctx, at.x * TILE_PX + 16, at.y * TILE_PX + 12 + Math.sin(now / 420) * 2); }
  drawWork(ctx, state, nodes, wall, now, flat);
  const prey = questPrey(state.player, state.quests);
  const markOf = (m: MapMonster) => (prey.get(m.templateId) === "quest" ? QUEST_GOLD : "#b9c4d6");
  for (const { m, at: spot } of monstersAt) {
    const at = flat(spot);
    const [px, py] = [snap(at.x * TILE_PX), snap(at.y * TILE_PX)];
    const active = m.uid === state.activeMonsterUid;
    // The body itself shows in the dark here, so it says what it is as well: the pair of eyes is of the classic picture only.
    const high = Math.min(py, py + 26 - world.highOf(`m${m.uid}`) * TILE_PX);
    if (m.hp < m.maxHp || active) drawFoeBar(ctx, px, high - 8, m.hp, m.maxHp, active);
    if (hunted(state, m, wall)) drawPaw(ctx, px + 50, high - 8, now);
    drawPixelText(ctx, String(levelFor(state.player.level, m)), px + 16, high - (m.hp < m.maxHp || active ? 34 : 12), threatColor(levelFor(state.player.level, m), state.player.level));
    if (kinOf(m)) drawKin(ctx, px + 20 + String(levelFor(state.player.level, m)).length * 6, high - (m.hp < m.maxHp || active ? 30 : 8));
    if (prey.has(m.templateId)) drawQuestMark(ctx, px + 16, high - (m.hp < m.maxHp || active ? 42 : 28), now, false, markOf(m));
  }
  for (const { pet, at: spot } of petsAt) { const at = flat(spot); const [px, py] = [snap(at.x * TILE_PX), snap(at.y * TILE_PX)]; drawPetBar(ctx, px, Math.min(py, py + 26 - world.highOf(pet.id) * petSize(state.player, pet.look) * TILE_PX) - 8, pet, breedOf(state.player, pet.look)?.color); }
  const quest = state.activeMonsterUid || state.player.run || state.player.dead || state.hunt ? null : guideWay(state.player, state.monsters, state.profileId ?? "");
  if (quest) drawQuestWay(ctx, flat(playerAt), { ...quest, path: quest.path.map(lying), exit: quest.exit && lying(quest.exit) }, monstersAt.some(({ m }) => m.x === quest.target.x && m.y === quest.target.y) || people.some((npc) => npc.x === quest.target.x && npc.y === quest.target.y), now);
  for (const { peer, at } of peersAt) {
    const spot = flat(at);
    drawFriendOverlay(ctx, { ...peer, x: spot.x, y: spot.y }, wall, partyIds.includes(peer.id), lang);
    if (peer.afk) drawAfkSign(ctx, spot.x, spot.y - 0.45, now, "AFK", false);
  }
  for (const [uid, id] of Object.entries(state.player.run?.targets ?? {})) {
    const from = monstersAt.find((entry) => entry.m.uid === uid)?.at;
    const to = id === "me" ? playerAt : peersAt.find((entry) => entry.peer.id === id)?.at;
    if (from && to) drawAim(ctx, flat(from), flat(to), now);
  }
  const mine = flat(playerAt);
  if (state.hunt) { const ready = huntIsOver(state.hunt, wall); drawAfkSign(ctx, mine.x, mine.y, now, ready ? "AFK OK" : "AFK", ready); }
  if (partyIds.length >= 2) drawPartyBadge(ctx, mine.x, mine.y);
  drawOwnPlate(ctx, mine.x * TILE_PX + 16, mine.y * TILE_PX + 24 - world.highOf("me") * TILE_PX, state.profileName, state.player.hp / Math.max(1, state.player.maxHp), titleOf(state.player), lang);
  drawWay(ctx, mine.x * TILE_PX + 16, mine.y * TILE_PX + 24 - world.highOf("me") * TILE_PX + 6, state, now, wall);
  drawShouts(ctx, now, (uid) => { const at = monstersAt.find((entry) => entry.m.uid === uid)?.at; return at ? flat(at) : null; });
  if (localSpeech) { const at = flat(localSpeech); drawSpeechBubble(ctx, at.x, at.y, localSpeech.text, localSpeech.until, wall); }

  const nextCombatFx = combatFx.filter((fx) => wall - fx.bornAt < fx.durationMs);
  for (const fx of nextCombatFx) {
    if (fx.kind !== "level_up") continue;
    const p = (wall - fx.bornAt) / fx.durationMs;
    drawPixelText(ctx, "LEVEL UP!", mine.x * TILE_PX + 16, snap(mine.y * TILE_PX - 20 - p * 16), "#ffd84a", 3);
  }
  const nextFx = fxList.filter((fx) => wall - fx.bornAt < fx.durationMs);
  drawWonders(ctx, flat, lang, wall);
  for (const fx of nextFx) drawNumber(ctx, flat(fx), Math.max(0, Math.min(1, (wall - fx.bornAt) / fx.durationMs)));
  ctx.restore();
  ctx.globalAlpha = 1;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  if (pain > 0) { ctx.fillStyle = `rgba(200, 30, 40, ${0.16 * pain})`; ctx.fillRect(0, 0, width, height); }
  const zone = getZoneAt(state.player.x, state.player.y);
  if (!state.activeMonsterUid) drawBanner(ctx, `${zone}${depthAt(state.player.x, state.player.y)}`, placeName(state.player.x, state.player.y, lang), now);
  if (state.player.dead) drawDefeat(ctx, lang, width, height);
  return { fxList: nextFx, combatFx: nextCombatFx };
}
