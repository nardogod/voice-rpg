import { BEAST_ARTS } from "./beastArts";
import { WEAR_ARTS, WEAR_SLOT } from "./pieces";
import { FORGED, FORGED_LEVELS, FORGED_SLOT, VARIANTS } from "./forged";
import type { BranchId, DamageElement, Lang } from "../types";

/**
 * The spells of the free combat. Every calling has three trails of eight spells. A character follows
 * one trail at a time and only casts its spells; points earned with the levels make them grow.
 */
export type Shape =
  /** One target. */ | "one"
  /** Everybody ahead, along a line, or around. */ | "cone" | "line" | "around"
  /** Falls on the target and on who is near it. */ | "rain"
  /** Jumps from one monster to the next. */ | "chain"
  /** Moves the character: at the target, or away from it. */ | "rush" | "back"
  /** Stays on the ground. */ | "zone"
  | "self" | "ally";

/** A body the character can take: what it does to blows given and taken, to the legs and to the bite. */
export type FormId = "wolf" | "bear" | "stag" | "chimera" | "colossus" | "werewolf" | "panther" | "ent";
export interface Form { look: string; /** The drawing that stands for it where there is no body in three dimensions. */ flat?: string; /** What the third bite in a row does. */ third?: "rend" | "pounce" | "maul" | "bind"; crit?: number; size: number; gives: number; takes: number; pace: number; /** Wait between two bites, their strength beside a plain attack, and their reach. */ swing: number; bite: number; reach?: number; sweep?: boolean; names: Record<Lang, string> }
export const FORMS: Record<FormId, Form> = {
  wolf: { look: "wolf", size: 1.2, gives: 1.25, takes: 1.05, pace: 1.35, swing: 0.7, bite: 1.2, reach: 1.5, names: { pt: "Lobo", en: "Wolf" } },
  bear: { look: "bear", size: 1.3, gives: 1.1, takes: 0.7, pace: 1, swing: 1, bite: 1.6, reach: 1.5, third: "maul", names: { pt: "Urso", en: "Bear" } },
  werewolf: { look: "shape_werewolf", flat: "wolf", size: 1.35, gives: 1.15, takes: 0.95, pace: 1.3, swing: 0.68, bite: 1.2, reach: 1.6, third: "rend", names: { pt: "Lobisomem", en: "Werewolf" } },
  panther: { look: "shape_panther", flat: "void_hound", size: 1.25, gives: 1.25, takes: 1, pace: 1.5, swing: 0.58, bite: 1, reach: 1.6, crit: 18, third: "pounce", names: { pt: "Pantera", en: "Panther" } },
  ent: { look: "shape_ent", flat: "sap_golem", size: 1.5, gives: 0.85, takes: 0.66, pace: 0.9, swing: 1.2, bite: 1.5, reach: 2.2, sweep: true, third: "bind", names: { pt: "Ente", en: "Ent" } },
  stag: { look: "glass_stag", size: 1.15, gives: 1, takes: 0.85, pace: 1.4, swing: 1, bite: 1, names: { pt: "Cervo", en: "Stag" } },
  chimera: { look: "void_hound", size: 1.6, gives: 1.4, takes: 0.7, pace: 1.35, swing: 0.8, bite: 2.2, reach: 2, sweep: true, names: { pt: "Quimera", en: "Chimera" } },
  colossus: { look: "quarry_golem", size: 1.45, gives: 1.1, takes: 0.5, pace: 0.9, swing: 1.1, bite: 2.5, reach: 2, sweep: true, names: { pt: "Colosso", en: "Colossus" } },
};

/** What a spell does besides its blow. Numbers are seconds, or a share of the full health. */
export interface ArtEffects {
  dot?: number; drain?: number; slow?: number; weak?: number; mark?: number; stun?: number; root?: number; blind?: number; fear?: number; push?: number; pull?: number;
  /** Double on who is badly hurt; all the poison at once; twice the next blow. */
  exec?: number; burst?: number; next?: number;
  shield?: number; reflect?: number; rage?: number; haste?: number;
  /** The long blessings, in seconds: a fifth more damage, a fifth less taken, and health that keeps coming back. */ might?: number; aegis?: number; flow?: number;
  undying?: number; regen?: number; hide?: number; /** Seconds unseen: they lose the character, who can go on striking. */ unseen?: number; heal?: number; pay?: number;
  /** A blow that heals the most wounded friend, by this share of the friend's health. */ mend?: number;
  /** For chains and allies: how many. */ n?: number;
  /** For ground: seconds on it, falling on the target, following the character, healing or guarding who stands inside. */
  hold?: number; aim?: number; follow?: number; bless?: number; guard?: number; /** Whoever of the party stands inside hits harder. */ glory?: number;
  /** Seconds before it lands. */ late?: number;
  /** For ground: a wall across the way, this many tiles wide. */ wall?: number;
  /** For ground: tiles a second it walks by itself, after the nearest monster. */ roam?: number;
  /** Seconds an ally stays. Unset, it stays until it falls. */
  last?: number;
  splash?: number; behind?: number; visit?: number; pet?: string;
  /** Allies: the share of health they get back, and a leap at the target at once. */
  bond?: number; sic?: number;
  /** Stronger with every ally of one's own on the ground. */ kin?: number;
  /** The body the character takes, and for how many seconds. */
  form?: FormId; lasts?: number; /** Marks of the wild, all at once. */ rouse?: number;
  /** Every other spell is ready again. */
  renew?: number;
  /** Seconds in which every wound is kept, to be given back around at the end. */
  vow?: number;
  /** Ready again if the one it struck dies soon after. */
  reap?: number;
  /** Health goes back to its best of the last seconds. */
  rewind?: number;
  /** Back to one's own body. */
  human?: number;
  /** Charges of plague laid on whoever it hits (ways.ts), and health and mana drunk from all of those laid nearby. */
  brand?: number; feast?: number;
  /** Mana gained at once, as a share of the whole. */
  tap?: number;
  /** Seconds of dodging a good part of the blows. */
  dodge?: number;
}
export interface Art {
  /** Of the second degree (ascend.ts): the other half of what it is made of. */
  second?: DamageElement;
  id: string;
  branch: BranchId | null;
  /** Which of the eight kinds of spell of a trail: main, area, defence, ultimate, second attack, second area, help, grand ultimate. */
  slot: number;
  pick: number;
  name: string;
  shape: Shape;
  reach: number;
  /** One unit is what the character deals in a second of plain work. */
  power: number;
  /** Seconds before it can be cast again. */
  wait: number;
  fx: ArtEffects;
  color: string;
  element: DamageElement;
  text: Record<Lang, string>;
}

const art = (branch: BranchId, slot: number, pick: number, name: string, shape: Shape, reach: number, power: number, wait: number, fx: ArtEffects, color: string, element: DamageElement, pt: string, en: string): Art =>
  ({ id: `${branch}_${slot}${pick}`, branch, slot, pick, name, shape, reach, power, wait, fx, color, element, text: { pt, en } });

export const STYLES: Record<BranchId, Record<Lang, [string, string, string]>> = {
  guardian: { pt: ["Escudo", "Espada Arcana", "Clava"], en: ["Shield", "Arcane Sword", "Club"] },
  berserker: { pt: ["Machado", "Espadão", "Duas Armas"], en: ["Axe", "Greatsword", "Two Weapons"] },
  elemental: { pt: ["Fogo", "Raio", "Gelo"], en: ["Fire", "Lightning", "Ice"] },
  curse: { pt: ["Praga", "Pacto", "Espectro"], en: ["Plague", "Pact", "Spectre"] },
  classic: { pt: ["Luz", "Proteção", "Julgamento"], en: ["Light", "Protection", "Judgement"] },
  naturalist: { pt: ["Espinhos", "Metamorfose", "Invocação"], en: ["Thorns", "Metamorphosis", "Summoning"] },
  assassin: { pt: ["Veneno", "Sombra", "Duelista"], en: ["Poison", "Shadow", "Duelist"] },
  hunter: { pt: ["Precisão", "Armadilha", "Tempestade"], en: ["Precision", "Trap", "Tempest"] },
};

const LIST: Art[] = [
  art("guardian", 0, 0, "Titan", "chain", 6, 0.85, 3, { n: 3, weak: 1 }, "#ffd45a", "physical", "Arremessa o escudo: ele salta entre três e volta. Quem ele acerta bate mais fraco.", "Throws the shield: it leaps between three and comes back. Whoever it hits strikes softer."),
  art("guardian", 0, 1, "Lumen", "one", 1.7, 1.2, 4, { drain: 0.4 }, "#fff0a8", "holy", "Corte de luz. Encanta a lâmina com luz: os próximos golpes ferem mais e curam você.", "A cut of light. Leaves light on the blade: the next blows wound more and heal you."),
  art("guardian", 0, 2, "Varredura", "cone", 2.4, 0.95, 3, { weak: 1 }, "#dfe8f4", "physical", "A clava varre a frente. Quem ela acerta bate mais fraco.", "The club sweeps the front. Whoever it hits strikes softer."),
  art("guardian", 1, 0, "Tremor", "around", 2.4, 1, 7, { slow: 1 }, "#c98a4a", "physical", "Bate no chão. Todos em volta ficam lentos.", "Strikes the ground. Everybody around is slowed."),
  art("guardian", 1, 1, "Aurora", "cone", 4, 1.15, 7, { dot: 0.8 }, "#ff9a5a", "fire", "Onda de fogo para a frente. Encanta a lâmina com fogo: os golpes queimam.", "A wave of fire straight ahead. Leaves fire on the blade: the blows burn."),
  art("guardian", 1, 2, "Chamado", "around", 5, 0.4, 8, { pull: 1, weak: 1 }, "#ff9a5a", "physical", "Puxa os monstros para perto de você.", "Pulls the monsters close to you."),
  art("guardian", 2, 0, "Égide", "self", 0, 0, 10, { shield: 4 }, "#8fb4ff", "holy", "Metade do dano por 4 segundos.", "Half damage for 4 seconds."),
  art("guardian", 2, 1, "Investida", "rush", 6, 0.75, 9, { stun: 1.2 }, "#ffe85c", "energy", "Avança como um raio e atordoa. Encanta a lâmina com raio: os golpes saltam para outro inimigo.", "Rushes like lightning and stuns. Leaves lightning on the blade: the blows leap to another enemy."),
  art("guardian", 2, 2, "Reflexo", "self", 0, 0, 11, { reflect: 5 }, "#c39bff", "physical", "Quem bater em você se machuca.", "Whoever hits you gets hurt."),
  art("guardian", 3, 0, "Baluarte", "self", 0, 0, 40, { heal: 0.22, shield: 6 }, "#bfe0ff", "holy", "Cura um quinto da vida e protege por 6 segundos.", "Heals a fifth of the health and protects for 6 seconds."),
  art("guardian", 3, 1, "Juízo", "rain", 2.8, 2.8, 30, {}, "#ffe27a", "holy", "Um raio de luz cai no meio do grupo e encanta a lâmina com luz.", "A ray of light falls amid the group and leaves light on the blade."),
  art("guardian", 3, 2, "Terremoto", "around", 3.6, 2.8, 30, { stun: 2 }, "#c9873f", "earth", "Derruba todos em volta por 2 segundos.", "Knocks down everybody around for 2 seconds."),
  art("berserker", 0, 0, "Rubra", "one", 1.7, 1, 3, { dot: 1 }, "#ff4a5e", "physical", "Abre uma ferida que sangra.", "Opens a wound that bleeds."),
  art("berserker", 0, 1, "Gume", "line", 5.5, 1.35, 4, {}, "#d9e2ec", "physical", "O fio do espadão corta o ar e atravessa a fila.", "The edge of the greatsword cuts the air and goes through the line."),
  art("berserker", 0, 2, "Talho", "cone", 2.4, 1.4, 3, {}, "#ff8a5a", "physical", "Golpe largo, pega quem está na frente.", "Wide blow at everybody in front."),
  art("berserker", 1, 0, "Rasgo", "line", 5, 1.2, 6, { dot: 1 }, "#ff4a5e", "physical", "Corta em linha e deixa todos sangrando.", "Cuts in a line and leaves all bleeding."),
  art("berserker", 1, 1, "Rugido", "around", 3.4, 0.4, 8, { weak: 1, fear: 1 }, "#ffb03a", "physical", "Assusta: eles recuam e batem fraco.", "Scares them: they back off and hit softer."),
  art("berserker", 1, 2, "Vórtex", "around", 2.4, 1.9, 6, {}, "#ffd0c0", "physical", "Gira a arma em volta.", "Spins the weapon around."),
  art("berserker", 2, 0, "Sacrifício", "self", 0, 0, 12, { pay: 0.15, rage: 6 }, "#ff3b4a", "physical", "Perde vida, bate 50% mais forte.", "Loses health, hits 50% harder."),
  art("berserker", 2, 1, "Bote", "rush", 6, 1, 8, { splash: 1 }, "#ff7a3c", "physical", "Salta e cai batendo em volta.", "Leaps and lands striking around."),
  art("berserker", 2, 2, "Frenesi", "self", 0, 0, 12, { haste: 5, heal: 0.06 }, "#ffd84a", "physical", "Recupera vida, anda e ataca muito mais rápido.", "Recovers health, walks and attacks much faster."),
  art("berserker", 3, 0, "Imortal", "self", 0, 0, 45, { undying: 5, rage: 5 }, "#ff5a2c", "physical", "Não morre por 5 segundos.", "Cannot die for 5 seconds."),
  art("berserker", 3, 1, "Carrasco", "one", 1.7, 2.6, 25, { exec: 1 }, "#b3123a", "physical", "Dano dobrado se o alvo estiver mal.", "Double damage when the target is badly hurt."),
  art("berserker", 3, 2, "Furacão", "zone", 2.4, 0.55, 30, { follow: 1, hold: 4 }, "#ff8a8a", "physical", "Gira por 4 segundos enquanto anda.", "Spins for 4 seconds while walking."),
  art("elemental", 0, 0, "Flama", "one", 7, 1.3, 2.5, { dot: 1 }, "#ff7a30", "fire", "Bola de fogo que deixa queimando.", "A ball of fire that keeps burning."),
  art("elemental", 0, 1, "Fulgor", "chain", 7, 0.85, 3, { n: 4 }, "#ffe85c", "energy", "O raio salta entre quatro monstros e carrega todos.", "The bolt leaps between four monsters and charges them all."),
  art("elemental", 0, 2, "Cristal", "one", 7, 1.1, 2.5, { slow: 1 }, "#8fe3ff", "ice", "Congela os passos do alvo.", "Freezes the steps of the target."),
  art("elemental", 1, 0, "Labareda", "zone", 1, 0.45, 9, { hold: 6, aim: 1, wall: 3, dot: 1, weak: 1 }, "#ff8a3c", "fire", "Um muro de fogo de {wall} quadrados entre você e o alvo. Ninguém passa: eles dão a volta. Quem chega perto queima e bate mais fraco. Chefes e quem resiste ao fogo atravessam. Cresce com o nível da magia.", "A wall of fire {wall} tiles wide between you and the target. Nobody walks through: they go around. Whoever comes near burns and hits softer. Bosses and whoever resists fire cross it. It grows with the level of the spell."),
  art("elemental", 1, 1, "Relâmpago", "line", 8, 1.5, 6, {}, "#ffe85c", "energy", "Atravessa todos em linha.", "Goes through everybody in line."),
  art("elemental", 1, 2, "Nevasca", "rain", 2.6, 1.2, 7, { slow: 1 }, "#bfeaff", "ice", "Neve sobre o grupo, todos lentos.", "Snow on the group, all slowed."),
  art("elemental", 2, 0, "Cinzas", "zone", 1.9, 0.38, 9, { hold: 5 }, "#ff5a1c", "fire", "Deixa fogo no chão. Atraia eles para dentro.", "Leaves fire on the ground. Lure them into it."),
  art("elemental", 2, 1, "Faísca", "back", 5, 0.9, 7, { stun: 2 }, "#c39bff", "energy", "Some e aparece longe do perigo. Quem estava perto fica atordoado por {stun}.", "Vanishes and shows up away from danger. Whoever was near is stunned for {stun}."),
  art("elemental", 2, 2, "Geada", "zone", 2.6, 0.12, 10, { hold: 4, root: 1 }, "#a5ecff", "ice", "O chão congela em volta de você por {hold}: prende os pés de quem está em cima e de quem entrar.", "The ground freezes around you for {hold}: it holds the feet of whoever stands on it and whoever walks in."),
  art("elemental", 3, 0, "Meteoro", "rain", 3.2, 3.2, 28, { late: 1.1, dot: 1 }, "#ff5722", "fire", "Demora a cair. Acerta o grupo inteiro.", "Takes a while to fall. Hits the whole group."),
  art("elemental", 3, 1, "Tempestade", "zone", 3.2, 0.52, 30, { hold: 5, aim: 1, roam: 1.7 }, "#c39bff", "energy", "Uma nuvem de raios persegue os monstros por 5 segundos.", "A cloud of lightning hunts the monsters for 5 seconds."),
  art("elemental", 3, 2, "Avalanche", "cone", 7, 2.6, 28, { stun: 1.6 }, "#eaffff", "ice", "Onda enorme de neve que derruba.", "A huge wave of snow that knocks down."),
  art("curse", 0, 0, "Cicuta", "rain", 1.8, 0.75, 2.5, { brand: 1 }, "#8ade5a", "earth", "Uma nuvem de esporos: põe 1 carga de praga em todos que pega.", "A cloud of spores: puts 1 charge of plague on everybody in it."),
  art("curse", 0, 1, "Umbra", "one", 7, 1.15, 3, { drain: 1 }, "#d14fa8", "death", "Rouba vida do alvo.", "Steals health from the target."),
  art("curse", 0, 2, "Anátema", "one", 7, 0.7, 3, { mark: 1, weak: 1 }, "#c58aff", "death", "Marca: o alvo sofre mais e bate menos.", "Marks: the target suffers more and hits less."),
  art("curse", 1, 0, "Praga", "chain", 7, 0.8, 6, { n: 6, brand: 2 }, "#b4e04a", "earth", "A doença pula entre seis monstros e põe 2 cargas em cada.", "The disease jumps between six monsters and puts 2 charges on each."),
  art("curse", 1, 1, "Colheita", "around", 3.2, 0.9, 7, { drain: 1 }, "#ff5a8c", "death", "Suga a vida de todos em volta.", "Drains everybody around."),
  art("curse", 1, 2, "Nexus", "rain", 2.6, 0.7, 7, { kin: 1, slow: 1, mark: 1 }, "#a79bd6", "death", "Amarra e marca o grupo. Cada fantasma seu deixa mais forte.", "Binds and marks the group. Every ghost of yours makes it stronger."),
  art("curse", 2, 0, "Eclipse", "around", 3.6, 0.2, 30, { unseen: 10, brand: 1 }, "#6a4fb0", "death", "Você fica invisível por {unseen} e pode atacar sem aparecer. Chefes só perdem você de vista por 4 segundos. Põe 1 carga em todos em volta.", "You are invisible for {unseen}, and can attack without being seen. Bosses only lose sight of you for 4 seconds. Puts 1 charge on everybody around."),
  art("curse", 2, 1, "Pacto", "self", 0, 0, 14, { pay: 0.15, rage: 6, tap: 0.3 }, "#ff5a6a", "death", "Paga com vida: ganha 30% da mana e amaldiçoa 50% mais forte por 6 segundos.", "Pays with health: gains 30% of the mana and curses 50% harder for 6 seconds."),
  art("curse", 2, 2, "Espectro", "ally", 0, 0.36, 14, { pet: "mute_wraith", n: 1 }, "#8fb8ff", "death", "Um fantasma luta por você até cair. Chamar de novo traz ele inteiro.", "A ghost fights for you until it falls. Called again, it comes back whole."),
  art("curse", 3, 0, "Colapso", "rain", 3.6, 1.5, 24, { burst: 1 }, "#ff7ad8", "earth", "Explode de uma vez todas as cargas do grupo. Quanto mais cargas, maior o estrago.", "Bursts all the charges of the group at once. The more charges, the greater the ruin."),
  art("curse", 3, 1, "Ceifa", "cone", 5.5, 2.2, 28, { exec: 1 }, "#cfd3ea", "death", "Foice larga: dobra em quem está mal.", "Wide scythe: double on whoever is badly hurt."),
  art("curse", 3, 2, "Legião", "ally", 0, 0.17, 35, { pet: "mute_wraith", n: 3 }, "#b8d0ff", "death", "Três fantasmas lutam por você até cair.", "Three ghosts fight for you until they fall."),
  art("classic", 0, 0, "Lumen", "one", 6.5, 1.1, 2.5, { drain: 1, mend: 0.08 }, "#fff4c0", "holy", "Fere, e a luz cura você e o amigo mais ferido.", "Wounds, and the light heals you and the most wounded friend."),
  art("classic", 0, 1, "Centelha", "line", 6, 0.45, 3, { mend: 0.05 }, "#ffeaa0", "holy", "Feixe que atravessa a fila e cura um pouco o amigo mais ferido.", "A beam that goes through the line and heals the most wounded friend a little."),
  art("classic", 0, 2, "Sentença", "one", 6.5, 1.35, 3.5, {}, "#ffd45a", "holy", "Dano puro em um alvo.", "Pure damage on one target."),
  art("classic", 1, 0, "Aurora", "around", 3.2, 1.05, 7, { heal: 0.12 }, "#ffeaa0", "holy", "Luz em volta: fere eles e cura o grupo todo.", "Light around: hurts them and heals the whole party."),
  art("classic", 1, 1, "Círculo", "zone", 2.4, 0.14, 10, { hold: 6, bless: 1 }, "#ffe08a", "holy", "Chão sagrado: cura quem do grupo fica nele, fere monstro.", "Holy ground: heals the party on it, hurts monsters."),
  art("classic", 1, 2, "Clarão", "rain", 2.6, 1.3, 7, {}, "#fff6d8", "holy", "Luz que cai sobre o grupo.", "Light falling on the group."),
  art("classic", 2, 0, "Fênix", "self", 0, 0, 14, { flow: 30 }, "#ffb87a", "holy", "Chama da fênix no grupo todo: a vida volta sem parar por {flow}.", "A phoenix flame on the whole party: health keeps coming back for {flow}."),
  art("classic", 2, 1, "Égide", "self", 0, 0, 8, { aegis: 60 }, "#8fc4ff", "holy", "Bênção de defesa no grupo todo: 20% menos dano por {aegis}.", "A blessing of defence on the whole party: 20% less damage for {aegis}."),
  art("classic", 2, 2, "Pureza", "self", 0, 0, 12, { haste: 8, heal: 0.1 }, "#7ff0c0", "holy", "Limpa e cura o grupo todo, e acelera você por {haste}.", "Cleans and heals the whole party, and speeds you up for {haste}."),
  art("classic", 3, 0, "Milagre", "self", 0, 0, 40, { heal: 0.7 }, "#ffffff", "holy", "Cura quase toda a vida do grupo na hora.", "Heals almost all the health of the party at once."),
  art("classic", 3, 1, "Santuário", "zone", 3.2, 0.12, 35, { hold: 7, bless: 1, guard: 1 }, "#ffd98a", "holy", "Dentro dele o grupo se cura e sofre metade do dano.", "Inside it the party heals and suffers half."),
  art("classic", 3, 2, "Zênite", "around", 4.2, 2.4, 28, {}, "#ffb03a", "holy", "O sol do meio-dia sobre todos em volta.", "The noon sun on everybody around."),
  art("naturalist", 0, 0, "Flora", "one", 6.5, 1.35, 2.5, { dot: 1 }, "#7fd05a", "earth", "Chicote de espinhos que continua ferindo.", "A whip of thorns that keeps wounding."),
  art("naturalist", 0, 1, "Garra", "one", 6.5, 1.05, 2.5, { dot: 0.6 }, "#ffa85a", "physical", "Uma garra enorme rasga o alvo.", "A huge claw tears the target."),
  art("naturalist", 0, 2, "Presa", "one", 6.5, 0.8, 3, { kin: 1, mark: 1, sic: 1 }, "#ffb85a", "earth", "Aponta a presa: suas feras saltam nela e a primeira mordida vale por duas. Sem nenhuma fera, um lobo jovem vem lutar por você. Com a pata em cima, ela sofre 25% mais dano de todos.", "Points at the prey: your beasts leap at it and the first bite counts twice. With no beast around, a young wolf comes to fight for you. While the paw is over it, it takes 25% more damage from everybody."),
  art("naturalist", 1, 0, "Raízes", "rain", 2.6, 1.05, 8, { root: 1.8 }, "#b98652", "earth", "Raízes prendem o grupo.", "Roots hold the group."),
  art("naturalist", 1, 1, "Bramido", "around", 3.2, 1.1, 7, { weak: 1 }, "#e0a050", "earth", "Um urro que fere e enfraquece quem está em volta.", "A roar that wounds and weakens everybody around."),
  art("naturalist", 1, 2, "Corvos", "zone", 2.2, 0.24, 9, { kin: 1, hold: 6, aim: 1, roam: 2.4 }, "#8a7ab8", "earth", "Um bando de corvos persegue e bica por 6 segundos. Cada fera sua ao lado deixa mais forte.", "A flock of ravens hunts and pecks for 6 seconds. Every beast of yours makes it stronger."),
  art("naturalist", 2, 0, "Casca", "self", 0, 0, 11, { reflect: 5 }, "#a87446", "earth", "Casca de espinhos: quem bate se fura.", "Bark of thorns: whoever hits you is pricked."),
  art("naturalist", 2, 1, "Instinto", "self", 0, 0, 18, { shield: 2.5, rouse: 3 }, "#c08a52", "earth", "Acorda a fera: ganha 3 marcas de instinto e sofre metade do dano por 2,5 segundos.", "Wakes the beast: gives 3 marks of instinct and halves the damage for 2.5 seconds."),
  art("naturalist", 2, 2, "Totem", "ally", 0, 0.15, 26, { pet: "bear", n: 1 }, "#d8a86a", "earth", "Um urso fica na frente e segura os monstros até cair. É o aliado com mais vida.", "A bear stands ahead and holds the monsters until it falls. No ally has more health."),
  art("naturalist", 3, 0, "Primavera", "around", 4.2, 1.8, 32, { heal: 0.35 }, "#ff8fa8", "earth", "Tudo floresce: fere eles e cura você.", "Everything blooms: hurts them and heals you."),
  art("naturalist", 3, 1, "Estouro", "line", 7, 2.7, 28, { stun: 1.2 }, "#c89a6a", "earth", "Uma manada inteira passa por cima de tudo à frente.", "A whole herd runs over everything ahead."),
  art("naturalist", 3, 2, "Matilha", "ally", 0, 0.1, 36, { pet: "wolf", n: 3 }, "#b0b8c8", "earth", "Três lobos caçam com você até cair.", "Three wolves hunt with you until they fall."),
  art("assassin", 0, 0, "Cicuta", "one", 1.7, 0.6, 3, { dot: 2 }, "#a8f04a", "earth", "Lâmina envenenada.", "A poisoned blade."),
  art("assassin", 0, 1, "Punhal", "one", 1.7, 1.65, 3, {}, "#d9e0ee", "physical", "Facada precisa em um alvo.", "A precise stab at one target."),
  art("assassin", 0, 2, "Leque", "cone", 3, 1.3, 3.5, {}, "#e8eef5", "physical", "As duas lâminas abrem em leque para a frente.", "The two blades open like a fan ahead."),
  art("assassin", 1, 0, "Névoa", "zone", 2.4, 0.3, 8, { hold: 5, slow: 1 }, "#8ac926", "earth", "Fumaça tóxica no chão.", "Toxic smoke on the ground."),
  art("assassin", 1, 1, "Lâminas", "around", 2.4, 1.2, 6, {}, "#c8a0ff", "physical", "Gira cortando em volta.", "Spins cutting all around."),
  art("assassin", 1, 2, "Ricochete", "chain", 6, 1, 6, { n: 4 }, "#ffd45a", "physical", "A faca pula entre quatro.", "The knife jumps between four."),
  art("assassin", 2, 0, "Esquiva", "back", 4, 0, 8, { haste: 3 }, "#8fe3ff", "physical", "Pula para trás e acelera.", "Jumps back and speeds up."),
  art("assassin", 2, 1, "Sombra", "rush", 7, 0.9, 8, { behind: 1, next: 1 }, "#a45cf0", "death", "Surge nas costas. A próxima magia de ataque dobra.", "Appears behind the target. The next attack spell doubles."),
  art("assassin", 2, 2, "Bailado", "self", 0, 0, 13, { dodge: 4, haste: 4 }, "#ff8ad8", "physical", "Por 4 segundos você esquiva de um em cada três golpes a mais, e cada esquiva arma um crítico.", "For 4 seconds you dodge one more blow in three, and each dodge readies a critical."),
  art("assassin", 3, 0, "Peste", "chain", 7, 0.7, 28, { n: 6, dot: 3 }, "#b4f04a", "earth", "Veneno pesado em seis monstros.", "Heavy poison on six monsters."),
  art("assassin", 3, 1, "Execução", "one", 1.7, 2.8, 25, { exec: 1 }, "#ff4a5e", "physical", "Dano dobrado se o alvo estiver mal.", "Double damage when the target is badly hurt."),
  art("assassin", 3, 2, "Dança", "chain", 6, 2, 28, { n: 5, visit: 1 }, "#ff5ac8", "physical", "Pula de um em um cortando cinco.", "Jumps from one to the next, cutting five."),
  art("hunter", 0, 0, "Sagita", "one", 8, 1.6, 2.5, {}, "#ffd98a", "physical", "Flecha certeira.", "A sure arrow."),
  art("hunter", 0, 1, "Farpa", "one", 8, 0.8, 3, { slow: 1, dot: 1 }, "#ff9a5a", "physical", "Flecha que sangra e atrasa.", "An arrow that bleeds and slows."),
  art("hunter", 0, 2, "Trinca", "cone", 5.5, 0.8, 3, {}, "#ffe9a8", "physical", "Três flechas abertas.", "Three arrows fanned out."),
  art("hunter", 1, 0, "Perfurante", "line", 9, 1.7, 6, {}, "#dfe8f4", "physical", "Atravessa a fila inteira.", "Goes through the whole line."),
  art("hunter", 1, 1, "Estilhaço", "rain", 2, 1, 6, { dot: 1 }, "#ff8a3c", "fire", "Flecha que explode e queima.", "An arrow that bursts and burns."),
  art("hunter", 1, 2, "Chuva", "rain", 2.8, 1.1, 7, {}, "#e3ebf2", "physical", "Flechas caem sobre o grupo.", "Arrows fall on the group."),
  art("hunter", 2, 0, "Recuo", "back", 5, 0, 7, {}, "#9fe8ff", "physical", "Pula para longe do monstro.", "Jumps away from the monster."),
  art("hunter", 2, 1, "Armadilha", "zone", 1.7, 0.3, 9, { hold: 5, root: 1.5 }, "#cfd8e2", "physical", "Quem pisar fica preso.", "Whoever steps on it is caught."),
  art("hunter", 2, 2, "Falcão", "ally", 0, 0.4, 14, { pet: "vault_bat", n: 1 }, "#ffcf5a", "physical", "Uma ave ataca com você até cair.", "A bird attacks with you until it falls."),
  art("hunter", 3, 0, "Oráculo", "one", 9, 3.4, 26, {}, "#ff7a54", "physical", "Um tiro só, com tudo.", "One single shot, with everything."),
  art("hunter", 3, 1, "Horizonte", "self", 0, 0, 30, { rage: 6, haste: 6 }, "#ffe27a", "physical", "Mais força e mais velocidade por 6 segundos.", "More strength and speed for 6 seconds."),
  art("hunter", 3, 2, "Temporal", "zone", 3.6, 0.6, 30, { hold: 4, aim: 1 }, "#bcd0e8", "physical", "Chuva de flechas por 4 segundos.", "A rain of arrows for 4 seconds."),
  // The second half of each trail: a quick attack, an area, a help and a grand ultimate.
  art("guardian", 4, 0, "Escudada", "one", 1.7, 1, 5, { stun: 0.8 }, "#8fb4ff", "physical", "Bate com o escudo e atordoa por um instante.", "Bashes with the shield and stuns for a moment."),
  art("guardian", 4, 1, "Veredito", "one", 1.7, 1.3, 5, { mark: 1, slow: 1 }, "#8fe3ff", "ice", "Golpe de gelo que marca: o alvo sofre mais. Encanta a lâmina com gelo: os golpes deixam lento e fraco.", "A blow of ice that marks: the target suffers more. Leaves ice on the blade: the blows slow and weaken."),
  art("guardian", 4, 2, "Fenda", "line", 5, 1.1, 5, { stun: 0.7 }, "#ffd0a0", "physical", "O chão se abre em linha e atordoa a fila inteira.", "The ground splits in a line and stuns everybody on it."),
  art("guardian", 5, 0, "Bastião", "zone", 2.6, 0.2, 12, { hold: 6, guard: 1 }, "#a8ccff", "holy", "Chão firme: dentro dele você sofre metade.", "Firm ground: inside it you suffer half."),
  art("guardian", 5, 1, "Martírio", "around", 3, 1, 9, { slow: 1, drain: 0.4 }, "#a5ecff", "ice", "Gelo em volta: fere e atrasa todos, e devolve um pouco de vida. Encanta a lâmina com gelo.", "Ice all around: wounds and slows everybody, and gives a little health back. Leaves ice on the blade."),
  art("guardian", 5, 2, "Estandarte", "zone", 3, 0.35, 11, { hold: 6, slow: 1, weak: 1 }, "#ff9a5a", "physical", "Finca a bandeira: eles ficam lentos e fracos.", "Plants the banner: they are slow and weak."),
  art("guardian", 6, 0, "Vigília", "self", 0, 0, 16, { regen: 6, reflect: 4 }, "#cfe0ff", "holy", "Vida volta aos poucos e quem bate se fere.", "Health comes back and whoever hits you is hurt."),
  art("guardian", 6, 1, "Fervor", "self", 0, 0, 15, { rage: 5 }, "#ffb83a", "fire", "Bate 50% mais forte por 5 segundos e encanta com fogo os próximos 6 golpes.", "Hits 50% harder for 5 seconds and leaves fire on the next 6 blows."),
  art("guardian", 6, 2, "Marcha", "self", 0, 0, 15, { haste: 5, regen: 4 }, "#ffd48a", "physical", "Acelera e recupera vida.", "Speeds up and recovers health."),
  art("guardian", 7, 0, "Colosso", "self", 0, 0, 55, { undying: 5, shield: 8, rage: 5 }, "#dfe8ff", "holy", "Vira pedra viva: não cai, sofre metade e bate mais.", "Living stone: cannot fall, suffers half, hits harder."),
  art("guardian", 7, 1, "Apocalipse", "rain", 4.2, 4.4, 48, { late: 0.9, dot: 1 }, "#fff0a8", "holy", "O céu se abre sobre todo o grupo.", "The sky opens over the whole group."),
  art("guardian", 7, 2, "Cataclismo", "zone", 4, 0.7, 48, { hold: 5, follow: 1, slow: 1 }, "#c9873f", "earth", "A terra racha embaixo dos seus pés e anda com você.", "The earth cracks under your feet and walks with you."),
  art("berserker", 4, 0, "Dilacerar", "cone", 2.4, 0.8, 5, { dot: 1.5 }, "#ff2a4a", "physical", "Rasga quem está na frente. Sangra muito.", "Tears whoever is ahead. Bleeds a lot."),
  art("berserker", 4, 1, "Esmagar", "one", 1.7, 1.5, 5, { stun: 0.8 }, "#d9b0a0", "physical", "Golpe de cima para baixo que atordoa.", "A blow from above that stuns."),
  art("berserker", 4, 2, "Ciclone", "zone", 1.4, 0.28, 5, { hold: 3, aim: 1, roam: 2.6 }, "#ffc0b0", "physical", "Solta um tornado pequeno que corre atrás deles.", "Lets loose a small tornado that runs after them."),
  art("berserker", 5, 0, "Hemorragia", "around", 3, 0.7, 9, { burst: 1 }, "#c0122c", "physical", "Todo o sangramento em volta explode de uma vez.", "All the bleeding around bursts at once."),
  art("berserker", 5, 1, "Guilhotina", "rain", 2, 1.6, 10, { late: 0.6, exec: 1 }, "#c8d0dc", "physical", "Uma lâmina cai do alto. Dobra em quem está mal.", "A blade falls from above. Double on the badly hurt."),
  art("berserker", 5, 2, "Trovoada", "around", 3.4, 1.1, 9, { stun: 0.8 }, "#ffb07a", "physical", "Bate o pé e tudo em volta treme.", "Stamps the ground and everything shakes."),
  art("berserker", 6, 0, "Transe", "self", 0, 0, 16, { regen: 6, rage: 4 }, "#ff5a6a", "physical", "A dor vira força e vida.", "Pain turns into strength and health."),
  art("berserker", 6, 1, "Algoz", "self", 0, 0, 14, { next: 1, haste: 4, heal: 0.07 }, "#a01838", "physical", "Recupera o fôlego, acelera, e a próxima magia de ataque dobra em todos que ela acertar.", "Catches breath, speeds up, and the next attack spell doubles on everybody it lands on."),
  art("berserker", 6, 2, "Ímpeto", "rush", 7, 0.9, 11, { splash: 1, haste: 3 }, "#ffd84a", "physical", "Atropela o alvo e sai correndo.", "Runs the target over and keeps running."),
  art("berserker", 7, 0, "Carnificina", "zone", 2.8, 0.52, 48, { hold: 6, follow: 1, drain: 1 }, "#ff1f3c", "physical", "Um turbilhão de sangue que cura você.", "A whirl of blood that heals you."),
  art("berserker", 7, 1, "Ruína", "chain", 6, 3.3, 48, { n: 4, visit: 1, exec: 1 }, "#d01838", "physical", "Salta de um em um executando quatro.", "Leaps from one to the next, executing four."),
  art("berserker", 7, 2, "Ragnarok", "around", 4.6, 5.4, 50, { stun: 2 }, "#ff9a5a", "fire", "O fim do mundo em volta de você.", "The end of the world around you."),
  art("elemental", 4, 0, "Brasa", "rain", 1.6, 1.1, 5, { dot: 1.7 }, "#ff9a3c", "fire", "Carvões que caem e queimam uma área pequena.", "Coals that fall and burn a small area."),
  art("elemental", 4, 1, "Voltagem", "chain", 7, 1.15, 5, { n: 3, stun: 0.5 }, "#d0b8ff", "energy", "Descarga forte que salta entre três e trava cada um por um instante.", "A strong discharge that leaps between three and locks each for a moment."),
  art("elemental", 4, 2, "Estaca", "line", 7, 1.1, 5, {}, "#bfeaff", "ice", "Uma fila de gelo pontudo sai do chão.", "A row of sharp ice comes out of the ground."),
  art("elemental", 5, 0, "Explosão", "around", 3.2, 1.55, 9, { push: 1, dot: 1.2 }, "#ff6a1c", "fire", "Estoura em volta e joga todos para longe.", "Bursts around and throws everybody away."),
  art("elemental", 5, 1, "Esfera", "zone", 2.4, 0.4, 10, { hold: 5, aim: 1, slow: 1 }, "#b48cff", "energy", "Bola de raios parada no ar.", "A ball of lightning hanging in the air."),
  art("elemental", 5, 2, "Glacial", "zone", 2.8, 0.35, 10, { hold: 5, aim: 1, slow: 1 }, "#8fd8ff", "ice", "Chão de gelo que fere e atrasa.", "A floor of ice that wounds and slows."),
  art("elemental", 6, 0, "Fornalha", "self", 0, 0, 15, { rage: 6, reflect: 4 }, "#ffb03a", "fire", "Você pega fogo: bate mais e queima quem encosta.", "You catch fire: hit harder and burn whoever touches you."),
  art("elemental", 6, 1, "Sobrecarga", "self", 0, 0, 15, { haste: 5, next: 1 }, "#ffe85c", "energy", "Acelera, e a próxima magia dobra.", "Speeds up, and the next spell doubles."),
  art("elemental", 6, 2, "Espelho", "self", 0, 0, 15, { shield: 4, reflect: 4 }, "#dff6ff", "ice", "Placas de gelo: você sofre metade do dano, e quem bate se fere.", "Plates of ice: you take half the damage, and whoever strikes is hurt."),
  art("elemental", 7, 0, "Vulcão", "zone", 4, 0.8, 48, { hold: 6, aim: 1, dot: 1 }, "#ff4a12", "fire", "Um vulcão nasce ali e cospe pedra e lava.", "A volcano is born there and spits rock and lava."),
  art("elemental", 7, 1, "Trovão", "rain", 4, 4.2, 48, { late: 0.9, stun: 2 }, "#fff0a0", "energy", "Um raio só, do tamanho do céu.", "One bolt, as large as the sky."),
  art("elemental", 7, 2, "Absoluto", "around", 4.6, 3.4, 48, { root: 3 }, "#ffffff", "ice", "Tudo em volta congela.", "Everything around freezes."),
  art("curse", 4, 0, "Peçonha", "one", 7, 1.05, 5, { brand: 4, weak: 1 }, "#7ac83a", "earth", "Enche o alvo de cargas na hora: a praga transborda para quem está ao lado. Ele bate mais fraco.", "Fills the target with charges at once: the plague spills over to those beside it. It hits softer."),
  art("curse", 4, 1, "Dízimo", "one", 7, 1.25, 5, { drain: 1 }, "#ff4a7a", "death", "Cobra a sua parte: rouba vida.", "Takes its share: steals health."),
  art("curse", 4, 2, "Lamento", "cone", 5, 0.95, 5, { kin: 1, weak: 1 }, "#a8c0ff", "death", "Um grito dos mortos à sua frente. Cada fantasma seu deixa mais forte.", "A cry of the dead ahead of you. Every ghost of yours makes it stronger."),
  art("curse", 5, 0, "Pântano", "zone", 2.8, 0.26, 10, { hold: 6, aim: 1, slow: 1, brand: 1 }, "#8aa82a", "earth", "Lama podre: quem fica nela anda devagar e ganha cargas sem parar.", "Rotten mud: whoever stays in it walks slowly and keeps gaining charges."),
  art("curse", 5, 1, "Tormento", "rain", 2.6, 1.1, 9, { fear: 1, drain: 1 }, "#c0265a", "death", "Mãos saem do chão. Eles fogem.", "Hands come out of the ground. They flee."),
  art("curse", 5, 2, "Assombro", "around", 3.6, 0.8, 9, { kin: 1, fear: 1, blind: 1.5 }, "#8a9af0", "death", "Assombra todos em volta. Cada fantasma seu deixa mais forte.", "Haunts everybody around. Every ghost of yours makes it stronger."),
  art("curse", 6, 0, "Simbiose", "self", 0, 0, 14, { feast: 1 }, "#a8e07a", "earth", "Bebe a praga de todos em volta: vida e mana por carga que eles carregam. As cargas ficam.", "Drinks the plague of everybody around: health and mana for each charge they carry. The charges stay."),
  art("curse", 6, 1, "Vínculo", "self", 0, 0, 15, { reflect: 5, regen: 4 }, "#ff5a8a", "death", "O que dói em você dói neles.", "What hurts you hurts them."),
  art("curse", 6, 2, "Éter", "self", 0, 0, 15, { hide: 2.5, haste: 4 }, "#c8d8ff", "death", "Vira fantasma por um instante.", "You are a ghost for a moment."),
  art("curse", 7, 0, "Pandemia", "chain", 8, 1.2, 48, { n: 9, brand: 4 }, "#c8f04a", "earth", "Nove monstros ficam cheios de cargas na mesma hora.", "Nine monsters are filled with charges at the same moment."),
  art("curse", 7, 1, "Abismo", "rain", 4, 3.8, 48, { late: 0.8, drain: 1, pull: 1 }, "#7a1f5a", "death", "Um buraco negro engole o grupo.", "A black hole swallows the group."),
  art("curse", 7, 2, "Necrópole", "zone", 4, 0.75, 48, { hold: 6, aim: 1, mark: 1, slow: 1 }, "#9ab0ff", "death", "Um cemitério inteiro se levanta.", "A whole graveyard rises."),
  art("classic", 4, 0, "Radiante", "one", 6.5, 1.35, 5, { blind: 1, mend: 0.14 }, "#fff6c8", "holy", "O alvo erra por um instante, e o amigo mais ferido se cura.", "The target misses for a moment, and the most wounded friend is healed."),
  art("classic", 4, 1, "Selo", "self", 0, 0, 8, { might: 60 }, "#ffb84a", "holy", "Bênção de força no grupo todo: 20% mais dano por {might}.", "A blessing of strength on the whole party: 20% more damage for {might}."),
  art("classic", 4, 2, "Flagelo", "chain", 7, 0.8, 5, { n: 3 }, "#ffb84a", "holy", "Corrente de luz entre três monstros.", "A chain of light between three monsters."),
  art("classic", 5, 0, "Alvorada", "cone", 5, 1.35, 9, { heal: 0.1 }, "#ffd8a0", "holy", "O sol nasce à sua frente e cura o grupo todo.", "The sun rises ahead of you and heals the whole party."),
  art("classic", 5, 1, "Barreira", "around", 3.4, 0.4, 14, { push: 1, shield: 4 }, "#ffe8b0", "holy", "Empurra os monstros, e o grupo todo sofre metade do dano por {shield}.", "Pushes the monsters away, and the whole party takes half damage for {shield}."),
  art("classic", 5, 2, "Penitência", "rain", 2.6, 1.1, 9, { stun: 1 }, "#ffc03a", "holy", "O grupo cai de joelhos.", "The group falls to its knees."),
  art("classic", 6, 0, "Bálsamo", "self", 0, 0, 16, { heal: 0.2, regen: 8 }, "#ffe0b0", "holy", "Cura o grupo na hora e continua curando forte por {regen}.", "Heals the party at once and keeps healing strongly for {regen}."),
  art("classic", 6, 1, "Amparo", "self", 0, 0, 15, { heal: 0.1, flow: 30, haste: 6 }, "#fff0c0", "holy", "Limpa e cura o grupo todo; a vida continua voltando por {flow}, e você acelera por {haste}.", "Cleans and heals the whole party; health keeps coming back for {flow}, and you are faster for {haste}."),
  art("classic", 6, 2, "Convicção", "self", 0, 0, 24, { rage: 10 }, "#ffa82a", "holy", "Fúria sagrada: o grupo todo bate 50% mais forte por {rage}.", "Holy fury: the whole party hits 50% harder for {rage}."),
  art("classic", 7, 0, "Ascensão", "around", 4.5, 2.8, 48, { heal: 0.5 }, "#fffbe8", "holy", "Você sobe em luz: fere todos e cura metade da vida do grupo.", "You rise in light: hurt them all and heal half the health of the party."),
  art("classic", 7, 1, "Templo", "zone", 4, 0.15, 50, { hold: 8, bless: 1, guard: 1, glory: 1 }, "#ffe0a0", "holy", "Por 8 segundos, dentro dele o grupo se cura, sofre metade e bate 50% mais forte.", "For 8 seconds, inside it the party heals, takes half damage and hits 50% harder."),
  art("classic", 7, 2, "Redenção", "rain", 4.2, 4.2, 48, { late: 0.9 }, "#ffb02a", "holy", "Espadas de luz caem do céu.", "Swords of light fall from the sky."),
  art("naturalist", 4, 0, "Acúleo", "line", 6.5, 1.2, 5, { dot: 1 }, "#8ad05a", "earth", "Espinhos saem do chão em linha.", "Thorns come out of the ground in a line."),
  art("naturalist", 4, 1, "Lupus", "self", 0, 0, 8, { form: "wolf" }, "#b8c4d8", "earth", "Vira a fera do seu cajado, com as magias dela no lugar das suas. Lobisomem: um inimigo forte. Pantera: matar rápido quem está longe ou ferido. Urso: cercado por vários. Ente: prender um grupo. Com um cajado comum, um lobo. Gasta mana a cada segundo e acaba quando a mana acabar: escolha a hora.", "Turns into the beast of your staff, with its spells in place of yours. Werewolf: one strong enemy. Panther: quick death to who is far or wounded. Bear: surrounded by many. Ent: holding a group. With a common rod, a wolf. It takes mana every second and ends when the mana does: choose the moment."),
  art("naturalist", 4, 2, "Lobo", "ally", 0, 0.12, 14, { pet: "wolf", n: 1 }, "#b0b8c8", "earth", "Um lobo luta ao seu lado até cair. Dá para ter dois.", "A wolf fights at your side until it falls. You can have two."),
  art("naturalist", 5, 0, "Roseira", "zone", 2.6, 0.3, 9, { hold: 5, aim: 1, dot: 1 }, "#ff7a9a", "earth", "Um roseiral que corta quem passa.", "A rose bush that cuts whoever passes."),
  art("naturalist", 5, 1, "Salto", "rush", 6.5, 1.3, 9, { splash: 1, stun: 0.6 }, "#d8e08a", "earth", "Salta como fera e cai batendo em volta.", "Leaps like a beast and lands striking around."),
  art("naturalist", 5, 2, "Manada", "line", 7, 1.25, 9, { kin: 1, push: 1 }, "#c89a6a", "earth", "Uma manada passa por cima de todos. Cada fera sua ao lado deixa mais forte.", "A herd runs over everybody. Every beast of yours makes it stronger."),
  art("naturalist", 6, 0, "Seiva", "self", 0, 0, 15, { regen: 5, reflect: 4 }, "#b0f07a", "earth", "Vida volta e a pele se enche de espinhos.", "Health comes back and the skin grows thorns."),
  art("naturalist", 6, 1, "Cervo", "self", 0, 0, 20, { form: "stag", regen: 4, haste: 3 }, "#a8f0ff", "earth", "Vira cervo: a vida volta e ninguém o alcança. Gasta um pouco de mana por segundo.", "Turns into a stag: health comes back and nobody catches it. It takes a little mana every second."),
  art("naturalist", 6, 2, "Laço", "self", 0, 0, 16, { bond: 0.4, rage: 5, heal: 0.08 }, "#ffd06a", "earth", "Você e as feras viram um só: cura, todos batem 50% mais, e elas recuperam 40% da vida.", "You and the beasts are one: heals, all hit 50% harder, and they get 40% of their health back."),
  art("naturalist", 7, 0, "Espinheiro", "around", 4.4, 3.4, 48, { dot: 2, root: 1.5 }, "#5aa83a", "earth", "Um mar de espinhos em volta de você.", "A sea of thorns around you."),
  art("naturalist", 7, 1, "Quimera", "self", 0, 0, 40, { form: "chimera" }, "#b06aff", "earth", "Vira a fera de todas as feras, com magias próprias. É a que mais gasta mana por segundo: bate 40% mais, sofre 30% menos e cada mordida pega todos em volta.", "Turns into the beast of all beasts, with spells of its own. No other takes so much mana a second: hits 40% harder, suffers 30% less, and each bite takes everybody around."),
  art("naturalist", 7, 2, "Alfa", "ally", 0, 0.15, 50, { pet: "bear", n: 3 }, "#e8b87a", "earth", "Três ursos enormes atendem ao chamado e ficam até cair.", "Three huge bears answer the call and stay until they fall."),
  art("assassin", 4, 0, "Víbora", "chain", 6, 0.6, 5, { n: 3, dot: 1.5 }, "#8ade3a", "earth", "Uma cobra de veneno morde três.", "A snake of poison bites three."),
  art("assassin", 4, 1, "Cutilada", "one", 1.7, 1.4, 5, { blind: 1 }, "#b080ff", "death", "Corte nos olhos: ele erra por um instante.", "A cut at the eyes: it misses for a moment."),
  art("assassin", 4, 2, "Estocada", "line", 4, 1.4, 5, {}, "#f0f4ff", "physical", "Atravessa todos em linha reta.", "Goes through everybody in a straight line."),
  art("assassin", 5, 0, "Ácido", "cone", 4, 0.8, 9, { dot: 2, weak: 1 }, "#d0f03a", "earth", "Ácido que derrete e enfraquece.", "Acid that melts and weakens."),
  art("assassin", 5, 1, "Penumbra", "around", 3.2, 0.8, 9, { blind: 2.5 }, "#5a3f9a", "death", "Escurece tudo: eles erram.", "Darkens everything: they miss."),
  art("assassin", 5, 2, "Moinho", "zone", 2.4, 0.4, 10, { hold: 4, follow: 1 }, "#ffd0e8", "physical", "Lâminas giram com você por 4 segundos.", "Blades spin with you for 4 seconds."),
  art("assassin", 6, 0, "Antídoto", "self", 0, 0, 14, { regen: 5, haste: 3 }, "#7ae0a0", "earth", "Limpa o corpo, cura e acelera.", "Cleans the body, heals and speeds up."),
  art("assassin", 6, 1, "Vulto", "self", 0, 0, 15, { shield: 4, next: 1, heal: 0.07 }, "#7a5ad0", "death", "Difícil de acertar, cura um pouco, e a próxima magia de ataque dobra.", "Hard to hit, heals a little, and the next attack spell doubles."),
  art("assassin", 6, 2, "Floreio", "self", 0, 0, 15, { haste: 5, rage: 3 }, "#ff8ad8", "physical", "Mãos rápidas por 5 segundos.", "Quick hands for 5 seconds."),
  art("assassin", 7, 0, "Escorpião", "rain", 3.4, 2.6, 48, { late: 0.7, burst: 1, dot: 3 }, "#a0d020", "earth", "O ferrão cai e todo veneno estoura.", "The sting falls and all poison bursts."),
  art("assassin", 7, 1, "Breu", "chain", 7, 2.2, 48, { n: 6, visit: 1, exec: 1 }, "#6a2ab0", "death", "No escuro, seis golpes pelas costas.", "In the dark, six blows from behind."),
  art("assassin", 7, 2, "Enxame", "zone", 3.8, 0.8, 48, { hold: 5, aim: 1 }, "#ff6ac8", "physical", "Mil facas giram naquele lugar.", "A thousand knives spin in that place."),
  art("hunter", 4, 0, "Dardo", "one", 8, 1.35, 5, {}, "#ffe0b0", "physical", "Tiro rápido e forte.", "A quick, strong shot."),
  art("hunter", 4, 1, "Rede", "one", 8, 0.8, 5, { root: 1.5 }, "#c8b89a", "physical", "Uma rede prende o alvo.", "A net catches the target."),
  art("hunter", 4, 2, "Rajada", "chain", 8, 0.8, 5, { n: 3 }, "#a8d8ff", "physical", "Uma flecha para cada um, até três.", "An arrow for each one, up to three."),
  art("hunter", 5, 0, "Ponteira", "one", 9, 1, 9, { mark: 1, stun: 1 }, "#ffb04a", "physical", "Acha o ponto fraco: atordoa e marca.", "Finds the weak spot: stuns and marks."),
  art("hunter", 5, 1, "Mina", "rain", 2.6, 1.3, 9, { stun: 0.8 }, "#ff7a2c", "fire", "Joga uma mina que explode.", "Throws a mine that blows up."),
  art("hunter", 5, 2, "Tornado", "zone", 2, 0.24, 10, { hold: 4, aim: 1, roam: 2.2, slow: 1 }, "#c8f0ff", "physical", "Um tornado enorme anda pelo grupo e atrasa todos.", "A huge tornado walks through the group and slows it."),
  art("hunter", 6, 0, "Calma", "self", 0, 0, 15, { rage: 5, next: 1, heal: 0.08 }, "#ffe8c0", "physical", "Respira fundo: cura, mais força, e a próxima magia de ataque dobra.", "A deep breath: heals, more strength, and the next attack spell doubles."),
  art("hunter", 6, 1, "Camuflagem", "self", 0, 0, 16, { hide: 3, haste: 3 }, "#7a9a5a", "physical", "Some no mato. Eles perdem você.", "Vanishes in the brush. They lose you."),
  art("hunter", 6, 2, "Brisa", "back", 5, 0, 11, { haste: 4, heal: 0.06 }, "#b0ffe8", "physical", "Salta com o vento, cura um pouco e acelera.", "Leaps with the wind, heals a little and speeds up."),
  art("hunter", 7, 0, "Cometa", "line", 10, 4.4, 48, {}, "#fff0c0", "physical", "Uma flecha de luz que atravessa tudo.", "An arrow of light that goes through everything."),
  art("hunter", 7, 1, "Emboscada", "zone", 4, 0.7, 48, { hold: 6, aim: 1, root: 1, dot: 1 }, "#d8a86a", "physical", "O chão inteiro era uma armadilha.", "The whole ground was a trap."),
  art("hunter", 7, 2, "Dilúvio", "zone", 4.4, 0.8, 48, { hold: 5, aim: 1 }, "#8fc0ff", "physical", "O céu fica preto de flechas.", "The sky turns black with arrows."),
];
/** Eight places for the trail, and the ninth for the heal. */
export const HEAL_SLOT = 8;
/** The heal everybody has. It keeps its own time, so healing never costs an attack. */
export const VITA: Art = { id: "vita", branch: null, slot: HEAL_SLOT, pick: 0, name: "Vita", shape: "self", reach: 0, power: 0, wait: 6, fx: { heal: 0.24 }, color: "#6fe08a", element: "holy", text: { pt: "Cura. Forte em magos e curandeiros. Nas outras classes, só ajuda até o nível 8: depois, leve poções.", en: "Heals. Strong for mages and healers. For the other callings it only helps until level 8: after that, carry potions." } };
/** Only healers have it at hand all the time. Mages wait eight seconds, the others ten: spent too soon, it is missing when it matters. */
const MAGE_VITA: Art = { ...VITA, wait: 8, fx: { heal: 0.3 } };
const RARE_VITA: Art = { ...VITA, wait: 10, fx: { heal: 0.3 } };
/** After the rite at Heron Lake (adventure/story.ts) it gives back a quarter more. */
export const SECOND_LIFE = 1.25;
const second = (art: Art): Art => ({ ...art, name: "Vita II", fx: { heal: art.fx.heal! * SECOND_LIFE }, text: { pt: "Cura, um quarto mais forte depois do rito no Lago das Garças.", en: "Heals, a quarter stronger after the rite at Heron Lake." } });
const MAGE_TWO = second(MAGE_VITA);
export const vitaOf = (branch: BranchId, two = false): Art => (branch === "classic" || branch === "naturalist" ? VITA : branch === "elemental" ? (two ? MAGE_TWO : MAGE_VITA) : branch === "curse" ? MAGE_VITA : RARE_VITA);

// ---------------------------------------------------------------- spells of no trail
export { FORGED_SLOT };

/** Two more keys: what gold buys from the Spell Master, and what only a quest teaches. Any calling, one of each at a time. */
export const SOLD_SLOT = 9;
export const LEGEND_SLOT = 10;
export interface Special { art: Art; level: number; /** Price, or the quest that teaches it. */ gold?: number; quest?: string; /** Written by the character (player/scribe.ts). */ forged?: boolean }
const special = (id: string, slot: number, pick: number, level: number, from: { gold: number } | { quest: string }, name: string, shape: Shape, reach: number, power: number, wait: number, fx: ArtEffects, color: string, element: DamageElement, pt: string, en: string): Special =>
  ({ level, ...from, art: { id, branch: null, slot, pick, name, shape, reach, power, wait, fx, color, element, text: { pt, en } } });
export const SPECIALS: Special[] = [
  special("sold_twin", SOLD_SLOT, 0, 10, { gold: 8000 }, "Gêmeo", "ally", 0, 0.32, 45, { pet: "me", n: 1, last: 180 }, "#a8e0ff", "energy", "Um reflexo seu sai do espelho e luta com você por 3 minutos, ou até cair.", "A reflection of yours leaves the mirror and fights with you for 3 minutes, or until it falls."),
  special("sold_oasis", SOLD_SLOT, 1, 14, { gold: 15000 }, "Oásis", "zone", 3, 0, 60, { hold: 9, bless: 2.4, guard: 1 }, "#5fe0c8", "holy", "Água limpa por 9 segundos: cura muito, protege pela metade, e serve para o grupo.", "Clean water for 9 seconds: heals a lot, halves the damage, and serves the party."),
  special("sold_cronos", SOLD_SLOT, 2, 18, { gold: 30000 }, "Cronos", "self", 0, 0, 90, { renew: 1, haste: 5 }, "#ffe08a", "energy", "O relógio volta: todas as magias da sua trilha ficam prontas de novo.", "The clock turns back: every spell of your trail is ready again."),
  special("sold_nova", SOLD_SLOT, 3, 22, { gold: 50000 }, "Supernova", "around", 5.5, 5.2, 70, { stun: 1.2, dot: 1 }, "#ffb04a", "fire", "Você vira uma estrela por um instante. Nada fica de pé em volta.", "You are a star for a moment. Nothing around is left standing."),
  special("legend_draco", LEGEND_SLOT, 0, 14, { quest: "last_egg" }, "Draco", "ally", 0, 0.42, 80, { pet: "dragon", n: 1, splash: 1 }, "#ff7a2c", "fire", "Um dragão luta por você até cair. O sopro queima todos em volta do alvo.", "A dragon fights for you until it falls. Its breath burns everybody around the target."),
  special("legend_leviathan", LEGEND_SLOT, 1, 20, { quest: "leviathan" }, "Leviatã", "cone", 9, 5.5, 75, { stun: 1.5, slow: 1 }, "#3fb8e8", "ice", "O mar inteiro passa por onde você olha.", "The whole sea passes where you look."),
  special("legend_eternity", LEGEND_SLOT, 2, 25, { quest: "stopped_hour" }, "Eternidade", "around", 9, 1.6, 90, { stun: 4.5, mark: 1, next: 1 }, "#d8c0ff", "energy", "O tempo para para todos, menos para você, por quase 5 segundos.", "Time stops for everybody but you, for almost 5 seconds."),
  ...FORGED.map((art) => ({ art, level: FORGED_LEVELS[art.pick], forged: true })),
];
const byId = new Map(SPECIALS.map((entry) => [entry.art.id, entry]));
const wordOf = new Map(VARIANTS.map(({ id, branch }) => [id, id.slice(0, -branch!.length - 1)]));
/** What was bought is the word; what comes out of it depends on who says it. */
export const baseOf = (id: string): string => wordOf.get(id) ?? id;
export const variantOf = (id: string, branch: BranchId): string => (wordOf.has(`${id}_${branch}`) ? `${id}_${branch}` : id);
export const specialOf = (id: string): Special | undefined => byId.get(baseOf(id));

export const ARTS: Record<string, Art> = Object.fromEntries([...LIST, ...BEAST_ARTS, VITA, ...VARIANTS, ...SPECIALS.map(({ art }) => art), ...WEAR_ARTS].map((entry) => [entry.id, entry]));
export const artsOf = (branch: BranchId): Art[] => LIST.filter((entry) => entry.branch === branch);

/** The order of the bar, by the level at which each place opens. */
export const PLACES = [0, 4, 1, 5, 2, 6, 3, 7] as const;
/** The level at which each place opens. */
export const OPENS = [1, 3, 6, 10, 2, 5, 8, 16] as const;
export const opensAt = (entry: Art): number => (entry.slot >= HEAL_SLOT ? (specialOf(entry.id)?.level ?? 1) : OPENS[entry.slot]);
/** Share of the full mana that a spell of each place takes. */
export const PRICE = [0.03, 0.07, 0.06, 0.14, 0.045, 0.08, 0.07, 0.2, 0.09, 0.16, 0.2, 0.18, 0.04, 0.04, 0.04] as const;
/** The two spells of each trail that shake the screen. */
export const isGrand = (entry: Art): boolean => entry.slot === 3 || entry.slot === 7 || (entry.slot >= SOLD_SLOT && entry.slot < WEAR_SLOT);

// ---------------------------------------------------------------- the trail and how its spells grow

/** The eight spells of a trail in the order of the bar. */
export const trailArts = (branch: BranchId, trail: number): Art[] => PLACES.map((slot) => ARTS[`${branch}_${slot}${trail}`]);
/** The top of the scale a spell grows on: its hundredth level (practice.ts). */
export const MAX_RANK = 10;
export const LONG = ["might", "aegis", "flow"] as const;
/** Seconds as people say them. */
export function lengthText(seconds: number, lang: Lang): string {
  const whole = Math.round(seconds);
  if (whole < 60) return `${seconds.toLocaleString(lang === "pt" ? "pt-BR" : "en", { maximumFractionDigits: 1 })} s`;
  return `${Math.floor(whole / 60)} min${whole % 60 ? ` ${whole % 60} s` : ""}`;
}
/** What a spell does, with the times it has now. */
export const textOf = (art: Art, lang: Lang): string => art.text[lang].replace(/\{(\w+)\}/g, (_, k: string) => (k === "wall" ? String(art.fx.wall) : lengthText((art.fx as Record<string, number>)[k] ?? 0, lang)));
const ranked = new Map<string, Art>();
/** The same spell grown by its use, whole ranks or parts of one: 12% more strength and 4% less wait a step, longer effects, and something extra at the third and the fifth. */
export function grown(art: Art, rank: number): Art {
  if (rank <= 1) return art;
  const key = `${art.id}:${rank}:${art.wait}:${art.slot >= WEAR_SLOT ? JSON.stringify(art.fx) + art.text.en : art.fx.heal ?? 0}`;
  let out = ranked.get(key);
  if (!out) {
    // The steps past the fifth are worth half as much each, and no longer shorten the wait.
    const up = Math.min(4, rank - 1) + Math.max(0, rank - 5) / 2;
    const soon = Math.min(4, rank - 1);
    const fx: ArtEffects = { ...art.fx };
    for (const k of ["shield", "reflect", "rage", "haste", "undying", "regen", "hide", "dodge", "hold", "root", "stun", "blind", "heal", "dot", "lasts", "bond"] as const) if (fx[k]) fx[k] = Math.round(fx[k]! * (1 + 0.07 * up) * 1000) / 1000;
    // Blessings live by their length: each rank is half as long again.
    for (const k of LONG) if (fx[k]) fx[k] = Math.round(fx[k]! * (1 + 0.5 * up));
    if (art.branch === "classic") for (const k of ["shield", "rage", "haste", "regen"] as const) if (fx[k]) fx[k] = Math.round(art.fx[k]! * (1 + 0.2 * up) * 10) / 10;
    const wide = ["cone", "around", "rain", "zone"].includes(art.shape) ? (rank >= 5 ? 0.8 : rank >= 3 ? 0.4 : 0) : 0;
    // A wall begins as three tiles, and gains one with each rank.
    if (fx.wall) fx.wall += Math.min(6, Math.floor(rank - 1 + 0.001));
    if (fx.n) fx.n += art.shape === "ally" ? (rank >= 5 ? 1 : 0) : rank >= 5 ? 2 : rank >= 3 ? 1 : 0;
    out = { ...art, power: art.power * (1 + 0.12 * up), wait: Math.round(art.wait * (1 - 0.04 * soon) * 10) / 10, reach: art.reach + wide, fx };
    ranked.set(key, out);
  }
  return out;
}

// ---------------------------------------------------------------- on a friend

/** What a spell does when it is cast on a friend instead: a share of the friend's health, and seconds of each blessing. */
export interface Gift { heal?: number; ward?: number; bless?: number; regen?: number; cleanse?: number; might?: number; aegis?: number; flow?: number }
export type GiftKind = Exclude<keyof Gift, "heal">;
export const GIFTS: GiftKind[] = ["ward", "bless", "regen", "cleanse", "might", "aegis", "flow"];
export const FRIENDLY: Record<string, Gift> = {
  classic_00: { heal: 0.1 },
  classic_40: { heal: 0.18 },
  classic_01: { heal: 0.05, aegis: 45 },
  classic_02: { might: 45 },
  classic_42: { bless: 6, heal: 0.05 },
  vita: { heal: 0.24 },
  naturalist_00: { heal: 0.05, flow: 20 },
  naturalist_60: { heal: 0.08, regen: 6 },
  naturalist_20: { aegis: 45 },
};
/** The spell as a help for a friend, for whoever is a healer; null for what only strikes. */
export function giftOf(art: Art, branch: BranchId, rank = 1): Gift | null {
  const gift = branch === "classic" || branch === "naturalist" ? FRIENDLY[art.id] : undefined;
  if (!gift) return null;
  return Object.fromEntries(Object.entries(gift).map(([what, much]) => [what, Math.round(much * (1 + (what === "heal" ? 0.07 : (LONG as readonly string[]).includes(what) ? 0.5 : 0.2) * (rank - 1)) * 1000) / 1000])) as Gift;
}
/** Told in one line, for the window of spells. */
export function giftText(gift: Gift, lang: Lang): string {
  const pt = lang === "pt";
  const n = (much: number) => much.toLocaleString(pt ? "pt-BR" : "en", { maximumFractionDigits: 1 });
  const parts = [
    gift.heal ? (pt ? `cura ${n(gift.heal * 100)}% da vida dele` : `heals ${n(gift.heal * 100)}% of their health`) : "",
    gift.ward ? (pt ? `metade do dano por ${n(gift.ward)} s` : `half damage for ${n(gift.ward)} s`) : "",
    gift.bless ? (pt ? `bate 50% mais forte por ${n(gift.bless)} s` : `hits 50% harder for ${n(gift.bless)} s`) : "",
    gift.might ? (pt ? `20% mais dano por ${lengthText(gift.might, lang)}` : `20% more damage for ${lengthText(gift.might, lang)}`) : "",
    gift.aegis ? (pt ? `20% menos dano por ${lengthText(gift.aegis, lang)}` : `20% less damage for ${lengthText(gift.aegis, lang)}`) : "",
    gift.flow ? (pt ? `a vida volta por ${lengthText(gift.flow, lang)}` : `health comes back for ${lengthText(gift.flow, lang)}`) : "",
    gift.regen ? (pt ? `continua curando por ${n(gift.regen)} s` : `keeps healing for ${n(gift.regen)} s`) : "",
  ].filter(Boolean);
  return `${pt ? "No aliado escolhido: " : "On the chosen friend: "}${parts.join(", ")}.`;
}
