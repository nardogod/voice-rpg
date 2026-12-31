import { callingLevel, trailName, trainCalling } from "../../game/player/calling";
import { nightPay } from "../../game/player/night";
import { WORLD_LORDS } from "../../game/content/depths";
import { isCaveLord } from "../../game/content/caveLords";
import { celebrate, champions, surpriseOf, worthOf } from "../../game/battle/wonders";
import { spendRest } from "../../game/player/daily";
import { reagentDrops } from "../../game/player/scribe";
import { noteKill } from "../../game/player/ledger";
import { leaveCarcass, underSkin } from "../../game/player/carcass";
import { addPiece } from "../../game/adventure/explore";
import { useCallback } from "react";
import { RARE, canBeRare, luckOf, payOf, landOf } from "../../game/combat/might";
import { tryAddGold, tryAddItem } from "../../game/player/capacity";
import { MAX_LEVEL } from "../../game/content/config";
import { addThreat } from "../../game/adventure/groupLoot";
import { groupDrops, isCrawlMonster, recordCrawlKill } from "../../game/adventure/crawl";
import { INITIAL_SPAWNS, ITEMS, MONSTERS } from "../../game/content/data";
import { statsForLevel } from "../../game/player/death";
import { insight } from "../../game/adventure/mysteries";
import { rollDrops } from "../../game/content/drops";
import { putOnGround } from "../../game/player/ground";
import { randInt, inSight } from "../../game/helpers";
import { newsOf, type MonsterKillPacket, type RemotePeer } from "../../game/online/multiplayer";
import { chebyshev } from "../../game/combat/combat";
import { SPOILS_RADIUS, divide, honest, type Pool } from "../../game/online/spoils";
import { nearbyPartyCount, partyXpWithBonus } from "../../game/online/party";
import { hasHide } from "../../game/player/gathering";
import { trophyFrom } from "../../game/content/trophies";
import { dustFrom } from "../../game/combat/paths";
import { lessonText } from "../../game/player/mastery";
import { MATERIALS, MATERIAL_CHANCE, MATERIAL_DROPS, recordKill, studiedLuck } from "../../game/player/progress";
import { formatLevelUpSummary, levelUpDelta } from "../../game/combat/stats";
import type { ItemDef, Lang, MapMonster, MaterialId, PlayerState, QuestState, Haul } from "../../game/types";
import type { State } from "./useGameState";
import type { Feedback } from "./useFeedback";
import type { SharedWorld } from "./useSharedWorld";

/** A cleared place stays quiet for a while. */
const RESPAWN_MS = 90_000;
/** What happens when a monster falls, and how it comes back. */
export function useMonsterLife(app: State & Feedback & SharedWorld) {
  const {
    partyRef, playerIdRef, threatRef, peersRef, counterTimerRef, monsterActionTimerRef, gameRef, goneRef, spoilsRef, turnsRef, killsRef, blowsRef, bury,
    contributorsRef, creditedKillsRef, toldRef, felledRef, pushFx, publishMmo, nextPacketId,
  } = app;

  const handleVictory = (
    player: PlayerState,
    monster: MapMonster,
    monsters: MapMonster[],
    quests: QuestState[],
    curLang: Lang,
    /** Struck down by a friend of the party: the experience is the same, and of what it left this is the part of this player. */
    byFriend?: Pool,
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
    const xpGain = partyXpWithBonus(tpl.xp * payOf(monster) * landOf(monster).pay * nightPay(player, Date.now()), partyRef.current.memberIds.length >= 2 ? Math.max(partyCount, 2) : partyCount);
    const before = player.progress.materials;
    const luck = luckOf(monster) * studiedLuck(player, tpl.id) * insight(player);
    // The hide is not loot: the body stays, and whoever puts the knife to it first has it.
    if (!player.run) player = leaveCarcass(player, monster);
    let mine: Pool;
    let split = "";
    if (byFriend) mine = honest(byFriend, tpl.id, payOf(monster) * landOf(monster).pay);
    else {
      const stuff = MATERIAL_DROPS[tpl.id];
      const materials = [...(player.run || !stuff || underSkin(tpl.id) || (!tpl.boss && !monster.rare && Math.random() >= MATERIAL_CHANCE) ? [] : [stuff]), ...dustFrom(tpl.level, tpl.boss), ...trophyFrom(tpl.id, tpl.boss || monster.rare)] as [MaterialId, number][];
      mine = { gold: shared ? shared.gold : randInt(tpl.minGold, tpl.maxGold) * payOf(monster) * landOf(monster).pay, items: shared ? [] : rollDrops(tpl.id, luck, Math.random), materials };
      // Everybody of the party who stood by or struck it has a part. Nothing is there twice.
      const sharers = player.run ? [] : partyMembers.filter((peer) => peer.hp > 0 && !peer.afk && (chebyshev(peer.x, peer.y, monster.x, monster.y) <= SPOILS_RADIUS || contributorsRef.current[monster.uid]?.has(peer.id)));
      if (sharers.length > 0) {
        const { shares, turns } = divide(mine, [playerIdRef.current, ...sharers.map((peer) => peer.id)], turnsRef.current);
        turnsRef.current = turns;
        spoilsRef.current.set(monster.uid, { shares, turns });
        mine = shares[playerIdRef.current];
        const name = (id: string) => ITEMS[id][curLang === "pt" ? "namePt" : "name"];
        split = sharers.map((peer) => `${peer.name}: ${[`${shares[peer.id].gold} ${curLang === "pt" ? "de ouro" : "gold"}`, ...shares[peer.id].items.map(({ itemId, qty }) => `${qty > 1 ? `${qty} ` : ""}${name(itemId)}`)].join(", ")}`).join(" · ");
      }
    }
    if (!byFriend && !player.run) {
      const surprise = surpriseOf(player, tpl.id, Math.random);
      if (surprise) mine = { ...mine, items: [...mine.items, surprise] };
    }
    const goldGain = Math.round(mine.gold);
    const journey = recordKill(player, tpl.id, curLang, false, monster.rare ? RARE.kills : 1);
    player = journey.player;
    const rest = spendRest(player, xpGain);
    player = rest.player;
    let nextXp = player.xp + xpGain + rest.bonus + journey.xp;
    const masteryBefore = callingLevel(player);
    player = trainCalling(player, xpGain + rest.bonus + journey.xp);
    noteKill(xpGain + rest.bonus + journey.xp, goldGain + journey.gold);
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

    if (rest.bonus > 0) lootLines.push(curLang === "pt" ? `Descansado: +${rest.bonus} XP.` : `Rested: +${rest.bonus} XP.`);

    const taught = lessonText(player, tpl.xp, curLang);
    if (callingLevel(player) > masteryBefore) lootLines.push(curLang === "pt" ? `Maestria em ${trailName(player, "pt")}: nível ${callingLevel(player)}!` : `Mastery in ${trailName(player, "en")}: level ${callingLevel(player)}!`);
    if (taught) lootLines.push(`${curLang === "pt" ? "Maestria" : "Mastery"}: ${taught}.`);

    const reagents = reagentDrops(player, tpl.id, curLang);
    player = reagents.player;
    lootLines.push(...reagents.lines);
    const haul: Haul["items"] = [];
    for (const { itemId, qty, chance } of mine.items) {
      const item = ITEMS[itemId];
      if (inRun) {
        for (let i = 0; i < qty; i += 1) forChest.push(item);
        continue;
      }
      const worth = worthOf(itemId, chance, tpl.boss);
      if (worth) celebrate(itemId, inSight(monster.x, monster.y, player.x, player.y) ? monster : player, worth === "great");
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
    const extras = mine.materials;
    if (!player.run && hasHide(tpl.id) && !player.progress.trades?.skinning) lootLines.push(curLang === "pt" ? "O corpo do animal ficou no chão. Chegue perto e aperte Espaço para esfolar." : "The body of the animal lies on the ground. Come close and press Space to skin it.");
    if (extras.length > 0) {
      const materials = { ...player.progress.materials };
      for (const [id, qty] of extras) {
        materials[id] = (materials[id] ?? 0) + qty;
      }
      player = { ...player, progress: { ...player.progress, materials } };
    }
    // Now and then somebody carried a piece of an old map.
    if (!inRun && Math.random() < (tpl.boss || monster.rare ? 0.5 : 0.03) / (byFriend || split ? 2 : 1)) {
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
    if (split) lootLines.push(`${curLang === "pt" ? "Dividido" : "Shared"} · ${split}.`);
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
      const lord = WORLD_LORDS.find(({ uid }) => uid === origSpawn.uid);
      if (lord) {
        bury(origSpawn.uid, lord.hours * 3_600_000);
        lootLines.push(curLang === "pt" ? `${mName} dorme de novo. O mapa mostra quando volta: daqui a ${lord.hours} horas.` : `${mName} sleeps again. The map shows when it comes back: in ${lord.hours} hours.`);
      } else if (!tpl.boss && !monster.rare && canBeRare(tpl.id) && champions(tpl.id)) {
        bury(origSpawn.uid, 25_000, true);
        lootLines.push(curLang === "pt" ? `Você matou ${mName} demais. Um campeão dourado vem cobrar, aqui mesmo, em instantes.` : `You have killed too many of ${mName}. A golden champion is coming to collect, right here, in a moment.`);
      } else if (isCaveLord(tpl.id)) {
        bury(origSpawn.uid, 900_000);
        lootLines.push(curLang === "pt" ? `+1 Marca de Caça! O Baú Lendário ao lado de ${mName} destrancou. Troque as marcas com Greta, na Vila.` : `+1 Hunt Mark! The Legendary Chest beside ${mName} is unlocked. Trade your marks with Greta, in the Vale.`);
      } else bury(origSpawn.uid, tpl.boss ? 300_000 : RESPAWN_MS + Math.random() * 45_000);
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

  /** Tells the room what this player did to the monsters since the last time. */
  const publishMonsterChanges = useCallback(() => {
    const { monsters, player } = gameRef.current;
    const told = toldRef.current.filter((monster) => !monster.uid.includes("~"));
    toldRef.current = monsters;
    const me = playerIdRef.current;
    for (const { before, after, damage } of newsOf(told, monsters)) {
      // A dungeon belongs to whoever is in it.
      if (isCrawlMonster(before.uid) && !player.run?.group) continue;
      const contributors = new Set([...(contributorsRef.current[before.uid] ?? []), me]);
      if (!after) {
        const killId = nextPacketId();
        creditedKillsRef.current.add(killId);
        felledRef.current.set(before.uid, Date.now());
        delete contributorsRef.current[before.uid];
        const rest = goneRef.current.get(before.uid);
        const spoils = spoilsRef.current.get(before.uid);
        spoilsRef.current.delete(before.uid);
        const kill: MonsterKillPacket = { type: "monster_kill", ...spoils, ...(rest ? { back: Math.max(0, Math.round(rest.at - Date.now())), rare: rest.rare } : {}), packetId: killId, id: killId, killerId: me, uid: before.uid, contributors: [...contributors], xp: MONSTERS[before.templateId]?.xp ?? 0, x: before.x, y: before.y, updatedAt: Date.now() };
        killsRef.current.set(before.uid, kill);
        publishMmo(kill);
        continue;
      }
      if (isCrawlMonster(before.uid)) threatRef.current = addThreat(threatRef.current, before.uid, me, damage, player.branch);
      contributorsRef.current[before.uid] = contributors;
      blowsRef.current.set(before.uid, Date.now());
      publishMmo({ type: "monster_hit", packetId: nextPacketId(), id: nextPacketId(), attackerId: me, uid: before.uid, damage, hp: after.hp, pack: after.pack ?? 1, ...(after.grown ? { grown: after.grown } : {}), x: after.x, y: after.y, updatedAt: Date.now() });
    }
  }, [nextPacketId, publishMmo]);

  return {
    handleVictory,
    publishMonsterChanges,
    clearCombatTimers,
  };
}

export type MonsterLife = ReturnType<typeof useMonsterLife>;
