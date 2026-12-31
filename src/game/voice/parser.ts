import { SURGES } from "../content/surges";
import { STYLES } from "../battle/arts";
import { hearArt } from "./hearArt";
import { MATERIALS } from "../player/progress";
import { RECIPES } from "../player/crafting";
import { LINES, LINE_IDS } from "../content/tiers";
import { isCoinItem } from "../player/coins";
import { isDepositAllQuery, isAllCoinsQuery } from "../player/depot";
import { ITEMS, VOCATIONS } from "../content/data";
import {
  findAnyKnownSpell,
  findOwnedItemByQuery,
  findVocationSpell,
  normalizeText,
  slotForItem,
} from "../helpers";
import { PARTY_SPELLS } from "../content/partySpells";
import { hearFriendHeal, spellByPower } from "./powerWords";
import { hearIsle } from "../adventure/home";
import { findNpc } from "../adventure/story";
import { parseClassSwitch } from "../combat/vocations";
import type {
  MaterialId,
  SkillId,
  BranchId,
  Direction,
  InventoryEntry,
  JourneyTab,
  Lang,
  ParsedCommand,
  VocationId,
} from "../types";

/** "estilo gelo", "caminho do fogo", "style ice": all four places at once. */
function styleSaid(norm: string, branch: BranchId): number | null {
  const said = norm.match(/^(?:escolher |seguir |usar |choose |use )?(?:(?:o )?(?:estilo|caminho|trilha)(?: d[aeo]s?)?|(?:the )?(?:style|path|trail)(?: of)?) (.+)$/)?.[1];
  if (!said) return null;
  const pick = [0, 1, 2].find((i) => (["pt", "en"] as const).some((lang) => normalizeText(STYLES[branch][lang][i]) === said));
  return pick ?? null;
}

export interface ParseContext {
  lang: Lang;
  vocation: VocationId;
  branch?: BranchId;
  inventory: InventoryEntry[];
  inCombat?: boolean;
  mapOpen?: boolean;
  nearFountain?: boolean;
  nearMerchant?: boolean;
  inVillage?: boolean;
  /** The group is sharing a chest, so "quero" and "passo" are answers. */
  rolling?: boolean;
  /** Something lies on the ground here, so "take" is about it and not about the Depot. */
  loot?: boolean;
  bagOpen?: boolean;
  hudMinimized?: boolean;
  /** Ids of the spells on the bar, in order; null where the place is still shut. */
  arts?: (string | null)[];
}

const WORD_NUMS: Record<string, number> = {
  um: 1,
  uma: 1,
  one: 1,
  dois: 2,
  duas: 2,
  two: 2,
  tres: 3,
  three: 3,
  quatro: 4,
  four: 4,
  cinco: 5,
  five: 5,
  seis: 6,
  six: 6,
  sete: 7,
  seven: 7,
  oito: 8,
  eight: 8,
  nove: 9,
  nine: 9,
  dez: 10,
  ten: 10,
  onze: 11,
  eleven: 11,
  doze: 12,
  twelve: 12,
  treze: 13,
  thirteen: 13,
  quatorze: 14,
  catorze: 14,
  fourteen: 14,
  quinze: 15,
  fifteen: 15,
  dezesseis: 16,
  sixteen: 16,
  dezessete: 17,
  seventeen: 17,
  dezoito: 18,
  eighteen: 18,
  dezenove: 19,
  nineteen: 19,
  vinte: 20,
  twenty: 20,
};

function parseSteps(norm: string): number {
  const digitMatch = norm.match(/\b(\d{1,2})\b/);
  let steps = digitMatch ? parseInt(digitMatch[1], 10) : 1;
  if (!digitMatch) {
    for (const token of norm.split(/\s+/)) {
      if (WORD_NUMS[token] !== undefined) {
        steps = WORD_NUMS[token];
        break;
      }
    }
  }
  return Math.max(1, Math.min(steps, 18));
}

function moveCommand(dir: Direction, steps: number): ParsedCommand {
  return { type: "move", dir, steps };
}

const STEP_WORD = /\b(passos?|steps?)\b/;
const DIRECTION_WORD =
  /\b(norte|sul|leste|oeste|last|north|south|east|west|esquerda|direita|left|right|cima|baixo|up|down)\b/;
const STARTS_WITH_DIRECTION =
  /^(norte|sul|leste|oeste|last|north|south|east|west|esquerda|direita|left|right|cima|baixo|up|down)\b/;
const MULTI_STEP_WITH_DIRECTION =
  /\b(?:\d{1,2}|um|uma|dois|duas|tres|three|quatro|four|cinco|five|seis|six|sete|seven|oito|eight|nove|nine|dez|ten)\s+(?:passos?|steps?)\b/;
const OPTION_PREFIX_WORDS = new Set([
  "opcao",
  "numero",
  "option",
  "number",
  "op",
  "no",
  "n",
  "escolher",
  "escolho",
  "ir",
  "vai",
]);
const OPTION_FILLER_WORDS = new Set(["para", "pra", "pro", "a", "o", "the", "to"]);
const OPTION_LABEL_WORDS = new Set([
  "norte",
  "sul",
  "leste",
  "oeste",
  "last",
  "north",
  "south",
  "east",
  "west",
  "mapa",
  "map",
  "atacar",
  "attack",
  "fugir",
  "flee",
  "pocao",
  "potion",
  "hp",
  "mp",
  "bolsa",
  "bag",
  "mochila",
  "depot",
  "deposito",
]);

function parseAutoWalk(norm: string): ParsedCommand | null {
  const match = norm.match(
    /^(?:corre|correr|run)\s+(?:para\s+(?:o\s+|a\s+)?)?(norte|sul|leste|oeste|last|north|south|east|west|cima|baixo|direita|esquerda|up|down|left|right)(?:\s+(\d{1,2}|um|uma|dois|duas|tres|three|quatro|four|cinco|five|seis|six|sete|seven|oito|eight|nove|nine|dez|ten|onze|eleven|doze|twelve|treze|thirteen|quatorze|catorze|fourteen|quinze|fifteen|dezesseis|sixteen|dezessete|seventeen|dezoito|eighteen|dezenove|nineteen|vinte|twenty))?$/,
  );
  if (!match) return null;
  const dirToken = match[1];
  let dir: Direction = "north";
  if (dirToken === "sul" || dirToken === "south" || dirToken === "baixo" || dirToken === "down") dir = "south";
  else if (
    dirToken === "leste" ||
    dirToken === "east" ||
    dirToken === "direita" ||
    dirToken === "right" ||
    dirToken === "last"
  ) {
    dir = "east";
  } else if (
    dirToken === "oeste" ||
    dirToken === "west" ||
    dirToken === "esquerda" ||
    dirToken === "left"
  ) {
    dir = "west";
  }
  if (!match[2]) return { type: "auto_walk", dir, steps: null };
  const raw = match[2];
  const steps = /^\d{1,2}$/.test(raw) ? parseInt(raw, 10) : WORD_NUMS[raw] ?? 1;
  return { type: "auto_walk", dir, steps: Math.max(1, Math.min(steps, 20)) };
}

function parseBareNumber(token: string): number | null {
  if (/^\d{1,2}$/.test(token)) return parseInt(token, 10);
  if (WORD_NUMS[token] !== undefined) return WORD_NUMS[token];
  return null;
}

function stepsFromTokens(tokens: string[]): number {
  const rest = tokens.join(" ");
  const digitMatch = rest.match(/\b(\d{1,2})\b/);
  if (digitMatch) return Math.max(1, Math.min(parseInt(digitMatch[1], 10), 18));
  for (const token of tokens) {
    if (WORD_NUMS[token] !== undefined) {
      return Math.max(1, Math.min(WORD_NUMS[token], 18));
    }
  }
  return 1;
}

function isOptionPrefixToken(token: string): boolean {
  return OPTION_PREFIX_WORDS.has(token);
}

function stripLeadingOptionPrefixes(norm: string): { body: string; prefixed: boolean } {
  const tokens = norm.split(/\s+/).filter(Boolean);
  let index = 0;
  let prefixed = false;
  while (index < tokens.length) {
    const token = tokens[index];
    if (isOptionPrefixToken(token) || (prefixed && OPTION_FILLER_WORDS.has(token))) {
      prefixed = true;
      index += 1;
      continue;
    }
    break;
  }
  return { body: tokens.slice(index).join(" "), prefixed };
}

export function parseNumberedOption(
  norm: string,
  most = 6,
): { option: number; steps: number } | null {
  if (!norm) return null;

  const hasDirection = DIRECTION_WORD.test(norm);
  const hasStepWord = STEP_WORD.test(norm);
  if (hasDirection && (MULTI_STEP_WITH_DIRECTION.test(norm) || hasStepWord)) {
    return null;
  }

  const { body, prefixed } = stripLeadingOptionPrefixes(norm);
  if (!prefixed && STARTS_WITH_DIRECTION.test(norm)) {
    return null;
  }

  const tokens = (body || norm).split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return null;

  const contentTokens = tokens.filter(
    (token) => !isOptionPrefixToken(token) && !OPTION_FILLER_WORDS.has(token),
  );
  if (contentTokens.length === 0) return null;

  const optionTokens = contentTokens
    .map((token) => parseBareNumber(token))
    .filter((value): value is number => value !== null && value >= 1 && value <= most);

  const firstNumber = parseBareNumber(contentTokens[0]);
  let option: number | null = null;
  if (firstNumber !== null && firstNumber >= 1 && firstNumber <= most) {
    option = firstNumber;
  } else if (optionTokens.length > 0) {
    option = optionTokens[optionTokens.length - 1];
  }
  if (option === null) return null;

  const restTokens = contentTokens.slice(firstNumber !== null ? 1 : 0);
  if (hasStepWord && !hasDirection) {
    return { option, steps: stepsFromTokens(restTokens.length > 0 ? restTokens : contentTokens) };
  }

  const leftover = restTokens.filter((token) => {
    const value = parseBareNumber(token);
    if (value === option) return false;
    if (OPTION_LABEL_WORDS.has(token)) return false;
    return true;
  });
  if (leftover.length > 0 && !prefixed && firstNumber === null) {
    return null;
  }
  if (leftover.some((token) => parseBareNumber(token) !== null && parseBareNumber(token) !== option)) {
    return optionTokens.every((value) => value === option) ? { option, steps: 1 } : null;
  }

  return { option, steps: 1 };
}

function resolveNumberedOption(
  numbered: { option: number; steps: number },
  ctx: ParseContext,
): ParsedCommand {
  // In a fight the numbers are the keys: 1 to 9 the bar, 10 the weapon.
  if (ctx.inCombat) {
    const id = ctx.arts?.[numbered.option - 1];
    if (id) return { type: "art", id };
    if (numbered.option < 9) return { type: "blocked", reason: ctx.lang === "pt" ? "Esse espaço de magia ainda está fechado." : "That spell place is still shut." };
    return { type: "attack" };
  }

  switch (numbered.option) {
    case 1:
      return ctx.mapOpen ? { type: "map_close" } : { type: "map_open" };
    case 2:
      return ctx.hudMinimized ? { type: "hud_expand" } : { type: "hud_minimize" };
    case 3:
      return { type: "use_item", itemQuery: "health potion" };
    case 4:
      return { type: "use_item", itemQuery: "mana potion" };
    case 5:
      if (ctx.nearFountain) return { type: "rest" };
      if (ctx.nearMerchant || ctx.inVillage) return { type: "buy", itemId: "health_potion" };
      return { type: "attack" };
    default:
      return { type: "depot_open" };
  }
}

/** What a straw man can teach, the ways a player says it. */
const DRILLS: [RegExp, SkillId][] = [
  [/^(?:magia|magic|magic level|nivel de magia)$/, "magic"], [/^(?:machado|axe|axe fighting)$/, "axe"], [/^(?:clava|maca|porrete|club|club fighting)$/, "club"], [/^(?:espada|sword|sword fighting)$/, "sword"],
  [/^(?:distancia|arco|adaga|lanca|distance|distance fighting|bow)$/, "distance"], [/^(?:escudo|defesa|shield|shielding)$/, "shielding"],
];
const JOURNEY_COMMANDS: [RegExp, JourneyTab][] = [
  [/^(?:abrir |ver )?(?:as )?(?:cronicas?|lore|chronicles?)$/, "chronicles"],
  [/^(?:abrir |ver )?(?:o |a )?(?:historia|diario|missoes|missao|story|journal|quests?|quest log)$/, "story"],
  [/^(?:abrir |ver )?(?:oficios?|coletas|capas?|gathering|crafts|capes?)$/, "gather"],
  [/^(?:abrir |ver )?(?:contratos?|cacadas?|tarefas?|mestre de caca|quadro|quadro de contratos|contracts?|jornada|journey)$/, "contracts"],
  [/^(?:abrir |ver )?(?:oficina|criar|criar itens?|criacao|criacao de itens|craft|crafting|workshop)$/, "craft"],
  [/^(?:abrir |ver )?(?:forja|forjar|ferreiro|forge|blacksmith)$/, "forge"],
  [/^(?:abrir |ver )?(?:mercador|loja|vender|shop|merchant|sell)$/, "shop"],
  [/^(?:abrir |ver )?(?:bestiario|bestiary)$/, "bestiary"],
  [/^(?:abrir |ver )?(?:o |a )?(?:catalogo(?: de itens)?|lista de itens|enciclopedia|item list|catalogue?)$/, "items"],
  [/^(?:abrir |ver )?(?:as )?(?:novidades|o que mudou|news|what is new|patch notes)$/, "news"],
];

export function parseCommand(rawInput: string, ctx: ParseContext): ParsedCommand | null {
  const cleaned = rawInput.trim();
  if (!cleaned) return null;
  let norm = normalizeText(cleaned);
  if (ctx.lang === "pt") {
    norm = norm.replace(/\blast\b/g, "leste");
  }
  const curLang = ctx.lang;
  const curVoc = VOCATIONS[ctx.vocation];
  const classSwitch = parseClassSwitch(cleaned);
  if (classSwitch) {
    return { type: "class_switch", vocation: classSwitch.vocation, branch: classSwitch.branch };
  }

  // Before chat: "falar com Borin" is a visit, not a message to the world.
  const talkMatch = norm.match(/^(?:falar com|conversar com|talk to|speak to|speak with) (?:o |a |the )?(.+)$/);
  if (talkMatch && findNpc(talkMatch[1])) return { type: "npc_talk", query: talkMatch[1] };
  const choice = norm.match(/^(?:escolher|escolho|decidir|decido|fico com|choose|i choose)(?: a| o)?(?: opcao| option)? (um|uma|dois|duas|tres|primeir[ao]|segund[ao]|terceir[ao]|one|two|three|first|second|third|[123])$/)?.[1];
  if (choice) return { type: "fate_pick", way: /^(?:um|uma|prim|one|first|1)/.test(choice) ? 0 : /^(?:do|du|seg|two|second|2)/.test(choice) ? 1 : 2 };
  if (/^(?:conversar|falar|talk)$/.test(norm)) return { type: "npc_talk", query: "" };
  if (/^(?:aceitar|entregar|aceitar (?:a )?missao|entregar (?:a )?missao|entregar itens|accept|deliver|accept quest|deliver quest|turn in)$/.test(norm)) return { type: "quest_next" };
  const musicMatch = norm.match(/^(ligar|tocar|desligar|parar|tirar|play|start|stop|mute) (?:a |the )?(?:musica|music)$/);
  if (musicMatch) return { type: "music_set", on: /^(ligar|tocar|play|start)$/.test(musicMatch[1]) };

  const chatMatch = cleaned.match(/^(?:chat|falar|dizer|say)\s+(.+)$/i);
  if (chatMatch?.[1]) {
    return { type: "world_chat", message: chatMatch[1].trim().slice(0, 140) };
  }

  if (/^(?:aceitar grupo|accept party|aceitar party)$/.test(norm)) {
    return { type: "party_accept" };
  }
  if (/^(?:recusar grupo|decline party|recusar party)$/.test(norm)) {
    return { type: "party_decline" };
  }
  if (/^(?:sair do grupo|leave party|sair grupo)$/.test(norm)) {
    return { type: "party_leave" };
  }
  const partyInviteMatch =
    cleaned.match(/^(?:convidar grupo|party|grupo)\s+(.+)$/i) ??
    cleaned.match(/^(?:invite party|invite)\s+(.+)$/i);
  if (partyInviteMatch?.[1]) {
    return { type: "party_invite", name: partyInviteMatch[1].trim().slice(0, 24) };
  }

  if (/^(?:abrir |ver |open |show )?(?:o |a |the )?(?:(?:quadro|menu) de (?:maestrias?|habilidades)|maestrias?|mastery(?: board)?|masteries)$/.test(norm)) return { type: "skills_open", tab: "mastery" };
  const journeyTab = JOURNEY_COMMANDS.find(([pattern]) => pattern.test(norm))?.[1];
  if (journeyTab) return { type: "journey_open", tab: journeyTab };
  const craftName = norm.match(/^(?:criar|fabricar|craft|make) (?:uma? |an? )?(.+)$/)?.[1];
  if (craftName) {
    const made = RECIPES.map((entry) => ITEMS[entry.itemId]).find((item) => [item.name, item.namePt].some((name) => normalizeText(name) === craftName));
    if (made) return { type: "craft", itemId: made.id };
  }

  if (ctx.branch && !(ctx.inVillage && ctx.nearFountain && /^(?:curar|heal)$/.test(norm))) {
    const beaten = cleaned.match(/^(?:aprimorar|aprimora|melhorar magia|ascender|upgrade|ascend)\s+(?:a |the )?(.+)$/i)?.[1];
    const better = beaten ? hearArt(beaten, ctx.branch) : null;
    if (better) return { type: "ascend", art: better.id };
    const heard = hearArt(cleaned, ctx.branch);
    if (heard) return { type: "art", id: heard.id };
  }
  if (/^(?:agora|golpe certo|now|strike)$/.test(norm)) return { type: "strike" };
  if (/^(?:cavar|cava|cave|desenterrar|dig|dig up)(?: aqui| here)?$/.test(norm)) return { type: "dig_chest" };
  if (/^(?:voltar da coleta|parar (?:a )?coleta(?: afk)?|chamar de volta|stop gathering|back from gathering)$/.test(norm)) return { type: "toil_end" };
  if (/^(?:proximo|proxima|proximo alvo|outro alvo|trocar (?:de )?alvo|mudar (?:de )?alvo|next(?: target)?|switch target)$/.test(norm)) return { type: "aim", next: true };
  if (/^(?:(?:ficar |entrar )?em guarda|(?:levantar|baixar|erguer|abaixar)(?: o)? escudo|treinar(?: a)?(?: defesa| escudo| com escudo)+|guarda baixa|on guard|(?:raise|lower)(?: the| my)? shield|train (?:defen[cs]e|shield(?:ing)?))$/.test(norm)) return { type: "guard_mode", up: !/baix|lower/.test(norm) };
  if (/^(?:vender|vende|sell)(?: todos?| tudo| all)?(?: os| the| meus| my)? (?:espolios|spoils|loot)$/.test(norm)) return { type: "sell_spoils" };
  if (/^(?:seguir|perseguir|parar de seguir|nao seguir)(?: o)? ?(?:alvo|monstro|inimigo)?$|^(?:follow|chase)(?: the)?(?: target| monster)?$/.test(norm) && !/missao|quest/.test(norm)) return { type: "chase_mode" };
  if (/^(?:escudo de mana|mana shield|utamo vita)$/.test(norm)) return { type: "veil" };
  if (ctx.branch && (/^(?:modo super|super|super mode)$/.test(norm) || [SURGES[ctx.branch].name.pt, SURGES[ctx.branch].name.en].some((name) => name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase() === norm))) return { type: "surge" };
  if (/^(?:mana automatica|pocao automatica|auto mana|automatic mana)$/.test(norm)) return { type: "auto_mana" };
  const style = ctx.branch ? styleSaid(norm, ctx.branch) : null;
  if (style !== null) return { type: "set_arts", picks: [style, style, style, style] };
  if (/^(?:mestre de magias|ver magias|spell trainer|trainer|magias)$/.test(norm)) {
    return { type: "spell_trainer_open" };
  }
  if (/^(?:habilidades|skills|ver habilidades|abrir habilidades|arvore de habilidades|árvore de habilidades|skill tree|open skills)$/.test(norm)) {
    return { type: "skills_open" };
  }
  const learnMatch =
    cleaned.match(/^(?:aprender|learn)\s+(.+)$/i) ??
    cleaned.match(/^(?:comprar magia|buy spell)\s+(.+)$/i);
  if (learnMatch?.[1]) {
    return { type: "learn_spell", query: learnMatch[1].trim() };
  }

  if (/^(?:portal|entrar no portal|usar (?:o )?portal|voltar (?:pelo|no) portal|(?:voltar|retornar) (?:para a|pra|a) (?:masmorra|dungeon|caca)|enter portal|use portal|back to (?:the )?dungeon)$/.test(norm)) return { type: "portal" };
  if (/^(?:loot automatico|ligar loot automatico|pegar tudo sozinho|auto loot(?: on)?)$/.test(norm)) return { type: "loot_auto", on: true };
  if (/^(?:escolher (?:o )?loot|desligar loot automatico|loot manual|choose loot|auto loot off)$/.test(norm)) return { type: "loot_auto", on: false };
  const thrown = norm.match(/^(?:jogar fora|joga fora|descartar|descarta|largar|soltar|throw away|drop|discard) (?:(?:a|o|as|os|uma|um|the|my) )?(.+)$/)?.[1];
  if (thrown) return { type: "drop_item", itemQuery: thrown };
  if (/^(?:virar|vira|girar)(?: o)? espelho$|^turn(?: the)? mirror$|^abrir(?: a)? comporta$|^open(?: the)? sluice$|^(?:pegar|pega)(?: a)? pluma$|^take(?: the)? feather$|^pesar(?: o coracao)?$|^weigh(?: the heart)?$/.test(norm)) return { type: "touch" };
  if (ctx.loot) {
    const said = norm.match(/^(pegar|pega|pegue|take|loot|deixar|deixa|leave)(?: (?:(?:a|o|as|os|the) )?(.+))?$/);
    if (said) return { type: /^(?:deix|leave)/.test(said[1]) ? "loot_leave" : "loot_take", ...(said[2] && !/^(?:tudo|todos|loot|all|everything)$/.test(said[2]) ? { itemQuery: said[2] } : {}) };
  }
  if (/^(?:(?:puxar|puxa|puxe|mover|baixar|usar)(?: (?:a |uma )?alavanca)?|ler(?: .+)?|leia|abrir (?:o )?tesouro|tocar(?: (?:o |a )?(?:sino|pedra)(?: \w+)?)?|acender|acende|atravessar|atravessa|ring(?: (?:the )?bell)?|touch(?: (?:the )?stone)?|light|cross(?: over)?|pull(?: (?:the )?lever)?|read(?: .+)?|open (?:the )?hoard)$/.test(norm)) return { type: "touch" };
  const gift = norm.match(/^(?:oferecer|ofereco|oferta(?:r)?|offer) (?:(?:o|a|os|as|the|tres|3|three) )*(.+)$/)?.[1];
  if (gift) {
    const material = (Object.keys(MATERIALS) as MaterialId[]).find((id) => [MATERIALS[id].namePt, MATERIALS[id].name].map(normalizeText).some((name) => name === gift || name.split(" ")[0] === gift));
    return { type: "touch", ...(material ? { material } : {}) };
  }
  // Speech recognition writes the name in many ways; only the sound matters.
  if (/^(?:(?:rei |king |dizer |chamar |say |call )?)(?:aurelio|aurelia|aurelios|aureliu|orelio|au re li o)$/.test(norm)) return { type: "speak_name" };
  const way = norm.match(/^(?:via|teleporte|teleportar|teletransporte|teleport)(?: (?:para|pra|to))?(?: (?:a|o|the))? (.+)$/)?.[1];
  const viaIsle = way ? hearIsle(way) : null;
  if (viaIsle) return { type: "via", to: viaIsle };
  if (/^(?:(?:ir|vai|barco|sail|go) )?(?:(?:para|pra|a|ate|to) )?(?:(?:a|o|the) )?(?:area|campo|training) (?:de )?(?:treino|treinamento|yard|area)$/.test(norm)) return { type: "yard_go" };
  if (/^(?:voltar (?:ao|pro|para o) (?:pier|barco)|sair do treino|sair da area de treino|back to the (?:pier|boat))$/.test(norm)) return { type: "yard_leave" };
  if (/^(?:parar (?:de )?(?:treinar|treino)|parar o treino|stop training)$/.test(norm)) return { type: "train_end" };
  const drill = norm.match(/^(?:treinar|treina|treino de|train) (.+)$/)?.[1];
  const lesson = drill ? DRILLS.find(([said]) => said.test(drill))?.[1] : undefined;
  if (lesson) return { type: "train", skill: lesson };
  const boat = norm.match(/^(?:navegar|viajar|velejar|pegar (?:o )?barco|barco|sail|travel|boat)(?: (?:para|pra|ate|to))?(?: (?:a|o|the))? (.+)$/)?.[1];
  const boatIsle = boat ? hearIsle(boat) : null;
  if (boatIsle) return { type: "sail", to: boatIsle };
  if (/^(?:entrar|entra|entre|entrar na (?:masmorra|dungeon|cripta)|usar (?:a )?chave|abrir (?:a )?porta|enter|enter (?:the )?dungeon|use (?:the )?key)$/.test(norm)) {
    return { type: "crawl_enter" };
  }
  const graded = norm.match(/^(?:(?:entrar|enter) )?(?:(?:no|na|at|in) )?(?:grau|grade) (\w+)$/)?.[1];
  const asked = graded ? parseNumberedOption(graded, 999)?.option : undefined;
  if (asked !== undefined) return { type: "crawl_enter", grade: asked };
  const rollSaid = norm.match(/^(eu quero|quero|want|passo|passar|pass)( tudo| everything| all)?$/);
  if (rollSaid && ctx.rolling) return { type: "roll", want: /quero|want/.test(rollSaid[1]), all: Boolean(rollSaid[2]) };
  if (/^(?:desistir|desisto|desiste|desistir da (?:masmorra|dungeon)|sair da (?:masmorra|dungeon)|give up|leave dungeon)$/.test(norm)) {
    return { type: "crawl_quit" };
  }
  const arrow = norm.match(/^(?:(ligar|mostrar|desligar|tirar|esconder|show|hide) )?(?:a |the )?(?:seta|quest arrow|arrow)(?: d[ea]s? (?:missao|missoes|quest))?( off| on)?$/);
  if (arrow) return { type: "follow", quest: /desligar|tirar|esconder|hide/.test(arrow[1] ?? "") || arrow[2] === " off" ? "off" : null };
  if (/^(?:refinar|refine)(?: tudo| all| everything)?$/.test(norm)) return { type: "refine" };
  const refined = norm.match(/^(?:refinar|fundir|serrar|tecer|curtir|refine|smelt) (.+)$/)?.[1];
  if (refined) {
    const step = LINE_IDS.flatMap((line) => LINES[line].made.flatMap((made, i) => [made, LINES[line].raw[i]].map((said) => ({ said, made: made.id })))).find(({ said }) => [said.pt, said.en].some((name) => normalizeText(name) === refined));
    if (step) return { type: "refine", material: step.made, all: true };
  }
  if (/^(?:minerar|minera|cortar (?:lenha|madeira|arvore)|lenhar|colher(?: (?:fibra|linho))?|coletar|coleta|gather|mine|chop(?: wood)?|cut flax)$/.test(norm)) {
    return { type: "gather" };
  }
  if (/^(?:retorno|retornar|retorna|retorne|return home|recall|voltar para (?:a )?(?:cidade|vila))$/.test(norm)) {
    return { type: "recall" };
  }
  if (/^(?:exeta res|provocar|taunt)$/.test(norm)) {
    return { type: "exeta_res" };
  }
  const friendHeal = hearFriendHeal(cleaned);
  if (friendHeal) return { type: "exura_sio", ...friendHeal };
  // Only a healer covers the others with a Prism; the Elementalist has one of the same name.
  const aids = PARTY_SPELLS.filter((entry) => entry.aid !== "prism" || ctx.vocation === "healer");
  const aid = aids.find((entry) => entry.spell.id !== "exura_sio" && entry.spell.aliases.includes(norm)) ?? aids.find((entry) => entry.spell === spellByPower(aids.map((found) => found.spell), cleaned));
  if (aid) return { type: "exura_sio", spellId: aid.spell.id };
  const sioMatch =
    cleaned.match(/^(?:exura sio|sio)(?:\s+(.+))?$/i) ??
    cleaned.match(/^(?:curar amigo|heal friend|heal party)$/i) ??
    cleaned.match(/^(?:curar|heal)\s+(.+)$/i);
  if (sioMatch) {
    const target = (sioMatch[1] ?? "").trim();
    if (/^(?:curar amigo|heal friend|heal party)$/i.test(cleaned.trim()) || /^(?:exura sio|sio)\b/i.test(cleaned.trim()) || target) {
      return { type: "exura_sio", name: target || undefined };
    }
  }

  if (/^(?:aceitar troca|accept trade)$/.test(norm)) {
    return { type: "trade_accept" };
  }
  if (/^(?:recusar troca|decline trade)$/.test(norm)) {
    return { type: "trade_decline" };
  }
  if (/^(?:confirmar troca|confirm trade)$/.test(norm)) {
    return { type: "trade_confirm" };
  }
  if (/^(?:cancelar troca|cancel trade)$/.test(norm)) {
    return { type: "trade_cancel" };
  }
  const tradeMatch =
    cleaned.match(/^(?:trocar com|trade with|trade)\s+(.+)$/i) ??
    cleaned.match(/^(?:troca com)\s+(.+)$/i);
  if (tradeMatch?.[1]) {
    return { type: "trade_request", name: tradeMatch[1].trim().slice(0, 24) };
  }

  if (
    /\b(abrir conta|open account|personagens|characters|meus personagens|my characters)\b/.test(norm) ||
    norm === "conta" ||
    norm === "account"
  ) {
    return { type: "account_open" };
  }
  if (/\b(resgatar caca|resgatar caça|claim hunt|claim afk|voltar da masmorra|sair da masmorra|leave dungeon)\b/.test(norm) || norm === "resgatar caca") {
    return { type: "hunt_claim" };
  }
  if (
    /\b(cacar afk|caçar afk|iniciar caca|iniciar caça|abrir caca|abrir caça|afk hunt|start hunt|hunt afk|mapa de missoes|missoes afk|mission map)\b/.test(norm) ||
    norm === "afk" ||
    norm === "caca afk" ||
    norm === "caça afk"
  ) {
    return { type: "hunt_open" };
  }
  if (/\b(masmorra|masmorras|dungeon|dungeons)\b/.test(norm)) return { type: "crawls_open" };

  if (/\b(fechar mapa|close map|sair do mapa|hide map)\b/.test(norm)) {
    return { type: "map_close" };
  }
  if (
    /\b(abrir mapa|open map|ver mapa|mostrar mapa|show map)\b/.test(norm) ||
    norm === "mapa" ||
    norm === "map"
  ) {
    return { type: "map_open" };
  }

  if (
    /\b(minimizar(?: (?:a |o )?(?:voz|voice|painel de voz|voice panel))|esconder(?: (?:a |o )?(?:voz|voice|painel de voz|voice panel))|fechar(?: (?:a |o )?(?:voz|painel de voz|voice panel))|minimize(?: (?:the )?(?:voice|voice panel))|hide(?: (?:the )?(?:voice|voice panel))|close(?: (?:the )?(?:voice|voice panel)))\b/.test(
      norm,
    ) && /\b(voz|voice)\b/.test(norm)
  ) {
    return { type: "voice_minimize" };
  }
  if (
    /\b(expandir(?: (?:a |o )?(?:voz|voice|painel de voz|voice panel))|mostrar(?: (?:a |o )?(?:voz|voice|painel de voz|voice panel))|abrir(?: (?:a |o )?(?:voz|painel de voz|voice panel))|expand(?: (?:the )?(?:voice|voice panel))|show(?: (?:the )?(?:voice|voice panel))|open(?: (?:the )?(?:voice|voice panel)))\b/.test(
      norm,
    ) && /\b(voz|voice)\b/.test(norm)
  ) {
    return { type: "voice_expand" };
  }
  // Before the bag, whose words are part of these.
  if (/^(?:abrir |ver |mostrar |open |show |see )?(?:a |o |os |the )?(?:(?:bolsa|mochila) de (?:criacao|craft|materiais)|criacao|materiais|craft(?:ing)? bag|materials)$/.test(norm)) {
    return { type: "craft_open" };
  }

  if (
    /\b(minimizar(?: (?:os |a |o )?(?:itens|bag|bolsa|mochila))?|esconder (?:os |a |o )?(?:itens|bolsa|bag|mochila)|fechar (?:os |a |o )?(?:itens|bag|bolsa|mochila)|minimize(?: (?:the )?(?:items|bag|backpack))?|hide (?:the )?(?:items|bag|backpack)|close (?:the )?(?:bag|backpack|items))\b/.test(
      norm,
    )
  ) {
    return { type: "hud_minimize" };
  }
  if (
    /\b(expandir|mostrar (?:os |a |o )?(?:itens|bolsa|bag|mochila)|abrir (?:os |a |o )?(?:itens|bag|bolsa|mochila)|expand|show (?:the )?(?:items|bag|backpack)|open (?:the )?(?:bag|backpack|items))\b/.test(
      norm,
    )
  ) {
    return { type: "hud_expand" };
  }
  if (norm === "bag" || norm === "bolsa" || norm === "mochila" || norm === "backpack") {
    return ctx.hudMinimized ? { type: "hud_expand" } : { type: "bag_toggle" };
  }

  if (
    /\b(abrir (?:o )?(?:depot|deposito)|ver (?:o )?(?:depot|deposito)|open (?:the )?depot|show (?:the )?depot|see (?:the )?depot)\b/.test(
      norm,
    ) ||
    norm === "depot" ||
    norm === "deposito"
  ) {
    return { type: "depot_open" };
  }

  if (/^(?:guardar|depositar|store|deposit)(?: (?:o|os|a|the|my|meus?))? (?:materia(?:l|is)|bolsa de criacao|criacao|materials|crafting bag)(?: (?:no|in the) depot)?$/.test(norm)) return { type: "depot_store" };

  const depositMatch =
    cleaned.match(/(?:deposit|store)\s+(.+)/i) ??
    cleaned.match(/(?:depositar|guardar)\s+(?:a\s+|o\s+|as\s+|os\s+|uma\s+|um\s+)?(.+)/i);
  if (depositMatch?.[1]) {
    const query = depositMatch[1].trim();
    if (isDepositAllQuery(query)) return { type: "depot_deposit_all" };
    if (isAllCoinsQuery(query)) return { type: "depot_deposit_coins" };
    return { type: "depot_deposit", itemQuery: query };
  }

  if (
    /\b(recuperar lapide|pegar lapide|abrir lapide|pegar itens|recover gravestone|loot gravestone|open gravestone|get items|take gravestone)\b/.test(
      norm,
    ) ||
    norm === "lapide" ||
    norm === "gravestone"
  ) {
    return { type: "recover_gravestone" };
  }

  const withdrawMatch =
    cleaned.match(/(?:withdraw|retrieve|take)\s+(.+)/i) ??
    cleaned.match(/(?:retirar|sacar|pegar)\s+(?:a\s+|o\s+|as\s+|os\s+|uma\s+|um\s+)?(.+)/i);
  if (withdrawMatch?.[1]) {
    const query = withdrawMatch[1].trim();
    if (isAllCoinsQuery(query)) return { type: "depot_withdraw_coins" };
    return { type: "depot_withdraw", itemQuery: query };
  }

  const unequipMatch =
    cleaned.match(/(?:unequip|remove)\s+(.+)/i) ??
    cleaned.match(/(?:desequipar|tirar)\s+(?:a\s+|o\s+|uma\s+|um\s+)?(.+)/i);
  if (unequipMatch?.[1]) {
    const target = unequipMatch[1].trim();
    const q = normalizeText(target);
    if (/\b(capacete|helmet|chapeu|hat|elmo|head|cabeca)\b/.test(q)) return { type: "unequip_item", slot: "head" };
    if (/\b(armadura|armor|tunica|robe|peitoral|body)\b/.test(q)) return { type: "unequip_item", slot: "armor" };
    if (/\b(calcas|legs|pernas)\b/.test(q)) return { type: "unequip_item", slot: "legs" };
    if (/\b(botas|boots)\b/.test(q)) return { type: "unequip_item", slot: "boots" };
    if (/\b(escudo|shield|broquel|buckler)\b/.test(q)) return { type: "unequip_item", slot: "shield" };
    if (/\b(amuleto|colar|amulet|necklace)\b/.test(q)) return { type: "unequip_item", slot: "amulet" };
    if (/\b(anel|ring)\b/.test(q)) return { type: "unequip_item", slot: "ring" };
    if (/\b(arma|weapon|espada|sword|clava|club|lanca|spear|varinha|wand|cajado|rod|machado|axe|maca|mace|arco|bow)\b/.test(q)) {
      return { type: "unequip_item", slot: "weapon" };
    }
    const owned = findOwnedItemByQuery(ctx.inventory, target);
    const ownedSlot = owned ? slotForItem(owned.item) : null;
    if (ownedSlot) return { type: "unequip_item", slot: ownedSlot };
  }

  if (norm === "para" || norm === "parar" || norm === "chega" || norm === "stop") {
    return { type: "stop_auto" };
  }

  if (
    /\b(kaitar|kaita|kite|kiting)\b/.test(norm) ||
    norm === "kaita"
  ) {
    return { type: "kaitar" };
  }

  if (
    /\b(atacar ate o monstro morrer|atacar ate morrer|auto atacar|auto attack|attack until dead|attack until the monster dies)\b/.test(
      norm,
    )
  ) {
    return { type: "auto_attack" };
  }

  if (/\b(passar|fim de turno|end turn|passar turno)\b/.test(norm)) {
    return { type: "end_turn" };
  }

  const autoWalk = parseAutoWalk(norm);
  if (autoWalk) return autoWalk;

  if (/\b(respawn|reviver|renascer)\b/.test(norm)) {
    return { type: "respawn" };
  }

  if (/\b(fonte|fountain|descansar|rest|recuperar)\b/.test(norm)) {
    return { type: "rest" };
  }

  if (/\b(comprar|buy)\b/.test(norm)) {
    if (/\b(mana|mp)\b/.test(norm)) {
      return { type: "buy", itemId: "mana_potion" };
    }
    return { type: "buy", itemId: "health_potion" };
  }

  if (/\b(fugir|flee|correr|run|escapar)\b/.test(norm)) {
    return { type: "flee" };
  }

  const attackWithMatch =
    cleaned.match(/(?:attack|hit|strike)\s+with\s+(.+)/i) ??
    cleaned.match(/(?:atacar|bater|golpear)\s+com\s+(?:a\s+|o\s+|uma\s+|um\s+)?(.+)/i);
  if (attackWithMatch?.[1]) {
    return { type: "attack", namedItem: attackWithMatch[1].trim() };
  }

  const equipMatch =
    cleaned.match(/(?:equip|wear)\s+(.+)/i) ??
    cleaned.match(/(?:equipar|vestir)\s+(?:a\s+|o\s+|uma\s+|um\s+)?(.+)/i);
  if (equipMatch?.[1]) {
    return { type: "equip_item", itemQuery: equipMatch[1].trim() };
  }

  if (/\b(acender|acenda|ligar|light)\b.*\b(tocha|torch)\b/.test(norm)) {
    return { type: "use_item", itemQuery: "torch" };
  }

  const useMatch =
    cleaned.match(/(?:use|drink)\s+(.+)/i) ??
    cleaned.match(/(?:usar|beber|tomar)\s+(?:a\s+|o\s+|uma\s+|um\s+)?(.+)/i);
  if (useMatch?.[1]) {
    const target = useMatch[1].trim();
    const maybeSpell = findVocationSpell(curVoc, target, ctx.branch);
    if (maybeSpell) {
      return { type: "spell", spell: maybeSpell };
    }
    const targetNorm = normalizeText(target);
    if (/\b(pocao|potion)\b/.test(targetNorm)) {
      return {
        type: "use_item",
        itemQuery: /\b(mana|mp)\b/.test(targetNorm) ? "mana potion" : "health potion",
      };
    }
    const maybeOwned = findOwnedItemByQuery(ctx.inventory, target);
    if (maybeOwned && slotForItem(maybeOwned.item) && !isCoinItem(maybeOwned.item)) {
      return { type: "equip_item", itemQuery: target };
    }
    return { type: "use_item", itemQuery: target };
  }

  const almost = ctx.branch && !/\b(norte|sul|leste|oeste|north|south|east|west|cima|baixo|esquerda|direita)\b/.test(norm) ? hearArt(cleaned, ctx.branch, true) : null;
  if (almost) return { type: "art", id: almost.id };
  const vocSpell = findVocationSpell(curVoc, norm, ctx.branch);
  if (vocSpell) {
    return { type: "spell", spell: vocSpell };
  }

  const otherSpell = findAnyKnownSpell(norm);
  if (otherSpell) {
    const spName = curLang === "pt" ? otherSpell.namePt : otherSpell.name;
    const vName = curLang === "pt" ? curVoc.namePt : curVoc.name;
    return {
      type: "blocked",
      reason:
        curLang === "pt"
          ? `REGRA BLOQUEADA: ${vName} não possui a magia "${spName}". 0 de dano causado.`
          : `RULE BLOCKED: ${vName} cannot cast "${spName}". 0 damage dealt.`,
    };
  }

  const castMatch =
    cleaned.match(/(?:cast)\s+(.+)/i) ?? cleaned.match(/(?:lancar|lançar|conjurar)\s+(.+)/i);
  if (castMatch?.[1]) {
    const spLabel = castMatch[1].trim();
    return {
      type: "blocked",
      reason:
        curLang === "pt"
          ? `REGRA BLOQUEADA: Magia desconhecida "${spLabel}". Nenhuma ação executada.`
          : `RULE BLOCKED: Unknown spell "${spLabel}". No action taken.`,
    };
  }

  if (/\b(pocao|potion)\b/.test(norm)) {
    return {
      type: "use_item",
      itemQuery: /\b(mana|mp)\b/.test(norm) ? "mana potion" : "health potion",
    };
  }

  if (/\b(atacar|ataque|ataca|attack|bater|bate|matar|mata|hit|kill|lutar|luta|fight)\b/.test(norm)) {
    return { type: "attack" };
  }

  const numbered = parseNumberedOption(norm, ctx.inCombat ? 10 : 6);
  if (numbered) {
    return resolveNumberedOption(numbered, ctx);
  }

  const steps = parseSteps(norm);

  if (/\b(norte|cima|north|up)\b/.test(norm)) {
    return moveCommand("north", steps);
  }
  if (/\b(sul|baixo|south|down)\b/.test(norm)) {
    return moveCommand("south", steps);
  }
  if (/\b(leste|direita|east|right)\b/.test(norm)) {
    return moveCommand("east", steps);
  }
  if (/\b(oeste|esquerda|west|left)\b/.test(norm)) {
    return moveCommand("west", steps);
  }

  return {
    type: "blocked",
    reason:
      curLang === "pt"
        ? `Comando não reconhecido: "${cleaned}". Tente: norte, sul, leste, oeste, bolsa, atacar, curar, poção, fugir.`
        : `Unrecognized command: "${cleaned}". Try: north, south, east, west, bag, attack, fireball, potion, flee.`,
  };
}
