import { fromOldMap as old } from "../src/game/content/world.ts";
import { BRANCHES } from "../src/game/content/data.ts";
import { addGoldValue } from "../src/game/player/coins.ts";
import { createInitialState } from "../src/game/helpers.ts";
import { parseCommand } from "../src/game/voice/parser.ts";
import { createCharacterProfile } from "../src/game/player/profiles.ts";
import {
  skillProgressPct,
  skillRate,
  starterSkills,
  trainMagic,
  trainShielding,
  trainSkill,
  trainWeaponSkill,
  triesForNextSkill,
} from "../src/game/player/skills.ts";
import {
  hasLearnedSpell,
  tryLearnSpell,
  unlearnedSpellMessage,
} from "../src/game/player/spells.ts";
import { combatStats } from "../src/game/combat/stats.ts";
import {
  applyPersistedProgress,
  loadAccount,
  SAVE_KEY,
  saveGameProgress,
} from "../src/game/player/storage.ts";
import { PERMANENT_VOCATION_MESSAGE_PT, switchClass } from "../src/game/combat/vocations.ts";
import type { BranchId, GameState, VocationId } from "../src/game/types.ts";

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

const branches: Array<{ vocation: VocationId; branch: BranchId }> = [
  { vocation: "knight", branch: "guardian" },
  { vocation: "knight", branch: "berserker" },
  { vocation: "mage", branch: "elemental" },
  { vocation: "mage", branch: "curse" },
  { vocation: "healer", branch: "classic" },
  { vocation: "healer", branch: "naturalist" },
  { vocation: "archer", branch: "assassin" },
  { vocation: "archer", branch: "hunter" },
];

for (const entry of branches) {
  const created = createInitialState(entry.vocation, true, "pt", entry.branch);
  assert(created.player.vocation === entry.vocation && created.player.branch === entry.branch, `new ${entry.branch} keeps the chosen branch`);
  assert(created.player.learnedSpells.includes("exura"), `${entry.branch} starts knowing Exura`);
  assert(!created.player.learnedSpells.includes(BRANCHES[entry.branch].spells[0].id), `${entry.branch} starts with branch spells locked`);
}

const locked = switchClass(createInitialState("knight", true, "pt", "guardian"), "mage", "elemental", "pt", false);
assert(!locked.ok, "class-switch commands are rejected when the test flag is off");
assert(locked.message === PERMANENT_VOCATION_MESSAGE_PT, "class-switch rejection uses the permanent vocation message");
const unlocked = switchClass(createInitialState("knight", true, "pt", "guardian"), "mage", "elemental", "pt", true);
assert(unlocked.ok && unlocked.state.player.vocation === "mage", "class-switch succeeds in town when the test flag is on");
assert(
  parseCommand("mudar para mago", {
    lang: "pt",
    vocation: "knight",
    branch: "guardian",
    inventory: createInitialState("knight", true, "pt").player.inventory,
    inVillage: true,
  })?.type === "class_switch",
  "parser still catches mudar para mago so the lock can answer",
);

withMemoryStorage();
let accountState = createInitialState("knight", true, "pt", "guardian");
saveGameProgress(accountState);
for (const entry of branches) {
  const created = createCharacterProfile(accountState, {
    name: entry.branch,
    vocation: entry.vocation,
    branch: entry.branch,
    lang: "pt",
  });
  assert(created.ok, `Conta can create a ${entry.branch} character`, created.message);
  assert(created.state.player.vocation === entry.vocation && created.state.player.branch === entry.branch, `created ${entry.branch} is locked to that branch`);
  accountState = created.state;
}
assert(loadAccount().profiles.length === 9, "account stores the original plus all 8 created branches", loadAccount().profiles.length);

const knight = createInitialState("knight", true, "pt", "guardian");
assert(knight.player.skills.club.level === 10, "melee skills start at 10");
assert(knight.player.skills.magic.level === 0, "magic level starts at 0");
assert(skillRate("knight", "club") < skillRate("mage", "club"), "knights train club faster than mages");
assert(skillRate("mage", "magic") < skillRate("knight", "magic"), "mages train magic faster than knights");
assert(skillRate("archer", "distance") < skillRate("knight", "distance"), "archers train distance faster than knights");
assert(triesForNextSkill("knight", "club", 11) < triesForNextSkill("mage", "club", 11), "knight club tries needed are lower than mage");

const clubHit = trainWeaponSkill(knight.player, "pt");
assert(clubHit.player.skills.club.tries === 1, "club attacks advance Club Fighting");
assert(clubHit.player.skills.sword.tries === 0, "club attacks do not advance Sword Fighting");

const berserker = createInitialState("knight", true, "pt", "berserker");
const axeHit = trainWeaponSkill(berserker.player, "pt");
assert(axeHit.player.skills.axe.tries === 1, "axe attacks advance Axe Fighting");

const swordKnight = {
  ...knight.player,
  equipment: { ...knight.player.equipment, weapon: { ...knight.player.equipment.weapon!, weaponFamily: "sword" as const } },
  equippedWeapon: { ...knight.player.equippedWeapon!, weaponFamily: "sword" as const },
};
assert(trainWeaponSkill(swordKnight, "pt").player.skills.sword.tries === 1, "sword attacks advance Sword Fighting");

const archer = createInitialState("archer", true, "pt", "assassin");
assert(trainWeaponSkill(archer.player, "pt").player.skills.distance.tries === 1, "dagger attacks advance Distance Fighting");

const shielded = trainShielding(knight.player, "pt");
assert(shielded.player.skills.shielding.tries === 1, "blocking with a shield advances Shielding");
assert(trainShielding(berserker.player, "pt").player.skills.shielding.tries === 0, "berserker without a shield does not train Shielding");

const mage = createInitialState("mage", true, "pt", "elemental");
const magicGain = trainMagic(mage.player, 8, "pt");
assert(triesForNextSkill("mage", "magic", 0) <= 50 * BRANCHES.elemental.spells[0].manaCost, "the first Magic Level takes about 50 casts, like 50 weapon hits");
assert(magicGain.player.skills.magic.tries === 8, "mana spent advances Magic Level");

const almostClub = {
  ...knight.player,
  skills: { ...starterSkills(), club: { level: 10, tries: triesForNextSkill("knight", "club", 10) - 1 } },
};
const clubUp = trainSkill(almostClub, "club", 1, "pt");
assert(clubUp.advanced, "skill-up fires when tries fill the bar");
assert(clubUp.player.skills.club.level === 11, "Club Fighting advances to 11");
assert(clubUp.messages[0] === "🔨 Você avançou para Club Fighting 11!", "club skill-up message matches the classic line", clubUp.messages);

const almostMagic = {
  ...mage.player,
  skills: { ...starterSkills(), magic: { level: 2, tries: triesForNextSkill("mage", "magic", 2) - 1 } },
};
const magicUp = trainSkill(almostMagic, "magic", 1, "pt");
assert(magicUp.messages[0] === "✨ Você avançou para Magic Level 3!", "magic skill-up message matches the classic line", magicUp.messages);
assert(skillProgressPct(clubHit.player, "club") >= 0 && skillProgressPct(clubHit.player, "club") <= 100, "skill progress stays within 0-100");

const skilledClub = {
  ...knight.player,
  skills: { ...knight.player.skills, club: { level: 14, tries: 0 } },
};
assert(combatStats(skilledClub).atk > combatStats(knight.player).atk, "higher Club Fighting raises live ATK");
const skilledShield = {
  ...knight.player,
  skills: { ...knight.player.skills, shielding: { level: 16, tries: 0 } },
};
assert(combatStats(skilledShield).def > combatStats(knight.player).def, "higher Shielding raises live DEF");
const skilledMagic = {
  ...mage.player,
  skills: { ...mage.player.skills, magic: { level: 4, tries: 0 } },
};
assert(combatStats(skilledMagic).mag > combatStats(mage.player).mag, "higher Magic Level raises live MAG");
const skilledBow = {
  ...archer.player,
  skills: { ...archer.player.skills, distance: { level: 14, tries: 0 } },
};
assert(combatStats(skilledBow).arq > combatStats(archer.player).arq, "higher Distance Fighting raises live ARQ");

assert(!hasLearnedSpell(mage.player, "fireball"), "Fireball starts locked");
assert(
  unlearnedSpellMessage(BRANCHES.elemental.spells[0], mage.player, "pt") ===
    "Você ainda não aprendeu Bola de Fogo. Fale com o Mestre de Magias na Vila (Nível 2, 30g).",
  "unlearned spell uses the trainer hint",
);

const meadowMage: GameState = { ...mage, player: { ...mage.player, ...old(12, 4), level: 2 } };
assert(!tryLearnSpell(meadowMage, "bola de fogo", "pt").ok, "buying a spell requires town");

const lowMage: GameState = {
  ...mage,
  player: addGoldValue({ ...mage.player, level: 1 }, 40),
};
assert(!tryLearnSpell(lowMage, "bola de fogo", "pt").ok, "buying a spell requires the listed level");

const poorMage: GameState = {
  ...mage,
  player: { ...mage.player, level: 2 },
};
assert(!tryLearnSpell(poorMage, "bola de fogo", "pt").ok, "buying a spell requires enough gold");

const readyMage: GameState = {
  ...mage,
  player: addGoldValue({ ...mage.player, level: 2 }, 20),
};
const bought = tryLearnSpell(readyMage, "bola de fogo", "pt");
assert(bought.ok, "town + level + gold unlocks Fireball", bought.message);
assert(hasLearnedSpell(bought.state.player, "fireball"), "bought Fireball stays learned");
assert(bought.state.player.gold === readyMage.player.gold - 30, "buying Fireball deducts 30g from backpack coins", {
  before: readyMage.player.gold,
  after: bought.state.player.gold,
});

saveGameProgress(bought.state);
const reloaded = applyPersistedProgress(createInitialState("mage", true, "pt", "elemental"));
assert(hasLearnedSpell(reloaded.player, "fireball"), "learned spells persist in localStorage");
assert(reloaded.player.skills.magic.level === bought.state.player.skills.magic.level, "skills persist in localStorage");

const healer = createInitialState("healer", true, "pt", "classic");
assert(!hasLearnedSpell(healer.player, "exura_sio"), "Exura Sio starts locked");
const guardian = createInitialState("knight", true, "pt", "guardian");
assert(!hasLearnedSpell(guardian.player, "exeta_res"), "Exeta Res starts locked");

if (failed > 0) {
  console.error(`\n${failed} skill/spell test(s) failed`);
  process.exit(1);
}
console.log("\nAll skill/spell tests passed");
void SAVE_KEY;
