import { MAP_H, MAP_W, MONSTERS, TILE_GRID, TILE_PX } from "./data";
import { drawCombatFx } from "./fx";
import { peerToPlayerState, type RemotePeer } from "./multiplayer";
import type {
  CombatFx,
  FloatingFx,
  GameState,
  Gravestone,
  ItemDef,
  Lang,
  MapMonster,
  PlayerState,
  SpellFlash,
  TileType,
} from "./types";

export function drawGravestone(ctx: CanvasRenderingContext2D, stone: Gravestone) {
  const px = stone.x * TILE_PX;
  const py = stone.y * TILE_PX;
  ctx.fillStyle = "#4e3b28";
  ctx.fillRect(px + 5, py + 23, 22, 6);
  ctx.fillStyle = "#8d969c";
  ctx.fillRect(px + 10, py + 8, 12, 16);
  ctx.fillRect(px + 12, py + 5, 8, 4);
  ctx.fillStyle = "#cfd8dc";
  ctx.fillRect(px + 11, py + 9, 10, 2);
  ctx.fillStyle = "#eceff1";
  ctx.fillRect(px + 15, py + 10, 2, 9);
  ctx.fillRect(px + 13, py + 13, 6, 2);
  ctx.fillStyle = "#546e7a";
  ctx.fillRect(px + 10, py + 22, 12, 2);
}

export function drawTile(
  ctx: CanvasRenderingContext2D,
  tile: TileType,
  x: number,
  y: number,
  now: number,
) {
  const px = x * TILE_PX;
  const py = y * TILE_PX;

  switch (tile) {
    case "grass":
    case "tree":
      ctx.fillStyle = (x + y) % 2 === 0 ? "#4f8f3b" : "#498636";
      ctx.fillRect(px, py, TILE_PX, TILE_PX);
      ctx.fillStyle = "#62a849";
      ctx.fillRect(px + 4, py + 6, 3, 2);
      ctx.fillRect(px + 20, py + 22, 3, 2);
      break;
    case "dark_grass":
    case "dead_tree":
      ctx.fillStyle = (x + y) % 2 === 0 ? "#3c3b2e" : "#353428";
      ctx.fillRect(px, py, TILE_PX, TILE_PX);
      ctx.fillStyle = "#4d4b3a";
      ctx.fillRect(px + 6, py + 12, 4, 2);
      ctx.fillRect(px + 22, py + 5, 3, 2);
      break;
    case "dirt":
      ctx.fillStyle = "#9c7a4c";
      ctx.fillRect(px, py, TILE_PX, TILE_PX);
      ctx.fillStyle = "#87673e";
      ctx.fillRect(px + 5, py + 8, 4, 3);
      ctx.fillRect(px + 19, py + 20, 5, 3);
      break;
    case "cobble":
    case "fountain":
    case "merchant":
    case "board":
      ctx.fillStyle = "#7f8c8d";
      ctx.fillRect(px, py, TILE_PX, TILE_PX);
      ctx.fillStyle = "#95a5a6";
      ctx.fillRect(px + 2, py + 2, 12, 12);
      ctx.fillRect(px + 16, py + 16, 14, 14);
      ctx.fillStyle = "#6c7a7b";
      ctx.fillRect(px + 16, py + 2, 14, 12);
      ctx.fillRect(px + 2, py + 16, 12, 14);
      break;
    case "cave_floor":
    case "torch":
      ctx.fillStyle = (x + y) % 2 === 0 ? "#3d3635" : "#36302f";
      ctx.fillRect(px, py, TILE_PX, TILE_PX);
      ctx.fillStyle = "#4e4544";
      ctx.fillRect(px + 8, py + 10, 4, 3);
      break;
    case "cave_wall":
      ctx.fillStyle = "#221e1e";
      ctx.fillRect(px, py, TILE_PX, TILE_PX);
      ctx.fillStyle = "#3b3535";
      ctx.fillRect(px + 2, py + 2, 28, 12);
      ctx.fillStyle = "#2d2828";
      ctx.fillRect(px + 4, py + 16, 24, 12);
      break;
    case "wall":
      ctx.fillStyle = "#5d4037";
      ctx.fillRect(px, py, TILE_PX, TILE_PX);
      ctx.fillStyle = "#795548";
      ctx.fillRect(px + 2, py + 2, 13, 12);
      ctx.fillRect(px + 17, py + 2, 13, 12);
      ctx.fillRect(px + 2, py + 17, 28, 12);
      break;
    case "house":
      ctx.fillStyle = "#a93226";
      ctx.fillRect(px, py, TILE_PX, TILE_PX);
      ctx.fillStyle = "#7b241c";
      ctx.fillRect(px, py + 10, TILE_PX, 4);
      ctx.fillRect(px, py + 22, TILE_PX, 4);
      ctx.fillStyle = "#f9e79f";
      ctx.fillRect(px + 11, py + 14, 10, 8);
      break;
    case "water":
      ctx.fillStyle = "#2980b9";
      ctx.fillRect(px, py, TILE_PX, TILE_PX);
      break;
  }

  if (tile === "tree") {
    ctx.fillStyle = "#5d4037";
    ctx.fillRect(px + 12, py + 18, 8, 12);
    ctx.fillStyle = "#1e6b2d";
    ctx.fillRect(px + 4, py + 4, 24, 16);
    ctx.fillStyle = "#2e8b3c";
    ctx.fillRect(px + 7, py + 2, 18, 12);
  } else if (tile === "dead_tree") {
    ctx.fillStyle = "#4a3b32";
    ctx.fillRect(px + 13, py + 12, 6, 18);
    ctx.fillRect(px + 6, py + 8, 10, 4);
    ctx.fillRect(px + 16, py + 6, 10, 4);
  } else if (tile === "fountain") {
    ctx.fillStyle = "#bdc3c7";
    ctx.fillRect(px + 3, py + 3, 26, 26);
    const pulse = Math.sin(now / 260) > 0;
    ctx.fillStyle = pulse ? "#3498db" : "#5dade2";
    ctx.fillRect(px + 6, py + 6, 20, 20);
    ctx.fillStyle = "#ebf5fb";
    ctx.fillRect(px + 13, py + 10, 6, 6);
    ctx.fillRect(px + 11, py + 16, 10, 3);
  } else if (tile === "merchant") {
    ctx.fillStyle = "#d35400";
    ctx.fillRect(px + 6, py + 4, 20, 6);
    ctx.fillStyle = "#f5cba7";
    ctx.fillRect(px + 11, py + 10, 10, 8);
    ctx.fillStyle = "#1b4f72";
    ctx.fillRect(px + 8, py + 18, 16, 11);
    ctx.fillStyle = "#f1c40f";
    ctx.fillRect(px + 14, py + 20, 4, 4);
  } else if (tile === "board") {
    ctx.fillStyle = "#6e4727";
    ctx.fillRect(px + 5, py + 5, 22, 16);
    ctx.fillRect(px + 9, py + 21, 4, 8);
    ctx.fillRect(px + 19, py + 21, 4, 8);
    ctx.fillStyle = "#fdf2e9";
    ctx.fillRect(px + 8, py + 8, 7, 9);
    ctx.fillRect(px + 17, py + 9, 7, 8);
  } else if (tile === "torch") {
    const flicker = (Math.sin(now / 90 + x) + 1) * 0.5;
    ctx.fillStyle = `rgba(255, 167, 38, ${0.18 + flicker * 0.14})`;
    ctx.beginPath();
    ctx.arc(px + 16, py + 14, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#5d4037";
    ctx.fillRect(px + 14, py + 14, 4, 12);
    ctx.fillStyle = flicker > 0.5 ? "#ff9800" : "#ffeb3b";
    ctx.fillRect(px + 12, py + 7, 8, 8);
    ctx.fillStyle = "#fff59d";
    ctx.fillRect(px + 14, py + 9, 4, 4);
  }
}

export function drawMonster(
  ctx: CanvasRenderingContext2D,
  m: MapMonster,
  isActive: boolean,
  now: number,
) {
  const tpl = MONSTERS[m.templateId];
  const bob = Math.sin(now / 280 + m.x * 2) * 1.5;
  const px = m.x * TILE_PX;
  const py = m.y * TILE_PX + bob;

  if (isActive) {
    ctx.strokeStyle = "#ff5252";
    ctx.lineWidth = 2;
    ctx.strokeRect(px + 2, m.y * TILE_PX + 2, TILE_PX - 4, TILE_PX - 4);
  }

  ctx.fillStyle = "rgba(0,0,0,0.35)";
  ctx.fillRect(px + 6, m.y * TILE_PX + 25, 20, 4);

  ctx.fillStyle = tpl.bodyColor;
  if (tpl.id === "giant_spider") {
    ctx.fillRect(px + 8, py + 10, 16, 12);
    ctx.fillRect(px + 3, py + 8, 5, 3);
    ctx.fillRect(px + 24, py + 8, 5, 3);
    ctx.fillRect(px + 3, py + 18, 5, 3);
    ctx.fillRect(px + 24, py + 18, 5, 3);
  } else if (tpl.id === "rat") {
    ctx.fillRect(px + 9, py + 15, 14, 9);
    ctx.fillRect(px + 23, py + 18, 5, 2);
  } else {
    ctx.fillRect(px + 7, py + 8, 18, 17);
  }

  ctx.fillStyle = tpl.eyeColor;
  ctx.fillRect(px + 10, py + 13, 3, 3);
  ctx.fillRect(px + 19, py + 13, 3, 3);

  const ratio = Math.max(0, m.hp / m.maxHp);
  ctx.fillStyle = "#111";
  ctx.fillRect(px + 4, m.y * TILE_PX + 2, 24, 4);
  ctx.fillStyle = ratio > 0.5 ? "#2ecc71" : ratio > 0.25 ? "#f39c12" : "#e74c3c";
  ctx.fillRect(px + 5, m.y * TILE_PX + 3, Math.round(22 * ratio), 2);
}

function drawBootsLayer(ctx: CanvasRenderingContext2D, item: ItemDef, px: number, py: number) {
  const { primary, secondary } = item.visual.palette;
  ctx.fillStyle = primary;
  ctx.fillRect(px + 9, py + 24, 5, 4);
  ctx.fillRect(px + 18, py + 24, 5, 4);
  ctx.fillStyle = secondary;
  ctx.fillRect(px + 9, py + 27, 6, 2);
  ctx.fillRect(px + 18, py + 27, 6, 2);
}

function drawLegsLayer(ctx: CanvasRenderingContext2D, item: ItemDef, px: number, py: number) {
  const { primary, secondary } = item.visual.palette;
  ctx.fillStyle = primary;
  ctx.fillRect(px + 10, py + 20, 5, 6);
  ctx.fillRect(px + 17, py + 20, 5, 6);
  ctx.fillStyle = secondary;
  ctx.fillRect(px + 10, py + 20, 5, 1);
  ctx.fillRect(px + 17, py + 20, 5, 1);
}

function drawArmorLayer(ctx: CanvasRenderingContext2D, item: ItemDef, px: number, py: number) {
  const { primary, secondary, accent } = item.visual.palette;
  ctx.fillStyle = primary;
  if (item.visual.shape === "robe") {
    ctx.fillRect(px + 8, py + 13, 16, 12);
    ctx.fillRect(px + 7, py + 22, 18, 3);
  } else {
    ctx.fillRect(px + 8, py + 13, 16, 10);
  }
  ctx.fillStyle = secondary;
  ctx.fillRect(px + 8, py + 13, 16, 2);
  ctx.fillStyle = accent;
  ctx.fillRect(px + 15, py + 16, 2, 5);
}

function drawHelmetLayer(ctx: CanvasRenderingContext2D, item: ItemDef, px: number, py: number) {
  const { primary, secondary, accent } = item.visual.palette;
  ctx.fillStyle = primary;
  if (item.visual.shape === "hat") {
    ctx.fillRect(px + 11, py + 1, 10, 5);
    ctx.fillRect(px + 7, py + 5, 18, 3);
    ctx.fillStyle = accent;
    ctx.fillRect(px + 14, py + 2, 4, 2);
  } else {
    ctx.fillRect(px + 9, py + 2, 14, 6);
    ctx.fillStyle = secondary;
    ctx.fillRect(px + 9, py + 6, 14, 2);
    ctx.fillStyle = accent;
    ctx.fillRect(px + 14, py + 3, 4, 2);
  }
}

function drawShieldLayer(
  ctx: CanvasRenderingContext2D,
  item: ItemDef,
  px: number,
  py: number,
  facingWest: boolean,
) {
  const { primary, secondary, accent } = item.visual.palette;
  const sx = facingWest ? px + 23 : px + 3;
  ctx.fillStyle = primary;
  if (item.visual.shape === "buckler") {
    ctx.fillRect(sx, py + 15, 6, 6);
    ctx.fillStyle = accent;
    ctx.fillRect(sx + 2, py + 17, 2, 2);
  } else {
    ctx.fillRect(sx, py + 13, 6, 10);
    ctx.fillStyle = secondary;
    ctx.fillRect(sx + 1, py + 14, 4, 8);
    ctx.fillStyle = accent;
    ctx.fillRect(sx + 2, py + 16, 2, 3);
  }
}

function drawWeaponLayer(
  ctx: CanvasRenderingContext2D,
  item: ItemDef,
  px: number,
  py: number,
  facingWest: boolean,
) {
  const { primary, secondary, accent, glow } = item.visual.palette;
  const hx = facingWest ? px + 2 : px + 25;
  const family = item.weaponFamily;
  if (glow) {
    ctx.fillStyle = glow;
    ctx.globalAlpha = 0.45;
    ctx.fillRect(hx - 1, py + 6, 6, 6);
    ctx.globalAlpha = 1;
  }
  ctx.fillStyle = secondary;
  ctx.fillRect(hx + 1, py + 12, 2, 10);
  ctx.fillStyle = primary;
  if (family === "wand") {
    ctx.fillRect(hx, py + 8, 4, 4);
    ctx.fillStyle = accent;
    ctx.fillRect(hx + 1, py + 9, 2, 2);
  } else if (family === "rod") {
    ctx.fillRect(hx, py + 7, 5, 5);
    ctx.fillStyle = accent;
    ctx.fillRect(hx + 1, py + 8, 3, 3);
  } else if (family === "axe") {
    ctx.fillRect(facingWest ? hx - 2 : hx, py + 9, 6, 5);
    ctx.fillStyle = accent;
    ctx.fillRect(facingWest ? hx - 2 : hx + 4, py + 10, 2, 3);
  } else if (family === "club") {
    if (item.visual.shape === "mace") {
      ctx.fillRect(hx - 1, py + 8, 6, 6);
      ctx.fillStyle = accent;
      ctx.fillRect(hx, py + 9, 4, 2);
    } else {
      ctx.fillRect(hx, py + 8, 4, 6);
      ctx.fillStyle = accent;
      ctx.fillRect(hx + 1, py + 9, 2, 2);
    }
  } else if (family === "spear") {
    ctx.fillRect(hx + 1, py + 4, 2, 16);
    ctx.fillStyle = accent;
    ctx.fillRect(hx, py + 3, 4, 3);
  } else if (family === "bow") {
    ctx.fillRect(hx, py + 6, 2, 14);
    ctx.fillStyle = accent;
    ctx.fillRect(facingWest ? hx - 3 : hx + 2, py + 8, 4, 1);
    ctx.fillRect(facingWest ? hx - 3 : hx + 2, py + 17, 4, 1);
  } else {
    ctx.fillRect(hx + 1, py + 5, 2, 12);
    ctx.fillStyle = accent;
    ctx.fillRect(hx, py + 4, 4, 3);
  }
}

export function drawPlayer(ctx: CanvasRenderingContext2D, player: PlayerState, now: number) {
  const bob = Math.sin(now / 220) * 1.2;
  const px = player.x * TILE_PX;
  const py = player.y * TILE_PX + bob;
  const facingWest = player.facing === "west";
  const eq = player.equipment;

  ctx.fillStyle = "rgba(0,0,0,0.4)";
  ctx.fillRect(px + 6, player.y * TILE_PX + 26, 20, 4);

  if (player.shieldTurns > 0) {
    ctx.strokeStyle = "#3498db";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(px + 16, player.y * TILE_PX + 16, 14, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Fixed base body. Gear never replaces this silhouette wholesale.
  ctx.fillStyle = "#c8b39a";
  ctx.fillRect(px + 10, py + 21, 5, 6);
  ctx.fillRect(px + 17, py + 21, 5, 6);
  ctx.fillRect(px + 9, py + 26, 6, 2);
  ctx.fillRect(px + 17, py + 26, 6, 2);
  ctx.fillStyle = "#9aa3ad";
  ctx.fillRect(px + 9, py + 13, 14, 9);
  ctx.fillStyle = "#f5cba7";
  ctx.fillRect(px + 10, py + 5, 12, 9);
  ctx.fillRect(px + 6, py + 14, 3, 8);
  ctx.fillRect(px + 23, py + 14, 3, 8);
  ctx.fillStyle = "#6d4c41";
  ctx.fillRect(px + 10, py + 4, 12, 3);

  if (eq.boots) drawBootsLayer(ctx, eq.boots, px, py);
  if (eq.legs) drawLegsLayer(ctx, eq.legs, px, py);
  if (eq.armor) drawArmorLayer(ctx, eq.armor, px, py);
  if (eq.head) drawHelmetLayer(ctx, eq.head, px, py);

  ctx.fillStyle = "#111";
  if (player.facing === "east") {
    ctx.fillRect(px + 18, py + 8, 2, 2);
  } else if (player.facing === "west") {
    ctx.fillRect(px + 12, py + 8, 2, 2);
  } else if (player.facing === "south") {
    ctx.fillRect(px + 12, py + 9, 2, 2);
    ctx.fillRect(px + 18, py + 9, 2, 2);
  }

  if (eq.shield) drawShieldLayer(ctx, eq.shield, px, py, facingWest);
  if (eq.weapon) drawWeaponLayer(ctx, eq.weapon, px, py, facingWest);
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
  const bx = Math.max(2, Math.min(MAP_W * TILE_PX - width - 2, px + 16 - width / 2));
  const by = py - 22;
  ctx.fillStyle = "#ffe45e";
  ctx.strokeStyle = "#1f2937";
  ctx.lineWidth = 2;
  ctx.beginPath();
  if (typeof ctx.roundRect === "function") ctx.roundRect(bx, by, width, 16, 4);
  else ctx.rect(bx, by, width, 16);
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

function drawPartyBadge(ctx: CanvasRenderingContext2D, x: number, y: number) {
  const px = x * TILE_PX;
  const py = y * TILE_PX;
  ctx.fillStyle = "#f5c542";
  ctx.strokeStyle = "#14532d";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(px + 27, py + 6, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}

function drawFriendOverlay(ctx: CanvasRenderingContext2D, peer: RemotePeer, nowMs: number, inParty = false) {
  const px = peer.x * TILE_PX;
  const py = peer.y * TILE_PX;
  const ratio = Math.max(0, peer.hp / Math.max(1, peer.maxHp));
  ctx.fillStyle = "#111";
  ctx.fillRect(px + 4, py + 2, 24, 4);
  ctx.fillStyle = ratio > 0.5 ? "#34d399" : ratio > 0.25 ? "#fbbf24" : "#ef4444";
  ctx.fillRect(px + 5, py + 3, Math.round(22 * ratio), 2);

  const label = `${peer.name} ${peer.level}`;
  ctx.font = "bold 9px monospace";
  ctx.textAlign = "center";
  ctx.lineWidth = 3;
  ctx.strokeStyle = "#042f2e";
  ctx.fillStyle = "#5eead4";
  ctx.strokeText(label, px + 16, py - 3);
  ctx.fillText(label, px + 16, py - 3);
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";

  if (inParty) drawPartyBadge(ctx, peer.x, peer.y);
  if (peer.speech && peer.speechUntil) {
    drawSpeechBubble(ctx, peer.x, peer.y, peer.speech, peer.speechUntil, nowMs);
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
  ctx.clearRect(0, 0, MAP_W * TILE_PX, MAP_H * TILE_PX);

  for (let y = 0; y < MAP_H; y++) {
    for (let x = 0; x < MAP_W; x++) {
      drawTile(ctx, TILE_GRID[y][x], x, y, now);
    }
  }

  ctx.font = "bold 10px monospace";
  ctx.fillStyle = "rgba(255,255,255,0.72)";
  ctx.fillText(lang === "pt" ? "CAVERNAS" : "DWARF CAVES", 10, 14);
  ctx.fillText(lang === "pt" ? "PLANÍCIES DO CAOS" : "PLAINS OF HAVOC", 392, 14);
  ctx.fillText(lang === "pt" ? "VILA SEGURA" : "SAFE VILLAGE", 10, 376);
  ctx.fillText(lang === "pt" ? "CAMPOS" : "MEADOWS", 308, 376);

  for (const stone of state.gravestones ?? []) {
    if (stone.items.length > 0) drawGravestone(ctx, stone);
  }

  for (const m of state.monsters) {
    drawMonster(ctx, m, m.uid === state.activeMonsterUid, now);
  }

  const overlayNow = Date.now();
  for (const peer of remotes) {
    drawPlayer(ctx, peerToPlayerState(peer), now);
    drawFriendOverlay(ctx, peer, overlayNow, partyIds.includes(peer.id));
  }

  drawPlayer(ctx, state.player, now);
  if (partyIds.length >= 2) {
    drawPartyBadge(ctx, state.player.x, state.player.y);
  }
  if (localSpeech) {
    drawSpeechBubble(ctx, localSpeech.x, localSpeech.y, localSpeech.text, localSpeech.until, Date.now());
  }

  const nowMs = Date.now();
  const nextCombatFx = combatFx.filter((fx) => nowMs - fx.bornAt < fx.durationMs);
  for (const fx of nextCombatFx) {
    drawCombatFx(ctx, fx, nowMs, TILE_PX);
  }
  const nextFlashes = flashes.filter((fl: SpellFlash) => nowMs - fl.bornAt < fl.durationMs);
  for (const fl of nextFlashes) {
    const p = Math.max(0, Math.min(1, (nowMs - fl.bornAt) / fl.durationMs));
    ctx.save();
    ctx.globalAlpha = (1 - p) * 0.75;
    ctx.fillStyle = fl.color;
    ctx.beginPath();
    ctx.arc(fl.x * TILE_PX + 16, fl.y * TILE_PX + 16, 8 + p * 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const nextFx = fxList.filter((fx: FloatingFx) => nowMs - fx.bornAt < fx.durationMs);
  for (const fx of nextFx) {
    const p = Math.max(0, Math.min(1, (nowMs - fx.bornAt) / fx.durationMs));
    const alpha = p < 0.65 ? 1 : 1 - (p - 0.65) / 0.35;
    const cx = fx.x * TILE_PX + 16;
    const cy = fx.y * TILE_PX + 10 - p * 26;

    ctx.save();
    ctx.globalAlpha = alpha;

    const outerR = fx.text.length > 3 ? 16 : 13;
    const innerR = outerR * 0.72;
    const spikes = 8;
    ctx.beginPath();
    for (let s = 0; s < spikes * 2; s++) {
      const r = s % 2 === 0 ? outerR : innerR;
      const angle = (s * Math.PI) / spikes - Math.PI / 2;
      const sx = cx + Math.cos(angle) * r;
      const sy = cy + Math.sin(angle) * r;
      if (s === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.closePath();
    ctx.fillStyle = fx.color;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#0f172a";
    ctx.stroke();

    ctx.font = "bold 12px monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#000000";
    ctx.fillText(fx.text, cx + 1, cy + 1);
    ctx.fillStyle = "#ffffff";
    ctx.fillText(fx.text, cx, cy);
    ctx.restore();
  }
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";

  if (state.player.dead) {
    ctx.fillStyle = "rgba(18, 8, 8, 0.72)";
    ctx.fillRect(0, 0, MAP_W * TILE_PX, MAP_H * TILE_PX);
    ctx.fillStyle = "#ff5252";
    ctx.font = "bold 24px monospace";
    ctx.textAlign = "center";
    ctx.fillText(
      lang === "pt" ? "VOCÊ MORREU" : "YOU DIED",
      (MAP_W * TILE_PX) / 2,
      (MAP_H * TILE_PX) / 2 - 6,
    );
    ctx.fillStyle = "#f5f5f5";
    ctx.font = "13px monospace";
    ctx.fillText(
      lang === "pt" ? 'Clique em "Reviver" ou diga "reviver"' : 'Tap "Respawn" or say "respawn"',
      (MAP_W * TILE_PX) / 2,
      (MAP_H * TILE_PX) / 2 + 18,
    );
    ctx.textAlign = "left";
  }

  return { flashes: nextFlashes, fxList: nextFx, combatFx: nextCombatFx };
}
