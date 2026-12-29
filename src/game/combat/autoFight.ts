import { armInHand } from "./shieldArm";
import { at } from "../content/world";
import { actionsPerTurn, shootsFromAfar, weaponRange } from "./combat";
import { BRANCHES, MONSTERS, STARTER_SPELL } from "../content/data";
import { scaledMonsterAttack, simulateMonsterTurn } from "./monsterTurn";
import { healOver } from "./overheal";
import { hasLearnedSpell } from "../player/spells";
import { basicAttackBonus, healPowerBonus, incomingDamage, spellPowerBonus } from "./stats";
import type { CombatEffects, GameState, MapMonster, PlayerState } from "../types";
import { EMPTY_EFFECTS, basicAttackDamage, basicHit, cooldownLeft, dazeAfterHit, decayControlEffects, drainedHealth, effectsAfterCast, DETONATOR, MAX_CURSES, curseDamage, lacksCurses, layCurse, madnessHeal, ownPrice, spendFocus, sharedLight, shieldHits, spellHit, tickCombatEffects } from "./vocations";

/**
 * Plays a whole fight by itself, with the same rules a player meets. The AFK dungeons and the
 * balance tests both use it, so what the odds promise is what the game would do.
 */
export interface AutoFightPlan {
  random: () => number;
  /** Share of health below which it heals. */
  healBelow: number;
  healthPotions: number;
  manaPotions?: number;
  healthPerPotion?: number;
  manaPerPotion?: number;
  /** Makes the monster bigger and stronger, or the reverse. */
  scale?: number;
  /** More health alone, on top of `scale`. */
  bulk?: number;
  /** How much the character's hits and the monster's hits are worth, for the way of fighting. */
  dealt?: number;
  taken?: number;
}

export interface AutoFightResult {
  won: boolean;
  player: PlayerState;
  turns: number;
  healthPotions: number;
  manaPotions: number;
}

export function autoFight(start: PlayerState, monsterId: string, plan: AutoFightPlan): AutoFightResult {
  const { random, healBelow, scale = 1, bulk = 1, dealt = 1, taken = 1, healthPerPotion = 20, manaPerPotion = 20 } = plan;
  const roll = (min: number, max: number) => min + Math.floor(random() * (max - min + 1));
  // The Hunter opens from bow range, on a straight stretch of open ground.
  const afar = shootsFromAfar(start);
  let h = afar ? { ...start, ...at("vale", 22, 28) } : start;
  let health = plan.healthPotions;
  let manaLeft = plan.manaPotions ?? 0;
  const maxHp = Math.round(MONSTERS[monsterId].maxHp * scale * bulk);
  let m: MapMonster = { uid: "t", templateId: monsterId, x: h.x + (afar ? Math.min(4, weaponRange(armInHand(start))) : 1), y: h.y, hp: maxHp, maxHp };
  let fx: CombatEffects = EMPTY_EFFECTS;
  const known = [STARTER_SPELL, ...BRANCHES[h.branch].spells].filter((spell) => hasLearnedSpell(h, spell.id));
  const thirsty = Math.max(0, ...known.filter((spell) => spell.kind === "damage").map((spell) => spell.manaCost));
  let turns = 0;
  const end = (won: boolean): AutoFightResult => ({ won, player: { ...h, x: start.x, y: start.y }, turns, healthPotions: plan.healthPotions - health, manaPotions: (plan.manaPotions ?? 0) - manaLeft });

  while (turns < 200) {
    turns += 1;
    let spelled = false;
    // The extra action is a plain shot, whatever the other two were.
    const shoot = () => {
      const weapon = armInHand(h);
      const hit = basicHit(fx, basicAttackDamage(h, roll(weapon?.minDmg ?? 1, weapon?.maxDmg ?? 3), 0, basicAttackBonus(h)), weapon?.element, monsterId);
      fx = spendFocus(fx);
      m = { ...m, hp: Math.max(0, m.hp - Math.max(1, Math.round(hit * dealt))) };
    };
    // Ticks of haste count from the turn after the cast.
    const actions = Math.min(3, actionsPerTurn(h) + (fx.hasteTicks > 0 ? 1 : 0));
    const wantsBuff = (spell: (typeof known)[number]) => {
      if (spell.effect === "prism") return fx.prismTicks <= 0 && Boolean(MONSTERS[monsterId].magic);
      if (spell.effect === "reflect") return fx.mirrorTicks <= 0;
      if (spell.effect === "undying") return h.hp <= Math.min(h.maxHp * 0.6, incomingDamage(h, scaledMonsterAttack(MONSTERS[monsterId].maxAtk * scale * taken)) * 2.4);
      if (spell.effect === "haste") return fx.hasteTicks <= 0;
      if (spell.effect === "ally") return fx.allyTicks <= 0;
      if (spell.effect === "focus" || spell.effect === "vanish") return fx.focus <= 0 && fx.blindTicks <= 0;
      if (spell.effect === "meditate") return h.mana < h.maxMana * 0.7;
      if (spell.effect === "tap") return h.mana < h.maxMana * 0.7 && h.hp > h.maxHp * 0.6;
      return fx.rageTicks <= 0;
    };
    for (const spell of known) {
      const wanted = spell.kind === "shield" ? h.shieldTurns <= 0 : spell.kind === "buff" && wantsBuff(spell);
      if (!wanted || fx.muteTicks > 0 || (m.hp < m.maxHp * 0.25 && spell.effect !== "undying") || h.mana < spell.manaCost || cooldownLeft(fx, spell.id) > 0) continue;
      h = { ...h, mana: h.mana - spell.manaCost, shieldTurns: spell.kind === "shield" ? shieldHits(spell) : h.shieldTurns };
      h = ownPrice(h, spell);
      fx = effectsAfterCast(fx, spell, h, monsterId);
    }
    for (let action = 0; action < actions - (fx.slowTicks > 0 ? 1 : 0); action += 1) {
      if (action === 2) { shoot(); if (m.hp === 0) return end(true); continue; }
      const ready = known.filter((spell) => !spelled && fx.muteTicks === 0 && h.mana >= spell.manaCost && cooldownLeft(fx, spell.id) === 0 && !lacksCurses(h, fx, spell));
      const pay = (spell: (typeof known)[number]) => {
        spelled = true;
        h = ownPrice({ ...h, mana: h.mana - spell.manaCost }, spell);
        fx = effectsAfterCast(fx, spell, h, monsterId);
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
        h = healOver(h, roll(heal.minVal, heal.maxVal) + healPowerBonus(h)).player;
        continue;
      }
      if (hurt && health > 0) {
        health -= 1;
        h = { ...h, hp: Math.min(h.maxHp, h.hp + healthPerPotion) };
        continue;
      }
      if (manaLeft > 0 && action === 1 && h.mana < thirsty && h.mana + manaPerPotion <= h.maxMana) {
        manaLeft -= 1;
        h = { ...h, mana: h.mana + manaPerPotion };
        continue;
      }
      const weapon = armInHand(h);
      const power = spellPowerBonus(h, weapon);
      const basic = basicHit(fx, basicAttackDamage(h, roll(weapon?.minDmg ?? 1, weapon?.maxDmg ?? 3), 0, basicAttackBonus(h)), weapon?.element, monsterId);
      const worth = (spell: (typeof known)[number]) =>
        spellHit(fx, spell, m, (spell.minVal + spell.maxVal) / 2, power, h) +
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
      // Blowing up fewer than four curses only pays when it ends the fight.
      const ripe = (spell: (typeof known)[number]) => h.branch !== "curse" || spell.id !== DETONATOR || fx.curseStacks >= 4 || worth(spell) >= m.hp;
      const best = ready.filter((spell) => spell.kind === "damage" && ripe(spell)).sort((a, b) => worth(b) - worth(a))[0];
      let dmg = basic;
      // A curse more is worth its bites over the next turns.
      const curses = h.branch === "curse" && fx.curseStacks < MAX_CURSES ? (curseDamage(h, { ...fx, curseStacks: 1 }, monsterId) || 1) * 4 : 0;
      if (best && worth(best) > basic + curses) {
        dmg = spellHit(fx, best, m, roll(best.minVal, best.maxVal), power, h);
        pay(best);
        h = { ...h, hp: Math.min(h.maxHp, h.hp + drainedHealth(best, dmg, h) + sharedLight(h, best, dmg)) };
      } else {
        if (weapon?.stun) fx = dazeAfterHit(fx, h, monsterId, random);
        fx = layCurse(spendFocus(fx), h);
      }
      h = { ...h, hp: Math.min(h.maxHp, h.hp + madnessHeal(h, dmg)) };
      m = { ...m, hp: Math.max(0, m.hp - (dealt === 1 ? dmg : Math.max(1, Math.round(dmg * dealt)))) };
      if (m.hp === 0) return end(true);
    }
    const ticked = tickCombatEffects({ player: h, monsters: [m], activeMonsterUid: "t", effects: fx } as unknown as GameState, "pt").state;
    h = ticked.player;
    m = ticked.monsters[0];
    fx = ticked.effects;
    if (!m || m.hp <= 0) return end(true);
    const reply = simulateMonsterTurn({ player: h, monster: m, monsters: [m], effects: fx, rollAtk: (min, max) => Math.round(roll(min, max) * scale * taken) });
    h = reply.player;
    m = reply.monster;
    fx = decayControlEffects(reply.effects);
    if (h.dead || h.hp <= 0) return end(false);
    if (m.hp <= 0) return end(true);
  }
  return end(false);
}
