import type { BranchId, SpellDef } from "../types";

/**
 * Every spell past the two signature ones of each branch. They open by level, cost gold at the
 * Spell Trainer, and the strong ones need some turns before they can be cast again.
 */
type Extra = Partial<Pick<SpellDef, "effect" | "cooldown" | "turns" | "aliases">>;

const PRICE: Record<number, number> = { 2: 30, 3: 60, 4: 90, 5: 140, 6: 200, 7: 270, 8: 350,  10: 550, 11: 680, 12: 800, 14: 1200, 16: 1600, 18: 2100, 22: 3200 };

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
  spell("battle_cry", 5, ["Grito de Guerra", "Battle Cry"], ["Seus ataques e magias ficam 50% mais fortes por 3 turnos.", "Your attacks and spells hit 50% harder for 3 turns."], 4, "buff", [0, 0], "blessing", "#ffb03a", { effect: "rage", cooldown: 5 }),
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
  spell("eagle_eye", 5, ["Olhos de Águia", "Eagle Eye"], ["Seus ataques e magias ficam 50% mais fortes por 3 turnos.", "Your attacks and spells hit 50% harder for 3 turns."], 8, "buff", [0, 0], "blessing", "#f4d03f", { effect: "rage", cooldown: 5 }),
  spell("arrow_rain", 8, ["Chuva de Flechas", "Arrow Rain"], ["Uma nuvem de flechas cai sobre o alvo.", "A cloud of arrows falls on the target."], 14, "damage", [38, 50], "arrow", "#e0a04a", { cooldown: 2 }),
];

export const MORE_SPELLS: Record<BranchId, SpellDef[]> = {
  guardian: [
    spell("living_rampart", 16, ["Baluarte de Pedra", "Living Rampart"], ["Metade do dano recebido por 6 turnos.", "Halves incoming damage for 6 turns."], 18, "shield", [0, 0], "shield_wave", "#c3cfdb", { turns: 6, cooldown: 8 }),
    spell("oath_hammer", 22, ["Martelo do Juramento", "Oath Hammer"], ["Fere, e metade do dano volta como vida.", "Wounds, and half the damage returns as health."], 34, "damage", [104, 130], "blunt", "#ffe08a", { effect: "drain", cooldown: 4 }),
    spell("crushing_blow", 4, ["Golpe Esmagador", "Crushing Blow"], ["Enfraquece o monstro: ele causa 35% menos dano por 2 turnos.", "Weakens the monster: it deals 35% less damage for 2 turns."], 7, "damage", [14, 20], "blunt", "#c9a227", { effect: "weaken", cooldown: 2 }),
    spell("iron_wall", 6, ["Muralha de Ferro", "Iron Wall"], ["Metade do dano recebido por 4 turnos.", "Halves incoming damage for 4 turns."], 7, "shield", [0, 0], "shield_wave", "#aab7c4", { turns: 4, cooldown: 6 }),
    spell("holy_strike", 10, ["Golpe Sagrado", "Holy Strike"], ["Fere e cura você em metade do dano.", "Wounds and heals you for half the damage."], 15, "damage", [44, 56], "slash", "#ffe08a", { effect: "drain", cooldown: 3 }),
    spell("earthshaker", 12, ["Quebra-Terra", "Earthshaker"], ["Golpe no chão que atordoa o monstro por 1 turno.", "Ground slam that stuns the monster for 1 turn."], 20, "damage", [46, 60], "blunt", "#a8713f", { effect: "stun", cooldown: 4, aliases: ["quebra terra"] }),
    ...KNIGHT,
  ],
  berserker: [
    spell("red_gale", 16, ["Vendaval Rubro", "Red Gale"], ["Um giro que abre feridas por 3 turnos.", "A spin that opens wounds for 3 turns."], 24, "damage", [92, 116], "bleed_slash", "#e8364a", { effect: "bleed", cooldown: 3 }),
    spell("last_breath", 22, ["Último Fôlego", "Last Breath"], ["Dois golpes de quem não tem mais nada a perder.", "Two blows from someone with nothing left to lose."], 32, "damage", [72, 92], "slash", "#ff5a2c", { effect: "double_shot", cooldown: 4 }),
    spell("reckless_swing", 4, ["Golpe Insano", "Reckless Swing"], ["Todo o peso do corpo em um golpe.", "The whole body behind one swing."], 8, "damage", [28, 37], "slash", "#f08a3c", { cooldown: 2 }),
    spell("blood_thirst", 6, ["Sede de Sangue", "Blood Thirst"], ["Fere e cura você em metade do dano.", "Wounds and heals you for half the damage."], 10, "damage", [26, 35], "bleed_slash", "#e8364a", { effect: "drain", cooldown: 3 }),
    spell("execute", 10, ["Execução", "Execute"], ["Dano dobrado se o monstro estiver com pouca vida. Na insanidade, bate 50% mais forte.", "Double damage when the monster is low on health. In madness it hits 50% harder."], 15, "damage", [60, 77], "bleed_slash", "#b3123a", { effect: "execute", cooldown: 3 }),
    spell("rampage", 12, ["Fúria Total", "Rampage"], ["Dois golpes brutais em uma ação.", "Two brutal hits in one action."], 20, "damage", [32, 42], "slash", "#ff5a2c", { effect: "double_shot", cooldown: 4 }),
    ...KNIGHT,
  ],
  elemental: [
    spell("white_silence", 16, ["Silêncio Branco", "White Silence"], ["Neve que congela: o monstro causa 35% menos dano por 2 turnos.", "Freezing snow: the monster deals 35% less damage for 2 turns."], 38, "damage", [104, 132], "ice_bolt", "#d8f0ff", { effect: "weaken", cooldown: 3 }),
    spell("falling_star", 22, ["Estrela Cadente", "Falling Star"], ["Toda a energia do céu em um ponto só.", "All the energy of the sky in a single point."], 54, "damage", [170, 215], "lightning", "#c39bff", { cooldown: 4 }),
    spell("ice_spike", 4, ["Estaca de Gelo", "Ice Spike"], ["Congela o monstro: ele causa 35% menos dano por 2 turnos.", "Chills the monster: it deals 35% less damage for 2 turns."], 11, "damage", [16, 22], "ice_bolt", "#8fe3ff", { effect: "weaken", cooldown: 2, aliases: ["gelo", "ice", "exori frigo"] }),
    // The path of fire
    spell("furnace", 16, ["Fornalha", "Furnace"], ["Fecha o monstro dentro do fogo por 3 turnos.", "Shuts the monster inside the fire for 3 turns."], 40, "damage", [100, 128], "fire_burst", "#ff6a2c", { effect: "burn", cooldown: 3 }),
    spell("sunfall", 22, ["Solaris", "Solaris"], ["Um pedaço do sol cai e queima por 3 turnos.", "A piece of the sun falls and burns for 3 turns."], 54, "damage", [156, 198], "fire_burst", "#ffd84a", { effect: "burn", cooldown: 4 }),
    // The path of lightning
    spell("static_spark", 6, ["Faísca", "Spark"], ["Uma descarga rápida, que volta logo.", "A quick jolt, soon ready again."], 13, "damage", [27, 36], "energy_bolt", "#ffe45c", { cooldown: 2 }),
    spell("storm_eye", 16, ["Trovoada", "Storm Eye"], ["O centro da tempestade em cima do monstro.", "The eye of the storm above the monster."], 36, "damage", [112, 142], "lightning", "#c39bff", { cooldown: 3 }),
    // The path of ice
    spell("frostbite", 6, ["Geada", "Frostbite"], ["Prende os pés do monstro: ele não avança e perde uma ação por 1 turno.", "Freezes the monster's feet: it cannot advance and loses one action for 1 turn."], 14, "damage", [22, 30], "ice_bolt", "#bfeaff", { effect: "snare", cooldown: 5 }),
    spell("glacial_grip", 12, ["Nevasca", "Blizzard"], ["O monstro causa 35% menos dano por 2 turnos.", "The monster deals 35% less damage for 2 turns."], 30, "damage", [70, 90], "ice_bolt", "#8fe3ff", { effect: "weaken", cooldown: 3 }),
    spell("winter_crown", 22, ["Coroa do Inverno", "Winter Crown"], ["O inverno inteiro em um golpe: 35% menos dano por 2 turnos.", "A whole winter in one blow: 35% less damage for 2 turns."], 50, "damage", [150, 188], "ice_bolt", "#eaffff", { effect: "weaken", cooldown: 4 }),
    spell("flame_wave", 6, ["Onda de Chamas", "Flame Wave"], ["Deixa o alvo em chamas por 3 turnos.", "Sets the target on fire for 3 turns."], 16, "damage", [20, 28], "fire_burst", "#ff8a3c", { effect: "burn", cooldown: 3 }),
    spell("chain_lightning", 10, ["Corrente de Raios", "Chain Lightning"], ["Raios seguidos que atravessam o alvo.", "Bolt after bolt through the target."], 24, "damage", [58, 76], "lightning", "#ffe45c", { cooldown: 3 }),
    spell("meteor", 12, ["Meteoro", "Meteor"], ["Uma rocha em chamas cai do céu e queima por 3 turnos.", "A burning rock falls from the sky and burns for 3 turns."], 34, "damage", [62, 82], "fire_burst", "#ff5722", { effect: "burn", cooldown: 4 }),
    // The first five in the shape of each path: `FORMS` in combat/paths.ts says which takes the place of which.
    spell("fire_breath", 3, ["Labareda", "Fire Jet"], ["Um jato de fogo que atravessa o alvo.", "A jet of fire that goes through the target."], 12, "damage", [24, 33], "fire_burst", "#ff8a3c", { aliases: ["jato de fogo"] }),
    spell("ember_lance", 4, ["Lança em Brasa", "Ember Lance"], ["Crava no alvo e solta cinza nos olhos dele: 35% menos dano por 2 turnos.", "Sinks in and throws ash in its eyes: 35% less damage for 2 turns."], 11, "damage", [17, 23], "fire_bolt", "#ff6a2c", { effect: "weaken", cooldown: 2 }),
    spell("eruption", 8, ["Erupção", "Eruption"], ["O chão abre e cospe fogo no alvo.", "The ground opens and spits fire at the target."], 20, "damage", [44, 56], "fire_burst", "#ff5722", { cooldown: 2, aliases: ["explosao de fogo"] }),
    spell("flame_shield", 5, ["Escudo de Chamas", "Flame Shield"], ["Metade do dano recebido por 2 turnos.", "Halves incoming damage for 2 turns."], 10, "shield", [0, 0], "fire_shield", "#ff8a3c", { turns: 2, cooldown: 4 }),
    spell("volt_orb", 2, ["Esfera de Raios", "Volt Orb"], ["Uma bola de raios que estoura no alvo.", "A ball of lightning that bursts on the target."], 8, "damage", [23, 31], "energy_bolt", "#ffe45c", { aliases: ["bola de raio", "bola de raios"] }),
    spell("volt_lance", 4, ["Lança de Raio", "Lightning Lance"], ["Um raio jogado com a mão. Volta rápido.", "A bolt thrown by hand. Soon ready again."], 11, "damage", [25, 33], "lightning", "#ffe45c", { cooldown: 2 }),
    spell("tempest", 8, ["Tempestade", "Tempest"], ["Raios caem em volta do alvo.", "Bolts fall around the target."], 20, "damage", [44, 56], "lightning", "#c39bff", { cooldown: 2, aliases: ["explosao de raios"] }),
    spell("storm_shield", 5, ["Escudo de Raios", "Storm Shield"], ["Metade do dano recebido por 2 turnos.", "Halves incoming damage for 2 turns."], 10, "shield", [0, 0], "storm_shield", "#ffe45c", { turns: 2, cooldown: 4 }),
    spell("ice_orb", 2, ["Esfera de Gelo", "Ice Orb"], ["Uma bola de gelo que estilhaça no alvo.", "A ball of ice that shatters on the target."], 8, "damage", [22, 30], "ice_bolt", "#8fe3ff", { aliases: ["bola de gelo", "bola de neve"] }),
    spell("ice_ray", 3, ["Raio de Gelo", "Ice Ray"], ["Um sopro gelado que atravessa o alvo.", "A freezing breath that goes through the target."], 12, "damage", [24, 33], "frost", "#bfeaff"),
    spell("avalanche", 8, ["Avalanche", "Avalanche"], ["Neve e pedra em cima do alvo.", "Snow and rock on top of the target."], 20, "damage", [44, 56], "ice_bolt", "#d8f0ff", { cooldown: 2, aliases: ["explosao de gelo"] }),
    spell("ice_shield", 5, ["Escudo de Gelo", "Ice Shield"], ["Metade do dano recebido por 2 turnos.", "Halves incoming damage for 2 turns."], 10, "shield", [0, 0], "ice_shield", "#8fe3ff", { turns: 2, cooldown: 4 }),
    spell("prism", 6, ["Prisma", "Prism"], ["Segura parte da magia dos monstros por 10 turnos, seus e deles, e devolve metade em mana. Cresce com o nível de magia.", "Holds back part of the monsters' magic for 10 turns, yours and theirs, and returns half of it as mana. Grows with magic level."], 14, "buff", [0, 0], "shield_wave", "#c8b8ff", { effect: "prism" }),
    ...MAGE,
  ],
  curse: [
    spell("black_bloom", 16, ["Flor Negra", "Black Bloom"], ["Veneno que floresce por 3 turnos.", "Poison that blooms for 3 turns."], 34, "damage", [170, 210], "poison_bubbles", "#6fa03c", { effect: "poison", cooldown: 3 }),
    spell("harvest", 22, ["Colheita", "Harvest"], ["Colhe a vida do monstro: metade do dano cura você.", "Reaps the monster: half the damage heals you."], 48, "damage", [230, 285], "death_bolt", "#d14fa8", { effect: "drain", cooldown: 4 }),
    spell("life_drain", 4, ["Dreno de Vida", "Life Drain"], ["Rouba vida: cura você em metade do dano.", "Steals life: heals you for half the damage."], 9, "damage", [20, 27], "death_bolt", "#d14fa8", { effect: "drain", cooldown: 2 }),
    spell("hex", 12, ["Praga", "Hex"], ["O monstro fica lento: causa 35% menos dano por 2 turnos. Nível de magia faz durar mais.", "The monster grows sluggish: 35% less damage for 2 turns. Magic level makes it last."], 10, "damage", [18, 26], "sigil", "#a45cf0", { effect: "weaken", cooldown: 4 }),
    spell("shackles", 8, ["Grilhões", "Shackles"], ["Prende o monstro ao chão: ele não avança e perde uma ação por 2 turnos. Nível de magia faz durar mais.", "Chains the monster to the ground: it cannot advance and loses one action for 2 turns. Magic level makes it last."], 14, "damage", [30, 40], "sigil", "#8a6fd0", { effect: "snare", cooldown: 5, aliases: ["prender", "segurar"] }),
    spell("death_strike", 10, ["Golpe da Morte", "Death Strike"], ["Dano dobrado se o monstro estiver com pouca vida.", "Double damage when the monster is low on health."], 20, "damage", [106, 132], "death_bolt", "#5c3a8a", { effect: "execute", cooldown: 3, aliases: ["exori mort"] }),
    spell("plague", 6, ["Pestilência", "Plague"], ["Estoura todas as maldições de uma vez e envenena por 3 turnos. Precisa de 2 ou mais maldições.", "Bursts every curse at once and poisons for 3 turns. It needs 2 curses or more."], 14, "damage", [16, 24], "poison_bubbles", "#8ac926", { effect: "poison", cooldown: 3 }),
    ...MAGE.filter((entry) => entry.id !== "arcane_burst"),
  ],
  classic: [
    spell("dawn_chorus", 16, ["Coro da Alvorada", "Dawn Chorus"], ["Cura muito agora e mais um pouco por 3 turnos.", "Heals a lot now and a little more for 3 turns."], 30, "heal", [120, 146], "regen_sparkles", "#ffe08a", { effect: "regen", cooldown: 3 }),
    spell("noon_verdict", 22, ["Sentença do Meio-Dia", "Noon Verdict"], ["Luz sagrada que fere e cura: um quarto do dano vira vida para quem mais precisa.", "Holy light that wounds and heals: a quarter of the damage becomes life for whoever needs it most."], 46, "damage", [150, 190], "lightning", "#fff0a8", { cooldown: 3 }),
    spell("holy_bolt", 4, ["Raio Sagrado", "Holy Bolt"], ["Fere, e um quarto do dano cura quem do grupo mais precisa. Sozinho, cura você.", "Wounds, and a quarter of the damage heals whoever in the party needs it most. Alone, it heals you."], 7, "damage", [18, 25], "energy_bolt", "#fff0a8"),
    spell("renew", 6, ["Renovação", "Renew"], ["Cura agora e mais um pouco por 3 turnos.", "Heals now and a little more for 3 turns."], 11, "heal", [14, 18], "regen_sparkles", "#7ff0c0", { effect: "regen", cooldown: 3 }),
    spell("salvation", 10, ["Salvação", "Salvation"], ["A maior cura do jogo.", "The strongest heal in the game."], 20, "heal", [78, 96], "heal_sparkles", "#ffd84a", { cooldown: 3, aliases: ["exura gran mas res"] }),
    spell("judgement", 12, ["Julgamento", "Judgement"], ["O monstro recebe 30% mais dano por 3 turnos.", "The monster takes 30% more damage for 3 turns."], 24, "damage", [56, 72], "lightning", "#ffc94a", { effect: "mark", cooldown: 4 }),
    ...HEALER,
  ],
  naturalist: [
    spell("hungry_grove", 16, ["Bosque Faminto", "Hungry Grove"], ["O bosque segura o monstro por 1 turno e bebe a vida dele por você.", "The grove holds the monster for 1 turn and drinks its life for you."], 32, "damage", [100, 126], "earth_bolt", "#4f9e4a", { effect: "entangle", cooldown: 5 }),
    spell("mountain_wakes", 22, ["A Montanha Acorda", "The Mountain Wakes"], ["A terra inteira cai sobre o alvo.", "The whole earth falls on the target."], 46, "damage", [165, 205], "earth_bolt", "#a8713f", { cooldown: 4 }),
    spell("vine_grip", 4, ["Cipó Constritor", "Vine Grip"], ["Vinhas prendem o monstro por 1 turno e sugam um pouco da vida dele para você.", "Vines hold the monster for 1 turn and feed some of its life to you."], 8, "damage", [14, 18], "earth_bolt", "#4f9e4a", { effect: "entangle", cooldown: 5, aliases: ["cipo"] }),
    spell("bloom", 6, ["Florescer", "Bloom"], ["Cura agora e mais um pouco por 3 turnos.", "Heals now and a little more for 3 turns."], 9, "heal", [10, 14], "regen_sparkles", "#ff9ec7", { effect: "regen", cooldown: 5 }),
    spell("wild_storm", 10, ["Fúria da Natureza", "Wild Storm"], ["Vento, folhas e pedras contra o alvo.", "Wind, leaves and stones against the target."], 20, "damage", [72, 92], "earth_bolt", "#7ed957", { cooldown: 3 }),
    spell("ancient_roots", 12, ["Raízes Ancestrais", "Ancient Roots"], ["Raízes que prendem o monstro por 1 turno e devolvem vida a você.", "Roots that hold the monster for 1 turn and return life to you."], 24, "damage", [42, 54], "earth_bolt", "#a8713f", { effect: "entangle", cooldown: 4, aliases: ["raizes"] }),
    ...HEALER,
  ],
  assassin: [
    spell("widows_kiss", 16, ["Beijo da Viúva", "Widow's Kiss"], ["Uma lâmina banhada em veneno por 3 turnos.", "A blade bathed in poison for 3 turns."], 26, "damage", [98, 122], "poison_bubbles", "#8ac926", { effect: "poison", cooldown: 3 }),
    spell("thousand_cuts", 22, ["Mil Cortes", "Thousand Cuts"], ["Dois ataques rápidos demais para contar.", "Two attacks too quick to count."], 34, "damage", [84, 106], "slash", "#dfe7ef", { effect: "double_shot", cooldown: 4 }),
    spell("expose_weakness", 4, ["Ponto Fraco", "Expose Weakness"], ["Acha a brecha: o monstro recebe 30% mais dano por 3 turnos.", "Finds the gap: the monster takes 30% more damage for 3 turns."], 8, "damage", [16, 22], "slash", "#ff7a54", { effect: "mark", cooldown: 4 }),
    spell("shadow_veil", 5, ["Manto das Sombras", "Shadow Veil"], ["Metade do dano recebido por 2 turnos.", "Halves incoming damage for 2 turns."], 8, "shield", [0, 0], "shield_wave", "#7d5cc0", { turns: 2, cooldown: 4 }),
    spell("smoke_bomb", 6, ["Bomba de Fumaça", "Smoke Bomb"], ["O monstro erra por 2 turnos. Chefes ainda atacam uma vez.", "The monster misses for 2 turns. Bosses still strike once."], 10, "damage", [1, 1], "sigil", "#9aa3b5", { effect: "blind", cooldown: 5 }),
    spell("fan_of_knives", 8, ["Leque de Facas", "Fan of Knives"], ["Uma chuva de facas arremessadas.", "A spray of thrown knives."], 14, "damage", [38, 50], "slash", "#dfe7ef", { cooldown: 2 }),
    spell("assassinate", 10, ["Assassinar", "Assassinate"], ["Dano dobrado se o monstro estiver com pouca vida.", "Double damage when the monster is low on health."], 16, "damage", [56, 72], "bleed_slash", "#e8364a", { effect: "execute", cooldown: 3 }),
    spell("death_dance", 12, ["Dança da Morte", "Death Dance"], ["Dois golpes mortais em uma ação.", "Two deadly strikes in one action."], 22, "damage", [34, 43], "slash", "#a45cf0", { effect: "double_shot", cooldown: 4 }),
  ],
  hunter: [
    spell("comet_arrow", 16, ["Flecha Cometa", "Comet Arrow"], ["Uma flecha em chamas que queima por 3 turnos.", "A blazing arrow that burns for 3 turns."], 26, "damage", [96, 120], "fire_burst", "#ff8a3c", { effect: "burn", cooldown: 3 }),
    spell("end_of_the_hunt", 22, ["Fim da Caçada", "End of the Hunt"], ["Dano dobrado se o monstro estiver com pouca vida.", "Double damage when the monster is low on health."], 34, "damage", [140, 176], "arrow", "#ffcf5a", { effect: "execute", cooldown: 4 }),
    spell("poison_arrow", 4, ["Flecha Venenosa", "Poison Arrow"], ["Envenena o alvo por 3 turnos.", "Poisons the target for 3 turns."], 7, "damage", [12, 17], "arrow", "#8ac926", { effect: "poison", cooldown: 2 }),
    spell("explosive_arrow", 6, ["Flecha Explosiva", "Explosive Arrow"], ["Explode e queima por 3 turnos.", "Explodes and burns for 3 turns."], 11, "damage", [18, 25], "fire_burst", "#ff8a3c", { effect: "burn", cooldown: 3 }),
    spell("prey_mark", 10, ["Marca da Presa", "Prey Mark"], ["O monstro recebe 30% mais dano por 3 turnos.", "The monster takes 30% more damage for 3 turns."], 13, "damage", [36, 46], "snare_arrow", "#e0563a", { effect: "mark", cooldown: 4 }),
    spell("volley", 12, ["Rajada de Flechas", "Volley"], ["Duas flechas pesadas em uma ação.", "Two heavy arrows in one action."], 20, "damage", [38, 49], "arrow", "#ffcf5a", { effect: "double_shot", cooldown: 4 }),
    ...ARCHER,
  ],
};
for (const list of Object.values(MORE_SPELLS)) list.sort((a, b) => (a.level ?? 1) - (b.level ?? 1));

/** Added after the others, at the end of each list, so nobody's keys move. Each brings a rule of its own. */
const MIRROR: [string, string] = ["Por 4 turnos, metade de cada golpe volta para o monstro.", "For 4 turns, half of every blow goes back to the monster."];
const HASTE: [string, string] = ["Um ataque básico a mais por turno, por 3 turnos, a partir do próximo.", "One more basic attack a turn, for 3 turns, starting on the next."];
const LATER: Record<BranchId, SpellDef[]> = {
  guardian: [
    spell("mirror_wall", 11, ["Muralha de Espelhos", "Mirror Wall"], ["Por 4 turnos, cada golpe volta inteiro para o monstro.", "For 4 turns, every blow goes back whole to the monster."], 5, "buff", [0, 0], "shield_wave", "#dfe7ef", { effect: "reflect", cooldown: 7 }),
    spell("final_oath", 18, ["Voto Final", "Final Vow"], ["Por 3 turnos nenhum golpe derruba você e os seus batem 50% mais forte. Devolve 25% da sua vida.", "For 3 turns no blow can bring you down and yours hit 50% harder. Returns 25% of your health."], 0, "buff", [0, 0], "shield_wave", "#ffe08a", { effect: "undying", cooldown: 12 }),
  ],
  berserker: [
    spell("blood_price", 7, ["Preço de Sangue", "Blood Price"], ["Custa 12% da sua vida e quase nenhuma mana. Bate muito forte.", "Costs 12% of your health and hardly any mana. Hits very hard."], 5, "damage", [42, 54], "bleed_slash", "#ff3b4a", { effect: "sacrifice", cooldown: 3 }),
    spell("frenzy", 14, ["Mãos em Frenesi", "Frenzied Hands"], HASTE, 16, "buff", [0, 0], "blessing", "#ff5a2c", { effect: "haste", cooldown: 8 }),
  ],
  elemental: [
    spell("inner_well", 7, ["Poço Interior", "Inner Well"], ["Respira fundo: 30% da sua mana volta.", "A deep breath: 30% of your mana returns."], 0, "buff", [0, 0], "regen_sparkles", "#48a2e3", { effect: "meditate", cooldown: 9 }),
    spell("unravel", 14, ["Ruptura", "Rupture"], ["Consome fogo, gelo, prisão ou veneno que já esteja no monstro e bate 60% mais forte.", "Consumes the fire, ice, hold or poison already on the monster and hits 60% harder."], 28, "damage", [74, 94], "energy_bolt", "#ff7ad8", { effect: "combust", cooldown: 3 }),
  ],
  curse: [
    spell("dark_pact", 7, ["Pacto Sombrio", "Dark Pact"], ["Troca 12% da sua vida por 30% da sua mana.", "Trades 12% of your health for 30% of your mana."], 0, "buff", [0, 0], "death_bolt", "#8a4ad8", { effect: "tap", cooldown: 7 }),
    spell("bound_shade", 14, ["Sombra Cativa", "Bound Shade"], ["Uma sombra luta ao seu lado por 4 turnos, e cada golpe dela põe uma maldição.", "A shade fights at your side for 4 turns, and each of its blows lays a curse."], 14, "buff", [0, 0], "death_bolt", "#a45cf0", { effect: "ally", cooldown: 9 }),
  ],
  classic: [
    spell("absolution", 7, ["Absolvição", "Absolution"], ["Cura e tira veneno, teia, lentidão e fraqueza.", "Heals and takes away venom, web, slowness and weakness."], 13, "heal", [24, 32], "heal_sparkles", "#eaffff", { effect: "cleanse", cooldown: 3 }),
    spell("guardian_light", 18, ["Luz Guardiã", "Guardian Light"], ["Devolve 70% da sua vida, e por 3 turnos nenhum golpe derruba você.", "Returns 70% of your health, and for 3 turns no blow can bring you down."], 0, "buff", [0, 0], "heal_sparkles", "#ffe9a8", { effect: "undying", cooldown: 12 }),
  ],
  naturalist: [
    spell("bark_skin", 11, ["Casca Viva", "Living Bark"], MIRROR, 5, "buff", [0, 0], "shield_wave", "#8a6a3c", { effect: "reflect", cooldown: 7 }),
    spell("grove_beast", 14, ["Fera do Bosque", "Beast of the Grove"], ["Uma fera do bosque luta ao seu lado por 4 turnos.", "A beast of the grove fights at your side for 4 turns."], 24, "buff", [0, 0], "earth_bolt", "#7ed957", { effect: "ally", cooldown: 9 }),
  ],
  assassin: [
    spell("quick_hands", 11, ["Mãos Ligeiras", "Quick Hands"], HASTE, 14, "buff", [0, 0], "slash", "#dfe7ef", { effect: "haste", cooldown: 8 }),
    spell("vanish", 14, ["Passo Invisível", "Unseen Step"], ["O monstro perde você de vista por 1 turno, e o seu próximo golpe bate 50% mais forte.", "The monster loses sight of you for 1 turn, and your next blow lands 50% harder."], 12, "buff", [0, 0], "sigil", "#7d5cc0", { effect: "vanish", cooldown: 6 }),
  ],
  hunter: [
    spell("hunting_hawk", 11, ["Ave de Caça", "Hunting Bird"], ["Um falcão luta ao seu lado por 4 turnos.", "A hawk fights at your side for 4 turns."], 14, "buff", [0, 0], "arrow", "#e0a04a", { effect: "ally", cooldown: 9 }),
    spell("steady_aim", 14, ["Mira Firme", "Steady Aim"], ["O seu próximo golpe bate 50% mais forte.", "Your next blow lands 50% harder."], 12, "buff", [0, 0], "blessing", "#f4d03f", { effect: "focus", cooldown: 5 }),
  ],
};
for (const [branch, list] of Object.entries(LATER)) MORE_SPELLS[branch as BranchId].push(...list);
