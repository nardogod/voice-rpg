import { openGroupChest } from "../../game/adventure/groupChest";
import { callPack } from "./pack";
import { canSpendAction, spendAction, startCombatTurn } from "../../game/combat/combat";
import { leaveInTime, openChest } from "../../game/adventure/crawl";
import { MAP_H, MAP_W, MONSTERS, npcAt, REGIONS, TILE_GRID, stairsAt } from "../../game/content/data";
import { getZoneAt, getZoneName, isWalkable } from "../../game/helpers";
import { playBlockedSfx, playHealSfx, playSkillUpSfx, playStepSfx, playVictorySfx } from "../../game/audio/sfx";
import { takeAt } from "../../game/player/ground";
import { describe, thingAt } from "../../game/adventure/mysteries";
import type { Thing } from "../../game/content/mysteries";
import { blockedBy, canStepOn, pickUpAt } from "../../game/adventure/story";
import type { GameState, MapMonster, PlayerState } from "../../game/types";
import { effectsAtStart } from "../../game/combat/vocations";
import { webbedMessage } from "../shared";
import type { ActionContext, ActionOf } from "./context";

/** Walking, in and out of a fight, and what is met on the way. */
export function move(ctx: ActionContext, action: ActionOf<"move">): GameState {
  const { activeMonster, prev, curLang, queueSfx, addLog } = ctx;
  const { scheduleCounterattack, pushFx, exploreStepsRef } = ctx.app;

  if (activeMonster) {
    const turn = prev.combatTurn ?? startCombatTurn(false, prev.player);
    if (prev.effects.webTicks > 0) {
      const msg = webbedMessage(curLang);
      ctx.spoken = msg;
      queueSfx(playBlockedSfx);
      return { ...prev, logs: addLog(prev.logs, "blocked", msg), nextLogId: ctx.logId };
    }
    const gate = canSpendAction(turn, "walk");
    if (!gate.ok) {
      const msg =
        curLang === "pt"
          ? gate.reason === "waiting"
            ? "Aguarde o contra-ataque do monstro."
            : "REGRA BLOQUEADA: Você já andou neste turno."
          : gate.reason === "waiting"
            ? "Wait for the monster counterattack."
            : "RULE BLOCKED: You already walked this turn.";
      ctx.spoken = msg;
      queueSfx(playBlockedSfx);
      return { ...prev, logs: addLog(prev.logs, "blocked", msg), nextLogId: ctx.logId };
    }
    const dx = action.dir === "east" ? 1 : action.dir === "west" ? -1 : 0;
    const dy = action.dir === "south" ? 1 : action.dir === "north" ? -1 : 0;
    const nx = prev.player.x + dx;
    const ny = prev.player.y + dy;
    if (
      nx < 0 ||
      nx >= MAP_W ||
      ny < 0 ||
      ny >= MAP_H ||
      !isWalkable(TILE_GRID[ny][nx]) ||
      prev.monsters.some((m: MapMonster) => m.x === nx && m.y === ny)
    ) {
      const msg =
        curLang === "pt"
          ? "Caminho bloqueado por uma parede ou obstáculo."
          : "Blocked by a wall or obstacle.";
      ctx.spoken = msg;
      queueSfx(playBlockedSfx);
      return { ...prev, logs: addLog(prev.logs, "blocked", msg), nextLogId: ctx.logId };
    }
    const nextTurn = spendAction(turn, "walk");
    queueSfx(playStepSfx);
    if (nextTurn.waitingCounter) scheduleCounterattack(activeMonster.uid, curLang);
    const msg =
      curLang === "pt"
        ? `Você andou 1 SQM em combate. Ações restantes: ${nextTurn.actionsLeft}.`
        : `You walked 1 SQM in combat. Actions left: ${nextTurn.actionsLeft}.`;
    ctx.spoken = msg;
    return {
      ...prev,
      player: { ...prev.player, x: nx, y: ny, facing: action.dir },
      combatTurn: nextTurn,
      logs: addLog(prev.logs, "combat", msg),
      nextLogId: ctx.logId,
    };
  }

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
    const adj = prev.monsters.find(
      (m: MapMonster) => Math.abs(m.x - cx) + Math.abs(m.y - cy) === 1,
    );
    if (adj) {
      engaged = adj;
      break;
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

  if (beside && moved === 0) {
    const text = describe(walker, beside, curLang);
    ctx.spoken = text;
    return { ...prev, player: nextPlayer, logs: addLog(prev.logs, "narrator", text), nextLogId: ctx.logId };
  }

  const stairs = moved > 0 && !engaged ? stairsAt(cx, cy) : null;
  if (stairs) {
    const down = TILE_GRID[cy][cx] === "stairs_down";
    const place = getZoneName(getZoneAt(stairs.x, stairs.y), curLang);
    const text = [...found, curLang === "pt" ? `Você ${down ? "desceu" : "subiu"} as escadas. ${place}.` : `You went ${down ? "down" : "up"} the stairs. ${place}.`].join(" ");
    ctx.spoken = text;
    return { ...prev, player: { ...nextPlayer, x: stairs.x, y: stairs.y, facing: "south" }, logs: addLog(prev.logs, "narrator", text), nextLogId: ctx.logId };
  }

  const zone = getZoneAt(cx, cy);
  const zName = getZoneName(zone, curLang);
  let msg = "";

  if (engaged) {
    const { monsters, foe, note } = callPack(ctx, prev.monsters, engaged);
    const tpl = MONSTERS[engaged.templateId];
    const mName = curLang === "pt" ? tpl.namePt : tpl.name;
    const stepNotePt = moved > 0 ? `Após ${moved} passo(s), você ` : "Você ";
    const stepNoteEn = moved > 0 ? `After ${moved} step(s), a ` : "Encounter! A ";
    msg =
      curLang === "pt"
        ? `${stepNotePt}entrou em combate com ${mName}, nível ${tpl.level} (HP ${foe.hp}/${foe.maxHp}) em ${zName}!${note}`
        : `${stepNoteEn}level ${tpl.level} ${mName} (HP ${foe.hp}/${foe.maxHp}) blocks your path in ${zName}!${note}`;
    if (found.length > 0) msg = `${found.join(" ")} ${msg}`;
    ctx.spoken = msg;
    return {
      ...prev,
      player: nextPlayer,
      monsters,
      activeMonsterUid: engaged.uid,
      combatTurn: startCombatTurn(false, prev.player),
      effects: effectsAtStart(prev.effects),
      logs: addLog(prev.logs, "combat", msg),
      nextLogId: ctx.logId,
    };
  }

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
