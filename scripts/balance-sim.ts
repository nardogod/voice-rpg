import { BRANCHES, ITEMS, MONSTERS, STARTER_SPELL } from "../src/game/data.ts";
import { createInitialState } from "../src/game/helpers.ts";
import { simulateMonsterTurn } from "../src/game/monsterTurn.ts";
import { trainerCatalogFor } from "../src/game/spells.ts";
import { basicAttackBonus, healPowerBonus, spellPowerBonus, vocationPools } from "../src/game/stats.ts";
import type { BranchId, CombatEffects, GameState, MapMonster, PlayerState, SpellDef } from "../src/game/types.ts";
import { EMPTY_EFFECTS, basicAttackDamage, basicHit, cooldownLeft, dazeAfterHit, decayControlEffects, drainedHealth, sharedLight, effectsAfterCast, shieldHits, spellHit, tickCombatEffects } from "../src/game/vocations.ts";

/** Plays whole fights with the real combat rules, so a class that drifts out of line fails here. */
const FIGHTS = 100;
/** A player heals at the point that suits the class: each fight plan is tried and the best one counts. */
const HEAL_BELOW = [0.35, 0.5, 0.65];

const STEEL = ["steel_helmet", "steel_armor", "steel_legs", "steel_boots"];
const ARCANE = ["arcane_hat", "arcane_robe", "steel_legs", "steel_boots"];
/** What the workshop makes for level 7: the way to beat the boss. */
export const CRAFTED: Record<BranchId, string[]> = {
  guardian: ["orc_helmet", "orc_armor", "orc_legs", "orc_boots", "orc_mace"],
  berserker: ["orc_helmet", "orc_armor", "orc_legs", "orc_boots", "orc_cleaver"],
  elemental: ["silk_hat", "silk_robe", "silk_legs", "silk_boots", "widow_wand"],
  curse: ["silk_hat", "silk_robe", "silk_legs", "silk_boots", "widow_wand"],
  classic: ["silk_hat", "silk_robe", "silk_legs", "silk_boots", "widow_rod"],
  naturalist: ["silk_hat", "silk_robe", "silk_legs", "silk_boots", "widow_rod"],
  assassin: ["orc_helmet", "orc_armor", "orc_legs", "orc_boots", "widow_dagger"],
  hunter: ["orc_helmet", "orc_armor", "orc_legs", "orc_boots", "widow_bow"],
};
export type Gear = boolean | "crafted" | string[];
export const BUILDS: Record<BranchId, { gear: string[]; weapon: string }> = {
  guardian: { gear: STEEL, weapon: "mace" },
  berserker: { gear: STEEL, weapon: "steel_sword" },
  elemental: { gear: ARCANE, weapon: "wand_of_dragonbreath" },
  curse: { gear: ARCANE, weapon: "wand_of_dragonbreath" },
  classic: { gear: ARCANE, weapon: "moonlight_rod" },
  naturalist: { gear: ARCANE, weapon: "moonlight_rod" },
  assassin: { gear: STEEL, weapon: "wolf_dagger" },
  hunter: { gear: STEEL, weapon: "elven_bow" },
};

let seed = 11;
function random(): number {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const roll = (min: number, max: number) => min + Math.floor(random() * (max - min + 1));

/** `spells` false is a player who never visits the Spell Trainer. */
export function hero(branch: BranchId, level: number, forge: number, geared: Gear, spells = true): PlayerState {
  const p = { ...createInitialState(BRANCHES[branch].vocation, true, "pt", branch).player, level, x: 5, y: 5 };
  if (geared) {
    const ids = Array.isArray(geared) ? geared : geared === "crafted" ? CRAFTED[branch] : [...BUILDS[branch].gear, BUILDS[branch].weapon];
    const [head, armor, legs, boots, weapon] = ids.map((id) => ITEMS[id]);
    p.equipment = { ...p.equipment, head, armor, legs, boots, weapon };
    p.equippedWeapon = weapon;
  }
  const worn = Object.values(p.equipment).flatMap((item) => (item ? [[item.id, forge] as const] : []));
  p.progress = { ...p.progress, forge: Object.fromEntries(worn) };
  const pools = vocationPools(p);
  const learned = trainerCatalogFor(p).flatMap((offer) => (spells && offer.requiredLevel <= level ? [offer.spell.id] : []));
  return { ...p, learnedSpells: [STARTER_SPELL.id, ...learned], maxHp: pools.maxHp, hp: pools.maxHp, maxMana: pools.maxMana, mana: pools.maxMana };
}

/** Health left in percent, or -1 for a defeat. */
function fight(start: PlayerState, monsterId: string, healBelow: number, potions: number, scale = 1): number {
  let h = start;
  let left = potions;
  const maxHp = Math.round(MONSTERS[monsterId].maxHp * scale);
  let m: MapMonster = { uid: "t", templateId: monsterId, x: 6, y: 5, hp: maxHp, maxHp };
  let fx: CombatEffects = EMPTY_EFFECTS;
  const known: SpellDef[] = [STARTER_SPELL, ...BRANCHES[h.branch].spells].filter((spell) => h.learnedSpells.includes(spell.id));

  for (let turn = 0; turn < 200; turn += 1) {
    let spelled = false;
    for (const spell of known) {
      const wanted = spell.kind === "shield" ? h.shieldTurns <= 0 : spell.kind === "buff" && fx.rageTicks <= 0;
      if (!wanted || m.hp < m.maxHp * 0.25 || h.mana < spell.manaCost || cooldownLeft(fx, spell.id) > 0) continue;
      h = { ...h, mana: h.mana - spell.manaCost, shieldTurns: spell.kind === "shield" ? shieldHits(spell) : h.shieldTurns };
      fx = effectsAfterCast(fx, spell);
    }
    for (let action = 0; action < 2; action += 1) {
      const ready = known.filter((spell) => !spelled && h.mana >= spell.manaCost && cooldownLeft(fx, spell.id) === 0);
      const pay = (spell: SpellDef) => {
        spelled = true;
        h = { ...h, mana: h.mana - spell.manaCost };
        fx = effectsAfterCast(fx, spell);
      };
      const heal = ready.filter((spell) => spell.kind === "heal").sort((a, b) => b.maxVal - a.maxVal)[0];
      const hurt = h.hp < h.maxHp * healBelow;
      const blind = ready.find((spell) => spell.effect === "blind");
      if (blind && fx.blindTicks < 1) {
        pay(blind);
        continue;
      }
      if (hurt && heal) {
        pay(heal);
        h = { ...h, hp: Math.min(h.maxHp, h.hp + roll(heal.minVal, heal.maxVal) + healPowerBonus(h)) };
        continue;
      }
      if (hurt && left > 0) {
        left -= 1;
        h = { ...h, hp: Math.min(h.maxHp, h.hp + 20) };
        continue;
      }
      const weapon = h.equippedWeapon!;
      const power = spellPowerBonus(h, weapon);
      const basic = basicHit(fx, basicAttackDamage(h, roll(weapon.minDmg, weapon.maxDmg), 0, basicAttackBonus(h)), weapon.element, monsterId);
      const worth = (spell: SpellDef) =>
        spellHit(fx, spell, m, (spell.minVal + spell.maxVal) / 2, power) +
        (spell.effect === "poison" && fx.poisonTicks < 1 ? 9 : 0) +
        (spell.effect === "bleed" && fx.bleedTicks < 1 ? 12 : 0) +
        (spell.effect === "burn" && fx.burnTicks < 1 ? 15 : 0) +
        (spell.effect === "weaken" && fx.weakTicks < 1 ? 15 : 0) +
        (spell.effect === "mark" && fx.markTicks < 1 ? 20 : 0) +
        (spell.effect === "drain" && hurt ? 20 : 0) +
        (spell.effect === "snare" && fx.snareTicks < 1 ? 30 : 0) +
        (spell.effect === "stun" && fx.foeCharge > 0 ? 40 : 0) +
        (spell.effect === "entangle" && fx.blindTicks < 1 ? 35 : 0) +
        (spell.effect === "blind" && fx.blindTicks < 1 ? 60 : 0);
      const best = ready.filter((spell) => spell.kind === "damage").sort((a, b) => worth(b) - worth(a))[0];
      let dmg = basic;
      if (best && worth(best) > basic) {
        dmg = spellHit(fx, best, m, roll(best.minVal, best.maxVal), power);
        pay(best);
        h = { ...h, hp: Math.min(h.maxHp, h.hp + drainedHealth(best, dmg) + sharedLight(h, best, dmg)) };
      } else if (weapon.stun) {
        fx = dazeAfterHit(fx, h, monsterId, random);
      }
      m = { ...m, hp: Math.max(0, m.hp - dmg) };
      if (m.hp === 0) return Math.round((h.hp / h.maxHp) * 100);
    }
    const state = { player: h, monsters: [m], activeMonsterUid: "t", effects: fx } as unknown as GameState;
    const ticked = tickCombatEffects(state, "pt").state;
    h = ticked.player;
    m = ticked.monsters[0];
    fx = ticked.effects;
    if (!m || m.hp <= 0) return Math.round((h.hp / h.maxHp) * 100);
    const reply = simulateMonsterTurn({ player: h, monster: m, monsters: [m], effects: fx, rollAtk: (min, max) => Math.round(roll(min, max) * scale) });
    h = reply.player;
    m = reply.monster;
    fx = decayControlEffects(reply.effects);
    if (h.dead) return -1;
    if (m.hp <= 0) return Math.round((h.hp / h.maxHp) * 100);
  }
  return -1;
}

export interface Outcome {
  /** Fights won, in percent. */
  win: number;
  /** Average health left after a win, in percent. */
  left: number;
}

export function outcome(branch: BranchId, monsterId: string, level: number, forge: number, geared: Gear, spells = true): Outcome {
  const start = hero(branch, level, forge, geared, spells);
  return HEAL_BELOW.map((limit) => {
    const wins: number[] = [];
    for (let i = 0; i < FIGHTS; i += 1) {
      const left = fight(start, monsterId, limit, geared ? 3 : 1);
      if (left >= 0) wins.push(left);
    }
    return {
      win: Math.round((wins.length / FIGHTS) * 100),
      left: wins.length > 0 ? Math.round(wins.reduce((sum, left) => sum + left, 0) / wins.length) : 0,
    };
  }).sort((a, b) => b.win - a.win || b.left - a.left)[0];
}

/** Share of fights won against an orc made stronger or weaker by `scale`: a yardstick for single spells. */
export function winShare(start: PlayerState, scale: number): number {
  return Math.max(
    ...HEAL_BELOW.map((limit) => {
      let won = 0;
      for (let i = 0; i < 40; i += 1) if (fight(start, "orc", limit, 1, scale) >= 0) won += 1;
      return won / 40;
    }),
  );
}

/**
 * How strong an orc this character can take on. Clever monsters make single results jumpy, so this
 * adds up the wins over a whole range of orcs instead of looking for one tipping point.
 */
export function strength(player: PlayerState): number {
  const STEP = 1.1;
  let reach = 0.25;
  let lost = 0;
  for (let scale = 0.25; scale < 4 && lost < 3; scale *= STEP) {
    const share = winShare(player, scale);
    reach *= STEP ** share;
    lost = share === 0 ? lost + 1 : 0;
  }
  return reach;
}
