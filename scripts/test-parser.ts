import { createInitialState } from "../src/game/helpers.ts";
import { parseCommand, type ParseContext } from "../src/game/voice/parser.ts";
import { createSpeechTurn } from "../src/game/voice/speech.ts";
import type { ParsedCommand } from "../src/game/types.ts";

const mage = createInitialState("mage", true, "pt");
const knight = createInitialState("knight", true, "pt");

const exploreCtx: ParseContext = {
  lang: "pt",
  vocation: "mage",
  branch: "elemental",
  inventory: mage.player.inventory,
  inCombat: false,
  mapOpen: false,
  nearFountain: false,
  nearMerchant: false,
  inVillage: false,
};

const combatCtx: ParseContext = {
  ...exploreCtx,
  inCombat: true,
};

const knightCombatCtx: ParseContext = {
  lang: "pt",
  vocation: "knight",
  branch: "guardian",
  inventory: knight.player.inventory,
  inCombat: true,
  mapOpen: false,
  nearFountain: false,
  nearMerchant: false,
  inVillage: false,
};

interface Case {
  input: string;
  ctx?: ParseContext;
  expect: (cmd: ParsedCommand | null) => boolean;
  describe: string;
}

function isMove(cmd: ParsedCommand | null, dir: string, steps: number): boolean {
  return cmd?.type === "move" && cmd.dir === dir && cmd.steps === steps;
}

const cases: Case[] = [
  { input: "leste", describe: "move east 1", expect: (cmd) => isMove(cmd, "east", 1) },
  { input: "sul", describe: "move south 1", expect: (cmd) => isMove(cmd, "south", 1) },
  {
    input: "10 passos à esquerda",
    describe: "move west 10",
    expect: (cmd) => isMove(cmd, "west", 10),
  },
  {
    input: "10 passos ao sul",
    describe: "move south 10",
    expect: (cmd) => isMove(cmd, "south", 10),
  },
  { input: "5 steps east", describe: "move east 5", expect: (cmd) => isMove(cmd, "east", 5) },
  { input: "abrir mapa", describe: "open world map", expect: (cmd) => cmd?.type === "map_open" },
  { input: "abrir conta", describe: "open account panel", expect: (cmd) => cmd?.type === "account_open" },
  { input: "personagens", describe: "open character profiles", expect: (cmd) => cmd?.type === "account_open" },
  { input: "caçar afk", describe: "open AFK hunt panel", expect: (cmd) => cmd?.type === "hunt_open" },
  { input: "iniciar caça", describe: "start hunt opens AFK panel", expect: (cmd) => cmd?.type === "hunt_open" },
  { input: "resgatar caça", describe: "claim AFK hunt", expect: (cmd) => cmd?.type === "hunt_claim" },
  { input: "fechar mapa", describe: "close world map", expect: (cmd) => cmd?.type === "map_close" },
  {
    input: "bola de fogo",
    describe: "cast fireball",
    expect: (cmd) => cmd?.type === "art" && cmd.id === "elemental_00",
  },
  {
    input: "atacar com Espada Vorpal",
    describe: "named attack with unowned Vorpal Sword",
    expect: (cmd) =>
      cmd?.type === "attack" &&
      typeof cmd.namedItem === "string" &&
      /espada vorpal/i.test(cmd.namedItem),
  },
  { input: "Leste.", describe: "east with trailing punctuation", expect: (cmd) => isMove(cmd, "east", 1) },
  {
    input: "3.",
    describe: "exploration option 3 uses HP potion",
    expect: (cmd) => cmd?.type === "use_item" && cmd.itemQuery === "health potion",
  },
  { input: "1", describe: "exploration option 1 opens map", expect: (cmd) => cmd?.type === "map_open" },
  {
    input: "três",
    describe: "PT word tres uses HP potion",
    expect: (cmd) => cmd?.type === "use_item" && cmd.itemQuery === "health potion",
  },
  {
    input: "tres",
    describe: "PT word tres without accent uses HP potion",
    expect: (cmd) => cmd?.type === "use_item" && cmd.itemQuery === "health potion",
  },
  {
    input: "three",
    describe: "EN word three uses HP potion",
    expect: (cmd) => cmd?.type === "use_item" && cmd.itemQuery === "health potion",
  },
  {
    input: "opção 3, 5 passos",
    describe: "prefixed option 3 still uses HP potion",
    expect: (cmd) => cmd?.type === "use_item" && cmd.itemQuery === "health potion",
  },
  {
    input: "número 2",
    describe: "prefixed option 2 minimizes the item panel",
    expect: (cmd) => cmd?.type === "hud_minimize",
  },
  {
    input: "option 4",
    describe: "EN prefixed option 4 uses MP potion",
    expect: (cmd) => cmd?.type === "use_item" && cmd.itemQuery === "mana potion",
  },
  {
    input: "5",
    describe: "exploration option 5 attacks away from village",
    expect: (cmd) => cmd?.type === "attack" && !cmd.namedItem,
  },
  {
    input: "6",
    describe: "exploration option 6 opens depot",
    expect: (cmd) => cmd?.type === "depot_open",
  },
  { input: "1", ctx: { ...combatCtx, arts: ["a", "b", "c", null, null, null, null, null, "vita"] }, describe: "combat option 1 is the first spell", expect: (cmd) => cmd?.type === "art" && cmd.id === "a" },
  { input: "dois", ctx: { ...combatCtx, arts: ["a", "b", "c", null, null, null, null, null, "vita"] }, describe: "combat option 2 is the second", expect: (cmd) => cmd?.type === "art" && cmd.id === "b" },
  { input: "3.", ctx: { ...combatCtx, arts: ["a", "b", "c", null, null, null, null, null, "vita"] }, describe: "combat option 3 is the third", expect: (cmd) => cmd?.type === "art" && cmd.id === "c" },
  { input: "four", ctx: { ...combatCtx, arts: ["a", "b", "c", null, null, null, null, null, "vita"] }, describe: "combat option 4 is still shut", expect: (cmd) => cmd?.type === "blocked" },
  { input: "nove", ctx: { ...combatCtx, arts: ["a", "b", "c", null, null, null, null, null, "vita"] }, describe: "combat option 9 heals", expect: (cmd) => cmd?.type === "art" && cmd.id === "vita" },
  { input: "10", ctx: { ...combatCtx, arts: ["a", "b", "c", null, null, null, null, null, "vita"] }, describe: "combat option 10 is the weapon", expect: (cmd) => cmd?.type === "attack" },
  { input: "próximo alvo", ctx: { ...combatCtx, arts: ["a", "b", "c", null, null, null, null, null, "vita"] }, describe: "combat option next target", expect: (cmd) => cmd?.type === "aim" && cmd.next === true },
  {
    input: "três",
    describe: "spoken tres is option 3",
    expect: (cmd) => cmd?.type === "use_item" && cmd.itemQuery === "health potion",
  },
  {
    input: "3",
    describe: "digit 3 is option 3",
    expect: (cmd) => cmd?.type === "use_item" && cmd.itemQuery === "health potion",
  },
  {
    input: "3º",
    describe: "ordinal 3 is option 3",
    expect: (cmd) => cmd?.type === "use_item" && cmd.itemQuery === "health potion",
  },
  {
    input: "opção três",
    describe: "opcao tres is option 3",
    expect: (cmd) => cmd?.type === "use_item" && cmd.itemQuery === "health potion",
  },
  {
    input: "número três",
    describe: "numero tres is option 3",
    expect: (cmd) => cmd?.type === "use_item" && cmd.itemQuery === "health potion",
  },
  {
    input: "opção número 3",
    describe: "opcao numero 3 is option 3",
    expect: (cmd) => cmd?.type === "use_item" && cmd.itemQuery === "health potion",
  },
  {
    input: "opção 3 leste",
    describe: "option 3 plus leftover label still option 3",
    expect: (cmd) => cmd?.type === "use_item" && cmd.itemQuery === "health potion",
  },
  {
    input: "3 leste",
    describe: "3 leste is option 3",
    expect: (cmd) => cmd?.type === "use_item" && cmd.itemQuery === "health potion",
  },
  {
    input: "três opção três número três",
    describe: "repeated option speech still resolves to 3",
    expect: (cmd) => cmd?.type === "use_item" && cmd.itemQuery === "health potion",
  },
  { input: "leste 3", describe: "leste 3 moves east 3 steps", expect: (cmd) => isMove(cmd, "east", 3) },
  { input: "last 3", describe: "phonetic last 3 moves east 3", expect: (cmd) => isMove(cmd, "east", 3) },
  {
    input: "3 passos ao leste",
    describe: "3 passos ao leste stays a 3-step move",
    expect: (cmd) => isMove(cmd, "east", 3),
  },
  {
    input: "3",
    describe: "exploration option 3 after combat uses HP potion",
    expect: (cmd) => cmd?.type === "use_item" && cmd.itemQuery === "health potion",
  },
  { input: "bag", describe: "bag toggles backpack", expect: (cmd) => cmd?.type === "bag_toggle" },
  { input: "bolsa", describe: "bolsa toggles backpack", expect: (cmd) => cmd?.type === "bag_toggle" },
  { input: "mochila", describe: "mochila toggles backpack", expect: (cmd) => cmd?.type === "bag_toggle" },
  { input: "abrir bag", describe: "abrir bag expands the item panel", expect: (cmd) => cmd?.type === "hud_expand" },
  {
    input: "abrir bolsa",
    describe: "abrir bolsa expands the item panel",
    expect: (cmd) => cmd?.type === "hud_expand",
  },
  { input: "fechar bag", describe: "fechar bag minimizes the item panel", expect: (cmd) => cmd?.type === "hud_minimize" },
  {
    input: "fechar bolsa",
    describe: "fechar bolsa minimizes the item panel",
    expect: (cmd) => cmd?.type === "hud_minimize",
  },
  { input: "minimizar voz", describe: "minimizar voz collapses the voice panel", expect: (cmd) => cmd?.type === "voice_minimize" },
  { input: "esconder voz", describe: "esconder voz collapses the voice panel", expect: (cmd) => cmd?.type === "voice_minimize" },
  { input: "expandir voz", describe: "expandir voz opens the voice panel", expect: (cmd) => cmd?.type === "voice_expand" },
  { input: "mostrar voz", describe: "mostrar voz opens the voice panel", expect: (cmd) => cmd?.type === "voice_expand" },
  { input: "minimize voice", describe: "minimize voice collapses the voice panel", expect: (cmd) => cmd?.type === "voice_minimize" },
  { input: "show voice", describe: "show voice opens the voice panel", expect: (cmd) => cmd?.type === "voice_expand" },
  { input: "minimizar", describe: "minimizar collapses the item panel", expect: (cmd) => cmd?.type === "hud_minimize" },
  { input: "minimizar itens", describe: "minimizar itens collapses the item panel", expect: (cmd) => cmd?.type === "hud_minimize" },
  { input: "minimizar bag", describe: "minimizar bag collapses the item panel", expect: (cmd) => cmd?.type === "hud_minimize" },
  { input: "minimizar bolsa", describe: "minimizar bolsa collapses the item panel", expect: (cmd) => cmd?.type === "hud_minimize" },
  { input: "esconder itens", describe: "esconder itens collapses the item panel", expect: (cmd) => cmd?.type === "hud_minimize" },
  { input: "esconder bolsa", describe: "esconder bolsa collapses the item panel", expect: (cmd) => cmd?.type === "hud_minimize" },
  { input: "fechar itens", describe: "fechar itens collapses the item panel", expect: (cmd) => cmd?.type === "hud_minimize" },
  { input: "expandir", describe: "expandir opens the item panel", expect: (cmd) => cmd?.type === "hud_expand" },
  { input: "mostrar itens", describe: "mostrar itens opens the item panel", expect: (cmd) => cmd?.type === "hud_expand" },
  { input: "mostrar bolsa", describe: "mostrar bolsa opens the item panel", expect: (cmd) => cmd?.type === "hud_expand" },
  { input: "abrir itens", describe: "abrir itens opens the item panel", expect: (cmd) => cmd?.type === "hud_expand" },
  {
    input: "bolsa",
    ctx: { ...exploreCtx, hudMinimized: true },
    describe: "bolsa expands the item panel when minimized",
    expect: (cmd) => cmd?.type === "hud_expand",
  },
  {
    input: "bag",
    ctx: { ...exploreCtx, hudMinimized: true },
    describe: "bag expands the item panel when minimized",
    expect: (cmd) => cmd?.type === "hud_expand",
  },
  {
    input: "2",
    ctx: { ...exploreCtx, hudMinimized: true },
    describe: "option 2 expands the item panel when minimized",
    expect: (cmd) => cmd?.type === "hud_expand",
  },
  {
    input: "leste",
    describe: "spoken leste still moves east",
    expect: (cmd) => isMove(cmd, "east", 1),
  },
  { input: "kaitar", describe: "kaitar kite command", expect: (cmd) => cmd?.type === "kaitar" },
  { input: "kaitá", describe: "kaita kite command", expect: (cmd) => cmd?.type === "kaitar" },
  { input: "kite", describe: "kite command", expect: (cmd) => cmd?.type === "kaitar" },
  {
    input: "atacar até o monstro morrer",
    describe: "auto attack until monster dies",
    expect: (cmd) => cmd?.type === "auto_attack",
  },
  {
    input: "atacar até morrer",
    describe: "auto attack until dies",
    expect: (cmd) => cmd?.type === "auto_attack",
  },
  { input: "auto atacar", describe: "auto atacar", expect: (cmd) => cmd?.type === "auto_attack" },
  { input: "para", describe: "para stops auto actions", expect: (cmd) => cmd?.type === "stop_auto" },
  { input: "parar", describe: "parar stops auto actions", expect: (cmd) => cmd?.type === "stop_auto" },
  { input: "chega", describe: "chega stops auto actions", expect: (cmd) => cmd?.type === "stop_auto" },
  {
    input: "corre leste",
    describe: "corre leste starts continuous east walk",
    expect: (cmd) => cmd?.type === "auto_walk" && cmd.dir === "east" && cmd.steps === null,
  },
  {
    input: "correr norte",
    describe: "correr norte starts continuous north walk",
    expect: (cmd) => cmd?.type === "auto_walk" && cmd.dir === "north" && cmd.steps === null,
  },
  {
    input: "corre leste dez",
    describe: "corre leste dez walks 10 east",
    expect: (cmd) => cmd?.type === "auto_walk" && cmd.dir === "east" && cmd.steps === 10,
  },
  {
    input: "corre norte 5",
    describe: "corre norte 5 walks 5 north",
    expect: (cmd) => cmd?.type === "auto_walk" && cmd.dir === "north" && cmd.steps === 5,
  },
  {
    input: "corre direita",
    describe: "corre direita walks east",
    expect: (cmd) => cmd?.type === "auto_walk" && cmd.dir === "east" && cmd.steps === null,
  },
  {
    input: "golpe de escudo",
    ctx: knightCombatCtx,
    describe: "guardian shield slam from golpe de escudo",
    expect: (cmd) => cmd?.type === "spell" && cmd.spell.id === "shield_slam",
  },
  {
    input: "guarda",
    ctx: knightCombatCtx,
    describe: "guardian guard from guarda",
    expect: (cmd) => cmd?.type === "spell" && cmd.spell.id === "guard",
  },
  {
    input: "mudar para mago",
    ctx: { ...exploreCtx, vocation: "knight", branch: "guardian", inVillage: true },
    describe: "mudar para mago is recognized as a class switch",
    expect: (cmd) => cmd?.type === "class_switch" && cmd.vocation === "mage" && cmd.branch === "elemental",
  },
  {
    input: "virar naturalista",
    ctx: { ...exploreCtx, inVillage: true },
    describe: "virar naturalista is recognized as a class switch",
    expect: (cmd) => cmd?.type === "class_switch" && cmd.vocation === "healer" && cmd.branch === "naturalist",
  },
  {
    input: "escolher berserker",
    ctx: { ...exploreCtx, vocation: "knight", branch: "guardian", inVillage: true },
    describe: "escolher berserker is recognized as a class switch",
    expect: (cmd) => cmd?.type === "class_switch" && cmd.vocation === "knight" && cmd.branch === "berserker",
  },
  {
    input: "escolher maldição",
    ctx: { ...exploreCtx, inVillage: true },
    describe: "escolher maldição is recognized as a class switch",
    expect: (cmd) => cmd?.type === "class_switch" && cmd.vocation === "mage" && cmd.branch === "curse",
  },
  {
    input: "escolher arqueiro",
    ctx: { ...exploreCtx, inVillage: true },
    describe: "escolher arqueiro is recognized as a class switch",
    expect: (cmd) => cmd?.type === "class_switch" && cmd.vocation === "archer" && cmd.branch === "hunter",
  },
  {
    input: "escolher guardião",
    ctx: { ...exploreCtx, vocation: "knight", branch: "berserker", inVillage: true },
    describe: "escolher guardião switches to guardian",
    expect: (cmd) => cmd?.type === "class_switch" && cmd.vocation === "knight" && cmd.branch === "guardian",
  },
  {
    input: "escolher assassino",
    ctx: { ...exploreCtx, vocation: "archer", branch: "hunter", inVillage: true },
    describe: "escolher assassino switches to assassin",
    expect: (cmd) => cmd?.type === "class_switch" && cmd.vocation === "archer" && cmd.branch === "assassin",
  },
  {
    input: "escolher caçador",
    ctx: { ...exploreCtx, vocation: "archer", branch: "assassin", inVillage: true },
    describe: "escolher caçador switches to hunter",
    expect: (cmd) => cmd?.type === "class_switch" && cmd.vocation === "archer" && cmd.branch === "hunter",
  },
  { input: "abrir depot", describe: "abrir depot opens the depot", expect: (cmd) => cmd?.type === "depot_open" },
  { input: "bolsa de criação", describe: "the crafting bag opens by its name", expect: (cmd) => cmd?.type === "craft_open" },
  { input: "materiais", describe: "materiais opens the crafting bag", expect: (cmd) => cmd?.type === "craft_open" },
  { input: "abrir bolsa", describe: "abrir bolsa still opens the bag", expect: (cmd) => cmd?.type === "hud_expand" || cmd?.type === "bag_open" },
  { input: "depot", describe: "depot opens the depot", expect: (cmd) => cmd?.type === "depot_open" },
  { input: "ver depot", describe: "ver depot opens the depot", expect: (cmd) => cmd?.type === "depot_open" },
  {
    input: "depositar moedas",
    describe: "depositar moedas deposits every coin stack",
    expect: (cmd) => cmd?.type === "depot_deposit_coins",
  },
  {
    input: "depositar ouro",
    describe: "depositar ouro deposits every coin stack",
    expect: (cmd) => cmd?.type === "depot_deposit_coins",
  },
  {
    input: "guardar moedas",
    describe: "guardar moedas deposits every coin stack",
    expect: (cmd) => cmd?.type === "depot_deposit_coins",
  },
  {
    input: "depositar tudo",
    describe: "depositar tudo deposits every free backpack item",
    expect: (cmd) => cmd?.type === "depot_deposit_all",
  },
  {
    input: "guardar tudo",
    describe: "guardar tudo deposits every free backpack item",
    expect: (cmd) => cmd?.type === "depot_deposit_all",
  },
  {
    input: "depositar machado",
    ctx: { ...exploreCtx, vocation: "knight", inventory: knight.player.inventory },
    describe: "depositar machado deposits the matching axe",
    expect: (cmd) => cmd?.type === "depot_deposit" && /machado/i.test(cmd.itemQuery),
  },
  {
    input: "depositar poção",
    describe: "depositar poção deposits the matching potion",
    expect: (cmd) => cmd?.type === "depot_deposit" && /poção|pocao/i.test(cmd.itemQuery),
  },
  {
    input: "depositar wand",
    ctx: exploreCtx,
    describe: "depositar wand deposits the matching wand",
    expect: (cmd) => cmd?.type === "depot_deposit" && /wand/i.test(cmd.itemQuery),
  },
  {
    input: "retirar moedas",
    describe: "retirar moedas withdraws every coin stack",
    expect: (cmd) => cmd?.type === "depot_withdraw_coins",
  },
  {
    input: "sacar moedas",
    describe: "sacar moedas withdraws every coin stack",
    expect: (cmd) => cmd?.type === "depot_withdraw_coins",
  },
  {
    input: "pegar moedas",
    describe: "pegar moedas withdraws every coin stack",
    expect: (cmd) => cmd?.type === "depot_withdraw_coins",
  },
  {
    input: "retirar machado",
    describe: "retirar machado withdraws the matching axe",
    expect: (cmd) => cmd?.type === "depot_withdraw" && /machado/i.test(cmd.itemQuery),
  },
  {
    input: "sacar poção",
    describe: "sacar poção withdraws the matching potion",
    expect: (cmd) => cmd?.type === "depot_withdraw" && /poção|pocao/i.test(cmd.itemQuery),
  },
  {
    input: "pegar wand",
    describe: "pegar wand withdraws the matching wand",
    expect: (cmd) => cmd?.type === "depot_withdraw" && /wand/i.test(cmd.itemQuery),
  },
  {
    input: "recuperar lápide",
    describe: "recuperar lapide recovers the gravestone",
    expect: (cmd) => cmd?.type === "recover_gravestone",
  },
  {
    input: "pegar lápide",
    describe: "pegar lapide recovers the gravestone",
    expect: (cmd) => cmd?.type === "recover_gravestone",
  },
  {
    input: "abrir lápide",
    describe: "abrir lapide recovers the gravestone",
    expect: (cmd) => cmd?.type === "recover_gravestone",
  },
  {
    input: "pegar itens",
    describe: "pegar itens recovers gravestone loot",
    expect: (cmd) => cmd?.type === "recover_gravestone",
  },
  {
    input: "descansar",
    describe: "descansar still rests at the fountain",
    expect: (cmd) => cmd?.type === "rest",
  },
  {
    input: "equipar clava",
    ctx: { ...exploreCtx, vocation: "knight", inventory: knight.player.inventory },
    describe: "equipar clava equips the club",
    expect: (cmd) => cmd?.type === "equip_item" && /clava/i.test(cmd.itemQuery),
  },
  {
    input: "equipar machado",
    ctx: { ...exploreCtx, vocation: "knight", inventory: knight.player.inventory },
    describe: "equipar machado equips the matching axe",
    expect: (cmd) => cmd?.type === "equip_item" && /machado/i.test(cmd.itemQuery),
  },
  {
    input: "equipar wand of vortex",
    describe: "equipar wand of vortex equips the mage wand",
    expect: (cmd) => cmd?.type === "equip_item" && /vortex/i.test(cmd.itemQuery),
  },
  {
    input: "equipar elmo",
    ctx: { ...exploreCtx, vocation: "knight", inventory: knight.player.inventory },
    describe: "equipar elmo equips the helmet",
    expect: (cmd) => cmd?.type === "equip_item" && /elmo/i.test(cmd.itemQuery),
  },
  {
    input: "vestir clava",
    ctx: { ...exploreCtx, vocation: "knight", inventory: knight.player.inventory },
    describe: "vestir clava equips the club",
    expect: (cmd) => cmd?.type === "equip_item" && /clava/i.test(cmd.itemQuery),
  },
  {
    input: "usar clava",
    ctx: { ...exploreCtx, vocation: "knight", inventory: knight.player.inventory },
    describe: "usar clava equips the club",
    expect: (cmd) => cmd?.type === "equip_item" && /clava/i.test(cmd.itemQuery),
  },
  {
    input: "desequipar arma",
    describe: "desequipar arma clears the weapon slot",
    expect: (cmd) => cmd?.type === "unequip_item" && cmd.slot === "weapon",
  },
  {
    input: "desequipar elmo",
    describe: "desequipar elmo clears the head slot",
    expect: (cmd) => cmd?.type === "unequip_item" && cmd.slot === "head",
  },
  {
    input: "tirar escudo",
    describe: "tirar escudo clears the shield slot",
    expect: (cmd) => cmd?.type === "unequip_item" && cmd.slot === "shield",
  },
  {
    input: "usar poção",
    describe: "usar poção drinks a health potion",
    expect: (cmd) => cmd?.type === "use_item" && cmd.itemQuery === "health potion",
  },
  {
    input: "beber poção",
    describe: "beber poção drinks a health potion",
    expect: (cmd) => cmd?.type === "use_item" && cmd.itemQuery === "health potion",
  },
  {
    input: "poção de vida",
    describe: "poção de vida drinks a health potion",
    expect: (cmd) => cmd?.type === "use_item" && cmd.itemQuery === "health potion",
  },
  {
    input: "poção de mana",
    describe: "poção de mana drinks a mana potion",
    expect: (cmd) => cmd?.type === "use_item" && cmd.itemQuery === "mana potion",
  },
  {
    input: "chat ola amigos",
    describe: "chat starts a world chat message",
    expect: (cmd) => cmd?.type === "world_chat" && cmd.message === "ola amigos",
  },
  {
    input: "exura sio",
    ctx: { lang: "pt", vocation: "healer", branch: "classic", inventory: createInitialState("healer", true, "pt", "classic").player.inventory },
    expect: (cmd) => cmd?.type === "exura_sio",
    describe: '"exura sio" -> party heal',
  },
  {
    input: "exeta res",
    ctx: knightCombatCtx,
    expect: (cmd) => cmd?.type === "exeta_res",
    describe: '"exeta res" -> guardian taunt',
  },
  {
    input: "convidar grupo Nardo",
    expect: (cmd) => cmd?.type === "party_invite" && cmd.name === "Nardo",
    describe: '"convidar grupo Nardo" -> party invite',
  },
  {
    input: "mestre de magias",
    describe: "mestre de magias opens the spell trainer",
    expect: (cmd) => cmd?.type === "spell_trainer_open",
  },
  {
    input: "ver magias",
    describe: "ver magias opens the spell trainer",
    expect: (cmd) => cmd?.type === "spell_trainer_open",
  },
  {
    input: "aprender bola de fogo",
    describe: "aprender bola de fogo learns a trainer spell",
    expect: (cmd) => cmd?.type === "learn_spell" && cmd.query.toLowerCase().includes("bola de fogo"),
  },
  {
    input: "comprar magia exura sio",
    describe: "comprar magia parses a trainer purchase",
    expect: (cmd) => cmd?.type === "learn_spell" && /exura sio/i.test(cmd.query),
  },
  {
    input: "habilidades",
    describe: "habilidades opens the skills panel",
    expect: (cmd) => cmd?.type === "skills_open",
  },
  {
    input: "abrir habilidades",
    describe: "abrir habilidades opens the skill tree",
    expect: (cmd) => cmd?.type === "skills_open",
  },
  {
    input: "árvore de habilidades",
    describe: "árvore de habilidades opens the skill tree",
    expect: (cmd) => cmd?.type === "skills_open",
  },
  {
    input: "curar",
    describe: "plain curar casts the heal of everybody",
    expect: (cmd) => cmd?.type === "art" && cmd.id === "vita",
  },
  {
    input: "trocar com Nardo",
    expect: (cmd) => cmd?.type === "trade_request" && cmd.name === "Nardo",
    describe: '"trocar com Nardo" -> trade request',
  },
  {
    input: "falar vamos juntos",
    describe: "falar starts a world chat message",
    expect: (cmd) => cmd?.type === "world_chat" && cmd.message === "vamos juntos",
  },
];

let failed = 0;
for (const testCase of cases) {
  const result = parseCommand(testCase.input, testCase.ctx ?? exploreCtx);
  const ok = testCase.expect(result);
  if (ok) {
    console.log(`PASS  "${testCase.input}" -> ${testCase.describe}`);
  } else {
    failed += 1;
    console.error(`FAIL  "${testCase.input}" -> ${testCase.describe}`);
    console.error("      got:", JSON.stringify(result));
  }
}

const turn = createSpeechTurn();
turn.note("Leste");
const first = turn.take();
const second = turn.take();
if (first === "Leste" && second === null) {
  console.log('PASS  iOS onend interim fallback dispatches once');
} else {
  failed += 1;
  console.error("FAIL  iOS onend interim fallback dispatches once");
  console.error("      got:", JSON.stringify({ first, second }));
}

turn.reset();
turn.note("3");
turn.note("3.");
const latest = turn.take();
if (latest === "3.") {
  console.log("PASS  speech turn keeps the latest interim transcript");
} else {
  failed += 1;
  console.error("FAIL  speech turn keeps the latest interim transcript");
  console.error("      got:", JSON.stringify(latest));
}

turn.reset();
turn.note("três");
const fromResult = turn.take();
const fromStop = turn.take();
const fromEnd = turn.take();
if (fromResult === "três" && fromStop === null && fromEnd === null) {
  console.log("PASS  speech turn dispatches once from onresult/stopListening and ignores onend");
} else {
  failed += 1;
  console.error("FAIL  speech turn dispatches once from onresult/stopListening and ignores onend");
  console.error("      got:", JSON.stringify({ fromResult, fromStop, fromEnd }));
}

if (failed > 0) {
  console.error(`\n${failed} parser test(s) failed`);
  process.exit(1);
}

console.log(`\nAll ${cases.length + 3} parser/voice tests passed`);
