import { GATHER_NODES } from "../../game/player/gathering";
import { gather } from "./gather";
import { battleOf, fighting, lasts } from "../../game/battle/state";
import { aim } from "./battle";
import { openGroupChest } from "../../game/adventure/groupChest";
import { leaveInTime, openChest } from "../../game/adventure/crawl";
import { depthAt, npcAt, REGIONS, TILE_GRID, stairsAt } from "../../game/content/data";
import { getZoneAt, getZoneName, placeName } from "../../game/helpers";
import { DEPTH } from "../../game/combat/might";
import { playHealSfx, playSkillUpSfx, playStepSfx, playVictorySfx } from "../../game/audio/sfx";
import { takeAt } from "../../game/player/ground";
import { describe, thingAt } from "../../game/adventure/mysteries";
import type { Thing } from "../../game/content/mysteries";
import { blockedBy, canStepOn, pickUpAt } from "../../game/adventure/story";
import type { GameState, MapMonster, PlayerState } from "../../game/types";
import { webbedMessage } from "../shared";
import type { ActionContext, ActionOf } from "./context";

/** Walking, in and out of a fight, and what is met on the way. */
export function move(ctx: ActionContext, action: ActionOf<"move">): GameState {
  const { prev, curLang, queueSfx, addLog } = ctx;
  const { pushFx, exploreStepsRef } = ctx.app;

  if (lasts(battleOf(prev).curses.root, Date.now())) {
    const msg = webbedMessage(curLang);
    ctx.spoken = action.quiet ? "" : msg;
    return prev;
  }
  // Whoever takes a step decides where to go: nothing pulls the character towards its target any more.
  const battle = prev.battle && (prev.battle.chase || prev.battle.wanted || prev.battle.prey) ? { ...prev.battle, chase: undefined, wanted: undefined, byHand: Date.now() + 900 } : prev.battle;
  const inFight = fighting(prev);

  let cx = prev.player.x;
  let cy = prev.player.y;
  let moved = 0;
  let engaged: MapMonster | null = null;
  let hitWall = false;
  let barrier: string | null = null;
  let doorway: string | null = null;
  let beside: Thing | null = null;
  let walker = prev.player;
  const found: string[] = [];
  ctx.bumped = null;
  const dx = action.dir === "east" ? 1 : action.dir === "west" ? -1 : 0;
  const dy = action.dir === "south" ? 1 : action.dir === "north" ? -1 : 0;

  for (let i = 0; i < Math.min(action.steps, 18) && (i === 0 || !stairsAt(cx, cy)); i++) {
    const nx = cx + dx;
    const ny = cy + dy;
    if (!canStepOn(walker, nx, ny)) {
      hitWall = true;
      doorway = TILE_GRID[ny]?.[nx] === "chest" || (TILE_GRID[ny]?.[nx] === "crawl_door" && prev.player.run !== undefined) ? TILE_GRID[ny][nx] : null;
      ctx.bumped = npcAt(nx, ny)?.id ?? null;
      beside = thingAt(nx, ny);
      barrier = blockedBy(walker, nx, ny, curLang);
      break;
    }
    const mon = prev.monsters.find((m: MapMonster) => m.x === nx && m.y === ny);
    if (mon) {
      engaged = mon;
      break;
    }
    cx = nx;
    cy = ny;
    moved++;
    const picked = pickUpAt(walker, cx, cy, curLang);
    if (picked) {
      walker = picked.player;
      found.push(picked.line);
      pushFx(cx, cy, "+1", "#7be08a");
      queueSfx(playSkillUpSfx);
    }
    const loot = takeAt(walker, { x: cx, y: cy }, curLang, true);
    if (loot) {
      walker = loot.player;
      found.push(loot.message);
      if (loot.ok) queueSfx(playSkillUpSfx);
    }
  }

  const nextPlayer: PlayerState = {
    ...walker,
    x: cx,
    y: cy,
    facing: action.dir,
  };

  if (moved > 0) {
    queueSfx(playStepSfx);
  }
  if (TILE_GRID[cy][cx] === "fountain") {
    nextPlayer.hp = nextPlayer.maxHp;
    nextPlayer.mana = nextPlayer.maxMana;
    pushFx(cx, cy, "FULL HP/MP", "#2ecc71");
    queueSfx(playHealSfx);
  } else if (moved > 0) {
    exploreStepsRef.current += moved;
    while (exploreStepsRef.current >= 3) {
      exploreStepsRef.current -= 3;
      nextPlayer.hp = Math.min(nextPlayer.maxHp, nextPlayer.hp + 1);
      nextPlayer.mana = Math.min(nextPlayer.maxMana, nextPlayer.mana + 1);
    }
  }

  if (doorway) {
    const here = { ...prev, player: nextPlayer };
    const left = doorway === "chest" ? (here.player.run?.group ? openGroupChest(here, curLang) : openChest(here, curLang)) : leaveInTime(here, curLang);
    if (left?.ok) {
      ctx.spoken = left.message;
      queueSfx(doorway === "chest" ? () => playVictorySfx(false) : playStepSfx);
      return { ...left.state, logs: addLog(prev.logs, "loot", left.message), nextLogId: ctx.logId };
    }
  }

  const vein = hitWall && moved === 0 ? GATHER_NODES.find((node) => node.x === cx + dx && node.y === cy + dy) : undefined;
  if (vein && !inFight) return prev.player.dig?.node === vein.id ? prev : gather({ ...ctx, prev: { ...prev, player: nextPlayer } });

  if (beside && moved === 0) {
    const text = describe(walker, beside, curLang);
    ctx.spoken = text;
    return { ...prev, player: nextPlayer, logs: addLog(prev.logs, "narrator", text), nextLogId: ctx.logId };
  }

  const stairs = moved > 0 && !engaged ? stairsAt(cx, cy) : null;
  if (stairs) {
    const down = TILE_GRID[cy][cx] === "stairs_down";
    const depth = depthAt(stairs.x, stairs.y);
    const deeper = down && depth > 1 ? (curLang === "pt" ? ` Aqui os monstros são mais fortes, e dão +${Math.round((DEPTH[depth].pay - 1) * 100)}% de XP e ouro e +${Math.round((DEPTH[depth].luck - 1) * 100)}% de chance de itens.` : ` The monsters are stronger here, and give +${Math.round((DEPTH[depth].pay - 1) * 100)}% XP and gold and +${Math.round((DEPTH[depth].luck - 1) * 100)}% item chance.`) : "";
    const place = placeName(stairs.x, stairs.y, curLang);
    const text = [...found, curLang === "pt" ? `Você ${down ? "desceu" : "subiu"} as escadas. ${place}.${deeper}` : `You went ${down ? "down" : "up"} the stairs. ${place}.${deeper}`].join(" ");
    ctx.spoken = text;
    return { ...prev, player: { ...nextPlayer, x: stairs.x, y: stairs.y, facing: "south" }, logs: addLog(prev.logs, "narrator", text), nextLogId: ctx.logId };
  }

  const zone = getZoneAt(cx, cy);
  const zName = getZoneName(zone, curLang);
  let msg = "";

  // Walking into a monster points the weapon at it.
  if (engaged) return aim({ ...ctx, prev: { ...prev, player: nextPlayer, battle } }, engaged.uid);
  if (inFight) return { ...prev, player: nextPlayer, battle };

  if (barrier) {
    msg = barrier;
  } else if (moved === 0 && hitWall) {
    msg =
      curLang === "pt"
        ? "Caminho bloqueado por uma parede ou obstáculo."
        : "Blocked by a wall or obstacle.";
  } else if (hitWall) {
    msg =
      curLang === "pt"
        ? `Você andou ${moved} passo(s) para ${action.dir === "north" ? "o norte" : action.dir === "south" ? "o sul" : action.dir === "east" ? "o leste" : "o oeste"} (${zName}) e parou em um obstáculo.`
        : `Moved ${moved} step(s) ${action.dir} in ${zName} and stopped at an obstacle.`;
  } else {
    msg =
      curLang === "pt"
        ? `Você andou ${moved} passo(s) para ${action.dir === "north" ? "o norte" : action.dir === "south" ? "o sul" : action.dir === "east" ? "o leste" : "o oeste"} (${zName}).`
        : `Moved ${moved} step(s) ${action.dir} in ${zName}.`;
  }
  const crossed = zone !== getZoneAt(prev.player.x, prev.player.y);
  const screen = REGIONS.find((entry) => entry.id === zone);
  if (screen && crossed) {
    msg =
      curLang === "pt"
        ? `${screen.namePt}. Nível sugerido: ${screen.level}.`
        : `${screen.name}. Suggested level: ${screen.level}.`;
  }
  if (found.length > 0) {
    msg = found.join(" ");
    ctx.spoken = msg;
    return { ...prev, player: nextPlayer, logs: addLog(prev.logs, "loot", msg), nextLogId: ctx.logId };
  }
  if (ctx.bumped) return { ...prev, player: nextPlayer };
  if (action.quiet && !(screen && crossed)) return { ...prev, player: nextPlayer };
  ctx.spoken = msg;
  return {
    ...prev,
    player: nextPlayer,
    logs: addLog(prev.logs, "narrator", msg),
    nextLogId: ctx.logId,
  };
}
