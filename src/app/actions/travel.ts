import { atPeace } from "./battle";
import { fighting } from "../../game/battle/state";
import { answerRoll, fallenFor } from "../../game/adventure/groupChest";
import { applySharedXp } from "../../game/online/multiplayer";
import { reagentDrops } from "../../game/player/scribe";
import { gradeFor, openGrade } from "../../game/adventure/grades";
import { payOf, landOf } from "../../game/combat/might";
import { doorBeside, dungeonOf, enterCrawl, quitCrawl, sealCrawl } from "../../game/adventure/crawl";
import { INITIAL_SPAWNS, MONSTERS } from "../../game/content/data";
import { openPortal } from "../../game/adventure/portal";
import { castRecall } from "../../game/combat/escape";
import { POWER_WORDS } from "../../game/voice/powerWords";
import { playBlockedSfx, playHealSfx, playUiSfx } from "../../game/audio/sfx";
import type { GameState, MapMonster } from "../../game/types";
import type { ActionContext, ActionOf } from "./context";

/** Dungeons and the spell home. */
export function crawl(ctx: ActionContext, action: ActionOf<"crawl_enter" | "crawl_seal" | "crawl_quit">): GameState {
  const { prev, curLang, queueSfx, addLog } = ctx;

  const { picking } = prev.player;
  const keyId = action.type === "crawl_enter" ? action.keyId ?? (doorBeside(prev.player) ? undefined : picking) : undefined;
  const def = keyId ? dungeonOf(keyId) : doorBeside(prev.player);
  // A key used from the bag asks first how hard it should be, once there is a choice.
  if (action.type === "crawl_enter" && action.keyId && action.grade === undefined && picking !== action.keyId && def && !prev.player.run && !fighting(prev) && openGrade(prev.player, def.id, def.level) > 0) {
    ctx.spoken = curLang === "pt" ? `${def.names.pt}: escolha o grau e entre.` : `${def.names.en}: pick a grade and go in.`;
    queueSfx(playUiSfx);
    return { ...prev, player: { ...prev.player, picking: action.keyId }, logs: addLog(prev.logs, "system", ctx.spoken), nextLogId: ctx.logId };
  }
  const grade = action.type === "crawl_enter" ? action.grade ?? (def ? gradeFor(prev.player, def.id, def.level) : 0) : 0;
  const result = action.type === "crawl_enter" ? enterCrawl(prev, curLang, Date.now(), Math.random().toString(36).slice(2, 8), ctx.app.openDoorRef.current, keyId, grade) : action.type === "crawl_seal" ? sealCrawl(prev, curLang) : quitCrawl(prev, curLang);
  if (!result.message) return prev;
  ctx.spoken = result.message;
  queueSfx(result.ok ? playUiSfx : playBlockedSfx);
  // Whoever is through the door leaves the chase outside.
  const state = result.ok && action.type !== "crawl_seal" ? atPeace(result.state) : result.state;
  return { ...state, logs: addLog(prev.logs, result.ok ? "narrator" : "blocked", result.message), nextLogId: ctx.logId };
}

export function recall(ctx: ActionContext): GameState {
  const { prev, curLang, queueSfx, addLog } = ctx;
  const { pushFx, pushFlash } = ctx.app;

  const result = castRecall(prev.player, fighting(prev), Date.now(), curLang);
  ctx.spoken = result.message;
  queueSfx(result.ok ? playHealSfx : playBlockedSfx);
  if (result.ok) {
    pushFx(result.player.x, result.player.y, POWER_WORDS.recall, "#9fd0ff");
    pushFlash(result.player.x, result.player.y, "#9fd0ff");
  }
  const runId = prev.player.run?.group;
  const friends = runId !== undefined && Object.values(ctx.app.peersRef.current).some((peer) => peer.run === runId);
  // Still where the spell was cast, so the portal knows the way back.
  const out = result.ok ? openPortal({ ...prev, player: { ...result.player, x: prev.player.x, y: prev.player.y } }, friends) : prev;
  const waits = out.player.paused !== undefined;
  const lost = !result.ok || !out.player.progress.portal ? ""
    : curLang === "pt"
      ? ` Um portal ficou aberto na cidade por 10 minutos${waits ? ": a masmorra espera por você" : prev.player.run ? ", até a porta da masmorra. A chave e o baú ficaram com o grupo" : ""}.`
      : ` A portal stays open in the city for 10 minutes${waits ? ": the dungeon waits for you" : prev.player.run ? ", to the dungeon door. The key and the chest stay with the group" : ""}.`;
  ctx.spoken = result.message + lost;
  const { x, y, facing } = result.player;
  return { ...out, player: { ...out.player, x, y, facing }, logs: addLog(prev.logs, result.ok ? "narrator" : "blocked", result.message + lost), nextLogId: ctx.logId };
}

/** Somebody else of the group struck the last blow: the same experience and the same loot in the chest. */
export function friendStruck(ctx: ActionContext, action: ActionOf<"crawl_fallen">): GameState {
  const { prev, curLang } = ctx;
  const monster = prev.monsters.find((entry) => entry.uid === action.uid);
  if (!monster || !prev.player.run?.group) return prev;
  const tpl = MONSTERS[monster.templateId];
  const xp = Math.round(tpl.xp * payOf(monster) * landOf(monster).pay);
  const shared = applySharedXp(prev.player, xp);
  const reagents = reagentDrops(shared.player, monster.templateId, curLang);
  const fallen = fallenFor(reagents.player, monster, curLang);
  if (shared.leveledUp) ctx.app.presentLevelUp(fallen.player, shared.fromLevel, shared.toLevel, curLang);
  const text = [curLang === "pt" ? `${tpl.namePt} caiu! +${xp} XP.` : `${tpl.name} is down! +${xp} XP.`, ...fallen.lines, ...reagents.lines].join(" ");
  ctx.spoken = text;
  const mine = prev.activeMonsterUid === monster.uid;
  return {
    ...prev,
    player: fallen.player,
    monsters: prev.monsters.filter((entry) => entry.uid !== monster.uid),
    ...(mine ? { activeMonsterUid: null } : {}),
    logs: ctx.addLog(prev.logs, "loot", text),
    nextLogId: ctx.logId,
  };
}

/** A friend of the party struck the last blow outside a dungeon: the kill, the loot and the experience are this player's too. */
export function packFell(ctx: ActionContext, action: ActionOf<"pack_fallen">): GameState {
  const { prev, curLang } = ctx;
  // Already gone from this screen, its part is still owed: it is known by the place it was born in.
  const born = INITIAL_SPAWNS.find((spawn) => spawn.uid === action.uid);
  const monster: MapMonster | undefined = prev.monsters.find((entry) => entry.uid === action.uid) ?? (born && { uid: born.uid, templateId: born.templateId, x: born.x, y: born.y, hp: 0, maxHp: 1, ...(action.rare ? { rare: true } : {}) });
  if (!monster || prev.player.dead) return prev;
  const victory = ctx.app.handleVictory(prev.player, monster, prev.monsters, prev.quests, curLang, action.share);
  if (victory.leveledUp) ctx.app.presentLevelUp(victory.player, victory.fromLevel, victory.toLevel, curLang);
  ctx.spoken = victory.lootLines.join(" ");
  const mine = prev.activeMonsterUid === monster.uid;
  if (mine) ctx.app.clearCombatTimers();
  return {
    ...prev,
    player: victory.player,
    monsters: victory.monsters,
    quests: victory.quests,
    ...(mine ? { activeMonsterUid: null } : {}),
    logs: victory.lootLines.reduce((logs, line) => ctx.addLog(logs, "loot", line), prev.logs),
    nextLogId: ctx.logId,
  };
}

/** Wanting or passing on an item of the group's chest. */
export function roll(ctx: ActionContext, action: ActionOf<"roll">): GameState {
  const { prev, curLang } = ctx;
  const answer = answerRoll(prev.player, action.want, curLang, action.index, action.all);
  ctx.spoken = answer.message;
  return { ...prev, player: answer.player, logs: ctx.addLog(prev.logs, "system", answer.message), nextLogId: ctx.logId };
}
