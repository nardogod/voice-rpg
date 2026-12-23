import type { BranchId, SpellDef } from "./types";

/**
 * Every spell past the two signature ones of each branch. They open by level, cost gold at the
 * Spell Trainer, and the strong ones need some turns before they can be cast again.
 */
type Extra = Partial<Pick<SpellDef, "effect" | "cooldown" | "turns" | "aliases">>;

const PRICE: Record<number, number> = { 4: 90, 5: 140, 6: 200, 8: 350, 10: 550, 12: 800 };

function spell(
  id: string,
  level: number,
  [namePt, name]: [string, string],
  [pt, en]: [string, string],
  manaCost: number,
  kind: SpellDef["kind"],
  [minVal, maxVal]: [number, number],
  fx: NonNullable<SpellDef["fx"]>,
  fxColor: string,
  { aliases = [], ...extra }: Extra = {},
): SpellDef {
  return { id, name, namePt, level, goldCost: PRICE[level], manaCost, kind, minVal, maxVal, fx, fxColor, blurb: { pt, en }, aliases, ...extra };
}

const KNIGHT = [
  spell("battle_cry", 5, ["Grito de Guerra", "Battle Cry"], ["Seus ataques e magias ficam 50% mais fortes por 3 turnos.", "Your attacks and spells hit 50% harder for 3 turns."], 4, "buff", [0, 0], "level_up", "#ffb03a", { effect: "rage", cooldown: 5 }),
  spell("whirlwind", 8, ["Redemoinho", "Whirlwind"], ["Gira a arma e atinge com força total.", "Spins the weapon at full force."], 13, "damage", [46, 60], "slash", "#d9e2ec", { cooldown: 2, aliases: ["exori"] }),
];
const MAGE = [
  spell("magic_shield", 5, ["Escudo Arcano", "Magic Shield"], ["Metade do dano recebido por 2 turnos.", "Halves incoming damage for 2 turns."], 10, "shield", [0, 0], "shield_wave", "#7d8dff", { turns: 2, cooldown: 4, aliases: ["utamo vita"] }),
  spell("arcane_burst", 8, ["Explosão Arcana", "Arcane Burst"], ["Energia pura que explode no alvo.", "Raw energy that bursts on the target."], 20, "damage", [44, 56], "energy_bolt", "#b48cf2", { cooldown: 2 }),
];
const HEALER = [
  spell("divine_light", 5, ["Luz Divina", "Divine Light"], ["Queima com luz sagrada. Nas mãos do Clássico, um quarto do dano vira cura.", "Sears with holy light. In Classic hands, a quarter of the damage becomes healing."], 9, "damage", [22, 30], "lightning", "#ffe08a"),
  spell("ward", 8, ["Proteção Divina", "Divine Ward"], ["Metade do dano recebido por 3 turnos.", "Halves incoming damage for 3 turns."], 14, "shield", [0, 0], "shield_wave", "#ffe08a", { turns: 3, cooldown: 6 }),
];
const ARCHER = [
  spell("eagle_eye", 5, ["Olhos de Águia", "Eagle Eye"], ["Seus ataques e magias ficam 50% mais fortes por 3 turnos.", "Your attacks and spells hit 50% harder for 3 turns."], 8, "buff", [0, 0], "level_up", "#f4d03f", { effect: "rage", cooldown: 5 }),
  spell("arrow_rain", 8, ["Chuva de Flechas", "Arrow Rain"], ["Uma nuvem de flechas cai sobre o alvo.", "A cloud of arrows falls on the target."], 14, "damage", [38, 50], "arrow", "#e0a04a", { cooldown: 2 }),
];

export const MORE_SPELLS: Record<BranchId, SpellDef[]> = {
  guardian: [
    spell("crushing_blow", 4, ["Golpe Esmagador", "Crushing Blow"], ["Enfraquece o monstro: ele causa 35% menos dano por 2 turnos.", "Weakens the monster: it deals 35% less damage for 2 turns."], 7, "damage", [14, 20], "blunt", "#c9a227", { effect: "weaken", cooldown: 2 }),
    spell("iron_wall", 6, ["Muralha de Ferro", "Iron Wall"], ["Metade do dano recebido por 4 turnos.", "Halves incoming damage for 4 turns."], 7, "shield", [0, 0], "shield_wave", "#aab7c4", { turns: 4, cooldown: 6 }),
    spell("holy_strike", 10, ["Golpe Sagrado", "Holy Strike"], ["Fere e cura você em metade do dano.", "Wounds and heals you for half the damage."], 15, "damage", [44, 56], "slash", "#ffe08a", { effect: "drain", cooldown: 3 }),
    spell("earthshaker", 12, ["Quebra-Terra", "Earthshaker"], ["Golpe no chão que atordoa o monstro por 1 turno.", "Ground slam that stuns the monster for 1 turn."], 20, "damage", [46, 60], "blunt", "#a8713f", { effect: "stun", cooldown: 4, aliases: ["quebra terra"] }),
    ...KNIGHT,
  ],
  berserker: [
    spell("reckless_swing", 4, ["Golpe Insano", "Reckless Swing"], ["Todo o peso do corpo em um golpe.", "The whole body behind one swing."], 8, "damage", [28, 37], "slash", "#f08a3c", { cooldown: 2 }),
    spell("blood_thirst", 6, ["Sede de Sangue", "Blood Thirst"], ["Fere e cura você em metade do dano.", "Wounds and heals you for half the damage."], 10, "damage", [26, 35], "bleed_slash", "#e8364a", { effect: "drain", cooldown: 3 }),
    spell("execute", 10, ["Execução", "Execute"], ["Dano dobrado se o monstro estiver com pouca vida. Na insanidade, bate 50% mais forte.", "Double damage when the monster is low on health. In madness it hits 50% harder."], 15, "damage", [60, 77], "bleed_slash", "#b3123a", { effect: "execute", cooldown: 3 }),
    spell("rampage", 12, ["Fúria Total", "Rampage"], ["Dois golpes brutais em uma ação.", "Two brutal hits in one action."], 20, "damage", [32, 42], "slash", "#ff5a2c", { effect: "double_shot", cooldown: 4 }),
    ...KNIGHT,
  ],
  elemental: [
    spell("ice_spike", 4, ["Estaca de Gelo", "Ice Spike"], ["Congela o monstro: ele causa 35% menos dano por 2 turnos.", "Chills the monster: it deals 35% less damage for 2 turns."], 11, "damage", [16, 22], "ice_bolt", "#8fe3ff", { effect: "weaken", cooldown: 2, aliases: ["gelo", "ice", "exori frigo"] }),
    spell("flame_wave", 6, ["Onda de Chamas", "Flame Wave"], ["Deixa o alvo em chamas por 3 turnos.", "Sets the target on fire for 3 turns."], 16, "damage", [20, 28], "fire_burst", "#ff8a3c", { effect: "burn", cooldown: 3 }),
    spell("chain_lightning", 10, ["Corrente de Raios", "Chain Lightning"], ["Raios seguidos que atravessam o alvo.", "Bolt after bolt through the target."], 24, "damage", [58, 76], "lightning", "#ffe45c", { cooldown: 3 }),
    spell("meteor", 12, ["Meteoro", "Meteor"], ["Uma rocha em chamas cai do céu e queima por 3 turnos.", "A burning rock falls from the sky and burns for 3 turns."], 34, "damage", [62, 82], "fire_burst", "#ff5722", { effect: "burn", cooldown: 4 }),
    ...MAGE,
  ],
  curse: [
    spell("life_drain", 4, ["Dreno de Vida", "Life Drain"], ["Rouba vida: cura você em metade do dano.", "Steals life: heals you for half the damage."], 9, "damage", [20, 27], "death_bolt", "#d14fa8", { effect: "drain", cooldown: 2 }),
    spell("hex", 6, ["Praga", "Hex"], ["O monstro recebe 30% mais dano por 3 turnos.", "The monster takes 30% more damage for 3 turns."], 10, "damage", [18, 26], "sigil", "#a45cf0", { effect: "mark", cooldown: 4 }),
    spell("death_strike", 10, ["Golpe da Morte", "Death Strike"], ["Dano dobrado se o monstro estiver com pouca vida.", "Double damage when the monster is low on health."], 20, "damage", [56, 72], "death_bolt", "#5c3a8a", { effect: "execute", cooldown: 3, aliases: ["exori mort"] }),
    spell("plague", 12, ["Pestilência", "Plague"], ["Nuvem tóxica que envenena por 3 turnos.", "Toxic cloud that poisons for 3 turns."], 28, "damage", [56, 72], "poison_bubbles", "#8ac926", { effect: "poison", cooldown: 3 }),
    ...MAGE,
  ],
  classic: [
    spell("holy_bolt", 4, ["Raio Sagrado", "Holy Bolt"], ["Fere, e um quarto do dano cura quem do grupo mais precisa. Sozinho, cura você.", "Wounds, and a quarter of the damage heals whoever in the party needs it most. Alone, it heals you."], 7, "damage", [18, 25], "energy_bolt", "#fff0a8"),
    spell("renew", 6, ["Renovação", "Renew"], ["Cura agora e mais um pouco por 3 turnos.", "Heals now and a little more for 3 turns."], 11, "heal", [14, 18], "regen_sparkles", "#7ff0c0", { effect: "regen", cooldown: 3 }),
    spell("salvation", 10, ["Salvação", "Salvation"], ["A maior cura do jogo.", "The strongest heal in the game."], 20, "heal", [78, 96], "heal_sparkles", "#ffd84a", { cooldown: 3, aliases: ["exura gran mas res"] }),
    spell("judgement", 12, ["Julgamento", "Judgement"], ["O monstro recebe 30% mais dano por 3 turnos.", "The monster takes 30% more damage for 3 turns."], 24, "damage", [56, 72], "lightning", "#ffc94a", { effect: "mark", cooldown: 4 }),
    ...HEALER,
  ],
  naturalist: [
    spell("vine_grip", 4, ["Cipó Constritor", "Vine Grip"], ["Vinhas prendem o monstro por 1 turno e sugam um pouco da vida dele para você.", "Vines hold the monster for 1 turn and feed some of its life to you."], 8, "damage", [14, 18], "earth_bolt", "#4f9e4a", { effect: "entangle", cooldown: 6, aliases: ["cipo"] }),
    spell("bloom", 6, ["Florescer", "Bloom"], ["Cura agora e mais um pouco por 3 turnos.", "Heals now and a little more for 3 turns."], 9, "heal", [10, 14], "regen_sparkles", "#ff9ec7", { effect: "regen", cooldown: 5 }),
    spell("wild_storm", 10, ["Fúria da Natureza", "Wild Storm"], ["Vento, folhas e pedras contra o alvo.", "Wind, leaves and stones against the target."], 20, "damage", [72, 92], "earth_bolt", "#7ed957", { cooldown: 3 }),
    spell("ancient_roots", 12, ["Raízes Ancestrais", "Ancient Roots"], ["Raízes que prendem o monstro por 1 turno e devolvem vida a você.", "Roots that hold the monster for 1 turn and return life to you."], 24, "damage", [42, 54], "earth_bolt", "#a8713f", { effect: "entangle", cooldown: 4, aliases: ["raizes"] }),
    ...HEALER,
  ],
  assassin: [
    spell("expose_weakness", 4, ["Ponto Fraco", "Expose Weakness"], ["Acha a brecha: o monstro recebe 30% mais dano por 3 turnos.", "Finds the gap: the monster takes 30% more damage for 3 turns."], 8, "damage", [16, 22], "slash", "#ff7a54", { effect: "mark", cooldown: 4 }),
    spell("shadow_veil", 5, ["Manto das Sombras", "Shadow Veil"], ["Metade do dano recebido por 2 turnos.", "Halves incoming damage for 2 turns."], 8, "shield", [0, 0], "shield_wave", "#7d5cc0", { turns: 2, cooldown: 4 }),
    spell("smoke_bomb", 6, ["Bomba de Fumaça", "Smoke Bomb"], ["O monstro erra por 2 turnos. Chefes ainda atacam uma vez.", "The monster misses for 2 turns. Bosses still strike once."], 10, "damage", [1, 1], "sigil", "#9aa3b5", { effect: "blind", cooldown: 5 }),
    spell("fan_of_knives", 8, ["Leque de Facas", "Fan of Knives"], ["Uma chuva de facas arremessadas.", "A spray of thrown knives."], 14, "damage", [38, 50], "slash", "#dfe7ef", { cooldown: 2 }),
    spell("assassinate", 10, ["Assassinar", "Assassinate"], ["Dano dobrado se o monstro estiver com pouca vida.", "Double damage when the monster is low on health."], 16, "damage", [56, 72], "bleed_slash", "#e8364a", { effect: "execute", cooldown: 3 }),
    spell("death_dance", 12, ["Dança da Morte", "Death Dance"], ["Dois golpes mortais em uma ação.", "Two deadly strikes in one action."], 22, "damage", [34, 43], "slash", "#a45cf0", { effect: "double_shot", cooldown: 4 }),
  ],
  hunter: [
    spell("poison_arrow", 4, ["Flecha Venenosa", "Poison Arrow"], ["Envenena o alvo por 3 turnos.", "Poisons the target for 3 turns."], 7, "damage", [12, 17], "arrow", "#8ac926", { effect: "poison", cooldown: 2 }),
    spell("explosive_arrow", 6, ["Flecha Explosiva", "Explosive Arrow"], ["Explode e queima por 3 turnos.", "Explodes and burns for 3 turns."], 11, "damage", [18, 25], "fire_burst", "#ff8a3c", { effect: "burn", cooldown: 3 }),
    spell("prey_mark", 10, ["Marca da Presa", "Prey Mark"], ["O monstro recebe 30% mais dano por 3 turnos.", "The monster takes 30% more damage for 3 turns."], 13, "damage", [36, 46], "snare_arrow", "#e0563a", { effect: "mark", cooldown: 4 }),
    spell("volley", 12, ["Rajada de Flechas", "Volley"], ["Duas flechas pesadas em uma ação.", "Two heavy arrows in one action."], 20, "damage", [38, 49], "arrow", "#ffcf5a", { effect: "double_shot", cooldown: 4 }),
    ...ARCHER,
  ],
};
for (const list of Object.values(MORE_SPELLS)) list.sort((a, b) => (a.level ?? 1) - (b.level ?? 1));
