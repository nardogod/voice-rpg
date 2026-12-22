import { VOCATIONS } from "./data";
import {
  findAnyKnownSpell,
  findOwnedItemByQuery,
  findVocationSpell,
  normalizeText,
} from "./helpers";
import type {
  Direction,
  InventoryEntry,
  Lang,
  ParsedCommand,
  VocationId,
} from "./types";

export interface ParseContext {
  lang: Lang;
  vocation: VocationId;
  inventory: InventoryEntry[];
  inCombat?: boolean;
  mapOpen?: boolean;
  nearFountain?: boolean;
  nearMerchant?: boolean;
  inVillage?: boolean;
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
  quinze: 15,
  fifteen: 15,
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

const OPTION_PREFIX = /^(?:opcao|numero|option|number)\s+/;
const STEP_WORD = /\b(passos?|steps?)\b/;
const DIRECTION_WORD = /\b(norte|sul|leste|oeste|north|south|east|west|esquerda|direita|left|right|cima|baixo|up|down)\b/;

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

export function parseNumberedOption(
  norm: string,
): { option: number; steps: number } | null {
  const prefixed = OPTION_PREFIX.test(norm);
  const body = prefixed ? norm.replace(OPTION_PREFIX, "").trim() : norm;
  const tokens = body.split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return null;

  const option = parseBareNumber(tokens[0]);
  if (option === null || option < 1 || option > 6) return null;

  const restTokens = tokens.slice(1);
  const rest = restTokens.join(" ");
  if (restTokens.length === 0) {
    return { option, steps: 1 };
  }

  if (!prefixed) {
    if (DIRECTION_WORD.test(rest) || !STEP_WORD.test(rest)) return null;
  } else if (DIRECTION_WORD.test(rest) && !STEP_WORD.test(rest)) {
    return null;
  }

  return { option, steps: stepsFromTokens(restTokens) };
}

function resolveNumberedOption(
  numbered: { option: number; steps: number },
  ctx: ParseContext,
): ParsedCommand {
  const voc = VOCATIONS[ctx.vocation];
  if (ctx.inCombat) {
    switch (numbered.option) {
      case 1:
        return { type: "attack" };
      case 2:
        return { type: "spell", spell: voc.spells[0] };
      case 3:
        return { type: "spell", spell: voc.spells[1] };
      case 4:
        return { type: "use_item", itemQuery: "health potion" };
      case 5:
        return { type: "use_item", itemQuery: "mana potion" };
      default:
        return { type: "flee" };
    }
  }

  switch (numbered.option) {
    case 1:
      return moveCommand("north", numbered.steps);
    case 2:
      return moveCommand("south", numbered.steps);
    case 3:
      return moveCommand("east", numbered.steps);
    case 4:
      return moveCommand("west", numbered.steps);
    case 5:
      return ctx.mapOpen ? { type: "map_close" } : { type: "map_open" };
    default:
      if (ctx.nearFountain) return { type: "rest" };
      if (ctx.nearMerchant || ctx.inVillage) return { type: "buy", itemId: "health_potion" };
      return { type: "use_item", itemQuery: "health potion" };
  }
}

export function parseCommand(rawInput: string, ctx: ParseContext): ParsedCommand | null {
  const cleaned = rawInput.trim();
  if (!cleaned) return null;
  const norm = normalizeText(cleaned);
  const curLang = ctx.lang;
  const curVoc = VOCATIONS[ctx.vocation];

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

  const useMatch =
    cleaned.match(/(?:use|drink)\s+(.+)/i) ??
    cleaned.match(/(?:usar|beber|tomar)\s+(?:a\s+|o\s+|uma\s+|um\s+)?(.+)/i);
  if (useMatch?.[1]) {
    const target = useMatch[1].trim();
    const maybeSpell = findVocationSpell(curVoc, target);
    if (maybeSpell) {
      return { type: "spell", spell: maybeSpell };
    }
    const maybeOwned = findOwnedItemByQuery(ctx.inventory, target);
    if (maybeOwned && maybeOwned.item.kind === "weapon") {
      return { type: "attack", namedItem: target };
    }
    return { type: "use_item", itemQuery: target };
  }

  const vocSpell = findVocationSpell(curVoc, norm);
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

  if (/\b(atacar|attack|bater|hit|lutar|fight)\b/.test(norm)) {
    return { type: "attack" };
  }

  const numbered = parseNumberedOption(norm);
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
        ? `Comando não reconhecido: "${cleaned}". Tente: norte, sul, leste, oeste, atacar, bola de fogo, poção, fugir.`
        : `Unrecognized command: "${cleaned}". Try: north, south, east, west, attack, fireball, potion, flee.`,
  };
}
