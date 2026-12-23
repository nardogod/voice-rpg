import { BRANCHES, VOCATIONS } from "./data";
import { canCarry } from "./capacity";
import {
  addInventoryItem,
  applyEquip,
  applyUnequip,
  unequipBerserkerShield,
  createStarterEquipment,
  getZoneAt,
  inventoryQty,
  normalizeText,
} from "./helpers";
import { TEST_ALLOW_VOCATION_SWITCH } from "./config";
import type {
  BranchDef,
  BranchId,
  CombatEffects,
  GameState,
  InventoryEntry,
  Lang,
  PlayerState,
  SpellDef,
  VocationId,
} from "./types";
import { vocationPools } from "./stats";
import { ensureGuardianClub, unequipIllegalWeapon } from "./weapons";

export const POISON_DAMAGE = 3;
export const POISON_TICKS = 3;
export const BLEED_DAMAGE = 4;
export const BLEED_TICKS = 3;
export const BLIND_TURNS = 2;
export const SNARE_TURNS = 2;
export const NATURALIST_REGEN = 2;
export const GUARDIAN_DEFENSE = 3;
export const BERSERKER_ATTACK = 2;

export const EMPTY_EFFECTS: CombatEffects = {
  poisonTicks: 0,
  bleedTicks: 0,
  blindTicks: 0,
  snareTicks: 0,
};

export const VOCATION_IDS: VocationId[] = ["knight", "mage", "healer", "archer"];
export const BRANCH_IDS: BranchId[] = [
  "guardian",
  "berserker",
  "elemental",
  "curse",
  "classic",
  "naturalist",
  "sniper",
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
  { branch: "sniper", names: ["sniper", "atirador"] },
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
  if (isBranchId(value) && BRANCHES[value].vocation === vocation) return value;
  return defaultBranchFor(vocation);
}

export function getBranch(branch: BranchId): BranchDef {
  return BRANCHES[branch];
}

export function activeSpells(player: PlayerState): [SpellDef, SpellDef] {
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
  return effects;
}

export function spellHitDamage(spell: SpellDef, rolled: number, spellBonus: number): number {
  if (spell.effect === "blind") return 0;
  if (spell.effect === "precision") return spell.maxVal * 2 + spellBonus;
  if (spell.effect === "double_shot") return rolled * 2 + spellBonus;
  return rolled + spellBonus;
}

export function basicAttackDamage(
  player: PlayerState,
  rolled: number,
  _levelBonus = 0,
  gearAtk = 0,
): number {
  const precise = player.branch === "sniper" ? (player.equippedWeapon?.maxDmg ?? rolled) : rolled;
  const raw = precise + gearAtk;
  if (player.branch === "guardian") return Math.max(1, Math.floor(raw * 0.7));
  return raw;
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
  };
}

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

  if (effects.poisonTicks > 0) {
    nextHp = Math.max(0, nextHp - POISON_DAMAGE);
    effects = { ...effects, poisonTicks: effects.poisonTicks - 1 };
    notes.push(
      lang === "pt"
        ? `Veneno causa ${POISON_DAMAGE} de dano (HP ${nextHp}/${monster.maxHp}).`
        : `Poison deals ${POISON_DAMAGE} damage (HP ${nextHp}/${monster.maxHp}).`,
    );
  }
  if (effects.bleedTicks > 0 && nextHp > 0) {
    nextHp = Math.max(0, nextHp - BLEED_DAMAGE);
    effects = { ...effects, bleedTicks: effects.bleedTicks - 1 };
    notes.push(
      lang === "pt"
        ? `Sangramento causa ${BLEED_DAMAGE} de dano (HP ${nextHp}/${monster.maxHp}).`
        : `Bleed deals ${BLEED_DAMAGE} damage (HP ${nextHp}/${monster.maxHp}).`,
    );
  }
  if (player.branch === "naturalist" && player.hp > 0 && !player.dead) {
    const healed = Math.min(player.maxHp, player.hp + NATURALIST_REGEN);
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
  if (state.effects.poisonTicks > 0) {
    badges.push(
      lang === "pt"
        ? `Veneno ${state.effects.poisonTicks}×${POISON_DAMAGE}`
        : `Poison ${state.effects.poisonTicks}×${POISON_DAMAGE}`,
    );
  }
  if (state.effects.bleedTicks > 0) {
    badges.push(
      lang === "pt"
        ? `Sangramento ${state.effects.bleedTicks}×${BLEED_DAMAGE}`
        : `Bleed ${state.effects.bleedTicks}×${BLEED_DAMAGE}`,
    );
  }
  if (state.effects.blindTicks > 0) {
    badges.push(
      lang === "pt"
        ? `Cegar/Silenciar ${state.effects.blindTicks}`
        : `Blind/Mute ${state.effects.blindTicks}`,
    );
  }
  if (state.effects.snareTicks > 0) {
    badges.push(lang === "pt" ? `Armadilha ${state.effects.snareTicks}` : `Snare ${state.effects.snareTicks}`);
  }
  if (state.player.branch === "naturalist" && state.activeMonsterUid) {
    badges.push(
      lang === "pt" ? `Regen +${NATURALIST_REGEN} HP` : `Regen +${NATURALIST_REGEN} HP`,
    );
  }
  return badges;
}

export function applyClassLoadout(player: PlayerState, vocation: VocationId, branch: BranchId): PlayerState {
  const voc = VOCATIONS[vocation];
  const branchDef = BRANCHES[branch];
  let inventory = player.inventory;
  const weapon = branchDef.starterWeapon;
  if (inventoryQty(inventory, weapon.id) <= 0) {
    inventory = addInventoryItem(inventory, weapon);
  }
  const gear = voc.starterGear;
  for (const piece of [gear.head, gear.armor, gear.legs, gear.boots, gear.shield]) {
    if (piece && inventoryQty(inventory, piece.id) <= 0) {
      inventory = addInventoryItem(inventory, piece);
    }
  }
  const pools = vocationPools({ ...player, vocation, branch, level: player.level });
  let next: PlayerState = {
    ...player,
    vocation,
    branch,
    maxHp: pools.maxHp,
    maxMana: pools.maxMana,
    hp: pools.maxHp,
    mana: pools.maxMana,
    inventory,
    equipment: createStarterEquipment({ ...voc, starterWeapon: weapon }),
    equippedWeapon: weapon,
    shieldTurns: 0,
  };
  next = applyEquip(next, weapon);
  if (!gear.shield || branch === "berserker") {
    next = applyUnequip(next, "shield");
  }
  return ensureGuardianClub(unequipBerserkerShield(next));
}

export const PERMANENT_VOCATION_MESSAGE_PT =
  "Sua vocação é permanente! Crie outro personagem em Conta para jogar com outra classe.";
export const PERMANENT_VOCATION_MESSAGE_EN =
  "Your vocation is permanent! Create another character in Account to play another class.";

function stashEquippedSlot(
  player: PlayerState,
  slot: "weapon" | "shield",
  depot: InventoryEntry[],
): { player: PlayerState; depot: InventoryEntry[]; movedToDepot: boolean } {
  const item = player.equipment[slot];
  if (!item) return { player, depot, movedToDepot: false };
  let next = applyUnequip(player, slot);
  if (inventoryQty(next.inventory, item.id) > 0) {
    return { player: next, depot, movedToDepot: false };
  }
  if (canCarry(next, item, 1)) {
    next = { ...next, inventory: addInventoryItem(next.inventory, item, 1) };
    return { player: next, depot, movedToDepot: false };
  }
  const existing = depot.find((entry) => entry.item.id === item.id);
  const nextDepot = existing
    ? depot.map((entry) => (entry.item.id === item.id ? { ...entry, qty: entry.qty + 1 } : entry))
    : [...depot, { item, qty: 1 }];
  return { player: next, depot: nextDepot, movedToDepot: true };
}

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
  if (getZoneAt(state.player.x, state.player.y) !== "village") {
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
  const stashedWeapon = stashEquippedSlot(state.player, "weapon", state.depot);
  const stashedShield = stashEquippedSlot(stashedWeapon.player, "shield", stashedWeapon.depot);
  const loaded = applyClassLoadout(stashedShield.player, vocation, branch);
  const cleaned = unequipIllegalWeapon(loaded, stashedShield.depot);
  const player = ensureGuardianClub(cleaned.player);
  const movedToDepot = stashedWeapon.movedToDepot || stashedShield.movedToDepot || cleaned.movedToDepot;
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
      ? " A arma incompatível foi para o Depot porque a mochila estava cheia."
      : " The incompatible weapon went to the Depot because the backpack was full."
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
