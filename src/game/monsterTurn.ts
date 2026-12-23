import { chebyshev, stepMonsterToward } from "./combat";
import { MONSTERS } from "./data";
import { incomingDamage } from "./stats";
import { trainShielding } from "./skills";
import type { Lang, MapMonster, PlayerState } from "./types";

export const MONSTER_ACTIONS_PER_TURN = 2;
export const MONSTER_ACTION_GAP_MS = 400;
export const MONSTER_ACTION_DAMAGE_SCALE = 0.62;
export const WEAKENED_DAMAGE = 0.65;

export type MonsterActionKind = "step" | "attack" | "special" | "heal" | "miss" | "skip" | "blocked";

export interface MonsterActionResult {
  player: PlayerState;
  monster: MapMonster;
  monsters: MapMonster[];
  text: string;
  dmg: number;
  kind: MonsterActionKind;
  died: boolean;
}

export function scaledMonsterAttack(rawAtk: number): number {
  return Math.max(1, Math.round(rawAtk * MONSTER_ACTION_DAMAGE_SCALE));
}

export function monsterSpecialKind(templateId: string, monster: MapMonster): "second_strike" | "war_cry" | "poison_bite" | "self_heal" {
  if (monster.hp <= Math.ceil(monster.maxHp * 0.4) && (templateId === "dwarf" || templateId === "orc")) {
    return "self_heal";
  }
  if (templateId === "giant_spider") return "poison_bite";
  if (templateId === "dwarf_soldier" || templateId === "orc" || templateId === "orc_warlord") return "war_cry";
  return "second_strike";
}

function replaceMonster(monsters: MapMonster[], monster: MapMonster): MapMonster[] {
  return monsters.map((entry) => (entry.uid === monster.uid ? monster : entry));
}

function applyHit(
  player: PlayerState,
  monster: MapMonster,
  rawAtk: number,
  lang: Lang,
  labelPt: string,
  labelEn: string,
  weakened: boolean,
): MonsterActionResult {
  const tpl = MONSTERS[monster.templateId];
  const scaled = scaledMonsterAttack(rawAtk);
  const rawDmg = Math.max(1, Math.round(incomingDamage(player, scaled) * (weakened ? WEAKENED_DAMAGE : 1)));
  const trained = trainShielding(player, lang);
  const nextHp = Math.max(0, trained.player.hp - rawDmg);
  const died = nextHp === 0;
  const name = lang === "pt" ? tpl.namePt : tpl.name;
  const text = died
    ? lang === "pt"
      ? `${name} ${labelPt} ${rawDmg} de dano! Você morreu.`
      : `${name} ${labelEn} ${rawDmg} damage! You died.`
    : lang === "pt"
      ? `${name} ${labelPt} ${rawDmg} de dano (HP ${nextHp}/${trained.player.maxHp}).`
      : `${name} ${labelEn} ${rawDmg} (HP ${nextHp}/${trained.player.maxHp}).`;
  return {
    player: {
      ...trained.player,
      hp: nextHp,
      shieldTurns: Math.max(0, player.shieldTurns - (player.shieldTurns > 0 ? 1 : 0)),
      dead: died,
    },
    monster,
    monsters: [],
    text: trained.messages.length > 0 ? `${text} ${trained.messages.join(" ")}` : text,
    dmg: rawDmg,
    kind: "attack",
    died,
  };
}

export function executeMonsterAction(input: {
  player: PlayerState;
  monster: MapMonster;
  monsters: MapMonster[];
  actionIndex: number;
  snared: boolean;
  blinded: boolean;
  weakened?: boolean;
  skipTaunt: boolean;
  aggro: { x: number; y: number };
  lang: Lang;
  rollAtk: (min: number, max: number) => number;
}): MonsterActionResult {
  const { player, lang } = input;
  const tpl = MONSTERS[input.monster.templateId];
  const name = lang === "pt" ? tpl.namePt : tpl.name;
  let monster = input.monster;
  let monsters = input.monsters;

  if (input.skipTaunt) {
    return {
      player,
      monster,
      monsters,
      text:
        lang === "pt"
          ? `${name} está provocado e ignora você para atacar o Guardião (ação ${input.actionIndex + 1}/2).`
          : `${name} is taunted and ignores you to attack the Guardian (action ${input.actionIndex + 1}/2).`,
      dmg: 0,
      kind: "skip",
      died: false,
    };
  }

  if (input.blinded && !(tpl.boss && input.actionIndex === 0)) {
    return {
      player,
      monster,
      monsters,
      text:
        lang === "pt"
          ? `${name} está cego/silenciado e erra a ação ${input.actionIndex + 1}/2.`
          : `${name} is blinded/muted and misses action ${input.actionIndex + 1}/2.`,
      dmg: 0,
      kind: "miss",
      died: false,
    };
  }

  if (input.snared && input.actionIndex > 0) {
    return {
      player,
      monster,
      monsters,
      text: lang === "pt" ? `${name} luta contra a armadilha e perde a ação 2/2.` : `${name} struggles in the trap and loses action 2/2.`,
      dmg: 0,
      kind: "blocked",
      died: false,
    };
  }

  const target = { ...player, x: input.aggro.x, y: input.aggro.y };
  const dist = chebyshev(player.x, player.y, monster.x, monster.y);
  const inMelee = dist <= 1;

  if (!inMelee) {
    if (input.snared) {
      return {
        player,
        monster,
        monsters,
        text:
          lang === "pt"
            ? `${name} está preso na armadilha e não avança (ação ${input.actionIndex + 1}/2).`
            : `${name} is snared and cannot advance (action ${input.actionIndex + 1}/2).`,
        dmg: 0,
        kind: "blocked",
        died: false,
      };
    }
    const stepped = stepMonsterToward(monster, target, monsters);
    monster = stepped;
    monsters = replaceMonster(monsters, monster);
    const nowMelee = chebyshev(player.x, player.y, monster.x, monster.y) <= 1;
    if (!nowMelee || input.actionIndex === 0) {
      return {
        player,
        monster,
        monsters,
        text:
          lang === "pt"
            ? `${name} avançou 1 SQM (ação ${input.actionIndex + 1}/2).`
            : `${name} stepped 1 SQM closer (action ${input.actionIndex + 1}/2).`,
        dmg: 0,
        kind: "step",
        died: false,
      };
    }
  }

  if (input.actionIndex === 0) {
    const hit = applyHit(
      player,
      monster,
      input.rollAtk(tpl.minAtk, tpl.maxAtk),
      lang,
      "acertou",
      "hit for",
      Boolean(input.weakened),
    );
    return { ...hit, monsters: replaceMonster(monsters, monster), kind: "attack" };
  }

  const special = monsterSpecialKind(monster.templateId, monster);
  if (special === "self_heal") {
    const healed = Math.min(monster.maxHp, monster.hp + 4);
    const nextMonster = { ...monster, hp: healed };
    return {
      player,
      monster: nextMonster,
      monsters: replaceMonster(monsters, nextMonster),
      text:
        lang === "pt"
          ? `${name} recuperou fôlego e curou ${healed - monster.hp} HP (ação 2/2).`
          : `${name} caught its breath and healed ${healed - monster.hp} HP (action 2/2).`,
      dmg: 0,
      kind: "heal",
      died: false,
    };
  }

  const bonus = special === "poison_bite" ? 2 : special === "war_cry" ? 1 : 0;
  const rolled = input.rollAtk(tpl.minAtk, tpl.maxAtk) + bonus;
  const labelPt = special === "poison_bite" ? "mordeu com veneno e causou" : special === "war_cry" ? "gritou e golpeou" : "atacou de novo e causou";
  const labelEn = special === "poison_bite" ? "poison-bit for" : special === "war_cry" ? "cried out and hit for" : "struck again for";
  const hit = applyHit(player, monster, rolled, lang, labelPt, labelEn, Boolean(input.weakened));
  return { ...hit, monsters: replaceMonster(monsters, monster), kind: "special" };
}

export function simulateMonsterTurn(input: {
  player: PlayerState;
  monster: MapMonster;
  monsters: MapMonster[];
  snared?: boolean;
  blinded?: boolean;
  weakened?: boolean;
  skipTaunt?: boolean;
  aggro?: { x: number; y: number };
  lang?: Lang;
  rollAtk?: (min: number, max: number) => number;
}): { player: PlayerState; monster: MapMonster; monsters: MapMonster[]; actions: MonsterActionResult[] } {
  const lang = input.lang ?? "pt";
  const rollAtk = input.rollAtk ?? ((_min, max) => max);
  let player = input.player;
  let monster = input.monster;
  let monsters = input.monsters;
  const actions: MonsterActionResult[] = [];
  for (let actionIndex = 0; actionIndex < MONSTER_ACTIONS_PER_TURN; actionIndex += 1) {
    if (player.dead) break;
    const result = executeMonsterAction({
      player,
      monster,
      monsters,
      actionIndex,
      snared: Boolean(input.snared),
      blinded: Boolean(input.blinded),
      weakened: input.weakened,
      skipTaunt: Boolean(input.skipTaunt),
      aggro: input.aggro ?? { x: player.x, y: player.y },
      lang,
      rollAtk,
    });
    actions.push(result);
    player = result.player;
    monster = result.monster;
    monsters = result.monsters.length > 0 ? result.monsters : replaceMonster(monsters, monster);
  }
  return { player, monster, monsters, actions };
}
