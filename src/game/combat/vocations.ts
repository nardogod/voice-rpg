import { onPath, pathCooldown, pathPower, pierces } from "./paths";
import { BRANCHES, MONSTERS, VOCATIONS } from "../content/data";
import {
  addInventoryItem,
  applyEquip,
  unequipBerserkerShield,
  isCityZone,
  inventoryQty,
  ownedEntries,
  normalizeText,
} from "../helpers";
import { TEST_ALLOW_VOCATION_SWITCH } from "../content/config";
import { elementFactor, spellElement } from "./elements";
import type {
  BranchDef,
  BranchId,
  CombatEffects,
  GameState,
  Lang,
  PlayerState,
  SpellDef,
  VocationId, DamageElement } from "../types";
import { fadeOverheal, healOver } from "./overheal";
import { forgeLevel } from "../player/progress";
import { perkSum } from "../player/mastery";
import { magicSkillBonus } from "../player/skills";
import { combatStats, vocationPools } from "./stats";
import { ensureGuardianClub, stashWorn, unequipIllegalWeapon } from "./weapons";

export const POISON_DAMAGE = 3;
export const POISON_TICKS = 3;
export const BLEED_DAMAGE = 4;
export const BLEED_TICKS = 3;
export const BLIND_TURNS = 2;
export const SNARE_TURNS = 2;
export const NATURALIST_REGEN = 2;

/** Every two magic levels, the Naturalist closes one more point of wounds a turn. */
export function naturalRegen(player: PlayerState): number {
  return NATURALIST_REGEN + Math.floor(magicSkillBonus(player) / 2);
}
export const BURN_DAMAGE = 5;
export const REGEN_HEAL = 6;
export const EFFECT_TURNS = 3;
export const WEAKEN_TURNS = 2;
/** Skills with a weapon carry a fight; plain swings alone do not. */
export const BASIC_SCALE = 0.7;
export const RAGE_BONUS = 1.5;
export const MARK_BONUS = 1.3;
/** Below this share of its health, a monster takes double damage from finishing blows. */
export const EXECUTE_BELOW = 0.4;
/** Share of a hit that gets past a raised guard. */
export const GUARDED = 0.5;
export const VENOM_DAMAGE = 4;
export const GUARDIAN_DEFENSE = 3;
export const BERSERKER_ATTACK = 2;

export const EMPTY_EFFECTS: CombatEffects = {
  curseStacks: 0,
  curseTicks: 0,
  poisonBites: false,
  fleeTries: 0,
  poisonTicks: 0,
  bleedTicks: 0,
  blindTicks: 0,
  snareTicks: 0,
  burnTicks: 0,
  weakTicks: 0,
  markTicks: 0,
  rageTicks: 0,
  regenTicks: 0,
  foeGuard: 0,
  foeCharge: 0,
  foeRage: 0,
  foeTurns: 0,
  webTicks: 0,
  dazeActions: 0,
  venomTicks: 0,
  slowTicks: 0,
  minionTicks: 0,
  mirrorTicks: 0,
  undyingTicks: 0,
  hasteTicks: 0,
  allyTicks: 0,
  focus: 0,
  sapTicks: 0,
  muteTicks: 0,
  foeFuse: 0,
  foeFled: 0,
  prismTicks: 0,
  prismShare: 0,
  prismMana: false,
  cooldowns: {},
};

export const VOCATION_IDS: VocationId[] = ["knight", "mage", "healer", "archer"];
export const BRANCH_IDS: BranchId[] = [
  "guardian",
  "berserker",
  "elemental",
  "curse",
  "classic",
  "naturalist",
  "assassin",
  "hunter",
];

const LEGACY_VOCATIONS: Record<string, VocationId> = {
  knight: "knight",
  paladin: "archer",
  sorcerer: "mage",
  druid: "healer",
  mage: "mage",
  healer: "healer",
  archer: "archer",
};

const VOCATION_ALIASES: Array<{ vocation: VocationId; names: string[] }> = [
  { vocation: "knight", names: ["knight", "cavaleiro"] },
  { vocation: "mage", names: ["mage", "mago", "sorcerer", "feiticeiro"] },
  { vocation: "healer", names: ["healer", "curandeiro", "druid", "druida"] },
  { vocation: "archer", names: ["archer", "arqueiro", "paladin", "paladino"] },
];

const BRANCH_ALIASES: Array<{ branch: BranchId; names: string[] }> = [
  { branch: "guardian", names: ["guardian", "guardiao"] },
  { branch: "berserker", names: ["berserker"] },
  { branch: "elemental", names: ["elemental"] },
  { branch: "curse", names: ["curse", "maldicao"] },
  { branch: "classic", names: ["classic healer", "classic", "curandeiro classico"] },
  { branch: "naturalist", names: ["naturalist", "naturalista"] },
  { branch: "assassin", names: ["assassin", "assassino", "assassina"] },
  { branch: "hunter", names: ["hunter", "cacador"] },
];

export function isVocationId(value: string | null | undefined): value is VocationId {
  return VOCATION_IDS.includes(value as VocationId);
}

export function isBranchId(value: string | null | undefined): value is BranchId {
  return BRANCH_IDS.includes(value as BranchId);
}

export function migrateVocationId(value: string | null | undefined): VocationId | null {
  if (!value) return null;
  return LEGACY_VOCATIONS[value] ?? null;
}

export function defaultBranchFor(vocation: VocationId): BranchId {
  return VOCATIONS[vocation].defaultBranch;
}

export function migrateBranchId(vocation: VocationId, value: string | null | undefined): BranchId {
  // The Assassin took the place of the Sniper.
  if (value === "sniper") return migrateBranchId(vocation, "assassin");
  if (isBranchId(value) && BRANCHES[value].vocation === vocation) return value;
  return defaultBranchFor(vocation);
}

export function getBranch(branch: BranchId): BranchDef {
  return BRANCHES[branch];
}

export function activeSpells(player: PlayerState): BranchDef["spells"] {
  return BRANCHES[player.branch].spells;
}

export function branchAttackBonus(branch: BranchId): number {
  return branch === "berserker" ? BERSERKER_ATTACK : 0;
}

export function branchDefenseBonus(branch: BranchId): number {
  return branch === "guardian" ? GUARDIAN_DEFENSE : 0;
}

export function applySpellEffects(effects: CombatEffects, spell: SpellDef): CombatEffects {
  if (spell.effect === "poison") return { ...effects, poisonTicks: POISON_TICKS };
  if (spell.effect === "bleed") return { ...effects, bleedTicks: BLEED_TICKS };
  if (spell.effect === "blind") return { ...effects, blindTicks: BLIND_TURNS };
  if (spell.effect === "snare") return { ...effects, snareTicks: SNARE_TURNS };
  if (spell.effect === "stun" || spell.effect === "entangle") return { ...effects, blindTicks: Math.max(1, effects.blindTicks) };
  if (spell.effect === "burn") return { ...effects, burnTicks: EFFECT_TURNS };
  if (spell.effect === "weaken") return { ...effects, weakTicks: WEAKEN_TURNS };
  if (spell.effect === "mark") return { ...effects, markTicks: EFFECT_TURNS };
  if (spell.effect === "rage") return { ...effects, rageTicks: EFFECT_TURNS };
  if (spell.effect === "reflect") return { ...effects, mirrorTicks: EFFECT_TURNS + 1 };
  if (spell.id === "final_oath") return { ...effects, undyingTicks: 3, rageTicks: 3 };
  if (spell.effect === "undying") return { ...effects, undyingTicks: 3 };
  // The turn it is cast in does not count.
  if (spell.effect === "haste") return { ...effects, hasteTicks: EFFECT_TURNS + 1 };
  if (spell.effect === "ally") return { ...effects, allyTicks: ALLY_TURNS };
  if (spell.effect === "focus") return { ...effects, focus: 1 };
  if (spell.effect === "vanish") return { ...effects, focus: 1, blindTicks: Math.max(1, effects.blindTicks) };
  if (spell.effect === "cleanse") return { ...effects, venomTicks: 0, webTicks: 0, slowTicks: 0, sapTicks: 0, muteTicks: 0 };
  if (spell.effect === "combust") return { ...effects, burnTicks: 0, weakTicks: 0, snareTicks: 0, poisonTicks: 0 };
  if (spell.effect === "regen") return { ...effects, regenTicks: EFFECT_TURNS };
  return effects;
}

/** Share of a blow that a mirror sends back. */
export const mirrorShare = (player: PlayerState): number => (player.branch === "guardian" ? 1 : 0.5);
export const ALLY_TURNS = 4;
export const FOCUS_BONUS = 1.5;
export const COMBUST_BONUS = 1.6;
/** What is left of the player's strength while a monster saps it. */
export const SAPPED = 0.75;

/** What a blow deals once the player's own state is counted. */
const ownFactor = (effects: CombatEffects): number => (effects.focus > 0 ? FOCUS_BONUS : 1) * (effects.sapTicks > 0 ? SAPPED : 1);

/** The blow is spent, whether it was a weapon or a spell. */
export const spendFocus = (effects: CombatEffects): CombatEffects => (effects.focus > 0 ? { ...effects, focus: 0 } : effects);

/** What a spell takes from the caster, or gives, besides its mana. Health paid this way never kills. */
export function ownPrice(player: PlayerState, spell: SpellDef): PlayerState {
  const pay = (share: number) => Math.max(1, player.hp - Math.ceil(player.maxHp * share));
  const fill = (share: number) => Math.min(player.maxMana, player.mana + Math.round(player.maxMana * share));
  if (spell.effect === "sacrifice") return { ...player, hp: pay(0.12) };
  if (spell.effect === "tap") return { ...player, hp: pay(0.12), mana: fill(0.3) };
  if (spell.effect === "meditate") return { ...player, mana: fill(0.3) };
  if (spell.id === "final_oath") return { ...player, hp: Math.min(player.maxHp, player.hp + Math.ceil(player.maxHp * 0.25)) };
  if (spell.effect === "undying") return { ...player, hp: Math.min(player.maxHp, player.hp + Math.ceil(player.maxHp * 0.7)) };
  return player;
}

export const ALLY_NAMES: Partial<Record<BranchId, { pt: string; en: string; element: DamageElement }>> = {
  curse: { pt: "A sombra", en: "The shade", element: "death" },
  naturalist: { pt: "A fera do bosque", en: "The beast of the grove", element: "earth" },
  hunter: { pt: "O falcão", en: "The hawk", element: "physical" },
};

/** One strike of the ally. It learns from whoever called it. */
export function allyHit(player: PlayerState, templateId?: string): number {
  const stats = combatStats(player);
  return Math.max(1, Math.round((8 + (player.vocation === "archer" ? stats.arq : stats.mag) / 5) * elementFactor(ALLY_NAMES[player.branch]?.element ?? "physical", templateId)));
}

/** Ten turns, five of the player and five of the monster. It outlives a fight, so it covers two short ones at most. */
export const PRISM_TURNS = 10;

/** Share of the monsters' magic a Prism stops: 30% at first, all of it only for a master. */
export function prismShare(player: PlayerState): number {
  return Math.min(1, 0.3 + magicSkillBonus(player) * 0.02);
}

export function raisePrism(effects: CombatEffects, share: number, own = false): CombatEffects {
  return { ...effects, prismTicks: PRISM_TURNS, prismShare: share, prismMana: own };
}

/** What is left when a fight ends. */
export function effectsAfterFight(before: CombatEffects, cooldowns = before.cooldowns): CombatEffects {
  const next = { ...EMPTY_EFFECTS, cooldowns: tickCooldowns(cooldowns) };
  return before.prismTicks > 0 ? { ...next, prismTicks: before.prismTicks, prismShare: before.prismShare, prismMana: before.prismMana } : next;
}

/** One turn of waiting. The blow that ends a fight ends a turn as well. */
export const tickCooldowns = (cooldowns: CombatEffects["cooldowns"]): CombatEffects["cooldowns"] =>
  Object.fromEntries(Object.entries(cooldowns).flatMap(([id, left]) => (left > 1 ? [[id, left - 1]] : [])));

/** Spells recharge in and out of a fight. With nobody to fight, a turn is this long. */
export const IDLE_TURN_MS = 4000;

export const MAX_CURSES = 5;
/** Without a new curse or spell for this many turns, all of them fall. */
export const CURSE_TURNS = 3;
/** The Curse kills slowly: spells and wand do this much of their damage at once. */
export const CURSE_DIRECT = 0.55;

/** Every hit of the wand lays one more curse, and every spell keeps them alive. */
export function layCurse(effects: CombatEffects, player: PlayerState, stacks = 1): CombatEffects {
  if (player.branch !== "curse") return effects;
  const curseStacks = Math.min(MAX_CURSES, effects.curseStacks + stacks);
  return curseStacks > 0 ? { ...effects, curseStacks, curseTicks: CURSE_TURNS } : effects;
}

/** Magic level makes the curses bite harder, and past level 18 so does each level. */
function curseBite(player: PlayerState, stacks: number, templateId?: string): number {
  const each = 0.2 + combatStats(player).mag / 120 + magicSkillBonus(player) * 0.1 + Math.max(0, player.level - 18) * 0.5;
  return each * stacks * elementFactor("death", templateId);
}

/** What the curses take each time the monster acts. */
export function curseDamage(player: PlayerState, effects: CombatEffects, templateId?: string): number {
  if (player.branch !== "curse" || effects.curseStacks === 0) return 0;
  return Math.max(1, Math.round(curseBite(player, effects.curseStacks, templateId)));
}

/** The Curse's poison hurts on both actions of the monster, next to the curses. */
export function poisonBite(player: PlayerState, effects: CombatEffects, templateId?: string): number {
  return player.branch === "curse" && effects.poisonBites ? Math.max(1, Math.round(perTurn(POISON_DAMAGE, player.level) * 0.9 * elementFactor("earth", templateId))) : 0;
}

/** Blowing up the curses pays more than letting them run out, and leaves the monster clean. */
export const DETONATOR = "plague";
export const DETONATE_NEEDS = 2;
const DETONATE_BITES = CURSE_TURNS * 2 * 1.3;

export function detonation(player: PlayerState | undefined, effects: CombatEffects, spell: SpellDef, templateId?: string): number {
  return player?.branch === "curse" && spell.id === DETONATOR && effects.curseStacks >= DETONATE_NEEDS ? Math.ceil(Math.max(curseDamage(player, effects, templateId) * CURSE_TURNS * 2, curseBite(player, effects.curseStacks, templateId) * DETONATE_BITES)) : 0;
}

export function lacksCurses(player: PlayerState, effects: CombatEffects, spell: SpellDef): boolean {
  return player.branch === "curse" && spell.id === DETONATOR && effects.curseStacks < DETONATE_NEEDS;
}

const CONTROL: Partial<Record<string, "blindTicks" | "snareTicks" | "weakTicks">> = { blind: "blindTicks", snare: "snareTicks", weaken: "weakTicks" };

/** Control never fails in the hands of the Curse: magic level makes it last. Bosses shake it off sooner. */
function lastingControl(before: CombatEffects, next: CombatEffects, spell: SpellDef, caster: PlayerState, templateId?: string): CombatEffects {
  const field = spell.effect ? CONTROL[spell.effect] : undefined;
  if (caster.branch !== "curse" || !field) return next;
  if (templateId && MONSTERS[templateId].boss) return { ...next, [field]: Math.max(before[field], 1) };
  return { ...next, [field]: next[field] + Math.min(2, Math.floor(magicSkillBonus(caster) / 6)) };
}

/** What a cast in combat leaves behind: its effect and the wait until it is ready again. */
export function effectsAfterCast(effects: CombatEffects, spell: SpellDef, caster?: PlayerState, templateId?: string): CombatEffects {
  let next = applySpellEffects(spell.kind === "damage" ? spendFocus(effects) : effects, spell);
  if (caster && spell.effect === "prism") next = raisePrism(next, prismShare(caster), true);
  if (caster?.branch === "curse" && spell.id === DETONATOR) next = { ...next, curseStacks: 0, curseTicks: 0 };
  if (caster?.branch === "elemental" && caster.progress.path === "ice" && spellElement(spell) === "ice") next = { ...next, weakTicks: spell.effect === "weaken" ? next.weakTicks + 1 : next.weakTicks, snareTicks: spell.effect === "snare" ? next.snareTicks + 1 : next.snareTicks };
  if (caster) next = layCurse(lastingControl(effects, next, spell, caster, templateId), caster, 0);
  return startCooldown(next, spell, caster);
}

export function startCooldown(effects: CombatEffects, spell: SpellDef, caster?: PlayerState): CombatEffects {
  return spell.cooldown ? { ...effects, cooldowns: { ...effects.cooldowns, [spell.id]: pathCooldown(caster, spell, spellElement(spell)) } } : effects;
}

export function cooldownLeft(effects: CombatEffects, spellId: string): number {
  return effects.cooldowns[spellId] ?? 0;
}

/** Shields count monster hits, and a monster acts twice per turn. */
export function shieldHits(spell: SpellDef): number {
  return (spell.turns ?? 1) * 2;
}

function perTurn(base: number, level: number): number {
  return base + Math.floor((level - 1) / 2);
}

/** Guard and elements decide how much of a hit a monster takes. Energy goes straight through a guard. */
export function foeFactor(effects: CombatEffects, element: DamageElement, templateId?: string, through = false): number {
  const factor = elementFactor(element, templateId);
  return (effects.foeGuard > 0 && element !== "energy" ? GUARDED : 1) * (through ? Math.max(1, factor) : factor);
}

/** Final damage of a basic attack once buffs, marks and the monster are counted. */
export function basicHit(effects: CombatEffects, damage: number, element: DamageElement = "physical", templateId?: string): number {
  return Math.max(
    1,
    Math.round(damage * (effects.rageTicks > 0 ? RAGE_BONUS : 1) * (effects.markTicks > 0 ? MARK_BONUS : 1) * ownFactor(effects) * foeFactor(effects, element, templateId)),
  );
}

/** Share of the stuns that cost the monster both actions instead of one. */
export const LONG_DAZE = 0.35;

/** Chance in percent that a hit with this weapon stuns: a better club, forge levels and stars raise it. */
export function stunChance(player: PlayerState, weapon = player.equippedWeapon): number {
  if (!weapon?.stun) return 0;
  return weapon.stun + perkSum(player, "stun") + forgeLevel(player, weapon) + (player.progress?.quality[weapon.id] ?? 0);
}

/** A club hit may cost the monster one or both of its next actions. A boss resists half of them and never loses both. */
export function dazeAfterHit(effects: CombatEffects, player: PlayerState, templateId: string, random: () => number = Math.random): CombatEffects {
  const boss = Boolean(MONSTERS[templateId].boss);
  if (random() * 100 >= stunChance(player) * (boss ? 0.5 : 1)) return effects;
  const lost = random() < LONG_DAZE && !boss ? 2 : 1;
  return lost > effects.dazeActions ? { ...effects, dazeActions: lost } : effects;
}

/** Poison damage the Guardian's shield returns for each attack that lands: forge levels and stars add to it. */
export function thornDamage(player: PlayerState, templateId?: string): number {
  const { shield } = player.equipment;
  if (!shield?.thorns || player.branch !== "guardian") return 0;
  const base = shield.thorns + perkSum(player, "thorns") + forgeLevel(player, shield) + (player.progress?.quality[shield.id] ?? 0);
  return Math.max(1, Math.round(base * elementFactor("earth", templateId)));
}

/** Final damage of a spell and how much of it returns as health. */
export function spellHit(
  effects: CombatEffects,
  spell: SpellDef,
  monster: { hp: number; maxHp: number; templateId?: string },
  rolled: number,
  bonus: number,
  caster?: PlayerState,
): number {
  const finishing = spell.effect === "execute" && monster.hp <= monster.maxHp * EXECUTE_BELOW ? 2 : 1;
  const fuelled = spell.effect === "combust" && (effects.burnTicks > 0 || effects.weakTicks > 0 || effects.snareTicks > 0 || effects.poisonTicks > 0) ? COMBUST_BONUS : 1;
  return Math.round(spellHitDamage(spell, rolled, bonus) * fuelled * ownFactor(effects) * (1 + (caster ? perkSum(caster, "spell") : 0) / 100) * (caster?.branch === "curse" ? CURSE_DIRECT : 1) * finishing * madnessBlow(caster, spell) * pathPower(caster, spellElement(spell)) * (effects.rageTicks > 0 ? RAGE_BONUS : 1) * (effects.markTicks > 0 ? MARK_BONUS : 1) * foeFactor(effects, spellElement(spell), monster.templateId, pierces(caster, spellElement(spell)))) + detonation(caster, effects, spell, monster.templateId);
}

export function drainedHealth(spell: SpellDef, damage: number, caster?: PlayerState): number {
  if (spell.effect === "entangle") return Math.ceil(damage * Math.min(1, VINE_SHARE + (caster ? magicSkillBonus(caster) * 0.04 : 0)));
  return spell.effect === "drain" ? Math.ceil(damage / 2) : 0;
}

/** The Berserker's madness starts by itself below this share of health, and ends above it. */
export const MADNESS_BELOW = 0.4;
/** Share of the damage it dealt that returns as health: from the first when it starts, to the second near death. */
const MADNESS_SHARE: [number, number] = [0.06, 0.2];
/** Healing from others counts for this much while it lasts. */
export const MADNESS_HEALING = 0.5;

export function inMadness(player: PlayerState): boolean {
  return player.branch === "berserker" && !player.dead && player.hp > 0 && player.hp < player.maxHp * MADNESS_BELOW;
}

/** These two are made for the madness: outside it they are ordinary. */
export const MADNESS_BLOWS: Partial<Record<string, number>> = { heavy_strike: 1.5, execute: 1.5 };

export function madnessBlow(player: PlayerState | undefined, spell: SpellDef): number {
  return player && inMadness(player) ? (MADNESS_BLOWS[spell.id] ?? 1) : 1;
}

/** What a blow gives back: the leech of a mastery, and the madness of the Berserker. */
export function madnessHeal(player: PlayerState, damage: number): number {
  const leech = Math.ceil((damage * perkSum(player, "leech")) / 100);
  if (!inMadness(player)) return leech;
  const depth = 1 - player.hp / (player.maxHp * MADNESS_BELOW);
  return leech + Math.max(1, Math.round(damage * (MADNESS_SHARE[0] + (MADNESS_SHARE[1] - MADNESS_SHARE[0]) * depth)));
}

/** Share of the damage the vines give back. */
export const VINE_SHARE = 0.4;
/** Share of a Classic Healer's holy damage that returns as health, to whoever needs it most. */
export const LIGHT_SHARE = 0.25;

export function sharedLight(player: PlayerState, spell: SpellDef, damage: number): number {
  return player.branch === "classic" && spell.kind === "damage" && spellElement(spell) === "holy" ? Math.ceil(damage * LIGHT_SHARE) : 0;
}

/** A party buff cast before the fight is still there when it starts. */
export function effectsAtStart(before: CombatEffects): CombatEffects {
  return { ...effectsAfterFight(before), cooldowns: before.cooldowns, rageTicks: before.rageTicks, regenTicks: before.regenTicks };
}

/** Strongest direct hit ready right now, for actions that pick a spell on their own. */
export function strongestSpell(player: PlayerState, effects: CombatEffects): SpellDef | null {
  const ready = BRANCHES[player.branch].spells.filter(
    (spell) =>
      spell.kind === "damage" &&
      onPath(player, spell.id) &&
      spell.effect !== "blind" &&
      player.learnedSpells.includes(spell.id) &&
      player.mana >= spell.manaCost &&
      cooldownLeft(effects, spell.id) === 0,
  );
  return ready.sort((a, b) => spellHitDamage(b, b.maxVal, 0) - spellHitDamage(a, a.maxVal, 0))[0] ?? null;
}

export function spellHitDamage(spell: SpellDef, rolled: number, spellBonus: number): number {
  if (spell.effect === "blind") return 0;
  if (spell.effect === "precision") return spell.maxVal * 2 + spellBonus;
  if (spell.effect === "double_shot") return rolled * 2 + spellBonus;
  return rolled + spellBonus;
}

/** Each of the Hunter's shots is lighter, because there is one more of them. Most of the cut is on the arrow: aim and gear still tell. */
const HUNTER_ARROW = 0.4;
const HUNTER_AIM = 0.65;

export function basicAttackDamage(
  player: PlayerState,
  rolled: number,
  _levelBonus = 0,
  gearAtk = 0,
): number {
  const precise = player.branch === "assassin" ? (player.equippedWeapon?.maxDmg ?? rolled) : rolled;
  const raw = (player.branch === "hunter" ? precise * HUNTER_ARROW + gearAtk * HUNTER_AIM : precise + gearAtk) * BASIC_SCALE;
  return Math.max(1, Math.round(raw * (player.branch === "curse" ? CURSE_DIRECT : 1) * (1 + perkSum(player, "basic") / 100)));
}

export function monsterMissesFromControl(effects: CombatEffects): boolean {
  return effects.blindTicks > 0;
}

export function monsterIsSnared(effects: CombatEffects): boolean {
  return effects.snareTicks > 0;
}

export function decayControlEffects(effects: CombatEffects): CombatEffects {
  return {
    ...effects,
    blindTicks: Math.max(0, effects.blindTicks - 1),
    snareTicks: Math.max(0, effects.snareTicks - 1),
    weakTicks: Math.max(0, effects.weakTicks - 1),
    markTicks: Math.max(0, effects.markTicks - 1),
    rageTicks: Math.max(0, effects.rageTicks - 1),
    webTicks: Math.max(0, effects.webTicks - 1),
    dazeActions: 0,
    slowTicks: Math.max(0, effects.slowTicks - 1),
    minionTicks: Math.max(0, effects.minionTicks - 1),
    mirrorTicks: Math.max(0, effects.mirrorTicks - 1),
    undyingTicks: Math.max(0, effects.undyingTicks - 1),
    hasteTicks: Math.max(0, effects.hasteTicks - 1),
    sapTicks: Math.max(0, effects.sapTicks - 1),
    muteTicks: Math.max(0, effects.muteTicks - 1),
    prismTicks: Math.max(0, effects.prismTicks - 2),
    ...(effects.curseTicks > 1 ? { curseTicks: effects.curseTicks - 1 } : { curseTicks: 0, curseStacks: 0 }),
    cooldowns: tickCooldowns(effects.cooldowns),
  };
}

/** Mana that comes back every combat turn. Casters live on it. */
export function manaPerTurn(player: PlayerState): number {
  const worn = Object.values(player.equipment).reduce((sum: number, item) => sum + (item?.manaRegen ?? 0), 0);
  return MANA_PER_TURN[player.vocation] + Math.floor(player.level / 4) + worn + perkSum(player, "mana");
}

const MANA_PER_TURN: Record<VocationId, number> = { knight: 2, archer: 2, mage: 3, healer: 3 };

export function tickCombatEffects(
  state: GameState,
  lang: Lang,
): { state: GameState; notes: string[]; monsterDied: boolean } {
  const monster = state.activeMonsterUid
    ? state.monsters.find((entry) => entry.uid === state.activeMonsterUid)
    : null;
  if (!monster || monster.hp <= 0) {
    return { state, notes: [], monsterDied: false };
  }

  const notes: string[] = [];
  let nextHp = monster.hp;
  let effects = { ...state.effects };
  let player = state.player;
  const poison = perTurn(POISON_DAMAGE, player.level);
  const bleed = perTurn(BLEED_DAMAGE, player.level);
  const burn = perTurn(BURN_DAMAGE, player.level) * (player.branch === "elemental" && player.progress.path === "fire" ? 2 : 1);

  const bites = player.branch === "curse" && effects.poisonTicks > 0;
  effects = { ...effects, poisonBites: bites };
  if (bites) effects = { ...effects, poisonTicks: effects.poisonTicks - 1 };
  else if (effects.poisonTicks > 0) {
    nextHp = Math.max(0, nextHp - poison);
    effects = { ...effects, poisonTicks: effects.poisonTicks - 1 };
    notes.push(
      lang === "pt"
        ? `Veneno causa ${poison} de dano (HP ${nextHp}/${monster.maxHp}).`
        : `Poison deals ${poison} damage (HP ${nextHp}/${monster.maxHp}).`,
    );
  }
  if (effects.bleedTicks > 0 && nextHp > 0) {
    nextHp = Math.max(0, nextHp - bleed);
    effects = { ...effects, bleedTicks: effects.bleedTicks - 1 };
    notes.push(
      lang === "pt"
        ? `Sangramento causa ${bleed} de dano (HP ${nextHp}/${monster.maxHp}).`
        : `Bleed deals ${bleed} damage (HP ${nextHp}/${monster.maxHp}).`,
    );
  }
  if (effects.burnTicks > 0 && nextHp > 0) {
    nextHp = Math.max(0, nextHp - burn);
    effects = { ...effects, burnTicks: effects.burnTicks - 1 };
    notes.push(
      lang === "pt"
        ? `Fogo causa ${burn} de dano (HP ${nextHp}/${monster.maxHp}).`
        : `Fire deals ${burn} damage (HP ${nextHp}/${monster.maxHp}).`,
    );
  }
  if (effects.allyTicks > 0 && nextHp > 0) {
    const bite = allyHit(player, monster.templateId);
    nextHp = Math.max(0, nextHp - bite);
    effects = layCurse({ ...effects, allyTicks: effects.allyTicks - 1 }, player);
    const who = ALLY_NAMES[player.branch]?.[lang] ?? (lang === "pt" ? "O aliado" : "The ally");
    notes.push(lang === "pt" ? `${who} causa ${bite} de dano (HP ${nextHp}/${monster.maxHp}).` : `${who} deals ${bite} damage (HP ${nextHp}/${monster.maxHp}).`);
  }
  player = fadeOverheal(player);
  if (effects.regenTicks > 0 && player.hp > 0 && !player.dead) {
    const over = healOver(player, perTurn(REGEN_HEAL, player.level)).player;
    const healed = over.hp;
    player = { ...player, overheal: over.overheal };
    if (healed > player.hp) notes.push(lang === "pt" ? `A cura continua: +${healed - player.hp} HP.` : `Healing continues: +${healed - player.hp} HP.`);
    player = { ...player, hp: healed };
    effects = { ...effects, regenTicks: effects.regenTicks - 1 };
  }
  if (effects.venomTicks > 0 && player.hp > 1) {
    // Venom weakens but never kills: a death always has a hit to blame.
    const sting = Math.min(player.hp - 1, VENOM_DAMAGE + Math.floor(player.level / 3));
    player = { ...player, hp: player.hp - sting };
    notes.push(lang === "pt" ? `O veneno arde em você: -${sting} HP.` : `The venom burns you: -${sting} HP.`);
  }
  effects = { ...effects, venomTicks: Math.max(0, effects.venomTicks - 1) };
  player = { ...player, mana: Math.min(player.maxMana, player.mana + manaPerTurn(player)) };
  const mending = Math.ceil((player.maxHp * perkSum(player, "regen")) / 100);
  if (mending > 0 && player.hp > 0 && !player.dead) player = { ...player, hp: Math.min(player.maxHp, player.hp + mending) };
  if (player.branch === "naturalist" && player.hp > 0 && !player.dead) {
    const healed = Math.min(player.maxHp, player.hp + naturalRegen(player));
    const gained = healed - player.hp;
    player = { ...player, hp: healed };
    if (gained > 0) {
      notes.push(
        lang === "pt"
          ? `Regeneração natural cura ${gained} HP (${player.hp}/${player.maxHp}).`
          : `Natural regen restores ${gained} HP (${player.hp}/${player.maxHp}).`,
      );
    }
  }

  return {
    state: {
      ...state,
      player,
      effects,
      monsters: state.monsters.map((entry) =>
        entry.uid === monster.uid ? { ...entry, hp: nextHp } : entry,
      ),
    },
    notes,
    monsterDied: nextHp === 0,
  };
}

export function combatEffectBadges(state: GameState, lang: Lang): string[] {
  const badges: string[] = [];
  if (state.effects.prismTicks > 0) badges.push(`${lang === "pt" ? "Prisma" : "Prism"} ${Math.round(state.effects.prismShare * 100)}% · ${state.effects.prismTicks}`);
  if (state.effects.minionTicks > 0) badges.push(lang === "pt" ? "Servos ajudam o monstro" : "Servants help the monster");
  if (state.effects.slowTicks > 0) badges.push(lang === "pt" ? "Travado: 1 ação a menos" : "Held: 1 action less");
  if (state.effects.curseStacks > 0) badges.push(`${lang === "pt" ? "Maldições" : "Curses"} ${state.effects.curseStacks}/${MAX_CURSES} · ${curseDamage(state.player, state.effects)}`);
  if (state.effects.poisonTicks > 0) {
    badges.push(
      lang === "pt"
        ? `Veneno ${state.effects.poisonTicks}×${perTurn(POISON_DAMAGE, state.player.level)}`
        : `Poison ${state.effects.poisonTicks}×${perTurn(POISON_DAMAGE, state.player.level)}`,
    );
  }
  if (state.effects.bleedTicks > 0) {
    badges.push(
      lang === "pt"
        ? `Sangramento ${state.effects.bleedTicks}×${perTurn(BLEED_DAMAGE, state.player.level)}`
        : `Bleed ${state.effects.bleedTicks}×${perTurn(BLEED_DAMAGE, state.player.level)}`,
    );
  }
  if (state.effects.blindTicks > 0) {
    badges.push(
      lang === "pt"
        ? `Cegar/Silenciar ${state.effects.blindTicks}`
        : `Blind/Mute ${state.effects.blindTicks}`,
    );
  }
  const pt = lang === "pt";
  const { burnTicks, weakTicks, markTicks, rageTicks, regenTicks } = state.effects;
  const own: [number, string, string][] = [
    [state.effects.mirrorTicks, "Reflexo", "Mirror"], [state.effects.undyingTicks, "Não pode cair", "Cannot fall"], [state.effects.hasteTicks, "Ataque extra", "Extra attack"],
    [state.effects.allyTicks, "Aliado", "Ally"], [state.effects.sapTicks, "Sem força: -25% de dano", "Sapped: -25% damage"], [state.effects.muteTicks, "Silenciado: sem magias", "Silenced: no spells"],
  ];
  for (const [ticks, ptName, enName] of own) if (ticks > 0) badges.push(`${pt ? ptName : enName} ${ticks}`);
  if (state.effects.focus > 0) badges.push(pt ? "Próximo golpe +50%" : "Next blow +50%");
  if (burnTicks > 0) badges.push(`${pt ? "Em chamas" : "Burning"} ${burnTicks}×${perTurn(BURN_DAMAGE, state.player.level)}`);
  if (weakTicks > 0) badges.push(`${pt ? "Enfraquecido" : "Weakened"} ${weakTicks}`);
  if (markTicks > 0) badges.push(`${pt ? "Marcado" : "Marked"} ${markTicks}`);
  if (rageTicks > 0) badges.push(`${pt ? "Fúria" : "Rage"} ${rageTicks}`);
  if (regenTicks > 0) badges.push(`${pt ? "Curando" : "Healing"} ${regenTicks}`);
  if (inMadness(state.player)) badges.push(pt ? "Insanidade: rouba vida" : "Madness: steals life");
  if (state.effects.snareTicks > 0) {
    badges.push(lang === "pt" ? `Armadilha ${state.effects.snareTicks}` : `Snare ${state.effects.snareTicks}`);
  }
  if (state.player.branch === "naturalist" && state.activeMonsterUid) {
    badges.push(
      lang === "pt" ? `Regen +${naturalRegen(state.player)} HP` : `Regen +${naturalRegen(state.player)} HP`,
    );
  }
  return badges;
}

export function applyClassLoadout(player: PlayerState, vocation: VocationId, branch: BranchId): PlayerState {
  const voc = VOCATIONS[vocation];
  const branchDef = BRANCHES[branch];
  const pools = vocationPools({ ...player, vocation, branch, level: player.level });
  let next: PlayerState = {
    ...player,
    vocation,
    branch,
    maxHp: pools.maxHp,
    maxMana: pools.maxMana,
    hp: pools.maxHp,
    mana: pools.maxMana,
    shieldTurns: 0,
  };
  const gear = voc.starterGear;
  for (const piece of [branchDef.starterWeapon, gear.head, gear.armor, gear.legs, gear.boots, gear.shield]) {
    if (!piece) continue;
    if (inventoryQty(ownedEntries(next), piece.id) <= 0) {
      next = { ...next, inventory: addInventoryItem(next.inventory, piece) };
    }
    next = applyEquip(next, piece);
  }
  return ensureGuardianClub(unequipBerserkerShield(next));
}

export const PERMANENT_VOCATION_MESSAGE_PT =
  "Sua vocação é permanente! Crie outro personagem em Conta para jogar com outra classe.";
export const PERMANENT_VOCATION_MESSAGE_EN =
  "Your vocation is permanent! Create another character in Account to play another class.";

export function switchClass(
  state: GameState,
  vocation: VocationId,
  branch: BranchId,
  lang: Lang,
  allowSwitch = TEST_ALLOW_VOCATION_SWITCH,
): { ok: boolean; state: GameState; message: string } {
  if (!allowSwitch) {
    return {
      ok: false,
      state,
      message: lang === "pt" ? PERMANENT_VOCATION_MESSAGE_PT : PERMANENT_VOCATION_MESSAGE_EN,
    };
  }
  const voc = VOCATIONS[vocation];
  const branchDef = BRANCHES[branch];
  if (branchDef.vocation !== vocation) {
    return {
      ok: false,
      state,
      message:
        lang === "pt"
          ? "REGRA BLOQUEADA: Essa especialização não pertence a essa vocação."
          : "RULE BLOCKED: That specialization does not belong to that vocation.",
    };
  }
  if (state.activeMonsterUid || state.player.dead) {
    return {
      ok: false,
      state,
      message:
        lang === "pt"
          ? "REGRA BLOQUEADA: Troque de classe apenas na Vila Segura, fora de combate."
          : "RULE BLOCKED: Switch class only in Safe Village, outside combat.",
    };
  }
  if (!isCityZone(state.player.x, state.player.y)) {
    return {
      ok: false,
      state,
      message:
        lang === "pt"
          ? "REGRA BLOQUEADA: Troque de classe apenas na Vila Segura."
          : "RULE BLOCKED: Switch class only in Safe Village.",
    };
  }
  const hadShield = Boolean(state.player.equipment.shield);
  // Capacity depends on the vocation, so the old gear is weighed against the new one.
  let stashed = { player: { ...state.player, vocation, branch }, depot: state.depot, movedToDepot: false };
  for (const slot of ["weapon", "shield", "head", "armor", "legs", "boots", "amulet"] as const) {
    const next = stashWorn(stashed.player, slot, stashed.depot);
    stashed = { ...next, movedToDepot: stashed.movedToDepot || next.movedToDepot };
  }
  const loaded = applyClassLoadout(stashed.player, vocation, branch);
  const cleaned = unequipIllegalWeapon(loaded, stashed.depot);
  const player = ensureGuardianClub(cleaned.player);
  const movedToDepot = stashed.movedToDepot || cleaned.movedToDepot;
  const vocName = lang === "pt" ? voc.namePt : voc.name;
  const branchName = lang === "pt" ? branchDef.namePt : branchDef.name;
  const weaponName = lang === "pt" ? branchDef.starterWeapon.namePt : branchDef.starterWeapon.name;
  const shieldNote =
    branch === "berserker" && hadShield
      ? lang === "pt"
        ? " Berserker não pode usar escudo! O escudo voltou para a mochila."
        : " Berserker cannot use a shield! The shield returned to the backpack."
      : "";
  const depotNote = movedToDepot
    ? lang === "pt"
      ? " O equipamento antigo que não coube na mochila foi para o Depot."
      : " Old gear that did not fit in the backpack went to the Depot."
    : "";
  return {
    ok: true,
    state: {
      ...state,
      player,
      depot: cleaned.depot,
      effects: EMPTY_EFFECTS,
    },
    message:
      (lang === "pt"
        ? `Você agora é ${vocName} · ${branchName}, com ${weaponName} equipado.`
        : `You are now a ${vocName} · ${branchName}, wielding ${weaponName}.`) +
      shieldNote +
      depotNote,
  };
}

function hasSwitchVerb(norm: string): boolean {
  return /\b(mudar|virar|escolher|trocar|tornar|become|switch|pick|choose|classe|class)\b/.test(norm);
}

export function parseClassSwitch(raw: string): { vocation: VocationId; branch: BranchId } | null {
  const norm = normalizeText(raw);
  if (!hasSwitchVerb(norm)) return null;

  for (const entry of BRANCH_ALIASES) {
    if (entry.names.some((name) => new RegExp(`\\b${name}\\b`).test(norm))) {
      const vocation = BRANCHES[entry.branch].vocation;
      return { vocation, branch: entry.branch };
    }
  }
  for (const entry of VOCATION_ALIASES) {
    if (entry.names.some((name) => new RegExp(`\\b${name}\\b`).test(norm))) {
      return { vocation: entry.vocation, branch: defaultBranchFor(entry.vocation) };
    }
  }
  return null;
}
