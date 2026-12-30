import type { BranchId, ItemDef, Lang, PlayerState, WeaponFamily } from "../types";

/**
 * How a trail is played, not only what it casts: each one of these has a rule of its own, and a row of
 * marks over the head of the character that shows how far it has come.
 */
export type WayId = "focus" | "ground" | "wind" | "doses" | "shade" | "rhythm" | "counter" | "arcane" | "stagger" | "blood" | "combo" | "fury" | "burn" | "charge" | "chill" | "grace" | "shared" | "verdict" | "seeds" | "beast" | "pack" | "plague" | "blooded" | "souls";
export interface Way { id: WayId; most: number; color: string; names: Record<Lang, string>; rule: Record<Lang, string>; /** What has to be in hand for the rule to work. */ needs?: { arms: (WeaponFamily | "shield" | "short" | "long" | "beast")[]; tells: Record<Lang, string> } }
const t = (pt: string, en: string): Record<Lang, string> => ({ pt, en });
export const WAYS: Partial<Record<BranchId, [Way, Way, Way]>> = {
  classic: [
    { id: "grace", most: 5, color: "#fff0a0", names: t("Graça", "Grace"), rule: t("Cada magia que cura dá uma marca. Com 5, a próxima cura vale 60% mais, em você e no grupo, e gasta todas. Suas curas valem 25% mais nos amigos do que em você.", "Each healing spell gives a mark. With 5, the next heal is worth 60% more, on you and on the party, and spends them all. Your heals are worth 25% more on friends than on you.") },
    { id: "shared", most: 3, color: "#a8d8ff", names: t("Escudo de Todos", "Shield of All"), rule: t("Suas bênçãos duram 50% mais no grupo. Com um amigo por perto elas valem inteiras em você; sozinho, valem a metade.", "Your blessings last 50% longer on the party. With a friend nearby they work in full on you; alone, by half.") },
    { id: "verdict", most: 3, color: "#ffd45a", names: t("Veredito", "Verdict"), rule: t("Cada golpe e cada magia acusa o alvo. Na terceira vem a sentença: um raio de luz que fere muito, e o alvo sofre 25% mais por 4 segundos.", "Each blow and each spell accuses the target. At the third comes the sentence: a beam of light that wounds deeply, and the target takes 25% more for 4 seconds.") },
  ],
  guardian: [
    { id: "counter", most: 5, color: "#8fd0ff", needs: { arms: ["shield"], tells: t("um escudo", "a shield") }, names: t("Contra-ataque", "Counter"), rule: t("O escudo é a sua arma, com as duas mãos: golpes pesados que pegam quem está ao lado. Nesta trilha não se usa outra arma, e você bloqueia 10% mais. Todo golpe bloqueado volta em quem bateu. Apanhar e bloquear dão marcas: com 5, a próxima magia sai 60% mais forte. A sua defesa e o Vigor dão um pouco de dano.", "The shield is your weapon, in both hands: heavy blows that catch whoever is beside. No other weapon is used on this trail, and you block 10% more. Every blow you block goes back to whoever gave it. Being hit and blocking give marks: with 5, the next spell is 60% stronger. Your defence and your Grit add a little damage.") },
    { id: "arcane", most: 5, color: "#9ac8ff", needs: { arms: ["sword"], tells: t("uma espada", "a sword") }, names: t("Lâmina Arcana", "Arcane Blade"), rule: t("Espada e magia se revezam. Cada magia deixa o seu elemento na lâmina, e os 3 golpes seguintes ferem com ele: luz cura você, fogo queima, gelo deixa lento e fraco, raio salta para outro inimigo. Cada golpe e cada magia que acerta dá uma marca: você sofre 7% menos por marca. Com 5, a próxima magia bate 50% mais e protege você e o grupo por 3 segundos.", "Sword and magic take turns. Each spell leaves its element on the blade, and the next 3 blows wound with it: light heals you, fire burns, ice slows and weakens, lightning leaps to another enemy. Each blow and each spell that lands gives a mark: you take 7% less for each. With 5, the next spell hits 50% harder and protects you and the party for 3 seconds.") },
    { id: "stagger", most: 3, color: "#ffb066", needs: { arms: ["club"], tells: t("uma clava", "a club") }, names: t("Abalo", "Stagger"), rule: t("Golpes e magias racham a defesa do alvo. No terceiro ele fica atordoado e sofre 25% mais por 4 segundos. Depois disso ele se firma por um instante.", "Blows and spells crack the guard of the target. At the third it is stunned and takes 25% more for 4 seconds. After that it stands firm for a moment.") },
  ],
  berserker: [
    { id: "blood", most: 5, color: "#ff5a5a", needs: { arms: ["axe"], tells: t("um machado", "an axe") }, names: t("Sangue Quente", "Hot Blood"), rule: t("Quanto menos vida você tem, mais forte bate: até 45% a mais. Quem está sangrando sofre mais 12%. Abaixo de 40% da vida, seus golpes devolvem um pouco dela.", "The less health you have, the harder you hit: up to 45% more. Whoever is bleeding takes another 12%. Below 40% health your blows give a little of it back.") },
    { id: "combo", most: 3, color: "#ffc84a", needs: { arms: ["sword"], tells: t("uma espada, usada com as duas mãos", "a sword, held in both hands") }, names: t("Combo", "Combo"), rule: t("Espadão: golpes lentos e pesados, que pegam quem está ao lado. Três magias de ataque diferentes em seguida, cada uma 12% mais forte, e a quarta é o remate: 70% mais forte, e devolve 5% da sua vida. Repetir a mesma volta ao começo.", "Greatsword: slow, heavy blows that catch whoever is beside. Three different attack spells in a row, each 12% stronger, and the fourth is the finisher: 70% stronger, and it gives back 5% of your health. Repeating one starts over.") },
    { id: "fury", most: 8, color: "#ff8a3c", needs: { arms: ["sword", "axe"], tells: t("espada ou machado, um em cada mão", "a sword or an axe, one in each hand") }, names: t("Fúria", "Fury"), rule: t("Duas armas: cada golpe acerta duas vezes. Cada golpe acumula fúria e deixa você 4% mais rápido. Com 8 você explode: por 5 segundos bate 30% mais forte e muito mais rápido.", "Two weapons: every blow lands twice. Each one builds fury and makes you 4% faster. With 8 you burst: for 5 seconds you hit 30% harder and much faster.") },
  ],
  elemental: [
    { id: "burn", most: 5, color: "#ff8a3c", names: t("Combustão", "Combustion"), rule: t("Quem está queimando sofre 12% mais das suas magias. Quem morre queimando explode, fere quem está em volta e passa o fogo.", "Whoever is burning takes 12% more from your spells. Whoever dies burning blows up, wounds those around and passes the fire on.") },
    { id: "charge", most: 3, color: "#c8a8ff", names: t("Carga", "Charge"), rule: t("Cada raio e cada tiro deixa uma carga no alvo. Na terceira ela descarrega: fere, trava por um instante e salta para até 4 monstros perto. Cada salto bate mais forte que o anterior.", "Each bolt and each shot leaves a charge in the target. At the third it goes off: it wounds, holds for a moment and leaps to up to 4 monsters nearby. Each leap hits harder than the one before.") },
    { id: "chill", most: 4, color: "#a8e8ff", names: t("Frio", "Cold"), rule: t("Cada magia de gelo esfria o alvo. Na quarta ele congela por 1,5 segundo, e congelado sofre 40% mais.", "Each spell of ice chills the target. At the fourth it freezes for 1.5 seconds, and frozen it takes 40% more.") },
  ],
  naturalist: [
    { id: "seeds", most: 3, color: "#8ae05a", names: t("Semente", "Seed"), rule: t("Cada golpe e cada magia planta uma semente no alvo. A terceira floresce: fere em volta, prende por um instante e devolve 4% da sua vida.", "Each blow and each spell plants a seed in the target. The third one blooms: it wounds around, holds for a moment and gives back 4% of your health.") },
    { id: "beast", most: 5, color: "#ffa85a", needs: { arms: ["beast"], tells: t("um cajado de fera", "a beast staff") }, names: t("Instinto", "Instinct"), rule: t("Como humano, cada golpe e cada magia que acerta dá uma marca. Lupus gasta todas e vira a fera do cajado, com as magias dela: 5% mais força e 5% menos gasto de mana por marca. A forma bebe mana a cada segundo, mais ainda quanto maior o seu nível, e acaba quando a mana acaba. Lobisomem para um inimigo forte, Pantera para matar rápido, Urso para vários, Ente para prender um grupo. A cada terceira mordida, o Lobisomem sangra e recupera vida, o Urso atordoa em volta, a Pantera bate em dobro e o Ente prende e se cura. À noite o Lobisomem bate 15% mais.", "As a human, each blow and each spell that lands gives a mark. Lupus spends them all and turns you into the beast of the staff, with its spells: 5% more strength and 5% less mana spent for each mark. The form drinks mana every second, more so the higher your level, and ends when the mana does. Werewolf for one strong enemy, Panther for a quick kill, Bear for many, Ent to hold a group. Every third bite, the Werewolf draws blood and drinks, the Bear stuns around, the Panther hits twice as hard and the Ent holds and heals. At night the Werewolf hits 15% harder.") },
    { id: "pack", most: 4, color: "#e8b87a", names: t("Matilha", "Pack"), rule: t("Cada fera viva deixa todas 7% mais fortes. Quando uma cai, as outras ficam furiosas e mordem 40% mais por 5 segundos. Cada mordida gasta um pouco da sua mana, e sem mana elas mordem pela metade: leve poções. Suas feras têm força própria, que cresce com o seu nível, e evoluem quando a magia chega ao grau 5.", "Each living beast makes all of them 7% stronger. When one falls the others go mad and bite 40% harder for 5 seconds. Every bite takes a little of your mana, and with none they bite at half strength: carry potions. Your beasts have a strength of their own that grows with your level, and evolve when the spell reaches rank 5.") },
  ],
  curse: [
    { id: "plague", most: 4, color: "#a8d84a", names: t("Cargas", "Charges"), rule: t("Cada magia põe cargas de praga no alvo, até 4. Elas ferem a cada segundo, sua magia bate 6% mais por carga, e cada segundo de praga devolve mana. Com 4, a praga transborda e passa para dois ao lado. Quem morre com praga passa as cargas para três por perto. Quanto mais inimigos juntos, melhor.", "Each spell puts charges of plague on the target, up to 4. They wound each second, your spells hit 6% harder for each charge, and every second of plague gives mana back. At 4 the plague spills over to two beside. Whoever dies with it passes the charges on to three nearby. The more enemies together, the better.") },
    { id: "blooded", most: 5, color: "#ff4a7a", names: t("Dívida de Sangue", "Blood Debt"), rule: t("A vida que você rouba e não cabe vira mana. Cada roubo dá uma marca. Com 5, a próxima magia de ataque cobra a dívida: bate 60% mais e gasta todas.", "The health you steal and cannot hold becomes mana. Each theft gives a mark. With 5, the next attack spell calls in the debt: it hits 60% harder and spends them all.") },
    { id: "souls", most: 5, color: "#a8c8ff", names: t("Almas", "Souls"), rule: t("Cada monstro que cai devolve 10% da sua mana e deixa uma alma por 40 segundos, até 5. Cada alma deixa você e os seus fantasmas 6% mais fortes. Cada golpe dos fantasmas gasta um pouco de mana.", "Each monster that falls gives back 10% of your mana and leaves a soul for 40 seconds, up to 5. Each soul makes you and your ghosts 6% stronger. Every blow of the ghosts takes a little mana.") },
  ],
  hunter: [
    { id: "focus", most: 5, color: "#ffd84a", needs: { arms: ["long"], tells: t("um arco longo (qualquer arco que não seja curto)", "a long bow (any bow that is not a short one)") }, names: t("Olho Firme", "Steady Eye"), rule: t("Arco longo: tiros lentos, pesados e de mais longe. Fique parado para mirar: cada marca dá 7% de dano, e cada passo de distância do alvo dá mais 3%. Com 5 marcas, a próxima magia sai 50% mais forte e gasta todas. Andar perde a mira.", "Long bow: slow, heavy shots from further away. Stand still to aim: each mark gives 7% damage, and each step away from the target 3% more. With 5 marks the next spell is 50% stronger and spends them all. Walking loses the aim.") },
    { id: "ground", most: 5, color: "#ff9a5a", names: t("Terreno Preparado", "Prepared Ground"), rule: t("Quem está preso, lento ou atordoado sofre 35% mais, e as flechas nele sangram. Suas armadilhas duram o dobro. Uma presa que morre presa devolve a Armadilha na hora.", "Whoever is caught, slowed or stunned takes 35% more, and arrows make them bleed. Your traps last twice as long. Prey that dies caught gives the Trap back at once.") },
    { id: "wind", most: 6, color: "#8fe0ff", needs: { arms: ["short"], tells: t("um arco curto", "a short bow") }, names: t("Vento a Favor", "Tailwind"), rule: t("Arco curto: tiros rápidos, bons de perto e andando. Em movimento você sofre 15% menos. Cada flecha que acerta acelera as próximas em 6%, até 6 vezes. A partir de 4, cada tiro acerta mais dois inimigos que estejam na luta. O vento passa se você parar de atirar por 3 segundos.", "Short bow: quick shots, good up close and on the move. While moving you take 15% less. Every arrow that lands makes the next ones 6% faster, up to 6 times. From 4 on, each shot hits two more enemies already in the fight. The wind dies if you stop shooting for 3 seconds.") },
  ],
  assassin: [
    { id: "doses", most: 5, color: "#9fe04a", names: t("Doses", "Doses"), rule: t("Cada golpe põe uma dose de veneno no alvo, até 5, e o veneno fica mais forte a cada uma. Com 5, ele fica lento e fraco. Quem morre envenenado passa o veneno para dois ao lado.", "Each blow puts a dose of poison in the target, up to 5, and every dose makes the poison stronger. With 5 it is slow and weak. Whoever dies poisoned passes it on to two others nearby.") },
    { id: "shade", most: 1, color: "#b48aff", names: t("Emboscada", "Ambush"), rule: t("Quem não está olhando para você (atordoado, cego, fugindo, preparando um golpe ou lutando com outro) sofre 30% mais. A cada 6 segundos o próximo golpe vem das sombras e dá 75% mais dano. Sumir ou surgir pelas costas arma a emboscada na hora. Matar com ela arma outra e devolve a Sombra.", "Whoever is not looking at you (stunned, blind, fleeing, readying a blow or fighting somebody else) takes 30% more. Every 6 seconds the next blow comes from the shadows and deals 75% more. Vanishing or appearing behind somebody readies it at once. A kill with it readies another and gives Sombra back.") },
    { id: "rhythm", most: 5, color: "#ff8ad8", needs: { arms: ["dagger"], tells: t("uma adaga", "a dagger") }, names: t("Duelo", "Duel"), rule: t("Duas lâminas: cada golpe acerta duas vezes. Cada golpe e cada magia sobe o ritmo: 4% mais rápido, 3% mais forte e 4% mais esquiva por marca. Quando você esquiva, o próximo golpe é crítico. Com 5, a próxima magia não gasta mana, bate 50% mais e volta na metade do tempo. O ritmo se perde em 4 segundos parado.", "Two blades: every blow lands twice. Each blow and each spell raises the rhythm: 4% faster, 3% stronger and 4% more dodging for each mark. When you dodge, the next blow is a critical. With 5, the next spell costs no mana, hits 50% harder and comes back in half the time. The rhythm is lost after 4 seconds of doing nothing.") },
  ],
};
export const wayFor = (branch: BranchId, trail: number): Way | null => WAYS[branch]?.[trail] ?? null;
/** The way at work, or null while what it asks for is not in hand. */
export const wayOf = (player: PlayerState): Way | null => { const way = wayFor(player.branch, player.progress?.arts?.[0] ?? 0); return way && armed(player, way) ? way : null; };
export const armed = (player: PlayerState, way: Way): boolean => !way.needs || way.needs.arms.some((arm) => (arm === "shield" ? Boolean(player.equipment?.shield) : arm === "beast" ? Boolean(player.equippedWeapon?.beast) : arm === "short" ? player.equippedWeapon?.short === true : arm === "long" ? player.equippedWeapon?.weaponFamily === "bow" && !player.equippedWeapon.short : player.equippedWeapon?.weaponFamily === arm));

const TOOL_OF: Record<BranchId, Record<Lang, string>> = {
  guardian: t("uma clava ou uma espada", "a club or a sword"), berserker: t("uma espada ou um machado", "a sword or an axe"), elemental: t("uma varinha", "a wand"), curse: t("uma varinha", "a wand"),
  classic: t("um cajado", "a rod"), naturalist: t("um cajado", "a rod"), hunter: t("um arco ou uma lança", "a bow or a spear"), assassin: t("uma adaga", "a dagger"),
};
/** What is missing in the hands for the spells of the trail, or null. Vita, the beasts and the spells of no trail ask for nothing. */
export function missingArm(player: PlayerState, art: { branch: BranchId | null; slot: number }): Record<Lang, string> | null {
  if (art.branch !== player.branch || art.slot > 7) return null;
  const way = wayFor(player.branch, player.progress?.arts?.[0] ?? 0);
  if (way?.needs) return armed(player, way) ? null : way.needs.tells;
  return player.equippedWeapon ? null : TOOL_OF[player.branch];
}
/** The hand of each kind of weapon: how long between blows, how much each one weighs, and what it does besides. */
export interface Grip { wait: number; blow: number; crit?: number; /** Goes on through the target, or beside it. */ pierce?: number; sweep?: number; /** Weaker with somebody at arm's length. */ shy?: number; tells: Record<Lang, string> }
export const GRIPS: Record<WeaponFamily, Grip> = {
  sword: { wait: 0.92, blow: 0.92, crit: 6, tells: t("Equilibrada, com alguns críticos", "Balanced, with some criticals") },
  axe: { wait: 1.25, blow: 1.18, sweep: 0.4, tells: t("Lento e pesado, pega quem está ao lado", "Slow and heavy, catches whoever is beside") },
  club: { wait: 1.12, blow: 1.12, tells: t("Pesada, pode atordoar", "Heavy, may stun") },
  dagger: { wait: 0.68, blow: 0.66, crit: 12, tells: t("Muito rápida, com muitos críticos", "Very quick, with many criticals") },
  bow: { wait: 1, blow: 1.04, shy: 0.75, tells: t("De muito longe, fraco à queima-roupa", "From far away, weak at arm's length") },
  spear: { wait: 1.4, blow: 1.32, pierce: 0.5, tells: t("Lenta e pesada, atravessa e pega quem está atrás", "Slow and heavy, goes through and hits whoever is behind") },
  wand: { wait: 1, blow: 1, tells: t("Tiros firmes, gasta mana", "Steady shots, drinks mana") },
  rod: { wait: 1, blow: 1, tells: t("Tiros firmes, gasta mana", "Steady shots, drinks mana") },
};
const FISTS: Grip = { wait: 1, blow: 1, tells: t("", "") };
/** A short bow is drawn quickly, and does not mind who is close. */
const SHORT: Grip = { wait: 0.72, blow: 0.86, crit: 5, tells: t("Rápido e leve, bom de perto e andando", "Quick and light, good up close and on the move") };
export const gripOf = (weapon: ItemDef | null | undefined): Grip => (weapon?.short ? SHORT : weapon?.weaponFamily ? GRIPS[weapon.weaponFamily] : FISTS);
/** A shield in the hand of who fights with it, a sword held in both hands, and one weapon in each. */
/** The berserker strikes about once for every two blows of a beast, and each one is felt: a little less in all than what the slowness takes. */
const SPECIAL: Partial<Record<WayId, Partial<Grip>>> = { counter: { wait: 1.1, blow: 1.25, sweep: 0.35, crit: 4 }, rhythm: { wait: 0.7, blow: 0.52, crit: 12 }, blood: { wait: 1.8, blow: 1.58, sweep: 0.45 }, combo: { wait: 1.85, blow: 2.24, sweep: 0.45, crit: 6 }, fury: { wait: 1.2, blow: 1.05, crit: 6 }, focus: { wait: 1.2, blow: 1.45, crit: 5 } };
/** The second blow of who fights with two weapons, against the first. */
export const OFF_HAND = 0.6;
/** How this character holds what is in hand. */
export function holdOf(player: PlayerState, weapon: ItemDef | null | undefined): Grip {
  const grip = gripOf(weapon);
  const id = wayOf(player)?.id;
  const own = id && SPECIAL[id];
  return own ? { ...grip, sweep: undefined, ...own } : grip;
}
/** How it shows on the body: the shield in the right hand, the sword made long, or a weapon in each hand. */
export type Hold = "shield" | "great" | "dual";
export const HOLDS: Hold[] = ["shield", "great", "dual"];
export const holdLook = (player: PlayerState): Hold | undefined => (({ counter: "shield", combo: "great", fury: "dual" }) as Partial<Record<WayId, Hold>>)[wayOf(player)?.id ?? "focus"];
/** A critical hit is worth this much more. */
export const CRIT = 1.7;
