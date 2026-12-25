import { fromOldMap as old } from "../src/game/content/world.ts";
import { AREAS, CLEAVE } from "../src/game/content/areas.ts";
import { ALL_SPELLS, BRANCHES } from "../src/game/content/data.ts";
import { nextInLine, othersAnswer, reachOf, rousedOf, sees, victims } from "../src/game/combat/area.ts";
import { createInitialState } from "../src/game/helpers.ts";
import { spellBlurb } from "../src/game/player/skillTree.ts";
import type { GameState, MapMonster } from "../src/game/types.ts";

let failed = 0;
const check = (ok: boolean, name: string, got?: unknown) => {
  if (!ok) failed += 1;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : ` (${JSON.stringify(got)})`}`);
};
const foe = (uid: string, x: number, y: number, hp = 40): MapMonster => ({ uid, templateId: "wolf", ...old(x, y), hp, maxHp: 40 });
const all = Object.values(ALL_SPELLS);
check(Object.keys(AREAS).every((id) => all.some((spell) => spell.id === id && spell.kind === "damage")), "every area belongs to a damage spell", Object.keys(AREAS).filter((id) => !all.some((spell) => spell.id === id)));
check(Object.values(BRANCHES).every((branch) => branch.spells.filter((spell) => spell.id in AREAS).length >= 3), "every class has at least three", Object.values(BRANCHES).map((branch) => [branch.id, branch.spells.filter((spell) => spell.id in AREAS).length]));
check(Object.values(AREAS).every((def) => def.share < 1 && def.most >= 2) && AREAS.sunfall.most > AREAS.flame_wave.most, "the others take only a share, and higher spells reach more");
check(spellBlurb(all.find((spell) => spell.id === "meteor")!).pt.includes("até mais 4"), "the description says how many");

// An open field of the vale
const player = { ...old(12, 7) };
const main = foe("a", 13, 7);
const pack = [main, foe("b", 14, 6), foe("c", 15, 7), foe("d", 17, 7), foe("e", 12, 6), foe("dead", 13, 6, 0)];
const ids = (list: MapMonster[]) => list.map((m) => m.uid).sort().join("");
check(ids(victims({ shape: "burst", radius: 2, most: 5, share: 0.5 }, player, main, pack)) === "bce", "a burst takes who is near the target", ids(victims({ shape: "burst", radius: 2, most: 5, share: 0.5 }, player, main, pack)));
check(ids(victims({ shape: "around", radius: 1, most: 5, share: 0.5 }, player, main, pack)) === "e" && ids(victims(CLEAVE, player, main, pack)) === "e", "around the character, and the axe, only who stands beside it");
check(ids(victims({ shape: "line", radius: 4, most: 5, share: 0.5 }, player, main, pack)) === "bcd", "a line goes on through the target and never backwards");
check(victims({ shape: "chain", radius: 2, most: 3, share: 0.5 }, player, main, pack).length === 3 && victims({ shape: "burst", radius: 2, most: 1, share: 0.5 }, player, main, pack).length === 1, "a chain jumps on, and no spell takes more than it says");
check(victims({ shape: "burst", radius: 3, most: 5, share: 0.5 }, { ...old(17, 7) }, foe("z", 17, 7), [foe("z", 17, 7), { ...foe("next", 17, 7), x: old(17, 7).x + 9 }]).length === 0, "nobody out of sight is hit");
check(!sees(old(8, 8).x, old(8, 8).y, old(8, 4).x, old(8, 4).y) && sees(old(12, 7).x, old(12, 7).y, old(15, 7).x, old(15, 7).y), "walls stop it");
check(reachOf(AREAS.meteor, player, main, pack).filter((tile) => tile.foe).length === 4 && reachOf(AREAS.meteor, player, main, pack).some((tile) => !tile.foe), "the map can show it beforehand");

// The hurt ones join
const base = createInitialState("knight", true, "pt", "guardian");
const fight: GameState = { ...base, player: { ...base.player, ...player, hp: 40, maxHp: 40 }, monsters: pack, activeMonsterUid: "a", roused: ["c", "e", "b", "dead"] };
check(ids(rousedOf(fight)) === "bce", "only the living count");
const first = othersAnswer(fight, "pt", (min) => min);
check(first.hits.length === 1 && first.state.player.hp < 40 && first.state.monsters.some((m) => m.uid === "c" && Math.max(Math.abs(m.x - old(12, 7).x), Math.abs(m.y - old(12, 7).y)) === 1), "one beside strikes, one from afar comes over, a third waits", first.lines);
check(othersAnswer(first.state, "pt", (min) => min).hits.length === 2, "and next turn both strike");
check(othersAnswer({ ...fight, player: { ...fight.player, hp: 1 } }, "pt", (_min, max) => max * 9).state.player.dead === true, "their blows can kill");
const won = nextInLine(fight, { ...fight, monsters: pack.slice(1), activeMonsterUid: null });
check(won.foe?.uid === "e" && won.state.activeMonsterUid === "e" && !won.state.roused?.includes("e"), "when the target falls the nearest takes over", won.foe);
const fled = nextInLine(fight, { ...fight, activeMonsterUid: null });
check(fled.foe === null && fled.state.roused === undefined, "fleeing leaves them all behind");
const last = nextInLine(fight, { ...fight, monsters: [], activeMonsterUid: null });
check(last.foe === null && last.state.roused === undefined, "and with nobody left the fight is over");
if (failed) process.exit(1);
