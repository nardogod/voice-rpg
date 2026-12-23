import { type DamageElement, type Lang, type Direction, type ItemDef } from "../game/types";
import { buildArrowIcon } from "../game/art/pixelIcons";


/** Out of combat, health and mana come back every few seconds. */
export const REST_TICKS = 4;

/** Hit splats follow the element, dark enough for the white number. */
export const SPLAT_COLORS: Record<Exclude<DamageElement, "physical">, string> = {
  fire: "#ea580c",
  ice: "#0284c7",
  energy: "#7c3aed",
  earth: "#4d7c0f",
  holy: "#b7791f",
  death: "#9d2f7a",
};
export const ARROW = buildArrowIcon();

export const TRADE_CANCEL_TIMEOUT_MS = 10000;

export function tradeLockedMessage(lang: Lang): string {
  return lang === "pt"
    ? "Troca confirmada: aguarde o amigo ou diga \"cancelar troca\"."
    : "Trade confirmed: wait for your friend or say \"cancel trade\".";
}

export const WALK_KEYS: Record<string, Direction> = {
  arrowup: "north",
  w: "north",
  arrowdown: "south",
  s: "south",
  arrowleft: "west",
  a: "west",
  arrowright: "east",
  d: "east",
};

export function webbedMessage(lang: Lang): string {
  return lang === "pt" ? "Você está preso na teia! Ataque ou use magia neste turno." : "You are caught in a web! Attack or cast this turn.";
}

export function extraActionMessage(lang: Lang): string {
  return lang === "pt" ? "REGRA BLOQUEADA: A terceira ação do Caçador é só para andar ou atacar." : "RULE BLOCKED: The Hunter's third action can only walk or attack.";
}

export function itemBonusLabel(item: ItemDef): string {
  if (item.kind === "weapon") {
    const bits = [`${item.minDmg}–${item.maxDmg} dmg`];
    if (item.attack) bits.push(`Atk ${item.attack}`);
    if (item.defense) bits.push(`Def ${item.defense}`);
    if (item.element && item.element !== "physical") bits.push(item.element);
    if (item.range) bits.push(`R${item.range}`);
    if (item.spellBonus) bits.push(`+${item.spellBonus} spell`);
    return bits.join(" · ");
  }
  if (item.kind === "ring") {
    return `+${item.atkBonus ?? 0} ATK / +${item.defBonus ?? 0} DEF`;
  }
  if (item.kind === "consumable") {
    if (item.light) return `${item.light.minutes} min`;
    return item.healHp ? `+${item.healHp} HP` : `+${item.healMana} MP`;
  }
  return `+${item.defBonus ?? 0} DEF`;
}
