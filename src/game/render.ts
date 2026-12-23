import { VIEW_H, VIEW_W, TILE_GRID, TILE_PX } from "./data";
import { drawCombatFx } from "./fx";
import { peerToPlayerState, type RemotePeer } from "./multiplayer";
import { ART_SCALE, Pix } from "./pixelArt";
import { drawPixelText } from "./pixelFont";
import { CHAR_BASELINE, characterSprite, monsterSprite, type Pose } from "./pixelSprites";
import { gravestoneSprite, groundCanvas, objectSprite, torchGlow } from "./pixelTiles";
import type {
  CombatFx,
  FloatingFx,
  GameState,
  Lang,
  MapMonster,
  PlayerState,
  SpellFlash,
} from "./types";

/** Label position is in tiles-worth of pixels inside its own screen. */
const ZONE_LABELS: { col: number; row: number; pt: string; en: string; x: number; y: number }[] = [
  { col: 0, row: 0, pt: "CAVERNAS", en: "DWARF CAVES", x: 74, y: 10 },
  { col: 0, row: 0, pt: "PLANÍCIES DO CAOS", en: "PLAINS OF HAVOC", x: 480, y: 10 },
  { col: 0, row: 0, pt: "VILA SEGURA", en: "SAFE VILLAGE", x: 78, y: 366 },
  { col: 0, row: 0, pt: "CAMPOS", en: "MEADOWS", x: 352, y: 366 },
  { col: 1, row: 0, pt: "MINA ABANDONADA", en: "ABANDONED MINE", x: 288, y: 10 },
  { col: 0, row: 1, pt: "FLORESTA DOS LOBOS", en: "WOLF FOREST", x: 288, y: 366 },
];

/** Ways to the neighbouring screens, marked with an arrow on the ground. */
const EXITS: { x: number; y: number; dx: number; dy: number }[] = [
  { x: 11, y: 11.5, dx: 0, dy: 1 },
  { x: 11, y: 12.5, dx: 0, dy: -1 },
  { x: 17.5, y: 6, dx: 1, dy: 0 },
  { x: 18.5, y: 6, dx: -1, dy: 0 },
];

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

const STEP_MS = 230;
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
      durationMs: walk ? Math.min(MAX_WALK_MS, STEP_MS * tiles) : 0,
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

function drawShadow(ctx: CanvasRenderingContext2D, px: number, py: number, width: number) {
  ctx.fillStyle = "rgba(20, 12, 32, 0.34)";
  ctx.fillRect(px + 16 - width / 2 + 2, py + 26, width - 4, 6);
  ctx.fillRect(px + 16 - width / 2, py + 28, width, 2);
}

function drawMonster(
  ctx: CanvasRenderingContext2D,
  m: MapMonster,
  at: { x: number; y: number; moving: boolean },
  isActive: boolean,
  facingWest: boolean,
  now: number,
) {
  const px = snap(at.x * TILE_PX);
  const py = snap(at.y * TILE_PX);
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
  const frame = Math.floor(now / (at.moving ? 110 : 420) + m.x) % 2;
  const sprite = monsterSprite(m.templateId, frame, facingWest);
  drawShadow(ctx, px, py, 26);
  drawSprite(ctx, sprite, px + 16 - sprite.width, py + 32 - sprite.height * ART_SCALE);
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
) {
  const px = snap(at.x * TILE_PX);
  const py = snap(at.y * TILE_PX);
  const beat = Math.floor(now / 115) % 4;
  const pose: Pose = at.moving
    ? (["stepA", "idle", "stepB", "idle"] as const)[beat]
    : Math.floor(now / 560) % 2 === 0
      ? "idle"
      : "breathe";
  drawShadow(ctx, px, py, 22);
  const sprite = characterSprite(player.equipment, player.facing, pose);
  drawSprite(ctx, sprite, px + 16 - sprite.width, py + 32 - (CHAR_BASELINE + 1) * ART_SCALE);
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
  for (let y = view.y; y < bottom; y++) {
    for (let x = view.x; x < right; x++) {
      if (TILE_GRID[y][x] !== "torch") continue;
      const glow = torchGlow();
      ctx.globalAlpha = Math.floor(now / 130 + x) % 3 === 0 ? 0.8 : 1;
      drawSprite(ctx, glow, x * TILE_PX + 16 - glow.width, y * TILE_PX + 8 - glow.height);
    }
  }
  ctx.globalAlpha = 1;
  for (const exit of EXITS) if (onScreen(exit)) drawExit(ctx, exit, now);

  const playerAt = glide(`me:${state.profileId}`, state.player.x, state.player.y, now);
  const monstersAt = state.monsters.filter(onScreen).map((m) => ({ m, at: glide(`m:${m.uid}`, m.x, m.y, now) }));
  const peersAt = remotes.filter(onScreen).map((peer) => ({ peer, at: glide(`p:${peer.id}`, peer.x, peer.y, now) }));

  // Row by row from the north, so whoever stands further south covers what is behind.
  for (let y = view.y; y < bottom; y++) {
    for (let x = view.x; x < right; x++) {
      const sprite = objectSprite(TILE_GRID[y][x], x, y, now);
      if (sprite) drawSprite(ctx, sprite, x * TILE_PX + 16 - sprite.width, (y + 1) * TILE_PX - sprite.height * ART_SCALE);
    }
    for (const stone of state.gravestones ?? []) {
      if (stone.y === y && onScreen(stone) && stone.items.length > 0) drawSprite(ctx, gravestoneSprite(), stone.x * TILE_PX, y * TILE_PX);
    }
    for (const { m, at } of monstersAt) {
      if (rowOf(at.y) === y) drawMonster(ctx, m, at, m.uid === state.activeMonsterUid, state.player.x < m.x, now);
    }
    for (const { peer, at } of peersAt) {
      if (rowOf(at.y) === y) drawPlayer(ctx, peerToPlayerState(peer), at, now);
    }
    if (rowOf(playerAt.y) === y) drawPlayer(ctx, state.player, playerAt, now);
  }

  for (const label of ZONE_LABELS) {
    if (label.col !== col || label.row !== row) continue;
    drawPixelText(ctx, label[lang], view.x * TILE_PX + label.x, view.y * TILE_PX + label.y, "#e6d3ab");
  }

  for (const { m, at } of monstersAt) {
    drawHealthBar(ctx, snap(at.x * TILE_PX), snap(at.y * TILE_PX) - 8, Math.max(0, m.hp / m.maxHp), ["#2ecc71", "#f39c12", "#e74c3c"]);
  }
  const overlayNow = Date.now();
  for (const { peer, at } of peersAt) {
    drawFriendOverlay(ctx, { ...peer, x: at.x, y: at.y }, overlayNow, partyIds.includes(peer.id));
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
