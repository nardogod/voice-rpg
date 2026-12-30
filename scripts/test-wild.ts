import { fromOldMap as old } from "./old-map.ts";
import { MAX_LEVEL, xpForLevel, xpPace } from "../src/game/content/config.ts";
import { applyXpLoss } from "../src/game/player/death.ts";
import { gainXp } from "../src/game/adventure/story.ts";
import { DUNGEONS } from "../src/game/adventure/dungeons.ts";
import { LORE } from "../src/game/content/creatures.ts";
import { WILD_MONSTERS } from "../src/game/content/creatures2.ts";
import { FAR_MONSTERS } from "../src/game/content/creatures3.ts";
import { INITIAL_SPAWNS, ITEMS, MONSTERS } from "../src/game/content/data.ts";
import { CREATURES } from "../src/game/art/figures/creatures.ts";
import { simulateMonsterTurn } from "../src/game/combat/monsterTurn.ts";
import { parseCommand } from "../src/game/voice/parser.ts";
import { startCombatTurn } from "../src/game/combat/combat.ts";
import { magicSkillBonus } from "../src/game/player/skills.ts";
import { receiveAid } from "../src/game/combat/coop.ts";
import type { CombatEffects, MapMonster, PlayerState } from "../src/game/types.ts";
import { EMPTY_EFFECTS, PRISM_TURNS, curseDamage, decayControlEffects, effectsAfterCast, effectsAfterFight, layCurse, prismShare, raisePrism } from "../src/game/combat/vocations.ts";
import { hero } from "./balance-sim.ts";

let failed = 0;
function assert(ok: boolean, describe: string, got?: unknown) {
  if (ok) return console.log(`PASS  ${describe}`);
  failed += 1;
  console.error(`FAIL  ${describe}`, got === undefined ? "" : JSON.stringify(got));
}
const wild = [...Object.values(WILD_MONSTERS), ...Object.values(FAR_MONSTERS)];
assert(wild.length === 45 && wild.every((tpl) => MONSTERS[tpl.id] && CREATURES[tpl.id] && LORE[tpl.id] && tpl.magic), "forty-five creatures, each with art, a page in the bestiary and a spell");
assert(wild.every((tpl) => INITIAL_SPAWNS.some((spawn) => spawn.templateId === tpl.id)), "all of them live somewhere", wild.filter((tpl) => !INITIAL_SPAWNS.some((spawn) => spawn.templateId === tpl.id)).map((tpl) => tpl.id));
assert(wild.every((tpl) => MONSTERS[tpl.id].drops.every((drop) => ITEMS[drop.itemId])), "they drop real items");
assert(new Set(wild.map((tpl) => [...(tpl.wits ?? [])].sort().join())).size === 45, "no two of them fight alike");
const weakTo = (element: string) => Object.values(MONSTERS).filter((tpl) => tpl.weak?.includes(element as "fire")).length;
const spread = ["fire", "ice", "energy", "earth"].map(weakTo);
assert(Math.min(...spread) >= 8, `every element has something to hunt (${spread.join(" ")})`);

const tough = (branch: Parameters<typeof hero>[0] = "elemental"): PlayerState => ({ ...hero(branch, 14, 2, true), hp: 5000, maxHp: 5000, ...old(2, 1) });
const foe = (id: string, x = 3, share = 1): MapMonster => ({ uid: id, templateId: id, ...old(x, 1), hp: Math.round(MONSTERS[id].maxHp * share), maxHp: MONSTERS[id].maxHp });
const turn = (id: string, effects: Partial<CombatEffects> = {}, x = 3, share = 1, player = tough(), others: MapMonster[] = []) => {
  const monster = foe(id, x, share);
  return simulateMonsterTurn({ player, monster, monsters: [monster, ...others], effects: { ...EMPTY_EFFECTS, ...effects } });
};
const over = (id: string, seen: (result: ReturnType<typeof turn>) => boolean, x = 3, share = 1) => [0, 1, 2, 3, 4, 5].some((foeTurns) => seen(turn(id, { foeTurns }, x, share)));
assert(over("bandaged_king", (r) => r.effects.slowTicks > 0) && startCombatTurn(false, tough(), true).actionsLeft === 1, "the vizier costs you an action");
assert(over("living_lantern", (r) => r.player.mana < tough().mana, 6) && turn("living_lantern", {}, 6).monster.x === old(6, 1).x, "the lantern burns mana and keeps its distance");
assert(over("velvet_vampire", (r) => r.monster.hp > foe("velvet_vampire", 3, 0.5).hp, 3, 0.5) && turn("velvet_vampire", { foeTurns: 1 }, 7).monster.x === old(3, 1).x, "the count drinks life and appears at your side");
assert(over("frost_hydra", (r) => r.monster.hp > foe("frost_hydra", 3, 0.4).hp, 3, 0.4), "the hydra closes its wounds");
assert(over("hollow_priest", (r) => r.effects.minionTicks > 0), "the priest calls servants");
assert(over("ember_newt", (r) => r.effects.foeCharge > 0) && turn("ember_newt", { foeCharge: 1, foeTurns: 1 }, 5).actions[0].dmg > 0, "the newt draws breath, and its breath reaches afar");
assert(over("vault_bat", (r) => r.monster.x > 3, 3, 0.2), "a beaten bat runs");
const wounded = { ...foe("bear", 4, 0.3), uid: "b" };
assert([0, 1, 2, 3].some((foeTurns) => turn("walking_cap", { foeTurns }, 3, 1, tough(), [wounded]).monsters.find((m) => m.uid === "b")!.hp > wounded.hp), "the walking cap heals the others");
assert(turn("slag_giant", { foeTurns: 9 }).actions[0].dmg > turn("slag_giant", { foeTurns: 0 }).actions[0].dmg, "the slag giant heats up");

// Prism
const mage = tough();
const prism = effectsAfterCast(EMPTY_EFFECTS, { id: "prism", name: "", namePt: "", manaCost: 0, kind: "buff", minVal: 0, maxVal: 0, fxColor: "", aliases: [], effect: "prism" }, mage);
assert(prism.prismTicks === PRISM_TURNS && prism.prismMana, "the Prism lasts ten turns");
let left = prism;
for (let round = 0; round < 4; round += 1) left = decayControlEffects(left);
assert(left.prismTicks === 2 && decayControlEffects(left).prismTicks === 0, "a round is two turns: yours and the monster's");
assert(effectsAfterFight(left).prismTicks === 2 && effectsAfterFight(left).rageTicks === 0, "it outlives a fight, and nothing else does");
const bare = turn("living_lantern", {}, 6, 1, { ...mage, mana: 0 }).actions[0].dmg;
const held = turn("living_lantern", raisePrism(EMPTY_EFFECTS, 0.5, true), 6, 1, { ...mage, mana: 0 });
assert(held.actions[0].dmg < bare * 0.6 && held.player.mana > 0, "it holds back magic and feeds the Elementalist's mana", [bare, held.actions[0].dmg]);
assert(turn("orc", raisePrism(EMPTY_EFFECTS, 1)).actions[0].dmg > 0, "it does nothing against a plain axe");
const scholar = (level: number) => ({ ...mage, level: 40, equipment: { ...mage.equipment, head: null, armor: null, legs: null, boots: null }, skills: { ...mage.skills, magic: { level, tries: 0 } } });
assert(prismShare(scholar(0)) === 0.3 && prismShare(scholar(20)) === 0.7 && prismShare(scholar(40)) === 1, "it grows with magic level, and only a master stops everything");
assert(receiveAid(mage, EMPTY_EFFECTS, "prism", 44).effects.prismShare === 0.44, "a healer can cover the party");
const say = (vocation: "mage" | "healer", branch: "elemental" | "classic") => { const cmd = parseCommand("Prisma", { lang: "pt", vocation, branch, inventory: [], inCombat: true }); return cmd?.type === "spell" ? cmd.spell.id : cmd?.type === "exura_sio" ? cmd.spellId : null; };
assert(say("mage", "elemental") === "prism" && say("healer", "classic") === "prism_veil", "the same word, each in their own way", [say("mage", "elemental"), say("healer", "classic")]);

// Magic gear and curses
const robed = { ...scholar(3), equipment: { ...scholar(3).equipment, armor: ITEMS.silk_robe } };
assert(magicSkillBonus(robed) === 3 + ITEMS.silk_robe.magicLevel! && ITEMS.silk_robe.defBonus! < ITEMS.orc_armor.defBonus! / 2, "mage clothes give magic level instead of armour");
const witch = tough("curse");
let hexed = EMPTY_EFFECTS;
for (let i = 0; i < 7; i += 1) hexed = layCurse(hexed, witch);
assert(hexed.curseStacks === 5 && curseDamage(witch, hexed) > curseDamage(witch, { ...hexed, curseStacks: 2 }), "curses pile up to five");
const eaten = turn("orc", hexed, 3, 1, witch);
assert(eaten.actions.filter((action) => (action.cursed ?? 0) > 0).length === 2, "they bite each time the monster acts");
const blind = { id: "blind", name: "", namePt: "", manaCost: 0, kind: "damage" as const, minVal: 0, maxVal: 0, fxColor: "", aliases: [], effect: "blind" as const };
const learned = { ...witch, skills: { ...witch.skills, magic: { level: 14, tries: 0 } } };
assert(effectsAfterCast(EMPTY_EFFECTS, blind, learned, "orc").blindTicks > effectsAfterCast(EMPTY_EFFECTS, blind, { ...learned, equipment: { ...learned.equipment, head: null, armor: null }, skills: { ...learned.skills, magic: { level: 0, tries: 0 } } }, "orc").blindTicks && effectsAfterCast(EMPTY_EFFECTS, blind, learned, "dragon").blindTicks === 1, "magic level makes control last, except on bosses");
assert(DUNGEONS.every((dungeon) => dungeon.foes.every((id) => MONSTERS[id])), "the AFK dungeons still know their monsters");

// Level cap
const nearTop = { ...hero("guardian", 29, 5, true), xp: 0, nextXp: xpForLevel(29) };
const top = gainXp(nearTop, 99_999_999, "pt").player;
assert(top.level === MAX_LEVEL && top.xp <= top.nextXp && gainXp(top, 5000, "pt").player.level === MAX_LEVEL, "level 100 is the end of the road", [top.level, top.xp]);
assert(Array.from({ length: 98 }, (_, i) => i + 1).every((level) => xpForLevel(level + 1) > xpForLevel(level)) && xpForLevel(1) === 50 && xpPace(1) === 1 && xpPace(7) > 4, "every level asks for more than the one before, and the first is over in three monsters", Array.from({ length: 98 }, (_, i) => i + 1).filter((level) => xpForLevel(level + 1) <= xpForLevel(level)));
const fallen = applyXpLoss({ ...nearTop, level: 20, xp: 100, nextXp: xpForLevel(20) }, 0).player;
assert(fallen.level === 20 && fallen.xp === 100, "experience adds up the same in both directions", [fallen.level, fallen.xp]);

if (failed > 0) {
  console.error(`\n${failed} wild test(s) failed`);
  process.exit(1);
}
