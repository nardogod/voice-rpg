import { BRANCHES } from "../src/game/content/data.ts";
import { createInitialState } from "../src/game/helpers.ts";
import { chebyshev, findKiteStep } from "../src/game/combat/combat.ts";
import {
  createCharacterProfile,
  createNamedCharacter,
  listProfiles,
  rosterScreenMode,
  validateCharacterName,
} from "../src/game/player/profiles.ts";
import { SAVE_KEY, saveGameProgress } from "../src/game/player/storage.ts";
import { getVoiceOptions } from "../src/game/voice/options.ts";
import { allGameSpells, spellBook } from "../src/game/player/skillTree.ts";
import { SPELL_ART_IDS } from "../src/game/art/spellArt.ts";
import {
  MONSTER_ACTIONS_PER_TURN,
  scaledMonsterAttack,
  simulateMonsterTurn,
} from "../src/game/combat/monsterTurn.ts";
import { incomingDamage } from "../src/game/combat/stats.ts";
import { parseCommand } from "../src/game/voice/parser.ts";
import type { MapMonster } from "../src/game/types.ts";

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

function withMemoryStorage() {
  const store = new Map<string, string>();
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => {
        store.set(key, String(value));
      },
      removeItem: (key: string) => {
        store.delete(key);
      },
      clear: () => store.clear(),
    },
  });
}

withMemoryStorage();

assert(!validateCharacterName("   ", "pt").ok, "blank character names are rejected");
assert(validateCharacterName("   ", "pt").ok === false && validateCharacterName("  ", "pt").message === "Digite um nome para o personagem.", "blank name uses the friendly validation message");
assert(validateCharacterName("  Nardo  ", "pt").ok && validateCharacterName("  Nardo  ", "pt").name === "Nardo", "character names are trimmed");
assert(rosterScreenMode(0, false) === "create", "empty account opens the creation form");
assert(rosterScreenMode(1, false) === "roster", "saved characters show the roster");
assert(rosterScreenMode(1, true) === "create", "+ Criar Novo Personagem opens the creation form");

const blankStart = createNamedCharacter(createInitialState("knight", false, "pt"), {
  name: " ",
  vocation: "knight",
  branch: "guardian",
  lang: "pt",
});
assert(!blankStart.ok, "creating a character without a name fails");
assert(listProfiles().length === 0, "blank creation does not save a profile");

const first = createNamedCharacter(createInitialState("knight", false, "pt"), {
  name: "Leonardo",
  vocation: "knight",
  branch: "guardian",
  lang: "pt",
});
assert(first.ok && first.state.profileName === "Leonardo", "first character keeps the custom name", first);
assert(listProfiles().length === 1, "first named character appears on the saved roster");
assert(rosterScreenMode(listProfiles().length, false) === "roster", "roster replaces the creation form after the first character");

const secondBlank = createCharacterProfile(first.state, {
  name: "",
  vocation: "mage",
  branch: "curse",
  lang: "pt",
});
assert(!secondBlank.ok, "Conta creation also requires a non-empty name");

const second = createCharacterProfile(first.state, {
  name: "Maldição",
  vocation: "mage",
  branch: "curse",
  lang: "pt",
});
assert(second.ok && listProfiles().length === 2, "a second named character joins the roster");
assert(listProfiles().some((profile) => profile.name === "Leonardo" && profile.branch === "guardian"), "roster keeps the first character card");
assert(Boolean(localStorage.getItem(SAVE_KEY)), "named roster is persisted");

for (const spell of allGameSpells()) {
  assert(SPELL_ART_IDS.includes(spell.id), `${spell.id} has its own icon`);
}

const guardian = createInitialState("knight", true, "pt", "guardian").player;
const statusOf = (player: typeof guardian, id: string) => spellBook(player).find((entry) => entry.spell.id === id)?.status;
const book = spellBook(guardian);
assert(book[0].spell.id === "exura" && book[0].status === "learned", "the spell list starts with Exura, already learned");
assert(book.some((entry) => entry.requiredLevel === 2 && entry.spell.id === BRANCHES.guardian.spells[0].id), "the level 2 branch spell is listed");
assert(book.some((entry) => entry.requiredLevel === 3 && entry.spell.id === "exeta_res"), "the guardian list includes Exeta Res");
assert(book.every((entry, i) => i === 0 || entry.requiredLevel >= book[i - 1].requiredLevel), "spells are listed by level");
assert(statusOf(guardian, "shield_slam") === "need_level", "level 2 spell starts locked by level");
assert(statusOf({ ...guardian, learnedSpells: ["exura", "guard"] }, "guard") === "learned", "a learned spell shows as learned");
const optionsFor = (learnedSpells: string[]) =>
  getVoiceOptions({ lang: "pt", vocation: "knight", branch: "guardian", learnedSpells, inCombat: true, mapOpen: false, nearFountain: false, nearMerchant: false, inVillage: false }).map((option) => option.n);
assert(optionsFor(["exura"]).join() === "1,4,5,6", "combat options hide spells that were not learned", optionsFor(["exura"]));
assert(optionsFor(["exura", "guard"]).join() === "1,3,4,5,6", "a learned spell keeps its own number", optionsFor(["exura", "guard"]));

const ready = {
  ...guardian,
  level: 2,
};
assert(statusOf(ready, "shield_slam") === "need_gold", "level 2 starter gold is not enough for the first branch spell");
const funded = {
  ...ready,
  inventory: [...ready.inventory, { item: { ...ready.inventory.find((entry) => entry.item.id === "gold_coin")!.item }, qty: 20 }],
};
assert(statusOf(funded, "shield_slam") === "available", "level 2 with enough gold can buy the first branch spell");

const healer = createInitialState("healer", true, "pt", "classic").player;
assert(spellBook(healer).some((entry) => entry.requiredLevel === 4 && entry.spell.id === "exura_sio"), "healer list includes Exura Sio at level 4");

assert(parseCommand("abrir habilidades", { lang: "pt", vocation: "knight", branch: "guardian", inventory: guardian.inventory, inVillage: true })?.type === "skills_open", "abrir habilidades opens the skill tree");
assert(parseCommand("árvore de habilidades", { lang: "pt", vocation: "knight", branch: "guardian", inventory: guardian.inventory, inVillage: true })?.type === "skills_open", "árvore de habilidades opens the skill tree");

assert(MONSTER_ACTIONS_PER_TURN === 2, "monsters get 2 actions per turn");
assert(scaledMonsterAttack(4) < 4, "per-action monster damage is scaled down for the extra action");

const meleePlayer = createInitialState("knight", true, "pt", "guardian");
const meleeMonster: MapMonster = {
  uid: "rat-melee",
  templateId: "rat",
  x: meleePlayer.player.x + 1,
  y: meleePlayer.player.y,
  hp: 12,
  maxHp: 12,
};
const meleeTurn = simulateMonsterTurn({
  player: meleePlayer.player,
  monster: meleeMonster,
  monsters: [meleeMonster],
  rollAtk: (_min, max) => max,
});
assert(meleeTurn.actions.length === 2, "melee monster turn executes 2 actions", meleeTurn.actions);
assert(meleeTurn.actions.every((action) => action.kind === "attack" || action.kind === "special"), "melee actions are attacks or specials", meleeTurn.actions);
assert(meleeTurn.player.hp < meleePlayer.player.hp, "two melee actions deal damage");
assert(meleeTurn.player.hp > 0, "level 1 guardian survives a rat's 2-action turn", meleeTurn.player.hp);

const kitePlayer = createInitialState("archer", true, "pt", "hunter");
const adjacent: MapMonster = {
  uid: "rat-kite",
  templateId: "rat",
  x: kitePlayer.player.x + 1,
  y: kitePlayer.player.y,
  hp: 12,
  maxHp: 12,
};
const kite = findKiteStep(kitePlayer.player, adjacent, [adjacent]);
assert(Boolean(kite), "hunter can kite away from the rat");
const afterKite = { ...kitePlayer.player, x: kite!.x, y: kite!.y };
assert(chebyshev(afterKite.x, afterKite.y, adjacent.x, adjacent.y) > 1, "kiting leaves melee range");
const kiteTurn = simulateMonsterTurn({
  player: afterKite,
  monster: adjacent,
  monsters: [adjacent],
  rollAtk: (_min, max) => max,
});
assert(kiteTurn.actions.length === 2, "monster still takes 2 actions after player kaitar", kiteTurn.actions);
assert(kiteTurn.actions[0].kind === "step", "first monster action after kite is a step closer", kiteTurn.actions[0]);
assert(kiteTurn.actions[1].kind === "attack" || kiteTurn.actions[1].kind === "special", "second monster action attacks once back in range", kiteTurn.actions[1]);

const berserker = createInitialState("knight", true, "pt", "berserker");
const guardianHit = simulateMonsterTurn({
  player: meleePlayer.player,
  monster: meleeMonster,
  monsters: [meleeMonster],
  rollAtk: (_min, max) => max,
});
const berserkerMonster = { ...meleeMonster, x: berserker.player.x + 1, y: berserker.player.y };
const berserkerHit = simulateMonsterTurn({
  player: berserker.player,
  monster: berserkerMonster,
  monsters: [berserkerMonster],
  rollAtk: (_min, max) => max,
});
const guardianLost = meleePlayer.player.hp - guardianHit.player.hp;
const berserkerLost = berserker.player.hp - berserkerHit.player.hp;
assert(berserkerLost > guardianLost, "berserker still takes more 2-action damage than guardian", { guardianLost, berserkerLost });
assert(incomingDamage(berserker.player, 6) > incomingDamage(meleePlayer.player, 6), "guardian vs berserker incoming damage balance still holds");

const taunted = simulateMonsterTurn({
  player: meleePlayer.player,
  monster: meleeMonster,
  monsters: [meleeMonster],
  skipTaunt: true,
});
assert(taunted.actions.length === 2 && taunted.actions.every((action) => action.kind === "skip"), "Exeta Res still draws both monster actions off a non-guardian");
assert(taunted.player.hp === meleePlayer.player.hp, "taunted monster actions do not hit the skipped player");

saveGameProgress(first.state);

if (failed > 0) {
  console.error(`\n${failed} roster/tree/monster test(s) failed`);
  process.exit(1);
}

console.log("\nAll roster, skill tree, and monster turn tests passed");
