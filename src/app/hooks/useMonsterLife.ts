import { addPiece } from "../../game/adventure/explore";
import { useCallback } from "react";
import { RARE, RARE_SPAWN, canBeRare, fullHealth, luckOf, payOf, rally } from "../../game/combat/might";
import { tryAddGold, tryAddItem } from "../../game/player/capacity";
import { MAX_LEVEL } from "../../game/content/config";
import { addThreat } from "../../game/adventure/groupLoot";
import { groupDrops, isCrawlMonster, recordCrawlKill } from "../../game/adventure/crawl";
import { INITIAL_SPAWNS, ITEMS, MONSTERS, TILE_GRID } from "../../game/content/data";
import { statsForLevel } from "../../game/player/death";
import { insight } from "../../game/adventure/mysteries";
import { rollDrops } from "../../game/content/drops";
import { putOnGround } from "../../game/player/ground";
import { isWalkable, randInt, inSight } from "../../game/helpers";
import type { RemotePeer } from "../../game/online/multiplayer";
import { nearbyPartyCount, partyXpWithBonus } from "../../game/online/party";
import { skin } from "../../game/player/gathering";
import { trophyFrom } from "../../game/content/trophies";
import { dustFrom } from "../../game/combat/paths";
import { lessonText } from "../../game/player/mastery";
import { MATERIALS, recordKill, studiedLuck } from "../../game/player/progress";
import { formatLevelUpSummary, levelUpDelta } from "../../game/combat/stats";
import type { GameState, ItemDef, Lang, MapMonster, MaterialId, PlayerState, QuestState, Haul } from "../../game/types";
import type { State } from "./useGameState";
import type { Feedback } from "./useFeedback";

/** A cleared place stays quiet for a while. */
const RESPAWN_MS = 90_000;
/** What happens when a monster falls, and how it comes back. */
export function useMonsterLife(app: State & Feedback) {
  const {
    partyRef, playerIdRef, threatRef, peersRef, counterTimerRef, monsterActionTimerRef, respawnTimersRef, gameRef, setGame,
    contributorsRef, creditedKillsRef, pushFx, publishMmo, nextPacketId,
  } = app;

  const handleVictory = (
    player: PlayerState,
    monster: MapMonster,
    monsters: MapMonster[],
    quests: QuestState[],
    curLang: Lang,
    /** Struck down by a friend of the party: the same prize, and the friend brings it back. */
    byFriend = false,
  ): {
    player: PlayerState;
    monsters: MapMonster[];
    quests: QuestState[];
    lootLines: string[];
    leveledUp: boolean;
    fromLevel: number;
    toLevel: number;
  } => {
    const tpl = MONSTERS[monster.templateId];
    // In a group everybody works out the same loot, whoever strikes last.
    const shared = player.run?.group ? groupDrops(monster) : null;
    const goldGain = shared ? shared.gold : randInt(tpl.minGold, tpl.maxGold) * payOf(monster);
    const startLevel = player.level;
    const partyMembers = partyRef.current.memberIds
      .filter((id) => id !== playerIdRef.current)
      .map((id) => peersRef.current[id])
      .filter((peer): peer is RemotePeer => Boolean(peer));
    const partyCount = nearbyPartyCount(
      { id: playerIdRef.current, x: player.x, y: player.y },
      partyMembers,
      monster,
    );
    const xpGain = partyXpWithBonus(tpl.xp * payOf(monster), partyRef.current.memberIds.length >= 2 ? Math.max(partyCount, 2) : partyCount);
    const before = player.progress.materials;
    const journey = recordKill(player, tpl.id, curLang, !player.run, monster.rare ? RARE.kills : 1);
    player = journey.player;
    let nextXp = player.xp + xpGain + journey.xp;
    let nextLevel = player.level;
    let nextXpCap = player.nextXp;
    let nextMaxHp = player.maxHp;
    let nextMaxMana = player.maxMana;
    let nextHp = player.hp;
    let nextMana = player.mana;
    /** In a dungeon the loot waits in the chest. */
    const inRun = player.run !== undefined;
    const forChest: ItemDef[] = shared ? [...shared.items] : [];
    let nextGoldGain = (inRun ? 0 : goldGain) + journey.gold;
    let nextInv = [...player.inventory];
    const lootLines: string[] = [];

    const mName = curLang === "pt" ? tpl.namePt : tpl.name;
    lootLines.push(
      curLang === "pt"
        ? `${mName} derrotado! +${xpGain} XP${inRun ? `, +${goldGain} ouro` : ""}.`
        : `${mName} defeated! +${xpGain} XP${inRun ? `, +${goldGain} gold` : ""}.`,
    );

    const taught = lessonText(player, tpl.xp, curLang);
    if (taught) lootLines.push(`${curLang === "pt" ? "Maestria" : "Mastery"}: ${taught}.`);

    // A rare one always leaves the best it has.
    const best = monster.rare ? [...tpl.drops].sort((a, b) => a.chance - b.chance)[0] : undefined;
    const luck = luckOf(monster) * studiedLuck(player, tpl.id) * insight(player);
    const haul: Haul["items"] = [];
    for (const { itemId, qty, chance } of shared ? [] : rollDrops(tpl.id, luck, Math.random, best)) {
      const item = ITEMS[itemId];
      if (inRun) {
        for (let i = 0; i < qty; i += 1) forChest.push(item);
        continue;
      }
      const loot = player.progress.autoLoot ? tryAddItem({ ...player, inventory: nextInv }, item, qty, curLang) : { player: { inventory: nextInv }, taken: 0 };
      nextInv = loot.player.inventory;
      if (loot.taken > 0) haul.push({ itemId, qty: loot.taken, chance, inBag: true });
      if (loot.taken === qty) continue;
      // Struck down by a friend on the next screen, it still falls where this player can reach it.
      player = putOnGround(player, itemId, qty - loot.taken, inSight(monster.x, monster.y, player.x, player.y) ? monster : player);
      haul.push({ itemId, qty: qty - loot.taken, chance, inBag: false });
    }
    // Materials are told together with the rest of the loot, below.
    lootLines.push(...journey.lines.filter((line) => !line.startsWith("+")));
    const skinned = skin(player, tpl.id, curLang);
    player = skinned.player;
    const extras: [MaterialId, number][] = [...(skinned.got ? [skinned.got] : []), ...dustFrom(tpl.level, tpl.boss), ...trophyFrom(tpl.id, tpl.boss || monster.rare)];
    lootLines.push(...skinned.lines);
    if (extras.length > 0) {
      const materials = { ...player.progress.materials };
      for (const [id, qty] of extras) {
        materials[id] = (materials[id] ?? 0) + qty;
      }
      player = { ...player, progress: { ...player.progress, materials } };
    }
    // Now and then somebody carried a piece of an old map.
    if (!inRun && Math.random() < (tpl.boss || monster.rare ? 0.5 : 0.03)) {
      const piece = addPiece(player, Math.random, curLang);
      player = piece.player;
      lootLines.push(piece.line);
    }
    const gained = (Object.entries(player.progress.materials) as [MaterialId, number][]).map(([id, qty]): [MaterialId, number] => [id, qty - (before[id] ?? 0)]).filter(([, qty]) => qty > 0);
    const got = [
      ...(inRun ? [] : [curLang === "pt" ? `${goldGain} de ouro` : `${goldGain} gold`]),
      ...gained.map(([id, qty]) => `${qty} ${curLang === "pt" ? MATERIALS[id].namePt : MATERIALS[id].name}`),
      ...haul.map(({ itemId, qty, inBag }) => `${qty > 1 ? `${qty} ` : ""}${curLang === "pt" ? ITEMS[itemId].namePt : ITEMS[itemId].name}${inBag ? "" : curLang === "pt" ? " (no chão)" : " (on the ground)"}`),
    ];
    if (got.length > 0) lootLines.push(curLang === "pt" ? `Loot de ${mName}: ${got.join(", ")}.` : `Loot of ${mName}: ${got.join(", ")}.`);
    if (!inRun) player = { ...player, haul: { templateId: tpl.id, rare: monster.rare === true, gold: goldGain, materials: gained, items: haul, x: player.x, y: player.y } };
    if (inRun) {
      const counted = recordCrawlKill(player, monster, goldGain, forChest, curLang);
      player = counted.player;
      lootLines.push(...counted.lines);
    }

    const nextQuests = quests.map((q: QuestState) => {
      if (q.completed || !q.targetIds.includes(tpl.id)) return q;
      const np = q.progress + 1;
      if (np >= q.required) {
        nextGoldGain += q.rewardGold;
        nextXp += q.rewardXp;
        lootLines.push(
          curLang === "pt"
            ? `Missão concluída: ${q.titlePt} (+${q.rewardGold}g, +${q.rewardXp} XP)!`
            : `Quest complete: ${q.title} (+${q.rewardGold}g, +${q.rewardXp} XP)!`,
        );
        return { ...q, progress: np, completed: true };
      }
      return { ...q, progress: np };
    });

    while (nextXp >= nextXpCap && nextLevel < MAX_LEVEL) {
      nextXp -= nextXpCap;
      nextLevel += 1;
      const pools = statsForLevel({ ...player, level: nextLevel }, nextLevel);
      nextXpCap = pools.nextXp;
      nextMaxHp = pools.maxHp;
      nextMaxMana = pools.maxMana;
      nextHp = Math.min(nextMaxHp, nextHp + Math.ceil(nextMaxHp * 0.5));
      nextMana = Math.min(nextMaxMana, nextMana + Math.ceil(nextMaxMana * 0.5));
      lootLines.push(formatLevelUpSummary(levelUpDelta(player, nextLevel - 1, nextLevel), curLang));
    }

    nextHp = Math.min(nextMaxHp, nextHp + 4);
    nextMana = Math.min(nextMaxMana, nextMana + 4);

    const origSpawn = INITIAL_SPAWNS.find(
      (s) => monster.uid === s.uid || monster.uid.startsWith(`${s.uid}_`),
    );
    const nextMonsters = monsters.filter((m: MapMonster) => m.uid !== monster.uid);
    pushFx(
      monster.x,
      monster.y,
      curLang === "pt" ? `VITÓRIA! +${xpGain}XP +${goldGain}G` : `VICTORY! +${xpGain}XP +${goldGain}G`,
      "#fbbf24",
    );
    if (origSpawn && !byFriend) {
      scheduleMonsterRespawn(origSpawn, tpl.boss ? 300_000 : RESPAWN_MS + Math.random() * 45_000);
    }

    const goldLoot = tryAddGold({ ...player, inventory: nextInv, level: nextLevel }, nextGoldGain, curLang);
    if (goldLoot.note) lootLines.push(goldLoot.note);
    const paidPlayer = goldLoot.player;

    return {
      player: {
        ...paidPlayer,
        level: nextLevel,
        xp: nextLevel >= MAX_LEVEL ? Math.min(nextXp, nextXpCap) : nextXp,
        nextXp: nextXpCap,
        hp: nextHp,
        maxHp: nextMaxHp,
        mana: nextMana,
        maxMana: nextMaxMana,
      },
      monsters: nextMonsters,
      quests: nextQuests,
      lootLines,
      leveledUp: nextLevel > startLevel,
      fromLevel: startLevel,
      toLevel: nextLevel,
    };
  };

  const clearCombatTimers = () => {
    if (counterTimerRef.current !== null) {
      window.clearTimeout(counterTimerRef.current);
      counterTimerRef.current = null;
    }
    if (monsterActionTimerRef.current !== null) {
      window.clearTimeout(monsterActionTimerRef.current);
      monsterActionTimerRef.current = null;
    }
  };

  const scheduleMonsterRespawn = (
    spawn: { uid: string; templateId: string; x: number; y: number },
    delayMs = RESPAWN_MS,
  ) => {
    const timerId = window.setTimeout(() => {
      respawnTimersRef.current = respawnTimersRef.current.filter((id) => id !== timerId);
      const state = gameRef.current;
      const dist = Math.abs(state.player.x - spawn.x) + Math.abs(state.player.y - spawn.y);
      const occupied = state.monsters.some((monster) => monster.x === spawn.x && monster.y === spawn.y);
      if (dist < 3 || occupied || !isWalkable(TILE_GRID[spawn.y][spawn.x])) {
        scheduleMonsterRespawn(spawn, 4000);
        return;
      }
      const rare = canBeRare(spawn.templateId) && Math.random() < RARE_SPAWN;
      const maxHp = fullHealth({ templateId: spawn.templateId, rare });
      setGame((prev: GameState) => {
        if (prev.monsters.some((monster) => monster.uid === spawn.uid || (monster.x === spawn.x && monster.y === spawn.y))) {
          gameRef.current = prev;
          return prev;
        }
        const next: GameState = {
          ...prev,
          monsters: [
            ...prev.monsters,
            {
              uid: spawn.uid,
              templateId: spawn.templateId,
              x: spawn.x,
              y: spawn.y,
              hp: maxHp,
              maxHp,
              ...(rare ? { rare } : {}),
            },
          ],
        };
        gameRef.current = next;
        publishMmo({
          type: "monster_respawn",
          packetId: nextPacketId(),
          id: nextPacketId(),
          uid: spawn.uid,
          templateId: spawn.templateId,
          x: spawn.x,
          y: spawn.y,
          hp: maxHp,
          maxHp,
          ...(rare ? { rare } : {}),
          updatedAt: Date.now(),
        });
        return next;
      });
    }, delayMs);
    respawnTimersRef.current.push(timerId);
  };

  /** Tells the room about damage and kills since `monstersBefore`, whatever caused them. */
  const publishMonsterChanges = useCallback(
    (monstersBefore: MapMonster[]) => {
      const afterMonsters = gameRef.current.monsters;
      const now = new Map(afterMonsters.map((monster) => [monster.uid, monster]));
      for (const before of monstersBefore) {
        if (now.get(before.uid) === before) continue;
        // A dungeon belongs to whoever is in it.
        if (isCrawlMonster(before.uid) && !gameRef.current.player.run?.group) continue;
        const after = now.get(before.uid);
        if (!after && creditedKillsRef.current.delete(`pack:${before.uid}`)) continue;
        if (!after && creditedKillsRef.current.has(`crawl:${before.uid}`)) continue;
        if (!after) {
          const contributors = [...(contributorsRef.current[before.uid] ?? []), playerIdRef.current];
          contributorsRef.current[before.uid] = new Set(contributors);
          const killId = nextPacketId();
          creditedKillsRef.current.add(killId);
          publishMmo({
            type: "monster_kill",
            packetId: killId,
            id: killId,
            killerId: playerIdRef.current,
            uid: before.uid,
            contributors,
            xp: MONSTERS[before.templateId]?.xp ?? 0,
            x: before.x,
            y: before.y,
            updatedAt: Date.now(),
          });
          delete contributorsRef.current[before.uid];
          continue;
        }
        const grew = (after.pack ?? 1) > (before.pack ?? 1);
        if (after.hp < before.hp || grew) {
          const damage = Math.max(0, (grew ? rally(before, after.pack!).hp : before.hp) - after.hp);
          if (isCrawlMonster(before.uid)) threatRef.current = addThreat(threatRef.current, before.uid, playerIdRef.current, damage, gameRef.current.player.branch);
          const bucket = contributorsRef.current[before.uid] ?? new Set<string>();
          bucket.add(playerIdRef.current);
          contributorsRef.current[before.uid] = bucket;
          publishMmo({
            type: "monster_hit",
            packetId: nextPacketId(),
            id: nextPacketId(),
            attackerId: playerIdRef.current,
            uid: before.uid,
            damage,
            hp: after.hp,
            pack: after.pack ?? 1,
            x: after.x,
            y: after.y,
            updatedAt: Date.now(),
          });
        }
      }
    },
    [nextPacketId, publishMmo],
  );

  return {
    handleVictory,
    publishMonsterChanges,
    clearCombatTimers,
  };
}

export type MonsterLife = ReturnType<typeof useMonsterLife>;
