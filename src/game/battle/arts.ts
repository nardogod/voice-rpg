import type { BranchId, DamageElement, Lang } from "../types";

/**
 * The spells of the free combat. Every calling has four places on the bar and three spells for each, so
 * two players of the same calling can play in different ways. A row is a style; mixing is allowed.
 */
export type Shape =
  /** One target. */ | "one"
  /** Everybody ahead, along a line, or around. */ | "cone" | "line" | "around"
  /** Falls on the target and on who is near it. */ | "rain"
  /** Jumps from one monster to the next. */ | "chain"
  /** Moves the character: at the target, or away from it. */ | "rush" | "back"
  /** Stays on the ground. */ | "zone"
  | "self" | "ally";

/** What a spell does besides its blow. Numbers are seconds, or a share of the full health. */
export interface ArtEffects {
  dot?: number; drain?: number; slow?: number; weak?: number; mark?: number; stun?: number; root?: number; blind?: number; fear?: number; push?: number; pull?: number;
  /** Double on who is badly hurt; all the poison at once; twice the next blow. */
  exec?: number; burst?: number; next?: number;
  shield?: number; reflect?: number; rage?: number; haste?: number; undying?: number; regen?: number; hide?: number; heal?: number; pay?: number;
  /** For chains and allies: how many. */ n?: number;
  /** For ground: seconds on it, falling on the target, following the character, healing or guarding who stands inside. */
  hold?: number; aim?: number; follow?: number; bless?: number; guard?: number;
  /** Seconds before it lands. */ late?: number;
  splash?: number; behind?: number; visit?: number; pet?: string;
}
export interface Art {
  id: string;
  branch: BranchId | null;
  /** Place on the bar, 0 to 3, and which of the three. The heal of everybody sits in place 4. */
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
  guardian: { pt: ["Muralha", "Sentença", "Comando"], en: ["Bulwark", "Sentence", "Command"] },
  berserker: { pt: ["Sangria", "Carrasco", "Tormenta"], en: ["Bleeding", "Executioner", "Storm"] },
  elemental: { pt: ["Fogo", "Raio", "Gelo"], en: ["Fire", "Lightning", "Ice"] },
  curse: { pt: ["Praga", "Pacto", "Espectro"], en: ["Plague", "Pact", "Spectre"] },
  classic: { pt: ["Luz", "Proteção", "Julgamento"], en: ["Light", "Protection", "Judgement"] },
  naturalist: { pt: ["Espinhos", "Raízes", "Fera"], en: ["Thorns", "Roots", "Beast"] },
  assassin: { pt: ["Veneno", "Sombra", "Lâminas"], en: ["Poison", "Shadow", "Blades"] },
  hunter: { pt: ["Precisão", "Armadilha", "Tempestade"], en: ["Precision", "Trap", "Tempest"] },
};

const LIST: Art[] = [
  art("guardian", 0, 0, "Titan", "one", 1.7, 1.2, 3, { weak: 1 }, "#ffd45a", "physical", "Golpe pesado. O alvo bate mais fraco.", "Heavy blow. The target hits softer."),
  art("guardian", 0, 1, "Lumen", "one", 1.7, 1.4, 4, { drain: 1 }, "#fff0a8", "holy", "Fere e devolve parte como vida.", "Wounds and gives part back as health."),
  art("guardian", 0, 2, "Varredura", "cone", 2.4, 0.9, 3, {}, "#dfe8f4", "physical", "Corta todos à sua frente.", "Cuts everybody in front of you."),
  art("guardian", 1, 0, "Tremor", "around", 2.4, 1, 7, { slow: 1 }, "#c98a4a", "physical", "Bate no chão. Todos em volta ficam lentos.", "Strikes the ground. Everybody around is slowed."),
  art("guardian", 1, 1, "Aurora", "cone", 4, 1.3, 7, {}, "#ffe08a", "holy", "Onda de luz para a frente.", "A wave of light straight ahead."),
  art("guardian", 1, 2, "Chamado", "around", 5, 0.4, 8, { pull: 1, weak: 1 }, "#ff9a5a", "physical", "Puxa os monstros para perto de você.", "Pulls the monsters close to you."),
  art("guardian", 2, 0, "Égide", "self", 0, 0, 10, { shield: 4 }, "#8fb4ff", "holy", "Metade do dano por 4 segundos.", "Half damage for 4 seconds."),
  art("guardian", 2, 1, "Investida", "rush", 6, 0.8, 9, { stun: 1.2 }, "#ffd45a", "physical", "Avança no alvo e atordoa.", "Rushes the target and stuns it."),
  art("guardian", 2, 2, "Reflexo", "self", 0, 0, 11, { reflect: 5 }, "#c39bff", "physical", "Quem bater em você se machuca.", "Whoever hits you gets hurt."),
  art("guardian", 3, 0, "Baluarte", "self", 0, 0, 40, { heal: 0.45, shield: 6 }, "#bfe0ff", "holy", "Cura quase metade e protege por 6 segundos.", "Heals almost half and protects for 6 seconds."),
  art("guardian", 3, 1, "Juízo", "rain", 2.8, 3.2, 30, {}, "#ffe27a", "holy", "Um raio de luz cai no meio do grupo.", "A ray of light falls amid the group."),
  art("guardian", 3, 2, "Terremoto", "around", 3.6, 2, 30, { stun: 2 }, "#c9873f", "earth", "Derruba todos em volta por 2 segundos.", "Knocks down everybody around for 2 seconds."),
  art("berserker", 0, 0, "Rubra", "one", 1.7, 1, 3, { dot: 1 }, "#ff4a5e", "physical", "Abre uma ferida que sangra.", "Opens a wound that bleeds."),
  art("berserker", 0, 1, "Machado", "one", 5.5, 1.2, 4, {}, "#d9e2ec", "physical", "Arremessa: alcança quem foge.", "Thrown: it reaches whoever runs."),
  art("berserker", 0, 2, "Talho", "cone", 2.4, 1, 3, {}, "#ff8a5a", "physical", "Golpe largo, pega quem está na frente.", "Wide blow at everybody in front."),
  art("berserker", 1, 0, "Rasgo", "line", 5, 1.2, 6, { dot: 1 }, "#ff4a5e", "physical", "Corta em linha e deixa todos sangrando.", "Cuts in a line and leaves all bleeding."),
  art("berserker", 1, 1, "Rugido", "around", 3.4, 0.4, 8, { weak: 1, fear: 1 }, "#ffb03a", "physical", "Assusta: eles recuam e batem fraco.", "Scares them: they back off and hit softer."),
  art("berserker", 1, 2, "Vórtex", "around", 2.4, 1.3, 6, {}, "#ffd0c0", "physical", "Gira a arma em volta.", "Spins the weapon around."),
  art("berserker", 2, 0, "Sacrifício", "self", 0, 0, 12, { pay: 0.15, rage: 6 }, "#ff3b4a", "physical", "Perde vida, bate 50% mais forte.", "Loses health, hits 50% harder."),
  art("berserker", 2, 1, "Bote", "rush", 6, 1, 8, { splash: 1 }, "#ff7a3c", "physical", "Salta e cai batendo em volta.", "Leaps and lands striking around."),
  art("berserker", 2, 2, "Frenesi", "self", 0, 0, 12, { haste: 5 }, "#ffd84a", "physical", "Anda e ataca muito mais rápido.", "Walks and attacks much faster."),
  art("berserker", 3, 0, "Imortal", "self", 0, 0, 45, { undying: 5, rage: 5 }, "#ff5a2c", "physical", "Não morre por 5 segundos.", "Cannot die for 5 seconds."),
  art("berserker", 3, 1, "Carrasco", "one", 1.7, 2.6, 25, { exec: 1 }, "#b3123a", "physical", "Dano dobrado se o alvo estiver mal.", "Double damage when the target is badly hurt."),
  art("berserker", 3, 2, "Furacão", "zone", 2.4, 0.55, 30, { follow: 1, hold: 4 }, "#ff8a8a", "physical", "Gira por 4 segundos enquanto anda.", "Spins for 4 seconds while walking."),
  art("elemental", 0, 0, "Flama", "one", 7, 1, 2.5, { dot: 1 }, "#ff7a30", "fire", "Bola de fogo que deixa queimando.", "A ball of fire that keeps burning."),
  art("elemental", 0, 1, "Fulgor", "chain", 7, 0.75, 3, { n: 3 }, "#ffe85c", "energy", "O raio pula entre três monstros.", "The bolt jumps between three monsters."),
  art("elemental", 0, 2, "Cristal", "one", 7, 0.95, 2.5, { slow: 1 }, "#8fe3ff", "ice", "Congela os passos do alvo.", "Freezes the steps of the target."),
  art("elemental", 1, 0, "Labareda", "cone", 4.6, 1.2, 6, { dot: 1 }, "#ff8a3c", "fire", "Onda de fogo para a frente.", "A wave of fire straight ahead."),
  art("elemental", 1, 1, "Relâmpago", "line", 8, 1.5, 6, {}, "#ffe85c", "energy", "Atravessa todos em linha.", "Goes through everybody in line."),
  art("elemental", 1, 2, "Nevasca", "rain", 2.6, 1, 7, { slow: 1 }, "#bfeaff", "ice", "Neve sobre o grupo, todos lentos.", "Snow on the group, all slowed."),
  art("elemental", 2, 0, "Cinzas", "zone", 1.9, 0.3, 9, { hold: 5 }, "#ff5a1c", "fire", "Deixa fogo no chão. Atraia eles para dentro.", "Leaves fire on the ground. Lure them into it."),
  art("elemental", 2, 1, "Faísca", "back", 5, 0, 8, {}, "#c39bff", "energy", "Some e aparece longe do perigo.", "Vanishes and shows up away from danger."),
  art("elemental", 2, 2, "Geada", "around", 3, 0.4, 10, { root: 2.2 }, "#a5ecff", "ice", "Prende os pés de quem está colado.", "Holds the feet of whoever is close."),
  art("elemental", 3, 0, "Meteoro", "rain", 3.2, 3.2, 28, { late: 1.1, dot: 1 }, "#ff5722", "fire", "Demora a cair. Acerta o grupo inteiro.", "Takes a while to fall. Hits the whole group."),
  art("elemental", 3, 1, "Tempestade", "zone", 3.4, 0.6, 30, { hold: 4, aim: 1 }, "#c39bff", "energy", "Raios caem na área por 4 segundos.", "Bolts fall on the area for 4 seconds."),
  art("elemental", 3, 2, "Avalanche", "cone", 7, 2.2, 28, { stun: 1.6 }, "#eaffff", "ice", "Onda enorme de neve que derruba.", "A huge wave of snow that knocks down."),
  art("curse", 0, 0, "Cicuta", "one", 7, 0.5, 2.5, { dot: 2 }, "#8ade5a", "earth", "Veneno forte que rói aos poucos.", "Strong poison that gnaws little by little."),
  art("curse", 0, 1, "Umbra", "one", 7, 1, 3, { drain: 1 }, "#d14fa8", "death", "Rouba vida do alvo.", "Steals health from the target."),
  art("curse", 0, 2, "Anátema", "one", 7, 0.7, 3, { mark: 1, weak: 1 }, "#c58aff", "death", "Marca: o alvo sofre mais e bate menos.", "Marks: the target suffers more and hits less."),
  art("curse", 1, 0, "Praga", "chain", 7, 0.4, 6, { n: 5, dot: 1.5 }, "#b4e04a", "earth", "O veneno pula entre cinco monstros.", "The poison jumps between five monsters."),
  art("curse", 1, 1, "Colheita", "around", 3.2, 0.9, 7, { drain: 1 }, "#ff5a8c", "death", "Suga a vida de todos em volta.", "Drains everybody around."),
  art("curse", 1, 2, "Nexus", "rain", 2.6, 0.7, 7, { slow: 1, mark: 1 }, "#a79bd6", "death", "Amarra e marca o grupo.", "Binds and marks the group."),
  art("curse", 2, 0, "Eclipse", "around", 3.6, 0.2, 10, { blind: 3 }, "#6a4fb0", "death", "Cega: eles erram por 3 segundos.", "Blinds: they miss for 3 seconds."),
  art("curse", 2, 1, "Pacto", "self", 0, 0, 12, { pay: 0.15, rage: 6 }, "#ff5a6a", "death", "Paga com vida, amaldiçoa mais forte.", "Pays with health, curses harder."),
  art("curse", 2, 2, "Espectro", "ally", 0, 0.5, 14, { pet: "mute_wraith", n: 1 }, "#8fb8ff", "death", "Um fantasma luta por você.", "A ghost fights for you."),
  art("curse", 3, 0, "Colapso", "rain", 3, 1.4, 26, { burst: 1 }, "#ff7ad8", "earth", "Explode todo o veneno do grupo de uma vez.", "Bursts all the poison of the group at once."),
  art("curse", 3, 1, "Ceifa", "cone", 5.5, 2.2, 28, { exec: 1 }, "#cfd3ea", "death", "Foice larga: dobra em quem está mal.", "Wide scythe: double on whoever is badly hurt."),
  art("curse", 3, 2, "Legião", "ally", 0, 0.45, 35, { pet: "mute_wraith", n: 3 }, "#b8d0ff", "death", "Três fantasmas ao mesmo tempo.", "Three ghosts at the same time."),
  art("classic", 0, 0, "Lumen", "one", 6.5, 0.9, 2.5, { drain: 1 }, "#fff4c0", "holy", "Fere e cura você um pouco.", "Wounds, and heals you a little."),
  art("classic", 0, 1, "Centelha", "line", 6, 0.75, 3, {}, "#ffeaa0", "holy", "Feixe que atravessa a fila.", "A beam that goes through the line."),
  art("classic", 0, 2, "Sentença", "one", 6.5, 1.35, 3.5, {}, "#ffd45a", "holy", "Dano puro em um alvo.", "Pure damage on one target."),
  art("classic", 1, 0, "Aurora", "around", 3.2, 0.8, 7, { heal: 0.12 }, "#ffeaa0", "holy", "Luz em volta: fere eles, cura você.", "Light around: hurts them, heals you."),
  art("classic", 1, 1, "Círculo", "zone", 2.4, 0.25, 10, { hold: 6, bless: 1 }, "#ffe08a", "holy", "Chão sagrado: cura quem fica, fere monstro.", "Holy ground: heals who stays, hurts monsters."),
  art("classic", 1, 2, "Clarão", "rain", 2.6, 1.3, 7, {}, "#fff6d8", "holy", "Luz que cai sobre o grupo.", "Light falling on the group."),
  art("classic", 2, 0, "Fênix", "self", 0, 0, 12, { regen: 6 }, "#ffb87a", "holy", "Vida volta aos poucos por 6 segundos.", "Health comes back over 6 seconds."),
  art("classic", 2, 1, "Égide", "self", 0, 0, 10, { shield: 4 }, "#ffe08a", "holy", "Metade do dano por 4 segundos.", "Half damage for 4 seconds."),
  art("classic", 2, 2, "Pureza", "self", 0, 0, 10, { haste: 4, heal: 0.1 }, "#7ff0c0", "holy", "Limpa efeitos ruins e acelera.", "Cleans bad effects and speeds you up."),
  art("classic", 3, 0, "Milagre", "self", 0, 0, 40, { heal: 0.7 }, "#ffffff", "holy", "Cura quase tudo na hora.", "Heals almost everything at once."),
  art("classic", 3, 1, "Santuário", "zone", 3.2, 0.2, 35, { hold: 7, bless: 1, guard: 1 }, "#ffd98a", "holy", "Dentro dele você sofre metade.", "Inside it you suffer half."),
  art("classic", 3, 2, "Zênite", "around", 4.2, 2.4, 28, {}, "#ffb03a", "holy", "O sol do meio-dia sobre todos em volta.", "The noon sun on everybody around."),
  art("naturalist", 0, 0, "Flora", "one", 6.5, 1, 2.5, { dot: 1 }, "#7fd05a", "earth", "Chicote de espinhos que continua ferindo.", "A whip of thorns that keeps wounding."),
  art("naturalist", 0, 1, "Liana", "one", 6.5, 0.8, 4, { root: 1.4 }, "#6cc25a", "earth", "Segura o alvo no lugar.", "Holds the target in place."),
  art("naturalist", 0, 2, "Presa", "one", 6.5, 0.9, 3, { mark: 1 }, "#ffb85a", "earth", "Marca o alvo para a sua fera.", "Marks the target for your beast."),
  art("naturalist", 1, 0, "Vendaval", "cone", 4.6, 1.1, 7, { push: 1 }, "#9be8c0", "energy", "Vento que empurra todos para trás.", "Wind that pushes everybody back."),
  art("naturalist", 1, 1, "Raízes", "rain", 2.6, 0.8, 8, { root: 1.8 }, "#b98652", "earth", "Raízes prendem o grupo.", "Roots hold the group."),
  art("naturalist", 1, 2, "Bosque", "zone", 2.4, 0.28, 9, { hold: 5, bless: 1 }, "#5fb04a", "earth", "Chão vivo: cura você, fere eles.", "Living ground: heals you, hurts them."),
  art("naturalist", 2, 0, "Casca", "self", 0, 0, 11, { reflect: 5 }, "#a87446", "earth", "Casca de espinhos: quem bate se fura.", "Bark of thorns: whoever hits you is pricked."),
  art("naturalist", 2, 1, "Broto", "self", 0, 0, 12, { regen: 6 }, "#a0f08a", "earth", "Vida volta por 6 segundos.", "Health comes back over 6 seconds."),
  art("naturalist", 2, 2, "Totem", "ally", 0, 0.6, 15, { pet: "bear", n: 1 }, "#d8a86a", "earth", "Um urso segura os monstros.", "A bear holds the monsters."),
  art("naturalist", 3, 0, "Primavera", "around", 4.2, 1.8, 32, { heal: 0.35 }, "#ff8fa8", "earth", "Tudo floresce: fere eles e cura você.", "Everything blooms: hurts them and heals you."),
  art("naturalist", 3, 1, "Selva", "zone", 3.6, 0.45, 32, { hold: 5, aim: 1, slow: 1 }, "#2f8a3c", "earth", "Mata fechada que prende e fere.", "Thick forest that holds and wounds."),
  art("naturalist", 3, 2, "Matilha", "ally", 0, 0.5, 36, { pet: "wolf", n: 3 }, "#b0b8c8", "earth", "Três lobos caçam com você.", "Three wolves hunt with you."),
  art("assassin", 0, 0, "Cicuta", "one", 1.7, 0.6, 3, { dot: 2 }, "#a8f04a", "earth", "Lâmina envenenada.", "A poisoned blade."),
  art("assassin", 0, 1, "Punhal", "one", 1.7, 1.4, 3, {}, "#d9e0ee", "physical", "Facada precisa em um alvo.", "A precise stab at one target."),
  art("assassin", 0, 2, "Leque", "cone", 3, 0.9, 3.5, {}, "#e8eef5", "physical", "Facas abertas para a frente.", "Knives fanned out ahead."),
  art("assassin", 1, 0, "Névoa", "zone", 2.4, 0.3, 8, { hold: 5, slow: 1 }, "#8ac926", "earth", "Fumaça tóxica no chão.", "Toxic smoke on the ground."),
  art("assassin", 1, 1, "Lâminas", "around", 2.4, 1.2, 6, {}, "#c8a0ff", "physical", "Gira cortando em volta.", "Spins cutting all around."),
  art("assassin", 1, 2, "Ricochete", "chain", 6, 0.85, 6, { n: 4 }, "#ffd45a", "physical", "A faca pula entre quatro.", "The knife jumps between four."),
  art("assassin", 2, 0, "Esquiva", "back", 4, 0, 8, { haste: 3 }, "#8fe3ff", "physical", "Pula para trás e acelera.", "Jumps back and speeds up."),
  art("assassin", 2, 1, "Sombra", "rush", 7, 0.9, 8, { behind: 1, next: 1 }, "#a45cf0", "death", "Surge nas costas. O próximo golpe dobra.", "Appears behind the target. The next blow doubles."),
  art("assassin", 2, 2, "Sumiço", "self", 0, 0, 14, { hide: 3, next: 1 }, "#6a4fb0", "death", "Some. Eles esquecem você por 3 segundos.", "Vanishes. They forget you for 3 seconds."),
  art("assassin", 3, 0, "Peste", "chain", 7, 0.7, 28, { n: 6, dot: 3 }, "#b4f04a", "earth", "Veneno pesado em seis monstros.", "Heavy poison on six monsters."),
  art("assassin", 3, 1, "Execução", "one", 1.7, 2.8, 25, { exec: 1 }, "#ff4a5e", "physical", "Dano dobrado se o alvo estiver mal.", "Double damage when the target is badly hurt."),
  art("assassin", 3, 2, "Dança", "chain", 6, 1.6, 28, { n: 5, visit: 1 }, "#ff5ac8", "physical", "Pula de um em um cortando cinco.", "Jumps from one to the next, cutting five."),
  art("hunter", 0, 0, "Sagita", "one", 8, 1.2, 2.5, {}, "#ffd98a", "physical", "Flecha certeira.", "A sure arrow."),
  art("hunter", 0, 1, "Farpa", "one", 8, 0.8, 3, { slow: 1, dot: 1 }, "#ff9a5a", "physical", "Flecha que sangra e atrasa.", "An arrow that bleeds and slows."),
  art("hunter", 0, 2, "Trinca", "cone", 5.5, 0.8, 3, {}, "#ffe9a8", "physical", "Três flechas abertas.", "Three arrows fanned out."),
  art("hunter", 1, 0, "Perfurante", "line", 9, 1.5, 6, {}, "#dfe8f4", "physical", "Atravessa a fila inteira.", "Goes through the whole line."),
  art("hunter", 1, 1, "Estilhaço", "rain", 2, 1, 6, { dot: 1 }, "#ff8a3c", "fire", "Flecha que explode e queima.", "An arrow that bursts and burns."),
  art("hunter", 1, 2, "Chuva", "rain", 2.8, 1.1, 7, {}, "#e3ebf2", "physical", "Flechas caem sobre o grupo.", "Arrows fall on the group."),
  art("hunter", 2, 0, "Recuo", "back", 5, 0, 7, {}, "#9fe8ff", "physical", "Pula para longe do monstro.", "Jumps away from the monster."),
  art("hunter", 2, 1, "Armadilha", "zone", 1.7, 0.3, 9, { hold: 5, root: 1.5 }, "#cfd8e2", "physical", "Quem pisar fica preso.", "Whoever steps on it is caught."),
  art("hunter", 2, 2, "Falcão", "ally", 0, 0.5, 14, { pet: "vault_bat", n: 1 }, "#ffcf5a", "physical", "Uma ave ataca com você.", "A bird attacks with you."),
  art("hunter", 3, 0, "Oráculo", "one", 9, 3.4, 26, {}, "#ff7a54", "physical", "Um tiro só, com tudo.", "One single shot, with everything."),
  art("hunter", 3, 1, "Horizonte", "self", 0, 0, 30, { rage: 6, haste: 6 }, "#ffe27a", "physical", "Mais força e mais velocidade por 6 segundos.", "More strength and speed for 6 seconds."),
  art("hunter", 3, 2, "Temporal", "zone", 3.6, 0.6, 30, { hold: 4, aim: 1 }, "#bcd0e8", "physical", "Chuva de flechas por 4 segundos.", "A rain of arrows for 4 seconds."),
];
/** The heal everybody has. It keeps its own time, so healing never costs an attack. */
export const VITA: Art = { id: "vita", branch: null, slot: 4, pick: 0, name: "Vita", shape: "self", reach: 0, power: 0, wait: 6, fx: { heal: 0.24 }, color: "#6fe08a", element: "holy", text: { pt: "Cura. Não atrapalha as magias de ataque.", en: "Heals. It never gets in the way of attack spells." } };

export const ARTS: Record<string, Art> = Object.fromEntries([...LIST, VITA].map((entry) => [entry.id, entry]));
export const artsOf = (branch: BranchId): Art[] => LIST.filter((entry) => entry.branch === branch);

/** The level at which each of the three spells of a place opens. */
export const OPENS = [[1, 2, 4], [3, 5, 8], [6, 9, 11], [10, 13, 16]] as const;
export const opensAt = (entry: Art): number => (entry.slot > 3 ? 1 : OPENS[entry.slot][entry.pick]);
/** Share of the full mana that a spell of each place takes. */
export const PRICE = [0.03, 0.07, 0.06, 0.14, 0.06] as const;

/** `picks` holds which of the three is on each place. */
export const kitOf = (branch: BranchId, picks: readonly number[] | undefined): Art[] => [...[0, 1, 2, 3].map((slot) => ARTS[`${branch}_${slot}${picks?.[slot] ?? 0}`]), VITA];
