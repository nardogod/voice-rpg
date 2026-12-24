/** Groups, rare monsters, hunting goals and the road to the last level. */
import { fullHealth, disband, luckOf, mightOf, rally, RARE } from "../src/game/combat/might.ts";
import { executeMonsterAction } from "../src/game/combat/monsterTurn.ts";
import { combatStats } from "../src/game/combat/stats.ts";
import { restMonsters } from "../src/game/combat/wander.ts";
import { EMPTY_EFFECTS } from "../src/game/combat/vocations.ts";
import { xpForLevel } from "../src/game/content/config.ts";
import { MONSTERS } from "../src/game/content/data.ts";
import { applyRemoteMonsterHit, parseMessage } from "../src/game/online/multiplayer.ts";
import { BESTIARY_STAGES, recordKill, studiedLuck } from "../src/game/player/progress.ts";
import type { MapMonster } from "../src/game/types.ts";
import { hero } from "./balance-sim.ts";

let failed = 0;
const check = (ok: boolean, name: string, got?: unknown) => {
  if (!ok) failed += 1;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : ` (${JSON.stringify(got)})`}`);
};
const base = MONSTERS.orc.maxHp;
const orc = (extra: Partial<MapMonster> = {}): MapMonster => ({ uid: "o", templateId: "orc", x: 6, y: 5, hp: base, maxHp: base, ...extra });

const two = rally(orc(), 2);
check(two.maxHp === Math.round(base * 1.8) && two.hp === two.maxHp && mightOf(two) === 1.15 && luckOf(two) === 1.25, "for two: 80% more health, 15% more attack, 25% more luck", two);
check(rally(orc(), 1) === rally(orc({ pack: 1 }), 1) || rally(orc(), 1).maxHp === base, "alone nothing changes");
const half = rally(orc({ hp: base / 2 }), 2);
check(Math.abs(half.hp / half.maxHp - 0.5) < 0.01 && rally(half, 1).pack === 2, "a friend who arrives late finds the same share of health, and it never shrinks in a fight", half);
check(rally(rally(orc(), 2), 4).maxHp === rally(orc(), 4).maxHp, "it grows by size, not by how many times");
check(disband(two).maxHp === base && disband(two).pack === undefined && restMonsters([two], new Set()).at(0)!.maxHp === base && restMonsters([two], new Set(["o"])).at(0)!.maxHp === two.maxHp, "left alone it goes back to what it was");

// The same fight seen by the friend, whose copy had not grown yet
const packet = parseMessage(JSON.stringify({ type: "monster_hit", packetId: "a", id: "a", attackerId: "p", uid: "o", damage: 30, hp: two.maxHp - 30, pack: 2, x: 6, y: 5, updatedAt: 1 }));
const seen = packet?.type === "monster_hit" ? applyRemoteMonsterHit([orc()], packet)[0] : null;
check(seen?.hp === two.maxHp - 30 && seen.maxHp === two.maxHp, "both sides see the same health", seen);
const old = parseMessage(JSON.stringify({ type: "monster_hit", packetId: "a", id: "a", attackerId: "p", uid: "o", damage: 30, hp: base - 30, x: 6, y: 5, updatedAt: 1 }));
check(old?.type === "monster_hit" && applyRemoteMonsterHit([orc()], old)[0].hp === base - 30, "a friend with an older version still counts");

const guard = hero("guardian", 14, 4, "crafted");
const bare = hero("elemental", 1, 0, false);
const blow = (monster: MapMonster) => executeMonsterAction({ player: { ...bare, x: 5, y: 5, hp: 9999, maxHp: 9999 }, monster, monsters: [monster], actionIndex: 0, effects: EMPTY_EFFECTS, skipTaunt: false, aggro: { x: 5, y: 5 }, lang: "pt", rollAtk: (_min, max) => max }).dmg;
const rare = orc({ rare: true, maxHp: fullHealth({ templateId: "orc", rare: true }), hp: fullHealth({ templateId: "orc", rare: true }) });
check(blow(two) > blow(orc()) && blow(two) < blow(orc()) * 1.4 && blow(rare) > blow(two), "it hits harder, and never twice as hard", [blow(orc()), blow(two), blow(rare)]);
check(rare.maxHp === Math.round(base * RARE.hp), "a rare one has more than twice the health");

// Hunting goals
const last = BESTIARY_STAGES[BESTIARY_STAGES.length - 1].kills;
const hunter = { ...guard, progress: { ...guard.progress, kills: { orc: last - 3 } } };
const won = recordKill(hunter, "orc", "pt", true, RARE.kills);
check(won.player.progress.kills.orc === last + 2 && won.lines.some((line) => line.includes("Domínio")), "a rare one counts as five, and the goal is not skipped", won.lines);
const [before, after] = [combatStats(hunter), combatStats({ ...hunter, progress: won.player.progress })];
check(after.atk === before.atk + 1 && after.def === before.def + 1 && after.mag === before.mag + 1 && after.arq === before.arq + 1, "mastering a monster gives a point of everything for good", [before, after]);
check(studiedLuck({ ...guard, progress: { ...guard.progress, kills: { orc: 75 } } }, "orc") === 1.25 && studiedLuck(guard, "orc") === 1, "75 of a kind make its loot easier");

// The road
const kills = (level: number) => { const near = Object.values(MONSTERS).filter((tpl) => !tpl.boss && Math.abs(tpl.level - level) <= 1); return xpForLevel(level) / (near.reduce((sum, tpl) => sum + tpl.xp, 0) / near.length); };
check([2, 4, 6].every((level) => kills(level) < 4) && [12, 16, 20, 25, 29].every((level) => kills(level) >= 6 && kills(level) <= 16), "a few monsters for each early level, then six to sixteen", [2, 6, 12, 20, 29].map((level) => kills(level).toFixed(1)));

if (failed > 0) process.exit(1);
