import { mightOf } from "./might";
import { chebyshev, findKiteStep, stepMonsterToward } from "./combat";
import { MONSTERS } from "../content/data";
import { absorb } from "./overheal";
import { gearResist, incomingDamage } from "./stats";
import { trainShielding } from "../player/skills";
import type { CombatEffects, Lang, MapMonster, MonsterWit, PlayerState } from "../types";
import { EMPTY_EFFECTS, curseDamage, mirrorShare, poisonBite, thornDamage } from "./vocations";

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
  /** What the curses took from the monster. It may have died of it. */
  cursed?: number;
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
  if (player.hp <= incomingDamage(player, scaledMonsterAttack(tpl.maxAtk * mightOf(monster)))) return null;
  const pressed = effects.rageTicks > 0 || effects.markTicks > 0 || health <= 0.5;
  if (has("charge") && player.shieldTurns === 0 && effects.foeTurns % 3 === 2) return "charge";
  if (has("guard") && pressed && effects.foeTurns % 3 === 0) return "guard";
  if (has("web") && effects.webTicks === 0 && effects.foeTurns % 3 === 1 && (player.equippedWeapon?.range ?? 1) > 1) return "web";
  return spellOfTurn(player, monster, effects);
}

const CASTS: MonsterWit[] = ["summon", "freeze", "manaburn", "ignite", "breath", "tend", "mend", "leech", "sap", "mute", "dispel"];

/** The spells of a monster take turns, and one with nothing to do gives way to the next. */
export function spellOfTurn(player: PlayerState, monster: MapMonster, effects: CombatEffects): MonsterWit | null {
  const known = CASTS.filter((wit) => MONSTERS[monster.templateId].wits?.includes(wit));
  const useful = (wit: MonsterWit) =>
    wit === "summon" ? effects.minionTicks === 0
    : wit === "freeze" ? effects.slowTicks === 0 && effects.foeTurns % 2 === 1
    : wit === "manaburn" ? player.mana > 5
    : wit === "ignite" ? effects.venomTicks === 0
    : wit === "breath" ? effects.foeTurns % 3 === 2
    : wit === "sap" ? effects.sapTicks === 0 && effects.foeTurns % 2 === 1
    : wit === "mute" ? effects.muteTicks === 0 && effects.foeTurns % 3 === 1
    : wit === "dispel" ? player.shieldTurns > 0 || effects.mirrorTicks > 0 || effects.rageTicks > 1 || effects.hasteTicks > 1
    : wit === "mend" ? monster.hp < monster.maxHp * 0.7 && effects.foeTurns % 2 === 0
    : true;
  for (let i = 0; i < known.length; i += 1) {
    const wit = known[(effects.foeTurns - 1 + i + known.length) % known.length];
    if (useful(wit)) return wit;
  }
  return null;
}

/** What the monster is up to, in a few words for the player who has to answer it. */
export function foeIntent(effects: CombatEffects, lang: Lang): string {
  const pt = lang === "pt";
  if (effects.dazeActions > 0) {
    if (effects.dazeActions > 1) return pt ? "Atordoado: perde as 2 ações" : "Stunned: loses both actions";
    return pt ? "Atordoado: perde 1 ação" : "Stunned: loses 1 action";
  }
  if (effects.foeFuse > 0) return pt ? "Pavio aceso: vai explodir!" : "Fuse lit: it will blow!";
  if (effects.foeCharge > 0) return pt ? "Prepara golpe pesado!" : "Heavy blow coming!";
  if (effects.muteTicks > 0) return pt ? "Você está sem voz: nada de magias" : "You have no voice: no spells";
  if (effects.minionTicks > 0) return pt ? "Com servos ao lado" : "Servants at its side";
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
  /** What a Prism holds back of this hit, and whether that feeds the player's mana. */
  prism = { share: 0, mana: false },
  /** Under an oath no blow is the last. */
  undying = false,
  /** What the gear holds back of a spell, in percent. */
  resisted = 0,
): Omit<MonsterActionResult, "effects"> {
  const tpl = MONSTERS[monster.templateId];
  const scaled = scaledMonsterAttack(rawAtk);
  const whole = Math.max(1, Math.round(incomingDamage(player, scaled) * (weakened ? WEAKENED_DAMAGE : 1) * (1 - resisted / 100)));
  const stopped = Math.round(whole * prism.share);
  const rawDmg = whole - stopped;
  const trained = trainShielding(prism.mana ? { ...player, mana: Math.min(player.maxMana, player.mana + Math.ceil(stopped / 2)) } : player, lang);
  const { overheal, through } = absorb(trained.player, rawDmg);
  const nextHp = Math.max(undying ? 1 : 0, trained.player.hp - through);
  const died = nextHp === 0;
  const name = lang === "pt" ? tpl.namePt : tpl.name;
  const text = died
    ? lang === "pt"
      ? `${name} ${labelPt} ${rawDmg} de dano! Você morreu.`
      : `${name} ${labelEn} ${rawDmg} damage! You died.`
    : lang === "pt"
      ? `${name} ${labelPt} ${rawDmg} de dano${stopped > 0 ? `, o Prisma segurou ${stopped}` : ""} (HP ${nextHp}/${trained.player.maxHp}).`
      : `${name} ${labelEn} ${rawDmg}${stopped > 0 ? `, the Prism held ${stopped}` : ""} (HP ${nextHp}/${trained.player.maxHp}).`;
  return {
    player: {
      ...trained.player,
      hp: nextHp,
      overheal: nextHp === 0 ? 0 : overheal,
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

/** A lighter blow from a monster that joined the fight. It does nothing else: no spells, no tricks. */
export function joinStrike(player: PlayerState, monster: MapMonster, effects: CombatEffects, share: number, lang: Lang, roll: (min: number, max: number) => number): { player: PlayerState; text: string; dmg: number } {
  const tpl = MONSTERS[monster.templateId];
  const hit = applyHit(player, monster, roll(tpl.minAtk, tpl.maxAtk) * mightOf(monster), lang, "também acertou", "also hit for", false, undefined, effects.undyingTicks > 0, 100 - share * 100);
  // The shield is spent by the monster being fought alone.
  return { player: { ...hit.player, shieldTurns: player.shieldTurns }, text: hit.text, dmg: hit.dmg };
}

/** One of the monster's two actions, and then the bite of the curses it carries. */
export function executeMonsterAction(input: Parameters<typeof act>[0]): MonsterActionResult {
  const result = act(input);
  const bite = result.died || result.monster.hp <= 0 ? 0 : Math.min(result.monster.hp, curseDamage(result.player, result.effects, result.monster.templateId) + poisonBite(result.player, result.effects, result.monster.templateId));
  if (bite === 0) return result;
  const monster = { ...result.monster, hp: result.monster.hp - bite };
  const pt = input.lang === "pt";
  return {
    ...result,
    monster,
    monsters: replaceMonster(result.monsters, monster),
    cursed: bite,
    text: `${result.text} ${pt ? `${result.effects.curseStacks > 0 ? "As maldições corroem" : "O veneno corrói"} ${bite} (HP ${monster.hp}/${monster.maxHp}).` : `The curses eat ${bite} (HP ${monster.hp}/${monster.maxHp}).`}`,
  };
}

function act(input: {
  player: PlayerState;
  monster: MapMonster;
  monsters: MapMonster[];
  actionIndex: number;
  effects: CombatEffects;
  skipTaunt: boolean;
  /** In a group dungeon, the name of whoever this monster is after instead. */
  aimedAt?: string;
  aggro: { x: number; y: number };
  lang: Lang;
  rollAtk: (min: number, max: number) => number;
}): MonsterActionResult {
  const { player, lang, actionIndex } = input;
  const might = mightOf(input.monster);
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
  const magic = tpl.magic;
  const heated = has("frenzy") ? Math.min(1.5, 1 + effects.foeTurns * 0.04) : 1;
  const servants = effects.minionTicks > 0 && actionIndex === 0 ? 1.3 : 1;
  const strike = (kind: "attack" | "special", ptLabel: string, enLabel: string, scale = 1, magical = false): MonsterActionResult => {
    const pack = has("pack") && monsters.some((other) => other.uid !== monster.uid && other.templateId === monster.templateId && other.hp > 0 && chebyshev(other.x, other.y, monster.x, monster.y) <= 3);
    const raw = input.rollAtk(tpl.minAtk, tpl.maxAtk) * might * scale * (effects.foeRage > 0 && scale <= 1 ? FOE_RAGE : 1) * (pack ? PACK_BONUS : 1) * heated * servants;
    const hit = applyHit(player, monster, raw, lang, pack ? `e a matilha: ${ptLabel}` : ptLabel, pack ? `and its pack: ${enLabel}` : enLabel, effects.weakTicks > 0, magical && effects.prismTicks > 0 ? { share: effects.prismShare, mana: effects.prismMana } : undefined, effects.undyingTicks > 0, magical && magic ? gearResist(player, magic.element) : 0);
    const thorns = hit.died || distance() > 1 ? 0 : Math.min(monster.hp, thornDamage(player, monster.templateId));
    if (thorns > 0) {
      monster = { ...monster, hp: monster.hp - thorns };
      hit.text += pt ? ` Os espinhos devolvem ${thorns} de veneno (HP ${monster.hp}/${monster.maxHp}).` : ` The thorns return ${thorns} poison (HP ${monster.hp}/${monster.maxHp}).`;
    }
    const mirrored = hit.died || effects.mirrorTicks === 0 ? 0 : Math.min(monster.hp, Math.ceil(hit.dmg * mirrorShare(player)));
    if (mirrored > 0) {
      monster = { ...monster, hp: monster.hp - mirrored };
      hit.text += pt ? ` O reflexo devolve ${mirrored} (HP ${monster.hp}/${monster.maxHp}).` : ` The mirror returns ${mirrored} (HP ${monster.hp}/${monster.maxHp}).`;
    }
    return { ...hit, monster, monsters: replaceMonster(monsters, monster), effects, kind, thorns: thorns + mirrored };
  };

  /** Its own spell: half of a blow and something more. */
  const cast = (wit: MonsterWit): MonsterActionResult => {
    const [ptName, enName] = [magic?.pt ?? "um feitiço", magic?.en ?? "a spell"];
    const spell = (scale: number) => strike("special", `lançou ${ptName} e causou`, `cast ${enName} for`, scale, true);
    if (wit === "summon") {
      effects = { ...effects, minionTicks: 3 };
      return quiet("guard", `lançou ${ptName}: servos vêm ajudar por 3 turnos.`, `cast ${enName}: servants come to help for 3 turns.`);
    }
    if (wit === "breath") {
      effects = { ...effects, foeCharge: 1 };
      return quiet("charge", `enche o peito para ${ptName}! Vem um golpe forte, de perto ou de longe.`, `draws breath for ${enName}! A strong blow is coming, near or far.`);
    }
    if (wit === "mend") {
      const healed = Math.min(monster.maxHp - monster.hp, Math.round(monster.maxHp * 0.12));
      monster = { ...monster, hp: monster.hp + healed };
      monsters = replaceMonster(monsters, monster);
      return quiet("guard", `fecha as feridas: +${healed} (HP ${monster.hp}/${monster.maxHp}).`, `closes its wounds: +${healed} (HP ${monster.hp}/${monster.maxHp}).`);
    }
    if (wit === "tend") {
      const hurt = monsters.filter((other) => other.uid !== monster.uid && other.hp > 0 && other.hp < other.maxHp && chebyshev(other.x, other.y, monster.x, monster.y) <= 6)[0];
      if (!hurt) return spell(0.9);
      const healed = Math.min(hurt.maxHp - hurt.hp, Math.round(hurt.maxHp * 0.3));
      monsters = replaceMonster(monsters, { ...hurt, hp: hurt.hp + healed });
      const other = MONSTERS[hurt.templateId];
      return quiet("guard", `curou ${other.namePt}: +${healed}.`, `healed ${other.name}: +${healed}.`);
    }
    if (wit === "freeze") {
      effects = { ...effects, slowTicks: 2 };
      const hit = spell(0.5);
      return { ...hit, effects, text: `${hit.text} ${pt ? "Você perde uma ação no próximo turno." : "You lose an action next turn."}` };
    }
    if (wit === "sap") {
      effects = { ...effects, sapTicks: 3 };
      const hit = spell(0.5);
      return { ...hit, effects, text: `${hit.text} ${pt ? "Seus golpes ficam 25% mais fracos por 2 turnos." : "Your blows are 25% weaker for 2 turns."}` };
    }
    if (wit === "mute") {
      effects = { ...effects, muteTicks: 2 };
      const hit = spell(0.45);
      return { ...hit, effects, text: `${hit.text} ${pt ? "Você perde a voz: sem magias no próximo turno." : "You lose your voice: no spells next turn."}` };
    }
    if (wit === "dispel") {
      effects = { ...effects, mirrorTicks: 0, rageTicks: 0, hasteTicks: 0, prismTicks: 0 };
      const hit = spell(0.6);
      return { ...hit, effects, player: { ...hit.player, shieldTurns: 0 }, text: `${hit.text} ${pt ? "Desfez as suas proteções e gritos." : "It undid your guards and songs."}` };
    }
    if (wit === "ignite") {
      effects = { ...effects, venomTicks: 3 };
      return spell(0.7);
    }
    if (wit === "manaburn") {
      const burnt = Math.min(player.mana, 6 + tpl.level);
      const hit = spell(0.6);
      return { ...hit, player: { ...hit.player, mana: Math.max(0, hit.player.mana - burnt) }, text: `${hit.text} ${pt ? `Queimou ${burnt} de mana.` : `Burnt ${burnt} mana.`}` };
    }
    const hit = spell(0.8);
    const drunk = Math.min(monster.maxHp - monster.hp, hit.dmg);
    if (drunk <= 0) return hit;
    monster = { ...hit.monster, hp: Math.min(hit.monster.maxHp, hit.monster.hp + drunk) };
    return { ...hit, monster, monsters: replaceMonster(hit.monsters, monster), text: `${hit.text} ${pt ? `Recuperou ${drunk}.` : `Recovered ${drunk}.`}` };
  };

  if (input.aimedAt) {
    return quiet("skip", `está atrás de ${input.aimedAt} (ação ${count}).`, `is after ${input.aimedAt} (action ${count}).`);
  }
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

  // The fuse: one turn of warning, then a blast that takes the monster too.
  if (has("volatile") && effects.foeFuse > 0 && actionIndex === 0 && distance() <= THROW_RANGE) {
    const blast = strike("special", `EXPLODIU com ${magic?.pt ?? "tudo"} e causou`, `BLEW UP with ${magic?.en ?? "everything"} for`, 2.1, true);
    if (blast.died) return blast;
    const gone = { ...blast.monster, hp: 0 };
    return { ...blast, monster: gone, monsters: replaceMonster(blast.monsters, gone), thorns: (blast.thorns ?? 0) + blast.monster.hp };
  }
  if (has("volatile") && effects.foeFuse === 0 && actionIndex === 1 && monster.hp <= monster.maxHp * 0.35) {
    effects = { ...effects, foeFuse: 1 };
    return quiet("charge", "acendeu o pavio! Vai explodir no próximo turno: derrube, atordoe ou levante o escudo.", "lit the fuse! It will blow next turn: bring it down, stun it or raise your shield.");
  }
  if (has("skittish") && effects.foeFled === 0 && actionIndex === 1 && distance() <= 1 && monster.hp <= monster.maxHp * 0.35) {
    const step = findKiteStep({ ...player, x: monster.x, y: monster.y }, { ...monster, x: player.x, y: player.y }, monsters);
    if (step) {
      effects = { ...effects, foeFled: 1 };
      const healed = Math.min(monster.maxHp - monster.hp, Math.round(monster.maxHp * 0.08));
      monster = { ...monster, x: step.x, y: step.y, hp: monster.hp + healed };
      monsters = replaceMonster(monsters, monster);
      return quiet("step", `foge de você e lambe as feridas: +${healed}.`, `runs from you and licks its wounds: +${healed}.`);
    }
  }
  if (distance() > 1) {
    const near = distance() <= THROW_RANGE;
    if (near && effects.foeCharge > 0 && has("breath")) {
      effects = { ...effects, foeCharge: 0 };
      return strike("special", `soltou ${magic?.pt ?? "o sopro"} e causou`, `let out ${magic?.en ?? "its breath"} for`, HEAVY_BLOW, true);
    }
    if (near && has("caster")) {
      const wit = actionIndex === 1 ? spellOfTurn(player, monster, effects) : null;
      return wit ? cast(wit) : strike("special", `lançou ${magic?.pt ?? "um feitiço"} e causou`, `cast ${magic?.en ?? "a spell"} for`, 0.8, true);
    }
    if (has("blink") && effects.snareTicks === 0) {
      for (let step = 0; step < 8; step += 1) monster = stepMonsterToward(monster, { ...player, ...input.aggro }, monsters);
      monsters = replaceMonster(monsters, monster);
      if (distance() <= 1 && actionIndex === 0) return quiet("step", "some e aparece ao seu lado.", "vanishes and appears beside you.");
    }
    // Keeping away from a clever monster is not a free win.
    if (distance() <= THROW_RANGE && has("web") && effects.webTicks === 0) {
      effects = { ...effects, webTicks: 2 };
      return quiet("web", "lança uma teia: você não consegue andar nem fugir no próximo turno.", "shoots a web: you cannot walk or flee next turn.");
    }
    // It throws and then comes closer, or it would be easier to beat from afar than face to face.
    if (distance() <= THROW_RANGE && has("throw") && actionIndex === 0) return strike("special", tpl.missile?.pt ?? "arremessou uma machadinha e causou", tpl.missile?.en ?? "threw a hatchet for", THROW_SCALE, Boolean(magic));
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
    return has("breath")
      ? strike("special", `soltou ${magic?.pt ?? "o sopro"} e causou`, `let out ${magic?.en ?? "its breath"} for`, HEAVY_BLOW, true)
      : strike("special", "soltou o GOLPE PESADO e causou", "landed the HEAVY BLOW for", HEAVY_BLOW);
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
  if (wit && CASTS.includes(wit)) return cast(wit);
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
