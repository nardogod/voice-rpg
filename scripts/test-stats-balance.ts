import { CURSE_DIRECT } from "../src/game/combat/vocations.ts";
import { BRANCHES, ITEMS } from "../src/game/content/data.ts";
import { createInitialState, withClub } from "./kitted.ts";
import { applyEquip } from "../src/game/helpers.ts";
import {
  BRANCH_GROWTH,
  basicAttackBonus,
  combatStats,
  formatLevelUpSummary,
  incomingDamage,
  levelUpDelta,
  spellPowerBonus,
  vocationPools,
} from "../src/game/combat/stats.ts";
import { basicAttackDamage, NATURALIST_REGEN, spellHitDamage } from "../src/game/combat/vocations.ts";
import type { BranchId, PlayerState, VocationId } from "../src/game/types.ts";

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

function leveled(player: PlayerState, level: number): PlayerState {
  const pools = vocationPools(player, level);
  return { ...player, level, maxHp: pools.maxHp, maxMana: pools.maxMana, hp: pools.maxHp, mana: pools.maxMana };
}

for (const { vocation, branch } of branches) {
  const start = createInitialState(vocation, true, "pt", branch).player;
  const next = leveled(start, 2);
  const before = combatStats(start);
  const after = combatStats(next);
  const growth = BRANCH_GROWTH[branch];
  assert(after.atk === before.atk + growth.atk, `${branch} ATK grows by ${growth.atk} on level-up`, { before, after });
  assert(after.def === before.def + growth.def, `${branch} DEF grows by ${growth.def} on level-up`, { before, after });
  assert(after.mag === before.mag + growth.mag, `${branch} MAG grows by ${growth.mag} on level-up`, { before, after });
  assert(after.arq === before.arq + growth.arq, `${branch} ARQ grows by ${growth.arq} on level-up`, { before, after });
  assert(growth.atk > 0 && growth.def > 0 && growth.mag > 0 && growth.arq > 0, `${branch} grows all 4 combat stats`);
  if (branch === "guardian") {
    assert(growth.atk === 1, "guardian ATK growth stays low");
  }
}

const guardian = withClub(createInitialState("knight", true, "pt", "guardian")).player;
const withPlate = applyEquip(guardian, ITEMS.chain_armor);
assert(combatStats(withPlate).def > combatStats(guardian).def, "equipping Chain Armor raises live DEF", {
  before: combatStats(guardian).def,
  after: combatStats(withPlate).def,
});
const withMace = applyEquip(guardian, ITEMS.mace);
assert(combatStats(withMace).atk > combatStats(guardian).atk, "equipping Mace raises live ATK", {
  before: combatStats(guardian).atk,
  after: combatStats(withMace).atk,
});
assert(applyEquip({ ...guardian, progress: { ...guardian.progress, arts: [1] } }, ITEMS.iron_sword).equipment.weapon?.id === "iron_sword" && applyEquip(guardian, ITEMS.iron_sword).equipment.weapon?.id !== "iron_sword", "a guardian carries a sword on its trail, and only there");

const mage = createInitialState("mage", true, "pt", "elemental").player;
const withVortex = applyEquip(mage, ITEMS.wand_of_vortex);
assert(combatStats(withVortex).mag > combatStats(mage).mag, "equipping Wand of Vortex raises live MAG");

const assassin = createInitialState("archer", true, "pt", "assassin").player;
assert(combatStats(assassin).arq >= 14, "assassin live ARQ includes the dagger", combatStats(assassin).arq);

const berserker = createInitialState("knight", true, "pt", "berserker").player;
const guardianDelta = levelUpDelta(guardian, 2, 3);
const summary = formatLevelUpSummary(guardianDelta, "pt");
assert(
  summary === "⭐ LEVEL UP! Nível 2 → 3: +6 HP, +3 MP, +1 ATK, +2 DEF, +1 MAG, +1 ARQ, +25 Cap",
  "guardian level-up summary lists exact gains",
  summary,
);
const berserkerDelta = levelUpDelta(berserker, 1, 2);
assert(berserkerDelta.atk === 3 && berserkerDelta.def === 2 && berserkerDelta.hp === 10, "berserker level-up delta matches branch growth", berserkerDelta);

const wolfHit = 6;
const spiderHit = 19;
const berserkerWolf = incomingDamage(berserker, wolfHit);
const guardianWolf = incomingDamage(guardian, wolfHit);
const berserkerSpider = incomingDamage(berserker, spiderHit);
const guardianSpider = incomingDamage(guardian, spiderHit);
assert(berserkerWolf > guardianWolf, "berserker takes more wolf damage than guardian", { berserkerWolf, guardianWolf });
assert(berserkerSpider > guardianSpider, "berserker takes more spider damage than guardian", { berserkerSpider, guardianSpider });
assert(berserkerWolf >= 4, "berserker wolf hits are never near-zero", berserkerWolf);
assert(berserkerSpider >= Math.ceil(guardianSpider * 1.3), "berserker takes about 30-40% more late-game damage than guardian", {
  berserkerSpider,
  guardianSpider,
});
assert(guardian.equipment.shield?.id === "wooden_shield", "guardian wears a shield");
assert(!berserker.equipment.shield, "berserker cannot wear a shield");
assert(combatStats(guardian).def > combatStats(berserker).def, "guardian live DEF beats berserker");
assert(berserker.maxHp < guardian.maxHp, "berserker has less HP than guardian");

function meleePeak(player: PlayerState): number {
  const weapon = player.equippedWeapon;
  return basicAttackDamage(player, weapon?.maxDmg ?? 3, player.level - 1, basicAttackBonus(player));
}

function spellPeak(player: PlayerState): number {
  const spell = BRANCHES[player.branch].spells.find((entry) => entry.kind === "damage");
  if (!spell) return 0;
  return spellHitDamage(spell, spell.maxVal, spellPowerBonus(player, player.equippedWeapon));
}

function healPeak(player: PlayerState): number {
  const spell = BRANCHES[player.branch].spells.find((entry) => entry.kind === "heal");
  return spell ? spell.maxVal : 0;
}

const elemental = createInitialState("mage", true, "pt", "elemental").player;
const curse = createInitialState("mage", true, "pt", "curse").player;
const classic = createInitialState("healer", true, "pt", "classic").player;
const naturalist = createInitialState("healer", true, "pt", "naturalist").player;
const hunter = createInitialState("archer", true, "pt", "hunter").player;

assert(meleePeak(berserker) > meleePeak(guardian), "berserker melee burst beats guardian", {
  berserker: meleePeak(berserker),
  guardian: meleePeak(guardian),
});

function averageHit(player: typeof guardian): number {
  const weapon = player.equippedWeapon;
  const avg = Math.round(((weapon?.minDmg ?? 1) + (weapon?.maxDmg ?? 3)) / 2);
  return basicAttackDamage(player, avg, player.level - 1, basicAttackBonus(player));
}

assert(averageHit(guardian) < averageHit(berserker), "guardian average hit is clearly lower than berserker", {
  guardian: averageHit(guardian),
  berserker: averageHit(berserker),
});
assert(averageHit(guardian) < spellPeak(elemental), "guardian average hit is lower than elemental burst", {
  guardian: averageHit(guardian),
  elemental: spellPeak(elemental),
});
assert(averageHit(guardian) < meleePeak(assassin), "guardian average hit is lower than assassin peak", {
  guardian: averageHit(guardian),
  assassin: meleePeak(assassin),
});
assert((ITEMS.club.maxDmg ?? 0) < (ITEMS.iron_sword.maxDmg ?? 0), "clubs deal less damage than swords");
assert((ITEMS.mace.maxDmg ?? 0) < (ITEMS.hand_axe.maxDmg ?? 0), "even the best club stays below Hand Axe damage");
assert(spellPeak(elemental) > spellPeak(curse) * CURSE_DIRECT, "elemental spell burst beats curse direct damage", {
  elemental: spellPeak(elemental),
  curse: spellPeak(curse),
});
assert(healPeak(classic) > healPeak(naturalist), "classic healer has stronger direct heals than naturalist");
assert(NATURALIST_REGEN > 0, "naturalist keeps combat regen");
assert(meleePeak(assassin) > meleePeak(hunter), "assassin ranged peak beats hunter", {
  assassin: meleePeak(assassin),
  hunter: meleePeak(hunter),
});
assert(incomingDamage(assassin, 8) > incomingDamage(hunter, 8), "assassin is frailer in melee than hunter", {
  assassin: incomingDamage(assassin, 8),
  hunter: incomingDamage(hunter, 8),
});
assert(elemental.maxHp < classic.maxHp, "elemental mage is frailer than classic healer");
assert(curse.maxHp <= elemental.maxHp, "curse mage stays fragile");
assert(classic.maxHp > elemental.maxHp, "classic healer has medium survivability above mages");

const profiles = branches.map(({ vocation, branch }) => {
  const player = createInitialState(vocation, true, "pt", branch).player;
  return {
    branch,
    hp: player.maxHp,
    def: combatStats(player).def,
    taken: incomingDamage(player, 10),
    burst: Math.max(meleePeak(player), spellPeak(player)),
  };
});
const taken = new Set(profiles.map((entry) => entry.taken));
const bursts = new Set(profiles.map((entry) => entry.burst));
assert(taken.size >= 3, "the 8 branches have differentiated incoming-damage profiles", profiles);
assert(bursts.size >= 4, "the 8 branches have differentiated burst profiles", profiles);
assert(
  profiles.find((entry) => entry.branch === "berserker")!.taken >
    profiles.find((entry) => entry.branch === "guardian")!.taken,
  "berserker remains the glass cannon versus guardian",
);

if (failed > 0) {
  console.error(`\n${failed} stats/balance test(s) failed`);
  process.exit(1);
}

console.log("\nAll stats and balance tests passed");
