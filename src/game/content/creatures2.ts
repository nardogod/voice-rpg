import type { DamageElement, MonsterMagic, MonsterTemplate, MonsterWit, ZoneId } from "../types";
import type { CreatureClass } from "./creatures";

/**
 * Twenty creatures made for this game. No two of them fight alike: each has its own set of wits and
 * a spell of its own, and their weaknesses are spread so that every element has something to hunt.
 */
export interface Entry {
  id: string;
  names: [pt: string, en: string];
  level: number;
  zone: ZoneId;
  hp: number;
  atk: [min: number, max: number];
  xp: number;
  gold: [min: number, max: number];
  wits: MonsterWit[];
  weak: DamageElement[];
  resist?: DamageElement[];
  magic: MonsterMagic;
  colors: [body: string, eye: string];
  drops: [itemId: string, chance: number][];
  type: CreatureClass;
  lore: [pt: string, en: string];
  boss?: boolean;
}

export const spell = (pt: string, en: string, element: DamageElement): MonsterMagic => ({ pt, en, element });

const ENTRIES: Entry[] = [
  { id: "mire_toad", names: ["Sapo do Lodo", "Mire Toad"], level: 3, zone: "swamp", hp: 58, atk: [10, 14], xp: 48, gold: [10, 18], wits: ["blink", "venom"], weak: ["energy"], resist: ["earth"], magic: spell("Salto do Lodo", "Mud Leap", "earth"), colors: ["#7a8f3c", "#ffb03a"], drops: [["mud_boots", 0.08], ["health_potion", 0.3], ["mana_potion", 0.15]], type: "reptile", lore: ["Salta por cima do brejo inteiro para cair em cima de você.", "Leaps across the whole bog to land on you."] },
  { id: "walking_cap", names: ["Chapéu Andante", "Walking Cap"], level: 4, zone: "forest", hp: 80, atk: [12, 16], xp: 64, gold: [10, 16], wits: ["tend", "mend"], weak: ["ice"], resist: ["earth"], magic: spell("Esporos Mansos", "Kind Spores", "earth"), colors: ["#4f6fa8", "#2a1a2e"], drops: [["spore_hat", 0.08], ["mana_potion", 0.35], ["health_potion", 0.2]], type: "vermin", lore: ["Cuida da floresta: cura os bichos feridos por perto. Derrube-o primeiro.", "Tends the forest: it heals wounded beasts nearby. Bring it down first."] },
  { id: "vault_bat", names: ["Morcego da Abóbada", "Vault Bat"], level: 5, zone: "mine", hp: 96, atk: [16, 21], xp: 82, gold: [12, 20], wits: ["swift", "leech", "skittish"], weak: ["ice"], resist: ["death"], magic: spell("Mordida Sedenta", "Thirsty Bite", "death"), colors: ["#5a4668", "#ff5a4a"], drops: [["vault_fang", 0.07], ["health_potion", 0.3], ["torch", 0.3]], type: "beast", lore: ["Bebe, foge quando apanha e volta para beber mais.", "It drinks, flees when beaten and comes back for more."] },
  { id: "reed_stalker", names: ["Espreitador do Junco", "Reed Stalker"], level: 6, zone: "swamp", hp: 140, atk: [21, 27], xp: 108, gold: [20, 32], wits: ["swift", "charge", "skittish"], weak: ["energy"], magic: spell("Bote", "Pounce", "physical"), colors: ["#3f7a68", "#ffd23f"], drops: [["reed_spear", 0.07], ["health_potion", 0.35], ["wolf_dagger", 0.05]], type: "reptile", lore: ["Fica imóvel por horas. O bote dura um segundo.", "Holds still for hours. The pounce takes a second."] },
  { id: "bandaged_king", names: ["Vizir Enfaixado", "Bandaged Vizier"], level: 8, zone: "desert", hp: 240, atk: [26, 34], xp: 195, gold: [44, 66], wits: ["freeze", "guard"], weak: ["earth"], resist: ["ice", "death"], magic: spell("Nó de Linho", "Linen Knot", "death"), colors: ["#d8c79a", "#4ad8c8"], drops: [["linen_robe", 0.06], ["maze_key", 0.04], ["strong_health_potion", 0.15], ["dwarf_ring", 0.12]], type: "undead", lore: ["Amarra os braços de quem o acorda. Você perde uma ação.", "Ties the arms of whoever wakes it. You lose an action."] },
  { id: "living_lantern", names: ["Lanterna Viva", "Living Lantern"], level: 8, zone: "crypt", hp: 195, atk: [25, 33], xp: 200, gold: [36, 58], wits: ["caster", "manaburn", "ignite"], weak: ["earth"], resist: ["energy", "fire"], magic: spell("Clarão Faminto", "Hungry Glare", "energy"), colors: ["#d8a03a", "#fff6c0"], drops: [["lantern_wand", 0.06], ["strong_mana_potion", 0.3], ["wand_of_vortex", 0.08], ["ringer_key", 0.06]], type: "undead", lore: ["Uma lanterna que ninguém segura. Nunca chega perto: queima você e a sua mana.", "A lantern nobody holds. It never comes close: it burns you and your mana."] },
  { id: "bronze_scarab", names: ["Escaravelho de Bronze", "Bronze Scarab"], level: 9, zone: "desert", hp: 245, atk: [29, 38], xp: 225, gold: [46, 70], wits: ["guard", "summon"], weak: ["earth"], resist: ["physical"], magic: spell("Enxame", "Swarm", "physical"), colors: ["#b07a34", "#5affc8"], drops: [["scarab_shield", 0.06], ["health_potion", 0.4], ["brass_shield", 0.15]], type: "vermin", lore: ["A casca apara golpes comuns, e debaixo dela mora uma família inteira.", "Its shell turns plain blows aside, and a whole family lives under it."] },
  { id: "dune_harpy", names: ["Harpia das Dunas", "Dune Harpy"], level: 10, zone: "desert", hp: 330, atk: [32, 41], xp: 285, gold: [56, 84], wits: ["caster", "swift", "skittish"], weak: ["energy"], resist: ["earth"], magic: spell("Rajada de Penas", "Feather Gale", "physical"), colors: ["#c8683c", "#ffe27a"], drops: [["harpy_hood", 0.06], ["strong_health_potion", 0.25], ["hunter_bow", 0.15]], type: "beast", lore: ["Luta do alto e só desce para fugir melhor.", "Fights from above and only lands to flee better."] },
  { id: "quarry_golem", names: ["Golem da Pedreira", "Quarry Golem"], level: 11, zone: "mine", hp: 470, atk: [33, 42], xp: 340, gold: [60, 95], wits: ["guard", "charge"], weak: ["energy"], resist: ["physical", "fire"], magic: spell("Queda de Rocha", "Rockfall", "earth"), colors: ["#8a8f9a", "#7fe3ff"], drops: [["quarry_legs", 0.06], ["steel_helmet", 0.08], ["tower_shield", 0.08]], type: "giant", lore: ["Ferro não o arranha. Raio, sim.", "Iron will not scratch it. Lightning will."] },
  { id: "velvet_vampire", names: ["Conde de Veludo", "Velvet Count"], level: 12, zone: "crypt", hp: 520, atk: [35, 44], xp: 400, gold: [80, 120], wits: ["blink", "leech"], weak: ["holy", "earth"], resist: ["death", "ice"], magic: spell("Beijo Rubro", "Red Kiss", "death"), colors: ["#7a2440", "#ff4d5e"], drops: [["velvet_robe", 0.06], ["strong_health_potion", 0.4], ["arcane_robe", 0.06]], type: "undead", lore: ["Some e aparece ao seu lado. Cada mordida devolve a vida que você tirou.", "Vanishes and appears beside you. Every bite returns the life you took."] },

  { id: "ember_newt", names: ["Tritão de Brasa", "Ember Newt"], level: 13, zone: "ashlands", hp: 560, atk: [36, 45], xp: 440, gold: [84, 125], wits: ["ignite", "breath"], weak: ["ice"], resist: ["fire"], magic: spell("Sopro de Brasa", "Ember Breath", "fire"), colors: ["#5a2c3a", "#ffe27a"], drops: [["ember_rod", 0.05], ["strong_health_potion", 0.35], ["runic_wand", 0.2]], type: "reptile", lore: ["Incha o papo antes de soprar. É a sua deixa para o escudo.", "Its throat swells before it breathes. That is your cue to shield."] },
  { id: "cinder_bones", names: ["Ossada em Brasa", "Cinder Bones"], level: 14, zone: "ashlands", hp: 600, atk: [38, 47], xp: 490, gold: [90, 135], wits: ["swift", "leech", "ignite", "rage"], weak: ["holy", "energy"], resist: ["fire", "death"], magic: spell("Toque de Carvão", "Coal Touch", "fire"), colors: ["#3a2f38", "#ff8a3c"], drops: [["cinder_sword", 0.05], ["strong_health_potion", 0.35], ["steel_sword", 0.08]], type: "undead", lore: ["O fogo não o desfaz: foi nele que ele nasceu.", "Fire does not undo it: fire is where it was born."] },
  { id: "ash_hound", names: ["Cão de Cinzas", "Ash Hound"], level: 14, zone: "ashlands", hp: 500, atk: [37, 46], xp: 450, gold: [70, 110], wits: ["pack", "swift", "ignite"], weak: ["ice", "earth"], resist: ["fire"], magic: spell("Uivo em Chamas", "Burning Howl", "fire"), colors: ["#6a5f66", "#ff5a2c"], drops: [["hound_boots", 0.05], ["health_potion", 0.5], ["steel_boots", 0.06]], type: "beast", lore: ["Nunca vem sozinho, e nunca vem devagar.", "Never comes alone, and never comes slowly."] },
  { id: "slag_giant", names: ["Gigante de Escória", "Slag Giant"], level: 16, zone: "ashlands", hp: 700, atk: [40, 49], xp: 680, gold: [130, 190], wits: ["charge", "ignite", "frenzy"], weak: ["ice", "earth"], resist: ["fire", "physical"], magic: spell("Passo de Fornalha", "Furnace Step", "fire"), colors: ["#4a3a44", "#ffb03a"], drops: [["slag_maul", 0.06], ["strong_health_potion", 0.5], ["steel_legs", 0.12]], type: "giant", lore: ["Esquenta enquanto luta: cada turno bate mais forte. Seja rápido.", "Heats up as it fights: every turn it hits harder. Be quick."] },
  { id: "rime_weaver", names: ["Tecelã do Gelo", "Rime Weaver"], level: 15, zone: "glacier", hp: 700, atk: [39, 48], xp: 560, gold: [100, 150], wits: ["web", "freeze", "venom"], weak: ["earth"], resist: ["ice"], magic: spell("Fio Gelado", "Cold Thread", "ice"), colors: ["#a8d8f0", "#5a4bd8"], drops: [["rime_legs", 0.05], ["strong_mana_potion", 0.4], ["dwarf_ring", 0.2]], type: "vermin", lore: ["Prende os pés com teia e as mãos com gelo.", "Holds your feet with web and your hands with ice."] },
  { id: "mute_wraith", names: ["Espectro Mudo", "Mute Wraith"], level: 16, zone: "glacier", hp: 660, atk: [41, 50], xp: 640, gold: [110, 170], wits: ["blink", "manaburn", "freeze"], weak: ["holy", "energy"], resist: ["physical", "ice"], magic: spell("Silêncio", "Hush", "death"), colors: ["#8fb8d8", "#eaffff"], drops: [["hush_ring", 0.05], ["strong_mana_potion", 0.5], ["arcane_hat", 0.1]], type: "undead", lore: ["Aço passa por ele. Ele passa pela sua mana.", "Steel goes through it. It goes through your mana."] },
  { id: "frost_hydra", names: ["Hidra da Geleira", "Glacier Hydra"], level: 18, zone: "glacier", hp: 900, atk: [46, 57], xp: 900, gold: [180, 260], wits: ["mend", "breath", "venom"], weak: ["energy"], resist: ["ice", "earth"], magic: spell("Três Sopros", "Three Breaths", "ice"), colors: ["#3f8fa8", "#ffe27a"], drops: [["hydra_armor", 0.07], ["strong_health_potion", 0.7], ["steel_armor", 0.12]], type: "reptile", lore: ["As feridas fecham sozinhas. Bata forte ou não bata.", "Its wounds close by themselves. Hit hard or do not hit."] },
  { id: "elder_lantern", names: ["Lanterna Anciã", "Elder Lantern"], level: 17, zone: "sanctum", hp: 780, atk: [43, 53], xp: 820, gold: [160, 230], wits: ["caster", "freeze", "manaburn", "summon"], weak: ["earth"], resist: ["energy", "fire", "ice"], magic: spell("Sete Luzes", "Seven Lights", "energy"), colors: ["#8a4ad8", "#fff0a8"], drops: [["seven_lights", 0.05], ["strong_mana_potion", 0.7], ["wand_of_dragonbreath", 0.08]], type: "undead", lore: ["Iluminou o templo por mil anos. Agora escolhe quem pode ver.", "It lit the temple for a thousand years. Now it chooses who may see."] },
  { id: "hollow_priest", names: ["Sacerdote Oco", "Hollow Priest"], level: 18, zone: "sanctum", hp: 860, atk: [45, 55], xp: 920, gold: [180, 260], wits: ["summon", "leech", "tend", "mend"], weak: ["holy", "earth"], resist: ["death"], magic: spell("Missa ao Contrário", "Backward Mass", "death"), colors: ["#3f3552", "#b8ff5a"], drops: [["hollow_hat", 0.05], ["strong_mana_potion", 0.6], ["moonlight_rod", 0.1]], type: "undead", lore: ["Chama servos e cura os aliados com a sua vida.", "Calls servants and heals its allies with your life."] },
  { id: "eclipse_lord", names: ["Senhor do Eclipse", "Eclipse Lord"], level: 20, zone: "sanctum", hp: 1900, atk: [45, 55], xp: 4200, gold: [1200, 1800], wits: ["breath", "ignite", "summon", "frenzy"], weak: ["ice", "holy"], resist: ["fire"], magic: spell("Sol Apagado", "Black Sun", "death"), colors: ["#1f1a36", "#ffb03a"], drops: [["eclipse_spear", 0.3], ["eclipse_eye", 0.15], ["strong_health_potion", 1], ["warlord_ring", 0.25], ["steel_armor", 0.4]], type: "giant", boss: true, lore: ["Engoliu o sol do templo. Cada turno que passa, a sombra pesa mais.", "It swallowed the temple's sun. With every turn the shadow grows heavier."] },
];

export const templatesOf = (entries: Entry[]): Record<string, MonsterTemplate> => Object.fromEntries(
  entries.map((entry) => [
    entry.id,
    {
      id: entry.id, name: entry.names[1], namePt: entry.names[0], level: entry.level, zone: entry.zone,
      ...(entry.boss ? { boss: true } : {}),
      wits: entry.wits, weak: entry.weak, resist: entry.resist, magic: entry.magic,
      maxHp: entry.hp, minAtk: entry.atk[0], maxAtk: entry.atk[1], xp: entry.xp, minGold: entry.gold[0], maxGold: entry.gold[1],
      bodyColor: entry.colors[0], eyeColor: entry.colors[1],
      drops: entry.drops.map(([itemId, chance]) => ({ itemId, chance })),
    },
  ]),
);
export const loreOf = (entries: Entry[]) => Object.fromEntries(entries.map((entry) => [entry.id, { type: entry.type, pt: entry.lore[0], en: entry.lore[1] }]));

export const WILD_MONSTERS = templatesOf(ENTRIES);
export const WILD_LORE = loreOf(ENTRIES);
