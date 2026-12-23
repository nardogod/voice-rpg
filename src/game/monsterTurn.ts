import { chebyshev, stepMonsterToward } from "./combat";
import { MONSTERS } from "./data";
import { incomingDamage } from "./stats";
import { trainShielding } from "./skills";
import type { CombatEffects, Lang, MapMonster, MonsterWit, PlayerState } from "./types";
import { EMPTY_EFFECTS, thornDamage } from "./vocations";

export const MONSTER_ACTIONS_PER_TURN = 2;
export const MONSTER_ACTION_GAP_MS = 400;
export const MONSTER_ACTION_DAMAGE_SCALE = 0.62;
export const WEAKENED_DAMAGE = 0.65;

export type MonsterActionKind = "step" | "attack" | "special" | "miss" | "skip" | "blocked" | "guard" | "charge" | "rage" | "web";

export interface MonsterActionResult {
  player: PlayerState;
  monster: MapMonster;
  monsters: MapMonster[];
  effects: CombatEffects;
  text: string;
  dmg: number;
  /** What a thorn shield gave back. The monster may have died of it. */
  thorns?: number;
  kind: MonsterActionKind;
  died: boolean;
}

export function scaledMonsterAttack(rawAtk: number): number {
  return Math.max(1, Math.round(rawAtk * MONSTER_ACTION_DAMAGE_SCALE));
}

/** A telegraphed blow lands this much harder. */
export const HEAVY_BLOW = 1.8;
export const RAGE_BELOW = 0.4;
const FOE_RAGE = 1.25;
const PACK_BONUS = 1.3;
const THROW_SCALE = 0.7;
const THROW_RANGE = 4;

/**
 * What a monster does with its second action. It finishes off a dying player, hides behind its
 * guard when the player is at full strength, and winds up a heavy blow when no shield is up. Every
 * one of these leaves the player a turn to answer.
 */
export function chooseWit(player: PlayerState, monster: MapMonster, effects: CombatEffects): MonsterWit | null {
  const tpl = MONSTERS[monster.templateId];
  const has = (wit: MonsterWit) => Boolean(tpl.wits?.includes(wit));
  const health = monster.hp / monster.maxHp;
  if (has("rage") && health <= RAGE_BELOW && effects.foeRage === 0) return "rage";
  if (player.hp <= incomingDamage(player, scaledMonsterAttack(tpl.maxAtk))) return null;
  const pressed = effects.rageTicks > 0 || effects.markTicks > 0 || health <= 0.5;
  if (has("charge") && player.shieldTurns === 0 && effects.foeTurns % 3 === 2) return "charge";
  if (has("guard") && pressed && effects.foeTurns % 3 === 0) return "guard";
  if (has("web") && effects.webTicks === 0 && effects.foeTurns % 3 === 1 && (player.equippedWeapon?.range ?? 1) > 1) return "web";
  return null;
}

/** What the monster is up to, in a few words for the player who has to answer it. */
export function foeIntent(effects: CombatEffects, lang: Lang): string {
  const pt = lang === "pt";
  if (effects.dazeActions > 0) {
    if (effects.dazeActions > 1) return pt ? "Atordoado: perde as 2 ações" : "Stunned: loses both actions";
    return pt ? "Atordoado: perde 1 ação" : "Stunned: loses 1 action";
  }
  if (effects.foeCharge > 0) return pt ? "Prepara golpe pesado!" : "Heavy blow coming!";
  if (effects.foeGuard > 0) return pt ? "Em guarda: metade do dano" : "On guard: half damage";
  if (effects.webTicks > 0) return pt ? "Você está preso na teia" : "You are caught in a web";
  return effects.foeRage > 0 ? (pt ? "Enfurecido" : "Enraged") : "";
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
): Omit<MonsterActionResult, "effects"> {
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
  effects: CombatEffects;
  skipTaunt: boolean;
  aggro: { x: number; y: number };
  lang: Lang;
  rollAtk: (min: number, max: number) => number;
}): MonsterActionResult {
  const { player, lang, actionIndex } = input;
  const tpl = MONSTERS[input.monster.templateId];
  const pt = lang === "pt";
  const name = pt ? tpl.namePt : tpl.name;
  const has = (wit: MonsterWit) => Boolean(tpl.wits?.includes(wit));
  const count = `${actionIndex + 1}/2`;
  let { monster, monsters } = input;
  const distance = () => chebyshev(player.x, player.y, monster.x, monster.y);
  // A guard only lasts for the player's turn.
  let effects = actionIndex === 0 ? { ...input.effects, foeGuard: 0, foeTurns: input.effects.foeTurns + 1 } : input.effects;
  const quiet = (kind: MonsterActionKind, ptText: string, enText: string): MonsterActionResult => ({
    player,
    monster,
    monsters,
    effects,
    text: `${name} ${pt ? ptText : enText}`,
    dmg: 0,
    kind,
    died: false,
  });
  const strike = (kind: "attack" | "special", ptLabel: string, enLabel: string, scale = 1): MonsterActionResult => {
    const pack = has("pack") && monsters.some((other) => other.uid !== monster.uid && other.templateId === monster.templateId && other.hp > 0 && chebyshev(other.x, other.y, monster.x, monster.y) <= 3);
    const raw = input.rollAtk(tpl.minAtk, tpl.maxAtk) * scale * (effects.foeRage > 0 && scale <= 1 ? FOE_RAGE : 1) * (pack ? PACK_BONUS : 1);
    const hit = applyHit(player, monster, raw, lang, pack ? `e a matilha: ${ptLabel}` : ptLabel, pack ? `and its pack: ${enLabel}` : enLabel, effects.weakTicks > 0);
    const thorns = hit.died || distance() > 1 ? 0 : Math.min(monster.hp, thornDamage(player, monster.templateId));
    if (thorns > 0) {
      monster = { ...monster, hp: monster.hp - thorns };
      hit.text += pt ? ` Os espinhos devolvem ${thorns} de veneno (HP ${monster.hp}/${monster.maxHp}).` : ` The thorns return ${thorns} poison (HP ${monster.hp}/${monster.maxHp}).`;
    }
    return { ...hit, monster, monsters: replaceMonster(monsters, monster), effects, kind, thorns };
  };

  if (input.skipTaunt) {
    return quiet("skip", `está provocado e ignora você para atacar o Guardião (ação ${count}).`, `is taunted and ignores you to attack the Guardian (action ${count}).`);
  }
  if (effects.dazeActions > 0) {
    const lostBlow = effects.foeCharge > 0;
    effects = { ...effects, dazeActions: effects.dazeActions - 1, foeCharge: 0 };
    return lostBlow
      ? quiet("miss", "está atordoado e perdeu o golpe pesado que preparava!", "is stunned and lost the heavy blow it was winding up!")
      : quiet("miss", `está atordoado e perde a ação ${count}.`, `is stunned and loses action ${count}.`);
  }
  if (effects.blindTicks > 0 && (!tpl.boss || actionIndex > 0 || effects.foeCharge > 0)) {
    if (effects.foeCharge > 0) {
      effects = { ...effects, foeCharge: 0 };
      return quiet("miss", "perdeu o golpe pesado que preparava!", "lost the heavy blow it was winding up!");
    }
    return quiet("miss", `está cego/silenciado e erra a ação ${count}.`, `is blinded/muted and misses action ${count}.`);
  }

  if (distance() > 1) {
    // Keeping away from a clever monster is not a free win.
    if (distance() <= THROW_RANGE && has("web") && effects.webTicks === 0) {
      effects = { ...effects, webTicks: 2 };
      return quiet("web", "lança uma teia: você não consegue andar nem fugir no próximo turno.", "shoots a web: you cannot walk or flee next turn.");
    }
    // It throws and then comes closer, or it would be easier to beat from afar than face to face.
    if (distance() <= THROW_RANGE && has("throw") && actionIndex === 0) return strike("special", tpl.missile?.pt ?? "arremessou uma machadinha e causou", tpl.missile?.en ?? "threw a hatchet for", THROW_SCALE);
    if (effects.snareTicks > 0) return quiet("blocked", `está preso na armadilha e não avança (ação ${count}).`, `is snared and cannot advance (action ${count}).`);
    // Swift ones always run. The others charge when the fight opens and again every third turn: nobody flees forever.
    const runs = has("swift") || effects.foeTurns % 3 === 1;
    for (let step = 0; step < (runs ? 2 : 1); step += 1) monster = stepMonsterToward(monster, { ...player, ...input.aggro }, monsters);
    monsters = replaceMonster(monsters, monster);
    if (distance() > 1 || actionIndex === 0) {
      return runs ? quiet("step", `correu na sua direção (ação ${count}).`, `ran at you (action ${count}).`) : quiet("step", `avançou 1 SQM (ação ${count}).`, `stepped 1 SQM closer (action ${count}).`);
    }
  }
  if (effects.snareTicks > 0 && actionIndex > 0) return quiet("blocked", "luta contra a armadilha e perde a ação 2/2.", "struggles in the trap and loses action 2/2.");

  if (effects.foeCharge > 0) {
    effects = { ...effects, foeCharge: 0 };
    return strike("special", "soltou o GOLPE PESADO e causou", "landed the HEAVY BLOW for", HEAVY_BLOW);
  }
  if (actionIndex === 0) return strike("attack", "acertou", "hit for");

  const wit = chooseWit(player, monster, effects);
  if (wit === "rage") {
    effects = { ...effects, foeRage: 1 };
    return quiet("rage", "está ferido e entra em fúria: bate mais forte até o fim da luta!", "is wounded and enraged: it hits harder until the fight ends!");
  }
  if (wit === "guard") {
    effects = { ...effects, foeGuard: 1 };
    return quiet("guard", "levantou a guarda: recebe metade do dano no seu turno. Energia atravessa.", "raised its guard: it takes half damage on your turn. Energy goes through.");
  }
  if (wit === "charge") {
    effects = { ...effects, foeCharge: 1 };
    return quiet("charge", "prepara um golpe pesado! Use escudo, atordoe ou cure-se.", "winds up a heavy blow! Shield, stun or heal.");
  }
  if (wit === "web") {
    effects = { ...effects, webTicks: 2 };
    return quiet("web", "prende você na teia: não dá para andar nem fugir no próximo turno.", "wraps you in web: you cannot walk or flee next turn.");
  }
  if (has("venom")) {
    effects = { ...effects, venomTicks: 3 };
    return strike("special", "mordeu com veneno e causou", "poison-bit for");
  }
  return strike("special", "atacou de novo e causou", "struck again for");
}

export function simulateMonsterTurn(input: {
  player: PlayerState;
  monster: MapMonster;
  monsters: MapMonster[];
  effects?: CombatEffects;
  skipTaunt?: boolean;
  aggro?: { x: number; y: number };
  lang?: Lang;
  rollAtk?: (min: number, max: number) => number;
}): { player: PlayerState; monster: MapMonster; monsters: MapMonster[]; effects: CombatEffects; actions: MonsterActionResult[] } {
  const lang = input.lang ?? "pt";
  const rollAtk = input.rollAtk ?? ((_min, max) => max);
  let player = input.player;
  let monster = input.monster;
  let monsters = input.monsters;
  let effects = input.effects ?? EMPTY_EFFECTS;
  const actions: MonsterActionResult[] = [];
  for (let actionIndex = 0; actionIndex < MONSTER_ACTIONS_PER_TURN; actionIndex += 1) {
    if (player.dead || monster.hp <= 0) break;
    const result = executeMonsterAction({
      player,
      monster,
      monsters,
      actionIndex,
      effects,
      skipTaunt: Boolean(input.skipTaunt),
      aggro: input.aggro ?? { x: player.x, y: player.y },
      lang,
      rollAtk,
    });
    actions.push(result);
    player = result.player;
    monster = result.monster;
    effects = result.effects;
    monsters = result.monsters.length > 0 ? result.monsters : replaceMonster(monsters, monster);
  }
  return { player, monster, monsters, effects, actions };
}
