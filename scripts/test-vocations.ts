import { fromOldMap as old } from "./old-map.ts";
import { applyHealToPlayer } from "../src/game/combat/coop.ts";
import { madnessHeal } from "../src/game/combat/vocations.ts";
import { simulateMonsterTurn } from "../src/game/combat/monsterTurn.ts";
import { BRANCHES, ITEMS, VOCATIONS } from "../src/game/content/data.ts";
import { createInitialState, equipmentAttackBonus, equipmentDefense } from "../src/game/helpers.ts";
import { parseCommand } from "../src/game/voice/parser.ts";
import { applyPersistedProgress, loadSaveData, SAVE_KEY, saveGameProgress } from "../src/game/player/storage.ts";
import {
  BLEED_DAMAGE,
  BLEED_TICKS,
  BLIND_TURNS,
  EMPTY_EFFECTS,
  NATURALIST_REGEN,
  POISON_DAMAGE,
  POISON_TICKS,
  BASIC_SCALE,
  basicHit,
  cooldownLeft,
  effectsAfterFight,
  effectsAtStart,
  drainedHealth,
  effectsAfterCast,
  spellHit,
  applySpellEffects,
  basicAttackDamage,
  combatEffectBadges,
  decayControlEffects,
  migrateVocationId,
  monsterIsSnared,
  monsterMissesFromControl,
  parseClassSwitch,
  spellHitDamage,
  switchClass,
  tickCombatEffects,
  poisonBite,
} from "../src/game/combat/vocations.ts";
import type { BranchId, GameState, MapMonster, VocationId } from "../src/game/types.ts";

let failed = 0;

function assert(ok: boolean, describe: string, detail?: unknown) {
  if (ok) {
    console.log(`PASS  ${describe}`);
    return;
  }
  failed += 1;
  console.error(`FAIL  ${describe}`);
  if (detail !== undefined) console.error("      got:", JSON.stringify(detail));
}

function withMonster(state: GameState, hp = 40): GameState {
  const monster: MapMonster = {
    uid: "fx1",
    templateId: "rat",
    x: state.player.x + 1,
    y: state.player.y,
    hp,
    maxHp: hp,
  };
  return {
    ...state,
    monsters: [monster],
    activeMonsterUid: monster.uid,
    effects: { ...EMPTY_EFFECTS },
  };
}

const vocations: VocationId[] = ["knight", "mage", "healer", "archer"];
const branches: BranchId[] = [
  "guardian",
  "berserker",
  "elemental",
  "curse",
  "classic",
  "naturalist",
  "assassin",
  "hunter",
];

assert(Object.keys(VOCATIONS).length === 4, "there are 4 base vocations");
assert(Object.keys(BRANCHES).length === 8, "there are 8 specialization branches");
assert(!("paladin" in VOCATIONS) && !("sorcerer" in VOCATIONS) && !("druid" in VOCATIONS), "old vocation ids are gone");
assert(VOCATIONS.archer.namePt === "Arqueiro", "Archer replaced the old Paladin label");

for (const vocation of vocations) {
  const voc = VOCATIONS[vocation];
  assert(voc.branches.length === 2, `${vocation} has 2 branches`);
  for (const branch of voc.branches) {
    const state = createInitialState(vocation, true, "pt", branch);
    assert(state.player.vocation === vocation, `${vocation}/${branch} keeps vocation`);
    assert(state.player.branch === branch, `${vocation}/${branch} keeps branch`);
    assert(
      (branch === "guardian" ? state.player.equippedWeapon === null && state.player.equipment.shield !== null : state.player.equippedWeapon?.id === BRANCHES[branch].starterWeapon.id),
      `${vocation}/${branch} equips the branch starter weapon`,
      state.player.equippedWeapon?.id,
    );
    assert(BRANCHES[branch].spells.length >= 8, `${branch} has at least 8 spells`);
  }
}

assert(createInitialState("mage", true, "pt").player.equippedWeapon?.id === "apprentice_wand", "mage starter is the low-damage wand");
assert((ITEMS.apprentice_wand.maxDmg ?? 0) < (ITEMS.wand_of_vortex.maxDmg ?? 0), "apprentice wand hits softer than Vortex");
assert(createInitialState("healer", true, "pt").player.equippedWeapon?.weaponFamily === "rod", "healer starts with a rod");
assert(createInitialState("archer", true, "pt", "assassin").player.equippedWeapon?.weaponFamily === "dagger", "assassin starts with a dagger");
assert(createInitialState("archer", true, "pt", "hunter").player.equippedWeapon?.id === "hunter_bow", "hunter starts with Hunter Bow");
assert(createInitialState("knight", true, "pt", "berserker").player.equippedWeapon?.id === "hand_axe", "berserker starts with Hand Axe");

const guardian = createInitialState("knight", true, "pt", "guardian");
const berserker = createInitialState("knight", true, "pt", "berserker");
assert(equipmentDefense(guardian.player) > equipmentDefense(berserker.player), "guardian DEF is higher than berserker DEF");
assert(equipmentAttackBonus(berserker.player) > equipmentAttackBonus(guardian.player), "berserker attack bonus is higher than guardian");
assert(BRANCHES.guardian.spells.some((spell) => spell.id === "shield_slam"), "guardian has Shield Slam");
assert(BRANCHES.guardian.spells.some((spell) => spell.kind === "shield"), "guardian has Guard");
assert(BRANCHES.berserker.spells.some((spell) => spell.effect === "bleed"), "berserker has Bleed");
assert(BRANCHES.elemental.spells[0].effect === "burn", "Fireball sets the target on fire");
assert(BRANCHES.curse.spells.some((spell) => spell.effect === "poison"), "curse has Poison");
assert(BRANCHES.curse.spells.some((spell) => spell.effect === "blind"), "curse has Blind/Mute");
assert(BRANCHES.classic.spells.slice(0, 2).every((spell) => spell.kind === "heal"), "classic healer has direct heals");
assert(BRANCHES.naturalist.spells.some((spell) => spell.kind === "damage"), "naturalist has nature damage");
assert(BRANCHES.assassin.spells.some((spell) => spell.effect === "precision"), "assassin has Shadow Strike");
assert(BRANCHES.hunter.spells.some((spell) => spell.effect === "snare"), "hunter has Snare");
assert(BRANCHES.hunter.spells.some((spell) => spell.effect === "double_shot"), "hunter has Double Shot");

const precision = BRANCHES.assassin.spells[0];
assert(spellHitDamage(precision, 1, 0) === precision.maxVal * 2, "precision shot always crits for double max");
assert(spellHitDamage(BRANCHES.hunter.spells[0], 6, 0) === 12, "double shot deals two hits");
assert(
  basicAttackDamage(createInitialState("archer", true, "pt", "assassin").player, 1, 0, 0) ===
    Math.round((ITEMS.assassin_dagger.maxDmg ?? 0) * BASIC_SCALE),
  "assassin basic shots use max weapon damage",
);

let poisonState = withMonster(createInitialState("mage", true, "pt", "curse"));
poisonState = { ...poisonState, effects: applySpellEffects(poisonState.effects, BRANCHES.curse.spells[0]) };
assert(poisonState.effects.poisonTicks === POISON_TICKS, "poison starts with 3 ticks");
let poisonTotal = 0;
for (let i = 0; i < POISON_TICKS; i++) {
  const before = poisonState.monsters[0].hp;
  const ticked = tickCombatEffects(poisonState, "pt");
  assert(ticked.state.monsters[0].hp === before, "the Curse's poison waits for the monster to act");
  const { player, effects } = ticked.state;
  poisonTotal += poisonBite(player, effects) * 2;
  poisonState = ticked.state;
}
assert(poisonTotal >= POISON_DAMAGE * POISON_TICKS, "poison bites twice a turn for three turns", poisonTotal);
assert(poisonState.effects.poisonTicks === 0, "poison expires after 3 ticks");

let bleedState = withMonster(createInitialState("knight", true, "pt", "berserker"));
bleedState = { ...bleedState, effects: applySpellEffects(bleedState.effects, BRANCHES.berserker.spells[1]) };
assert(bleedState.effects.bleedTicks === BLEED_TICKS, "bleed starts with 3 ticks");
let bleedTotal = 0;
for (let i = 0; i < BLEED_TICKS; i++) {
  const before = bleedState.monsters[0].hp;
  const ticked = tickCombatEffects(bleedState, "en");
  bleedTotal += before - ticked.state.monsters[0].hp;
  bleedState = ticked.state;
}
assert(bleedTotal === BLEED_DAMAGE * BLEED_TICKS, "bleed ticks 4 damage three times", bleedTotal);

let blindState = withMonster(createInitialState("mage", true, "pt", "curse"));
blindState = { ...blindState, effects: applySpellEffects(blindState.effects, BRANCHES.curse.spells[1]) };
assert(blindState.effects.blindTicks === BLIND_TURNS, "blind lasts 2 turns");
assert(monsterMissesFromControl(blindState.effects), "blinded monster misses the first counterattack");
blindState = { ...blindState, effects: decayControlEffects(blindState.effects) };
assert(monsterMissesFromControl(blindState.effects), "blinded monster misses the second counterattack");
blindState = { ...blindState, effects: decayControlEffects(blindState.effects) };
assert(!monsterMissesFromControl(blindState.effects), "blind expires after 2 turns");

let snareState = withMonster(createInitialState("archer", true, "pt", "hunter"));
snareState = { ...snareState, effects: applySpellEffects(snareState.effects, BRANCHES.hunter.spells[1]) };
assert(monsterIsSnared(snareState.effects), "snare holds the monster");

let regenState = withMonster(createInitialState("healer", true, "pt", "naturalist"));
regenState = { ...regenState, player: { ...regenState.player, hp: 10 } };
const regenTick = tickCombatEffects(regenState, "pt");
assert(regenTick.state.player.hp === 10 + NATURALIST_REGEN, "naturalist regenerates 2 HP each combat tick");
assert(
  combatEffectBadges(regenTick.state, "pt").some((badge) => badge.includes("Regen")),
  "naturalist regen is shown on the combat HUD",
);
assert(
  combatEffectBadges(poisonState.effects.poisonTicks ? poisonState : { ...poisonState, effects: { ...EMPTY_EFFECTS, poisonTicks: 2 } }, "pt").some((badge) =>
    badge.includes("Veneno"),
  ),
  "poison badge is shown on the combat HUD",
);

assert(parseClassSwitch("mudar para mago")?.vocation === "mage", "parse mudar para mago");
assert(parseClassSwitch("virar naturalista")?.branch === "naturalist", "parse virar naturalista");
assert(parseClassSwitch("escolher berserker")?.branch === "berserker", "parse escolher berserker");
assert(parseClassSwitch("escolher maldição")?.branch === "curse", "parse escolher maldição");
assert(parseClassSwitch("escolher arqueiro")?.vocation === "archer", "parse escolher arqueiro");
assert(
  parseCommand("escolher cacador", {
    lang: "pt",
    vocation: "archer",
    branch: "assassin",
    inventory: createInitialState("archer", true, "pt").player.inventory,
    inVillage: true,
  })?.type === "class_switch",
  "parser still recognizes escolher cacador so the lock can reject it",
);

const villageKnight = createInitialState("knight", true, "pt", "guardian");
const lockedMage = switchClass(villageKnight, "mage", "curse", "pt", false);
assert(!lockedMage.ok, "TEST_ALLOW_VOCATION_SWITCH false keeps the permanent vocation lock");
assert(
  lockedMage.message === "Sua vocação é permanente! Crie outro personagem em Conta para jogar com outra classe.",
  "locked switch uses the permanent vocation message",
);
assert(lockedMage.state.player.vocation === "knight" && lockedMage.state.player.branch === "guardian", "locked switch keeps the original vocation");

const toMage = switchClass(villageKnight, "mage", "curse", "pt", true);
assert(toMage.ok, "TEST_ALLOW_VOCATION_SWITCH true allows a village class switch");
assert(toMage.state.player.vocation === "mage" && toMage.state.player.branch === "curse", "test switch lands on mage curse");
assert(toMage.state.player.equippedWeapon?.id === "apprentice_wand", "curse switch equips the apprentice wand");
const swordKnight = {
  ...villageKnight,
  player: {
    ...villageKnight.player,
    inventory: villageKnight.player.inventory,
    equipment: { ...villageKnight.player.equipment, weapon: ITEMS.iron_sword },
    equippedWeapon: ITEMS.iron_sword,
  },
};
const mageFromSword = switchClass(swordKnight, "mage", "elemental", "pt", true);
assert(mageFromSword.ok, "test switch from a sword-wielding knight succeeds");
assert(mageFromSword.state.player.equippedWeapon?.weaponFamily === "wand", "illegal sword is replaced by a wand");
assert(
  mageFromSword.state.player.inventory.some((entry) => entry.item.id === "iron_sword") ||
    mageFromSword.state.depot.some((entry) => entry.item.id === "iron_sword"),
  "incompatible sword returns to the backpack or depot",
);

const meadow = {
  ...villageKnight,
  player: { ...villageKnight.player, ...old(12, 8) },
};
assert(!switchClass(meadow, "archer", "hunter", "pt", true).ok, "test class switch is blocked outside the village");

const fighting = withMonster(villageKnight);
assert(!switchClass(fighting, "healer", "classic", "pt", true).ok, "test class switch is blocked in combat");

assert(migrateVocationId("paladin") === "archer", "legacy paladin migrates to archer");
assert(migrateVocationId("sorcerer") === "mage", "legacy sorcerer migrates to mage");
assert(migrateVocationId("druid") === "healer", "legacy druid migrates to healer");

const memory = new Map<string, string>();
const fakeStorage = {
  getItem: (key: string) => memory.get(key) ?? null,
  setItem: (key: string, value: string) => {
    memory.set(key, value);
  },
};
Object.defineProperty(globalThis, "localStorage", { value: fakeStorage, configurable: true });

const saved = createInitialState("archer", true, "en", "hunter");
saveGameProgress(saved);
const loaded = loadSaveData();
assert(loaded.selectedVocation === "archer", "selected vocation persists");
assert(loaded.selectedBranch === "hunter", "selected branch persists");
assert(loaded.characters.archer?.branch === "hunter", "character save stores the hunter branch");

memory.set(
  SAVE_KEY,
  JSON.stringify({ season: 2,
    depot: [],
    characters: {
      paladin: {
        inventory: [{ id: "gold_coin", qty: 20 }],
        equipment: {
          head: null,
          armor: null,
          legs: null,
          boots: null,
          weapon: "training_spear",
          shield: null,
          ring: null,
        },
      },
    },
  }),
);
const migrated = applyPersistedProgress(createInitialState("archer", true, "en"));
assert(migrated.player.vocation === "archer", "legacy paladin save loads as archer");
assert(migrated.player.inventory.some((entry) => entry.item.id === "gold_coin"), "legacy paladin inventory migrates");

// Newer effects
const wounded = { hp: 30, maxHp: 100 };
const spellOf = (branch: keyof typeof BRANCHES, id: string) => BRANCHES[branch].spells.find((spell) => spell.id === id)!;
const execution = spellOf("berserker", "execute");
assert(spellHit(EMPTY_EFFECTS, execution, wounded, 30, 0) === 2 * spellHit(EMPTY_EFFECTS, execution, { hp: 90, maxHp: 100 }, 30, 0), "finishing blows double on a weak monster");
const raging = (share: number) => { const { player } = createInitialState("knight", true, "pt", "berserker"); return { ...player, maxHp: 200, hp: Math.round(200 * share) }; };
assert(madnessHeal(raging(0.5), 40) === 0 && madnessHeal(raging(0.35), 40) > 0 && madnessHeal(raging(0.05), 40) > madnessHeal(raging(0.35), 40), "madness starts by itself on low health and steals more the closer to death");
assert(applyHealToPlayer(raging(0.2), 40).healed === 20 && applyHealToPlayer(raging(0.5), 40).healed === 40, "a friend's healing is halved only during madness");
const madBlow = (id: string, share: number, branch: "berserker" | "curse" = "berserker") => spellHit(EMPTY_EFFECTS, spellOf(branch, id), { hp: 100, maxHp: 100 }, 40, 0, { ...raging(share), branch });
assert(madBlow("heavy_strike", 0.2) === 60 && madBlow("heavy_strike", 0.6) === 40 && madBlow("execute", 0.2) === 60 && madBlow("reckless_swing", 0.2) === 40, "madness makes Heavy Strike and Execute hit harder, and only them");
assert(madBlow("death_strike", 0.2, "curse") === madBlow("death_strike", 0.9, "curse"), "nobody else gains from it");
assert(madnessHeal({ ...raging(0.1), branch: "guardian" }, 40) === 0, "madness belongs to the Berserker");
assert(drainedHealth(spellOf("curse", "life_drain"), 21) === 11 && drainedHealth(execution, 21) === 0, "only draining spells heal");
const cried = effectsAfterCast(EMPTY_EFFECTS, spellOf("berserker", "battle_cry"));
assert(basicHit(cried, 10) === 15 && cooldownLeft(cried, "battle_cry") === 5, "battle cry strengthens attacks and has to recharge");
let resting = cried;
for (let turn = 0; turn < 5; turn += 1) resting = decayControlEffects(resting);
assert(cooldownLeft(resting, "battle_cry") === 0 && resting.rageTicks === 0, "buffs and waits run out");
const won = effectsAfterFight(cried);
assert(cooldownLeft(won, "battle_cry") === 4 && won.rageTicks === 0, "winning a fight spends one turn of the wait and does not clear it");
assert(cooldownLeft(effectsAtStart(won), "battle_cry") === 4, "the next fight starts with the wait that was left");
assert(cooldownLeft(effectsAfterFight(EMPTY_EFFECTS, cried.cooldowns), "battle_cry") === 4, "the spell that kills has to recharge as well");
{
  const mid = createInitialState("knight", true, "pt", "berserker");
  localStorage.setItem(SAVE_KEY, "");
  saveGameProgress({ ...mid, profileId: "wait", profileName: "Espera", effects: { ...EMPTY_EFFECTS, cooldowns: { battle_cry: 3, broken: -2, wild: 999 } } });
  const back = applyPersistedProgress(createInitialState("knight", true, "pt", "berserker"));
  assert(cooldownLeft(back.effects, "battle_cry") === 3 && cooldownLeft(back.effects, "broken") === 0 && cooldownLeft(back.effects, "wild") === 20, "reloading the page does not recharge spells", back.effects.cooldowns);
  localStorage.setItem(SAVE_KEY, "");
}
const target = createInitialState("knight", true, "pt", "berserker").player;
const foe = { uid: "t", templateId: "orc", x: target.x + 1, y: target.y, hp: 99, maxHp: 99 };
const blow = (weakened: boolean) => simulateMonsterTurn({ player: { ...target, hp: 500, maxHp: 500 }, monster: foe, monsters: [foe], effects: { ...EMPTY_EFFECTS, weakTicks: weakened ? 1 : 0 } }).player.hp;
assert(blow(true) > blow(false), "a weakened monster hits softer");

if (failed > 0) {
  console.error(`\n${failed} vocation test(s) failed`);
  process.exit(1);
}

console.log("\nAll vocation tests passed");
